import type { SheetBlock } from '../types/vtt';
import { recalculateDerivedBars } from './sheetIntelligence';

export type DnD5eAbilityId = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export type DnD5eSkillId =
  | 'acrobatics'
  | 'animal_handling'
  | 'arcana'
  | 'athletics'
  | 'deception'
  | 'history'
  | 'insight'
  | 'intimidation'
  | 'investigation'
  | 'medicine'
  | 'nature'
  | 'perception'
  | 'performance'
  | 'persuasion'
  | 'religion'
  | 'sleight_of_hand'
  | 'stealth'
  | 'survival';

export type DnD5eSize = 'Pequeno' | 'Médio' | 'Grande';

export type DnD5eSpellcastingTableId = 'full_caster' | 'half_caster_2024' | 'pact_magic';

export interface DnD5eAbilityMeta {
  id: DnD5eAbilityId;
  namePt: string;
  abbrPt: string;
  sheetLabel: string;
  modLabel: string;
  saveLabel: string;
}

export const DND5E_ABILITIES: DnD5eAbilityMeta[] = [
  { id: 'str', namePt: 'Força', abbrPt: 'FOR', sheetLabel: 'Força', modLabel: 'Mod. Força', saveLabel: 'Salvaguarda Força' },
  { id: 'dex', namePt: 'Destreza', abbrPt: 'DES', sheetLabel: 'Destreza', modLabel: 'Mod. Destreza', saveLabel: 'Salvaguarda Destreza' },
  { id: 'con', namePt: 'Constituição', abbrPt: 'CON', sheetLabel: 'Constituição', modLabel: 'Mod. Constituição', saveLabel: 'Salvaguarda Constituição' },
  { id: 'int', namePt: 'Inteligência', abbrPt: 'INT', sheetLabel: 'Inteligência', modLabel: 'Mod. Inteligência', saveLabel: 'Salvaguarda Inteligência' },
  { id: 'wis', namePt: 'Sabedoria', abbrPt: 'SAB', sheetLabel: 'Sabedoria', modLabel: 'Mod. Sabedoria', saveLabel: 'Salvaguarda Sabedoria' },
  { id: 'cha', namePt: 'Carisma', abbrPt: 'CAR', sheetLabel: 'Carisma', modLabel: 'Mod. Carisma', saveLabel: 'Salvaguarda Carisma' },
];

export const DND5E_ABILITY_BY_ID: Record<DnD5eAbilityId, DnD5eAbilityMeta> = {
  str: DND5E_ABILITIES[0],
  dex: DND5E_ABILITIES[1],
  con: DND5E_ABILITIES[2],
  int: DND5E_ABILITIES[3],
  wis: DND5E_ABILITIES[4],
  cha: DND5E_ABILITIES[5],
};

export interface DnD5eSkillMeta {
  id: DnD5eSkillId;
  namePt: string;
  nameEn: string;
  ability: DnD5eAbilityId;
}

export const DND5E_SKILLS: DnD5eSkillMeta[] = [
  { id: 'acrobatics', namePt: 'Acrobacia', nameEn: 'Acrobatics', ability: 'dex' },
  { id: 'animal_handling', namePt: 'Adestrar Animais', nameEn: 'Animal Handling', ability: 'wis' },
  { id: 'arcana', namePt: 'Arcanismo', nameEn: 'Arcana', ability: 'int' },
  { id: 'athletics', namePt: 'Atletismo', nameEn: 'Athletics', ability: 'str' },
  { id: 'performance', namePt: 'Atuação', nameEn: 'Performance', ability: 'cha' },
  { id: 'deception', namePt: 'Enganação', nameEn: 'Deception', ability: 'cha' },
  { id: 'stealth', namePt: 'Furtividade', nameEn: 'Stealth', ability: 'dex' },
  { id: 'history', namePt: 'História', nameEn: 'History', ability: 'int' },
  { id: 'intimidation', namePt: 'Intimidação', nameEn: 'Intimidation', ability: 'cha' },
  { id: 'insight', namePt: 'Intuição', nameEn: 'Insight', ability: 'wis' },
  { id: 'investigation', namePt: 'Investigação', nameEn: 'Investigation', ability: 'int' },
  { id: 'medicine', namePt: 'Medicina', nameEn: 'Medicine', ability: 'wis' },
  { id: 'nature', namePt: 'Natureza', nameEn: 'Nature', ability: 'int' },
  { id: 'perception', namePt: 'Percepção', nameEn: 'Perception', ability: 'wis' },
  { id: 'persuasion', namePt: 'Persuasão', nameEn: 'Persuasion', ability: 'cha' },
  { id: 'sleight_of_hand', namePt: 'Prestidigitação', nameEn: 'Sleight of Hand', ability: 'dex' },
  { id: 'religion', namePt: 'Religião', nameEn: 'Religion', ability: 'int' },
  { id: 'survival', namePt: 'Sobrevivência', nameEn: 'Survival', ability: 'wis' },
];

export const DND5E_SKILL_BY_ID: Record<DnD5eSkillId, DnD5eSkillMeta> = DND5E_SKILLS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<DnD5eSkillId, DnD5eSkillMeta>
);

export const DND5E_ALIGNMENTS: string[] = [
  'Leal e Bom',
  'Neutro e Bom',
  'Caótico e Bom',
  'Leal e Neutro',
  'Neutro',
  'Caótico e Neutro',
  'Leal e Mau',
  'Neutro e Mau',
  'Caótico e Mau',
];

export const DND5E_ORIGIN_FEATS: string[] = [
  'Alert',
  'Crafter',
  'Healer',
  'Lucky',
  'Magic Initiate (Cleric)',
  'Magic Initiate (Druid)',
  'Magic Initiate (Wizard)',
  'Musician',
  'Savage Attacker',
  'Skilled',
  'Tavern Brawler',
  'Tough',
];

export interface DnD5eArmorTraining {
  light: boolean;
  medium: boolean;
  heavy: boolean;
  shields: boolean;
}

export interface DnD5eSkillChoiceRule {
  count: number;
  options: DnD5eSkillId[] | 'ANY';
  label: string;
}

export interface DnD5eSpeciesRule {
  id: string;
  name: string;
  sizeOptions: DnD5eSize[];
  speed: string;
  hpBonusPerLevel?: number;
  traits: string[];
  skillChoice?: DnD5eSkillChoiceRule;
  originFeatChoiceCount?: number;
  levelFeatures: Record<string, string[]>;
  isHomebrew?: boolean;
  homebrewScope?: 'personal' | 'campaign';
  creatorUid?: string;
  creatorName?: string;
}

export interface DnD5eBackgroundRule {
  id: string;
  name: string;
  abilityOptions: DnD5eAbilityId[];
  skills: DnD5eSkillId[];
  toolProficiency: string;
  originFeat: string;
  hpBonusPerLevel?: number;
  notes?: string;
  isHomebrew?: boolean;
  homebrewScope?: 'personal' | 'campaign';
  creatorUid?: string;
  creatorName?: string;
}

export interface DnD5eSpellcastingRule {
  ability: 'int' | 'wis' | 'cha';
  type: 'full' | 'half' | 'pact';
  slotsTable: DnD5eSpellcastingTableId;
}

export interface DnD5eClassRule {
  id: string;
  name: string;
  hitDie: number;
  hpPerLevelAverage: number;
  primaryAbility: DnD5eAbilityId[];
  savingThrows: DnD5eAbilityId[];
  armorTraining: DnD5eArmorTraining;
  weaponProficiencies: string;
  skillChoices: {
    count: number;
    options: DnD5eSkillId[] | 'ANY';
  };
  spellcasting: DnD5eSpellcastingRule | null;
  subclasses: string[];
  levelProgression: Record<string, string[]>;
  isHomebrew?: boolean;
  homebrewScope?: 'personal' | 'campaign';
  creatorUid?: string;
  creatorName?: string;
}

export type DnD5eHomebrewCategory = 'class' | 'species' | 'background';

export interface DnD5eHomebrewDoc {
  id: string;
  systemId: 'dnd5e_2024';
  category: DnD5eHomebrewCategory;
  name: string;
  scope: 'personal' | 'campaign';
  campaignId?: string;
  gmUid?: string;
  creatorUid: string;
  creatorName: string;
  payloadJson: string;
  updatedAtMs: number;
}

export interface DnD5eBuildState {
  version: 2;
  speciesId: string;
  backgroundId: string;
  classId: string;
  subclass: string;
  size: string;
  alignment: string;
  level: number;
  bgBonusMode: '2_1' | '1_1_1' | 'none';
  bgBonusPrimary?: DnD5eAbilityId;
  bgBonusSecondary?: DnD5eAbilityId;
  appliedBgBonuses: Partial<Record<DnD5eAbilityId, number>>;
  chosenClassSkills: DnD5eSkillId[];
  chosenSpeciesSkills: DnD5eSkillId[];
  chosenSpeciesOriginFeat?: string;
  appliedAutoSaves: DnD5eAbilityId[];
  appliedAutoSkills: DnD5eSkillId[];
}

export const DND5E_SPELL_SLOT_TABLES: {
  full_caster: Record<number, Record<number, number>>;
  half_caster_2024: Record<number, Record<number, number>>;
  pact_magic: Record<number, { slots: number; slotLevel: number }>;
} = {
  full_caster: {
    1: { 1: 2 },
    2: { 1: 3 },
    3: { 1: 4, 2: 2 },
    4: { 1: 4, 2: 3 },
    5: { 1: 4, 2: 3, 3: 2 },
    6: { 1: 4, 2: 3, 3: 3 },
    7: { 1: 4, 2: 3, 3: 3, 4: 1 },
    8: { 1: 4, 2: 3, 3: 3, 4: 2 },
    9: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 1 },
    10: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 },
    11: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1 },
    12: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1 },
    13: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1 },
    14: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1 },
    15: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1 },
    16: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1 },
    17: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1, 9: 1 },
    18: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 1, 7: 1, 8: 1, 9: 1 },
    19: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 1, 8: 1, 9: 1 },
    20: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 2, 8: 1, 9: 1 },
  },
  half_caster_2024: {
    1: { 1: 2 },
    2: { 1: 2 },
    3: { 1: 3 },
    4: { 1: 3 },
    5: { 1: 4, 2: 2 },
    6: { 1: 4, 2: 2 },
    7: { 1: 4, 2: 3 },
    8: { 1: 4, 2: 3 },
    9: { 1: 4, 2: 3, 3: 2 },
    10: { 1: 4, 2: 3, 3: 2 },
    11: { 1: 4, 2: 3, 3: 3 },
    12: { 1: 4, 2: 3, 3: 3 },
    13: { 1: 4, 2: 3, 3: 3, 4: 1 },
    14: { 1: 4, 2: 3, 3: 3, 4: 1 },
    15: { 1: 4, 2: 3, 3: 3, 4: 2 },
    16: { 1: 4, 2: 3, 3: 3, 4: 2 },
    17: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 1 },
    18: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 1 },
    19: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 },
    20: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 },
  },
  pact_magic: {
    1: { slots: 1, slotLevel: 1 },
    2: { slots: 2, slotLevel: 1 },
    3: { slots: 2, slotLevel: 2 },
    4: { slots: 2, slotLevel: 2 },
    5: { slots: 2, slotLevel: 3 },
    6: { slots: 2, slotLevel: 3 },
    7: { slots: 2, slotLevel: 4 },
    8: { slots: 2, slotLevel: 4 },
    9: { slots: 2, slotLevel: 5 },
    10: { slots: 2, slotLevel: 5 },
    11: { slots: 3, slotLevel: 5 },
    12: { slots: 3, slotLevel: 5 },
    13: { slots: 3, slotLevel: 5 },
    14: { slots: 3, slotLevel: 5 },
    15: { slots: 3, slotLevel: 5 },
    16: { slots: 3, slotLevel: 5 },
    17: { slots: 4, slotLevel: 5 },
    18: { slots: 4, slotLevel: 5 },
    19: { slots: 4, slotLevel: 5 },
    20: { slots: 4, slotLevel: 5 },
  },
};

export const OFFICIAL_DND5E_SPECIES: DnD5eSpeciesRule[] = [
  {
    id: 'aasimar',
    name: 'Aasimar',
    sizeOptions: ['Médio', 'Pequeno'],
    speed: '9m (30 ft.)',
    traits: [
      'Celestial Resistance: Resistance to Necrotic and Radiant damage.',
      'Darkvision (60 ft.)',
      'Healing Hands: Magic action to touch a creature and roll d4s equal to PB to restore HP (1/Long Rest).',
      'Light Bearer: You know the Light cantrip (Charisma).',
    ],
    levelFeatures: {
      '3': [
        'Celestial Revelation: Bonus Action to transform for 1 min (Heavenly Wings, Inner Radiance, or Necrotic Shroud; 1/Long Rest).',
      ],
    },
  },
  {
    id: 'dragonborn',
    name: 'Dragonborn (Draconato)',
    sizeOptions: ['Médio'],
    speed: '9m (30 ft.)',
    traits: [
      'Draconic Ancestry: Choose a dragon type for Breath Weapon and Damage Resistance.',
      'Breath Weapon: Replace one attack to exhale destructive energy in a 15-ft. cone or 30-ft. line (PB uses/Long Rest).',
      'Damage Resistance: Resistance to the damage type of your Draconic Ancestry.',
      'Darkvision (60 ft.)',
    ],
    levelFeatures: {
      '5': [
        'Draconic Flight: Bonus Action to sprout spectral wings (Fly Speed = Speed for 10 min, 1/Long Rest).',
      ],
    },
  },
  {
    id: 'dwarf',
    name: 'Dwarf (Anão)',
    sizeOptions: ['Médio'],
    speed: '9m (30 ft.)',
    hpBonusPerLevel: 1,
    traits: [
      'Darkvision (120 ft.)',
      'Dwarven Resilience: Resistance to Poison damage and Advantage on saves to avoid or end the Poisoned condition.',
      'Dwarven Toughness: HP maximum increases by 1 per level.',
      'Stonecunning: Bonus Action to gain Tremorsense (60 ft.) on stone for 10 min (PB uses/Long Rest).',
    ],
    levelFeatures: {},
  },
  {
    id: 'elf',
    name: 'Elf (Elfo)',
    sizeOptions: ['Médio'],
    speed: '9m (30 ft.)',
    skillChoice: {
      count: 1,
      options: ['insight', 'perception', 'survival'],
      label: 'Keen Senses (1 Perícia)',
    },
    traits: [
      'Darkvision (60 ft.)',
      'Elven Lineage: Choose Drow (120 ft. Darkvision + Dancing Lights/Faerie Fire/Darkness), High Elf (Prestidigitation/Detect Magic/Misty Step), or Wood Elf (35 ft. Speed + Druidcraft/Longstrider/Pass without Trace).',
      'Fey Ancestry: Advantage on saves to avoid or end the Charmed condition.',
      'Trance: Magic cannot put you to sleep; Long Rest takes 4 hours of meditation.',
    ],
    levelFeatures: {},
  },
  {
    id: 'gnome',
    name: 'Gnome (Gnomo)',
    sizeOptions: ['Pequeno'],
    speed: '9m (30 ft.)',
    traits: [
      'Darkvision (60 ft.)',
      'Gnomish Cunning: Advantage on Intelligence, Wisdom, and Charisma saving throws.',
      'Gnomish Lineage: Choose Forest Gnome (Minor Illusion + Speak with Animals) or Rock Gnome (Mending, Prestidigitation + clockwork devices).',
    ],
    levelFeatures: {},
  },
  {
    id: 'goliath',
    name: 'Goliath (Golias)',
    sizeOptions: ['Médio'],
    speed: '10,5m (35 ft.)',
    traits: [
      'Giant Ancestry: Choose Cloud, Fire, Frost, Hill, Stone, or Storm giant boon (PB uses/Long Rest).',
      'Powerful Build: Advantage on saves to end Grappled; count as one size larger for carrying capacity.',
    ],
    levelFeatures: {
      '5': [
        'Large Form: Bonus Action to become Large for 10 min (Adv on STR checks, +10 ft. Speed; 1/Long Rest).',
      ],
    },
  },
  {
    id: 'halfling',
    name: 'Halfling (Pequenino)',
    sizeOptions: ['Pequeno'],
    speed: '9m (30 ft.)',
    traits: [
      'Brave: Advantage on saves to avoid or end the Frightened condition.',
      'Halfling Nimbleness: Move through the space of any creature one size larger than you.',
      'Luck: Reroll a natural 1 on a D20 Test (must use new roll).',
      'Naturally Stealthy: Can take the Hide action even when obscured only by a creature at least one size larger.',
    ],
    levelFeatures: {},
  },
  {
    id: 'human',
    name: 'Human (Humano)',
    sizeOptions: ['Médio', 'Pequeno'],
    speed: '9m (30 ft.)',
    skillChoice: {
      count: 1,
      options: 'ANY',
      label: 'Skillful (1 Perícia à escolha)',
    },
    originFeatChoiceCount: 1,
    traits: [
      'Resourceful: Gain Heroic Inspiration whenever you finish a Long Rest.',
      'Skillful: Proficiency in 1 skill of your choice.',
      'Versatile: Gain 1 Origin Feat of your choice.',
    ],
    levelFeatures: {},
  },
  {
    id: 'orc',
    name: 'Orc',
    sizeOptions: ['Médio'],
    speed: '9m (30 ft.)',
    traits: [
      'Adrenaline Rush: Bonus Action Dash + gain Temp HP equal to PB (PB uses/Short or Long Rest).',
      'Darkvision (120 ft.)',
      'Powerful Build: Count as one size larger for carrying capacity.',
      'Relentless Endurance: Drop to 1 HP instead of 0 HP (1/Long Rest).',
    ],
    levelFeatures: {},
  },
  {
    id: 'tiefling',
    name: 'Tiefling (Tiferino)',
    sizeOptions: ['Médio', 'Pequeno'],
    speed: '9m (30 ft.)',
    traits: [
      'Darkvision (60 ft.)',
      'Fiendish Legacy: Choose Abyssal (Poison res + Poison Spray/Ray of Sickness/Hold Person), Chthonic (Necrotic res + Chill Touch/False Life/Ray of Enfeeblement), or Infernal (Fire res + Fire Bolt/Hellish Rebuke/Darkness).',
      'Otherworldly Presence: You know the Thaumaturgy cantrip.',
    ],
    levelFeatures: {},
  },
];

export const OFFICIAL_DND5E_BACKGROUNDS: DnD5eBackgroundRule[] = [
  {
    id: 'acolyte',
    name: 'Acolyte (Acólito)',
    abilityOptions: ['int', 'wis', 'cha'],
    skills: ['insight', 'religion'],
    toolProficiency: "Calligrapher's Supplies",
    originFeat: 'Magic Initiate (Cleric)',
  },
  {
    id: 'artisan',
    name: 'Artisan (Artesão)',
    abilityOptions: ['str', 'dex', 'int'],
    skills: ['investigation', 'persuasion'],
    toolProficiency: "Artisan's Tools (1 of choice)",
    originFeat: 'Crafter',
  },
  {
    id: 'charlatan',
    name: 'Charlatan (Charlatão)',
    abilityOptions: ['dex', 'con', 'cha'],
    skills: ['deception', 'sleight_of_hand'],
    toolProficiency: 'Forgery Kit',
    originFeat: 'Skilled',
  },
  {
    id: 'criminal',
    name: 'Criminal (Criminoso)',
    abilityOptions: ['dex', 'con', 'int'],
    skills: ['sleight_of_hand', 'stealth'],
    toolProficiency: "Thieves' Tools",
    originFeat: 'Alert',
  },
  {
    id: 'entertainer',
    name: 'Entertainer (Artista)',
    abilityOptions: ['str', 'dex', 'cha'],
    skills: ['acrobatics', 'performance'],
    toolProficiency: 'Musical Instrument (1 of choice)',
    originFeat: 'Musician',
  },
  {
    id: 'farmer',
    name: 'Farmer (Fazendeiro)',
    abilityOptions: ['str', 'con', 'wis'],
    skills: ['animal_handling', 'nature'],
    toolProficiency: "Carpenter's Tools",
    originFeat: 'Tough',
    hpBonusPerLevel: 2,
  },
  {
    id: 'guard',
    name: 'Guard (Guarda)',
    abilityOptions: ['str', 'int', 'wis'],
    skills: ['athletics', 'perception'],
    toolProficiency: 'Gaming Set (1 of choice)',
    originFeat: 'Alert',
  },
  {
    id: 'guide',
    name: 'Guide (Guia)',
    abilityOptions: ['dex', 'con', 'wis'],
    skills: ['stealth', 'survival'],
    toolProficiency: "Cartographer's Tools",
    originFeat: 'Magic Initiate (Druid)',
  },
  {
    id: 'hermit',
    name: 'Hermit (Eremita)',
    abilityOptions: ['con', 'wis', 'cha'],
    skills: ['medicine', 'religion'],
    toolProficiency: 'Herbalism Kit',
    originFeat: 'Healer',
  },
  {
    id: 'merchant',
    name: 'Merchant (Mercador)',
    abilityOptions: ['con', 'int', 'cha'],
    skills: ['animal_handling', 'persuasion'],
    toolProficiency: "Navigator's Tools",
    originFeat: 'Lucky',
  },
  {
    id: 'noble',
    name: 'Noble (Nobre)',
    abilityOptions: ['str', 'int', 'cha'],
    skills: ['history', 'persuasion'],
    toolProficiency: 'Gaming Set (1 of choice)',
    originFeat: 'Skilled',
  },
  {
    id: 'sage',
    name: 'Sage (Sábio)',
    abilityOptions: ['con', 'int', 'wis'],
    skills: ['arcana', 'history'],
    toolProficiency: "Calligrapher's Supplies",
    originFeat: 'Magic Initiate (Wizard)',
  },
  {
    id: 'sailor',
    name: 'Sailor (Marinheiro)',
    abilityOptions: ['str', 'dex', 'wis'],
    skills: ['acrobatics', 'perception'],
    toolProficiency: "Navigator's Tools",
    originFeat: 'Tavern Brawler',
  },
  {
    id: 'scribe',
    name: 'Scribe (Escriba)',
    abilityOptions: ['dex', 'int', 'wis'],
    skills: ['investigation', 'perception'],
    toolProficiency: "Calligrapher's Supplies",
    originFeat: 'Skilled',
  },
  {
    id: 'soldier',
    name: 'Soldier (Soldado)',
    abilityOptions: ['str', 'dex', 'con'],
    skills: ['athletics', 'intimidation'],
    toolProficiency: 'Gaming Set (1 of choice)',
    originFeat: 'Savage Attacker',
  },
  {
    id: 'wayfarer',
    name: 'Wayfarer (Andarilho)',
    abilityOptions: ['dex', 'wis', 'cha'],
    skills: ['insight', 'stealth'],
    toolProficiency: "Thieves' Tools",
    originFeat: 'Lucky',
  },
];

export const OFFICIAL_DND5E_CLASSES: DnD5eClassRule[] = [
  {
    id: 'barbarian',
    name: 'Barbarian (Bárbaro)',
    hitDie: 12,
    hpPerLevelAverage: 7,
    primaryAbility: ['str'],
    savingThrows: ['str', 'con'],
    armorTraining: { light: true, medium: true, heavy: false, shields: true },
    weaponProficiencies: 'Simple weapons, Martial weapons',
    skillChoices: {
      count: 2,
      options: ['animal_handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'],
    },
    spellcasting: null,
    subclasses: [
      'Path of the Berserker',
      'Path of the Wild Heart',
      'Path of the World Tree',
      'Path of the Zealot',
    ],
    levelProgression: {
      '1': ['Rage (2/LR, +2 dmg)', 'Unarmored Defense (10 + DEX + CON)', 'Weapon Mastery (2)'],
      '2': ['Danger Sense', 'Reckless Attack'],
      '3': ['Barbarian Subclass', 'Primal Knowledge', 'Rage (3/LR)'],
      '4': ['Ability Score Improvement', 'Weapon Mastery (3)'],
      '5': ['Extra Attack', 'Fast Movement (+10 ft.)'],
      '6': ['Subclass Feature', 'Rage (4/LR)'],
      '7': ['Feral Instinct', 'Instinctive Pounce'],
      '8': ['Ability Score Improvement'],
      '9': ['Brutal Strike', 'Rage (+3 dmg)'],
      '10': ['Subclass Feature', 'Weapon Mastery (4)'],
      '11': ['Relentless Rage'],
      '12': ['Ability Score Improvement', 'Rage (5/LR)'],
      '13': ['Improved Brutal Strike'],
      '14': ['Subclass Feature'],
      '15': ['Persistent Rage'],
      '16': ['Ability Score Improvement', 'Rage (+4 dmg)'],
      '17': ['Improved Brutal Strike', 'Rage (6/LR)'],
      '18': ['Indomitable Might'],
      '19': ['Epic Boon'],
      '20': ['Primal Champion (+4 STR, +4 CON, max 25)'],
    },
  },
  {
    id: 'bard',
    name: 'Bard (Bardo)',
    hitDie: 8,
    hpPerLevelAverage: 5,
    primaryAbility: ['cha'],
    savingThrows: ['dex', 'cha'],
    armorTraining: { light: true, medium: false, heavy: false, shields: false },
    weaponProficiencies: 'Simple weapons',
    skillChoices: { count: 3, options: 'ANY' },
    spellcasting: { ability: 'cha', type: 'full', slotsTable: 'full_caster' },
    subclasses: ['College of Dance', 'College of Glamour', 'College of Lore', 'College of Valor'],
    levelProgression: {
      '1': ['Bardic Inspiration (d6)', 'Spellcasting'],
      '2': ['Expertise (2 skills)', 'Jack of All Trades'],
      '3': ['Bard Subclass'],
      '4': ['Ability Score Improvement'],
      '5': ['Font of Inspiration', 'Bardic Inspiration (d8)'],
      '6': ['Subclass Feature'],
      '7': ['Countercharm'],
      '8': ['Ability Score Improvement'],
      '9': ['Expertise (2 more skills)'],
      '10': ['Magical Secrets', 'Bardic Inspiration (d10)'],
      '11': ['6th-Level Spell Slot'],
      '12': ['Ability Score Improvement'],
      '13': ['7th-Level Spell Slot'],
      '14': ['Subclass Feature'],
      '15': ['Bardic Inspiration (d12)'],
      '16': ['Ability Score Improvement'],
      '17': ['9th-Level Spell Slot'],
      '18': ['Superior Inspiration'],
      '19': ['Epic Boon'],
      '20': ['Words of Creation (Power Word Heal & Power Word Kill)'],
    },
  },
  {
    id: 'cleric',
    name: 'Cleric (Clérigo)',
    hitDie: 8,
    hpPerLevelAverage: 5,
    primaryAbility: ['wis'],
    savingThrows: ['wis', 'cha'],
    armorTraining: { light: true, medium: true, heavy: false, shields: true },
    weaponProficiencies: 'Simple weapons',
    skillChoices: {
      count: 2,
      options: ['history', 'insight', 'medicine', 'persuasion', 'religion'],
    },
    spellcasting: { ability: 'wis', type: 'full', slotsTable: 'full_caster' },
    subclasses: ['Life Domain', 'Light Domain', 'Trickery Domain', 'War Domain'],
    levelProgression: {
      '1': ['Spellcasting', 'Divine Order (Protector or Thaumaturge)'],
      '2': ['Channel Divinity (2/Rest)', 'Turn Undead', 'Divine Spark'],
      '3': ['Cleric Subclass'],
      '4': ['Ability Score Improvement'],
      '5': ['Sear Undead'],
      '6': ['Subclass Feature', 'Channel Divinity (3/Rest)'],
      '7': ['Blessed Strikes (Divine Strike or Potent Spellcasting)'],
      '8': ['Ability Score Improvement'],
      '9': ['5th-Level Spell Slot'],
      '10': ['Divine Intervention'],
      '11': ['6th-Level Spell Slot'],
      '12': ['Ability Score Improvement'],
      '13': ['7th-Level Spell Slot'],
      '14': ['Improved Blessed Strikes'],
      '15': ['8th-Level Spell Slot'],
      '16': ['Ability Score Improvement'],
      '17': ['Subclass Feature', '9th-Level Spell Slot'],
      '18': ['Channel Divinity (4/Rest)'],
      '19': ['Epic Boon'],
      '20': ['Greater Divine Intervention'],
    },
  },
  {
    id: 'druid',
    name: 'Druid (Druida)',
    hitDie: 8,
    hpPerLevelAverage: 5,
    primaryAbility: ['wis'],
    savingThrows: ['int', 'wis'],
    armorTraining: { light: true, medium: false, heavy: false, shields: true },
    weaponProficiencies: 'Simple weapons',
    skillChoices: {
      count: 2,
      options: ['arcana', 'animal_handling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'],
    },
    spellcasting: { ability: 'wis', type: 'full', slotsTable: 'full_caster' },
    subclasses: ['Circle of the Land', 'Circle of the Moon', 'Circle of the Sea', 'Circle of the Stars'],
    levelProgression: {
      '1': ['Spellcasting', 'Druidic', 'Primal Order (Magician or Warden)'],
      '2': ['Wild Shape (2/Rest)', 'Wild Companion'],
      '3': ['Druid Subclass'],
      '4': ['Ability Score Improvement', 'Wild Shape Improvement (CR 1/2)'],
      '5': ['Wild Resurgence'],
      '6': ['Subclass Feature', 'Wild Shape (3/Rest)'],
      '7': ['Elemental Fury (Potent Spellcasting or Primal Strike)'],
      '8': ['Ability Score Improvement', 'Wild Shape Improvement (CR 1, Fly Speed)'],
      '9': ['5th-Level Spell Slot'],
      '10': ['Subclass Feature'],
      '11': ['6th-Level Spell Slot'],
      '12': ['Ability Score Improvement'],
      '13': ['7th-Level Spell Slot'],
      '14': ['Subclass Feature'],
      '15': ['Improved Elemental Fury'],
      '16': ['Ability Score Improvement'],
      '17': ['Wild Shape (4/Rest)', '9th-Level Spell Slot'],
      '18': ['Beast Spells'],
      '19': ['Epic Boon'],
      '20': ['Archdruid (Evergreen Wild Shape & Nature Magician)'],
    },
  },
  {
    id: 'fighter',
    name: 'Fighter (Guerreiro)',
    hitDie: 10,
    hpPerLevelAverage: 6,
    primaryAbility: ['str', 'dex'],
    savingThrows: ['str', 'con'],
    armorTraining: { light: true, medium: true, heavy: true, shields: true },
    weaponProficiencies: 'Simple weapons, Martial weapons',
    skillChoices: {
      count: 2,
      options: ['acrobatics', 'animal_handling', 'athletics', 'history', 'insight', 'intimidation', 'perception', 'persuasion', 'survival'],
    },
    spellcasting: null,
    subclasses: ['Battle Master', 'Champion', 'Eldritch Knight', 'Psi Warrior'],
    levelProgression: {
      '1': ['Fighting Style', 'Second Wind (2/Rest)', 'Weapon Mastery (3)'],
      '2': ['Action Surge (1/Rest)', 'Tactical Mind'],
      '3': ['Fighter Subclass'],
      '4': ['Ability Score Improvement', 'Second Wind (3/Rest)', 'Weapon Mastery (4)'],
      '5': ['Extra Attack (2 attacks)', 'Tactical Shift'],
      '6': ['Ability Score Improvement'],
      '7': ['Subclass Feature'],
      '8': ['Ability Score Improvement'],
      '9': ['Indomitable (1/LR)', 'Tactical Master'],
      '10': ['Subclass Feature', 'Second Wind (4/Rest)', 'Weapon Mastery (5)'],
      '11': ['Two Extra Attacks (3 attacks)'],
      '12': ['Ability Score Improvement'],
      '13': ['Indomitable (2/LR)', 'Studied Attacks'],
      '14': ['Ability Score Improvement'],
      '15': ['Subclass Feature'],
      '16': ['Ability Score Improvement', 'Weapon Mastery (6)'],
      '17': ['Action Surge (2/Rest)', 'Indomitable (3/LR)'],
      '18': ['Subclass Feature'],
      '19': ['Epic Boon'],
      '20': ['Three Extra Attacks (4 attacks)'],
    },
  },
  {
    id: 'monk',
    name: 'Monk (Monge)',
    hitDie: 8,
    hpPerLevelAverage: 5,
    primaryAbility: ['dex', 'wis'],
    savingThrows: ['str', 'dex'],
    armorTraining: { light: false, medium: false, heavy: false, shields: false },
    weaponProficiencies: 'Simple weapons, Martial weapons with Light property',
    skillChoices: {
      count: 2,
      options: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'],
    },
    spellcasting: null,
    subclasses: [
      'Warrior of Mercy',
      'Warrior of Shadow',
      'Warrior of the Elements',
      'Warrior of the Open Hand',
    ],
    levelProgression: {
      '1': ['Martial Arts (1d6)', 'Unarmored Defense (10 + DEX + WIS)'],
      '2': ["Monk's Focus (2 FP)", 'Unarmored Movement (+10 ft.)', 'Uncanny Metabolism'],
      '3': ['Deflect Attacks', 'Monk Subclass'],
      '4': ['Ability Score Improvement', 'Slow Fall'],
      '5': ['Extra Attack', 'Stunning Strike', 'Martial Arts (1d8)'],
      '6': ['Empowered Strikes', 'Subclass Feature', 'Unarmored Movement (+15 ft.)'],
      '7': ['Evasion'],
      '8': ['Ability Score Improvement'],
      '9': ['Acrobatic Movement'],
      '10': ['Heightened Focus', 'Self-Restoration', 'Unarmored Movement (+20 ft.)'],
      '11': ['Subclass Feature', 'Martial Arts (1d10)'],
      '12': ['Ability Score Improvement'],
      '13': ['Deflect Energy'],
      '14': ['Disciplined Survivor (Proficiency in all saves)', 'Unarmored Movement (+25 ft.)'],
      '15': ['Perfect Focus'],
      '16': ['Ability Score Improvement'],
      '17': ['Subclass Feature', 'Martial Arts (1d12)'],
      '18': ['Superior Defense', 'Unarmored Movement (+30 ft.)'],
      '19': ['Epic Boon'],
      '20': ['Body and Mind (+4 DEX, +4 WIS, max 25)'],
    },
  },
  {
    id: 'paladin',
    name: 'Paladin (Paladino)',
    hitDie: 10,
    hpPerLevelAverage: 6,
    primaryAbility: ['str', 'cha'],
    savingThrows: ['wis', 'cha'],
    armorTraining: { light: true, medium: true, heavy: true, shields: true },
    weaponProficiencies: 'Simple weapons, Martial weapons',
    skillChoices: {
      count: 2,
      options: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'],
    },
    spellcasting: { ability: 'cha', type: 'half', slotsTable: 'half_caster_2024' },
    subclasses: ['Oath of Devotion', 'Oath of Glory', 'Oath of the Ancients', 'Oath of Vengeance'],
    levelProgression: {
      '1': ['Lay on Hands (5 x Level HP)', 'Spellcasting', 'Weapon Mastery (2)'],
      '2': ['Fighting Style', "Paladin's Smite (Divine Smite prepared)"],
      '3': ['Channel Divinity (2/Rest)', 'Paladin Subclass'],
      '4': ['Ability Score Improvement'],
      '5': ['Extra Attack', 'Faithful Steed (Find Steed prepared)'],
      '6': ['Aura of Protection (+CHA mod to saves, 10 ft.)'],
      '7': ['Subclass Feature'],
      '8': ['Ability Score Improvement'],
      '9': ['Abjure Foes'],
      '10': ['Aura of Courage'],
      '11': ['Radiant Strikes (+1d8 Radiant on melee hits)', 'Channel Divinity (3/Rest)'],
      '12': ['Ability Score Improvement'],
      '13': ['4th-Level Spell Slot'],
      '14': ['Restoring Touch'],
      '15': ['Subclass Feature'],
      '16': ['Ability Score Improvement'],
      '17': ['5th-Level Spell Slot'],
      '18': ['Aura Expansion (30 ft.)'],
      '19': ['Epic Boon'],
      '20': ['Subclass Feature (Capstone)'],
    },
  },
  {
    id: 'ranger',
    name: 'Ranger (Patrulheiro)',
    hitDie: 10,
    hpPerLevelAverage: 6,
    primaryAbility: ['dex', 'wis'],
    savingThrows: ['str', 'dex'],
    armorTraining: { light: true, medium: true, heavy: false, shields: true },
    weaponProficiencies: 'Simple weapons, Martial weapons',
    skillChoices: {
      count: 3,
      options: ['animal_handling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'],
    },
    spellcasting: { ability: 'wis', type: 'half', slotsTable: 'half_caster_2024' },
    subclasses: ['Beast Master', 'Fey Wanderer', 'Gloom Stalker', 'Hunter'],
    levelProgression: {
      '1': ['Spellcasting', "Favored Enemy (Hunter's Mark free casts)", 'Weapon Mastery (2)'],
      '2': ['Deft Explorer (1 Expertise + 2 Languages)', 'Fighting Style'],
      '3': ['Ranger Subclass'],
      '4': ['Ability Score Improvement'],
      '5': ['Extra Attack'],
      '6': ['Roving (+10 ft. Speed, Climb & Swim Speed)'],
      '7': ['Subclass Feature'],
      '8': ['Ability Score Improvement'],
      '9': ['Expertise (2 more skills)'],
      '10': ['Tireless'],
      '11': ['Subclass Feature'],
      '12': ['Ability Score Improvement'],
      '13': ["Relentless Hunter (Concentration on Hunter's Mark cannot be broken by damage)"],
      '14': ["Nature's Veil"],
      '15': ['Subclass Feature'],
      '16': ['Ability Score Improvement'],
      '17': ["Precise Hunter (Adv on attacks vs Hunter's Mark target)"],
      '18': ['Feral Senses (Blindsight 30 ft.)'],
      '19': ['Epic Boon'],
      '20': ["Foe Slayer (Hunter's Mark damage die becomes d10)"],
    },
  },
  {
    id: 'rogue',
    name: 'Rogue (Ladino)',
    hitDie: 8,
    hpPerLevelAverage: 5,
    primaryAbility: ['dex'],
    savingThrows: ['dex', 'int'],
    armorTraining: { light: true, medium: false, heavy: false, shields: false },
    weaponProficiencies: 'Simple weapons, Martial weapons with Finesse or Light property',
    skillChoices: {
      count: 4,
      options: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'persuasion', 'sleight_of_hand', 'stealth'],
    },
    spellcasting: null,
    subclasses: ['Arcane Trickster', 'Assassin', 'Soulknife', 'Thief'],
    levelProgression: {
      '1': ['Expertise (2 skills)', 'Sneak Attack (1d6)', "Thieves' Cant", 'Weapon Mastery (2)'],
      '2': ['Cunning Action'],
      '3': ['Rogue Subclass', 'Steady Aim', 'Sneak Attack (2d6)'],
      '4': ['Ability Score Improvement'],
      '5': ['Cunning Strike', 'Uncanny Dodge', 'Sneak Attack (3d6)'],
      '6': ['Expertise (2 more skills)'],
      '7': ['Evasion', 'Reliable Talent', 'Sneak Attack (4d6)'],
      '8': ['Ability Score Improvement'],
      '9': ['Subclass Feature', 'Sneak Attack (5d6)'],
      '10': ['Ability Score Improvement'],
      '11': ['Improved Cunning Strike', 'Sneak Attack (6d6)'],
      '12': ['Ability Score Improvement'],
      '13': ['Subclass Feature', 'Sneak Attack (7d6)'],
      '14': ['Devious Strikes'],
      '15': ['Slippery Mind (WIS & CHA save prof)', 'Sneak Attack (8d6)'],
      '16': ['Ability Score Improvement'],
      '17': ['Subclass Feature', 'Sneak Attack (9d6)'],
      '18': ['Elusive'],
      '19': ['Epic Boon', 'Sneak Attack (10d6)'],
      '20': ['Stroke of Luck'],
    },
  },
  {
    id: 'sorcerer',
    name: 'Sorcerer (Feiticeiro)',
    hitDie: 6,
    hpPerLevelAverage: 4,
    primaryAbility: ['cha'],
    savingThrows: ['con', 'cha'],
    armorTraining: { light: false, medium: false, heavy: false, shields: false },
    weaponProficiencies: 'Simple weapons',
    skillChoices: {
      count: 2,
      options: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'],
    },
    spellcasting: { ability: 'cha', type: 'full', slotsTable: 'full_caster' },
    subclasses: ['Aberrant Sorcery', 'Clockwork Sorcery', 'Draconic Sorcery', 'Wild Magic Sorcery'],
    levelProgression: {
      '1': ['Spellcasting', 'Innate Sorcery (2/LR: +1 Spell DC, Adv on Sorcerer spell attacks)'],
      '2': ['Font of Magic (Sorcery Points = Level)', 'Metamagic (2 options)'],
      '3': ['Sorcerer Subclass'],
      '4': ['Ability Score Improvement'],
      '5': ['Sorcerous Restoration'],
      '6': ['Subclass Feature'],
      '7': ['Sorcery Incarnate'],
      '8': ['Ability Score Improvement'],
      '9': ['5th-Level Spell Slot'],
      '10': ['Metamagic (2 more options)'],
      '11': ['6th-Level Spell Slot'],
      '12': ['Ability Score Improvement'],
      '13': ['7th-Level Spell Slot'],
      '14': ['Subclass Feature'],
      '15': ['8th-Level Spell Slot'],
      '16': ['Ability Score Improvement'],
      '17': ['Metamagic (2 more options)', '9th-Level Spell Slot'],
      '18': ['Subclass Feature'],
      '19': ['Epic Boon'],
      '20': ['Arcane Apotheosis (1 free Metamagic per turn during Innate Sorcery)'],
    },
  },
  {
    id: 'warlock',
    name: 'Warlock (Bruxo)',
    hitDie: 8,
    hpPerLevelAverage: 5,
    primaryAbility: ['cha'],
    savingThrows: ['wis', 'cha'],
    armorTraining: { light: true, medium: false, heavy: false, shields: false },
    weaponProficiencies: 'Simple weapons',
    skillChoices: {
      count: 2,
      options: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'],
    },
    spellcasting: { ability: 'cha', type: 'pact', slotsTable: 'pact_magic' },
    subclasses: ['Archfey Patron', 'Celestial Patron', 'Fiend Patron', 'Great Old One Patron'],
    levelProgression: {
      '1': ['Eldritch Invocations (1)', 'Pact Magic'],
      '2': ['Magical Cunning', 'Eldritch Invocations (3)'],
      '3': ['Warlock Subclass'],
      '4': ['Ability Score Improvement'],
      '5': ['Eldritch Invocations (5)'],
      '6': ['Subclass Feature'],
      '7': ['Eldritch Invocations (6)'],
      '8': ['Ability Score Improvement'],
      '9': ['Contact Patron', 'Eldritch Invocations (7)'],
      '10': ['Subclass Feature'],
      '11': ['Mystic Arcanum (6th-level spell)'],
      '12': ['Ability Score Improvement', 'Eldritch Invocations (8)'],
      '13': ['Mystic Arcanum (7th-level spell)'],
      '14': ['Subclass Feature'],
      '15': ['Mystic Arcanum (8th-level spell)', 'Eldritch Invocations (9)'],
      '16': ['Ability Score Improvement'],
      '17': ['Mystic Arcanum (9th-level spell)'],
      '18': ['Eldritch Invocations (10)'],
      '19': ['Epic Boon'],
      '20': ['Eldritch Master (Magical Cunning restores all Pact Magic slots)'],
    },
  },
  {
    id: 'wizard',
    name: 'Wizard (Mago)',
    hitDie: 6,
    hpPerLevelAverage: 4,
    primaryAbility: ['int'],
    savingThrows: ['int', 'wis'],
    armorTraining: { light: false, medium: false, heavy: false, shields: false },
    weaponProficiencies: 'Simple weapons',
    skillChoices: {
      count: 2,
      options: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion'],
    },
    spellcasting: { ability: 'int', type: 'full', slotsTable: 'full_caster' },
    subclasses: ['Abjurer', 'Diviner', 'Evoker', 'Illusionist'],
    levelProgression: {
      '1': ['Spellcasting', 'Ritual Adept', 'Arcane Recovery'],
      '2': ['Scholar (Expertise in 1 Knowledge skill)'],
      '3': ['Wizard Subclass'],
      '4': ['Ability Score Improvement'],
      '5': ['Memorize Spell'],
      '6': ['Subclass Feature'],
      '7': ['4th-Level Spell Slot'],
      '8': ['Ability Score Improvement'],
      '9': ['5th-Level Spell Slot'],
      '10': ['Subclass Feature'],
      '11': ['6th-Level Spell Slot'],
      '12': ['Ability Score Improvement'],
      '13': ['7th-Level Spell Slot'],
      '14': ['Subclass Feature'],
      '15': ['8th-Level Spell Slot'],
      '16': ['Ability Score Improvement'],
      '17': ['9th-Level Spell Slot'],
      '18': ['Spell Mastery'],
      '19': ['Epic Boon'],
      '20': ['Signature Spells'],
    },
  },
];

// ============================================================================
// Local Storage Homebrew Cache (works in Lobby + offline + instant fallback)
// ============================================================================
const HOMEBREW_LOCAL_KEY_PREFIX = 'folio_vtt_dnd5e_homebrew_v1';

function getLocalHomebrewKey(uid?: string): string {
  return uid ? `${HOMEBREW_LOCAL_KEY_PREFIX}_${uid}` : HOMEBREW_LOCAL_KEY_PREFIX;
}

export function loadLocalDnD5eHomebrews(uid?: string): DnD5eHomebrewDoc[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getLocalHomebrewKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is DnD5eHomebrewDoc =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        (item.category === 'class' || item.category === 'species' || item.category === 'background') &&
        typeof item.payloadJson === 'string'
    );
  } catch {
    return [];
  }
}

export function saveLocalDnD5eHomebrew(doc: DnD5eHomebrewDoc, uid?: string): DnD5eHomebrewDoc[] {
  const existing = loadLocalDnD5eHomebrews(uid);
  const idx = existing.findIndex((item) => item.id === doc.id);
  const next = idx >= 0 ? existing.map((item, i) => (i === idx ? doc : item)) : [doc, ...existing];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getLocalHomebrewKey(uid), JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function deleteLocalDnD5eHomebrew(ruleId: string, uid?: string): DnD5eHomebrewDoc[] {
  const next = loadLocalDnD5eHomebrews(uid).filter((item) => item.id !== ruleId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getLocalHomebrewKey(uid), JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export interface MergedDnD5eRuleset {
  species: DnD5eSpeciesRule[];
  backgrounds: DnD5eBackgroundRule[];
  classes: DnD5eClassRule[];
}

export function mergeDnD5eRulesets(homebrewDocs: DnD5eHomebrewDoc[]): MergedDnD5eRuleset {
  const seenIds = new Set<string>();
  const hbSpecies: DnD5eSpeciesRule[] = [];
  const hbBackgrounds: DnD5eBackgroundRule[] = [];
  const hbClasses: DnD5eClassRule[] = [];

  for (const doc of homebrewDocs) {
    if (!doc || !doc.id || seenIds.has(doc.id)) continue;
    seenIds.add(doc.id);
    try {
      const parsed = JSON.parse(doc.payloadJson);
      if (!parsed || typeof parsed !== 'object') continue;
      if (doc.category === 'species') {
        hbSpecies.push({
          ...parsed,
          id: doc.id,
          name: doc.name,
          isHomebrew: true,
          homebrewScope: doc.scope,
          creatorUid: doc.creatorUid,
          creatorName: doc.creatorName,
        } as DnD5eSpeciesRule);
      } else if (doc.category === 'background') {
        hbBackgrounds.push({
          ...parsed,
          id: doc.id,
          name: doc.name,
          isHomebrew: true,
          homebrewScope: doc.scope,
          creatorUid: doc.creatorUid,
          creatorName: doc.creatorName,
        } as DnD5eBackgroundRule);
      } else if (doc.category === 'class') {
        hbClasses.push({
          ...parsed,
          id: doc.id,
          name: doc.name,
          isHomebrew: true,
          homebrewScope: doc.scope,
          creatorUid: doc.creatorUid,
          creatorName: doc.creatorName,
        } as DnD5eClassRule);
      }
    } catch {
      // Skip malformed homebrew JSON safely
    }
  }

  return {
    species: [...OFFICIAL_DND5E_SPECIES, ...hbSpecies],
    backgrounds: [...OFFICIAL_DND5E_BACKGROUNDS, ...hbBackgrounds],
    classes: [...OFFICIAL_DND5E_CLASSES, ...hbClasses],
  };
}

// ============================================================================
// Build State Extraction & Sheet Automation Engine
// ============================================================================
function normalizeKey(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function findBlockByLabel(blocks: SheetBlock[], label: string): SheetBlock | undefined {
  const target = normalizeKey(label);
  return blocks.find((b) => normalizeKey(b.label) === target);
}

export function getSpellSlotsForLevel(
  spellcasting: DnD5eSpellcastingRule | null,
  level: number
): Record<number, number> {
  const clamped = Math.max(1, Math.min(20, Math.floor(level || 1)));
  const out: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  if (!spellcasting) return out;
  if (spellcasting.slotsTable === 'pact_magic') {
    const entry = DND5E_SPELL_SLOT_TABLES.pact_magic[clamped];
    if (entry && entry.slotLevel >= 1 && entry.slotLevel <= 9) {
      out[entry.slotLevel] = entry.slots;
    }
    return out;
  }
  const table =
    spellcasting.slotsTable === 'half_caster_2024'
      ? DND5E_SPELL_SLOT_TABLES.half_caster_2024
      : DND5E_SPELL_SLOT_TABLES.full_caster;
  const row = table[clamped] || {};
  for (let circle = 1; circle <= 9; circle++) {
    out[circle] = row[circle] || 0;
  }
  return out;
}

export function readDnD5eBuildStateFromBlocks(
  blocks: SheetBlock[],
  ruleset?: MergedDnD5eRuleset
): DnD5eBuildState {
  const clsBlock = findBlockByLabel(blocks, 'Classe');
  const lvlBlock = findBlockByLabel(blocks, 'Nível');
  const currentLevel = Math.max(1, Math.min(20, Number(lvlBlock?.value ?? 1) || 1));

  if (clsBlock?.dndBuildJson) {
    try {
      const parsed = JSON.parse(clsBlock.dndBuildJson) as Partial<DnD5eBuildState>;
      if (parsed && parsed.version === 2) {
        return {
          version: 2,
          speciesId: parsed.speciesId || '',
          backgroundId: parsed.backgroundId || '',
          classId: parsed.classId || '',
          subclass: parsed.subclass || findBlockByLabel(blocks, 'Subclasse')?.text || '',
          size: parsed.size || findBlockByLabel(blocks, 'Tamanho')?.text || 'Médio',
          alignment: parsed.alignment || findBlockByLabel(blocks, 'Tendência')?.text || '',
          level: currentLevel,
          bgBonusMode: parsed.bgBonusMode || '2_1',
          bgBonusPrimary: parsed.bgBonusPrimary,
          bgBonusSecondary: parsed.bgBonusSecondary,
          appliedBgBonuses: parsed.appliedBgBonuses || {},
          chosenClassSkills: Array.isArray(parsed.chosenClassSkills) ? parsed.chosenClassSkills : [],
          chosenSpeciesSkills: Array.isArray(parsed.chosenSpeciesSkills)
            ? parsed.chosenSpeciesSkills
            : [],
          chosenSpeciesOriginFeat: parsed.chosenSpeciesOriginFeat || '',
          appliedAutoSaves: Array.isArray(parsed.appliedAutoSaves) ? parsed.appliedAutoSaves : [],
          appliedAutoSkills: Array.isArray(parsed.appliedAutoSkills) ? parsed.appliedAutoSkills : [],
        };
      }
    } catch {
      // Fallback to inference below
    }
  }

  // Infer from existing text blocks if user typed or had a v1 D&D 5e sheet
  const allSpecies = ruleset?.species || OFFICIAL_DND5E_SPECIES;
  const allBackgrounds = ruleset?.backgrounds || OFFICIAL_DND5E_BACKGROUNDS;
  const allClasses = ruleset?.classes || OFFICIAL_DND5E_CLASSES;

  const clsText = normalizeKey(clsBlock?.text || '');
  const spcText = normalizeKey(findBlockByLabel(blocks, 'Espécie')?.text || '');
  const bgText = normalizeKey(findBlockByLabel(blocks, 'Antecedente')?.text || '');

  const matchedClass = clsText
    ? allClasses.find((c) => normalizeKey(c.name).includes(clsText) || normalizeKey(c.id) === clsText)
    : undefined;
  const matchedSpecies = spcText
    ? allSpecies.find((s) => normalizeKey(s.name).includes(spcText) || normalizeKey(s.id) === spcText)
    : undefined;
  const matchedBg = bgText
    ? allBackgrounds.find((b) => normalizeKey(b.name).includes(bgText) || normalizeKey(b.id) === bgText)
    : undefined;

  return {
    version: 2,
    speciesId: matchedSpecies?.id || '',
    backgroundId: matchedBg?.id || '',
    classId: matchedClass?.id || '',
    subclass: findBlockByLabel(blocks, 'Subclasse')?.text || '',
    size: findBlockByLabel(blocks, 'Tamanho')?.text || 'Médio',
    alignment: findBlockByLabel(blocks, 'Tendência')?.text || '',
    level: currentLevel,
    bgBonusMode: '2_1',
    bgBonusPrimary: matchedBg?.abilityOptions[0],
    bgBonusSecondary: matchedBg?.abilityOptions[1],
    appliedBgBonuses: {},
    chosenClassSkills: [],
    chosenSpeciesSkills: [],
    chosenSpeciesOriginFeat: '',
    appliedAutoSaves: [],
    appliedAutoSkills: [],
  };
}

export function computeBackgroundAbilityBonuses(
  bg: DnD5eBackgroundRule | undefined,
  mode: '2_1' | '1_1_1' | 'none',
  primary?: DnD5eAbilityId,
  secondary?: DnD5eAbilityId
): Partial<Record<DnD5eAbilityId, number>> {
  if (!bg || mode === 'none') return {};
  const allowed = bg.abilityOptions.length > 0 ? bg.abilityOptions : (['str', 'dex', 'con'] as DnD5eAbilityId[]);
  if (mode === '1_1_1') {
    const out: Partial<Record<DnD5eAbilityId, number>> = {};
    for (const ab of allowed.slice(0, 3)) {
      out[ab] = 1;
    }
    return out;
  }
  const p = primary && allowed.includes(primary) ? primary : allowed[0];
  const s =
    secondary && secondary !== p && allowed.includes(secondary)
      ? secondary
      : allowed.find((a) => a !== p) || allowed[1] || p;
  const out: Partial<Record<DnD5eAbilityId, number>> = {};
  if (p) out[p] = 2;
  if (s && s !== p) out[s] = 1;
  return out;
}

const AUTO_FEATURES_START = '=== AUTOMAÇÃO D&D 5e (2024) ===';
const AUTO_FEATURES_END = '=== NOTAS MANUAIS ===';

function buildAutomatedFeaturesText(params: {
  level: number;
  species?: DnD5eSpeciesRule;
  background?: DnD5eBackgroundRule;
  cls?: DnD5eClassRule;
  subclass: string;
  chosenSpeciesOriginFeat?: string;
  previousText?: string;
}): string {
  const { level, species, background, cls, subclass, chosenSpeciesOriginFeat, previousText } = params;
  const lines: string[] = [AUTO_FEATURES_START];

  if (cls) {
    lines.push(
      `[CLASSE: ${cls.name}${subclass ? ` · ${subclass}` : ''} · Nível ${level}]`
    );
    for (let lv = 1; lv <= level; lv++) {
      const feats = cls.levelProgression[String(lv)];
      if (feats && feats.length > 0) {
        lines.push(`Nv ${lv}: ${feats.join(' · ')}`);
      }
    }
    if (cls.spellcasting?.type === 'pact') {
      const pact = DND5E_SPELL_SLOT_TABLES.pact_magic[level];
      if (pact) {
        lines.push(
          `Magia de Pacto: ${pact.slots} espaço(s) de ${pact.slotLevel}º círculo (recupera em Descanso Curto).`
        );
      }
    }
  }

  if (species) {
    lines.push('');
    lines.push(`[ESPÉCIE: ${species.name}]`);
    for (const trait of species.traits) {
      lines.push(`• ${trait}`);
    }
    for (let lv = 1; lv <= level; lv++) {
      const lvlFeats = species.levelFeatures?.[String(lv)];
      if (lvlFeats && lvlFeats.length > 0) {
        for (const f of lvlFeats) {
          lines.push(`• (Nv ${lv}) ${f}`);
        }
      }
    }
  }

  const featsList: string[] = [];
  if (background?.originFeat) {
    featsList.push(`Talento de Origem (${background.name}): ${background.originFeat}`);
  }
  if (chosenSpeciesOriginFeat) {
    featsList.push(`Talento de Origem (${species?.name || 'Espécie'}): ${chosenSpeciesOriginFeat}`);
  }
  if (background?.notes?.trim()) {
    featsList.push(`Origem — ${background.notes.trim()}`);
  }
  if (featsList.length > 0) {
    lines.push('');
    lines.push('[TALENTOS & ORIGEM]');
    for (const f of featsList) {
      lines.push(`• ${f}`);
    }
  }

  // Preserve manual notes cleanly below the delimiter
  let manualNotes = '';
  const prev = (previousText || '').trim();
  if (prev) {
    const endIdx = prev.indexOf(AUTO_FEATURES_END);
    if (endIdx >= 0) {
      manualNotes = prev.slice(endIdx + AUTO_FEATURES_END.length).trim();
    } else if (!prev.startsWith(AUTO_FEATURES_START)) {
      manualNotes = prev;
    }
  }

  lines.push('');
  lines.push(AUTO_FEATURES_END);
  if (manualNotes) {
    lines.push(manualNotes);
  }

  return lines.join('\n').trim();
}

export function getUnlockedFeaturesAtLevel(
  level: number,
  cls?: DnD5eClassRule,
  species?: DnD5eSpeciesRule
): string[] {
  const out: string[] = [];
  const key = String(Math.max(1, Math.min(20, level)));
  if (cls?.levelProgression[key]) {
    out.push(...cls.levelProgression[key]);
  }
  if (species?.levelFeatures?.[key]) {
    out.push(...species.levelFeatures[key]);
  }
  return out;
}

export function applyDnD5eBuildToBlocks(params: {
  blocks: SheetBlock[];
  nextBuild: DnD5eBuildState;
  ruleset: MergedDnD5eRuleset;
  previousBuild?: DnD5eBuildState;
}): { blocks: SheetBlock[]; build: DnD5eBuildState; newlyUnlocked: string[] } {
  const { blocks, ruleset } = params;
  const prevBuild = params.previousBuild || readDnD5eBuildStateFromBlocks(blocks, ruleset);
  const clampedLevel = Math.max(1, Math.min(20, Math.floor(params.nextBuild.level || 1)));

  const species = ruleset.species.find((s) => s.id === params.nextBuild.speciesId);
  const background = ruleset.backgrounds.find((b) => b.id === params.nextBuild.backgroundId);
  const cls = ruleset.classes.find((c) => c.id === params.nextBuild.classId);

  const nextBgBonuses = computeBackgroundAbilityBonuses(
    background,
    params.nextBuild.bgBonusMode,
    params.nextBuild.bgBonusPrimary,
    params.nextBuild.bgBonusSecondary
  );

  // Determine exact saving throws & skills granted by the new build
  const nextAutoSaves: DnD5eAbilityId[] = cls ? [...cls.savingThrows] : [];
  if (cls?.id === 'monk' && clampedLevel >= 14) {
    for (const ab of ['str', 'dex', 'con', 'int', 'wis', 'cha'] as DnD5eAbilityId[]) {
      if (!nextAutoSaves.includes(ab)) nextAutoSaves.push(ab);
    }
  }
  if (cls?.id === 'rogue' && clampedLevel >= 15) {
    for (const ab of ['wis', 'cha'] as DnD5eAbilityId[]) {
      if (!nextAutoSaves.includes(ab)) nextAutoSaves.push(ab);
    }
  }

  const nextAutoSkillsSet = new Set<DnD5eSkillId>();
  if (background) {
    for (const sk of background.skills) nextAutoSkillsSet.add(sk);
  }
  for (const sk of params.nextBuild.chosenSpeciesSkills || []) {
    nextAutoSkillsSet.add(sk);
  }
  for (const sk of params.nextBuild.chosenClassSkills || []) {
    nextAutoSkillsSet.add(sk);
  }
  const nextAutoSkills = Array.from(nextAutoSkillsSet);

  // Calculate total HP bonus per level (Dwarf +1, Tough feat +2, homebrew bonuses)
  let totalHpBonusPerLevel = 0;
  if (species?.hpBonusPerLevel) totalHpBonusPerLevel += species.hpBonusPerLevel;
  if (background?.hpBonusPerLevel) {
    totalHpBonusPerLevel += background.hpBonusPerLevel;
  } else if (background?.originFeat && normalizeKey(background.originFeat) === 'tough') {
    totalHpBonusPerLevel += 2;
  }
  if (
    params.nextBuild.chosenSpeciesOriginFeat &&
    normalizeKey(params.nextBuild.chosenSpeciesOriginFeat) === 'tough'
  ) {
    totalHpBonusPerLevel += 2;
  }

  const finalBuild: DnD5eBuildState = {
    ...params.nextBuild,
    version: 2,
    level: clampedLevel,
    size: params.nextBuild.size || species?.sizeOptions[0] || 'Médio',
    appliedBgBonuses: nextBgBonuses,
    appliedAutoSaves: nextAutoSaves,
    appliedAutoSkills: nextAutoSkills,
  };

  // Clone blocks cleanly so we never mutate state in place
  let working: SheetBlock[] = blocks.map((b) => ({
    ...b,
    checklistItems: b.checklistItems ? b.checklistItems.map((it) => ({ ...it })) : undefined,
    tableHeaders: b.tableHeaders ? [...b.tableHeaders] : undefined,
    tableRows: b.tableRows ? b.tableRows.map((row) => [...row]) : undefined,
  }));

  // Ensure 'Bônus PV/Nível' block exists in Vitalidade & Combate so formulas resolve cleanly
  const hasHpBonusBlock = Boolean(findBlockByLabel(working, 'Bônus PV/Nível'));
  if (!hasHpBonusBlock) {
    const hpIdx = working.findIndex(
      (b) => normalizeKey(b.label).includes('pontos de vida') || b.vttRole === 'hp'
    );
    const hpBonusBlock: SheetBlock = {
      id: `dnd_hpbonus_${Date.now().toString(36)}`,
      type: 'attribute',
      section: hpIdx >= 0 ? working[hpIdx].section || 'Vitalidade & Combate' : 'Vitalidade & Combate',
      label: 'Bônus PV/Nível',
      value: totalHpBonusPerLevel,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#dc2626',
    };
    if (hpIdx >= 0) {
      working.splice(hpIdx + 1, 0, hpBonusBlock);
    } else {
      working.push(hpBonusBlock);
    }
  }

  const oldHpBlock = working.find(
    (b) => normalizeKey(b.label).includes('pontos de vida') || b.vttRole === 'hp'
  );
  const oldHpMax = Number(oldHpBlock?.max ?? 10) || 10;
  const oldHpCurrent = Number(oldHpBlock?.current ?? oldHpMax);

  const prevSaveSet = new Set(prevBuild.appliedAutoSaves || []);
  const nextSaveSet = new Set(nextAutoSaves);
  const prevSkillSet = new Set(prevBuild.appliedAutoSkills || []);
  const nextSkillSet = new Set(nextAutoSkills);

  const spellSlots = getSpellSlotsForLevel(cls?.spellcasting || null, clampedLevel);
  const spellAbilityAbbr = cls?.spellcasting
    ? DND5E_ABILITY_BY_ID[cls.spellcasting.ability].abbrPt
    : '—';

  working = working.map((b) => {
    const key = normalizeKey(b.label);

    // Identity boxes
    if (key === 'nivel') {
      return { ...b, value: clampedLevel };
    }
    if (key === 'classe') {
      return {
        ...b,
        text: cls ? cls.name : b.text || '',
        dndBuildJson: JSON.stringify(finalBuild),
      };
    }
    if (key === 'subclasse') {
      return { ...b, text: finalBuild.subclass || '' };
    }
    if (key === 'especie') {
      return { ...b, text: species ? species.name : b.text || '' };
    }
    if (key === 'antecedente') {
      return { ...b, text: background ? background.name : b.text || '' };
    }
    if (key === 'tamanho') {
      return { ...b, text: finalBuild.size || b.text || 'Médio' };
    }
    if (key === 'tendencia') {
      return { ...b, text: finalBuild.alignment || b.text || '' };
    }
    if (key === 'deslocamento' && species?.speed) {
      return { ...b, text: species.speed };
    }

    // HP Bonus per level
    if (key === 'bonus pv nivel') {
      return { ...b, value: totalHpBonusPerLevel };
    }

    // HP bar formula from class Hit Die + average HP/level
    if (b.type === 'bar' && (key.includes('pontos de vida') || b.vttRole === 'hp')) {
      if (cls) {
        const hitDie = Math.max(4, Math.floor(cls.hitDie || 8));
        const avgPerLvl = Math.max(1, Math.floor(cls.hpPerLevelAverage || Math.floor(hitDie / 2) + 1));
        return {
          ...b,
          maxFormula: `(${hitDie} + {Mod. Constituição} + {Bônus PV/Nível}) + (({Nível} - 1) * (${avgPerLvl} + {Mod. Constituição} + {Bônus PV/Nível}))`,
          derivedHint: `${cls.name}: d${hitDie} no Nv 1, +${avgPerLvl}/nível + CON + Bônus PV/Nível`,
        };
      }
      return b;
    }

    // Hit Dice counter
    if (b.type === 'counter' && key.startsWith('dados de vida')) {
      const dieLabel = cls ? `1d${cls.hitDie}` : '1d8';
      const prevMax = b.maxCount || 1;
      const prevCount = b.count ?? prevMax;
      const deltaMax = clampedLevel - prevMax;
      const nextCount = Math.max(0, Math.min(clampedLevel, prevCount + (deltaMax > 0 ? deltaMax : 0)));
      return {
        ...b,
        label: `Dados de Vida (${dieLabel})`,
        maxCount: clampedLevel,
        count: nextCount,
      };
    }

    // Attribute scores (apply clean delta for background 2024 bonuses)
    for (const ab of DND5E_ABILITIES) {
      if (key === normalizeKey(ab.sheetLabel)) {
        const oldDelta = Number(prevBuild.appliedBgBonuses?.[ab.id] || 0);
        const newDelta = Number(nextBgBonuses[ab.id] || 0);
        if (oldDelta !== newDelta) {
          const baseScore = Number(b.value ?? 10) - oldDelta;
          return { ...b, value: Math.max(1, Math.min(30, baseScore + newDelta)) };
        }
        return b;
      }

      // Saving throws
      if (key === normalizeKey(ab.saveLabel)) {
        if (nextSaveSet.has(ab.id)) {
          return { ...b, marked: true };
        }
        if (prevSaveSet.has(ab.id) && !nextSaveSet.has(ab.id)) {
          return { ...b, marked: false };
        }
        return b;
      }
    }

    // Skills
    for (const sk of DND5E_SKILLS) {
      if (key === normalizeKey(sk.namePt)) {
        if (nextSkillSet.has(sk.id)) {
          return { ...b, marked: true };
        }
        if (prevSkillSet.has(sk.id) && !nextSkillSet.has(sk.id)) {
          return { ...b, marked: false };
        }
        return b;
      }
    }

    // Armor Training checklist
    if (b.type === 'checklist' && key === 'treinamento em armaduras' && cls && b.checklistItems) {
      return {
        ...b,
        checklistItems: b.checklistItems.map((it) => {
          const itKey = normalizeKey(it.label);
          if (itKey.includes('leve')) return { ...it, checked: cls.armorTraining.light };
          if (itKey.includes('media')) return { ...it, checked: cls.armorTraining.medium };
          if (itKey.includes('pesada')) return { ...it, checked: cls.armorTraining.heavy };
          if (itKey.includes('escudo')) return { ...it, checked: cls.armorTraining.shields };
          return it;
        }),
      };
    }

    // Proficiencies & Languages text block
    if (b.type === 'text' && key === 'proficiencias idiomas') {
      const existingLines = (b.text || '').split('\n');
      const existingLangLine = existingLines.find((l) => normalizeKey(l).startsWith('idiomas'));
      const extraLines = existingLines.filter((l) => {
        const k = normalizeKey(l);
        return l.trim() && !k.startsWith('armas') && !k.startsWith('ferramentas') && !k.startsWith('idiomas');
      });
      const weaponsLine = `Armas: ${cls?.weaponProficiencies || ''}`;
      const toolsLine = `Ferramentas: ${background?.toolProficiency || ''}`;
      const langsLine = existingLangLine || 'Idiomas: Comum';
      return {
        ...b,
        text: [weaponsLine, toolsLine, langsLine, ...extraLines].join('\n'),
      };
    }

    // Spellcasting ability
    if (key === 'atributo de conjuracao') {
      return { ...b, text: spellAbilityAbbr };
    }

    // Spell Slots table (1º - 9º Círculo)
    if (b.type === 'table' && key === 'espacos de magia' && Array.isArray(b.tableRows)) {
      const nextRows = b.tableRows.map((row, idx) => {
        const circle = idx + 1;
        if (circle < 1 || circle > 9) return row;
        const maxSlots = spellSlots[circle] || 0;
        const currentCell = String(row[1] || '0/0');
        const match = currentCell.match(/(\d+)\s*\/\s*(\d+)/);
        const prevRem = match ? Number(match[1]) : 0;
        const prevMax = match ? Number(match[2]) : 0;
        const diff = maxSlots - prevMax;
        const nextRem =
          maxSlots === 0
            ? 0
            : prevMax === 0
            ? maxSlots
            : Math.max(0, Math.min(maxSlots, prevRem + (diff > 0 ? diff : 0)));
        const circleLabel =
          cls?.spellcasting?.type === 'pact' && maxSlots > 0
            ? `${circle}º Círculo (Pacto)`
            : `${circle}º Círculo`;
        return [circleLabel, `${nextRem}/${maxSlots}`];
      });
      return { ...b, tableRows: nextRows };
    }

    // Features & Traits text block
    if (
      b.type === 'text' &&
      (key.includes('caracteristicas de classe') || key.includes('especie talentos'))
    ) {
      return {
        ...b,
        text: buildAutomatedFeaturesText({
          level: clampedLevel,
          species,
          background,
          cls,
          subclass: finalBuild.subclass,
          chosenSpeciesOriginFeat: finalBuild.chosenSpeciesOriginFeat,
          previousText: b.text,
        }),
      };
    }

    return b;
  });

  // Recalculate all derived attributes & HP max formula
  working = recalculateDerivedBars(working);

  // If HP max increased (e.g. level up or class selection), add the gained max HP to current HP
  working = working.map((b) => {
    if (b.type === 'bar' && (normalizeKey(b.label).includes('pontos de vida') || b.vttRole === 'hp')) {
      const newMax = Math.max(1, Number(b.max ?? 10));
      const gain = newMax - oldHpMax;
      if (gain > 0) {
        return { ...b, current: Math.min(newMax, Math.max(0, oldHpCurrent + gain)) };
      }
      if ((b.current ?? newMax) > newMax) {
        return { ...b, current: newMax };
      }
    }
    return b;
  });

  const newlyUnlocked =
    clampedLevel > prevBuild.level
      ? getUnlockedFeaturesAtLevel(clampedLevel, cls, species)
      : [];

  return { blocks: working, build: finalBuild, newlyUnlocked };
}

/**
 * Automatically syncs a D&D 5e sheet when the user changes Nível directly in the header or box.
 * Only triggers if the sheet already has a configured D&D 5e Class or Species.
 */
export function syncDnD5eLevelChangeOnBlocks(params: {
  blocks: SheetBlock[];
  nextLevel: number;
  ruleset: MergedDnD5eRuleset;
}): { blocks: SheetBlock[]; applied: boolean; newlyUnlocked: string[]; level: number } {
  const { blocks, ruleset } = params;
  const clampedLevel = Math.max(1, Math.min(20, Math.floor(params.nextLevel || 1)));
  const currentBuild = readDnD5eBuildStateFromBlocks(blocks, ruleset);
  if (!currentBuild.classId && !currentBuild.speciesId) {
    return { blocks, applied: false, newlyUnlocked: [], level: clampedLevel };
  }
  const result = applyDnD5eBuildToBlocks({
    blocks,
    previousBuild: currentBuild,
    nextBuild: { ...currentBuild, level: clampedLevel },
    ruleset,
  });
  return {
    blocks: result.blocks,
    applied: true,
    newlyUnlocked: result.newlyUnlocked,
    level: clampedLevel,
  };
}
