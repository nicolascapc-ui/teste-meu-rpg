import type { SheetBlock } from '../types/vtt';
import { recalculateDerivedBars } from './sheetIntelligence';
import {
  T20_OFFICIAL_CLASSES,
  T20_OFFICIAL_DIVINDADES,
  T20_OFFICIAL_ORIGENS,
  T20_OFFICIAL_RACAS,
} from './tormenta20OfficialData';

export type T20AttributeId = 'for' | 'des' | 'con' | 'int' | 'sab' | 'car';

export type T20Size = 'Minúsculo' | 'Pequeno' | 'Médio' | 'Grande' | 'Enorme' | 'Colossal';

export type T20SkillId =
  | 'acrobacia'
  | 'adestramento'
  | 'atletismo'
  | 'atuacao'
  | 'cavalgar'
  | 'conhecimento'
  | 'cura'
  | 'diplomacia'
  | 'enganacao'
  | 'fortitude'
  | 'furtividade'
  | 'guerra'
  | 'iniciativa'
  | 'intimidacao'
  | 'intuicao'
  | 'investigacao'
  | 'jogatina'
  | 'ladinagem'
  | 'luta'
  | 'misticismo'
  | 'nobreza'
  | 'oficio_1'
  | 'oficio_2'
  | 'oficio_3'
  | 'oficio_4'
  | 'percepcao'
  | 'pilotagem'
  | 'pontaria'
  | 'reflexos'
  | 'religiao'
  | 'sobrevivencia'
  | 'vontade';

export interface T20AttributeMeta {
  id: T20AttributeId;
  namePt: string;
  abbrPt: string;
  sheetLabel: string;
}

export const T20_ATTRIBUTES: T20AttributeMeta[] = [
  { id: 'for', namePt: 'Força', abbrPt: 'FOR', sheetLabel: 'Força' },
  { id: 'des', namePt: 'Destreza', abbrPt: 'DES', sheetLabel: 'Destreza' },
  { id: 'con', namePt: 'Constituição', abbrPt: 'CON', sheetLabel: 'Constituição' },
  { id: 'int', namePt: 'Inteligência', abbrPt: 'INT', sheetLabel: 'Inteligência' },
  { id: 'sab', namePt: 'Sabedoria', abbrPt: 'SAB', sheetLabel: 'Sabedoria' },
  { id: 'car', namePt: 'Carisma', abbrPt: 'CAR', sheetLabel: 'Carisma' },
];

export const T20_ATTRIBUTE_BY_ID: Record<T20AttributeId, T20AttributeMeta> = {
  for: T20_ATTRIBUTES[0],
  des: T20_ATTRIBUTES[1],
  con: T20_ATTRIBUTES[2],
  int: T20_ATTRIBUTES[3],
  sab: T20_ATTRIBUTES[4],
  car: T20_ATTRIBUTES[5],
};

export interface T20SkillMeta {
  id: T20SkillId;
  namePt: string;
  sheetLabel: string;
  attribute: T20AttributeId;
  onlyTrained: boolean;
  armorPenalty: boolean;
}

export const T20_SKILLS: T20SkillMeta[] = [
  { id: 'acrobacia', namePt: 'Acrobacia', sheetLabel: 'Acrobacia', attribute: 'des', onlyTrained: false, armorPenalty: true },
  { id: 'adestramento', namePt: 'Adestramento', sheetLabel: 'Adestramento', attribute: 'car', onlyTrained: true, armorPenalty: false },
  { id: 'atletismo', namePt: 'Atletismo', sheetLabel: 'Atletismo', attribute: 'for', onlyTrained: false, armorPenalty: false },
  { id: 'atuacao', namePt: 'Atuação', sheetLabel: 'Atuação', attribute: 'car', onlyTrained: false, armorPenalty: false },
  { id: 'cavalgar', namePt: 'Cavalgar', sheetLabel: 'Cavalgar', attribute: 'des', onlyTrained: false, armorPenalty: false },
  { id: 'conhecimento', namePt: 'Conhecimento', sheetLabel: 'Conhecimento', attribute: 'int', onlyTrained: true, armorPenalty: false },
  { id: 'cura', namePt: 'Cura', sheetLabel: 'Cura', attribute: 'sab', onlyTrained: false, armorPenalty: false },
  { id: 'diplomacia', namePt: 'Diplomacia', sheetLabel: 'Diplomacia', attribute: 'car', onlyTrained: false, armorPenalty: false },
  { id: 'enganacao', namePt: 'Enganação', sheetLabel: 'Enganação', attribute: 'car', onlyTrained: false, armorPenalty: false },
  { id: 'fortitude', namePt: 'Fortitude', sheetLabel: 'Fortitude', attribute: 'con', onlyTrained: false, armorPenalty: false },
  { id: 'furtividade', namePt: 'Furtividade', sheetLabel: 'Furtividade', attribute: 'des', onlyTrained: false, armorPenalty: true },
  { id: 'guerra', namePt: 'Guerra', sheetLabel: 'Guerra', attribute: 'int', onlyTrained: true, armorPenalty: false },
  { id: 'iniciativa', namePt: 'Iniciativa', sheetLabel: 'Iniciativa', attribute: 'des', onlyTrained: false, armorPenalty: false },
  { id: 'intimidacao', namePt: 'Intimidação', sheetLabel: 'Intimidação', attribute: 'car', onlyTrained: false, armorPenalty: false },
  { id: 'intuicao', namePt: 'Intuição', sheetLabel: 'Intuição', attribute: 'sab', onlyTrained: false, armorPenalty: false },
  { id: 'investigacao', namePt: 'Investigação', sheetLabel: 'Investigação', attribute: 'int', onlyTrained: false, armorPenalty: false },
  { id: 'jogatina', namePt: 'Jogatina', sheetLabel: 'Jogatina', attribute: 'car', onlyTrained: false, armorPenalty: false },
  { id: 'ladinagem', namePt: 'Ladinagem', sheetLabel: 'Ladinagem', attribute: 'des', onlyTrained: false, armorPenalty: true },
  { id: 'luta', namePt: 'Luta', sheetLabel: 'Luta', attribute: 'for', onlyTrained: false, armorPenalty: false },
  { id: 'misticismo', namePt: 'Misticismo', sheetLabel: 'Misticismo', attribute: 'int', onlyTrained: true, armorPenalty: false },
  { id: 'nobreza', namePt: 'Nobreza', sheetLabel: 'Nobreza', attribute: 'int', onlyTrained: true, armorPenalty: false },
  { id: 'oficio_1', namePt: 'Ofício (1)', sheetLabel: 'Ofício (Especialidade 1)', attribute: 'int', onlyTrained: true, armorPenalty: false },
  { id: 'oficio_2', namePt: 'Ofício (2)', sheetLabel: 'Ofício (Especialidade 2)', attribute: 'int', onlyTrained: true, armorPenalty: false },
  { id: 'oficio_3', namePt: 'Ofício (3)', sheetLabel: 'Ofício (Especialidade 3)', attribute: 'int', onlyTrained: true, armorPenalty: false },
  { id: 'oficio_4', namePt: 'Ofício (4)', sheetLabel: 'Ofício (Especialidade 4)', attribute: 'int', onlyTrained: true, armorPenalty: false },
  { id: 'percepcao', namePt: 'Percepção', sheetLabel: 'Percepção', attribute: 'sab', onlyTrained: false, armorPenalty: false },
  { id: 'pilotagem', namePt: 'Pilotagem', sheetLabel: 'Pilotagem', attribute: 'des', onlyTrained: true, armorPenalty: false },
  { id: 'pontaria', namePt: 'Pontaria', sheetLabel: 'Pontaria', attribute: 'des', onlyTrained: false, armorPenalty: false },
  { id: 'reflexos', namePt: 'Reflexos', sheetLabel: 'Reflexos', attribute: 'des', onlyTrained: false, armorPenalty: false },
  { id: 'religiao', namePt: 'Religião', sheetLabel: 'Religião', attribute: 'sab', onlyTrained: true, armorPenalty: false },
  { id: 'sobrevivencia', namePt: 'Sobrevivência', sheetLabel: 'Sobrevivência', attribute: 'sab', onlyTrained: false, armorPenalty: false },
  { id: 'vontade', namePt: 'Vontade', sheetLabel: 'Vontade', attribute: 'sab', onlyTrained: false, armorPenalty: false },
];

export const T20_SKILL_BY_ID: Record<T20SkillId, T20SkillMeta> = T20_SKILLS.reduce(
  (acc, sk) => {
    acc[sk.id] = sk;
    return acc;
  },
  {} as Record<T20SkillId, T20SkillMeta>
);

export const T20_SIZES: T20Size[] = ['Minúsculo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Colossal'];

export const T20_DIVINDADES: string[] = T20_OFFICIAL_DIVINDADES;

export interface T20AttributeChoiceRule {
  count: number;
  value: number;
  options: T20AttributeId[];
  label: string;
}

export interface T20RaceRule {
  id: string;
  name: string;
  tamanho: T20Size;
  deslocamento: number;
  fixedAttributes: Partial<Record<T20AttributeId, number>>;
  attributeChoice?: T20AttributeChoiceRule;
  vidaExtra?: number;
  vidaExtraPorNivel?: number;
  manaExtraPorNivel?: number;
  outrosDefesa?: number;
  skillBonuses?: Partial<Record<T20SkillId, number>>;
  features: string[];
  isHomebrew?: boolean;
  homebrewScope?: 'personal' | 'campaign';
  creatorName?: string;
}

export interface T20OriginRule {
  id: string;
  name: string;
  itensIniciais: string[];
  benefitCount: number;
  pericias: T20SkillId[];
  poderes: string[];
  isHomebrew?: boolean;
  homebrewScope?: 'personal' | 'campaign';
  creatorName?: string;
}

export interface T20SpellcastingRule {
  tipo: 'arcana' | 'divina';
  atributoChaveOpcoes: ('int' | 'sab' | 'car')[];
  circuloPorNivel: Record<number, number>;
}

export interface T20ClassRule {
  id: string;
  name: string;
  pvInicial: number;
  pvPorNivel: number;
  pmPorNivel: number;
  periciasFixas: T20SkillId[];
  periciasEscolha: {
    count: number;
    options: T20SkillId[];
  };
  proficiencias: string;
  conjuracao: T20SpellcastingRule | null;
  levelFeatures: Record<number, string[]>;
  isHomebrew?: boolean;
  homebrewScope?: 'personal' | 'campaign';
  creatorName?: string;
}

export interface T20Ruleset {
  races: T20RaceRule[];
  origins: T20OriginRule[];
  classes: T20ClassRule[];
}

export type T20HomebrewCategory = 'class' | 'species' | 'background';

export interface T20HomebrewDoc {
  id: string;
  systemId: 'tormenta20_jda';
  category: T20HomebrewCategory;
  name: string;
  scope: 'personal' | 'campaign';
  campaignId?: string;
  gmUid?: string;
  creatorUid: string;
  creatorName: string;
  payloadJson: string;
  updatedAtMs: number;
}

export interface T20BuildState {
  level: number;
  raceId: string;
  originId: string;
  classId: string;
  deity?: string;
  size?: T20Size;
  raceAttributeChoices: T20AttributeId[];
  classSkillIds: T20SkillId[];
  originSkillIds: T20SkillId[];
  originPowers: string[];
  spellAttribute?: 'int' | 'sab' | 'car';
  addOriginItems?: boolean;
  appliedAttrDeltas?: Partial<Record<T20AttributeId, number>>;
  appliedSkillOthers?: Partial<Record<T20SkillId, number>>;
  appliedDefenseDelta?: number;
  appliedVidaExtraDelta?: number;
  appliedVidaExtraPerLevelDelta?: number;
  appliedManaExtraPerLevelDelta?: number;
  appliedTrainedSkills?: T20SkillId[];
  appliedOriginItems?: string[];
}

export const T20_OFFICIAL_RULESET: T20Ruleset = {
  races: T20_OFFICIAL_RACAS,
  origins: T20_OFFICIAL_ORIGENS,
  classes: T20_OFFICIAL_CLASSES,
};

// -----------------------------------------------------------------------------
// LocalStorage Fallback & Cloud Merging for Tormenta 20 Homebrews
// -----------------------------------------------------------------------------
const LOCAL_T20_HB_PREFIX = 'folio_vtt_t20_homebrew_v1_';

export function loadLocalT20Homebrews(userId?: string): T20HomebrewDoc[] {
  if (typeof window === 'undefined') return [];
  try {
    const key = `${LOCAL_T20_HB_PREFIX}${userId || 'anon'}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is T20HomebrewDoc =>
        item &&
        typeof item === 'object' &&
        item.systemId === 'tormenta20_jda' &&
        typeof item.id === 'string' &&
        typeof item.payloadJson === 'string' &&
        (item.category === 'class' || item.category === 'species' || item.category === 'background')
    );
  } catch {
    return [];
  }
}

export function saveLocalT20Homebrew(docItem: T20HomebrewDoc, userId?: string): T20HomebrewDoc[] {
  const existing = loadLocalT20Homebrews(userId);
  const next = [docItem, ...existing.filter((item) => item.id !== docItem.id)];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${LOCAL_T20_HB_PREFIX}${userId || 'anon'}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function deleteLocalT20Homebrew(ruleId: string, userId?: string): T20HomebrewDoc[] {
  const existing = loadLocalT20Homebrews(userId);
  const next = existing.filter((item) => item.id !== ruleId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${LOCAL_T20_HB_PREFIX}${userId || 'anon'}`, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function mergeT20Rulesets(homebrews: T20HomebrewDoc[]): T20Ruleset {
  const races: T20RaceRule[] = [...T20_OFFICIAL_RULESET.races];
  const origins: T20OriginRule[] = [...T20_OFFICIAL_RULESET.origins];
  const classes: T20ClassRule[] = [...T20_OFFICIAL_RULESET.classes];

  const seenIds = new Set<string>();
  const sorted = [...homebrews].sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));

  for (const hb of sorted) {
    if (!hb || seenIds.has(hb.id)) continue;
    seenIds.add(hb.id);
    try {
      const parsed = JSON.parse(hb.payloadJson);
      if (!parsed || typeof parsed !== 'object') continue;
      if (hb.category === 'species') {
        races.push({
          ...(parsed as T20RaceRule),
          id: hb.id,
          name: String(parsed.name || hb.name || 'Raça Homebrew'),
          tamanho: T20_SIZES.includes(parsed.tamanho) ? parsed.tamanho : 'Médio',
          deslocamento: Math.max(3, Number(parsed.deslocamento) || 9),
          fixedAttributes: parsed.fixedAttributes && typeof parsed.fixedAttributes === 'object' ? parsed.fixedAttributes : {},
          features: Array.isArray(parsed.features) ? parsed.features.map(String).filter(Boolean) : [],
          isHomebrew: true,
          homebrewScope: hb.scope,
          creatorName: hb.creatorName,
        });
      } else if (hb.category === 'background') {
        origins.push({
          ...(parsed as T20OriginRule),
          id: hb.id,
          name: String(parsed.name || hb.name || 'Origem Homebrew'),
          itensIniciais: Array.isArray(parsed.itensIniciais) ? parsed.itensIniciais.map(String).filter(Boolean) : [],
          benefitCount: Math.max(1, Math.min(4, Number(parsed.benefitCount) || 2)),
          pericias: Array.isArray(parsed.pericias) ? parsed.pericias : [],
          poderes: Array.isArray(parsed.poderes) ? parsed.poderes.map(String).filter(Boolean) : [],
          isHomebrew: true,
          homebrewScope: hb.scope,
          creatorName: hb.creatorName,
        });
      } else if (hb.category === 'class') {
        classes.push({
          ...(parsed as T20ClassRule),
          id: hb.id,
          name: String(parsed.name || hb.name || 'Classe Homebrew'),
          pvInicial: Math.max(4, Number(parsed.pvInicial) || 12),
          pvPorNivel: Math.max(1, Number(parsed.pvPorNivel) || 3),
          pmPorNivel: Math.max(0, Number(parsed.pmPorNivel) || 3),
          periciasFixas: Array.isArray(parsed.periciasFixas) ? parsed.periciasFixas : [],
          periciasEscolha: {
            count: Math.max(0, Number(parsed.periciasEscolha?.count) || 2),
            options: Array.isArray(parsed.periciasEscolha?.options) ? parsed.periciasEscolha.options : [],
          },
          proficiencias: String(parsed.proficiencias || 'Armas simples.'),
          conjuracao: parsed.conjuracao || null,
          levelFeatures: parsed.levelFeatures && typeof parsed.levelFeatures === 'object' ? parsed.levelFeatures : {},
          isHomebrew: true,
          homebrewScope: hb.scope,
          creatorName: hb.creatorName,
        });
      }
    } catch {
      // Ignore malformed homebrew JSON
    }
  }

  return { races, origins, classes };
}

// -----------------------------------------------------------------------------
// Helper Calculations
// -----------------------------------------------------------------------------
export function getT20HalfLevel(level: number): number {
  const lv = Math.max(1, Math.min(20, Math.floor(level || 1)));
  return Math.floor(lv / 2);
}

export function getT20TrainingBonus(level: number): number {
  const lv = Math.max(1, Math.min(20, Math.floor(level || 1)));
  if (lv >= 15) return 6;
  if (lv >= 7) return 4;
  return 2;
}

export function getT20MaxSpellCircle(cls: T20ClassRule | undefined, level: number): number {
  if (!cls?.conjuracao?.circuloPorNivel) return 0;
  const lv = Math.max(1, Math.min(20, Math.floor(level || 1)));
  let maxCircle = 0;
  for (const [reqLvStr, circle] of Object.entries(cls.conjuracao.circuloPorNivel)) {
    const reqLv = Number(reqLvStr);
    if (Number.isFinite(reqLv) && lv >= reqLv && Number(circle) > maxCircle) {
      maxCircle = Number(circle);
    }
  }
  return maxCircle;
}

export function getT20ClassFeaturesUpToLevel(
  cls: T20ClassRule,
  level: number
): { namedFeatures: { level: number; text: string }[]; classPowerCount: number } {
  const lv = Math.max(1, Math.min(20, Math.floor(level || 1)));
  const namedFeatures: { level: number; text: string }[] = [];
  let classPowerCount = 0;
  for (let i = 1; i <= lv; i++) {
    const feats = cls.levelFeatures?.[i] || [];
    for (const f of feats) {
      const trimmed = String(f || '').trim();
      if (!trimmed) continue;
      if (trimmed.toLowerCase() === 'poder de classe') {
        classPowerCount += 1;
      } else {
        namedFeatures.push({ level: i, text: trimmed });
      }
    }
  }
  return { namedFeatures, classPowerCount };
}

export function formatT20RaceAttributesSummary(race: T20RaceRule): string {
  const parts: string[] = [];
  for (const attr of T20_ATTRIBUTES) {
    const v = race.fixedAttributes?.[attr.id];
    if (typeof v === 'number' && v !== 0) {
      parts.push(`${attr.abbrPt} ${v > 0 ? `+${v}` : v}`);
    }
  }
  if (race.attributeChoice) {
    parts.push(
      `+${race.attributeChoice.value} em ${race.attributeChoice.count} atributos${
        race.attributeChoice.options.length < 6
          ? ` (exceto ${T20_ATTRIBUTES.filter((a) => !race.attributeChoice!.options.includes(a.id))
              .map((a) => a.abbrPt)
              .join(', ')})`
          : ''
      }`
    );
  }
  return parts.join(', ') || 'Sem modificadores fixos';
}

// -----------------------------------------------------------------------------
// Sheet Block Read / Write / Level-Up Automation
// -----------------------------------------------------------------------------
const AUTO_HEADER_START = '=== AUTOMAÇÃO TORMENTA 20 (JdA) ===';
const AUTO_HEADER_END = '=== NOTAS MANUAIS ===';

function normalizeLabel(label: string): string {
  return String(label || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function findBlockIdx(blocks: SheetBlock[], label: string): number {
  const target = normalizeLabel(label);
  return blocks.findIndex((b) => normalizeLabel(b.label) === target);
}

function preserveManualNotes(existingText: string | undefined, autoSection: string): string {
  const raw = String(existingText || '');
  const endIdx = raw.indexOf(AUTO_HEADER_END);
  const startIdx = raw.indexOf(AUTO_HEADER_START);
  let manualPart = '';
  if (endIdx >= 0) {
    manualPart = raw.slice(endIdx + AUTO_HEADER_END.length).trim();
  } else if (startIdx >= 0) {
    manualPart = '';
  } else {
    manualPart = raw.trim();
  }
  return `${AUTO_HEADER_START}\n${autoSection.trim()}\n\n${AUTO_HEADER_END}${manualPart ? `\n${manualPart}` : '\n'}`;
}

export function readT20BuildStateFromBlocks(
  blocks: SheetBlock[],
  ruleset: T20Ruleset = T20_OFFICIAL_RULESET
): T20BuildState | null {
  const classIdx = findBlockIdx(blocks, 'Classe');
  if (classIdx >= 0 && blocks[classIdx].t20BuildJson) {
    try {
      const parsed = JSON.parse(blocks[classIdx].t20BuildJson!) as T20BuildState;
      if (parsed && typeof parsed === 'object') {
        const levelIdx = findBlockIdx(blocks, 'Nível');
        const currentLevel =
          levelIdx >= 0
            ? Math.max(1, Math.min(20, Math.floor(Number(blocks[levelIdx].value) || 1)))
            : parsed.level || 1;
        return {
          ...parsed,
          level: currentLevel,
          raceAttributeChoices: Array.isArray(parsed.raceAttributeChoices) ? parsed.raceAttributeChoices : [],
          classSkillIds: Array.isArray(parsed.classSkillIds) ? parsed.classSkillIds : [],
          originSkillIds: Array.isArray(parsed.originSkillIds) ? parsed.originSkillIds : [],
          originPowers: Array.isArray(parsed.originPowers) ? parsed.originPowers : [],
        };
      }
    } catch {
      // Fall through to heuristic detection
    }
  }

  // Heuristic inference from existing text fields (supports older Tormenta 20 v1 sheets)
  const levelIdx = findBlockIdx(blocks, 'Nível');
  const raceIdx = findBlockIdx(blocks, 'Raça');
  const originIdx = findBlockIdx(blocks, 'Origem');
  const deityIdx = findBlockIdx(blocks, 'Divindade');
  const sizeIdx = findBlockIdx(blocks, 'Tamanho');

  const classText = classIdx >= 0 ? String(blocks[classIdx].text || '').trim() : '';
  const raceText = raceIdx >= 0 ? String(blocks[raceIdx].text || '').trim() : '';
  const originText = originIdx >= 0 ? String(blocks[originIdx].text || '').trim() : '';
  const deityText = deityIdx >= 0 ? String(blocks[deityIdx].text || '').trim() : '';
  const sizeText = sizeIdx >= 0 ? String(blocks[sizeIdx].text || '').trim() : '';

  const matchedClass = ruleset.classes.find(
    (c) => normalizeLabel(c.name) === normalizeLabel(classText)
  );
  const matchedRace = ruleset.races.find(
    (r) => normalizeLabel(r.name) === normalizeLabel(raceText)
  );
  const matchedOrigin = ruleset.origins.find(
    (o) => normalizeLabel(o.name) === normalizeLabel(originText)
  );

  if (!matchedClass && !matchedRace && !matchedOrigin) return null;

  const currentLevel =
    levelIdx >= 0 ? Math.max(1, Math.min(20, Math.floor(Number(blocks[levelIdx].value) || 1))) : 1;

  return {
    level: currentLevel,
    raceId: matchedRace?.id || '',
    originId: matchedOrigin?.id || '',
    classId: matchedClass?.id || '',
    deity: deityText || '',
    size: T20_SIZES.includes(sizeText as T20Size) ? (sizeText as T20Size) : undefined,
    raceAttributeChoices: [],
    classSkillIds: [],
    originSkillIds: [],
    originPowers: [],
  };
}

function buildAutoFeaturesSummary(params: {
  level: number;
  race?: T20RaceRule;
  origin?: T20OriginRule;
  cls?: T20ClassRule;
  deity?: string;
  spellAttr?: 'int' | 'sab' | 'car';
  originSkillIds: T20SkillId[];
  originPowers: string[];
}): string {
  const lines: string[] = [];
  const { level, race, origin, cls, deity, spellAttr, originSkillIds, originPowers } = params;

  if (cls) {
    lines.push(`▸ CLASSE: ${cls.name} (Nível ${level}) — PV: ${cls.pvInicial} + ${cls.pvPorNivel}/nv · PM: ${cls.pmPorNivel}/nv`);
    if (cls.proficiencias) {
      lines.push(`  Proficiências: ${cls.proficiencias}`);
    }
    if (cls.conjuracao) {
      const circle = getT20MaxSpellCircle(cls, level);
      const attrAbbr = (spellAttr || cls.conjuracao.atributoChaveOpcoes[0] || 'sab').toUpperCase();
      lines.push(
        `  Conjuração (${cls.conjuracao.tipo === 'arcana' ? 'Arcana' : 'Divina'} · ${attrAbbr}): até ${circle}º Círculo desbloqueado`
      );
    }
    const { namedFeatures, classPowerCount } = getT20ClassFeaturesUpToLevel(cls, level);
    if (classPowerCount > 0) {
      lines.push(`  • Poderes de Classe acumulados (Nv 2–${level}): ${classPowerCount} escolha(s)`);
    }
    for (const nf of namedFeatures) {
      lines.push(`  • [Nv ${nf.level}] ${nf.text}`);
    }
  }

  if (race) {
    lines.push('');
    lines.push(
      `▸ RAÇA: ${race.name} (${race.tamanho} · Deslocamento ${race.deslocamento}m · ${formatT20RaceAttributesSummary(race)})`
    );
    for (const feat of race.features) {
      lines.push(`  • ${feat}`);
    }
  }

  if (origin) {
    lines.push('');
    lines.push(`▸ ORIGEM: ${origin.name}`);
    const chosenSkillsText = originSkillIds
      .map((id) => T20_SKILL_BY_ID[id]?.namePt || id)
      .filter(Boolean);
    if (chosenSkillsText.length > 0) {
      lines.push(`  • Perícias treinadas: ${chosenSkillsText.join(', ')}`);
    }
    for (const pw of originPowers) {
      lines.push(`  • Poder de Origem: ${pw}`);
    }
  }

  if (deity) {
    lines.push('');
    lines.push(`▸ DIVINDADE DEVOTA: ${deity}`);
  }

  return lines.join('\n');
}

function ensureT20V2FormulasAndTable(blocks: SheetBlock[]): SheetBlock[] {
  const next = blocks.map((b) => ({
    ...b,
    tableRows: b.tableRows ? b.tableRows.map((row) => [...row]) : undefined,
  }));

  // 1. Ensure Vida e Mana table has PV Extra por Nível & PM Extra por Nível rows
  const vmIdx = findBlockIdx(next, 'Vida e Mana');
  if (vmIdx >= 0 && next[vmIdx].type === 'table') {
    const rows = next[vmIdx].tableRows || [];
    const hasPvExtraLv = rows.some((r) => normalizeLabel(r[0] || '') === normalizeLabel('PV Extra por Nível'));
    const hasPmExtraLv = rows.some((r) => normalizeLabel(r[0] || '') === normalizeLabel('PM Extra por Nível'));
    if (!hasPvExtraLv) rows.push(['PV Extra por Nível', '0']);
    if (!hasPmExtraLv) rows.push(['PM Extra por Nível', '0']);
    next[vmIdx].tableRows = rows;
  }

  // 2. Ensure PV & PM maxFormula include the per-level extra rows
  const pvIdx = findBlockIdx(next, 'Pontos de Vida (PV)');
  if (pvIdx >= 0 && next[pvIdx].type === 'bar') {
    const curFormula = String(next[pvIdx].maxFormula || '');
    if (curFormula && !curFormula.includes('PV Extra por Nível')) {
      next[pvIdx].maxFormula = `${curFormula} + ({Vida e Mana.PV Extra por Nível} * {Nível})`;
    }
  }

  const pmIdx = findBlockIdx(next, 'Pontos de Mana (PM)');
  if (pmIdx >= 0 && next[pmIdx].type === 'bar') {
    const curFormula = String(next[pmIdx].maxFormula || '');
    if (curFormula && !curFormula.includes('PM Extra por Nível')) {
      next[pmIdx].maxFormula = `${curFormula} + ({Vida e Mana.PM Extra por Nível} * {Nível})`;
    }
  }

  // 3. Upgrade Carga Máxima formula to exact T20 JdA v2 formula if still on legacy formula
  const cargaIdx = findBlockIdx(next, 'Carga Máxima');
  if (cargaIdx >= 0 && next[cargaIdx].type === 'attribute') {
    const curFormula = String(next[cargaIdx].valueFormula || '');
    if (!curFormula || curFormula === '5 + ({Força} * 5) + {Carga Extra}') {
      next[cargaIdx].valueFormula = '10 + (if {Força} > 0 then ({Força} * 2) else {Força}) + {Carga Extra}';
    }
  }

  return next;
}

function setTableKeyVal(block: SheetBlock, key: string, value: string): void {
  const rows = block.tableRows ? block.tableRows.map((r) => [...r]) : [];
  const normKey = normalizeLabel(key);
  const idx = rows.findIndex((r) => normalizeLabel(r[0] || '') === normKey);
  if (idx >= 0) {
    rows[idx][1] = value;
  } else {
    rows.push([key, value]);
  }
  block.tableRows = rows;
}

function getTableKeyNum(block: SheetBlock, key: string): number {
  const rows = block.tableRows || [];
  const normKey = normalizeLabel(key);
  const row = rows.find((r) => normalizeLabel(r[0] || '') === normKey);
  if (!row) return 0;
  const parsed = Number(String(row[1] || '0').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function applyT20BuildToBlocks(
  blocks: SheetBlock[],
  build: T20BuildState,
  ruleset: T20Ruleset = T20_OFFICIAL_RULESET,
  options?: { resetResourcesToMax?: boolean }
): { blocks: SheetBlock[]; buildState: T20BuildState } {
  const prevBuild = readT20BuildStateFromBlocks(blocks, ruleset);
  const next = ensureT20V2FormulasAndTable(blocks);

  const level = Math.max(1, Math.min(20, Math.floor(Number(build.level) || 1)));
  const race = ruleset.races.find((r) => r.id === build.raceId);
  const origin = ruleset.origins.find((o) => o.id === build.originId);
  const cls = ruleset.classes.find((c) => c.id === build.classId);

  // Remember previous max PV/PM so level-up scales current proportionally
  const pvIdxBefore = findBlockIdx(next, 'Pontos de Vida (PV)');
  const pmIdxBefore = findBlockIdx(next, 'Pontos de Mana (PM)');
  const prevPvMax = pvIdxBefore >= 0 ? Number(next[pvIdxBefore].max || 0) : 0;
  const prevPvCur = pvIdxBefore >= 0 ? Number(next[pvIdxBefore].current || 0) : 0;
  const prevPmMax = pmIdxBefore >= 0 ? Number(next[pmIdxBefore].max || 0) : 0;
  const prevPmCur = pmIdxBefore >= 0 ? Number(next[pmIdxBefore].current || 0) : 0;

  // 1. Header fields
  const levelIdx = findBlockIdx(next, 'Nível');
  if (levelIdx >= 0) next[levelIdx].value = level;

  const raceIdx = findBlockIdx(next, 'Raça');
  if (raceIdx >= 0 && race) next[raceIdx].text = race.name;

  const originIdx = findBlockIdx(next, 'Origem');
  if (originIdx >= 0) {
    if (origin) next[originIdx].text = origin.name;
    else if (build.originId === '') next[originIdx].text = '';
  }

  const classIdx = findBlockIdx(next, 'Classe');
  if (classIdx >= 0 && cls) next[classIdx].text = cls.name;

  const deityIdx = findBlockIdx(next, 'Divindade');
  if (deityIdx >= 0 && typeof build.deity === 'string') {
    next[deityIdx].text = build.deity;
  }

  const sizeIdx = findBlockIdx(next, 'Tamanho');
  const resolvedSize: T20Size = build.size || race?.tamanho || 'Médio';
  if (sizeIdx >= 0) next[sizeIdx].text = resolvedSize;

  const speedIdx = findBlockIdx(next, 'Deslocamento (m)');
  if (speedIdx >= 0 && race) {
    next[speedIdx].value = race.deslocamento;
  }

  // 2. Reversible Racial Attribute Deltas
  const prevAttrDeltas = prevBuild?.appliedAttrDeltas || {};
  const newAttrDeltas: Partial<Record<T20AttributeId, number>> = {};
  if (race) {
    for (const attr of T20_ATTRIBUTES) {
      const fixed = Number(race.fixedAttributes?.[attr.id] || 0);
      if (fixed !== 0) newAttrDeltas[attr.id] = (newAttrDeltas[attr.id] || 0) + fixed;
    }
    if (race.attributeChoice) {
      const validChoices = (build.raceAttributeChoices || [])
        .filter((id, idx, arr) => race.attributeChoice!.options.includes(id) && arr.indexOf(id) === idx)
        .slice(0, race.attributeChoice.count);
      for (const attrId of validChoices) {
        newAttrDeltas[attrId] = (newAttrDeltas[attrId] || 0) + race.attributeChoice.value;
      }
    }
  }

  for (const attr of T20_ATTRIBUTES) {
    const prevDelta = Number(prevAttrDeltas[attr.id] || 0);
    const nextDelta = Number(newAttrDeltas[attr.id] || 0);
    const diff = nextDelta - prevDelta;
    if (diff !== 0) {
      const idx = findBlockIdx(next, attr.sheetLabel);
      if (idx >= 0) {
        next[idx].value = (Number(next[idx].value) || 0) + diff;
      }
    }
  }

  // 3. Reversible Racial Defense Bonus
  const prevDefDelta = Number(prevBuild?.appliedDefenseDelta || 0);
  const newDefDelta = Number(race?.outrosDefesa || 0);
  if (newDefDelta !== prevDefDelta) {
    const defOtherIdx = findBlockIdx(next, 'Outros Defesa');
    if (defOtherIdx >= 0) {
      next[defOtherIdx].value = (Number(next[defOtherIdx].value) || 0) + (newDefDelta - prevDefDelta);
    }
  }

  // 4. Vida e Mana table (Class PV/PM + Multiclass-safe Nível Classe 1 + Racial PV/PM extras)
  const prevVidaExtra = Number(prevBuild?.appliedVidaExtraDelta || 0);
  const newVidaExtra = Number(race?.vidaExtra || 0);
  const prevVidaExtraLv = Number(prevBuild?.appliedVidaExtraPerLevelDelta || 0);
  const newVidaExtraLv = Number(race?.vidaExtraPorNivel || 0);
  const prevManaExtraLv = Number(prevBuild?.appliedManaExtraPerLevelDelta || 0);
  const newManaExtraLv = Number(race?.manaExtraPorNivel || 0);

  const vmIdx = findBlockIdx(next, 'Vida e Mana');
  if (vmIdx >= 0 && next[vmIdx].type === 'table') {
    const vmBlock = next[vmIdx];
    const otherClassLevels =
      getTableKeyNum(vmBlock, 'Nível Classe 2') +
      getTableKeyNum(vmBlock, 'Nível Classe 3') +
      getTableKeyNum(vmBlock, 'Nível Classe 4');
    const class1Level = Math.max(1, level - otherClassLevels);
    setTableKeyVal(vmBlock, 'Nível Classe 1', String(class1Level));

    if (cls) {
      setTableKeyVal(vmBlock, 'PV Inicial Classe 1', String(cls.pvInicial));
      setTableKeyVal(vmBlock, 'PV por Nível Classe 1', String(cls.pvPorNivel));
      setTableKeyVal(vmBlock, 'PM por Nível Classe 1', String(cls.pmPorNivel));
    }

    if (newVidaExtra !== prevVidaExtra) {
      const cur = getTableKeyNum(vmBlock, 'PV Extra');
      setTableKeyVal(vmBlock, 'PV Extra', String(cur + (newVidaExtra - prevVidaExtra)));
    }
    if (newVidaExtraLv !== prevVidaExtraLv) {
      const cur = getTableKeyNum(vmBlock, 'PV Extra por Nível');
      setTableKeyVal(vmBlock, 'PV Extra por Nível', String(cur + (newVidaExtraLv - prevVidaExtraLv)));
    }
    if (newManaExtraLv !== prevManaExtraLv) {
      const cur = getTableKeyNum(vmBlock, 'PM Extra por Nível');
      setTableKeyVal(vmBlock, 'PM Extra por Nível', String(cur + (newManaExtraLv - prevManaExtraLv)));
    }
  }

  // 5. Reversible Racial Skill Others Bonus (`bonus` field feeds `{outros}`)
  const prevSkillOthers = prevBuild?.appliedSkillOthers || {};
  const newSkillOthers: Partial<Record<T20SkillId, number>> = race?.skillBonuses ? { ...race.skillBonuses } : {};

  for (const sk of T20_SKILLS) {
    const prevVal = Number(prevSkillOthers[sk.id] || 0);
    const nextVal = Number(newSkillOthers[sk.id] || 0);
    const diff = nextVal - prevVal;
    if (diff !== 0) {
      const idx = findBlockIdx(next, sk.sheetLabel);
      if (idx >= 0) {
        next[idx].bonus = (Number(next[idx].bonus) || 0) + diff;
      }
    }
  }

  // 6. Reversible Trained Skills (Class Fixed + Class Chosen + Origin Chosen)
  const prevTrained = new Set<T20SkillId>(prevBuild?.appliedTrainedSkills || []);
  const newTrainedSet = new Set<T20SkillId>();
  if (cls) {
    for (const sk of cls.periciasFixas) newTrainedSet.add(sk);
    const validClassSkills = (build.classSkillIds || []).slice(0, cls.periciasEscolha.count);
    for (const sk of validClassSkills) newTrainedSet.add(sk);
  }
  const cleanOriginSkills = (build.originSkillIds || []).filter((id) => Boolean(T20_SKILL_BY_ID[id]));
  for (const sk of cleanOriginSkills) newTrainedSet.add(sk);

  for (const skId of prevTrained) {
    if (!newTrainedSet.has(skId)) {
      const meta = T20_SKILL_BY_ID[skId];
      if (!meta) continue;
      const idx = findBlockIdx(next, meta.sheetLabel);
      if (idx >= 0) next[idx].marked = false;
    }
  }
  for (const skId of newTrainedSet) {
    const meta = T20_SKILL_BY_ID[skId];
    if (!meta) continue;
    const idx = findBlockIdx(next, meta.sheetLabel);
    if (idx >= 0) next[idx].marked = true;
  }

  // 7. Spellcasting Attribute
  let resolvedSpellAttr: 'int' | 'sab' | 'car' | undefined = build.spellAttribute;
  if (cls?.conjuracao) {
    const allowed = cls.conjuracao.atributoChaveOpcoes;
    if (!resolvedSpellAttr || !allowed.includes(resolvedSpellAttr)) {
      resolvedSpellAttr = allowed[0] || 'sab';
    }
    const spellAttrIdx = findBlockIdx(next, 'Atributo-Chave Magia');
    if (spellAttrIdx >= 0) {
      next[spellAttrIdx].text = resolvedSpellAttr.toUpperCase();
    }
  }

  // 8. Origin Starting Items (optional, reversible & de-duplicated)
  const prevAddedItems = prevBuild?.appliedOriginItems || [];
  let newAddedItems: string[] = [];
  const invIdx = findBlockIdx(next, 'Itens & Equipamento');
  if (invIdx >= 0 && next[invIdx].type === 'table') {
    let rows = (next[invIdx].tableRows || []).map((r) => [...r]);
    // Remove auto-added items from previous origin if switching origin or disabling
    if (prevAddedItems.length > 0 && (!origin || !build.addOriginItems || prevBuild?.originId !== build.originId)) {
      const prevSet = new Set(prevAddedItems.map((s) => normalizeLabel(s)));
      rows = rows.filter((r) => !(prevSet.has(normalizeLabel(r[0] || '')) && (r[3] || '').includes('Origem')));
    }
    if (origin && build.addOriginItems && origin.itensIniciais.length > 0) {
      const existingNames = new Set(rows.map((r) => normalizeLabel(r[0] || '')));
      for (const itemName of origin.itensIniciais) {
        const norm = normalizeLabel(itemName);
        if (!norm) continue;
        if (!existingNames.has(norm)) {
          rows.push([itemName, '1', '0', `Origem: ${origin.name}`]);
          existingNames.add(norm);
        }
        newAddedItems.push(itemName);
      }
    }
    next[invIdx].tableRows = rows.length > 0 ? rows : [['Mochila', '0', '2', '']];
  }

  // 9. Features, Powers & Proficiencies Summary (preserving manual notes!)
  const featIdx = findBlockIdx(next, 'Habilidades, Poderes & Proficiências');
  if (featIdx >= 0 && next[featIdx].type === 'text') {
    const autoText = buildAutoFeaturesSummary({
      level,
      race,
      origin,
      cls,
      deity: build.deity,
      spellAttr: resolvedSpellAttr,
      originSkillIds: cleanOriginSkills,
      originPowers: build.originPowers || [],
    });
    next[featIdx].text = preserveManualNotes(next[featIdx].text, autoText);
  }

  // 10. Persist Build State compactly on the Classe block
  const finalBuildState: T20BuildState = {
    level,
    raceId: race?.id || '',
    originId: origin?.id || '',
    classId: cls?.id || '',
    deity: build.deity || '',
    size: resolvedSize,
    raceAttributeChoices: race?.attributeChoice
      ? (build.raceAttributeChoices || [])
          .filter((id, idx, arr) => race.attributeChoice!.options.includes(id) && arr.indexOf(id) === idx)
          .slice(0, race.attributeChoice.count)
      : [],
    classSkillIds: cls ? (build.classSkillIds || []).slice(0, cls.periciasEscolha.count) : [],
    originSkillIds: cleanOriginSkills,
    originPowers: (build.originPowers || []).filter(Boolean),
    spellAttribute: resolvedSpellAttr,
    addOriginItems: Boolean(build.addOriginItems),
    appliedAttrDeltas: newAttrDeltas,
    appliedSkillOthers: newSkillOthers,
    appliedDefenseDelta: newDefDelta,
    appliedVidaExtraDelta: newVidaExtra,
    appliedVidaExtraPerLevelDelta: newVidaExtraLv,
    appliedManaExtraPerLevelDelta: newManaExtraLv,
    appliedTrainedSkills: Array.from(newTrainedSet),
    appliedOriginItems: newAddedItems,
  };

  if (classIdx >= 0) {
    next[classIdx].t20BuildJson = JSON.stringify(finalBuildState);
  }

  // 11. Recalculate derived values & bars
  const recalculated = recalculateDerivedBars(next);

  // 12. Smart PV / PM current adjustment on build or level-up
  const pvIdxAfter = findBlockIdx(recalculated, 'Pontos de Vida (PV)');
  if (pvIdxAfter >= 0) {
    const newMax = Math.max(1, Number(recalculated[pvIdxAfter].max || 1));
    if (options?.resetResourcesToMax) {
      recalculated[pvIdxAfter].current = newMax;
    } else if (newMax > prevPvMax && prevPvMax > 0) {
      recalculated[pvIdxAfter].current = Math.min(newMax, prevPvCur + (newMax - prevPvMax));
    } else {
      recalculated[pvIdxAfter].current = Math.min(newMax, Math.max(0, Number(recalculated[pvIdxAfter].current ?? newMax)));
    }
  }

  const pmIdxAfter = findBlockIdx(recalculated, 'Pontos de Mana (PM)');
  if (pmIdxAfter >= 0) {
    const newMax = Math.max(0, Number(recalculated[pmIdxAfter].max || 0));
    if (options?.resetResourcesToMax) {
      recalculated[pmIdxAfter].current = newMax;
    } else if (newMax > prevPmMax && prevPmMax > 0) {
      recalculated[pmIdxAfter].current = Math.min(newMax, prevPmCur + (newMax - prevPmMax));
    } else {
      recalculated[pmIdxAfter].current = Math.min(newMax, Math.max(0, Number(recalculated[pmIdxAfter].current ?? newMax)));
    }
  }

  return { blocks: recalculated, buildState: finalBuildState };
}

/**
 * Triggered automatically whenever the player edits the `Nível` block directly on a Tormenta 20 sheet.
 * Updates Classe 1 level, Metade do Nível, Bônus de Treinamento, PV/PM max, unlocked class features, and spell circles.
 */
export function syncT20LevelChangeOnBlocks(
  blocks: SheetBlock[],
  newLevel: number,
  ruleset: T20Ruleset = T20_OFFICIAL_RULESET
): SheetBlock[] {
  const clamped = Math.max(1, Math.min(20, Math.floor(Number(newLevel) || 1)));
  const existing = readT20BuildStateFromBlocks(blocks, ruleset);
  if (!existing) {
    // Even without a configured class/race build yet, keep Nível Classe 1 synced!
    const next = ensureT20V2FormulasAndTable(blocks);
    const vmIdx = findBlockIdx(next, 'Vida e Mana');
    if (vmIdx >= 0 && next[vmIdx].type === 'table') {
      const otherClassLevels =
        getTableKeyNum(next[vmIdx], 'Nível Classe 2') +
        getTableKeyNum(next[vmIdx], 'Nível Classe 3') +
        getTableKeyNum(next[vmIdx], 'Nível Classe 4');
      setTableKeyVal(next[vmIdx], 'Nível Classe 1', String(Math.max(1, clamped - otherClassLevels)));
    }
    return recalculateDerivedBars(next);
  }

  const { blocks: synced } = applyT20BuildToBlocks(
    blocks,
    { ...existing, level: clamped },
    ruleset,
    { resetResourcesToMax: false }
  );
  return synced;
}
