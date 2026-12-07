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

/**
 * Looks up a numeric value from sheet blocks by full name, normalized name,
 * 3-letter abbreviation, or `.max` / `.atual` suffix.
 */
export function lookupSheetValue(
  refKey: string,
  blocks: SheetBlock[]
): { value: number; resolvedName: string } | null {
  const trimmed = refKey.trim();
  if (!trimmed) return null;

  let wantMax = false;
  let baseKey = trimmed;
  if (/\.max$/i.test(baseKey)) {
    wantMax = true;
    baseKey = baseKey.replace(/\.max$/i, '');
  } else if (/\.(atual|cur|current|val)$/i.test(baseKey)) {
    baseKey = baseKey.replace(/\.(atual|cur|current|val)$/i, '');
  }

  const normKey = normalizeSheetKey(baseKey);
  if (!normKey) return null;

  const extractVal = (b: SheetBlock): number => {
    if (b.type === 'bar') {
      return wantMax ? Number(b.max ?? 0) : Number(b.current ?? 0);
    }
    return Number(b.value ?? 0);
  };

  // 1. Exact normalized match
  const exact = blocks.find(
    (b) => (b.type === 'attribute' || b.type === 'bar') && normalizeSheetKey(b.label) === normKey
  );
  if (exact) {
    return { value: extractVal(exact), resolvedName: wantMax ? `${exact.label} Máx` : exact.label };
  }

  // 2. Alias / abbreviation lookup (e.g. "for" -> "Força", "vig" -> "Vigor", "pv" -> "Vida")
  const aliasCandidates = KNOWN_ABBR_ALIASES[normKey] || [];
  if (aliasCandidates.length > 0) {
    const aliasMatch = blocks.find((b) => {
      if (b.type !== 'attribute' && b.type !== 'bar') return false;
      const bn = normalizeSheetKey(b.label);
      return aliasCandidates.some((c) => bn === c || bn.startsWith(c));
    });
    if (aliasMatch) {
      return {
        value: extractVal(aliasMatch),
        resolvedName: wantMax ? `${aliasMatch.label} Máx` : aliasMatch.label,
      };
    }
  }

  // 3. Prefix match (min 3 chars)
  if (normKey.length >= 3) {
    const prefixMatch = blocks.find(
      (b) =>
        (b.type === 'attribute' || b.type === 'bar') &&
        normalizeSheetKey(b.label).startsWith(normKey)
    );
    if (prefixMatch) {
      return {
        value: extractVal(prefixMatch),
        resolvedName: wantMax ? `${prefixMatch.label} Máx` : prefixMatch.label,
      };
    }
  }

  return null;
}

/**
 * Resolves all `{Attr}` and `{Bar.max}` placeholders in a formula string
 * and returns the resolved expression + list of named substitutions.
 */
export function resolveSheetPlaceholders(
  formula: string,
  blocks: SheetBlock[]
): {
  resolved: string;
  substitutions: Array<{ token: string; name: string; value: number }>;
} {
  const substitutions: Array<{ token: string; name: string; value: number }> = [];
  const resolved = formula.replace(/@?\{([^}]+)\}/g, (full, rawKey: string) => {
    const found = lookupSheetValue(rawKey, blocks);
    if (!found) return '0';
    substitutions.push({
      token: full,
      name: found.resolvedName,
      value: found.value,
    });
    return String(found.value);
  });
  return { resolved, substitutions };
}

/**
 * Safe mathematical expression evaluator (no eval / no Function) supporting:
 * numbers, +, -, *, /, %, **, comparisons (> < >= <= = !=), parentheses,
 * floor(), ceil(), round(), max(), min(), abs(), if(cond, a, b),
 * and `{Attribute}` / `@{Attribute}` / `{Bar.max}` references.
 */
export function evaluateDerivedFormula(
  formula: string,
  blocks: SheetBlock[]
): number | null {
  if (!formula || !formula.trim()) return null;
  const { resolved } = resolveSheetPlaceholders(formula, blocks);

  type Token =
    | { type: 'num'; val: number }
    | { type: 'op'; val: '+' | '-' | '*' | '/' | '%' | '**' }
    | { type: 'cmp'; val: '>' | '<' | '>=' | '<=' | '=' | '!=' }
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
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < src.length && /[0-9.]/.test(src[i])) {
        numStr += src[i++];
      }
      const n = Number(numStr);
      if (!Number.isFinite(n)) return null;
      tokens.push({ type: 'num', val: n });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) {
        id += src[i++];
      }
      tokens.push({ type: 'ident', val: id.toLowerCase() });
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === '**') {
      tokens.push({ type: 'op', val: '**' });
      i += 2;
      continue;
    }
    if (two === '>=' || two === '<=' || two === '!=' || two === '==') {
      tokens.push({ type: 'cmp', val: two === '==' ? '=' : (two as '>=' | '<=' | '!=') });
      i += 2;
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

  const parseComparison = (): number => {
    let left = parseExpr();
    while (peek()?.type === 'cmp') {
      const op = (consume() as { type: 'cmp'; val: '>' | '<' | '>=' | '<=' | '=' | '!=' }).val;
      const right = parseExpr();
      if (op === '>') left = left > right ? 1 : 0;
      else if (op === '<') left = left < right ? 1 : 0;
      else if (op === '>=') left = left >= right ? 1 : 0;
      else if (op === '<=') left = left <= right ? 1 : 0;
      else if (op === '=') left = left === right ? 1 : 0;
      else left = left !== right ? 1 : 0;
    }
    return left;
  };

  const parseExpr = (): number => {
    let left = parseTerm();
    while (
      peek()?.type === 'op' &&
      ((peek() as { val: string }).val === '+' || (peek() as { val: string }).val === '-')
    ) {
      const op = (consume() as { type: 'op'; val: '+' | '-' }).val;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (
      peek()?.type === 'op' &&
      ((peek() as { val: string }).val === '*' ||
        (peek() as { val: string }).val === '/' ||
        (peek() as { val: string }).val === '%')
    ) {
      const op = (consume() as { type: 'op'; val: '*' | '/' | '%' }).val;
      const right = parsePower();
      if (op === '/') left = right === 0 ? 0 : left / right;
      else if (op === '%') left = right === 0 ? 0 : left % right;
      else left = left * right;
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    if (peek()?.type === 'op' && (peek() as { val: string }).val === '**') {
      consume();
      return Math.pow(base, parsePower());
    }
    return base;
  };

  const parseUnary = (): number => {
    const t = peek();
    if (t?.type === 'op' && (t.val === '+' || t.val === '-')) {
      consume();
      const val = parseUnary();
      return t.val === '-' ? -val : val;
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    const t = peek();
    if (!t) return NaN;
    if (t.type === 'num') {
      consume();
      return t.val;
    }
    if (t.type === 'lparen') {
      consume();
      const val = parseComparison();
      if (peek()?.type === 'rparen') consume();
      return val;
    }
    if (t.type === 'ident') {
      consume();
      const fn = t.val;
      if (peek()?.type === 'lparen') {
        consume();
        const args: number[] = [];
        if (peek()?.type !== 'rparen') {
          args.push(parseComparison());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseComparison());
          }
        }
        if (peek()?.type === 'rparen') consume();
        if (fn === 'floor') return Math.floor(args[0] ?? 0);
        if (fn === 'ceil') return Math.ceil(args[0] ?? 0);
        if (fn === 'round') return Math.round(args[0] ?? 0);
        if (fn === 'abs') return Math.abs(args[0] ?? 0);
        if (fn === 'max') return args.length ? Math.max(...args) : 0;
        if (fn === 'min') return args.length ? Math.min(...args) : 0;
        if (fn === 'if') return (args[0] ?? 0) !== 0 ? (args[1] ?? 0) : (args[2] ?? 0);
      }
      return NaN;
    }
    return NaN;
  };

  try {
    const result = parseComparison();
    if (!Number.isFinite(result) || pos < tokens.length) return null;
    return Math.round(result);
  } catch {
    return null;
  }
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

  // 1. Live attributes & skills from the current character sheet (highest priority!)
  for (const b of blocks) {
    if (b.type === 'attribute') {
      const val = Number(b.value ?? 0);
      const valStr = val >= 0 ? `+${val}` : String(val);
      const score = matchScore(b.label);
      if (score > 0 || fragment.insideBraces) {
        pushScored(score + 20, {
          id: `attr_${b.id}`,
          insertText: `{${b.label}}`,
          label: b.label,
          detail: b.diceType ? `Atributo (${b.diceType})` : 'Atributo da ficha',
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

  // 3. Derived math helpers (when editing bar maxFormula)
  if (mode === 'derived' && !fragment.insideBraces) {
    const mathHelpers = [
      { insertText: 'floor(', label: 'floor(...)', detail: 'Arredonda para baixo' },
      { insertText: 'ceil(', label: 'ceil(...)', detail: 'Arredonda para cima' },
      { insertText: 'round(', label: 'round(...)', detail: 'Arredonda para o inteiro mais próximo' },
      { insertText: 'max(', label: 'max(a, b)', detail: 'Maior entre dois valores' },
      { insertText: 'min(', label: 'min(a, b)', detail: 'Menor entre dois valores' },
      { insertText: 'abs(', label: 'abs(...)', detail: 'Valor absoluto (sempre positivo)' },
      { insertText: 'if(', label: 'if(cond, sim, não)', detail: 'Escolhe valor conforme condição' },
    ];
    for (const m of mathHelpers) {
      if (!qNorm || m.label.toLowerCase().startsWith(qNorm)) {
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
 * Recalculates any dynamic modifier attributes (`valueFormula`) in cascade and then
 * any resource bars (`maxFormula`) when attributes change.
 */
export function recalculateDerivedBars(blocks: SheetBlock[]): SheetBlock[] {
  let working = blocks;
  let anyChanged = false;

  // Pass 1 & 2: Dynamic Modifiers & Minimalist Variable Boxes (attributes with valueFormula)
  for (let pass = 0; pass < 2; pass++) {
    let passChanged = false;
    working = working.map((b) => {
      if (b.type !== 'attribute' || !b.valueFormula?.trim()) return b;
      const computed = evaluateDerivedFormula(b.valueFormula, working);
      if (computed !== null && Number.isFinite(computed)) {
        const nextText = b.boxMode === 'text' ? String(computed) : b.text;
        if (computed !== b.value || nextText !== b.text) {
          passChanged = true;
          anyChanged = true;
          return {
            ...b,
            value: computed,
            ...(b.boxMode === 'text' ? { text: String(computed) } : {}),
          };
        }
        return b;
      }

      // For text-mode variable boxes whose formula contains string interpolation like "Nível {Nível} ({Classe})"
      if (b.boxMode === 'text' && b.valueFormula.includes('{')) {
        const interpolated = b.valueFormula.replace(/@?\{([^}]+)\}/g, (_full, rawKey: string) => {
          const normK = normalizeSheetKey(rawKey);
          const textMatch = working.find(
            (w) =>
              w.id !== b.id &&
              w.type === 'attribute' &&
              w.boxMode === 'text' &&
              normalizeSheetKey(w.label) === normK
          );
          if (textMatch) return textMatch.text || '';
          const numFound = lookupSheetValue(rawKey, working);
          return numFound ? String(numFound.value) : '0';
        });
        if (interpolated !== b.text) {
          passChanged = true;
          anyChanged = true;
          return {
            ...b,
            text: interpolated,
          };
        }
      }
      return b;
    });
    if (!passChanged) break;
  }

  // Pass 3: Resource Bars with maxFormula
  working = working.map((b) => {
    if (b.type !== 'bar' || !b.maxFormula?.trim()) return b;
    const computed = evaluateDerivedFormula(b.maxFormula, working);
    if (computed === null || computed <= 0) return b;
    const clampedMax = Math.max(1, computed);
    if (clampedMax !== b.max) {
      anyChanged = true;
      const prevMax = b.max ?? clampedMax;
      const prevCur = b.current ?? clampedMax;
      // Preserve current HP/resource ratio or keep full if it was full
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
    /\[([^[\]\n]{2,80})\]|(\b\d*d\d+(?:k\d*|kl\d*|d\d*|dh\d*|!p|!!|!|ro?[<>=\d]+|cs[<>=\d]+|cf[<>=\d]+|s[ad]?|[><=]\d+|f[><=]\d+)*(?:\s*[+-]\s*(?:\{[^}\n]+\}|\d+))*)/gi;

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

