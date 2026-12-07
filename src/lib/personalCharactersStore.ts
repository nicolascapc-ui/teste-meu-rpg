import { CharacterSheet, SheetBlock } from '../types/vtt';

const STORAGE_PREFIX = 'folio_vtt_personal_characters_v1';

function getStorageKey(uid?: string): string {
  return uid ? `${STORAGE_PREFIX}_${uid}` : STORAGE_PREFIX;
}

function makeCharId(): string {
  return `pchr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function loadPersonalCharacters(uid?: string): CharacterSheet[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string');
  } catch {
    return [];
  }
}

function persistPersonalCharacters(list: CharacterSheet[], uid?: string): CharacterSheet[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getStorageKey(uid), JSON.stringify(list));
    } catch {
      // Ignore storage quota errors
    }
  }
  return list;
}

export function savePersonalCharacter(
  input: {
    id?: string;
    name: string;
    subtitle?: string;
    bio?: string;
    templateId?: string;
    mode?: 'modular' | 'pdf';
    avatarUrl?: string;
    avatarMediaId?: string;
    pdfUrl?: string;
    pdfMediaId?: string;
    pdfFileName?: string;
    blocks: SheetBlock[];
  },
  uid = 'local_player',
  userName = 'Jogador'
): { saved: CharacterSheet; list: CharacterSheet[] } {
  const current = loadPersonalCharacters(uid);
  const now = Date.now();
  const clonedBlocks: SheetBlock[] = (input.blocks || []).map((b, idx) => ({
    ...b,
    id: b.id || `blk_${now.toString(36)}_${idx}`,
  }));

  const existingIdx = input.id ? current.findIndex((c) => c.id === input.id) : -1;
  const saved: CharacterSheet = {
    id: existingIdx >= 0 ? current[existingIdx].id : input.id || makeCharId(),
    campaignId: 'personal_vault',
    gmUid: uid,
    ownerUid: uid,
    ownerName: userName,
    name: input.name.trim() || 'Novo Personagem',
    subtitle: (input.subtitle ?? 'Ficha Personalizada').trim(),
    bio: input.bio || '',
    templateId: (input.templateId || 'Sistema Livre').trim(),
    mode: input.mode || 'modular',
    avatarUrl: input.avatarUrl || '',
    avatarMediaId: input.avatarMediaId || '',
    pdfUrl: input.pdfUrl || '',
    pdfMediaId: input.pdfMediaId || '',
    pdfFileName: input.pdfFileName || '',
    blocks: clonedBlocks,
    createdAt: existingIdx >= 0 ? current[existingIdx].createdAt : now,
    updatedAt: now,
  };

  const next =
    existingIdx >= 0
      ? current.map((item, i) => (i === existingIdx ? saved : item))
      : [saved, ...current];

  persistPersonalCharacters(next, uid);
  return { saved, list: next };
}

export function updatePersonalCharacter(
  sheetId: string,
  updates: Partial<CharacterSheet>,
  uid?: string
): CharacterSheet[] {
  const current = loadPersonalCharacters(uid);
  const next = current.map((c) =>
    c.id === sheetId
      ? {
          ...c,
          ...updates,
          id: c.id,
          updatedAt: Date.now(),
        }
      : c
  );
  return persistPersonalCharacters(next, uid);
}

export function deletePersonalCharacter(sheetId: string, uid?: string): CharacterSheet[] {
  const current = loadPersonalCharacters(uid);
  const next = current.filter((c) => c.id !== sheetId);
  return persistPersonalCharacters(next, uid);
}
