import type { CharacterSheet, SheetBlock } from '../types/vtt';

export type RpgSystemId =
  | 'dnd5e'
  | 'ordem'
  | 'tormenta20'
  | 'cthulhu'
  | 'vampiro'
  | 'cyberpunk'
  | 'pathfinder'
  | 'savage'
  | 'custom';

export interface DerivedRuleHint {
  resourceName: string;
  governingAttributes: string[];
  suggestedFormula: string;
  explanation: string;
}

export interface SheetSystemProfile {
  id: RpgSystemId;
  name: string;
  baseDie: string;
  defaultCritMin: number;
  defaultFumbleMax: number;
  defaultCritMultiplier: number;
  coreAttributes: Array<{ name: string; abbr: string; diceType: string }>;
  coreResources: Array<{
    name: string;
    abbr: string;
    maxFormula: string;
    derivedHint: string;
  }>;
  derivedRules: DerivedRuleHint[];
}

export interface FormulaSuggestion {
  id: string;
  insertText: string;
  label: string;
  detail: string;
  category: 'atributo' | 'recurso' | 'formula' | 'critico' | 'sistema';
  liveValue?: string;
}

export interface FieldSuggestion {
  name: string;
  abbr: string;
  diceType?: string;
  maxFormula?: string;
  derivedHint?: string;
  description: string;
}

const SYSTEM_PROFILES: Record<RpgSystemId, SheetSystemProfile> = {
  dnd5e: {
    id: 'dnd5e',
    name: 'D&D 5e / d20 Fantasia',
    baseDie: '1d20',
    defaultCritMin: 20,
    defaultFumbleMax: 1,
    defaultCritMultiplier: 2,
    coreAttributes: [
      { name: 'Força', abbr: 'FOR', diceType: '1d20' },
      { name: 'Destreza', abbr: 'DES', diceType: '1d20' },
      { name: 'Constituição', abbr: 'CON', diceType: '1d20' },
      { name: 'Inteligência', abbr: 'INT', diceType: '1d20' },
      { name: 'Sabedoria', abbr: 'SAB', diceType: '1d20' },
      { name: 'Carisma', abbr: 'CAR', diceType: '1d20' },
      { name: 'Proficiência', abbr: 'PROF', diceType: '1d20' },
      { name: 'Iniciativa', abbr: 'INI', diceType: '1d20' },
    ],
    coreResources: [
      {
        name: 'Vida (PV)',
        abbr: 'PV',
        maxFormula: '10 + {Constituição}',
        derivedHint: 'Afetada por Constituição e Nível',
      },
      {
        name: 'Classe de Armadura',
        abbr: 'CA',
        maxFormula: '10 + {Destreza}',
        derivedHint: 'Base 10 + Destreza (ou Armadura)',
      },
    ],
    derivedRules: [
      {
        resourceName: 'Vida (PV)',
        governingAttributes: ['Constituição', 'CON'],
        suggestedFormula: '10 + {Constituição}',
        explanation: 'Constituição soma ao PV máximo em cada nível',
      },
      {
        resourceName: 'Classe de Armadura',
        governingAttributes: ['Destreza', 'DES'],
        suggestedFormula: '10 + {Destreza}',
        explanation: 'Destreza eleva sua CA e Iniciativa',
      },
    ],
  },
  ordem: {
    id: 'ordem',
    name: 'Ordem Paranormal',
    baseDie: '1d20',
    defaultCritMin: 20,
    defaultFumbleMax: 1,
    defaultCritMultiplier: 2,
    coreAttributes: [
      { name: 'Agilidade', abbr: 'AGI', diceType: '1d20' },
      { name: 'Força', abbr: 'FOR', diceType: '1d20' },
      { name: 'Intelecto', abbr: 'INT', diceType: '1d20' },
      { name: 'Presença', abbr: 'PRE', diceType: '1d20' },
      { name: 'Vigor', abbr: 'VIG', diceType: '1d20' },
      { name: 'Luta', abbr: 'LUT', diceType: '1d20' },
      { name: 'Pontaria', abbr: 'PON', diceType: '1d20' },
      { name: 'Ocultismo', abbr: 'OCU', diceType: '1d20' },
      { name: 'Investigação', abbr: 'INV', diceType: '1d20' },
      { name: 'Percepção', abbr: 'PER', diceType: '1d20' },
      { name: 'Reflexos', abbr: 'REF', diceType: '1d20' },
      { name: 'Fortitude', abbr: 'FRT', diceType: '1d20' },
      { name: 'Vontade', abbr: 'VON', diceType: '1d20' },
    ],
    coreResources: [
      {
        name: 'Vida (PV)',
        abbr: 'PV',
        maxFormula: '16 + {Vigor}',
        derivedHint: 'Afetada por Vigor + Classe',
      },
      {
        name: 'Esforço (PE)',
        abbr: 'PE',
        maxFormula: '3 + {Presença}',
        derivedHint: 'Afetado por Presença por NEX',
      },
      {
        name: 'Sanidade (SAN)',
        abbr: 'SAN',
        maxFormula: '12 + {Presença} * 2',
        derivedHint: 'Protegida por Presença e Vontade',
      },
    ],
    derivedRules: [
      {
        resourceName: 'Vida (PV)',
        governingAttributes: ['Vigor', 'VIG'],
        suggestedFormula: '16 + {Vigor}',
        explanation: 'Vigor aumenta seus PV máximos e Fortitude',
      },
      {
        resourceName: 'Esforço (PE)',
        governingAttributes: ['Presença', 'PRE'],
        suggestedFormula: '3 + {Presença}',
        explanation: 'Presença define seus PE por NEX e Vontade',
      },
      {
        resourceName: 'Defesa',
        governingAttributes: ['Agilidade', 'AGI'],
        suggestedFormula: '10 + {Agilidade}',
        explanation: 'Agilidade soma à Defesa e Reflexos',
      },
    ],
  },
  tormenta20: {
    id: 'tormenta20',
    name: 'Tormenta20',
    baseDie: '1d20',
    defaultCritMin: 20,
    defaultFumbleMax: 1,
    defaultCritMultiplier: 2,
    coreAttributes: [
      { name: 'Força', abbr: 'FOR', diceType: '1d20' },
      { name: 'Destreza', abbr: 'DES', diceType: '1d20' },
      { name: 'Constituição', abbr: 'CON', diceType: '1d20' },
      { name: 'Inteligência', abbr: 'INT', diceType: '1d20' },
      { name: 'Sabedoria', abbr: 'SAB', diceType: '1d20' },
      { name: 'Carisma', abbr: 'CAR', diceType: '1d20' },
      { name: 'Luta', abbr: 'LUT', diceType: '1d20' },
      { name: 'Pontaria', abbr: 'PON', diceType: '1d20' },
      { name: 'Misticismo', abbr: 'MIS', diceType: '1d20' },
    ],
    coreResources: [
      {
        name: 'Vida (PV)',
        abbr: 'PV',
        maxFormula: '16 + {Constituição}',
        derivedHint: 'Afetada por Constituição + Classe',
      },
      {
        name: 'Mana (PM)',
        abbr: 'PM',
        maxFormula: '4 + {Inteligência}',
        derivedHint: 'Escala com atributo-chave de conjuração',
      },
    ],
    derivedRules: [
      {
        resourceName: 'Vida (PV)',
        governingAttributes: ['Constituição', 'CON'],
        suggestedFormula: '16 + {Constituição}',
        explanation: 'Constituição aumenta seus PV por nível',
      },
      {
        resourceName: 'Defesa',
        governingAttributes: ['Destreza', 'DES'],
        suggestedFormula: '10 + {Destreza}',
        explanation: 'Destreza soma à Defesa e Reflexos',
      },
    ],
  },
  cthulhu: {
    id: 'cthulhu',
    name: 'Call of Cthulhu (d100)',
    baseDie: '1d100',
    defaultCritMin: 1,
    defaultFumbleMax: 100,
    defaultCritMultiplier: 2,
    coreAttributes: [
      { name: 'Força', abbr: 'FOR', diceType: '1d100' },
      { name: 'Destreza', abbr: 'DES', diceType: '1d100' },
      { name: 'Constituição', abbr: 'CON', diceType: '1d100' },
      { name: 'Tamanho', abbr: 'TAM', diceType: '1d100' },
      { name: 'Inteligência', abbr: 'INT', diceType: '1d100' },
      { name: 'Poder', abbr: 'POD', diceType: '1d100' },
      { name: 'Aparência', abbr: 'APA', diceType: '1d100' },
      { name: 'Educação', abbr: 'EDU', diceType: '1d100' },
      { name: 'Sorte', abbr: 'SOR', diceType: '1d100' },
    ],
    coreResources: [
      {
        name: 'Vida (PV)',
        abbr: 'PV',
        maxFormula: 'floor(({Constituição} + {Tamanho}) / 10)',
        derivedHint: '(Constituição + Tamanho) ÷ 10',
      },
      {
        name: 'Sanidade (SAN)',
        abbr: 'SAN',
        maxFormula: '{Poder}',
        derivedHint: 'Sanidade inicial igual ao Poder',
      },
      {
        name: 'Pontos de Magia',
        abbr: 'PM',
        maxFormula: 'floor({Poder} / 5)',
        derivedHint: 'Poder ÷ 5',
      },
    ],
    derivedRules: [
      {
        resourceName: 'Vida (PV)',
        governingAttributes: ['Constituição', 'Tamanho'],
        suggestedFormula: 'floor(({Constituição} + {Tamanho}) / 10)',
        explanation: 'Em CoC 7e, PV = (CON + TAM) ÷ 10',
      },
      {
        resourceName: 'Sanidade (SAN)',
        governingAttributes: ['Poder', 'POD'],
        suggestedFormula: '{Poder}',
        explanation: 'Poder determina Sanidade inicial e Pontos de Magia',
      },
    ],
  },
  vampiro: {
    id: 'vampiro',
    name: 'Vampiro / Storyteller (d10)',
    baseDie: '1d10',
    defaultCritMin: 10,
    defaultFumbleMax: 1,
    defaultCritMultiplier: 2,
    coreAttributes: [
      { name: 'Força', abbr: 'FOR', diceType: '1d10' },
      { name: 'Destreza', abbr: 'DES', diceType: '1d10' },
      { name: 'Vigor', abbr: 'VIG', diceType: '1d10' },
      { name: 'Carisma', abbr: 'CAR', diceType: '1d10' },
      { name: 'Manipulação', abbr: 'MAN', diceType: '1d10' },
      { name: 'Compostura', abbr: 'COM', diceType: '1d10' },
      { name: 'Inteligência', abbr: 'INT', diceType: '1d10' },
      { name: 'Raciocínio', abbr: 'RAC', diceType: '1d10' },
      { name: 'Determinação', abbr: 'DET', diceType: '1d10' },
    ],
    coreResources: [
      {
        name: 'Vitalidade',
        abbr: 'VIT',
        maxFormula: '3 + {Vigor}',
        derivedHint: 'Vigor + 3 caixas de vitalidade',
      },
      {
        name: 'Força de Vontade',
        abbr: 'FDV',
        maxFormula: '{Compostura} + {Determinação}',
        derivedHint: 'Compostura + Determinação',
      },
      {
        name: 'Fome',
        abbr: 'FOM',
        maxFormula: '5',
        derivedHint: 'Escala de 0 a 5 (dados de Fome)',
      },
    ],
    derivedRules: [
      {
        resourceName: 'Vitalidade',
        governingAttributes: ['Vigor'],
        suggestedFormula: '3 + {Vigor}',
        explanation: 'Vigor + 3 define sua Vitalidade máxima',
      },
      {
        resourceName: 'Força de Vontade',
        governingAttributes: ['Compostura', 'Determinação'],
        suggestedFormula: '{Compostura} + {Determinação}',
        explanation: 'Soma de Compostura e Determinação',
      },
    ],
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk RED (1d10)',
    baseDie: '1d10',
    defaultCritMin: 10,
    defaultFumbleMax: 1,
    defaultCritMultiplier: 2,
    coreAttributes: [
      { name: 'Inteligência', abbr: 'INT', diceType: '1d10' },
      { name: 'Reflexos', abbr: 'REF', diceType: '1d10' },
      { name: 'Destreza', abbr: 'DES', diceType: '1d10' },
      { name: 'Técnica', abbr: 'TEC', diceType: '1d10' },
      { name: 'Autocontrole', abbr: 'AUT', diceType: '1d10' },
      { name: 'Vontade', abbr: 'VON', diceType: '1d10' },
      { name: 'Sorte', abbr: 'SOR', diceType: '1d10' },
      { name: 'Movimento', abbr: 'MOV', diceType: '1d10' },
      { name: 'Corpo', abbr: 'COR', diceType: '1d10' },
      { name: 'Empatia', abbr: 'EMP', diceType: '1d10' },
    ],
    coreResources: [
      {
        name: 'Vida (PV)',
        abbr: 'PV',
        maxFormula: '10 + 5 * ceil(({Corpo} + {Vontade}) / 2)',
        derivedHint: '10 + 5 × média de Corpo e Vontade',
      },
      {
        name: 'Humanidade',
        abbr: 'HUM',
        maxFormula: '{Empatia} * 10',
        derivedHint: 'Empatia × 10',
      },
    ],
    derivedRules: [
      {
        resourceName: 'Vida (PV)',
        governingAttributes: ['Corpo', 'Vontade'],
        suggestedFormula: '10 + 5 * ceil(({Corpo} + {Vontade}) / 2)',
        explanation: 'Corpo e Vontade determinam sua Vida máxima',
      },
      {
        resourceName: 'Humanidade',
        governingAttributes: ['Empatia'],
        suggestedFormula: '{Empatia} * 10',
        explanation: 'Empatia × 10 define Humanidade máxima',
      },
    ],
  },
  pathfinder: {
    id: 'pathfinder',
    name: 'Pathfinder 2e',
    baseDie: '1d20',
    defaultCritMin: 20,
    defaultFumbleMax: 1,
    defaultCritMultiplier: 2,
    coreAttributes: [
      { name: 'Força', abbr: 'FOR', diceType: '1d20' },
      { name: 'Destreza', abbr: 'DES', diceType: '1d20' },
      { name: 'Constituição', abbr: 'CON', diceType: '1d20' },
      { name: 'Inteligência', abbr: 'INT', diceType: '1d20' },
      { name: 'Sabedoria', abbr: 'SAB', diceType: '1d20' },
      { name: 'Carisma', abbr: 'CAR', diceType: '1d20' },
      { name: 'Percepção', abbr: 'PER', diceType: '1d20' },
    ],
    coreResources: [
      {
        name: 'Vida (PV)',
        abbr: 'PV',
        maxFormula: '12 + {Constituição}',
        derivedHint: 'Ancestralidade + Classe + Constituição',
      },
    ],
    derivedRules: [
      {
        resourceName: 'Vida (PV)',
        governingAttributes: ['Constituição'],
        suggestedFormula: '12 + {Constituição}',
        explanation: 'Constituição soma aos PV em cada nível',
      },
    ],
  },
  savage: {
    id: 'savage',
    name: 'Savage Worlds',
    baseDie: '1d6',
    defaultCritMin: 6,
    defaultFumbleMax: 1,
    defaultCritMultiplier: 2,
    coreAttributes: [
      { name: 'Agilidade', abbr: 'AGI', diceType: '1d6' },
      { name: 'Astúcia', abbr: 'AST', diceType: '1d6' },
      { name: 'Espírito', abbr: 'ESP', diceType: '1d6' },
      { name: 'Força', abbr: 'FOR', diceType: '1d6' },
      { name: 'Vigor', abbr: 'VIG', diceType: '1d6' },
    ],
    coreResources: [
      {
        name: 'Ferimentos',
        abbr: 'FER',
        maxFormula: '3',
        derivedHint: 'Máximo 3 ferimentos antes de Incapacitado',
      },
      {
        name: 'Benes',
        abbr: 'BEN',
        maxFormula: '3',
        derivedHint: 'Pontos de sorte por sessão',
      },
    ],
    derivedRules: [
      {
        resourceName: 'Resistência',
        governingAttributes: ['Vigor'],
        suggestedFormula: '2 + floor({Vigor} / 2)',
        explanation: 'Vigor define a Resistência base',
      },
    ],
  },
  custom: {
    id: 'custom',
    name: 'Sistema Adaptável (Livre)',
    baseDie: '1d20',
    defaultCritMin: 20,
    defaultFumbleMax: 1,
    defaultCritMultiplier: 2,
    coreAttributes: [
      { name: 'Força', abbr: 'FOR', diceType: '1d20' },
      { name: 'Destreza', abbr: 'DES', diceType: '1d20' },
      { name: 'Constituição', abbr: 'CON', diceType: '1d20' },
      { name: 'Inteligência', abbr: 'INT', diceType: '1d20' },
      { name: 'Sabedoria', abbr: 'SAB', diceType: '1d20' },
      { name: 'Carisma', abbr: 'CAR', diceType: '1d20' },
    ],
    coreResources: [
      {
        name: 'Vida (PV)',
        abbr: 'PV',
        maxFormula: '10 + {Constituição}',
        derivedHint: 'Escala com atributo físico da ficha',
      },
      {
        name: 'Energia / Mana',
        abbr: 'PE',
        maxFormula: '10 + {Inteligência}',
        derivedHint: 'Escala com atributo mental da ficha',
      },
    ],
    derivedRules: [
      {
        resourceName: 'Vida (PV)',
        governingAttributes: ['Constituição', 'Vigor', 'Corpo'],
        suggestedFormula: '10 + {Constituição}',
        explanation: 'Vincule qualquer atributo da ficha na fórmula do máximo',
      },
    ],
  },
};

export function normalizeSheetKey(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

const KNOWN_ABBR_ALIASES: Record<string, string[]> = {
  for: ['forca', 'strength', 'str', 'for'],
  str: ['forca', 'strength', 'for', 'str'],
  des: ['destreza', 'dexterity', 'dex', 'des', 'agilidade'],
  dex: ['destreza', 'dexterity', 'des', 'dex'],
  agi: ['agilidade', 'agility', 'agi', 'destreza'],
  con: ['constituicao', 'constitution', 'con', 'vigor'],
  vig: ['vigor', 'vig', 'constituicao', 'stamina'],
  int: ['inteligencia', 'intelecto', 'intelligence', 'int'],
  sab: ['sabedoria', 'wisdom', 'wis', 'sab'],
  wis: ['sabedoria', 'wisdom', 'sab', 'wis'],
  car: ['carisma', 'charisma', 'cha', 'car'],
  cha: ['carisma', 'charisma', 'car', 'cha'],
  pre: ['presenca', 'presence', 'pre'],
  pod: ['poder', 'power', 'pow', 'pod'],
  tam: ['tamanho', 'size', 'siz', 'tam'],
  edu: ['educacao', 'education', 'edu'],
  sor: ['sorte', 'luck', 'sor'],
  ref: ['reflexos', 'reflex', 'ref'],
  tec: ['tecnica', 'tech', 'tec'],
  emp: ['empatia', 'empathy', 'emp'],
  von: ['vontade', 'will', 'willpower', 'von'],
  cor: ['corpo', 'body', 'cor'],
  pv: ['vida', 'vidapv', 'hp', 'pv', 'pontosdevida', 'vitalidade'],
  hp: ['vida', 'vidapv', 'hp', 'pv'],
  san: ['sanidade', 'sanidadesan', 'san', 'sanity'],
  pe: ['esforco', 'esforcope', 'pe', 'pontosdeesforco', 'energia'],
  pm: ['mana', 'manapm', 'pm', 'pontosdemana', 'magia'],
  ca: ['ca', 'classedearmadura', 'armadura', 'ac', 'defesa'],
  def: ['defesa', 'ca', 'classedearmadura', 'def'],
  prof: ['proficiencia', 'bonusdeproficiencia', 'prof'],
  ini: ['iniciativa', 'ini'],
  lut: ['luta', 'combate', 'lut'],
  pon: ['pontaria', 'tiro', 'pon'],
  ocu: ['ocultismo', 'arcana', 'arcanismo', 'misticismo'],
  inv: ['investigacao', 'inv'],
  per: ['percepcao', 'per'],
  nivel: ['nivel', 'level', 'lvl', 'niv', 'nex', 'grau'],
  lvl: ['nivel', 'level', 'lvl', 'niv', 'nex', 'grau'],
  niv: ['nivel', 'level', 'lvl', 'niv', 'nex', 'grau'],
  nex: ['nex', 'nivel', 'exposicao', 'level'],
};

/**
 * Detects which RPG system best matches the character sheet + campaign metadata.
 */
export function analyzeSheetSystem(
  sheet: CharacterSheet | null | undefined,
  campaignSystem?: string
): SheetSystemProfile {
  const hint = normalizeSheetKey(
    `${campaignSystem || ''} ${sheet?.templateId || ''} ${sheet?.subtitle || ''}`
  );
  const blockNames = (sheet?.blocks || []).map((b) => normalizeSheetKey(b.label));
  const hasBlock = (...candidates: string[]) =>
    candidates.some((c) => blockNames.some((n) => n === c || n.includes(c)));

  if (
    hint.includes('ordem') ||
    hint.includes('paranormal') ||
    (hasBlock('agilidade', 'agi') && hasBlock('vigor', 'vig') && hasBlock('presenca', 'pre'))
  ) {
    return SYSTEM_PROFILES.ordem;
  }
  if (
    hint.includes('tormenta') ||
    hint.includes('t20') ||
    (hasBlock('mana', 'pm') && hasBlock('forca', 'for') && hasBlock('destreza', 'des'))
  ) {
    return SYSTEM_PROFILES.tormenta20;
  }
  if (
    hint.includes('cthulhu') ||
    hint.includes('coc') ||
    hint.includes('brp') ||
    (hasBlock('sanidade', 'san') && hasBlock('poder', 'pod') && hasBlock('educacao', 'edu'))
  ) {
    return SYSTEM_PROFILES.cthulhu;
  }
  if (
    hint.includes('vampiro') ||
    hint.includes('vampire') ||
    hint.includes('vtm') ||
    hint.includes('storyteller') ||
    (hasBlock('compostura', 'determinacao') || hasBlock('fome', 'vitalidade'))
  ) {
    return SYSTEM_PROFILES.vampiro;
  }
  if (
    hint.includes('cyberpunk') ||
    (hasBlock('reflexos', 'ref') && hasBlock('tecnica', 'tec') && hasBlock('empatia', 'emp'))
  ) {
    return SYSTEM_PROFILES.cyberpunk;
  }
  if (hint.includes('pathfinder') || hint.includes('pf2')) {
    return SYSTEM_PROFILES.pathfinder;
  }
  if (hint.includes('savage') || hasBlock('astucia', 'espirito')) {
    return SYSTEM_PROFILES.savage;
  }
  if (
    hint.includes('dnd') ||
    hint.includes('5e') ||
    hint.includes('d20') ||
    (hasBlock('forca', 'for') && hasBlock('destreza', 'des') && hasBlock('constituicao', 'con'))
  ) {
    return SYSTEM_PROFILES.dnd5e;
  }

  return SYSTEM_PROFILES.custom;
}

export interface SheetFormulaContext {
  selfBlock?: SheetBlock;
  rowVars?: Record<string, string | number>;
}

export type SheetResolvedValue = {
  value: number;
  text?: string;
  isText?: boolean;
  resolvedName: string;
};

/**
 * Parses a numeric value from a table cell string.
 * Supports plain numbers (`12`, `-2`, `+4`, `1,5`) and counter cells (`2/4` -> current `2` or max `4`).
 */
export function parseNumericCellValue(raw: string, wantMax = false): number | null {
  const s = (raw || '').trim();
  if (!s) return null;
  const counterMatch = s.match(/^(-?\d+(?:[.,]\d+)?)\s*\/\s*(-?\d+(?:[.,]\d+)?)$/);
  if (counterMatch) {
    const picked = wantMax ? counterMatch[2] : counterMatch[1];
    const n = Number(picked.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }
  const cleanNum = s.replace(/^\+/, '').replace(',', '.');
  if (/^-?\d+(?:\.\d+)?$/.test(cleanNum)) {
    const n = Number(cleanNum);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function lookupTableVariable(
  rawBaseKey: string,
  wantMax: boolean,
  blocks: SheetBlock[]
): SheetResolvedValue | null {
  const tables = blocks.filter((b) => b.type === 'table');
  if (tables.length === 0) return null;

  const parts = rawBaseKey
    .split('.')
    .map((p) => p.trim())
    .filter(Boolean);

  const resolveCell = (
    tbl: SheetBlock,
    rowIdx: number,
    colIdx: number
  ): SheetResolvedValue | null => {
    const rows = tbl.tableRows || [];
    const headers = tbl.tableHeaders || [];
    const row = rows[rowIdx];
    if (!row) return null;
    const raw = (row[colIdx] ?? '').trim();
    const num = parseNumericCellValue(raw, wantMax);
    const rowLabel = row[0]?.trim() || `#${rowIdx + 1}`;
    const colLabel = headers[colIdx]?.trim() || `Col ${colIdx + 1}`;
    if (num !== null) {
      return {
        value: num,
        text: raw,
        isText: false,
        resolvedName: `${tbl.label}.${rowLabel}.${colLabel}`,
      };
    }
    return {
      value: 0,
      text: raw,
      isText: true,
      resolvedName: `${tbl.label}.${rowLabel}.${colLabel}`,
    };
  };

  const aggregateColumn = (
    tbl: SheetBlock,
    colIdx: number,
    agg: 'sum' | 'max' | 'min' | 'avg' | 'count'
  ): SheetResolvedValue => {
    const rows = tbl.tableRows || [];
    const headers = tbl.tableHeaders || [];
    const nums: number[] = [];
    let nonEmptyCount = 0;
    for (const r of rows) {
      const cell = (r[colIdx] ?? '').trim();
      if (cell) nonEmptyCount++;
      const n = parseNumericCellValue(cell, wantMax);
      if (n !== null) nums.push(n);
    }
    let val = 0;
    if (agg === 'sum') val = nums.reduce((acc, v) => acc + v, 0);
    else if (agg === 'max') val = nums.length ? Math.max(...nums) : 0;
    else if (agg === 'min') val = nums.length ? Math.min(...nums) : 0;
    else if (agg === 'avg') val = nums.length ? nums.reduce((acc, v) => acc + v, 0) / nums.length : 0;
    else if (agg === 'count') val = nonEmptyCount;
    const colLabel = headers[colIdx]?.trim() || `Col ${colIdx + 1}`;
    return {
      value: Number.isFinite(val) ? Number(val.toFixed(2)) : 0,
      isText: false,
      resolvedName: `${tbl.label}.${colLabel}`,
    };
  };

  const findColumnIdx = (tbl: SheetBlock, key: string): number => {
    const headers = tbl.tableHeaders || [];
    if (/^\d+$/.test(key)) {
      const idx = Number(key) - 1;
      if (idx >= 0 && idx < headers.length) return idx;
    }
    const nk = normalizeSheetKey(key);
    let idx = headers.findIndex((h) => normalizeSheetKey(h) === nk);
    if (idx !== -1) return idx;
    if (nk.length >= 3) {
      idx = headers.findIndex((h) => normalizeSheetKey(h).startsWith(nk));
    }
    return idx;
  };

  const findRowIdx = (tbl: SheetBlock, key: string): number => {
    const rows = tbl.tableRows || [];
    if (/^\d+$/.test(key)) {
      const idx = Number(key) - 1;
      if (idx >= 0 && idx < rows.length) return idx;
    }
    const nk = normalizeSheetKey(key);
    let idx = rows.findIndex((r) => normalizeSheetKey(r[0] || '') === nk);
    if (idx !== -1) return idx;
    if (nk.length >= 3) {
      idx = rows.findIndex((r) => normalizeSheetKey(r[0] || '').startsWith(nk));
    }
    return idx;
  };

  const findTable = (key: string): SheetBlock | undefined => {
    const nk = normalizeSheetKey(key);
    return (
      tables.find((t) => normalizeSheetKey(t.label) === nk) ||
      (nk.length >= 3 ? tables.find((t) => normalizeSheetKey(t.label).startsWith(nk)) : undefined)
    );
  };

  const parseAggKeyword = (raw: string): 'sum' | 'max' | 'min' | 'avg' | 'count' | null => {
    const k = normalizeSheetKey(raw);
    if (k === 'soma' || k === 'sum' || k === 'total') return 'sum';
    if (k === 'max' || k === 'maior') return 'max';
    if (k === 'min' || k === 'menor') return 'min';
    if (k === 'media' || k === 'avg') return 'avg';
    if (k === 'contar' || k === 'count' || k === 'qtd') return 'count';
    return null;
  };

  // Case A: `{Table.Part2.Part3}` (e.g. `{Proteções.Defesa.soma}` or `{Proteções.Escudo.Defesa}` or `{Proteções.1.2}`)
  if (parts.length >= 3) {
    const tbl = findTable(parts[0]);
    if (tbl) {
      const agg = parseAggKeyword(parts[2]);
      if (agg) {
        const colIdx = findColumnIdx(tbl, parts[1]);
        if (colIdx !== -1) return aggregateColumn(tbl, colIdx, agg);
      }
      const rowIdx = findRowIdx(tbl, parts[1]);
      const colIdx = findColumnIdx(tbl, parts[2]);
      if (rowIdx !== -1 && colIdx !== -1) {
        return resolveCell(tbl, rowIdx, colIdx);
      }
    }
  }

  // Case B: `{Table.Part2}` (row name -> col 1 value, OR column header -> column sum!)
  // OR `{RowName.ColHeader}` across any table!
  if (parts.length === 2) {
    const tbl = findTable(parts[0]);
    if (tbl) {
      const rowIdx = findRowIdx(tbl, parts[1]);
      if (rowIdx !== -1) {
        // Pick col 1 by default (or first numeric column after col 0)
        const row = (tbl.tableRows || [])[rowIdx] || [];
        let targetCol = 1;
        if (row.length > 2 && parseNumericCellValue(row[1] || '', wantMax) === null) {
          const firstNumCol = row.findIndex(
            (c, idx) => idx > 0 && parseNumericCellValue(c, wantMax) !== null
          );
          if (firstNumCol !== -1) targetCol = firstNumCol;
        }
        return resolveCell(tbl, rowIdx, Math.min(targetCol, Math.max(0, row.length - 1)));
      }
      const colIdx = findColumnIdx(tbl, parts[1]);
      if (colIdx !== -1) {
        return aggregateColumn(tbl, colIdx, 'sum');
      }
    }

    // Fallback: `{RowName.ColHeader}` across all tables
    for (const t of tables) {
      const rowIdx = findRowIdx(t, parts[0]);
      const colIdx = findColumnIdx(t, parts[1]);
      if (rowIdx !== -1 && colIdx !== -1) {
        return resolveCell(t, rowIdx, colIdx);
      }
    }
  }

  // Case C: Single key `{RowName}` matching a row in any table (e.g. `{PO}` or `{PV Inicial Classe}`)
  if (parts.length === 1) {
    for (const t of tables) {
      const rowIdx = findRowIdx(t, parts[0]);
      if (rowIdx !== -1) {
        const row = (t.tableRows || [])[rowIdx] || [];
        if (row.length >= 2) {
          let targetCol = 1;
          if (row.length > 2 && parseNumericCellValue(row[1] || '', wantMax) === null) {
            const firstNumCol = row.findIndex(
              (c, idx) => idx > 0 && parseNumericCellValue(c, wantMax) !== null
            );
            if (firstNumCol !== -1) targetCol = firstNumCol;
          }
          return resolveCell(t, rowIdx, targetCol);
        }
      }
    }
  }

  return null;
}

/**
 * Looks up a typed (numeric or text) value from sheet blocks:
 * - Self-context variables (`{marcado}`, `{treinado}`, `{outros}`, `{bonus}`) and table-row variables
 * - Attributes & Minimalist Variable Boxes (numeric OR text)
 * - Resource Bars (`{Vida}`, `{Vida.max}`)
 * - Counters (`{Cargas}`, `{Cargas.max}`) & Checklists (`{Checklist}`, `{Checklist.Item}`)
 * - Interactive Tables (`{Tabela.Linha.Coluna}`, `{Tabela.Coluna}`, `{Tabela.Coluna.soma}`, `{Tabela.Linha}`)
 */
export function lookupSheetTypedValue(
  refKey: string,
  blocks: SheetBlock[],
  context?: SheetFormulaContext
): SheetResolvedValue | null {
  const trimmed = refKey.trim();
  if (!trimmed) return null;

  // 0. Table-row local variables (when rolling from a table row, e.g. `{Base}`, `{Pontos}`)
  if (context?.rowVars) {
    const normTrim = normalizeSheetKey(trimmed);
    for (const [rk, rv] of Object.entries(context.rowVars)) {
      if (normalizeSheetKey(rk) === normTrim) {
        if (typeof rv === 'number') {
          return { value: rv, isText: false, resolvedName: rk };
        }
        const parsed = parseNumericCellValue(String(rv));
        if (parsed !== null) {
          return { value: parsed, text: String(rv), isText: false, resolvedName: rk };
        }
        return { value: 0, text: String(rv), isText: true, resolvedName: rk };
      }
    }
  }

  // 0b. Self-block properties (`{marcado}`, `{treinado}`, `{prof}`, `{outros}`, `{bonus}`, `{self.marcado}`)
  const normRaw = normalizeSheetKey(trimmed);
  if (context?.selfBlock) {
    if (
      normRaw === 'marcado' ||
      normRaw === 'treinado' ||
      normRaw === 'prof' ||
      normRaw === 'proficiente' ||
      normRaw === 'selfmarcado' ||
      normRaw === 'selftreinado'
    ) {
      const m = context.selfBlock.marked ? 1 : 0;
      return { value: m, isText: false, resolvedName: `${context.selfBlock.label} (Marcado)` };
    }
    if (
      normRaw === 'outros' ||
      normRaw === 'bonus' ||
      normRaw === 'selfoutros' ||
      normRaw === 'selfbonus'
    ) {
      const bVal = Number(context.selfBlock.bonus ?? 0);
      return {
        value: Number.isFinite(bVal) ? bVal : 0,
        isText: false,
        resolvedName: `${context.selfBlock.label} (Outros)`,
      };
    }
  }

  let wantMax = false;
  let wantMarked = false;
  let baseKey = trimmed;
  if (/\.max$/i.test(baseKey)) {
    wantMax = true;
    baseKey = baseKey.replace(/\.max$/i, '');
  } else if (/\.(atual|cur|current|val)$/i.test(baseKey)) {
    baseKey = baseKey.replace(/\.(atual|cur|current|val)$/i, '');
  } else if (/\.(marcado|treinado|prof|proficiente)$/i.test(baseKey)) {
    wantMarked = true;
    baseKey = baseKey.replace(/\.(marcado|treinado|prof|proficiente)$/i, '');
  }

  // Check dotted table or checklist references first when `.` is present
  if (baseKey.includes('.')) {
    const tblHit = lookupTableVariable(baseKey, wantMax, blocks);
    if (tblHit) return tblHit;

    // Checklist item: `{ChecklistName.ItemLabel}` -> 1 if checked else 0
    const [chkName, itemName] = baseKey.split('.').map((s) => s.trim());
    if (chkName && itemName) {
      const chkBlock = blocks.find(
        (b) => b.type === 'checklist' && normalizeSheetKey(b.label) === normalizeSheetKey(chkName)
      );
      if (chkBlock) {
        const it = (chkBlock.checklistItems || []).find(
          (ci) => normalizeSheetKey(ci.label) === normalizeSheetKey(itemName)
        );
        if (it) {
          return {
            value: it.checked ? 1 : 0,
            isText: false,
            resolvedName: `${chkBlock.label}.${it.label}`,
          };
        }
      }
    }
  }

  const normKey = normalizeSheetKey(baseKey);
  if (!normKey) return null;

  const extractBlockResult = (b: SheetBlock): SheetResolvedValue => {
    if (wantMarked) {
      return {
        value: b.marked ? 1 : 0,
        isText: false,
        resolvedName: `${b.label} (Marcado)`,
      };
    }
    if (b.type === 'bar') {
      return {
        value: wantMax ? Number(b.max ?? 0) : Number(b.current ?? 0),
        isText: false,
        resolvedName: wantMax ? `${b.label} Máx` : b.label,
      };
    }
    if (b.type === 'counter') {
      return {
        value: wantMax ? Number(b.maxCount ?? 0) : Number(b.count ?? 0),
        isText: false,
        resolvedName: wantMax ? `${b.label} Máx` : b.label,
      };
    }
    if (b.type === 'checklist') {
      const items = b.checklistItems || [];
      const checkedCount = items.filter((ci) => ci.checked).length;
      return {
        value: wantMax ? items.length : checkedCount,
        isText: false,
        resolvedName: b.label,
      };
    }
    if (b.type === 'attribute' && b.boxOnly && b.boxMode === 'text') {
      const txt = (b.text || '').trim();
      const parsedNum = parseNumericCellValue(txt, wantMax);
      return {
        value: parsedNum ?? 0,
        text: txt,
        isText: parsedNum === null,
        resolvedName: b.label,
      };
    }
    return {
      value: Number(b.value ?? 0),
      isText: false,
      resolvedName: b.label,
    };
  };

  const isValueBlock = (b: SheetBlock) =>
    b.type === 'attribute' || b.type === 'bar' || b.type === 'counter' || b.type === 'checklist';

  // 1. Exact normalized match on attributes / bars / counters / checklists
  const exact = blocks.find((b) => isValueBlock(b) && normalizeSheetKey(b.label) === normKey);
  if (exact) {
    return extractBlockResult(exact);
  }

  // 2. Alias / abbreviation lookup (e.g. "for" -> "Força", "vig" -> "Vigor", "pv" -> "Vida")
  const aliasCandidates = KNOWN_ABBR_ALIASES[normKey] || [];
  if (aliasCandidates.length > 0) {
    const aliasMatch = blocks.find((b) => {
      if (!isValueBlock(b)) return false;
      const bn = normalizeSheetKey(b.label);
      return aliasCandidates.some((c) => bn === c || bn.startsWith(c));
    });
    if (aliasMatch) {
      return extractBlockResult(aliasMatch);
    }
  }

  // 3. Prefix match (min 3 chars)
  if (normKey.length >= 3) {
    const prefixMatch = blocks.find(
      (b) => isValueBlock(b) && normalizeSheetKey(b.label).startsWith(normKey)
    );
    if (prefixMatch) {
      return extractBlockResult(prefixMatch);
    }
  }

  // 4. Fallback: single-key lookup inside tables (e.g., `{PO}` from Moedas table)
  const tableRowFallback = lookupTableVariable(baseKey, wantMax, blocks);
  if (tableRowFallback) return tableRowFallback;

  // 5. Fallback: checklist item by direct label (e.g. `{Escudo}`)
  for (const b of blocks) {
    if (b.type !== 'checklist') continue;
    const it = (b.checklistItems || []).find((ci) => normalizeSheetKey(ci.label) === normKey);
    if (it) {
      return {
        value: it.checked ? 1 : 0,
        isText: false,
        resolvedName: it.label,
      };
    }
  }

  return null;
}

/**
 * Looks up a numeric value from sheet blocks by full name, normalized name,
 * 3-letter abbreviation, table reference, or `.max` / `.atual` suffix.
 */
export function lookupSheetValue(
  refKey: string,
  blocks: SheetBlock[],
  context?: SheetFormulaContext
): { value: number; resolvedName: string; text?: string; isText?: boolean } | null {
  return lookupSheetTypedValue(refKey, blocks, context);
}

/**
 * Resolves all `{Attr}`, `{Bar.max}`, and `{Tabela.Linha.Coluna}` placeholders in a formula string
 * and returns the resolved expression + list of named substitutions.
 */
export function resolveSheetPlaceholders(
  formula: string,
  blocks: SheetBlock[],
  context?: SheetFormulaContext
): {
  resolved: string;
  substitutions: Array<{ token: string; name: string; value: number; text?: string }>;
} {
  const substitutions: Array<{ token: string; name: string; value: number; text?: string }> = [];
  const resolved = formula.replace(/@?\{([^}]+)\}/g, (full, rawKey: string) => {
    const found = lookupSheetTypedValue(rawKey, blocks, context);
    if (!found) return '0';
    substitutions.push({
      token: full,
      name: found.resolvedName,
      value: found.value,
      text: found.text,
    });
    if (found.isText && found.text !== undefined) {
      return JSON.stringify(found.text);
    }
    return String(found.value);
  });
  return { resolved, substitutions };
}

type EvalVal = number | string;

function isTruthyEvalVal(v: EvalVal): boolean {
  if (typeof v === 'number') return v !== 0 && Number.isFinite(v);
  const s = v.trim().toLowerCase();
  return s !== '' && s !== '0' && s !== 'false' && s !== 'nao' && s !== 'não';
}

function toNumEvalVal(v: EvalVal): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const parsed = Number(v.trim().replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

function compareEvalVals(
  left: EvalVal,
  right: EvalVal,
  op: '>' | '<' | '>=' | '<=' | '=' | '!='
): number {
  if (typeof left === 'string' || typeof right === 'string') {
    const ls = String(left).trim();
    const rs = String(right).trim();
    const ln = Number(ls.replace(',', '.'));
    const rn = Number(rs.replace(',', '.'));
    if (ls !== '' && rs !== '' && Number.isFinite(ln) && Number.isFinite(rn)) {
      if (op === '>') return ln > rn ? 1 : 0;
      if (op === '<') return ln < rn ? 1 : 0;
      if (op === '>=') return ln >= rn ? 1 : 0;
      if (op === '<=') return ln <= rn ? 1 : 0;
      if (op === '=') return ln === rn ? 1 : 0;
      return ln !== rn ? 1 : 0;
    }
    const lNorm = normalizeSheetKey(ls);
    const rNorm = normalizeSheetKey(rs);
    if (op === '=') return lNorm === rNorm ? 1 : 0;
    if (op === '!=') return lNorm !== rNorm ? 1 : 0;
    if (op === '>') return lNorm > rNorm ? 1 : 0;
    if (op === '<') return lNorm < rNorm ? 1 : 0;
    if (op === '>=') return lNorm >= rNorm ? 1 : 0;
    return lNorm <= rNorm ? 1 : 0;
  }
  if (op === '>') return left > right ? 1 : 0;
  if (op === '<') return left < right ? 1 : 0;
  if (op === '>=') return left >= right ? 1 : 0;
  if (op === '<=') return left <= right ? 1 : 0;
  if (op === '=') return left === right ? 1 : 0;
  return left !== right ? 1 : 0;
}

/**
 * Safe expression & simple-programming evaluator (zero eval / zero Function).
 * Supports:
 * - Numbers, Strings (`"..."` / `'...'`), `{Attr}`, `{Bar.max}`, `{Tabela.Linha.Coluna}`, `{Tabela.Coluna}`
 * - Arithmetic: +, -, *, /, %, **
 * - Comparisons: >, <, >=, <=, =, ==, !=, <> (numeric OR case/accent-insensitive text)
 * - Logic: and / && / e, or / || / ou, not / ! / nao
 * - Conditionals:
 *   - `if <cond> then <expr> else <expr>` (also `else if` / `elif`, optional comma before `then`, optional `else`)
 *   - Portuguese: `se <cond> entao <expr> senao se <cond> entao <expr> senao <expr>`
 *   - Ternary: `<cond> ? <a> : <b>`
 *   - Function: `if(cond, a, b)`
 * - Built-ins: floor(), ceil(), round(), abs(), min(), max(), sum(), avg(), count()
 */
export function evaluateDerivedExpression(
  formula: string,
  blocks: SheetBlock[],
  context?: SheetFormulaContext
): EvalVal | null {
  if (!formula || !formula.trim()) return null;
  const { resolved } = resolveSheetPlaceholders(formula, blocks, context);

  type Token =
    | { type: 'num'; val: number }
    | { type: 'str'; val: string }
    | { type: 'op'; val: '+' | '-' | '*' | '/' | '%' | '**' }
    | { type: 'cmp'; val: '>' | '<' | '>=' | '<=' | '=' | '!=' }
    | { type: 'and' }
    | { type: 'or' }
    | { type: 'not' }
    | { type: 'kw'; val: 'if' | 'then' | 'else' | 'elif' }
    | { type: 'qmark' }
    | { type: 'colon' }
    | { type: 'lparen' }
    | { type: 'rparen' }
    | { type: 'comma' }
    | { type: 'ident'; val: string };

  const tokens: Token[] = [];
  let i = 0;
  const src = resolved.trim();
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    // Quoted strings ("..." or '...')
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let strVal = '';
      while (i < src.length && src[i] !== quote) {
        if (src[i] === '\\' && i + 1 < src.length) {
          i++;
          strVal += src[i++];
        } else {
          strVal += src[i++];
        }
      }
      if (i < src.length && src[i] === quote) i++;
      tokens.push({ type: 'str', val: strVal });
      continue;
    }
    // Numbers
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let numStr = '';
      while (i < src.length && /[0-9.]/.test(src[i])) {
        numStr += src[i++];
      }
      const n = Number(numStr);
      if (!Number.isFinite(n)) return null;
      tokens.push({ type: 'num', val: n });
      continue;
    }
    // Identifiers & Keywords (with Portuguese accents normalized)
    if (/[a-zA-ZÀ-ÿ_]/.test(ch)) {
      let id = '';
      while (i < src.length && /[a-zA-ZÀ-ÿ0-9_]/.test(src[i])) {
        id += src[i++];
      }
      const norm = id
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (norm === 'if' || norm === 'se') {
        // Distinguish `if(...)` function call from `if cond then ...` keyword!
        let look = i;
        while (look < src.length && /\s/.test(src[look])) look++;
        // Check if it looks like `if(cond, a, b)` vs `if (cond) then ...`
        if (src[look] === '(') {
          // Scan ahead inside parens to see if there's a top-level comma -> function call!
          let depth = 0;
          let hasTopComma = false;
          for (let j = look; j < src.length; j++) {
            const c = src[j];
            if (c === '"' || c === "'") {
              const q = c;
              j++;
              while (j < src.length && src[j] !== q) j++;
              continue;
            }
            if (c === '(') depth++;
            else if (c === ')') {
              depth--;
              if (depth === 0) break;
            } else if (c === ',' && depth === 1) {
              hasTopComma = true;
              break;
            }
          }
          if (hasTopComma) {
            tokens.push({ type: 'ident', val: 'if' });
          } else {
            tokens.push({ type: 'kw', val: 'if' });
          }
        } else {
          tokens.push({ type: 'kw', val: 'if' });
        }
      } else if (norm === 'then' || norm === 'entao') {
        tokens.push({ type: 'kw', val: 'then' });
      } else if (norm === 'else' || norm === 'senao') {
        tokens.push({ type: 'kw', val: 'else' });
      } else if (norm === 'elif' || norm === 'elseif') {
        tokens.push({ type: 'kw', val: 'elif' });
      } else if (norm === 'and' || norm === 'e') {
        tokens.push({ type: 'and' });
      } else if (norm === 'or' || norm === 'ou') {
        tokens.push({ type: 'or' });
      } else if (norm === 'not' || norm === 'nao') {
        tokens.push({ type: 'not' });
      } else if (norm === 'true' || norm === 'sim' || norm === 'verdadeiro') {
        tokens.push({ type: 'num', val: 1 });
      } else if (norm === 'false' || norm === 'falso') {
        tokens.push({ type: 'num', val: 0 });
      } else {
        tokens.push({ type: 'ident', val: norm });
      }
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === '**') {
      tokens.push({ type: 'op', val: '**' });
      i += 2;
      continue;
    }
    if (two === '&&') {
      tokens.push({ type: 'and' });
      i += 2;
      continue;
    }
    if (two === '||') {
      tokens.push({ type: 'or' });
      i += 2;
      continue;
    }
    if (two === '>=' || two === '<=' || two === '!=' || two === '<>' || two === '==') {
      tokens.push({
        type: 'cmp',
        val: two === '==' ? '=' : two === '<>' ? '!=' : (two as '>=' | '<=' | '!='),
      });
      i += 2;
      continue;
    }
    if (ch === '!') {
      tokens.push({ type: 'not' });
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%') {
      tokens.push({ type: 'op', val: ch });
      i++;
      continue;
    }
    if (ch === '>' || ch === '<' || ch === '=') {
      tokens.push({ type: 'cmp', val: ch });
      i++;
      continue;
    }
    if (ch === '?') {
      tokens.push({ type: 'qmark' });
      i++;
      continue;
    }
    if (ch === ':') {
      tokens.push({ type: 'colon' });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    return null;
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseTop = (): EvalVal => parseConditional();

  const parseConditional = (): EvalVal => {
    const t = peek();
    if (t?.type === 'kw' && t.val === 'if') {
      consume(); // 'if'
      const cond = parseOr();
      // Allow optional comma before `then` (e.g. `if X = Y, then A else B`)
      if (peek()?.type === 'comma') consume();
      const maybeThen = peek();
      if (maybeThen?.type === 'kw' && maybeThen.val === 'then') {
        consume();
      }
      const thenBranch = parseConditional();
      if (peek()?.type === 'comma') consume();
      let elseBranch: EvalVal = 0;
      const next = peek();
      if (next?.type === 'kw' && next.val === 'elif') {
        // Rewrite elif as nested if
        tokens[pos] = { type: 'kw', val: 'if' };
        elseBranch = parseConditional();
      } else if (next?.type === 'kw' && next.val === 'else') {
        consume();
        elseBranch = parseConditional();
      }
      return isTruthyEvalVal(cond) ? thenBranch : elseBranch;
    }

    const expr = parseOr();
    if (peek()?.type === 'qmark') {
      consume();
      const thenBranch = parseConditional();
      if (peek()?.type === 'colon') {
        consume();
        const elseBranch = parseConditional();
        return isTruthyEvalVal(expr) ? thenBranch : elseBranch;
      }
      return isTruthyEvalVal(expr) ? thenBranch : 0;
    }
    return expr;
  };

  const parseOr = (): EvalVal => {
    let left = parseAnd();
    while (peek()?.type === 'or') {
      consume();
      const right = parseAnd();
      left = isTruthyEvalVal(left) || isTruthyEvalVal(right) ? 1 : 0;
    }
    return left;
  };

  const parseAnd = (): EvalVal => {
    let left = parseComparison();
    while (peek()?.type === 'and') {
      consume();
      const right = parseComparison();
      left = isTruthyEvalVal(left) && isTruthyEvalVal(right) ? 1 : 0;
    }
    return left;
  };

  const parseComparison = (): EvalVal => {
    let left = parseExpr();
    while (peek()?.type === 'cmp') {
      const op = (consume() as { type: 'cmp'; val: '>' | '<' | '>=' | '<=' | '=' | '!=' }).val;
      const right = parseExpr();
      left = compareEvalVals(left, right, op);
    }
    return left;
  };

  const parseExpr = (): EvalVal => {
    let left = parseTerm();
    while (
      peek()?.type === 'op' &&
      ((peek() as { val: string }).val === '+' || (peek() as { val: string }).val === '-')
    ) {
      const op = (consume() as { type: 'op'; val: '+' | '-' }).val;
      const right = parseTerm();
      if (op === '+' && (typeof left === 'string' || typeof right === 'string')) {
        left = `${left}${right}`;
      } else {
        const l = toNumEvalVal(left);
        const r = toNumEvalVal(right);
        left = op === '+' ? l + r : l - r;
      }
    }
    return left;
  };

  const parseTerm = (): EvalVal => {
    let left = parsePower();
    while (
      peek()?.type === 'op' &&
      ((peek() as { val: string }).val === '*' ||
        (peek() as { val: string }).val === '/' ||
        (peek() as { val: string }).val === '%')
    ) {
      const op = (consume() as { type: 'op'; val: '*' | '/' | '%' }).val;
      const right = parsePower();
      const l = toNumEvalVal(left);
      const r = toNumEvalVal(right);
      if (op === '/') left = r === 0 ? 0 : l / r;
      else if (op === '%') left = r === 0 ? 0 : l % r;
      else left = l * r;
    }
    return left;
  };

  const parsePower = (): EvalVal => {
    const base = parseUnary();
    if (peek()?.type === 'op' && (peek() as { val: string }).val === '**') {
      consume();
      return Math.pow(toNumEvalVal(base), toNumEvalVal(parsePower()));
    }
    return base;
  };

  const parseUnary = (): EvalVal => {
    const t = peek();
    if (t?.type === 'not') {
      consume();
      return isTruthyEvalVal(parseUnary()) ? 0 : 1;
    }
    if (t?.type === 'op' && (t.val === '+' || t.val === '-')) {
      consume();
      const val = toNumEvalVal(parseUnary());
      return t.val === '-' ? -val : val;
    }
    return parsePrimary();
  };

  const parsePrimary = (): EvalVal => {
    const t = peek();
    if (!t) return NaN;
    if (t.type === 'num') {
      consume();
      return t.val;
    }
    if (t.type === 'str') {
      consume();
      return t.val;
    }
    if (t.type === 'lparen') {
      consume();
      const val = parseTop();
      if (peek()?.type === 'rparen') consume();
      return val;
    }
    if (t.type === 'ident') {
      consume();
      const fn = t.val;
      if (peek()?.type === 'lparen') {
        consume();
        const args: EvalVal[] = [];
        if (peek()?.type !== 'rparen') {
          args.push(parseTop());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseTop());
          }
        }
        if (peek()?.type === 'rparen') consume();
        const numArgs = args.map(toNumEvalVal);
        if (fn === 'floor') return Math.floor(numArgs[0] ?? 0);
        if (fn === 'ceil') return Math.ceil(numArgs[0] ?? 0);
        if (fn === 'round') return Math.round(numArgs[0] ?? 0);
        if (fn === 'abs') return Math.abs(numArgs[0] ?? 0);
        if (fn === 'max') return numArgs.length ? Math.max(...numArgs) : 0;
        if (fn === 'min') return numArgs.length ? Math.min(...numArgs) : 0;
        if (fn === 'sum' || fn === 'soma') return numArgs.reduce((acc, v) => acc + v, 0);
        if (fn === 'avg' || fn === 'media') {
          return numArgs.length ? numArgs.reduce((acc, v) => acc + v, 0) / numArgs.length : 0;
        }
        if (fn === 'count' || fn === 'contar') return args.length;
        if (fn === 'if' || fn === 'se') {
          return isTruthyEvalVal(args[0] ?? 0) ? (args[1] ?? 0) : (args[2] ?? 0);
        }
      }
      // Bare identifier (e.g. unquoted word in comparison like `if {Classe} = Barbaro then 12`)
      return fn;
    }
    return NaN;
  };

  try {
    const result = parseTop();
    if (pos < tokens.length) return null;
    if (typeof result === 'number') {
      if (!Number.isFinite(result)) return null;
      return Math.round(result);
    }
    return result;
  } catch {
    return null;
  }
}

/**
 * Evaluates a numeric derived formula (returns rounded number or null).
 */
export function evaluateDerivedFormula(
  formula: string,
  blocks: SheetBlock[],
  context?: SheetFormulaContext
): number | null {
  const res = evaluateDerivedExpression(formula, blocks, context);
  if (typeof res === 'number' && Number.isFinite(res)) return res;
  if (typeof res === 'string') {
    const parsed = parseNumericCellValue(res);
    if (parsed !== null) return Math.round(parsed);
  }
  return null;
}

/**
 * Parses and executes simple assignment rules like:
 *   `if {Classe} = "Bárbaro", then {Dado de Vida} = 12`
 *   `if {Nível} >= 5 then {Ataques} = 2 else {Ataques} = 1`
 *   `se {Escudo} = 1 entao {Defesa} = 12 + {Destreza}`
 * Multiple rules can be separated by `;` or newlines.
 */
function tryExecuteAssignmentRules(
  formula: string,
  blocks: SheetBlock[],
  selfBlock: SheetBlock
): { matchedRules: boolean; nextBlocks: SheetBlock[]; changed: boolean; appliedCount: number } {
  // Quick check: must contain `then {Target} =` or `entao {Target} =`
  if (!/(?:then|ent[aã]o)\s+@?\{[^}]+\}\s*=/i.test(formula)) {
    return { matchedRules: false, nextBlocks: blocks, changed: false, appliedCount: 0 };
  }

  const statements = formula
    .split(/[;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let working = blocks;
  let changed = false;
  let appliedCount = 0;

  const applyAssignment = (targetKey: string, valueExpr: string) => {
    const evaluated = evaluateDerivedExpression(valueExpr, working, { selfBlock });
    if (evaluated === null) return;
    const normTarget = normalizeSheetKey(targetKey);
    const targetIdx = working.findIndex(
      (b) =>
        (b.type === 'attribute' || b.type === 'bar') &&
        normalizeSheetKey(b.label) === normTarget
    );
    if (targetIdx === -1) return;
    const target = working[targetIdx];
    if (target.type === 'attribute') {
      if (target.boxOnly && target.boxMode === 'text') {
        const nextText = String(evaluated);
        if (target.text !== nextText) {
          working = working.map((b, i) => (i === targetIdx ? { ...b, text: nextText } : b));
          changed = true;
        }
      } else {
        const nextNum = typeof evaluated === 'number' ? evaluated : toNumEvalVal(evaluated);
        if (target.value !== nextNum) {
          working = working.map((b, i) => (i === targetIdx ? { ...b, value: nextNum } : b));
          changed = true;
        }
      }
      appliedCount++;
    } else if (target.type === 'bar') {
      const nextMax = Math.max(
        1,
        typeof evaluated === 'number' ? evaluated : toNumEvalVal(evaluated)
      );
      if (target.max !== nextMax) {
        const prevMax = target.max ?? nextMax;
        const prevCur = target.current ?? nextMax;
        const nextCur = prevCur >= prevMax ? nextMax : Math.min(nextMax, Math.max(0, prevCur));
        working = working.map((b, i) =>
          i === targetIdx ? { ...b, max: nextMax, current: nextCur } : b
        );
        changed = true;
      }
      appliedCount++;
    }
  };

  for (const stmt of statements) {
    // Pattern: `if <cond>[,] then {<target>} = <thenExpr> [else {<elseTarget>} = <elseExpr>]`
    const ruleMatch = stmt.match(
      /^(?:if|se)\s+(.+?)\s*,?\s*(?:then|ent[aã]o)\s+@?\{([^}]+)\}\s*=\s*(.+)$/i
    );
    if (!ruleMatch) continue;
    const condExpr = ruleMatch[1].trim();
    const thenTarget = ruleMatch[2].trim();
    const rest = ruleMatch[3].trim();

    // Check optional `else {Target} = <expr>`
    const elseMatch = rest.match(
      /^(.+?)\s+(?:else|sen[aã]o)\s+@?\{([^}]+)\}\s*=\s*(.+)$/i
    );
    const thenValExpr = elseMatch ? elseMatch[1].trim() : rest;
    const elseTarget = elseMatch ? elseMatch[2].trim() : null;
    const elseValExpr = elseMatch ? elseMatch[3].trim() : null;

    const condResult = evaluateDerivedExpression(condExpr, working, { selfBlock });
    if (condResult !== null && isTruthyEvalVal(condResult)) {
      applyAssignment(thenTarget, thenValExpr);
    } else if (elseTarget && elseValExpr) {
      applyAssignment(elseTarget, elseValExpr);
    }
  }

  return { matchedRules: true, nextBlocks: working, changed, appliedCount };
}

/**
 * Extracts the current token being typed right before the caret for smart autocomplete.
 */
export function extractAutocompleteFragment(
  text: string,
  cursorPos: number
): { start: number; end: number; query: string; insideBraces: boolean } {
  const safeCursor = Math.max(0, Math.min(text.length, cursorPos));
  const before = text.slice(0, safeCursor);

  // Check if user is inside `{...` or `@{...`
  const openBraceIdx = before.lastIndexOf('{');
  const closeBraceIdx = before.lastIndexOf('}');
  if (openBraceIdx > closeBraceIdx) {
    const startIdx = openBraceIdx > 0 && before[openBraceIdx - 1] === '@' ? openBraceIdx - 1 : openBraceIdx;
    return {
      start: startIdx,
      end: safeCursor,
      query: before.slice(openBraceIdx + 1),
      insideBraces: true,
    };
  }

  // Otherwise grab the trailing word/token (letters, accents, dots, colons, @)
  const wordMatch = before.match(/([@a-zA-ZÀ-ÿ0-9_.:!><=]+)$/);
  if (wordMatch) {
    const word = wordMatch[1];
    return {
      start: safeCursor - word.length,
      end: safeCursor,
      query: word,
      insideBraces: false,
    };
  }

  return { start: safeCursor, end: safeCursor, query: '', insideBraces: false };
}

/**
 * Quest Portal-style autocomplete suggestions for roll formulas & derived resource formulas.
 * Typing "for" suggests `{Força}` with its live modifier, typing "cri" suggests `crit:19`, etc.
 */
export function getSheetFormulaSuggestions(
  input: string,
  cursorPos: number,
  sheet: CharacterSheet | null | undefined,
  campaignSystem?: string,
  mode: 'roll' | 'derived' = 'roll'
): {
  fragment: { start: number; end: number; query: string; insideBraces: boolean };
  suggestions: FormulaSuggestion[];
} {
  const fragment = extractAutocompleteFragment(input, cursorPos);
  const qNorm = normalizeSheetKey(fragment.query);
  const profile = analyzeSheetSystem(sheet, campaignSystem);
  const blocks = sheet?.blocks || [];

  const scored: Array<{ score: number; item: FormulaSuggestion }> = [];
  const seenInsert = new Set<string>();

  const pushScored = (score: number, item: FormulaSuggestion) => {
    if (seenInsert.has(item.insertText)) return;
    seenInsert.add(item.insertText);
    scored.push({ score, item });
  };

  const matchScore = (name: string, abbr?: string): number => {
    if (!qNorm) return 20;
    const n = normalizeSheetKey(name);
    const a = normalizeSheetKey(abbr || '');
    if (n === qNorm || (a && a === qNorm)) return 100;
    if (n.startsWith(qNorm) || (a && a.startsWith(qNorm))) return 85;
    const aliases = KNOWN_ABBR_ALIASES[qNorm] || [];
    if (aliases.some((al) => n === al || n.startsWith(al))) return 82;
    if (n.includes(qNorm)) return 60;
    return 0;
  };

  // 1. Live attributes, skills, bars, counters & interactive tables from the current character sheet
  for (const b of blocks) {
    if (b.type === 'attribute') {
      const isTextVar = Boolean(b.boxOnly && b.boxMode === 'text');
      const val = Number(b.value ?? 0);
      const valStr = isTextVar
        ? b.text?.trim()
          ? `"${b.text.trim()}"`
          : '""'
        : val >= 0
          ? `+${val}`
          : String(val);
      const score = matchScore(b.label);
      if (score > 0 || fragment.insideBraces) {
        pushScored(score + 20, {
          id: `attr_${b.id}`,
          insertText: `{${b.label}}`,
          label: b.label,
          detail: isTextVar
            ? 'Variável de texto da ficha'
            : b.diceType
              ? `Atributo (${b.diceType})`
              : 'Variável numérica da ficha',
          category: 'atributo',
          liveValue: valStr,
        });
      }
    } else if (b.type === 'bar') {
      const scoreCur = matchScore(b.label);
      const scoreMax = matchScore(`${b.label}.max`);
      if (scoreCur > 0 || scoreMax > 0 || fragment.insideBraces) {
        pushScored(Math.max(scoreCur, scoreMax) + 12, {
          id: `bar_cur_${b.id}`,
          insertText: `{${b.label}}`,
          label: `${b.label} (Atual)`,
          detail: `Recurso da ficha`,
          category: 'recurso',
          liveValue: `${b.current ?? 0}/${b.max ?? 0}`,
        });
        pushScored(Math.max(scoreCur, scoreMax) + 10, {
          id: `bar_max_${b.id}`,
          insertText: `{${b.label}.max}`,
          label: `${b.label} (Máximo)`,
          detail: `Valor máximo do recurso`,
          category: 'recurso',
          liveValue: String(b.max ?? 0),
        });
      }
    } else if (b.type === 'counter') {
      const score = matchScore(b.label);
      if (score > 0 || fragment.insideBraces) {
        pushScored(score + 10, {
          id: `counter_${b.id}`,
          insertText: `{${b.label}}`,
          label: b.label,
          detail: 'Contador da ficha',
          category: 'recurso',
          liveValue: `${b.count ?? 0}/${b.maxCount ?? 0}`,
        });
      }
    } else if (b.type === 'table' && b.tableHeaders && b.tableHeaders.length > 0) {
      const tName = b.label.trim();
      const rows = b.tableRows || [];
      // Suggest column aggregates `{Tabela.Coluna}`
      b.tableHeaders.forEach((hdr, colIdx) => {
        const hName = hdr.trim();
        if (!hName) return;
        const ref = `${tName}.${hName}`;
        const score = Math.max(matchScore(ref), matchScore(tName) > 0 ? 55 : 0);
        if (score > 0 || fragment.insideBraces) {
          let colSum = 0;
          let numCount = 0;
          for (const row of rows) {
            const p = parseNumericCellValue(row[colIdx] ?? '');
            if (p !== null) {
              colSum += p;
              numCount++;
            }
          }
          if (numCount > 0 || colIdx > 0) {
            pushScored(score + 6, {
              id: `tbl_col_${b.id}_${colIdx}`,
              insertText: `{${ref}}`,
              label: `${tName} · ${hName}`,
              detail: `Soma da coluna "${hName}" da tabela`,
              category: 'recurso',
              liveValue: numCount > 0 ? String(Math.round(colSum * 100) / 100) : '0',
            });
          }
        }
      });
      // Suggest named rows `{Tabela.Linha}` (if query matches or inside braces)
      rows.slice(0, 10).forEach((row, rIdx) => {
        const rowKey = (row[0] || '').trim();
        if (!rowKey || row.length < 2) return;
        const ref = `${tName}.${rowKey}`;
        const score = Math.max(matchScore(ref), matchScore(rowKey));
        if (score > 0) {
          const valPreview = (row[1] || '').trim();
          pushScored(score + 4, {
            id: `tbl_row_${b.id}_${rIdx}`,
            insertText: `{${ref}}`,
            label: `${tName} · ${rowKey}`,
            detail: `Valor da linha "${rowKey}" na tabela`,
            category: 'recurso',
            liveValue: valPreview || '0',
          });
        }
      });
    }
  }

  // 2. Roll snippets, Quest Portal modifiers & functions (only in roll mode and when not inside `{...`)
  if (mode === 'roll' && !fragment.insideBraces) {
    const rollSnippets: Array<{
      keys: string[];
      insertText: string;
      label: string;
      detail: string;
      category: 'formula' | 'critico';
    }> = [
      {
        keys: ['vantagem', 'adv', 'kh', 'k1', '2d20', 'maior'],
        insertText: '2d20k1',
        label: 'Vantagem (2d20k1)',
        detail: 'Rola 2d20 e mantém o maior dado',
        category: 'formula',
      },
      {
        keys: ['desvantagem', 'dis', 'kl', 'kl1', '2d20', 'menor'],
        insertText: '2d20kl1',
        label: 'Desvantagem (2d20kl1)',
        detail: 'Rola 2d20 e mantém o menor dado',
        category: 'formula',
      },
      {
        keys: ['4d6', 'k3', 'atributo', 'keep', 'manter'],
        insertText: '4d6k3',
        label: 'Manter 3 maiores (4d6k3)',
        detail: 'Rola 4d6 e soma os 3 maiores resultados',
        category: 'formula',
      },
      {
        keys: ['drop', 'descartar', 'd1', 'dl', '4d6'],
        insertText: '4d6d1',
        label: 'Descartar menor (4d6d1)',
        detail: 'Rola 4d6 e descarta o menor dado',
        category: 'formula',
      },
      {
        keys: ['dh', 'drop', 'descartar', 'maior'],
        insertText: '4d6dh1',
        label: 'Descartar maior (4d6dh1)',
        detail: 'Rola 4d6 e descarta o maior dado',
        category: 'formula',
      },
      {
        keys: ['sucesso', 'sucessos', 'pool', 'd10', 'contar'],
        insertText: '5d10>7',
        label: 'Contar Sucessos (5d10>7)',
        detail: 'Conta quantos dados tiraram 7 ou mais',
        category: 'formula',
      },
      {
        keys: ['falha', 'sucesso', 'f<', 'subtrair', 'pool'],
        insertText: '5d10>7f<3',
        label: 'Sucessos vs Falhas (5d10>7f<3)',
        detail: 'Soma sucessos (7+) e subtrai falhas (1–3)',
        category: 'formula',
      },
      {
        keys: ['if', 'se', 'condicao', 'condicional'],
        insertText: 'if(d20 > 10, d8, d4)',
        label: 'Condicional if(cond, sim, não)',
        detail: 'Se a condição passar, rola a 1ª opção; senão a 2ª',
        category: 'formula',
      },
      {
        keys: ['floor', 'metade', 'dividir', 'arredondar'],
        insertText: 'floor(',
        label: 'floor(...) — Arredonda p/ baixo',
        detail: 'Ex: floor(1d10 / 2) divide e arredonda para baixo',
        category: 'formula',
      },
      {
        keys: ['ceil', 'arredondar', 'cima'],
        insertText: 'ceil(',
        label: 'ceil(...) — Arredonda p/ cima',
        detail: 'Ex: ceil(1d10 / 2) arredonda para cima',
        category: 'formula',
      },
      {
        keys: ['round', 'arredondar'],
        insertText: 'round(',
        label: 'round(...) — Arredonda',
        detail: 'Arredonda para o inteiro mais próximo',
        category: 'formula',
      },
      {
        keys: ['max', 'maior'],
        insertText: 'max(',
        label: 'max(a, b) — Maior valor',
        detail: 'Escolhe o maior resultado entre dois valores',
        category: 'formula',
      },
      {
        keys: ['min', 'menor'],
        insertText: 'min(',
        label: 'min(a, b) — Menor valor',
        detail: 'Escolhe o menor resultado entre dois valores',
        category: 'formula',
      },
      {
        keys: ['explodir', 'explode', '!', 'composto'],
        insertText: '1d6!',
        label: 'Dado Explosivo (1d6!)',
        detail: 'Rola um dado extra ao tirar o valor máximo',
        category: 'formula',
      },
      {
        keys: ['rerrolar', 'reroll', 'ro', 'r1'],
        insertText: '2d6r1',
        label: 'Rerrolar 1s (2d6r1)',
        detail: 'Rerrola automaticamente resultados 1 (use ro1 para só 1x)',
        category: 'formula',
      },
      {
        keys: ['crit', 'critico', 'cs', '19', 'margem'],
        insertText: 'crit:19',
        label: 'Crítico 19–20 (crit:19)',
        detail: 'Define margem de acerto crítico a partir de 19',
        category: 'critico',
      },
      {
        keys: ['crit', 'critico', '18', 'margem'],
        insertText: 'crit:18',
        label: 'Crítico 18–20 (crit:18)',
        detail: 'Define margem de acerto crítico a partir de 18',
        category: 'critico',
      },
      {
        keys: ['x2', 'x3', 'mult', 'critico'],
        insertText: 'x3',
        label: 'Multiplicador x3',
        detail: 'Marca crítico com multiplicador x3',
        category: 'critico',
      },
      {
        keys: ['fumble', 'cf', 'falha', 'desastre'],
        insertText: 'fumble:1',
        label: 'Falha Crítica 1',
        detail: 'Define limite de falha crítica (desastre)',
        category: 'critico',
      },
      {
        keys: ['1d20', 'd20', 'teste'],
        insertText: `${profile.baseDie} + `,
        label: `Teste Base (${profile.baseDie})`,
        detail: `Dado padrão do sistema ${profile.name}`,
        category: 'formula',
      },
    ];

    for (const snip of rollSnippets) {
      const matched =
        !qNorm ||
        snip.keys.some((k) => k.startsWith(qNorm) || qNorm.startsWith(k)) ||
        normalizeSheetKey(snip.label).includes(qNorm);
      if (matched) {
        pushScored(qNorm ? 72 : 12, {
          id: `snip_${snip.insertText}`,
          insertText: snip.insertText,
          label: snip.label,
          detail: snip.detail,
          category: snip.category,
        });
      }
    }
  }

  // 3. Derived math & conditional programming helpers (when editing valueFormula / maxFormula)
  if (mode === 'derived' && !fragment.insideBraces) {
    const mathHelpers = [
      {
        insertText: 'if {Nível} >= 5 then 4 else 2',
        label: 'if X >= Y then A else B',
        detail: 'Condicional: calcula valor conforme regra',
      },
      {
        insertText: 'if {Classe} = "Bárbaro", then {Dado de Vida} = 12',
        label: 'if X = Y, then {Z} = F',
        detail: 'Regra: altera outra variável da ficha automaticamente',
      },
      { insertText: 'if(', label: 'if(cond, sim, não)', detail: 'Escolhe valor conforme condição' },
      { insertText: 'floor(', label: 'floor(...)', detail: 'Arredonda para baixo' },
      { insertText: 'ceil(', label: 'ceil(...)', detail: 'Arredonda para cima' },
      { insertText: 'round(', label: 'round(...)', detail: 'Arredonda para o inteiro mais próximo' },
      { insertText: 'max(', label: 'max(a, b)', detail: 'Maior entre dois valores' },
      { insertText: 'min(', label: 'min(a, b)', detail: 'Menor entre dois valores' },
      { insertText: 'abs(', label: 'abs(...)', detail: 'Valor absoluto (sempre positivo)' },
      { insertText: '{marcado}', label: '{marcado}', detail: '1 se perícia marcada/treinada, 0 se não' },
      { insertText: '{outros}', label: '{outros}', detail: 'Bônus extra do próprio bloco' },
    ];
    for (const m of mathHelpers) {
      if (
        !qNorm ||
        normalizeSheetKey(m.label).includes(qNorm) ||
        normalizeSheetKey(m.insertText).includes(qNorm)
      ) {
        pushScored(qNorm ? 65 : 8, {
          id: `math_${m.insertText}`,
          insertText: m.insertText,
          label: m.label,
          detail: m.detail,
          category: 'formula',
        });
      }
    }
  }

  // 4. System-recommended attributes not yet on the sheet (only if query matches)
  if (qNorm.length >= 2) {
    for (const core of profile.coreAttributes) {
      const score = matchScore(core.name, core.abbr);
      if (score > 0) {
        pushScored(score - 15, {
          id: `sys_${core.name}`,
          insertText: `{${core.name}}`,
          label: `${core.name} (${core.abbr})`,
          detail: `Atributo padrão de ${profile.name}`,
          category: 'sistema',
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return {
    fragment,
    suggestions: scored.slice(0, 8).map((s) => s.item),
  };
}

/**
 * Suggests attributes or resource bars to add to a sheet based on the detected RPG system.
 */
export function getSystemFieldSuggestions(
  query: string,
  sheet: CharacterSheet | null | undefined,
  kind: 'attribute' | 'bar',
  campaignSystem?: string
): FieldSuggestion[] {
  const profile = analyzeSheetSystem(sheet, campaignSystem);
  const existingNames = new Set(
    (sheet?.blocks || []).map((b) => normalizeSheetKey(b.label))
  );
  const qNorm = normalizeSheetKey(query);

  if (kind === 'attribute') {
    return profile.coreAttributes
      .filter((a) => !existingNames.has(normalizeSheetKey(a.name)))
      .filter((a) => {
        if (!qNorm) return true;
        const n = normalizeSheetKey(a.name);
        const ab = normalizeSheetKey(a.abbr);
        return n.includes(qNorm) || ab.includes(qNorm);
      })
      .map((a) => ({
        name: a.name,
        abbr: a.abbr,
        diceType: a.diceType,
        description: `Padrão ${profile.name} (${a.diceType})`,
      }));
  }

  return profile.coreResources
    .filter((r) => !existingNames.has(normalizeSheetKey(r.name)))
    .filter((r) => {
      if (!qNorm) return true;
      const n = normalizeSheetKey(r.name);
      const ab = normalizeSheetKey(r.abbr);
      return n.includes(qNorm) || ab.includes(qNorm);
    })
    .map((r) => ({
      name: r.name,
      abbr: r.abbr,
      maxFormula: r.maxFormula,
      derivedHint: r.derivedHint,
      description: `${r.derivedHint} · ${r.maxFormula}`,
    }));
}

/**
 * Recalculates dynamic modifier attributes (`valueFormula`), conditional assignment rules
 * (`if X = Y, then {Z} = F`), text variable formulas, and resource bars (`maxFormula`) in cascade.
 * Runs up to 4 fixed-point passes so multi-step dependencies settle cleanly.
 */
export function recalculateDerivedBars(blocks: SheetBlock[]): SheetBlock[] {
  let working = blocks;
  let anyChanged = false;

  // Passes 1–4: Attributes, Conditional Rules & Text Variable Boxes
  for (let pass = 0; pass < 4; pass++) {
    let passChanged = false;

    for (let idx = 0; idx < working.length; idx++) {
      const b = working[idx];
      if (b.type !== 'attribute' || !b.valueFormula?.trim()) continue;

      // 1. Direct assignment rules (`if {X} = Y, then {Z} = F`)
      const ruleRes = tryExecuteAssignmentRules(b.valueFormula, working, b);
      if (ruleRes.matchedRules) {
        if (ruleRes.changed) {
          working = ruleRes.nextBlocks;
          passChanged = true;
          anyChanged = true;
        }
        const curSelf = working[idx];
        const summaryVal = ruleRes.appliedCount;
        if (curSelf.boxOnly && curSelf.boxMode === 'text') {
          const nextText = summaryVal > 0 ? `${summaryVal} regra(s) ativa(s)` : 'Inativa';
          if (curSelf.text !== nextText) {
            working = working.map((item, i) => (i === idx ? { ...item, text: nextText } : item));
            passChanged = true;
            anyChanged = true;
          }
        } else if (curSelf.value !== summaryVal) {
          working = working.map((item, i) => (i === idx ? { ...item, value: summaryVal } : item));
          passChanged = true;
          anyChanged = true;
        }
        continue;
      }

      // 2. General expression (numeric OR string, including `if ... then ... else ...` and table variables)
      const evaluated = evaluateDerivedExpression(b.valueFormula, working, { selfBlock: b });
      if (evaluated !== null) {
        if (typeof evaluated === 'number' && Number.isFinite(evaluated)) {
          const nextText = b.boxMode === 'text' ? String(evaluated) : b.text;
          if (evaluated !== b.value || nextText !== b.text) {
            working = working.map((item, i) =>
              i === idx
                ? {
                    ...item,
                    value: evaluated,
                    ...(item.boxMode === 'text' ? { text: String(evaluated) } : {}),
                  }
                : item
            );
            passChanged = true;
            anyChanged = true;
          }
          continue;
        }
        if (typeof evaluated === 'string') {
          if (b.boxMode === 'text') {
            if (b.text !== evaluated) {
              working = working.map((item, i) => (i === idx ? { ...item, text: evaluated } : item));
              passChanged = true;
              anyChanged = true;
            }
            continue;
          }
          const parsedNum = parseNumericCellValue(evaluated);
          if (parsedNum !== null) {
            const rounded = Math.round(parsedNum);
            if (rounded !== b.value) {
              working = working.map((item, i) => (i === idx ? { ...item, value: rounded } : item));
              passChanged = true;
              anyChanged = true;
            }
            continue;
          }
        }
      }

      // 3. Fallback for text-mode variable boxes using template interpolation like "Nível {Nível} ({Classe})"
      if (b.boxMode === 'text' && b.valueFormula.includes('{')) {
        const interpolated = b.valueFormula.replace(/@?\{([^}]+)\}/g, (_full, rawKey: string) => {
          const typed = lookupSheetTypedValue(rawKey, working, { selfBlock: b });
          if (typed) {
            return typed.isText ? typed.text ?? '' : String(typed.value);
          }
          return '0';
        });
        if (interpolated !== b.text) {
          working = working.map((item, i) => (i === idx ? { ...item, text: interpolated } : item));
          passChanged = true;
          anyChanged = true;
        }
      }
    }

    // Recalculate Resource Bars with maxFormula inside the pass so attributes referencing `{Vida.max}` also converge
    working = working.map((b) => {
      if (b.type !== 'bar' || !b.maxFormula?.trim()) return b;
      const computed = evaluateDerivedFormula(b.maxFormula, working, { selfBlock: b });
      if (computed === null || computed <= 0) return b;
      const clampedMax = Math.max(1, computed);
      if (clampedMax !== b.max) {
        passChanged = true;
        anyChanged = true;
        const prevMax = b.max ?? clampedMax;
        const prevCur = b.current ?? clampedMax;
        const nextCur =
          prevCur >= prevMax ? clampedMax : Math.min(clampedMax, Math.max(0, prevCur));
        return {
          ...b,
          max: clampedMax,
          current: nextCur,
        };
      }
      return b;
    });

    if (!passChanged) break;
  }

  return anyChanged ? working : blocks;
}

/**
 * Extracts a character sheet's default critical threshold (if configured via a
 * "Crítico" attribute or detected system profile).
 */
export function getSheetDefaultCritSettings(
  sheet: CharacterSheet | null | undefined,
  campaignSystem?: string
): { critMin: number; fumbleMax: number; critMultiplier: number } {
  const profile = analyzeSheetSystem(sheet, campaignSystem);
  const blocks = sheet?.blocks || [];
  const critBlock = blocks.find((b) => {
    if (b.type !== 'attribute') return false;
    const n = normalizeSheetKey(b.label);
    return (
      n === 'critico' ||
      n === 'margemdecritico' ||
      n === 'margemcritica' ||
      n === 'crit'
    );
  });
  const critMin =
    critBlock && Number(critBlock.value) >= 2 && Number(critBlock.value) <= 20
      ? Number(critBlock.value)
      : profile.defaultCritMin;
  return {
    critMin,
    fumbleMax: profile.defaultFumbleMax,
    critMultiplier: profile.defaultCritMultiplier,
  };
}

export interface SheetVttLinkedStats {
  hpBlock: SheetBlock | null;
  manaBlock: SheetBlock | null;
  acBlock: SheetBlock | null;
  levelBlock: SheetBlock | null;
  initiativeBlock: SheetBlock | null;
  hpCurrent: number;
  hpMax: number;
  acValue: number | null;
  levelValue: number | null;
  initiativeValue: number | null;
  initiativeFormula: string;
}

/**
 * Extracts VTT-linked stats (Vida/PV, Mana/PE/SAN, CA/Defesa, Nível, Iniciativa) from a sheet,
 * respecting explicit `vttRole` bindings first and falling back to smart label matching.
 */
export function extractSheetVttStats(
  sheet: CharacterSheet | null | undefined,
  campaignSystem?: string
): SheetVttLinkedStats {
  const blocks = sheet?.blocks || [];
  const profile = analyzeSheetSystem(sheet, campaignSystem);

  const bars = blocks.filter((b) => b.type === 'bar');
  const attrs = blocks.filter((b) => b.type === 'attribute');
  const items = blocks.filter((b) => b.type === 'item');

  const hpBlock =
    bars.find((b) => b.vttRole === 'hp') ||
    bars.find((b) => {
      const k = normalizeSheetKey(b.label);
      return (
        b.vttRole !== 'none' &&
        (k.includes('vida') || k === 'pv' || k === 'hp' || k.includes('vitalidade'))
      );
    }) ||
    bars.find((b) => b.vttRole !== 'none') ||
    null;

  const manaBlock =
    bars.find((b) => b.vttRole === 'mana' && b.id !== hpBlock?.id) ||
    bars.find((b) => b.id !== hpBlock?.id && b.vttRole !== 'none') ||
    null;

  const acBlock =
    attrs.find((b) => b.vttRole === 'ac') ||
    attrs.find((b) => {
      const k = normalizeSheetKey(b.label);
      return (
        b.vttRole !== 'none' &&
        (k === 'ca' ||
          k === 'ac' ||
          k.includes('defesa') ||
          k.includes('classedeamadura') ||
          k.includes('classearmadura') ||
          k.includes('armadura') ||
          k === 'esquiva')
      );
    }) ||
    null;

  const levelBlock =
    attrs.find((b) => {
      const k = normalizeSheetKey(b.label);
      return (
        k === 'nivel' ||
        k === 'level' ||
        k === 'lvl' ||
        k === 'niv' ||
        k === 'nex' ||
        k.startsWith('nivel')
      );
    }) || null;

  const initiativeBlock =
    blocks.find(
      (b) => (b.type === 'attribute' || b.type === 'item') && b.vttRole === 'initiative'
    ) ||
    [...attrs, ...items].find((b) => {
      const k = normalizeSheetKey(b.label);
      return b.vttRole !== 'none' && (k.includes('iniciativa') || k === 'inic' || k === 'init');
    }) ||
    attrs.find((b) => {
      const k = normalizeSheetKey(b.label);
      return b.vttRole !== 'none' && (k.includes('destreza') || k.includes('agilidade') || k === 'des' || k === 'agi');
    }) ||
    null;

  const hpCurrent = hpBlock ? Number(hpBlock.current ?? 20) : 20;
  const hpMax = hpBlock ? Math.max(1, Number(hpBlock.max ?? 20)) : 20;
  const acValue = acBlock ? Number(acBlock.value ?? 10) : null;
  const levelValue = levelBlock ? Number(levelBlock.value ?? 1) : null;
  const initiativeValue =
    initiativeBlock && initiativeBlock.type === 'attribute'
      ? Number(initiativeBlock.value ?? 0)
      : initiativeBlock && initiativeBlock.type === 'item'
      ? Number(initiativeBlock.bonus ?? 0)
      : null;

  let initiativeFormula = `${profile.baseDie}`;
  if (initiativeBlock) {
    if (initiativeBlock.formula?.trim()) {
      initiativeFormula = initiativeBlock.formula.trim();
    } else if (initiativeBlock.type === 'attribute') {
      const dt = initiativeBlock.diceType || profile.baseDie;
      if (dt === 'pool_d20') {
        initiativeFormula = `max(1, {${initiativeBlock.label}})d20k1`;
      } else {
        initiativeFormula = `${dt} + {${initiativeBlock.label}}`;
      }
    } else if (initiativeBlock.type === 'item') {
      const dt = initiativeBlock.diceType || profile.baseDie;
      const parts = [dt];
      if (initiativeBlock.linkedAttribute) parts.push(`{${initiativeBlock.linkedAttribute}}`);
      if (initiativeBlock.bonus) parts.push(String(initiativeBlock.bonus));
      initiativeFormula = parts.join(' + ');
    }
  }

  return {
    hpBlock,
    manaBlock,
    acBlock,
    levelBlock,
    initiativeBlock,
    hpCurrent,
    hpMax,
    acValue,
    levelValue,
    initiativeValue,
    initiativeFormula,
  };
}

export type InlineDiceSegment =
  | { type: 'text'; text: string }
  | { type: 'roll'; rawText: string; formula: string; label?: string };

/**
 * Parses text inside Document Notes, Callouts, or Table cells into plain text and
 * clickable Quest Portal-style dice roll buttons.
 * Supports:
 * - Bracketed formulas: `[1d20 + {Força}]` or `[Espada Longa: 1d20 + {Força}]`
 * - Inline dice notation: `1d20 + {Força}`, `2d6 + 3`, `4d6k3`, `1d8+{Vigor}`, `d20+5`
 */
export function tokenizeTextWithInlineDice(input: string): InlineDiceSegment[] {
  if (!input) return [];
  const pattern =
    /\[([^[\]\n]{2,80})\]|(\b\d*d(?:100|10)\s*<=?\s*(?:\{[^}\n]+\}|\d+)(?:\s*[+\-*/]\s*(?:\{[^}\n]+\}|\d+))*|\b\d*d\d+(?:k\d*|kl\d*|d\d*|dh\d*|!p|!!|!|ro?[<>=\d]+|cs[<>=\d]+|cf[<>=\d]+|s[ad]?|[><=]\d+|f[><=]\d+)*(?:\s*[+-]\s*(?:\{[^}\n]+\}|\d+))*)/gi;

  const segments: InlineDiceSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    const matchStart = match.index;
    const raw = match[0];

    if (matchStart > lastIndex) {
      segments.push({ type: 'text', text: input.slice(lastIndex, matchStart) });
    }

    if (match[1] !== undefined) {
      // Bracketed expression: check if it contains a dice roll or attribute reference
      const inner = match[1].trim();
      const colonIdx = inner.indexOf(':');
      const potentialLabel = colonIdx > 0 ? inner.slice(0, colonIdx).trim() : undefined;
      const potentialFormula = colonIdx > 0 ? inner.slice(colonIdx + 1).trim() : inner;

      if (/\b\d*d\d+/i.test(potentialFormula) || /\{[^}]+\}/.test(potentialFormula)) {
        segments.push({
          type: 'roll',
          rawText: raw,
          formula: potentialFormula,
          label: potentialLabel,
        });
      } else {
        segments.push({ type: 'text', text: raw });
      }
    } else if (match[2] !== undefined) {
      const formula = match[2].trim();
      segments.push({
        type: 'roll',
        rawText: raw,
        formula,
      });
    }

    lastIndex = matchStart + raw.length;
  }

  if (lastIndex < input.length) {
    segments.push({ type: 'text', text: input.slice(lastIndex) });
  }

  return segments;
}

