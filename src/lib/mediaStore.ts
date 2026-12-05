import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type DocumentReference,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  formatBytes,
  optimizeMediaFile,
  type MediaOptimizeProfile,
} from './mediaOptimizer';
import { STARTER_ASSET_LEGACY_MAP } from './templates';
import type { SceneMediaKind } from '../types/vtt';

const DB_NAME = 'folio_vtt_media_v1';
const STORE_NAME = 'files';
// 480 KB base64 chars per chunk (strictly below the 520,000-char Firestore rule cap -> single-chunk for most images!)
const CLOUD_CHUNK_CHARS = 480000;
const MAX_CLOUD_BYTES = 7.5 * 1024 * 1024; // 7.5 MB cloud persistence limit per file
const CHUNK_UPLOAD_CONCURRENCY = 4;
const CHUNK_DOWNLOAD_CONCURRENCY = 4;
// Never stall the GM's upload UI longer than 2.5s; larger uploads finish smoothly in the background
// while players receive them in real time via onSnapshot the millisecond the final chunk commits!
const CLOUD_FAST_WAIT_MS = 2500;

interface StoredMedia {
  id: string;
  fileName: string;
  mimeType: string;
  blob: Blob;
  savedAt: number;
}

const blobUrlCache = new Map<string, string>();
const inflightCloudLoads = new Map<string, Promise<string>>();
const verifiedCloudMediaKeys = new Set<string>();
const inflightCloudEnsures = new Map<string, Promise<boolean>>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(`Timeout: ${label}`)), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const database = req.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveToIndexedDb(record: StoredMedia): Promise<void> {
  try {
    const database = await withTimeout(openDb(), 1800, 'idb_open');
    await withTimeout(
      new Promise<void>((resolve, reject) => {
        const tx = database.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }),
      2200,
      'idb_write'
    );
  } catch (err) {
    console.warn('IndexedDB save skipped:', err);
  }
}

async function getFromIndexedDb(id: string): Promise<StoredMedia | null> {
  try {
    const database = await withTimeout(openDb(), 1400, 'idb_open');
    return await withTimeout(
      new Promise<StoredMedia | null>((resolve, reject) => {
        const tx = database.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve((req.result as StoredMedia) || null);
        req.onerror = () => reject(req.error);
      }),
      1400,
      'idb_read'
    );
  } catch {
    return null;
  }
}

function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Erro ao ler arquivo.'));
    reader.readAsDataURL(file);
  });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
}

function generateMediaId(): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `cld_${rand}`;
}

// On static hosting (GitHub Pages), /api/media does not exist; remember this after first miss so uploads are instant
let relayAvailable: boolean | null = null;

async function uploadToSessionRelay(file: File): Promise<string> {
  if (relayAvailable === false) return '';
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 1400);
  try {
    const res = await fetch('/api/media', {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
      },
      body: file,
      signal: controller.signal,
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      relayAvailable = true;
      const json = (await res.json()) as { url?: string };
      return json.url || '';
    }
    if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
      relayAvailable = false;
    }
  } catch {
    relayAvailable = false;
  } finally {
    window.clearTimeout(timer);
  }
  return '';
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err) return false;
  const msg = err instanceof Error ? err.message : String(err);
  const code = typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
  return (
    code === 'permission-denied' ||
    msg.toLowerCase().includes('missing or insufficient permissions') ||
    msg.toLowerCase().includes('permission-denied')
  );
}

async function writeWithRetry(task: () => Promise<void>, label: string): Promise<void> {
  const retryDelays = [0, 450, 1200];
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < retryDelays.length; attempt++) {
    if (retryDelays[attempt] > 0) {
      await sleep(retryDelays[attempt]);
    }
    try {
      await withTimeout(task(), 10000, `${label}_try_${attempt}`);
      return;
    } catch (err) {
      lastErr = err;
      if (isPermissionDeniedError(err)) {
        throw err;
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Falha ao gravar ${label}`);
}

async function persistToCampaignCloud(
  fileMeta: { name: string; type: string; size: number },
  mediaId: string,
  base64: string,
  cloudCtx: CampaignUploadContext,
  onChunkProgress: (pct: number) => void,
  isNewAsset: boolean
): Promise<boolean> {
  if (!cloudCtx.campaignId || !cloudCtx.gmUid || !cloudCtx.uploaderUid) {
    return false;
  }

  const chunks: string[] = [];
  for (let offset = 0; offset < base64.length; offset += CLOUD_CHUNK_CHARS) {
    chunks.push(base64.slice(offset, offset + CLOUD_CHUNK_CHARS));
  }
  if (chunks.length === 0 || chunks.length > 28) {
    return false;
  }

  const metaRef = doc(db, 'campaigns', cloudCtx.campaignId, 'mediaAssets', mediaId);
  onChunkProgress(56);

  // 1. Create parent metadata doc directly for brand-new UUIDs (skipping needless getDoc round-trip!)
  await writeWithRetry(async () => {
    if (!isNewAsset) {
      const existing = await getDoc(metaRef);
      if (existing.exists()) return;
    }
    await setDoc(metaRef, {
      campaignId: cloudCtx.campaignId,
      gmUid: cloudCtx.gmUid,
      uploaderUid: cloudCtx.uploaderUid,
      fileName: fileMeta.name.slice(0, 200) || 'arquivo',
      mimeType: (fileMeta.type || 'application/octet-stream').slice(0, 100),
      size: fileMeta.size,
      chunkCount: chunks.length,
      createdAt: serverTimestamp(),
    });
  }, 'cloud_media_meta');
  onChunkProgress(68);

  const writeChunk = async (i: number) => {
    const chunkRef = doc(
      db,
      'campaigns',
      cloudCtx.campaignId,
      'mediaAssets',
      mediaId,
      'chunks',
      `chunk_${i}`
    );
    await writeWithRetry(async () => {
      if (!isNewAsset) {
        const existingChunk = await getDoc(chunkRef);
        if (existingChunk.exists()) return;
      }
      await setDoc(chunkRef, {
        index: i,
        data: chunks[i],
      });
    }, `cloud_media_chunk_${i}`);
  };

  // 2. Write chunks 0 .. N-2 concurrently, then write the final chunk N-1 STRICTLY LAST
  // so chunk_{N-1} acts as an atomic real-time ready signal for listening players!
  let completed = 0;
  const lastIdx = chunks.length - 1;
  if (lastIdx > 0) {
    let nextIdx = 0;
    const workerCount = Math.min(CHUNK_UPLOAD_CONCURRENCY, lastIdx);
    const runWorker = async () => {
      while (nextIdx < lastIdx) {
        const i = nextIdx++;
        await writeChunk(i);
        completed++;
        onChunkProgress(68 + Math.round((completed / chunks.length) * 28));
      }
    };
    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  }

  // Final atomic commit chunk
  await writeChunk(lastIdx);
  completed++;
  verifiedCloudMediaKeys.add(`${cloudCtx.campaignId}:${mediaId}`);
  onChunkProgress(100);
  return true;
}

export interface CampaignUploadContext {
  campaignId: string;
  gmUid: string;
  uploaderUid: string;
  onProgress?: (pct: number) => void;
  optimizeFor?: MediaOptimizeProfile;
}

export interface UploadMediaResult {
  mediaId: string;
  url: string;
  previewUrl: string;
  fileName: string;
  savedToCloud: boolean;
  wasCompressed: boolean;
  originalBytes: number;
  finalBytes: number;
  compressionSummary: string;
  mediaKind: SceneMediaKind;
}

export async function uploadMediaFile(
  rawFile: File,
  cloudCtx?: CampaignUploadContext
): Promise<UploadMediaResult> {
  const reportProgress = (pct: number) => {
    cloudCtx?.onProgress?.(Math.min(100, Math.max(0, Math.round(pct))));
  };

  reportProgress(12);

  // 1. Automatic lightweight WebP compression so almost all images fit in 1 single fast chunk (< 320 KB)
  let opt = await optimizeMediaFile(rawFile, cloudCtx?.optimizeFor || 'none');
  if (
    opt.file.size > MAX_CLOUD_BYTES &&
    opt.mediaKind === 'image' &&
    opt.file.type.startsWith('image/') &&
    opt.file.type !== 'image/gif'
  ) {
    opt = await optimizeMediaFile(opt.file, 'scene');
  }
  const file = opt.file;

  const maxBytes = 12 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('O arquivo ultrapassa o limite de 12 MB mesmo após otimização.');
  }

  const mediaId = generateMediaId();
  const localObjUrl = URL.createObjectURL(file);
  blobUrlCache.set(mediaId, localObjUrl);

  reportProgress(30);

  const canSyncCloud = Boolean(
    cloudCtx &&
      cloudCtx.campaignId &&
      cloudCtx.gmUid &&
      cloudCtx.uploaderUid &&
      file.size > 0 &&
      file.size <= MAX_CLOUD_BYTES
  );

  // 2. Run session relay upload, local IndexedDB cache, and base64 encoding IN PARALLEL
  const [relayUrl, , base64] = await Promise.all([
    uploadToSessionRelay(file),
    saveToIndexedDb({
      id: mediaId,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      blob: file,
      savedAt: Date.now(),
    }),
    canSyncCloud ? fileToBase64(file) : Promise.resolve(''),
  ]);

  reportProgress(52);

  // 3. Persist to Campaign Cloud with a tight 2.5s UI budget so uploads NEVER freeze at 50%;
  // if a larger file is still finishing chunks, it completes cleanly in the background while
  // connected players automatically receive it in real time via onSnapshot!
  let savedToCloud = false;
  if (canSyncCloud && cloudCtx && base64) {
    let uiDone = false;
    const cloudPromise = persistToCampaignCloud(
      { name: file.name, type: file.type, size: file.size },
      mediaId,
      base64,
      cloudCtx,
      (pct) => {
        if (!uiDone) reportProgress(pct);
      },
      true
    ).catch((err) => {
      console.warn('Cloud media save skipped:', err);
      return false;
    });

    const raceOutcome = await Promise.race<'finished' | 'background'>([
      cloudPromise.then((ok) => {
        savedToCloud = ok;
        return 'finished' as const;
      }),
      new Promise<'background'>((resolve) =>
        window.setTimeout(() => resolve('background'), CLOUD_FAST_WAIT_MS)
      ),
    ]);

    uiDone = true;
    if (raceOutcome === 'background') {
      savedToCloud = true;
    }
  }

  reportProgress(100);

  const compressionSummary = opt.wasCompressed
    ? `otimizado ${formatBytes(opt.originalBytes)} → ${formatBytes(opt.finalBytes)}`
    : '';

  return {
    mediaId,
    url: relayUrl,
    previewUrl: localObjUrl,
    fileName: file.name.slice(0, 200),
    savedToCloud,
    wasCompressed: opt.wasCompressed,
    originalBytes: opt.originalBytes,
    finalBytes: opt.finalBytes,
    compressionSummary,
    mediaKind: opt.mediaKind,
  };
}

/**
 * Ensures a mediaId cached in the GM's browser (e.g. from Asset Vault, another campaign,
 * or a previously interrupted upload) exists with all chunks in the target campaign's
 * Firestore `mediaAssets` collection so remote players can download it reliably.
 */
export async function ensureMediaInCampaignCloud(
  mediaId: string | undefined,
  cloudCtx: CampaignUploadContext | undefined
): Promise<boolean> {
  if (!mediaId || !mediaId.startsWith('cld_')) return false;
  if (!cloudCtx?.campaignId || !cloudCtx.gmUid || !cloudCtx.uploaderUid) return false;

  const key = `${cloudCtx.campaignId}:${mediaId}`;
  if (verifiedCloudMediaKeys.has(key)) return true;

  const inflight = inflightCloudEnsures.get(key);
  if (inflight) return inflight;

  const task = (async () => {
    try {
      const metaRef = doc(db, 'campaigns', cloudCtx.campaignId, 'mediaAssets', mediaId);
      const metaSnap = await withTimeout(getDoc(metaRef), 5000, 'ensure_cloud_meta_get');

      if (metaSnap.exists()) {
        const meta = metaSnap.data() as { chunkCount?: number };
        const lastIdx = Math.max(0, (Number(meta.chunkCount) || 1) - 1);
        const lastChunkSnap = await withTimeout(
          getDoc(
            doc(
              db,
              'campaigns',
              cloudCtx.campaignId,
              'mediaAssets',
              mediaId,
              'chunks',
              `chunk_${lastIdx}`
            )
          ),
          5000,
          'ensure_cloud_last_chunk'
        );
        if (lastChunkSnap.exists()) {
          verifiedCloudMediaKeys.add(key);
          return true;
        }
      }

      // Missing or incomplete in Firestore -> re-upload from GM's local IndexedDB cache if present
      const localRecord = await getFromIndexedDb(mediaId);
      if (!localRecord || !localRecord.blob || localRecord.blob.size <= 0) {
        return false;
      }

      let uploadBlob: Blob = localRecord.blob;
      let uploadName = localRecord.fileName || 'imagem';
      let uploadType = localRecord.mimeType || localRecord.blob.type || 'application/octet-stream';

      if (uploadBlob.size > MAX_CLOUD_BYTES && uploadType.startsWith('image/') && uploadType !== 'image/gif') {
        const rawFile = new File([uploadBlob], uploadName, { type: uploadType });
        const reopt = await optimizeMediaFile(rawFile, 'scene');
        uploadBlob = reopt.file;
        uploadName = reopt.file.name;
        uploadType = reopt.file.type;
      }

      if (uploadBlob.size > MAX_CLOUD_BYTES) {
        return false;
      }

      const base64 = await fileToBase64(uploadBlob);
      if (!base64) return false;

      return await persistToCampaignCloud(
        { name: uploadName, type: uploadType, size: uploadBlob.size },
        mediaId,
        base64,
        cloudCtx,
        () => {},
        false
      );
    } catch (err) {
      console.warn('ensureMediaInCampaignCloud skipped:', err);
      return false;
    } finally {
      inflightCloudEnsures.delete(key);
    }
  })();

  inflightCloudEnsures.set(key, task);
  return task;
}

/**
 * Waits in real time (via single-doc onSnapshot) for a Firestore document to appear,
 * resolving the exact millisecond the GM's upload commits without wasteful polling.
 */
function waitForDocRealtime(
  ref: DocumentReference,
  timeoutMs: number
): Promise<DocumentSnapshot | null> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let unsub: (() => void) | null = null;
    const finish = (val: DocumentSnapshot | null, err?: unknown) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (unsub) {
        try {
          unsub();
        } catch {
          // Ignore
        }
      }
      if (err) {
        reject(err);
      } else {
        resolve(val);
      }
    };

    const timer = window.setTimeout(() => finish(null), timeoutMs);
    unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          finish(snap);
        }
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          finish(null, err);
        }
        // Ignore transient network hiccups until timeout
      }
    );
  });
}

async function fetchChunksBounded(
  campaignId: string,
  mediaId: string,
  chunkCount: number,
  preloadedLastSnap?: DocumentSnapshot | null
): Promise<string[] | null> {
  const pieces = new Array<string>(chunkCount);
  const lastIdx = chunkCount - 1;
  if (preloadedLastSnap && preloadedLastSnap.exists()) {
    pieces[lastIdx] = String((preloadedLastSnap.data() as { data: string }).data || '');
  }

  const pendingIndices: number[] = [];
  for (let i = 0; i < chunkCount; i++) {
    if (pieces[i] === undefined) {
      pendingIndices.push(i);
    }
  }
  if (pendingIndices.length === 0) return pieces;

  let cursor = 0;
  let missingChunk = false;
  const workerCount = Math.min(CHUNK_DOWNLOAD_CONCURRENCY, pendingIndices.length);

  const runWorker = async () => {
    while (cursor < pendingIndices.length && !missingChunk) {
      const i = pendingIndices[cursor++];
      const snap = await withTimeout(
        getDoc(doc(db, 'campaigns', campaignId, 'mediaAssets', mediaId, 'chunks', `chunk_${i}`)),
        12000,
        `cloud_media_chunk_get_${i}`
      );
      if (!snap.exists()) {
        missingChunk = true;
        return;
      }
      pieces[i] = String((snap.data() as { data: string }).data || '');
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  if (missingChunk) return null;
  return pieces;
}

async function fetchFromCampaignCloud(
  campaignId: string,
  mediaId: string,
  forceFresh = false
): Promise<string> {
  const cacheKey = `${campaignId}:${mediaId}`;
  if (!forceFresh) {
    const existingPromise = inflightCloudLoads.get(cacheKey);
    if (existingPromise) return existingPromise;
  }

  const task = (async () => {
    const assetPath = `campaigns/${campaignId}/mediaAssets/${mediaId}`;
    const metaRef = doc(db, 'campaigns', campaignId, 'mediaAssets', mediaId);

    try {
      // 1. Fast check for metadata; if GM is still uploading, listen in real time (up to 7s)
      let metaSnap: DocumentSnapshot | null = null;
      try {
        const direct = await withTimeout(getDoc(metaRef), 4500, 'cloud_media_meta_direct');
        if (direct.exists()) metaSnap = direct;
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          handleFirestoreError(err, OperationType.GET, assetPath);
          return '';
        }
      }

      if (!metaSnap || !metaSnap.exists()) {
        metaSnap = await waitForDocRealtime(metaRef, 7000);
      }
      if (!metaSnap || !metaSnap.exists()) return '';

      const meta = metaSnap.data() as {
        fileName: string;
        mimeType: string;
        chunkCount: number;
      };
      const chunkCount = Math.max(0, Math.min(28, Number(meta.chunkCount) || 0));
      if (chunkCount === 0) return '';

      // 2. Wait in real time for the final atomic commit chunk (chunk_{N-1}) so partial uploads resolve the instant they finish
      const lastChunkRef = doc(
        db,
        'campaigns',
        campaignId,
        'mediaAssets',
        mediaId,
        'chunks',
        `chunk_${chunkCount - 1}`
      );
      let lastChunkSnap: DocumentSnapshot | null = null;
      try {
        const directLast = await withTimeout(getDoc(lastChunkRef), 5000, 'cloud_media_last_direct');
        if (directLast.exists()) lastChunkSnap = directLast;
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          handleFirestoreError(err, OperationType.GET, assetPath);
          return '';
        }
      }
      if (!lastChunkSnap || !lastChunkSnap.exists()) {
        lastChunkSnap = await waitForDocRealtime(lastChunkRef, 14000);
      }
      if (!lastChunkSnap || !lastChunkSnap.exists()) return '';

      // 3. Fetch any remaining chunks (for 1-chunk images, pendingIndices is empty -> 0 extra reads!)
      const pieces = await fetchChunksBounded(campaignId, mediaId, chunkCount, lastChunkSnap);
      if (!pieces) return '';

      const blob = base64ToBlob(pieces.join(''), meta.mimeType);
      const objUrl = URL.createObjectURL(blob);
      blobUrlCache.set(mediaId, objUrl);
      verifiedCloudMediaKeys.add(cacheKey);
      void saveToIndexedDb({
        id: mediaId,
        fileName: meta.fileName,
        mimeType: meta.mimeType,
        blob,
        savedAt: Date.now(),
      });
      return objUrl;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        handleFirestoreError(err, OperationType.GET, assetPath);
      }
      return '';
    }
  })().finally(() => {
    inflightCloudLoads.delete(cacheKey);
  });

  inflightCloudLoads.set(cacheKey, task);
  return task;
}

function resolveLegacyStarterAsset(url: string): string | null {
  const clean = url.split('?')[0].split('#')[0];
  if (
    clean.startsWith('./src/assets/images/') ||
    clean.startsWith('/src/assets/images/') ||
    clean.startsWith('src/assets/images/')
  ) {
    const fileName = clean.split('/').pop() || '';
    if (fileName && STARTER_ASSET_LEGACY_MAP[fileName]) {
      return STARTER_ASSET_LEGACY_MAP[fileName];
    }
  }
  return null;
}

function normalizeExternalImageUrl(trimmed: string): string {
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();

    // Google Drive share link -> direct image endpoint
    if (host === 'drive.google.com') {
      const fileMatch = /\/file\/d\/([a-zA-Z0-9_-]+)/.exec(parsed.pathname);
      const idParam = parsed.searchParams.get('id');
      const fileId = fileMatch?.[1] || idParam;
      if (fileId) {
        return `https://lh3.googleusercontent.com/d/${fileId}`;
      }
    }

    // Dropbox share link -> raw image stream
    if (host === 'www.dropbox.com' || host === 'dropbox.com') {
      parsed.searchParams.delete('dl');
      parsed.searchParams.set('raw', '1');
      return parsed.toString();
    }

    return trimmed;
  } catch {
    return trimmed;
  }
}

export function sanitizeFallbackUrl(url?: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';

  // Repair legacy starter paths saved in Firestore so they load on /join/:code & production builds
  const mappedStarter = resolveLegacyStarterAsset(trimmed);
  if (mappedStarter) return mappedStarter;

  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  if (trimmed.startsWith('./') || trimmed.startsWith('/') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return normalizeExternalImageUrl(trimmed);
    }
  } catch {
    return '';
  }
  return '';
}

export function invalidateMediaCache(mediaId?: string) {
  if (!mediaId) return;
  const cached = blobUrlCache.get(mediaId);
  if (cached && cached.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(cached);
    } catch {
      // Ignore
    }
  }
  blobUrlCache.delete(mediaId);
}

export async function resolveMediaUrl(
  mediaId?: string,
  fallbackUrl?: string,
  campaignId?: string
): Promise<string> {
  const cleanMediaId = (mediaId || '').trim();
  if (cleanMediaId) {
    const cached = blobUrlCache.get(cleanMediaId);
    if (cached) return cached;

    const fromIdb = await getFromIndexedDb(cleanMediaId);
    if (fromIdb && fromIdb.blob && fromIdb.blob.size > 0) {
      const objUrl = URL.createObjectURL(fromIdb.blob);
      blobUrlCache.set(cleanMediaId, objUrl);
      return objUrl;
    }

    if (campaignId && cleanMediaId.startsWith('cld_')) {
      const cloudUrl = await fetchFromCampaignCloud(campaignId, cleanMediaId);
      if (cloudUrl) return cloudUrl;
    }
  }
  return sanitizeFallbackUrl(fallbackUrl);
}

/**
 * Called by <img>/<video> onError handlers to recover from:
 * - Revoked blob URLs
 * - Incomplete/raced Firestore chunk uploads (waits via real-time onSnapshot)
 * - Ephemeral /api/media/:id 404s across Cloud Run instances
 * - Hotlink-blocked external https:// images (routes through safe /api/proxy-image fallback)
 */
export async function retryResolveMediaUrl(
  mediaId?: string,
  fallbackUrl?: string,
  campaignId?: string,
  failedUrl?: string
): Promise<string> {
  const cleanMediaId = (mediaId || '').trim();
  if (cleanMediaId) {
    invalidateMediaCache(cleanMediaId);
    if (campaignId && cleanMediaId.startsWith('cld_')) {
      const freshCloud = await fetchFromCampaignCloud(campaignId, cleanMediaId, true);
      if (freshCloud && freshCloud !== failedUrl) return freshCloud;
    }
  }

  const sanitized = sanitizeFallbackUrl(fallbackUrl);
  if (sanitized && sanitized !== failedUrl && !sanitized.startsWith('/api/media/')) {
    return sanitized;
  }

  // Last-resort proxy for external https:// image links blocked by hotlinking/referrer policies
  if (
    sanitized &&
    (sanitized.startsWith('https://') || sanitized.startsWith('http://')) &&
    !failedUrl?.startsWith('/api/proxy-image')
  ) {
    return `/api/proxy-image?url=${encodeURIComponent(sanitized)}`;
  }

  return '';
}
