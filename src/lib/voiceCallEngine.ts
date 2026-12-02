import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  ActiveCallWhisper,
  CallParticipantState,
  LiveCallState,
  SceneToken,
  VoiceEffectPresetId,
  VoiceModSettings,
  VoiceSubchannel,
  VoiceSubgroupAmbience,
  WebRtcSignalDoc,
} from '../types/vtt';

export const DEFAULT_VOICE_CHANNELS: VoiceSubchannel[] = [
  { id: 'main_table', name: 'Mesa Principal', ambience: 'none' },
  { id: 'subgroup_exploration', name: 'Subgrupo: Exploração', ambience: 'campfire' },
  { id: 'subgroup_backstage', name: 'Sussurros & Bastidores', ambience: 'dungeon_wind' },
];

export const VOICE_PRESET_DEFINITIONS: Array<{
  id: VoiceEffectPresetId;
  label: string;
  subtitle: string;
  defaults: VoiceModSettings;
}> = [
  {
    id: 'natural',
    label: 'Voz Natural',
    subtitle: 'Limpa e sem filtros',
    defaults: { preset: 'natural', pitch: 0, reverb: 0, radioDrive: 0, squelchEnabled: false },
  },
  {
    id: 'radio',
    label: 'Rádio Walkie-Talkie',
    subtitle: 'Filtro tático + "tchk"',
    defaults: { preset: 'radio', pitch: 0, reverb: 6, radioDrive: 76, squelchEnabled: true },
  },
  {
    id: 'cave',
    label: 'Caverna / Catedral',
    subtitle: 'Eco profundo de masmorra',
    defaults: { preset: 'cave', pitch: -1, reverb: 74, radioDrive: 0, squelchEnabled: false },
  },
  {
    id: 'monster',
    label: 'Monstro Abissal',
    subtitle: 'Grave pesado e ameaçador',
    defaults: { preset: 'monster', pitch: -6, reverb: 42, radioDrive: 24, squelchEnabled: false },
  },
  {
    id: 'spirit',
    label: 'Espírito / Espectral',
    subtitle: 'Agudo etéreo com reverberação',
    defaults: { preset: 'spirit', pitch: 4, reverb: 84, radioDrive: 12, squelchEnabled: false },
  },
  {
    id: 'megaphone',
    label: 'Megafone / Alto-Falante',
    subtitle: 'Saturação média e projeção',
    defaults: { preset: 'megaphone', pitch: 1, reverb: 24, radioDrive: 90, squelchEnabled: false },
  },
];

export const SUBGROUP_AMBIENCE_OPTIONS: Array<{
  id: VoiceSubgroupAmbience;
  label: string;
}> = [
  { id: 'none', label: 'Sem Som Ambiente' },
  { id: 'rain', label: 'Chuva Noturna' },
  { id: 'campfire', label: 'Fogueira de Acampamento' },
  { id: 'dungeon_wind', label: 'Vento de Masmorra' },
  { id: 'tavern_hum', label: 'Murmúrio de Taverna' },
  { id: 'radio_static', label: 'Chiado de Frequência' },
];

export interface HardwareDeviceList {
  audioInputs: MediaDeviceInfo[];
  videoInputs: MediaDeviceInfo[];
  audioOutputs: MediaDeviceInfo[];
}

export interface EngineSnapshot {
  joined: boolean;
  connecting: boolean;
  campaignId: string;
  currentUid: string;
  currentChannelId: string;
  muted: boolean;
  cameraEnabled: boolean;
  localMonitorEnabled: boolean;
  ambienceVolume: number; // 0..1
  voiceMod: VoiceModSettings;
  audioInputId: string;
  videoInputId: string;
  audioOutputId: string;
  peerVolumes: Record<string, number>; // uid -> 0..2 (0%..200%)
  speakingByUid: Record<string, boolean>;
  streamsByUid: Record<string, MediaStream>;
  errorMessage: string | null;
}

interface RemotePeerBundle {
  pc: RTCPeerConnection;
  stream: MediaStream;
  audioEl: HTMLAudioElement;
  sourceNode?: MediaStreamAudioSourceNode;
  gainNode?: GainNode;
  pannerNode?: PannerNode;
  analyserNode?: AnalyserNode;
  vadData?: Uint8Array<ArrayBuffer>;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const k = Math.max(0, amount) * 1.6;
  const nSamples = 2048;
  const curve = new Float32Array(new ArrayBuffer(nSamples * 4));
  const deg = Math.PI / 180;
  for (let i = 0; i < nSamples; ++i) {
    const x = (i * 2) / nSamples - 1;
    curve[i] = k === 0 ? x : ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

function createReverbImpulse(ctx: AudioContext, durationSec = 2.4, decay = 2.5): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

export function playWalkieTalkieSquelch(existingCtx?: AudioContext | null) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = existingCtx || new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;

    // Short noise burst ("tchk")
    const bufferSize = Math.floor(ctx.sampleRate * 0.085);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1850, now);
    bandpass.Q.setValueAtTime(2.4, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.24, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

    whiteNoise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    whiteNoise.start(now);

    // Subtle carrier click tone
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1420, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.045);
    oscGain.gain.setValueAtTime(0.09, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

/**
 * Recursively strips `undefined` keys from plain objects (and converts `undefined`
 * array elements to `null`) so Firestore `setDoc()` / `updateDoc()` never throws
 * `Unsupported field value: undefined`.
 */
export function sanitizeForFirestore<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return null as unknown as T;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) =>
      item === undefined ? null : sanitizeForFirestore(item)
    ) as unknown as T;
  }
  if (typeof obj === 'object') {
    const proto = Object.getPrototypeOf(obj);
    // Preserve Firestore FieldValue (e.g. serverTimestamp()), Timestamp, Date, etc.
    if (proto !== Object.prototype && proto !== null) {
      return obj;
    }
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      if (value !== undefined) {
        clean[key] = sanitizeForFirestore(value);
      }
    }
    return clean as T;
  }
  return obj;
}

export function sanitizeCallParticipant(
  p: Partial<CallParticipantState>
): CallParticipantState {
  const validRole: 'gm' | 'player' = p.role === 'gm' ? 'gm' : 'player';
  const validPreset: VoiceEffectPresetId =
    p.voicePreset &&
    VOICE_PRESET_DEFINITIONS.some((def) => def.id === p.voicePreset)
      ? p.voicePreset
      : 'natural';
  const clampCoord = (val: unknown, fallback: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(1, Number(n.toFixed(4))));
  };

  return {
    uid: typeof p.uid === 'string' && p.uid.trim() ? p.uid.trim() : '',
    displayName:
      typeof p.displayName === 'string' && p.displayName.trim()
        ? p.displayName.trim().slice(0, 80)
        : 'Participante',
    role: validRole,
    channelId:
      typeof p.channelId === 'string' && p.channelId.trim()
        ? p.channelId.trim()
        : 'main_table',
    muted: Boolean(p.muted),
    cameraEnabled: Boolean(p.cameraEnabled),
    isSpeaking: Boolean(p.isSpeaking),
    voicePreset: validPreset,
    spatialX: clampCoord(p.spatialX, validRole === 'gm' ? 0.5 : 0.45),
    spatialY: clampCoord(p.spatialY, validRole === 'gm' ? 0.2 : 0.65),
    linkedTokenId:
      typeof p.linkedTokenId === 'string' ? p.linkedTokenId.trim() : '',
    showWebcamOnToken:
      typeof p.showWebcamOnToken === 'boolean' ? p.showWebcamOnToken : true,
    pinnedToTabletop: Boolean(p.pinnedToTabletop),
    updatedAtMs: Number(p.updatedAtMs) || Date.now(),
  };
}

export async function ensureDefaultLiveCallDoc(
  campaignId: string,
  gmUid: string
): Promise<LiveCallState> {
  const path = `campaigns/${campaignId}/live/call`;
  const ref = doc(db, 'campaigns', campaignId, 'live', 'call');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as LiveCallState;
      return {
        ...data,
        channels:
          Array.isArray(data.channels) && data.channels.length > 0
            ? data.channels
            : DEFAULT_VOICE_CHANNELS,
        participants: Array.isArray(data.participants)
          ? data.participants
              .filter((p) => p && typeof p.uid === 'string' && p.uid.trim())
              .map((p) => sanitizeCallParticipant(p))
          : [],
      };
    }
    const initial: Omit<LiveCallState, 'updatedAt'> & { updatedAt: unknown } =
      sanitizeForFirestore({
        campaignId: campaignId || '',
        gmUid: gmUid || '',
        channels: DEFAULT_VOICE_CHANNELS,
        participants: [],
        cutsceneMuteAll: false,
        globalRadioMode: false,
        spatialAudioEnabled: false,
        syncSpatialWithTokens: true,
        activeWhisper: null,
        updatedAt: serverTimestamp(),
      });
    await setDoc(ref, initial);
    return {
      ...initial,
      updatedAt: Date.now(),
    } as LiveCallState;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeLiveCallState(
  campaignId: string,
  onUpdate: (state: LiveCallState | null) => void
) {
  const path = `campaigns/${campaignId}/live/call`;
  const ref = doc(db, 'campaigns', campaignId, 'live', 'call');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      const data = snap.data() as LiveCallState;
      onUpdate({
        ...data,
        channels:
          Array.isArray(data.channels) && data.channels.length > 0
            ? data.channels
            : DEFAULT_VOICE_CHANNELS,
        participants: Array.isArray(data.participants)
          ? data.participants
              .filter((p) => p && typeof p.uid === 'string' && p.uid.trim())
              .map((p) => sanitizeCallParticipant(p))
          : [],
      });
    },
    (err) => handleFirestoreError(err, OperationType.GET, path)
  );
}

export async function updateLiveCallStateDoc(
  campaignId: string,
  gmUid: string,
  updater: (prev: LiveCallState) => Omit<LiveCallState, 'updatedAt'>
) {
  const path = `campaigns/${campaignId}/live/call`;
  const ref = doc(db, 'campaigns', campaignId, 'live', 'call');
  try {
    const current = await ensureDefaultLiveCallDoc(campaignId, gmUid);
    const next = updater(current);
    const cleanChannels: VoiceSubchannel[] = (
      Array.isArray(next.channels) && next.channels.length > 0
        ? next.channels
        : DEFAULT_VOICE_CHANNELS
    )
      .slice(0, 20)
      .map((ch) => ({
        id: typeof ch.id === 'string' && ch.id.trim() ? ch.id.trim() : 'main_table',
        name:
          typeof ch.name === 'string' && ch.name.trim()
            ? ch.name.trim().slice(0, 48)
            : 'Canal de Voz',
        ambience: ch.ambience || 'none',
      }));

    const cleanParticipants: CallParticipantState[] = (
      Array.isArray(next.participants) ? next.participants : []
    )
      .filter((p) => p && typeof p.uid === 'string' && p.uid.trim())
      .slice(0, 30)
      .map((p) => sanitizeCallParticipant(p));

    const cleanWhisper: ActiveCallWhisper | null =
      next.activeWhisper &&
      typeof next.activeWhisper.fromUid === 'string' &&
      typeof next.activeWhisper.toUid === 'string'
        ? {
            fromUid: next.activeWhisper.fromUid,
            fromName: next.activeWhisper.fromName || 'Participante',
            toUid: next.activeWhisper.toUid,
            toName: next.activeWhisper.toName || 'Participante',
            startedAtMs: Number(next.activeWhisper.startedAtMs) || Date.now(),
          }
        : null;

    const payload = sanitizeForFirestore({
      campaignId: campaignId || '',
      gmUid: gmUid || '',
      channels: cleanChannels,
      participants: cleanParticipants,
      cutsceneMuteAll: Boolean(next.cutsceneMuteAll),
      globalRadioMode: Boolean(next.globalRadioMode),
      spatialAudioEnabled: Boolean(next.spatialAudioEnabled),
      syncSpatialWithTokens: Boolean(next.syncSpatialWithTokens),
      activeWhisper: cleanWhisper,
      updatedAt: serverTimestamp(),
    });
    await setDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

class VoiceCallController {
  private listeners = new Set<(snap: EngineSnapshot) => void>();
  private state: EngineSnapshot = {
    joined: false,
    connecting: false,
    campaignId: '',
    currentUid: '',
    currentChannelId: 'main_table',
    muted: false,
    cameraEnabled: false,
    localMonitorEnabled: false,
    ambienceVolume: 0.25,
    voiceMod: { ...VOICE_PRESET_DEFINITIONS[0].defaults },
    audioInputId: 'default',
    videoInputId: 'default',
    audioOutputId: 'default',
    peerVolumes: {},
    speakingByUid: {},
    streamsByUid: {},
    errorMessage: null,
  };

  private gmUid = '';
  private displayName = '';
  private role: 'gm' | 'player' = 'player';
  private liveCallState: LiveCallState | null = null;
  private latestTokens: SceneToken[] = [];

  private audioCtx: AudioContext | null = null;
  private rawMicStream: MediaStream | null = null;
  private rawCamStream: MediaStream | null = null;
  private outboundStream: MediaStream | null = null;

  // Web Audio Voicemod DSP nodes
  private micSourceNode: MediaStreamAudioSourceNode | null = null;
  private dryPitchGain: GainNode | null = null;
  private wetPitchGain: GainNode | null = null;
  private modOsc1: OscillatorNode | null = null;
  private modOsc2: OscillatorNode | null = null;
  private modGain1: GainNode | null = null;
  private modGain2: GainNode | null = null;
  private radioBandpassNode: BiquadFilterNode | null = null;
  private radioShaperNode: WaveShaperNode | null = null;
  private radioDryGain: GainNode | null = null;
  private radioWetGain: GainNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbDryGain: GainNode | null = null;
  private reverbWetGain: GainNode | null = null;
  private masterOutGain: GainNode | null = null;
  private localMonitorGain: GainNode | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private localDestNode: MediaStreamAudioDestinationNode | null = null;

  // Procedural subgroup ambience nodes
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private ambienceGain: GainNode | null = null;
  private activeAmbienceKind: VoiceSubgroupAmbience = 'none';

  // WebRTC peers & signaling
  private peers = new Map<string, RemotePeerBundle>();
  private unsubSignals: (() => void) | null = null;
  private vadIntervalId: number | null = null;
  private lastPublishedSpeaking = false;

  public subscribe(fn: (snap: EngineSnapshot) => void): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public getSnapshot(): EngineSnapshot {
    return this.state;
  }

  private emit() {
    const snap: EngineSnapshot = {
      ...this.state,
      peerVolumes: { ...this.state.peerVolumes },
      speakingByUid: { ...this.state.speakingByUid },
      streamsByUid: { ...this.state.streamsByUid },
    };
    this.listeners.forEach((fn) => fn(snap));
  }

  public async listDevices(): Promise<HardwareDeviceList> {
    if (!navigator.mediaDevices?.enumerateDevices) {
      return { audioInputs: [], videoInputs: [], audioOutputs: [] };
    }
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      return {
        audioInputs: all.filter((d) => d.kind === 'audioinput'),
        videoInputs: all.filter((d) => d.kind === 'videoinput'),
        audioOutputs: all.filter((d) => d.kind === 'audiooutput'),
      };
    } catch {
      return { audioInputs: [], videoInputs: [], audioOutputs: [] };
    }
  }

  public syncExternalContext(
    liveCallState: LiveCallState | null,
    tokens: SceneToken[]
  ) {
    this.liveCallState = liveCallState;
    this.latestTokens = tokens;

    if (!this.state.joined || !liveCallState) return;

    // Ensure WebRTC connections with active peers
    const activePeerUids = new Set<string>();
    for (const p of liveCallState.participants) {
      if (p.uid === this.state.currentUid) continue;
      activePeerUids.add(p.uid);
      if (!this.peers.has(p.uid)) {
        const shouldInitiate = this.state.currentUid < p.uid;
        void this.ensurePeerConnection(p.uid, shouldInitiate);
      }
    }

    // Close removed peers
    for (const [peerUid] of this.peers) {
      if (!activePeerUids.has(peerUid)) {
        this.closePeer(peerUid);
      }
    }

    // Update subgroup ambience if channel changed
    const myParticipant = liveCallState.participants.find(
      (p) => p.uid === this.state.currentUid
    );
    const channelId = myParticipant?.channelId || this.state.currentChannelId;
    if (channelId !== this.state.currentChannelId) {
      this.state.currentChannelId = channelId;
    }
    const currentChannel = liveCallState.channels.find((c) => c.id === channelId);
    this.updateSubgroupAmbience(currentChannel?.ambience || 'none');

    // Update 3D spatial panner + whisper/channel gain for each remote peer
    this.refreshAllRemotePeerAudioGraphs();
  }

  public async joinCall(params: {
    campaignId: string;
    gmUid: string;
    userUid: string;
    displayName: string;
    role: 'gm' | 'player';
    initialChannelId?: string;
    withCamera?: boolean;
  }) {
    if (this.state.joined || this.state.connecting) return;

    this.gmUid = params.gmUid;
    this.displayName = params.displayName;
    this.role = params.role;
    this.state.connecting = true;
    this.state.campaignId = params.campaignId;
    this.state.currentUid = params.userUid;
    this.state.currentChannelId = params.initialChannelId || 'main_table';
    this.state.errorMessage = null;
    this.emit();

    try {
      await this.setupAudioContextAndMic();
      if (params.withCamera) {
        await this.setCameraEnabled(true);
      } else {
        this.rebuildLocalStreamEntry();
      }

      // Register participant in Firestore live/call doc
      await updateLiveCallStateDoc(params.campaignId, params.gmUid, (prev) => {
        const others = prev.participants.filter((p) => p.uid !== params.userUid);
        const existing = prev.participants.find((p) => p.uid === params.userUid);
        const me: CallParticipantState = sanitizeCallParticipant({
          uid: params.userUid || '',
          displayName: params.displayName || 'Participante',
          role: params.role || 'player',
          channelId: this.state.currentChannelId || 'main_table',
          muted: Boolean(this.state.muted),
          cameraEnabled: Boolean(this.state.cameraEnabled),
          isSpeaking: false,
          voicePreset: this.state.voiceMod.preset || 'natural',
          spatialX:
            existing?.spatialX ??
            (params.role === 'gm' ? 0.5 : 0.35 + Math.random() * 0.3),
          spatialY:
            existing?.spatialY ??
            (params.role === 'gm' ? 0.2 : 0.55 + Math.random() * 0.25),
          linkedTokenId: existing?.linkedTokenId || '',
          showWebcamOnToken: existing?.showWebcamOnToken ?? true,
          pinnedToTabletop: existing?.pinnedToTabletop ?? false,
          updatedAtMs: Date.now(),
        });
        return {
          ...prev,
          participants: [...others, me],
        };
      });

      this.subscribeToSignaling(params.campaignId, params.userUid);
      this.startVadLoop();

      this.state.joined = true;
      this.state.connecting = false;
      this.emit();

      if (this.liveCallState) {
        this.syncExternalContext(this.liveCallState, this.latestTokens);
      }
    } catch (err) {
      this.state.connecting = false;
      this.state.errorMessage =
        err instanceof Error
          ? err.message
          : 'Não foi possível acessar o microfone. Verifique as permissões do navegador.';
      this.emit();
    }
  }

  public async leaveCall() {
    if (!this.state.joined && !this.state.connecting) return;
    const campaignId = this.state.campaignId;
    const userUid = this.state.currentUid;
    const gmUid = this.gmUid;

    if (this.vadIntervalId !== null) {
      window.clearInterval(this.vadIntervalId);
      this.vadIntervalId = null;
    }

    if (this.unsubSignals) {
      this.unsubSignals();
      this.unsubSignals = null;
    }

    for (const [peerUid] of this.peers) {
      this.closePeer(peerUid);
    }
    this.peers.clear();

    this.stopSubgroupAmbience();

    if (this.rawMicStream) {
      this.rawMicStream.getTracks().forEach((t) => t.stop());
      this.rawMicStream = null;
    }
    if (this.rawCamStream) {
      this.rawCamStream.getTracks().forEach((t) => t.stop());
      this.rawCamStream = null;
    }
    this.outboundStream = null;

    if (this.audioCtx) {
      try {
        await this.audioCtx.close();
      } catch {
        // Ignore close error
      }
      this.audioCtx = null;
    }

    this.state.joined = false;
    this.state.connecting = false;
    this.state.cameraEnabled = false;
    this.state.localMonitorEnabled = false;
    this.state.speakingByUid = {};
    this.state.streamsByUid = {};
    this.emit();

    if (campaignId && gmUid && userUid) {
      try {
        await updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
          ...prev,
          participants: prev.participants.filter((p) => p.uid !== userUid),
          activeWhisper:
            prev.activeWhisper &&
            (prev.activeWhisper.fromUid === userUid || prev.activeWhisper.toUid === userUid)
              ? null
              : prev.activeWhisper,
        }));
      } catch {
        // Ignore leave cleanup errors
      }
    }
  }

  private async setupAudioContextAndMic() {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }

    const audioConstraints: MediaTrackConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      ...(this.state.audioInputId && this.state.audioInputId !== 'default'
        ? { deviceId: { exact: this.state.audioInputId } }
        : {}),
    };

    if (this.rawMicStream) {
      this.rawMicStream.getTracks().forEach((t) => t.stop());
    }
    this.rawMicStream = await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints,
      video: false,
    });

    const ctx = this.audioCtx;
    this.micSourceNode = ctx.createMediaStreamSource(this.rawMicStream);

    // 1. Dual-Tap Delay Pitch Shifter (-12 to +12 semitones)
    this.dryPitchGain = ctx.createGain();
    this.wetPitchGain = ctx.createGain();

    const delay1 = ctx.createDelay(0.2);
    const delay2 = ctx.createDelay(0.2);
    this.modOsc1 = ctx.createOscillator();
    this.modOsc2 = ctx.createOscillator();
    this.modGain1 = ctx.createGain();
    this.modGain2 = ctx.createGain();

    // Sawtooth modulation for continuous pitch shift
    this.modOsc1.type = 'sawtooth';
    this.modOsc2.type = 'sawtooth';
    this.modOsc1.frequency.value = 7;
    this.modOsc2.frequency.value = 7;

    this.modGain1.gain.value = 0;
    this.modGain2.gain.value = 0;

    delay1.delayTime.value = 0.03;
    delay2.delayTime.value = 0.06;

    this.modOsc1.connect(this.modGain1);
    this.modOsc2.connect(this.modGain2);
    this.modGain1.connect(delay1.delayTime);
    this.modGain2.connect(delay2.delayTime);
    this.modOsc1.start();
    this.modOsc2.start();

    const pitchSumNode = ctx.createGain();
    this.micSourceNode.connect(this.dryPitchGain);
    this.dryPitchGain.connect(pitchSumNode);

    this.micSourceNode.connect(delay1);
    this.micSourceNode.connect(delay2);
    const tapGain = ctx.createGain();
    tapGain.gain.value = 0.5;
    delay1.connect(tapGain);
    delay2.connect(tapGain);
    tapGain.connect(this.wetPitchGain);
    this.wetPitchGain.connect(pitchSumNode);

    // 2. Radio / Walkie-Talkie Bandpass + WaveShaper Drive
    this.radioBandpassNode = ctx.createBiquadFilter();
    this.radioBandpassNode.type = 'bandpass';
    this.radioBandpassNode.frequency.value = 1350;
    this.radioBandpassNode.Q.value = 1.85;

    this.radioShaperNode = ctx.createWaveShaper();
    this.radioShaperNode.curve = makeDistortionCurve(0);
    this.radioShaperNode.oversample = '2x';

    this.radioDryGain = ctx.createGain();
    this.radioWetGain = ctx.createGain();
    const radioSumNode = ctx.createGain();

    pitchSumNode.connect(this.radioDryGain);
    this.radioDryGain.connect(radioSumNode);

    pitchSumNode.connect(this.radioBandpassNode);
    this.radioBandpassNode.connect(this.radioShaperNode);
    this.radioShaperNode.connect(this.radioWetGain);
    this.radioWetGain.connect(radioSumNode);

    // 3. Cave / Cathedral Convolver Reverb
    this.reverbConvolver = ctx.createConvolver();
    this.reverbConvolver.buffer = createReverbImpulse(ctx, 2.5, 2.4);
    this.reverbDryGain = ctx.createGain();
    this.reverbWetGain = ctx.createGain();
    const reverbSumNode = ctx.createGain();

    radioSumNode.connect(this.reverbDryGain);
    this.reverbDryGain.connect(reverbSumNode);

    radioSumNode.connect(this.reverbConvolver);
    this.reverbConvolver.connect(this.reverbWetGain);
    this.reverbWetGain.connect(reverbSumNode);

    // 4. Dynamics Compressor + Master Out + Local Monitor + VAD Analyser
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -22;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.15;

    this.masterOutGain = ctx.createGain();
    this.localMonitorGain = ctx.createGain();
    this.localMonitorGain.gain.value = this.state.localMonitorEnabled ? 0.9 : 0;

    this.localAnalyser = ctx.createAnalyser();
    this.localAnalyser.fftSize = 256;
    this.localAnalyser.smoothingTimeConstant = 0.65;

    this.localDestNode = ctx.createMediaStreamDestination();

    reverbSumNode.connect(compressor);
    compressor.connect(this.masterOutGain);
    this.masterOutGain.connect(this.localDestNode);
    this.masterOutGain.connect(this.localAnalyser);
    this.masterOutGain.connect(this.localMonitorGain);
    this.localMonitorGain.connect(ctx.destination);

    this.applyVoiceModNodes();
    this.outboundStream = new MediaStream([
      ...this.localDestNode.stream.getAudioTracks(),
    ]);
  }

  private applyVoiceModNodes() {
    if (
      !this.audioCtx ||
      !this.dryPitchGain ||
      !this.wetPitchGain ||
      !this.modGain1 ||
      !this.modGain2 ||
      !this.radioDryGain ||
      !this.radioWetGain ||
      !this.radioShaperNode ||
      !this.reverbDryGain ||
      !this.reverbWetGain ||
      !this.masterOutGain
    ) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const vm = this.state.voiceMod;
    const isGlobalRadio = Boolean(this.liveCallState?.globalRadioMode);
    const isCutsceneMuted =
      Boolean(this.liveCallState?.cutsceneMuteAll) && this.role !== 'gm';

    // Mute check
    const effectiveMuted = this.state.muted || isCutsceneMuted;
    this.masterOutGain.gain.setTargetAtTime(effectiveMuted ? 0 : 1, now, 0.015);

    // Pitch shift (-12..+12 semitones)
    const semitones = vm.pitch;
    if (Math.abs(semitones) < 0.1) {
      this.dryPitchGain.gain.setTargetAtTime(1, now, 0.02);
      this.wetPitchGain.gain.setTargetAtTime(0, now, 0.02);
      this.modGain1.gain.setTargetAtTime(0, now, 0.02);
      this.modGain2.gain.setTargetAtTime(0, now, 0.02);
    } else {
      const ratio = Math.pow(2, semitones / 12);
      const slope = (1 - ratio) / 7;
      const modDepth = Math.max(-0.025, Math.min(0.025, slope * 0.5));
      this.dryPitchGain.gain.setTargetAtTime(0.15, now, 0.02);
      this.wetPitchGain.gain.setTargetAtTime(0.95, now, 0.02);
      this.modGain1.gain.setTargetAtTime(modDepth, now, 0.02);
      this.modGain2.gain.setTargetAtTime(-modDepth, now, 0.02);
    }

    // Radio drive (0..100%)
    const effectiveRadio = isGlobalRadio ? Math.max(76, vm.radioDrive) : vm.radioDrive;
    const radioMix = Math.min(1, Math.max(0, effectiveRadio / 100));
    this.radioShaperNode.curve = makeDistortionCurve(effectiveRadio * 0.85);
    this.radioDryGain.gain.setTargetAtTime(1 - radioMix * 0.88, now, 0.02);
    this.radioWetGain.gain.setTargetAtTime(radioMix * 1.15, now, 0.02);

    // Reverb (0..100%)
    const reverbMix = Math.min(1, Math.max(0, vm.reverb / 100));
    this.reverbDryGain.gain.setTargetAtTime(1 - reverbMix * 0.4, now, 0.02);
    this.reverbWetGain.gain.setTargetAtTime(reverbMix * 1.1, now, 0.02);
  }

  public setVoicePreset(presetId: VoiceEffectPresetId) {
    const found = VOICE_PRESET_DEFINITIONS.find((p) => p.id === presetId);
    if (!found) return;
    const wasRadio = this.state.voiceMod.squelchEnabled;
    this.state.voiceMod = { ...found.defaults };
    this.applyVoiceModNodes();
    if (found.defaults.squelchEnabled && !wasRadio) {
      playWalkieTalkieSquelch(this.audioCtx);
    }
    this.emit();
    void this.syncMyParticipantPatch({ voicePreset: presetId });
  }

  public updateVoiceMod(patch: Partial<VoiceModSettings>) {
    this.state.voiceMod = {
      ...this.state.voiceMod,
      ...patch,
    };
    this.applyVoiceModNodes();
    this.emit();
  }

  public setLocalMonitorEnabled(enabled: boolean) {
    this.state.localMonitorEnabled = enabled;
    if (this.localMonitorGain && this.audioCtx) {
      this.localMonitorGain.gain.setTargetAtTime(
        enabled ? 0.9 : 0,
        this.audioCtx.currentTime,
        0.02
      );
    }
    this.emit();
  }

  public setMuted(muted: boolean) {
    const wasMuted = this.state.muted;
    this.state.muted = muted;
    this.applyVoiceModNodes();
    if (
      wasMuted !== muted &&
      (this.state.voiceMod.squelchEnabled || this.liveCallState?.globalRadioMode)
    ) {
      playWalkieTalkieSquelch(this.audioCtx);
    }
    this.emit();
    void this.syncMyParticipantPatch({ muted });
  }

  public async setCameraEnabled(enabled: boolean) {
    if (!enabled) {
      if (this.rawCamStream) {
        this.rawCamStream.getTracks().forEach((t) => t.stop());
        this.rawCamStream = null;
      }
      if (this.outboundStream) {
        this.outboundStream.getVideoTracks().forEach((t) => {
          this.outboundStream?.removeTrack(t);
          t.stop();
        });
      }
      this.state.cameraEnabled = false;
      this.rebuildLocalStreamEntry();
      await this.replaceOutboundVideoTrack(null);
      this.emit();
      void this.syncMyParticipantPatch({ cameraEnabled: false });
      return;
    }

    try {
      // Strictly cap webcam capture at 360p (480x360 @ 18fps) to prevent browser lag
      const videoConstraints: MediaTrackConstraints = {
        width: { ideal: 480, max: 640 },
        height: { ideal: 360, max: 480 },
        frameRate: { ideal: 18, max: 24 },
        ...(this.state.videoInputId && this.state.videoInputId !== 'default'
          ? { deviceId: { exact: this.state.videoInputId } }
          : {}),
      };
      if (this.rawCamStream) {
        this.rawCamStream.getTracks().forEach((t) => t.stop());
      }
      this.rawCamStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: videoConstraints,
      });
      const videoTrack = this.rawCamStream.getVideoTracks()[0] || null;
      if (this.outboundStream && videoTrack) {
        this.outboundStream.getVideoTracks().forEach((t) => this.outboundStream?.removeTrack(t));
        this.outboundStream.addTrack(videoTrack);
      }
      this.state.cameraEnabled = Boolean(videoTrack);
      this.rebuildLocalStreamEntry();
      await this.replaceOutboundVideoTrack(videoTrack);
      this.emit();
      void this.syncMyParticipantPatch({
        cameraEnabled: Boolean(videoTrack),
        showWebcamOnToken: true,
      });
    } catch (err) {
      this.state.errorMessage =
        err instanceof Error
          ? err.message
          : 'Não foi possível ligar a câmera. Verifique as permissões do navegador.';
      this.emit();
    }
  }

  private rebuildLocalStreamEntry() {
    if (!this.state.currentUid) return;
    const tracks: MediaStreamTrack[] = [];
    if (this.localDestNode) {
      tracks.push(...this.localDestNode.stream.getAudioTracks());
    }
    if (this.rawCamStream) {
      tracks.push(...this.rawCamStream.getVideoTracks());
    }
    this.state.streamsByUid = {
      ...this.state.streamsByUid,
      [this.state.currentUid]: new MediaStream(tracks),
    };
  }

  private async replaceOutboundVideoTrack(newTrack: MediaStreamTrack | null) {
    for (const [peerUid, bundle] of this.peers) {
      const senders = bundle.pc.getSenders();
      const videoSender = senders.find((s) => s.track?.kind === 'video');
      if (videoSender) {
        await videoSender.replaceTrack(newTrack);
      } else if (newTrack && this.outboundStream) {
        bundle.pc.addTrack(newTrack, this.outboundStream);
        // Renegotiate offer so remote peer receives newly enabled 360p camera
        await this.sendOfferToPeer(peerUid, bundle.pc);
      }
    }
  }

  public async setAudioInputDevice(deviceId: string) {
    this.state.audioInputId = deviceId;
    this.emit();
    if (!this.state.joined) return;
    await this.setupAudioContextAndMic();
    const newAudioTrack = this.localDestNode?.stream.getAudioTracks()[0] || null;
    for (const [, bundle] of this.peers) {
      const audioSender = bundle.pc.getSenders().find((s) => s.track?.kind === 'audio');
      if (audioSender && newAudioTrack) {
        await audioSender.replaceTrack(newAudioTrack);
      }
    }
    this.rebuildLocalStreamEntry();
    this.emit();
  }

  public async setVideoInputDevice(deviceId: string) {
    this.state.videoInputId = deviceId;
    this.emit();
    if (this.state.joined && this.state.cameraEnabled) {
      await this.setCameraEnabled(true);
    }
  }

  public async setAudioOutputDevice(deviceId: string) {
    this.state.audioOutputId = deviceId;
    for (const [, bundle] of this.peers) {
      const el = bundle.audioEl as HTMLAudioElement & {
        setSinkId?: (id: string) => Promise<void>;
      };
      if (typeof el.setSinkId === 'function') {
        try {
          await el.setSinkId(deviceId === 'default' ? '' : deviceId);
        } catch {
          // Ignore unsupported sinkId
        }
      }
    }
    this.emit();
  }

  public setPeerVolume(uid: string, volume: number) {
    const clamped = Math.max(0, Math.min(2, volume));
    this.state.peerVolumes = {
      ...this.state.peerVolumes,
      [uid]: clamped,
    };
    this.refreshAllRemotePeerAudioGraphs();
    this.emit();
  }

  public setAmbienceVolume(volume: number) {
    this.state.ambienceVolume = Math.max(0, Math.min(1, volume));
    if (this.ambienceGain && this.audioCtx) {
      this.ambienceGain.gain.setTargetAtTime(
        this.state.ambienceVolume * 0.35,
        this.audioCtx.currentTime,
        0.04
      );
    }
    this.emit();
  }

  public async switchVoiceChannel(channelId: string) {
    this.state.currentChannelId = channelId;
    this.emit();
    await this.syncMyParticipantPatch({ channelId });
    if (this.liveCallState) {
      const ch = this.liveCallState.channels.find((c) => c.id === channelId);
      this.updateSubgroupAmbience(ch?.ambience || 'none');
      this.refreshAllRemotePeerAudioGraphs();
    }
  }

  private updateSubgroupAmbience(kind: VoiceSubgroupAmbience) {
    if (!this.audioCtx || !this.state.joined) return;
    if (this.activeAmbienceKind === kind && this.ambienceSource) return;

    this.stopSubgroupAmbience();
    this.activeAmbienceKind = kind;
    if (kind === 'none') return;

    const ctx = this.audioCtx;
    const bufferLen = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < bufferLen; i++) {
      const white = Math.random() * 2 - 1;
      if (kind === 'rain' || kind === 'radio_static') {
        data[i] = white * 0.5;
      } else if (kind === 'campfire') {
        const crackle = Math.random() > 0.996 ? (Math.random() * 2 - 1) * 1.4 : 0;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 1.8 + crackle;
      } else {
        // dungeon_wind / tavern_hum brown-like warm noise
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.5;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (kind === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.7;
    } else if (kind === 'campfire') {
      filter.type = 'lowpass';
      filter.frequency.value = 820;
    } else if (kind === 'dungeon_wind') {
      filter.type = 'bandpass';
      filter.frequency.value = 260;
      filter.Q.value = 2.2;
    } else if (kind === 'tavern_hum') {
      filter.type = 'lowpass';
      filter.frequency.value = 420;
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 1950;
      filter.Q.value = 1.6;
    }

    const gain = ctx.createGain();
    gain.gain.value = this.state.ambienceVolume * 0.32;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.ambienceSource = src;
    this.ambienceFilter = filter;
    this.ambienceGain = gain;
  }

  private stopSubgroupAmbience() {
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
        this.ambienceSource.disconnect();
      } catch {
        // Ignore
      }
      this.ambienceSource = null;
    }
    this.ambienceFilter = null;
    this.ambienceGain = null;
    this.activeAmbienceKind = 'none';
  }

  private async syncMyParticipantPatch(patch: Partial<CallParticipantState>) {
    if (!this.state.joined || !this.state.campaignId || !this.gmUid || !this.state.currentUid) {
      return;
    }
    const myUid = this.state.currentUid;
    await updateLiveCallStateDoc(this.state.campaignId, this.gmUid, (prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.uid === myUid ? { ...p, ...patch, updatedAtMs: Date.now() } : p
      ),
    }));
  }

  private startVadLoop() {
    if (this.vadIntervalId !== null) {
      window.clearInterval(this.vadIntervalId);
    }
    const localBuf = new Uint8Array(64);
    this.vadIntervalId = window.setInterval(() => {
      if (!this.state.joined) return;
      const nextSpeaking: Record<string, boolean> = {};

      // Local VAD
      if (this.localAnalyser && !this.state.muted) {
        this.localAnalyser.getByteFrequencyData(localBuf);
        let sum = 0;
        for (let i = 0; i < localBuf.length; i++) sum += localBuf[i];
        const avg = sum / localBuf.length;
        const isLocalSpeaking = avg > 16;
        nextSpeaking[this.state.currentUid] = isLocalSpeaking;

        if (isLocalSpeaking !== this.lastPublishedSpeaking) {
          this.lastPublishedSpeaking = isLocalSpeaking;
          void this.syncMyParticipantPatch({ isSpeaking: isLocalSpeaking });
        }
      } else {
        nextSpeaking[this.state.currentUid] = false;
      }

      // Remote peers VAD
      for (const [peerUid, bundle] of this.peers) {
        if (bundle.analyserNode && bundle.vadData) {
          bundle.analyserNode.getByteFrequencyData(bundle.vadData);
          let sum = 0;
          for (let i = 0; i < bundle.vadData.length; i++) sum += bundle.vadData[i];
          const avg = sum / bundle.vadData.length;
          nextSpeaking[peerUid] = avg > 14;
        }
      }

      // Also merge remote metadata fallback
      if (this.liveCallState) {
        for (const p of this.liveCallState.participants) {
          if (p.uid !== this.state.currentUid && !nextSpeaking[p.uid] && p.isSpeaking && !p.muted) {
            nextSpeaking[p.uid] = true;
          }
        }
      }

      let changed = false;
      const allKeys = new Set([
        ...Object.keys(this.state.speakingByUid),
        ...Object.keys(nextSpeaking),
      ]);
      for (const k of allKeys) {
        if (Boolean(this.state.speakingByUid[k]) !== Boolean(nextSpeaking[k])) {
          changed = true;
          break;
        }
      }
      if (changed) {
        this.state.speakingByUid = nextSpeaking;
        this.emit();
      }
    }, 150);
  }

  private subscribeToSignaling(campaignId: string, myUid: string) {
    if (this.unsubSignals) {
      this.unsubSignals();
    }
    const signalsRef = collection(db, 'campaigns', campaignId, 'callSignals');
    const q = query(signalsRef, where('toUid', '==', myUid));
    this.unsubSignals = onSnapshot(
      q,
      (snap) => {
        snap.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const data = change.doc.data() as WebRtcSignalDoc;
            void this.handleIncomingSignal(change.doc.id, data);
          }
        });
      },
      () => {
        // Ignore transient query errors
      }
    );
  }

  private async sendSignal(
    toUid: string,
    type: 'offer' | 'answer' | 'ice',
    payloadObj: unknown
  ) {
    if (!this.state.campaignId || !this.gmUid || !this.state.currentUid) return;
    const signalId = `sig_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const ref = doc(db, 'campaigns', this.state.campaignId, 'callSignals', signalId);
    try {
      await setDoc(
        ref,
        sanitizeForFirestore({
          campaignId: this.state.campaignId || '',
          gmUid: this.gmUid || '',
          fromUid: this.state.currentUid || '',
          toUid: toUid || '',
          type,
          payload: JSON.stringify(payloadObj ?? {}),
          timestampMs: Date.now(),
          createdAt: serverTimestamp(),
        })
      );
    } catch {
      // Ignore transient signaling failure
    }
  }

  private async ensurePeerConnection(peerUid: string, isInitiator: boolean) {
    let bundle = this.peers.get(peerUid);
    if (bundle) return bundle;

    const pc = new RTCPeerConnection(RTC_CONFIG);
    const remoteStream = new MediaStream();
    const audioEl = new Audio();
    audioEl.autoplay = true;
    audioEl.muted = true; // Audio is routed through Web Audio API PannerNode + GainNode

    bundle = {
      pc,
      stream: remoteStream,
      audioEl,
    };
    this.peers.set(peerUid, bundle);

    // Add local outbound audio + video tracks
    if (this.outboundStream) {
      this.outboundStream.getTracks().forEach((track) => {
        pc.addTrack(track, this.outboundStream!);
      });
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        void this.sendSignal(peerUid, 'ice', ev.candidate.toJSON());
      }
    };

    pc.ontrack = (ev) => {
      const incomingStream = ev.streams[0];
      if (incomingStream) {
        incomingStream.getTracks().forEach((t) => {
          if (!remoteStream.getTracks().some((existing) => existing.id === t.id)) {
            remoteStream.addTrack(t);
          }
        });
      } else if (ev.track) {
        remoteStream.addTrack(ev.track);
      }

      this.state.streamsByUid = {
        ...this.state.streamsByUid,
        [peerUid]: remoteStream,
      };
      this.setupRemotePeerAudioNodes(peerUid, bundle!);
      this.emit();
    };

    if (isInitiator) {
      await this.sendOfferToPeer(peerUid, pc);
    }

    return bundle;
  }

  private async sendOfferToPeer(peerUid: string, pc: RTCPeerConnection) {
    try {
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await pc.setLocalDescription(offer);
      await this.sendSignal(peerUid, 'offer', offer);
    } catch {
      // Ignore offer collision
    }
  }

  private async handleIncomingSignal(docId: string, signal: WebRtcSignalDoc) {
    // Delete consumed signal right away to keep collection clean
    if (this.state.campaignId) {
      void deleteDoc(
        doc(db, 'campaigns', this.state.campaignId, 'callSignals', docId)
      ).catch(() => {});
    }

    const peerUid = signal.fromUid;
    if (!peerUid || peerUid === this.state.currentUid) return;

    try {
      const bundle = await this.ensurePeerConnection(peerUid, false);
      const pc = bundle.pc;
      const parsed = JSON.parse(signal.payload);

      if (signal.type === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(parsed));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await this.sendSignal(peerUid, 'answer', answer);
      } else if (signal.type === 'answer') {
        if (pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(parsed));
        }
      } else if (signal.type === 'ice') {
        if (parsed && pc.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(parsed));
        }
      }
    } catch {
      // Ignore out-of-order WebRTC state signals
    }
  }

  private setupRemotePeerAudioNodes(peerUid: string, bundle: RemotePeerBundle) {
    if (!this.audioCtx || bundle.sourceNode) return;
    if (bundle.stream.getAudioTracks().length === 0) return;

    try {
      const ctx = this.audioCtx;
      bundle.audioEl.srcObject = bundle.stream;

      const sourceNode = ctx.createMediaStreamSource(bundle.stream);
      const gainNode = ctx.createGain();
      const pannerNode = ctx.createPanner();
      pannerNode.panningModel = 'HRTF';
      pannerNode.distanceModel = 'inverse';
      pannerNode.refDistance = 1;
      pannerNode.maxDistance = 12;
      pannerNode.rolloffFactor = 1.1;

      const analyserNode = ctx.createAnalyser();
      analyserNode.fftSize = 128;

      sourceNode.connect(gainNode);
      gainNode.connect(pannerNode);
      pannerNode.connect(analyserNode);
      analyserNode.connect(ctx.destination);

      bundle.sourceNode = sourceNode;
      bundle.gainNode = gainNode;
      bundle.pannerNode = pannerNode;
      bundle.analyserNode = analyserNode;
      bundle.vadData = new Uint8Array(analyserNode.frequencyBinCount);

      this.refreshAllRemotePeerAudioGraphs();
    } catch {
      // Ignore Web Audio graph error
    }
  }

  private refreshAllRemotePeerAudioGraphs() {
    if (!this.audioCtx || !this.liveCallState) return;
    const now = this.audioCtx.currentTime;
    const call = this.liveCallState;
    const myParticipant = call.participants.find((p) => p.uid === this.state.currentUid);
    const myChannelId = myParticipant?.channelId || this.state.currentChannelId;

    // Resolve listener position (center 0.5, 0.5 or my linked token)
    let listenerX = myParticipant?.spatialX ?? 0.5;
    let listenerY = myParticipant?.spatialY ?? 0.5;
    if (call.syncSpatialWithTokens && myParticipant?.linkedTokenId) {
      const myToken = this.latestTokens.find((t) => t.id === myParticipant.linkedTokenId);
      if (myToken) {
        listenerX = myToken.x;
        listenerY = myToken.y;
      }
    }

    for (const [peerUid, bundle] of this.peers) {
      if (!bundle.gainNode || !bundle.pannerNode) continue;
      const peerState = call.participants.find((p) => p.uid === peerUid);
      const baseVol = this.state.peerVolumes[peerUid] ?? 1.0;

      // Determine audibility based on Whisper, Cutscene Mute, and Voice Subgroup
      let channelMultiplier = 1.0;

      // 1. Cutscene server mute (mutes all players, GM remains audible everywhere)
      if (call.cutsceneMuteAll && peerState?.role !== 'gm') {
        channelMultiplier = 0;
      }

      // 2. Active Whisper isolation
      const whisper: ActiveCallWhisper | null | undefined = call.activeWhisper;
      if (whisper) {
        const amInWhisper =
          whisper.fromUid === this.state.currentUid ||
          whisper.toUid === this.state.currentUid;
        const peerInWhisper =
          whisper.fromUid === peerUid || whisper.toUid === peerUid;

        if (amInWhisper) {
          // While whispering, only hear the whisper partner loudly; dim others to 12%
          channelMultiplier = peerInWhisper ? 1.15 : 0.12;
        } else if (peerInWhisper) {
          // Others outside the private whisper cannot hear the whisperers!
          channelMultiplier = 0;
        }
      } else if (peerState && peerState.channelId !== myChannelId) {
        // 3. Different subgroup channel: isolated
        channelMultiplier = 0;
      }

      if (peerState?.muted) {
        channelMultiplier = 0;
      }

      bundle.gainNode.gain.setTargetAtTime(
        baseVol * channelMultiplier,
        now,
        0.025
      );

      // 4. 3D Spatial Panner (HRTF)
      if (!call.spatialAudioEnabled) {
        bundle.pannerNode.positionX.setTargetAtTime(0, now, 0.03);
        bundle.pannerNode.positionY.setTargetAtTime(0, now, 0.03);
        bundle.pannerNode.positionZ.setTargetAtTime(-0.5, now, 0.03);
      } else {
        let peerX = peerState?.spatialX ?? 0.5;
        let peerY = peerState?.spatialY ?? 0.5;
        if (call.syncSpatialWithTokens && peerState?.linkedTokenId) {
          const peerToken = this.latestTokens.find(
            (t) => t.id === peerState.linkedTokenId
          );
          if (peerToken) {
            peerX = peerToken.x;
            peerY = peerToken.y;
          }
        }
        // Map normalized delta (-1..+1) to 3D space meters (-4.5m..+4.5m)
        const dx = (peerX - listenerX) * 8;
        const dz = (peerY - listenerY) * 8;
        bundle.pannerNode.positionX.setTargetAtTime(dx, now, 0.04);
        bundle.pannerNode.positionY.setTargetAtTime(0, now, 0.04);
        bundle.pannerNode.positionZ.setTargetAtTime(dz, now, 0.04);
      }
    }
  }

  private closePeer(peerUid: string) {
    const bundle = this.peers.get(peerUid);
    if (!bundle) return;
    try {
      bundle.sourceNode?.disconnect();
      bundle.gainNode?.disconnect();
      bundle.pannerNode?.disconnect();
      bundle.analyserNode?.disconnect();
      bundle.pc.close();
    } catch {
      // Ignore cleanup error
    }
    this.peers.delete(peerUid);
    const nextStreams = { ...this.state.streamsByUid };
    delete nextStreams[peerUid];
    this.state.streamsByUid = nextStreams;
    this.emit();
  }
}

export const voiceCallEngine = new VoiceCallController();
