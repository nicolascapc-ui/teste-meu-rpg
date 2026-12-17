import type { SheetBlock } from '../types/vtt';
import type { OfficialSystemId } from './officialSystemTemplates';
import { recalculateDerivedBars } from './sheetIntelligence';

export type ConditionSystemId = OfficialSystemId | 'custom';

export type ConditionCategory =
  | 'combate'
  | 'movimento'
  | 'mental'
  | 'sentidos'
  | 'fadiga'
  | 'medo'
  | 'metabolismo'
  | 'ferimento'
  | 'buff'
  | 'outro';

export type ConditionSkillScope = 'all' | 'physical' | 'mental' | 'armor_penalty';

export type ConditionRollKind =
  | 'attack'
  | 'skill'
  | 'attribute'
  | 'save'
  | 'initiative'
  | 'damage'
  | 'other';

export interface ConditionDefinition {
  id: string;
  name: string;
  system: ConditionSystemId | 'universal';
  category: ConditionCategory;
  tone?: 'debuff' | 'buff';
  /** Concise 1-line rule description shown on the card */
  summary: string;
  /** Short badges highlighting automated effects (e.g. '-5 Defesa', 'Desl. 0m') */
  autoBadges: string[];
  /** Non-stacking vs stacking behavior (Tormenta 20 official rule: non-stacking by default) */
  stacking?: 'worst' | 'sum';
  /** Mechanical effects applied directly to sheet blocks & rolls */
  effects: {
    defenseDelta?: number; // T20 Outros Defesa / D&D CA / Custom Defesa
    speedMode?: 'zero' | 'half' | 'fixed_1_5';
    speedDelta?: number; // e.g. T20 Sobrecarregado -3m, CP RED MOVE -4/-6
    allSkillsDelta?: number;
    physicalSkillsDelta?: number; // FOR / DES / CON
    mentalSkillsDelta?: number; // INT / SAB / CAR
    armorPenaltyDelta?: number; // Applies to armor-penalty skills (Acrobacia, Furtividade, Ladinagem)
    specificSkillsDelta?: Record<string, number>; // e.g. { Reflexos: -5, Percepção: -5, Iniciativa: -5 }
    attackDelta?: number; // Extra attack penalty (T20 non-stacking with skill penalty)
    rangedAttackDelta?: number; // e.g. CP RED Olho Danificado -4
    allActionsDelta?: number; // e.g. CP RED Seriously Wounded -2, Mortally Wounded -4, Concussion -2
    allActionsNonStackingGroup?: 'cp_wound'; // Mortally Wounded replaces Seriously Wounded
    pmCostDelta?: number; // T20 Alquebrado +1 PM
    /** D&D 5e Advantage / Disadvantage automation */
    attackRollMode?: 'advantage' | 'disadvantage';
    checkRollMode?: 'advantage' | 'disadvantage';
    dexSaveMode?: 'advantage' | 'disadvantage';
    strSaveMode?: 'advantage' | 'disadvantage';
    initiativeRollMode?: 'advantage' | 'disadvantage';
    /** CoC 7e Penalty / Bonus dice */
    penaltyDice?: number;
    bonusDice?: number;
    /** Turn / gameplay reminder shown in active summary & roll notes */
    turnReminder?: string;
    /** Optional checklist item label to keep synced (e.g. Cyberpunk RED Condições & Lesões) */
    syncChecklistKeyword?: string;
  };
  isCustom?: boolean;
}

export interface CustomConditionRule {
  id: string;
  name: string;
  tone: 'debuff' | 'buff';
  summary?: string;
  defenseDelta?: number;
  speedDelta?: number;
  allSkillsDelta?: number;
  physicalSkillsDelta?: number;
  mentalSkillsDelta?: number;
  attackDelta?: number;
  allActionsDelta?: number;
  turnReminder?: string;
}

export interface SheetConditionsState {
  activeIds: string[];
  /** D&D 5e (2024) Exaustão level 0..6 (-2*lvl on all d20 tests, -1.5m*lvl speed) */
  exhaustionLevel?: number;
  /** User-created custom conditions (buffs/debuffs) stored directly on the sheet */
  customConditions?: CustomConditionRule[];
  /** Exact reversible numeric deltas currently applied to sheet blocks */
  appliedNumberDeltas?: Record<string, number>;
  /** Exact reversible skill/save `bonus` deltas currently applied (`blockId -> delta`) */
  appliedBonusDeltas?: Record<string, number>;
  /** Original speed text (e.g. D&D `9m (30 ft.)`) saved before applying speed modification */
  savedSpeedText?: string;
  /** True when speed text was altered by conditions */
  speedTextModified?: boolean;
}

export interface ComputedConditionSummary {
  activeConditions: ConditionDefinition[];
  exhaustionLevel: number;
  defenseDelta: number;
  speedMode: 'normal' | 'zero' | 'half' | 'fixed_1_5';
  speedDelta: number;
  allSkillsDelta: number;
  physicalSkillsDelta: number;
  mentalSkillsDelta: number;
  armorPenaltyDelta: number;
  specificSkillsDelta: Record<string, number>;
  attackDelta: number;
  rangedAttackDelta: number;
  allActionsDelta: number;
  pmCostDelta: number;
  attackRollMode: 'normal' | 'advantage' | 'disadvantage';
  checkRollMode: 'normal' | 'advantage' | 'disadvantage';
  dexSaveMode: 'normal' | 'advantage' | 'disadvantage';
  strSaveMode: 'normal' | 'advantage' | 'disadvantage';
  initiativeRollMode: 'normal' | 'advantage' | 'disadvantage';
  penaltyDice: number;
  bonusDice: number;
  reminders: string[];
  activeEffectChips: string[];
}

// -----------------------------------------------------------------------------
// Official Condition Catalogs (Tormenta 20 JdA, D&D 5e 2024, CoC 7e, Cyberpunk RED, Custom)
// -----------------------------------------------------------------------------

export const TORMENTA20_CONDITIONS: ConditionDefinition[] = [
  {
    id: 't20_abalado',
    name: 'Abalado',
    system: 'tormenta20_jda',
    category: 'medo',
    summary: '-2 em testes de perícia. Se ficar abalado novamente, torna-se Apavorado.',
    autoBadges: ['-2 Perícias'],
    effects: { allSkillsDelta: -2 },
  },
  {
    id: 't20_agarrado',
    name: 'Agarrado',
    system: 'tormenta20_jda',
    category: 'movimento',
    summary: 'Desprevenido (-5 Def/Ref), Imóvel (0m), -2 em ataques e só ataca com armas leves.',
    autoBadges: ['-5 Defesa', '-5 Reflexos', 'Desl. 0m', '-2 Ataques'],
    effects: {
      defenseDelta: -5,
      specificSkillsDelta: { Reflexos: -5 },
      speedMode: 'zero',
      attackDelta: -2,
      turnReminder: 'Agarrado: só pode atacar com armas leves; ataques à distância têm 50% de atingir quem agarra.',
    },
  },
  {
    id: 't20_alquebrado',
    name: 'Alquebrado',
    system: 'tormenta20_jda',
    category: 'mental',
    summary: 'Custo em PM de habilidades e magias aumenta em +1 PM.',
    autoBadges: ['+1 PM Custo'],
    effects: {
      pmCostDelta: 1,
      turnReminder: 'Alquebrado: habilidades e magias custam +1 PM.',
    },
  },
  {
    id: 't20_apavorado',
    name: 'Apavorado',
    system: 'tormenta20_jda',
    category: 'medo',
    summary: '-5 em testes de perícia e não pode se aproximar voluntariamente da fonte do medo.',
    autoBadges: ['-5 Perícias'],
    effects: {
      allSkillsDelta: -5,
      turnReminder: 'Apavorado: não pode se aproximar da fonte do medo.',
    },
  },
  {
    id: 't20_atordoado',
    name: 'Atordoado',
    system: 'tormenta20_jda',
    category: 'mental',
    summary: 'Desprevenido (-5 Defesa e Reflexos) e não pode fazer ações.',
    autoBadges: ['-5 Defesa', '-5 Reflexos', 'Sem ações'],
    effects: {
      defenseDelta: -5,
      specificSkillsDelta: { Reflexos: -5 },
      turnReminder: 'Atordoado: não pode realizar ações neste turno.',
    },
  },
  {
    id: 't20_caido',
    name: 'Caído',
    system: 'tormenta20_jda',
    category: 'combate',
    summary: '-5 em ataques corpo a corpo, deslocamento 1,5m, -5 Defesa vs corpo a corpo (+5 vs distância).',
    autoBadges: ['-5 Ataque CaC', 'Desl. 1,5m', '-5 Def CaC / +5 Dist.'],
    effects: {
      speedMode: 'fixed_1_5',
      attackDelta: -5,
      turnReminder: 'Caído: -5 Defesa contra ataques corpo a corpo e +5 Defesa contra ataques à distância.',
    },
  },
  {
    id: 't20_cego',
    name: 'Cego',
    system: 'tormenta20_jda',
    category: 'sentidos',
    summary: 'Desprevenido (-5 Def/Ref), Lento (÷2 desl.), -5 em perícias de FOR/DES e falha em Percepção visual.',
    autoBadges: ['-5 Defesa', 'Desl. ÷2', '-5 FOR/DES'],
    effects: {
      defenseDelta: -5,
      speedMode: 'half',
      physicalSkillsDelta: -5,
      specificSkillsDelta: { Reflexos: -5 },
      turnReminder: 'Cego: falha em Percepção visual; inimigos têm camuflagem total (50% de falha).',
    },
  },
  {
    id: 't20_confuso',
    name: 'Confuso',
    system: 'tormenta20_jda',
    category: 'mental',
    summary: 'Age aleatoriamente no turno (role 1d6 no início de cada rodada).',
    autoBadges: ['Ação 1d6'],
    effects: {
      turnReminder: 'Confuso: role 1d6 no início do turno (1: anda aleatório; 2-3: não age; 4-5: ataca mais próximo; 6: age normal).',
    },
  },
  {
    id: 't20_debilitado',
    name: 'Debilitado',
    system: 'tormenta20_jda',
    category: 'fadiga',
    summary: '-5 em testes de atributos físicos e perícias de Força, Destreza e Constituição.',
    autoBadges: ['-5 FOR/DES/CON'],
    effects: { physicalSkillsDelta: -5 },
  },
  {
    id: 't20_desprevenido',
    name: 'Desprevenido',
    system: 'tormenta20_jda',
    category: 'combate',
    summary: '-5 na Defesa e -5 em Reflexos.',
    autoBadges: ['-5 Defesa', '-5 Reflexos'],
    effects: {
      defenseDelta: -5,
      specificSkillsDelta: { Reflexos: -5 },
    },
  },
  {
    id: 't20_doente',
    name: 'Doente',
    system: 'tormenta20_jda',
    category: 'metabolismo',
    summary: 'Sofre os efeitos específicos da doença contraída.',
    autoBadges: ['Lembrete'],
    effects: { turnReminder: 'Doente: verifique o estágio e testes de Fortitude da doença.' },
  },
  {
    id: 't20_em_chamas',
    name: 'Em Chamas',
    system: 'tormenta20_jda',
    category: 'combate',
    summary: 'Sofre 1d6 de dano de fogo no início de cada turno (ação padrão para apagar).',
    autoBadges: ['1d6 fogo/turno'],
    effects: { turnReminder: 'Em Chamas: sofre 1d6 de dano de fogo no início do turno (ação padrão apaga).' },
  },
  {
    id: 't20_enfeiticado',
    name: 'Enfeitiçado',
    system: 'tormenta20_jda',
    category: 'mental',
    summary: 'Torna-se prestativo em relação à fonte (+10 em Diplomacia dela contra você).',
    autoBadges: ['Prestativo'],
    effects: { turnReminder: 'Enfeitiçado: não pode atacar a fonte; ela recebe +10 em Diplomacia contra você.' },
  },
  {
    id: 't20_enjoado',
    name: 'Enjoado',
    system: 'tormenta20_jda',
    category: 'metabolismo',
    summary: 'Só pode realizar 1 ação padrão ou 1 ação de movimento por turno (não ambas).',
    autoBadges: ['1 Ação/turno'],
    effects: { turnReminder: 'Enjoado: apenas 1 ação padrão OU de movimento por turno.' },
  },
  {
    id: 't20_enredado',
    name: 'Enredado',
    system: 'tormenta20_jda',
    category: 'movimento',
    summary: 'Lento (deslocamento ÷2), Vulnerável (-2 Defesa) e -2 em testes de ataque.',
    autoBadges: ['-2 Defesa', 'Desl. ÷2', '-2 Ataques'],
    effects: {
      defenseDelta: -2,
      speedMode: 'half',
      attackDelta: -2,
    },
  },
  {
    id: 't20_envenenado',
    name: 'Envenenado',
    system: 'tormenta20_jda',
    category: 'metabolismo',
    summary: 'Sob efeito de veneno (dano contínuo ou penalidade conforme o veneno).',
    autoBadges: ['Veneno ativo'],
    effects: { turnReminder: 'Envenenado: aplique o efeito recorrente do veneno no início do turno.' },
  },
  {
    id: 't20_esmorecido',
    name: 'Esmorecido',
    system: 'tormenta20_jda',
    category: 'mental',
    summary: '-5 em testes de atributos mentais e perícias de Inteligência, Sabedoria e Carisma.',
    autoBadges: ['-5 INT/SAB/CAR'],
    effects: { mentalSkillsDelta: -5 },
  },
  {
    id: 't20_exausto',
    name: 'Exausto',
    system: 'tormenta20_jda',
    category: 'fadiga',
    summary: 'Debilitado (-5 FOR/DES/CON), Lento (÷2 desl.) e Vulnerável (-2 Defesa).',
    autoBadges: ['-5 FOR/DES/CON', 'Desl. ÷2', '-2 Defesa'],
    effects: {
      physicalSkillsDelta: -5,
      speedMode: 'half',
      defenseDelta: -2,
    },
  },
  {
    id: 't20_fascinado',
    name: 'Fascinado',
    system: 'tormenta20_jda',
    category: 'mental',
    summary: '-5 em Percepção e não pode fazer ações (exceto observar o que o fascinou).',
    autoBadges: ['-5 Percepção', 'Sem ações'],
    effects: {
      specificSkillsDelta: { Percepção: -5 },
      turnReminder: 'Fascinado: não pode agir; qualquer ameaça óbvia encerra a condição.',
    },
  },
  {
    id: 't20_fatigado',
    name: 'Fatigado',
    system: 'tormenta20_jda',
    category: 'fadiga',
    summary: 'Fraco (-2 FOR/DES/CON) e Vulnerável (-2 Defesa). Se ficar fatigado de novo, vira Exausto.',
    autoBadges: ['-2 FOR/DES/CON', '-2 Defesa'],
    effects: {
      physicalSkillsDelta: -2,
      defenseDelta: -2,
    },
  },
  {
    id: 't20_fraco',
    name: 'Fraco',
    system: 'tormenta20_jda',
    category: 'fadiga',
    summary: '-2 em testes de atributos físicos e perícias de Força, Destreza e Constituição.',
    autoBadges: ['-2 FOR/DES/CON'],
    effects: { physicalSkillsDelta: -2 },
  },
  {
    id: 't20_frustrado',
    name: 'Frustrado',
    system: 'tormenta20_jda',
    category: 'mental',
    summary: '-2 em testes de atributos mentais e perícias de Inteligência, Sabedoria e Carisma.',
    autoBadges: ['-2 INT/SAB/CAR'],
    effects: { mentalSkillsDelta: -2 },
  },
  {
    id: 't20_imovel',
    name: 'Imóvel',
    system: 'tormenta20_jda',
    category: 'movimento',
    summary: 'Todas as formas de deslocamento são reduzidas a 0m.',
    autoBadges: ['Desl. 0m'],
    effects: { speedMode: 'zero' },
  },
  {
    id: 't20_inconsciente',
    name: 'Inconsciente',
    system: 'tormenta20_jda',
    category: 'combate',
    summary: 'Indefeso (-10 Defesa, falha em Reflexos) e não pode fazer ações.',
    autoBadges: ['-10 Defesa', 'Desl. 0m', 'Sem ações'],
    effects: {
      defenseDelta: -10,
      speedMode: 'zero',
      turnReminder: 'Inconsciente: Indefeso, falha automaticamente em Reflexos e vulnerável a Golpe de Misericórdia.',
    },
  },
  {
    id: 't20_indefeso',
    name: 'Indefeso',
    system: 'tormenta20_jda',
    category: 'combate',
    summary: 'Considerado Desprevenido com -10 na Defesa total, falha em Reflexos e sujeito a Golpe de Misericórdia.',
    autoBadges: ['-10 Defesa', 'Falha Reflexos'],
    effects: {
      defenseDelta: -10,
      turnReminder: 'Indefeso: falha automaticamente em Reflexos; inimigos podem aplicar Golpe de Misericórdia.',
    },
  },
  {
    id: 't20_lento',
    name: 'Lento',
    system: 'tormenta20_jda',
    category: 'movimento',
    summary: 'Todas as formas de deslocamento reduzidas à metade e não pode correr ou fazer investida.',
    autoBadges: ['Desl. ÷2'],
    effects: {
      speedMode: 'half',
      turnReminder: 'Lento: não pode correr nem fazer investida.',
    },
  },
  {
    id: 't20_ofuscado',
    name: 'Ofuscado',
    system: 'tormenta20_jda',
    category: 'sentidos',
    summary: '-2 em testes de ataque e em Percepção.',
    autoBadges: ['-2 Ataques', '-2 Percepção'],
    effects: {
      attackDelta: -2,
      specificSkillsDelta: { Percepção: -2 },
    },
  },
  {
    id: 't20_paralisado',
    name: 'Paralisado',
    system: 'tormenta20_jda',
    category: 'movimento',
    summary: 'Imóvel (0m), Indefeso (-10 Defesa) e só pode realizar ações puramente mentais.',
    autoBadges: ['-10 Defesa', 'Desl. 0m', 'Só mental'],
    effects: {
      defenseDelta: -10,
      speedMode: 'zero',
      turnReminder: 'Paralisado: falha em Reflexos; só realiza ações puramente mentais.',
    },
  },
  {
    id: 't20_pasmo',
    name: 'Pasmo',
    system: 'tormenta20_jda',
    category: 'mental',
    summary: 'Não pode fazer ações neste turno.',
    autoBadges: ['Sem ações'],
    effects: { turnReminder: 'Pasmo: não pode realizar ações.' },
  },
  {
    id: 't20_petrificado',
    name: 'Petrificado',
    system: 'tormenta20_jda',
    category: 'combate',
    summary: 'Inconsciente, Indefeso (-10 Defesa), Imóvel (0m) e recebe RD 8.',
    autoBadges: ['-10 Defesa', 'Desl. 0m', 'RD 8'],
    effects: {
      defenseDelta: -10,
      speedMode: 'zero',
      turnReminder: 'Petrificado: recebe Redução de Dano 8.',
    },
  },
  {
    id: 't20_sangrando',
    name: 'Sangrando',
    system: 'tormenta20_jda',
    category: 'metabolismo',
    summary: 'Início do turno: teste de Constituição (CD 15); se falhar, perde 1d6 PV (se passar, estanca).',
    autoBadges: ['CON CD 15 / -1d6 PV'],
    effects: {
      turnReminder: 'Sangrando: início do turno teste de CON (CD 15) — falha perde 1d6 PV; sucesso encerra.',
    },
  },
  {
    id: 't20_sobrecarregado',
    name: 'Sobrecarregado',
    system: 'tormenta20_jda',
    category: 'movimento',
    summary: 'Penalidade de armadura -5 (Acrobacia/Furtividade/Ladinagem) e -3m no deslocamento.',
    autoBadges: ['-5 Pen. Arm.', '-3m Desl.'],
    effects: {
      armorPenaltyDelta: -5,
      speedDelta: -3,
    },
  },
  {
    id: 't20_surdo',
    name: 'Surdo',
    system: 'tormenta20_jda',
    category: 'sentidos',
    summary: 'Falha em Percepção auditiva, -5 em Iniciativa e condição ruim para lançar magias.',
    autoBadges: ['-5 Iniciativa'],
    effects: {
      specificSkillsDelta: { Iniciativa: -5 },
      turnReminder: 'Surdo: condição ruim para conjurar magias (teste de Misticismo CD 15 + custo PM).',
    },
  },
  {
    id: 't20_surpreendido',
    name: 'Surpreendido',
    system: 'tormenta20_jda',
    category: 'combate',
    summary: 'Desprevenido (-5 Defesa e Reflexos) e não pode agir na rodada de surpresa.',
    autoBadges: ['-5 Defesa', '-5 Reflexos'],
    effects: {
      defenseDelta: -5,
      specificSkillsDelta: { Reflexos: -5 },
    },
  },
  {
    id: 't20_vulneravel',
    name: 'Vulnerável',
    system: 'tormenta20_jda',
    category: 'combate',
    summary: '-2 na Defesa.',
    autoBadges: ['-2 Defesa'],
    effects: { defenseDelta: -2 },
  },
];

export const DND5E_CONDITIONS: ConditionDefinition[] = [
  {
    id: 'dnd_agarrado',
    name: 'Agarrado (Grappled)',
    system: 'dnd5e_2024',
    category: 'movimento',
    summary: 'Deslocamento reduzido a 0m; Desvantagem em ataques contra outros alvos que não o agarrador.',
    autoBadges: ['Desl. 0m'],
    effects: {
      speedMode: 'zero',
      turnReminder: 'Agarrado: Desvantagem em ataques contra alvos diferentes de quem o agarra.',
    },
  },
  {
    id: 'dnd_amedrontado',
    name: 'Amedrontado (Frightened)',
    system: 'dnd5e_2024',
    category: 'medo',
    summary: 'Desvantagem em testes de atributo/perícia e ataques enquanto a fonte estiver visível.',
    autoBadges: ['Desvant. Ataques', 'Desvant. Testes'],
    effects: {
      attackRollMode: 'disadvantage',
      checkRollMode: 'disadvantage',
      turnReminder: 'Amedrontado: não pode se mover voluntariamente para mais perto da fonte do medo.',
    },
  },
  {
    id: 'dnd_atordoado',
    name: 'Atordoado (Stunned)',
    system: 'dnd5e_2024',
    category: 'mental',
    summary: 'Incapacitado, falha automática em Salvaguardas de FOR e DES; ataques contra você têm Vantagem.',
    autoBadges: ['Incapacitado', 'Falha FOR/DES'],
    effects: {
      turnReminder: 'Atordoado: sem Ações/Reações, falha em Salvaguardas FOR/DES, ataques contra você têm Vantagem.',
    },
  },
  {
    id: 'dnd_caido',
    name: 'Caído (Prone)',
    system: 'dnd5e_2024',
    category: 'combate',
    summary: 'Desvantagem em ataques; levantar custa metade do deslocamento. Ataques a 1,5m contra você têm Vantagem.',
    autoBadges: ['Desvant. Ataques'],
    effects: {
      attackRollMode: 'disadvantage',
      turnReminder: 'Caído: inimigos a 1,5m atacam com Vantagem; inimigos mais distantes atacam com Desvantagem.',
    },
  },
  {
    id: 'dnd_cego',
    name: 'Cego (Blinded)',
    system: 'dnd5e_2024',
    category: 'sentidos',
    summary: 'Desvantagem em ataques, falha em testes visuais e ataques contra você têm Vantagem.',
    autoBadges: ['Desvant. Ataques'],
    effects: {
      attackRollMode: 'disadvantage',
      turnReminder: 'Cego: ataques contra você têm Vantagem; falha automática em testes que dependem da visão.',
    },
  },
  {
    id: 'dnd_enfeiticado',
    name: 'Enfeitiçado (Charmed)',
    system: 'dnd5e_2024',
    category: 'mental',
    summary: 'Não pode atacar quem o enfeitiçou; o conjurador tem Vantagem em testes sociais contra você.',
    autoBadges: ['Social Vant.'],
    effects: {
      turnReminder: 'Enfeitiçado: não pode atacar ou alvejar o conjurador com habilidades nocivas.',
    },
  },
  {
    id: 'dnd_envenenado',
    name: 'Envenenado (Poisoned)',
    system: 'dnd5e_2024',
    category: 'metabolismo',
    summary: 'Desvantagem em jogadas de ataque e em testes de atributo/perícia.',
    autoBadges: ['Desvant. Ataques', 'Desvant. Testes'],
    effects: {
      attackRollMode: 'disadvantage',
      checkRollMode: 'disadvantage',
    },
  },
  {
    id: 'dnd_impedido',
    name: 'Impedido (Restrained)',
    system: 'dnd5e_2024',
    category: 'movimento',
    summary: 'Deslocamento 0m, Desvantagem em ataques e em Salvaguardas de Destreza.',
    autoBadges: ['Desl. 0m', 'Desvant. Ataques', 'Desvant. DES'],
    effects: {
      speedMode: 'zero',
      attackRollMode: 'disadvantage',
      dexSaveMode: 'disadvantage',
      turnReminder: 'Impedido: ataques contra você têm Vantagem.',
    },
  },
  {
    id: 'dnd_incapacitado',
    name: 'Incapacitado (Incapacitated)',
    system: 'dnd5e_2024',
    category: 'combate',
    summary: 'Não pode realizar Ações, Ações Bônus ou Reações; perde Concentração e tem Desvantagem em Iniciativa.',
    autoBadges: ['Sem Ações', 'Desvant. Inic.'],
    effects: {
      initiativeRollMode: 'disadvantage',
      turnReminder: 'Incapacitado: perde Concentração imediatamente; sem Ações/Reações.',
    },
  },
  {
    id: 'dnd_inconsciente',
    name: 'Inconsciente (Unconscious)',
    system: 'dnd5e_2024',
    category: 'combate',
    summary: 'Incapacitado, Caído, Desl. 0m, falha em Salvaguardas FOR/DES; acertos a 1,5m são Críticos.',
    autoBadges: ['Desl. 0m', 'Crítico a 1,5m'],
    effects: {
      speedMode: 'zero',
      turnReminder: 'Inconsciente: falha em FOR/DES; qualquer ataque corpo a corpo a 1,5m que acertar é Crítico.',
    },
  },
  {
    id: 'dnd_invisivel',
    name: 'Invisível (Invisible)',
    system: 'dnd5e_2024',
    category: 'buff',
    tone: 'buff',
    summary: 'Vantagem em ataques e em Iniciativa (2024); ataques contra você têm Desvantagem.',
    autoBadges: ['Vant. Ataques', 'Vant. Iniciativa'],
    effects: {
      attackRollMode: 'advantage',
      initiativeRollMode: 'advantage',
      turnReminder: 'Invisível: ataques contra você têm Desvantagem (a menos que o inimigo possa vê-lo).',
    },
  },
  {
    id: 'dnd_paralisado',
    name: 'Paralisado (Paralyzed)',
    system: 'dnd5e_2024',
    category: 'movimento',
    summary: 'Incapacitado, Desl. 0m, falha em Salvaguardas FOR/DES; ataques a 1,5m que acertam são Críticos.',
    autoBadges: ['Desl. 0m', 'Crítico a 1,5m'],
    effects: {
      speedMode: 'zero',
      turnReminder: 'Paralisado: falha em FOR/DES; ataques a 1,5m são Críticos automáticos.',
    },
  },
  {
    id: 'dnd_petrificado',
    name: 'Petrificado (Petrified)',
    system: 'dnd5e_2024',
    category: 'combate',
    summary: 'Incapacitado, Desl. 0m, Resistência a todo dano, imune a veneno/doença e falha em FOR/DES.',
    autoBadges: ['Desl. 0m', 'Resist. Todo Dano'],
    effects: {
      speedMode: 'zero',
      turnReminder: 'Petrificado: Resistência a todo tipo de dano; imune a veneno e doença.',
    },
  },
  {
    id: 'dnd_surdo',
    name: 'Surdo (Deafened)',
    system: 'dnd5e_2024',
    category: 'sentidos',
    summary: 'Não ouve e falha automaticamente em testes que dependem de audição.',
    autoBadges: ['Falha Audição'],
    effects: {
      turnReminder: 'Surdo: falha automática em testes de Percepção auditiva.',
    },
  },
];

export const COC7E_CONDITIONS: ConditionDefinition[] = [
  {
    id: 'coc_ferimento_grave',
    name: 'Ferimento Grave (Major Wound)',
    system: 'coc_7e_ptbr',
    category: 'ferimento',
    summary: 'Dano único >= metade dos PV máx. Teste de CON para não ficar Inconsciente; requer medicina.',
    autoBadges: ['Teste CON', 'Risco Morrendo'],
    effects: {
      turnReminder: 'Ferimento Grave: se PV chegar a 0, entra imediatamente em estado Morrendo (teste CON toda rodada).',
    },
  },
  {
    id: 'coc_morrendo',
    name: 'Morrendo (Dying)',
    system: 'coc_7e_ptbr',
    category: 'ferimento',
    summary: 'Inconsciente com Ferimento Grave e 0 PV. Role Constituição a cada rodada ou morre.',
    autoBadges: ['CON/rodada', 'Inconsciente'],
    effects: {
      turnReminder: 'Morrendo: teste de CON no final de cada rodada — falha resulta em morte sem Primeiros Socorros.',
    },
  },
  {
    id: 'coc_insanidade_temp',
    name: 'Insanidade Temporária',
    system: 'coc_7e_ptbr',
    category: 'mental',
    summary: 'Perdeu 5+ SAN de uma vez e passou em INT. Surto de 1d10 rodadas + estado latente por 1d10 horas.',
    autoBadges: ['Surto 1d10 rod.'],
    effects: {
      turnReminder: 'Insanidade Temporária: qualquer perda adicional de SAN desencadeia novo Surto de Loucura.',
    },
  },
  {
    id: 'coc_insanidade_indef',
    name: 'Insanidade Indefinida',
    system: 'coc_7e_ptbr',
    category: 'mental',
    summary: 'Perdeu 1/5 ou mais da SAN no mesmo dia. Persiste até tratamento bem-sucedido.',
    autoBadges: ['Sanidade Frágil'],
    effects: {
      turnReminder: 'Insanidade Indefinida: qualquer nova perda de SAN ativa Surto de Loucura imediato.',
    },
  },
  {
    id: 'coc_fobia_mania',
    name: 'Fobia / Mania Ativa',
    system: 'coc_7e_ptbr',
    category: 'mental',
    summary: 'Exposto ao gatilho da fobia/mania: recebe 1 Dado de Penalidade em todas as ações.',
    autoBadges: ['1 Dado Penalidade'],
    effects: {
      penaltyDice: 1,
      turnReminder: 'Fobia/Mania Ativa: +1 Dado de Penalidade em testes enquanto exposto ao gatilho.',
    },
  },
  {
    id: 'coc_escuridao',
    name: 'Escuridão / Cego',
    system: 'coc_7e_ptbr',
    category: 'sentidos',
    summary: 'Recebe 1 Dado de Penalidade em ataques e testes dependentes de visão.',
    autoBadges: ['1 Dado Penalidade'],
    effects: { penaltyDice: 1 },
  },
  {
    id: 'coc_caido',
    name: 'Caído',
    system: 'coc_7e_ptbr',
    category: 'combate',
    summary: '1 Dado de Penalidade em ataques corpo a corpo; atacantes próximos têm 1 Dado de Bônus.',
    autoBadges: ['1 Dado Penal. CaC'],
    effects: {
      penaltyDice: 1,
      turnReminder: 'Caído: inimigos corpo a corpo atacam com 1 Dado de Bônus; tiros à distância contra você têm Penalidade.',
    },
  },
  {
    id: 'coc_envenenado',
    name: 'Envenenado / Embriagado',
    system: 'coc_7e_ptbr',
    category: 'metabolismo',
    summary: '1 Dado de Penalidade em testes físicos e de coordenação.',
    autoBadges: ['1 Dado Penalidade'],
    effects: { penaltyDice: 1 },
  },
  {
    id: 'coc_cobertura',
    name: 'Em Cobertura / Mirando',
    system: 'coc_7e_ptbr',
    category: 'buff',
    tone: 'buff',
    summary: '1 Dado de Bônus ao mirar por 1 rodada; cobertura impõe 1 Dado de Penalidade aos tiros inimigos.',
    autoBadges: ['1 Dado Bônus'],
    effects: { bonusDice: 1 },
  },
];

export const CPRED_CONDITIONS: ConditionDefinition[] = [
  {
    id: 'cp_seriously_wounded',
    name: 'Ferido Gravemente (Seriously Wounded)',
    system: 'cyberpunk_red',
    category: 'ferimento',
    summary: 'HP <= metade do máximo: -2 em TODAS as ações e testes.',
    autoBadges: ['-2 Todas Ações'],
    effects: {
      allActionsDelta: -2,
      allActionsNonStackingGroup: 'cp_wound',
      syncChecklistKeyword: 'ferido gravemente',
    },
  },
  {
    id: 'cp_mortally_wounded',
    name: 'Mortalmente Ferido (Mortally Wounded)',
    system: 'cyberpunk_red',
    category: 'ferimento',
    summary: 'HP < 1: -4 em TODAS as ações, -6 MOVE (mín. 1) e Death Save no início de cada turno.',
    autoBadges: ['-4 Todas Ações', '-6 MOVE', 'Death Save'],
    effects: {
      allActionsDelta: -4,
      allActionsNonStackingGroup: 'cp_wound',
      speedDelta: -6,
      turnReminder: 'Mortalmente Ferido: role Death Save (1d10 < BODY) no início de cada turno (+1 cumulativo por turno).',
      syncChecklistKeyword: 'mortalmente ferido',
    },
  },
  {
    id: 'cp_concussion',
    name: 'Lesão Crítica: Concussão',
    system: 'cyberpunk_red',
    category: 'ferimento',
    summary: '-2 em TODAS as ações (acumula com Ferido Gravemente).',
    autoBadges: ['-2 Todas Ações'],
    stacking: 'sum',
    effects: { allActionsDelta: -2 },
  },
  {
    id: 'cp_broken_leg',
    name: 'Lesão Crítica: Perna Quebrada',
    system: 'cyberpunk_red',
    category: 'ferimento',
    summary: '-4 em MOVE (mínimo 1).',
    autoBadges: ['-4 MOVE'],
    stacking: 'sum',
    effects: { speedDelta: -4 },
  },
  {
    id: 'cp_damaged_eye',
    name: 'Lesão Crítica: Olho Danificado',
    system: 'cyberpunk_red',
    category: 'ferimento',
    summary: '-4 em ataques à distância e testes de Percepção visual.',
    autoBadges: ['-4 Ataques Dist.'],
    stacking: 'sum',
    effects: {
      rangedAttackDelta: -4,
      turnReminder: 'Olho Danificado: -4 em ataques à distância e testes de Percepção que envolvem visão.',
    },
  },
  {
    id: 'cp_on_fire_mild',
    name: 'Em Chamas (Leve — 2 HP/turno)',
    system: 'cyberpunk_red',
    category: 'combate',
    summary: 'Sofre 2 de dano direto no HP no final do turno (ignora SP) até usar uma Ação para apagar.',
    autoBadges: ['-2 HP/turno'],
    effects: { turnReminder: 'Em Chamas (Leve): perde 2 HP direto no final do turno.' },
  },
  {
    id: 'cp_on_fire_deadly',
    name: 'Em Chamas (Intenso — 4 HP/turno)',
    system: 'cyberpunk_red',
    category: 'combate',
    summary: 'Sofre 4 de dano direto no HP no final do turno (ignora SP) até apagar.',
    autoBadges: ['-4 HP/turno'],
    effects: { turnReminder: 'Em Chamas (Intenso): perde 4 HP direto no final do turno.' },
  },
  {
    id: 'cp_blinded',
    name: 'Ofuscado / Flashbang',
    system: 'cyberpunk_red',
    category: 'sentidos',
    summary: '-4 em ações que dependem da visão (incl. ataques).',
    autoBadges: ['-4 Ataques'],
    effects: { attackDelta: -4 },
  },
  {
    id: 'cp_grappled',
    name: 'Agarrado (Grappled)',
    system: 'cyberpunk_red',
    category: 'movimento',
    summary: '-2 em todas as ações e não pode usar armas de duas mãos.',
    autoBadges: ['-2 Ações', 'Só 1 mão'],
    stacking: 'sum',
    effects: {
      allActionsDelta: -2,
      turnReminder: 'Agarrado: -2 em ações; não pode usar armas de 2 mãos.',
    },
  },
  {
    id: 'cp_prone',
    name: 'Caído (Prone)',
    system: 'cyberpunk_red',
    category: 'movimento',
    summary: 'Precisa usar uma Ação de Movimento para levantar; não pode usar MOVE até levantar.',
    autoBadges: ['Levantar = Ação'],
    effects: { turnReminder: 'Caído: gaste Ação de Movimento para se levantar.' },
  },
];

export const UNIVERSAL_CUSTOM_CONDITIONS: ConditionDefinition[] = [
  {
    id: 'gen_abalado',
    name: 'Abalado / Medo',
    system: 'universal',
    category: 'medo',
    summary: '-2 em todos os testes de perícia e ações.',
    autoBadges: ['-2 Testes'],
    effects: { allSkillsDelta: -2, allActionsDelta: -2 },
  },
  {
    id: 'gen_vulneravel',
    name: 'Vulnerável / Exposto',
    system: 'universal',
    category: 'combate',
    summary: '-2 na Defesa / CA.',
    autoBadges: ['-2 Defesa/CA'],
    effects: { defenseDelta: -2 },
  },
  {
    id: 'gen_desprevenido',
    name: 'Desprevenido',
    system: 'universal',
    category: 'combate',
    summary: '-5 na Defesa / CA.',
    autoBadges: ['-5 Defesa/CA'],
    effects: { defenseDelta: -5 },
  },
  {
    id: 'gen_caido',
    name: 'Caído',
    system: 'universal',
    category: 'movimento',
    summary: '-2 em ataques e movimento reduzido pela metade.',
    autoBadges: ['-2 Ataques', 'Desl. ÷2'],
    effects: { attackDelta: -2, speedMode: 'half' },
  },
  {
    id: 'gen_cego',
    name: 'Cego / Escuridão',
    system: 'universal',
    category: 'sentidos',
    summary: '-4 em ataques e testes visuais.',
    autoBadges: ['-4 Ataques'],
    effects: { attackDelta: -4 },
  },
  {
    id: 'gen_imovel',
    name: 'Imóvel / Preso',
    system: 'universal',
    category: 'movimento',
    summary: 'Deslocamento reduzido a 0.',
    autoBadges: ['Desl. 0'],
    effects: { speedMode: 'zero' },
  },
  {
    id: 'gen_envenenado',
    name: 'Envenenado / Ferido',
    system: 'universal',
    category: 'metabolismo',
    summary: '-2 em testes físicos e de combate.',
    autoBadges: ['-2 Físico/Ataque'],
    effects: { physicalSkillsDelta: -2, attackDelta: -2 },
  },
  {
    id: 'gen_inspirado',
    name: 'Inspirado / Focado',
    system: 'universal',
    category: 'buff',
    tone: 'buff',
    summary: '+2 em todos os testes e ataques.',
    autoBadges: ['+2 Testes/Ataques'],
    effects: { allSkillsDelta: 2, allActionsDelta: 2 },
  },
];

export function getOfficialConditionsForSystem(systemId: ConditionSystemId): ConditionDefinition[] {
  switch (systemId) {
    case 'tormenta20_jda':
      return TORMENTA20_CONDITIONS;
    case 'dnd5e_2024':
      return DND5E_CONDITIONS;
    case 'coc_7e_ptbr':
    case 'coc_1920s_6e':
      return COC7E_CONDITIONS;
    case 'cyberpunk_red':
      return CPRED_CONDITIONS;
    default:
      return UNIVERSAL_CUSTOM_CONDITIONS;
  }
}

export function customRuleToConditionDef(rule: CustomConditionRule): ConditionDefinition {
  const badges: string[] = [];
  const fmt = (n: number, suffix: string) => `${n > 0 ? '+' : ''}${n} ${suffix}`;
  if (rule.defenseDelta) badges.push(fmt(rule.defenseDelta, 'Def/CA'));
  if (rule.speedDelta) badges.push(fmt(rule.speedDelta, 'Desl.'));
  if (rule.allSkillsDelta) badges.push(fmt(rule.allSkillsDelta, 'Perícias'));
  if (rule.physicalSkillsDelta) badges.push(fmt(rule.physicalSkillsDelta, 'Físico'));
  if (rule.mentalSkillsDelta) badges.push(fmt(rule.mentalSkillsDelta, 'Mental'));
  if (rule.attackDelta) badges.push(fmt(rule.attackDelta, 'Ataques'));
  if (rule.allActionsDelta) badges.push(fmt(rule.allActionsDelta, 'Ações'));
  if (badges.length === 0) badges.push(rule.tone === 'buff' ? 'Buff' : 'Status');

  return {
    id: rule.id,
    name: rule.name,
    system: 'universal',
    category: rule.tone === 'buff' ? 'buff' : 'outro',
    tone: rule.tone,
    summary: rule.summary?.trim() || (badges.length > 0 ? badges.join(' · ') : 'Condição personalizada'),
    autoBadges: badges,
    stacking: 'sum',
    isCustom: true,
    effects: {
      defenseDelta: rule.defenseDelta || undefined,
      speedDelta: rule.speedDelta || undefined,
      allSkillsDelta: rule.allSkillsDelta || undefined,
      physicalSkillsDelta: rule.physicalSkillsDelta || undefined,
      mentalSkillsDelta: rule.mentalSkillsDelta || undefined,
      attackDelta: rule.attackDelta || undefined,
      allActionsDelta: rule.allActionsDelta || undefined,
      turnReminder: rule.turnReminder?.trim() || undefined,
    },
  };
}

export function getAllConditionsForSheet(
  systemId: ConditionSystemId,
  state: SheetConditionsState
): ConditionDefinition[] {
  const base = getOfficialConditionsForSystem(systemId);
  const custom = (state.customConditions || []).map(customRuleToConditionDef);
  return [...custom, ...base];
}

// -----------------------------------------------------------------------------
// State Serialization on blocks[0].conditionsJson (Zero extra Firestore blocks!)
// -----------------------------------------------------------------------------

function norm(s: string): string {
  return String(s || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function readSheetConditionsState(blocks: SheetBlock[]): SheetConditionsState {
  for (const b of blocks) {
    if (b.conditionsJson) {
      try {
        const parsed = JSON.parse(b.conditionsJson) as Partial<SheetConditionsState>;
        return {
          activeIds: Array.isArray(parsed.activeIds) ? parsed.activeIds.map(String) : [],
          exhaustionLevel: Math.max(0, Math.min(6, Math.floor(Number(parsed.exhaustionLevel) || 0))),
          customConditions: Array.isArray(parsed.customConditions) ? parsed.customConditions : [],
          appliedNumberDeltas:
            parsed.appliedNumberDeltas && typeof parsed.appliedNumberDeltas === 'object'
              ? parsed.appliedNumberDeltas
              : {},
          appliedBonusDeltas:
            parsed.appliedBonusDeltas && typeof parsed.appliedBonusDeltas === 'object'
              ? parsed.appliedBonusDeltas
              : {},
          savedSpeedText: typeof parsed.savedSpeedText === 'string' ? parsed.savedSpeedText : undefined,
          speedTextModified: Boolean(parsed.speedTextModified),
        };
      } catch {
        // Ignore malformed JSON
      }
    }
  }
  return {
    activeIds: [],
    exhaustionLevel: 0,
    customConditions: [],
    appliedNumberDeltas: {},
    appliedBonusDeltas: {},
  };
}

// -----------------------------------------------------------------------------
// Aggregate Net Modifier Computation (Respecting System Stacking Rules!)
// -----------------------------------------------------------------------------

function combineDelta(
  current: number,
  incoming: number,
  useNonStackingNegatives: boolean,
  forceSum = false
): number {
  if (!incoming) return current;
  if (forceSum || !useNonStackingNegatives) return current + incoming;
  // Tormenta 20 official rule: negative condition penalties on the same target don't stack (take worst)
  if (incoming < 0 && current < 0) return Math.min(current, incoming);
  if (incoming > 0 && current > 0) return Math.max(current, incoming);
  return current + incoming;
}

export function computeConditionSummary(
  systemId: ConditionSystemId,
  state: SheetConditionsState
): ComputedConditionSummary {
  const allDefs = getAllConditionsForSheet(systemId, state);
  const activeSet = new Set(state.activeIds || []);
  const activeConditions = allDefs.filter((c) => activeSet.has(c.id));
  const exhaustionLevel =
    systemId === 'dnd5e_2024'
      ? Math.max(0, Math.min(6, Math.floor(Number(state.exhaustionLevel) || 0)))
      : 0;

  const isT20 = systemId === 'tormenta20_jda';

  let defenseDelta = 0;
  let speedMode: 'normal' | 'zero' | 'half' | 'fixed_1_5' = 'normal';
  let speedDelta = 0;
  let allSkillsDelta = 0;
  let physicalSkillsDelta = 0;
  let mentalSkillsDelta = 0;
  let armorPenaltyDelta = 0;
  const specificSkillsDelta: Record<string, number> = {};
  let attackDelta = 0;
  let rangedAttackDelta = 0;
  let allActionsSum = 0;
  let cpWoundWorst = 0;
  let pmCostDelta = 0;

  let atkAdv = false;
  let atkDis = false;
  let chkAdv = false;
  let chkDis = false;
  let dexAdv = false;
  let dexDis = false;
  let strAdv = false;
  let strDis = false;
  let iniAdv = false;
  let iniDis = false;

  let penaltyDice = 0;
  let bonusDice = 0;
  const reminders: string[] = [];

  for (const cond of activeConditions) {
    const e = cond.effects;
    const forceSum = cond.stacking === 'sum' || Boolean(cond.isCustom);

    if (e.defenseDelta) {
      defenseDelta = combineDelta(defenseDelta, e.defenseDelta, isT20, forceSum);
    }
    if (e.speedMode) {
      // Priority: zero > fixed_1_5 > half > normal
      const rank = { normal: 0, half: 1, fixed_1_5: 2, zero: 3 };
      if (rank[e.speedMode] > rank[speedMode]) speedMode = e.speedMode;
    }
    if (e.speedDelta) {
      speedDelta = combineDelta(speedDelta, e.speedDelta, isT20, forceSum);
    }
    if (e.allSkillsDelta) {
      allSkillsDelta = combineDelta(allSkillsDelta, e.allSkillsDelta, isT20, forceSum);
    }
    if (e.physicalSkillsDelta) {
      physicalSkillsDelta = combineDelta(physicalSkillsDelta, e.physicalSkillsDelta, isT20, forceSum);
    }
    if (e.mentalSkillsDelta) {
      mentalSkillsDelta = combineDelta(mentalSkillsDelta, e.mentalSkillsDelta, isT20, forceSum);
    }
    if (e.armorPenaltyDelta) {
      armorPenaltyDelta = combineDelta(armorPenaltyDelta, e.armorPenaltyDelta, isT20, forceSum);
    }
    if (e.specificSkillsDelta) {
      for (const [skName, skDelta] of Object.entries(e.specificSkillsDelta)) {
        const key = norm(skName);
        specificSkillsDelta[key] = combineDelta(
          specificSkillsDelta[key] || 0,
          skDelta,
          isT20,
          forceSum
        );
      }
    }
    if (e.attackDelta) {
      attackDelta = combineDelta(attackDelta, e.attackDelta, isT20, forceSum);
    }
    if (e.rangedAttackDelta) {
      rangedAttackDelta += e.rangedAttackDelta;
    }
    if (e.allActionsDelta) {
      if (e.allActionsNonStackingGroup === 'cp_wound') {
        cpWoundWorst = Math.min(cpWoundWorst, e.allActionsDelta);
      } else {
        allActionsSum += e.allActionsDelta;
      }
    }
    if (e.pmCostDelta) {
      pmCostDelta = Math.max(pmCostDelta, e.pmCostDelta);
    }

    if (e.attackRollMode === 'advantage') atkAdv = true;
    if (e.attackRollMode === 'disadvantage') atkDis = true;
    if (e.checkRollMode === 'advantage') chkAdv = true;
    if (e.checkRollMode === 'disadvantage') chkDis = true;
    if (e.dexSaveMode === 'advantage') dexAdv = true;
    if (e.dexSaveMode === 'disadvantage') dexDis = true;
    if (e.strSaveMode === 'advantage') strAdv = true;
    if (e.strSaveMode === 'disadvantage') strDis = true;
    if (e.initiativeRollMode === 'advantage') iniAdv = true;
    if (e.initiativeRollMode === 'disadvantage') iniDis = true;

    if (e.penaltyDice) penaltyDice += e.penaltyDice;
    if (e.bonusDice) bonusDice += e.bonusDice;
    if (e.turnReminder) reminders.push(e.turnReminder);
  }

  // D&D 5e (2024) Exaustão: -2 * lvl on ALL d20 tests, -1.5m * lvl speed (level 6 = death!)
  if (exhaustionLevel > 0) {
    allSkillsDelta += -2 * exhaustionLevel;
    speedDelta += -1.5 * exhaustionLevel;
    if (exhaustionLevel >= 6) {
      reminders.unshift('Exaustão Nível 6 (Regras 2024): O personagem morre!');
    }
  }

  const allActionsDelta = cpWoundWorst + allActionsSum;

  const resolveMode = (adv: boolean, dis: boolean): 'normal' | 'advantage' | 'disadvantage' => {
    if (adv && dis) return 'normal'; // Official 5e cancellation rule
    if (adv) return 'advantage';
    if (dis) return 'disadvantage';
    return 'normal';
  };

  const attackRollMode = resolveMode(atkAdv, atkDis);
  const checkRollMode = resolveMode(chkAdv, chkDis);
  const dexSaveMode = resolveMode(dexAdv, dexDis);
  const strSaveMode = resolveMode(strAdv, strDis);
  const initiativeRollMode = resolveMode(iniAdv, iniDis);

  // Build concise summary chips for UI
  const activeEffectChips: string[] = [];
  if (defenseDelta !== 0) activeEffectChips.push(`Defesa/CA ${defenseDelta > 0 ? '+' : ''}${defenseDelta}`);
  if (speedMode === 'zero') activeEffectChips.push('Desl. 0m');
  else if (speedMode === 'fixed_1_5') activeEffectChips.push('Desl. 1,5m');
  else if (speedMode === 'half') activeEffectChips.push('Desl. ÷2');
  if (speedDelta !== 0 && speedMode !== 'zero') {
    activeEffectChips.push(
      systemId === 'cyberpunk_red'
        ? `MOVE ${speedDelta > 0 ? '+' : ''}${speedDelta}`
        : `Desl. ${speedDelta > 0 ? '+' : ''}${speedDelta}m`
    );
  }
  if (allSkillsDelta !== 0) activeEffectChips.push(`Perícias ${allSkillsDelta > 0 ? '+' : ''}${allSkillsDelta}`);
  if (physicalSkillsDelta !== 0) activeEffectChips.push(`Físico ${physicalSkillsDelta > 0 ? '+' : ''}${physicalSkillsDelta}`);
  if (mentalSkillsDelta !== 0) activeEffectChips.push(`Mental ${mentalSkillsDelta > 0 ? '+' : ''}${mentalSkillsDelta}`);
  if (armorPenaltyDelta !== 0) activeEffectChips.push(`Pen. Arm. ${armorPenaltyDelta}`);
  if (attackDelta !== 0) activeEffectChips.push(`Ataques ${attackDelta > 0 ? '+' : ''}${attackDelta}`);
  if (rangedAttackDelta !== 0) activeEffectChips.push(`Ataq. Dist. ${rangedAttackDelta}`);
  if (allActionsDelta !== 0) activeEffectChips.push(`Ações ${allActionsDelta > 0 ? '+' : ''}${allActionsDelta}`);
  if (pmCostDelta > 0) activeEffectChips.push(`+${pmCostDelta} PM`);
  if (attackRollMode === 'disadvantage') activeEffectChips.push('Desvant. Ataques');
  if (attackRollMode === 'advantage') activeEffectChips.push('Vant. Ataques');
  if (checkRollMode === 'disadvantage') activeEffectChips.push('Desvant. Testes');
  if (dexSaveMode === 'disadvantage') activeEffectChips.push('Desvant. Salv. DES');
  if (penaltyDice > bonusDice) activeEffectChips.push(`${penaltyDice - bonusDice} Dado(s) Penalidade`);
  if (bonusDice > penaltyDice) activeEffectChips.push(`${bonusDice - penaltyDice} Dado(s) Bônus`);

  return {
    activeConditions,
    exhaustionLevel,
    defenseDelta,
    speedMode,
    speedDelta,
    allSkillsDelta,
    physicalSkillsDelta,
    mentalSkillsDelta,
    armorPenaltyDelta,
    specificSkillsDelta,
    attackDelta,
    rangedAttackDelta,
    allActionsDelta,
    pmCostDelta,
    attackRollMode,
    checkRollMode,
    dexSaveMode,
    strSaveMode,
    initiativeRollMode,
    penaltyDice,
    bonusDice,
    reminders,
    activeEffectChips,
  };
}

// -----------------------------------------------------------------------------
// Reversible Application of Conditions Directly onto Sheet Blocks
// -----------------------------------------------------------------------------

function getSkillTargetBonusDelta(
  block: SheetBlock,
  systemId: ConditionSystemId,
  summary: ComputedConditionSummary
): number {
  const isT20 = systemId === 'tormenta20_jda';
  const secKey = norm(block.section || '');
  const labelKey = norm(block.label);
  const tagKey = norm(block.attrTag || '');

  const isSkillBlock =
    block.type === 'attribute' &&
    !block.boxOnly &&
    (secKey.includes('pericia') || secKey.includes('salvaguarda'));

  if (!isSkillBlock) return 0;

  let delta = 0;

  // 1. All-skills / exhaustion delta
  if (summary.allSkillsDelta !== 0) {
    delta = combineDelta(delta, summary.allSkillsDelta, isT20);
  }

  // 2. Physical vs Mental attribute-based skills (FOR/DES/CON vs INT/SAB/CAR)
  const isPhysical =
    tagKey.startsWith('for') ||
    tagKey.startsWith('des') ||
    tagKey.startsWith('con') ||
    tagKey.includes('for ·') ||
    tagKey.includes('des ·') ||
    tagKey.includes('con ·');
  const isMental =
    tagKey.startsWith('int') ||
    tagKey.startsWith('sab') ||
    tagKey.startsWith('car') ||
    tagKey.includes('int ·') ||
    tagKey.includes('sab ·') ||
    tagKey.includes('car ·');

  if (isPhysical && summary.physicalSkillsDelta !== 0) {
    delta = combineDelta(delta, summary.physicalSkillsDelta, isT20);
  }
  if (isMental && summary.mentalSkillsDelta !== 0) {
    delta = combineDelta(delta, summary.mentalSkillsDelta, isT20);
  }

  // 3. Armor penalty skills (Tormenta 20 Sobrecarregado: Acrobacia, Furtividade, Ladinagem)
  if (
    summary.armorPenaltyDelta !== 0 &&
    (tagKey.includes('pen. arm') ||
      labelKey === 'acrobacia' ||
      labelKey === 'furtividade' ||
      labelKey === 'ladinagem')
  ) {
    // Armor penalty stacks on top of other penalties in T20
    delta += summary.armorPenaltyDelta;
  }

  // 4. Specific named skills (Reflexos, Percepção, Iniciativa, etc.)
  const spec = summary.specificSkillsDelta[labelKey];
  if (spec) {
    delta = combineDelta(delta, spec, isT20);
  }

  return delta;
}

function findBlockByLabels(blocks: SheetBlock[], labels: string[]): SheetBlock | undefined {
  const keys = labels.map(norm);
  return blocks.find((b) => keys.includes(norm(b.label)));
}

function formatModifiedSpeedText(
  baseText: string,
  speedMode: 'normal' | 'zero' | 'half' | 'fixed_1_5',
  speedDelta: number,
  exhaustionLevel: number
): { text: string; modified: boolean } {
  if (speedMode === 'normal' && speedDelta === 0) {
    return { text: baseText, modified: false };
  }
  if (speedMode === 'zero') {
    return { text: '0m (Imóvel)', modified: true };
  }
  const mMatch = baseText.match(/(\d+(?:[.,]\d+)?)\s*m/i);
  if (mMatch) {
    const baseMeters = Number(mMatch[1].replace(',', '.'));
    if (Number.isFinite(baseMeters)) {
      let nextMeters = baseMeters;
      if (speedMode === 'fixed_1_5') nextMeters = 1.5;
      else if (speedMode === 'half') nextMeters = Math.floor((baseMeters / 2) / 1.5) * 1.5;
      if (speedDelta !== 0) nextMeters = Math.max(0, nextMeters + speedDelta);
      const formatted = Number.isInteger(nextMeters)
        ? `${nextMeters}m`
        : `${nextMeters.toFixed(1).replace('.', ',')}m`;
      const reason = exhaustionLevel > 0 ? `Exaustão ${exhaustionLevel}` : 'Condição';
      return { text: `${formatted} (${reason})`, modified: true };
    }
  }
  return {
    text: speedMode === 'half' ? `${baseText} (÷2)` : `${baseText} (${speedDelta}m)`,
    modified: true,
  };
}

/**
 * Applies the next `SheetConditionsState` cleanly and 100% reversibly onto `blocks`.
 * Restores previous deltas first, computes the new net deltas, updates Defense / Speed / Skills / Checklists,
 * saves state into `blocks[0].conditionsJson`, and runs `recalculateDerivedBars`.
 */
export function applyConditionsStateToBlocks(
  blocks: SheetBlock[],
  nextStateInput: Pick<SheetConditionsState, 'activeIds' | 'exhaustionLevel' | 'customConditions'>,
  systemId: ConditionSystemId
): SheetBlock[] {
  if (blocks.length === 0) return blocks;

  const prevState = readSheetConditionsState(blocks);
  const next = blocks.map((b) => ({
    ...b,
    checklistItems: b.checklistItems ? b.checklistItems.map((ci) => ({ ...ci })) : undefined,
    tableRows: b.tableRows ? b.tableRows.map((r) => [...r]) : undefined,
  }));

  // 1. Revert all previously applied numeric block deltas
  const prevNumDeltas = prevState.appliedNumberDeltas || {};
  for (const [blkId, appliedDelta] of Object.entries(prevNumDeltas)) {
    if (!appliedDelta) continue;
    const blk = next.find((b) => b.id === blkId);
    if (blk && typeof blk.value === 'number') {
      blk.value = Number((blk.value - appliedDelta).toFixed(2));
    }
  }

  // 2. Revert all previously applied skill/save `bonus` deltas
  const prevBonusDeltas = prevState.appliedBonusDeltas || {};
  for (const [blkId, appliedDelta] of Object.entries(prevBonusDeltas)) {
    if (!appliedDelta) continue;
    const blk = next.find((b) => b.id === blkId);
    if (blk) {
      blk.bonus = Number(((Number(blk.bonus) || 0) - appliedDelta).toFixed(2));
    }
  }

  // 3. Revert previously modified text speed block (e.g. D&D 5e Deslocamento)
  const speedTextBlock =
    systemId === 'dnd5e_2024'
      ? findBlockByLabels(next, ['Deslocamento'])
      : undefined;
  let baseSpeedText = speedTextBlock?.text || '';
  if (speedTextBlock && prevState.speedTextModified && typeof prevState.savedSpeedText === 'string') {
    speedTextBlock.text = prevState.savedSpeedText;
    baseSpeedText = prevState.savedSpeedText;
  }

  // 4. Compute new net summary
  const cleanState: SheetConditionsState = {
    activeIds: Array.from(new Set(nextStateInput.activeIds || [])),
    exhaustionLevel:
      systemId === 'dnd5e_2024'
        ? Math.max(0, Math.min(6, Math.floor(Number(nextStateInput.exhaustionLevel) || 0)))
        : 0,
    customConditions: nextStateInput.customConditions || prevState.customConditions || [],
  };

  const summary = computeConditionSummary(systemId, cleanState);
  const newNumberDeltas: Record<string, number> = {};
  const newBonusDeltas: Record<string, number> = {};

  // 5. Apply Defense / CA delta onto the appropriate feeder block (never fighting a valueFormula!)
  if (summary.defenseDelta !== 0) {
    let defBlock: SheetBlock | undefined;
    if (systemId === 'tormenta20_jda') {
      defBlock = findBlockByLabels(next, ['Outros Defesa']);
    } else if (systemId === 'dnd5e_2024') {
      defBlock = findBlockByLabels(next, ['CA', 'Classe de Armadura']);
    } else {
      defBlock = next.find(
        (b) =>
          b.type === 'attribute' &&
          !b.valueFormula &&
          (b.vttRole === 'ac' || norm(b.label) === 'defesa' || norm(b.label) === 'ca')
      );
    }
    if (defBlock && !defBlock.valueFormula) {
      defBlock.value = (Number(defBlock.value) || 0) + summary.defenseDelta;
      newNumberDeltas[defBlock.id] = summary.defenseDelta;
    }
  }

  // 6. Apply numeric Speed / MOVE delta (Tormenta 20 `Deslocamento (m)` or Cyberpunk RED `MOVE`)
  if (summary.speedMode !== 'normal' || summary.speedDelta !== 0) {
    if (systemId === 'tormenta20_jda') {
      const spdBlk = findBlockByLabels(next, ['Deslocamento (m)']);
      if (spdBlk && !spdBlk.valueFormula) {
        const baseSpd = Number(spdBlk.value) || 9;
        let targetSpd = baseSpd;
        if (summary.speedMode === 'zero') {
          targetSpd = 0;
        } else if (summary.speedMode === 'fixed_1_5') {
          targetSpd = Math.min(baseSpd, 1.5);
        } else if (summary.speedMode === 'half') {
          targetSpd = Math.floor((baseSpd / 2) / 1.5) * 1.5;
        }
        if (summary.speedMode !== 'zero' && summary.speedDelta !== 0) {
          targetSpd = Math.max(0, targetSpd + summary.speedDelta);
        }
        const delta = Number((targetSpd - baseSpd).toFixed(2));
        if (delta !== 0) {
          spdBlk.value = targetSpd;
          newNumberDeltas[spdBlk.id] = delta;
        }
      }
    } else if (systemId === 'cyberpunk_red') {
      const moveBlk = findBlockByLabels(next, ['MOVE']);
      if (moveBlk && !moveBlk.valueFormula) {
        const baseMove = Number(moveBlk.value) || 6;
        const targetMove =
          summary.speedMode === 'zero'
            ? 0
            : Math.max(1, baseMove + summary.speedDelta);
        const delta = targetMove - baseMove;
        if (delta !== 0) {
          moveBlk.value = targetMove;
          newNumberDeltas[moveBlk.id] = delta;
        }
      }
    } else if (systemId === 'custom') {
      const spdBlk = next.find(
        (b) =>
          b.type === 'attribute' &&
          !b.valueFormula &&
          b.boxMode !== 'text' &&
          (norm(b.label).includes('deslocamento') || norm(b.label) === 'move')
      );
      if (spdBlk) {
        const baseSpd = Number(spdBlk.value) || 0;
        let targetSpd = baseSpd;
        if (summary.speedMode === 'zero') targetSpd = 0;
        else if (summary.speedMode === 'half') targetSpd = Math.floor(baseSpd / 2);
        if (summary.speedMode !== 'zero' && summary.speedDelta !== 0) {
          targetSpd = Math.max(0, targetSpd + summary.speedDelta);
        }
        const delta = Number((targetSpd - baseSpd).toFixed(2));
        if (delta !== 0) {
          spdBlk.value = targetSpd;
          newNumberDeltas[spdBlk.id] = delta;
        }
      }
    }
  }

  // 7. Apply text Speed modification (D&D 5e Deslocamento)
  let savedSpeedText: string | undefined;
  let speedTextModified = false;
  if (speedTextBlock && speedTextBlock.boxMode === 'text') {
    const res = formatModifiedSpeedText(
      baseSpeedText,
      summary.speedMode,
      summary.speedDelta,
      summary.exhaustionLevel
    );
    if (res.modified) {
      savedSpeedText = baseSpeedText;
      speedTextModified = true;
      speedTextBlock.text = res.text;
    }
  }

  // 8. Apply Skill & Saving Throw bonus deltas directly onto each skill's `bonus` (`{outros}`)
  for (const blk of next) {
    const skDelta = getSkillTargetBonusDelta(blk, systemId, summary);
    if (skDelta !== 0) {
      blk.bonus = Number(((Number(blk.bonus) || 0) + skDelta).toFixed(2));
      newBonusDeltas[blk.id] = skDelta;
    }
  }

  // 9. Sync Cyberpunk RED `Condições & Lesões` checklist checkboxes if present
  if (systemId === 'cyberpunk_red') {
    const condChecklist = next.find(
      (b) => b.type === 'checklist' && norm(b.label).includes('condicoes')
    );
    if (condChecklist?.checklistItems) {
      const hasSW = cleanState.activeIds.includes('cp_seriously_wounded');
      const hasMW = cleanState.activeIds.includes('cp_mortally_wounded');
      for (const item of condChecklist.checklistItems) {
        const k = norm(item.label);
        if (k.includes('ferido gravemente')) item.checked = hasSW;
        else if (k.includes('mortalmente ferido')) item.checked = hasMW;
      }
    }
  }

  // 10. Persist conditions state on blocks[0] (clearing any stale copies on other blocks)
  for (const blk of next) {
    if (blk.conditionsJson) delete blk.conditionsJson;
  }
  const finalState: SheetConditionsState = {
    activeIds: cleanState.activeIds,
    exhaustionLevel: cleanState.exhaustionLevel,
    customConditions: cleanState.customConditions,
    appliedNumberDeltas: newNumberDeltas,
    appliedBonusDeltas: newBonusDeltas,
    savedSpeedText,
    speedTextModified,
  };
  next[0].conditionsJson = JSON.stringify(finalState);

  return recalculateDerivedBars(next);
}

// -----------------------------------------------------------------------------
// Live Roll Automation (Modifies formulas & labels when rolling from the sheet!)
// -----------------------------------------------------------------------------

function applyD20RollMode(formula: string, mode: 'normal' | 'advantage' | 'disadvantage'): string {
  if (mode === 'normal') return formula;
  const replacement = mode === 'advantage' ? '2d20kh1' : '2d20kl1';
  // Replace leading or standalone `1d20` (avoid replacing already-advantaged `2d20kh1`)
  if (/\b1?d20\b(?![kdl])/i.test(formula)) {
    return formula.replace(/\b1?d20\b(?![kdl])/i, replacement);
  }
  return formula;
}

export function applyConditionsToRoll(params: {
  systemId: ConditionSystemId;
  blocks: SheetBlock[];
  label: string;
  formula: string;
  rollKind: ConditionRollKind;
  blockSection?: string;
}): { formula: string; label: string } {
  const state = readSheetConditionsState(params.blocks);
  if ((state.activeIds || []).length === 0 && !(state.exhaustionLevel && state.exhaustionLevel > 0)) {
    return { formula: params.formula, label: params.label };
  }

  // Never alter damage rolls or Death Save rolls
  if (params.rollKind === 'damage') {
    return { formula: params.formula, label: params.label };
  }
  const labelKey = norm(params.label);
  if (labelKey.includes('death save') || labelKey.includes('dano')) {
    return { formula: params.formula, label: params.label };
  }

  const summary = computeConditionSummary(params.systemId, state);
  let nextFormula = params.formula.trim();
  const notes: string[] = [];

  // --- Tormenta 20 (JdA) ---
  if (params.systemId === 'tormenta20_jda') {
    if (params.rollKind === 'attack') {
      // Check if formula references {Luta} or {Pontaria} which ALREADY carries physical/allSkills delta!
      const usesLutaOrPont = /\{(luta|pontaria)\}/i.test(nextFormula);
      const alreadyBaked = usesLutaOrPont
        ? Math.min(0, summary.allSkillsDelta, summary.physicalSkillsDelta)
        : 0;
      const desiredAtk = Math.min(0, summary.attackDelta, alreadyBaked);
      const extraAtk = desiredAtk - alreadyBaked;
      if (extraAtk !== 0) {
        nextFormula = `${nextFormula} ${extraAtk > 0 ? '+' : '-'} ${Math.abs(extraAtk)}`;
        notes.push(`Ataque ${extraAtk}`);
      }
      // Also support positive custom attack buffs
      if (summary.attackDelta > 0) {
        nextFormula = `${nextFormula} + ${summary.attackDelta}`;
        notes.push(`Ataque +${summary.attackDelta}`);
      }
      if (usesLutaOrPont && alreadyBaked !== 0) {
        notes.push(`Condição ${alreadyBaked} já na perícia`);
      }
    } else if (params.rollKind === 'attribute') {
      const isPhys =
        labelKey === 'forca' || labelKey === 'destreza' || labelKey === 'constituicao';
      const isMent =
        labelKey === 'inteligencia' || labelKey === 'sabedoria' || labelKey === 'carisma';
      const delta = isPhys
        ? summary.physicalSkillsDelta
        : isMent
          ? summary.mentalSkillsDelta
          : 0;
      if (delta !== 0) {
        nextFormula = `${nextFormula} ${delta > 0 ? '+' : '-'} ${Math.abs(delta)}`;
        notes.push(`Condição ${delta > 0 ? '+' : ''}${delta}`);
      }
    }
    if (summary.allActionsDelta !== 0) {
      nextFormula = `${nextFormula} ${summary.allActionsDelta > 0 ? '+' : '-'} ${Math.abs(summary.allActionsDelta)}`;
      notes.push(`Ações ${summary.allActionsDelta > 0 ? '+' : ''}${summary.allActionsDelta}`);
    }
  }

  // --- D&D 5e (2024) ---
  if (params.systemId === 'dnd5e_2024') {
    const exhPen = summary.exhaustionLevel > 0 ? -2 * summary.exhaustionLevel : 0;
    // Skills & Saves already have Exaustão baked into `block.bonus`!
    // Attacks, Initiative & raw Attributes need it added on roll.
    if (
      exhPen !== 0 &&
      (params.rollKind === 'attack' ||
        params.rollKind === 'initiative' ||
        params.rollKind === 'attribute')
    ) {
      nextFormula = `${nextFormula} - ${Math.abs(exhPen)}`;
      notes.push(`Exaustão ${exhPen}`);
    }

    if (params.rollKind === 'attack' && summary.attackDelta !== 0) {
      nextFormula = `${nextFormula} ${summary.attackDelta > 0 ? '+' : '-'} ${Math.abs(summary.attackDelta)}`;
      notes.push(`Ataque ${summary.attackDelta > 0 ? '+' : ''}${summary.attackDelta}`);
    }
    if (summary.allActionsDelta !== 0) {
      nextFormula = `${nextFormula} ${summary.allActionsDelta > 0 ? '+' : '-'} ${Math.abs(summary.allActionsDelta)}`;
      notes.push(`Ações ${summary.allActionsDelta > 0 ? '+' : ''}${summary.allActionsDelta}`);
    }

    let rollMode: 'normal' | 'advantage' | 'disadvantage' = 'normal';
    if (params.rollKind === 'attack') rollMode = summary.attackRollMode;
    else if (params.rollKind === 'initiative') rollMode = summary.initiativeRollMode;
    else if (params.rollKind === 'save') {
      if (labelKey.includes('destreza')) rollMode = summary.dexSaveMode;
      else if (labelKey.includes('forca')) rollMode = summary.strSaveMode;
    } else if (params.rollKind === 'skill' || params.rollKind === 'attribute') {
      rollMode = summary.checkRollMode;
    }

    if (rollMode !== 'normal') {
      nextFormula = applyD20RollMode(nextFormula, rollMode);
      notes.push(rollMode === 'advantage' ? 'Vantagem' : 'Desvantagem');
    }
  }

  // --- Chamado de Cthulhu 7e / 6e ---
  if (params.systemId === 'coc_7e_ptbr' || params.systemId === 'coc_1920s_6e') {
    const netDice = summary.bonusDice - summary.penaltyDice;
    if (netDice < 0) notes.push(`${Math.abs(netDice)} Dado(s) Penalidade`);
    else if (netDice > 0) notes.push(`${netDice} Dado(s) Bônus`);
  }

  // --- Cyberpunk RED ---
  if (params.systemId === 'cyberpunk_red') {
    let mod = summary.allActionsDelta;
    if (params.rollKind === 'attack') {
      mod += summary.attackDelta;
      if (summary.rangedAttackDelta !== 0) {
        mod += summary.rangedAttackDelta;
      }
    }
    if (mod !== 0) {
      nextFormula = `${nextFormula} ${mod > 0 ? '+' : '-'} ${Math.abs(mod)}`;
      notes.push(`Condições ${mod > 0 ? '+' : ''}${mod}`);
    }
  }

  // --- Custom / Sistema Livre ---
  if (params.systemId === 'custom') {
    let mod = summary.allActionsDelta;
    if (params.rollKind === 'attack') mod += summary.attackDelta;
    if (mod !== 0) {
      nextFormula = `${nextFormula} ${mod > 0 ? '+' : '-'} ${Math.abs(mod)}`;
      notes.push(`Condições ${mod > 0 ? '+' : ''}${mod}`);
    }
  }

  if (notes.length === 0 && summary.activeConditions.length > 0 && params.rollKind === 'attack') {
    const activeNames = summary.activeConditions.slice(0, 2).map((c) => c.name);
    if (activeNames.length > 0) {
      return { formula: nextFormula, label: params.label };
    }
  }

  const nextLabel = notes.length > 0 ? `${params.label} [${notes.join(' · ')}]` : params.label;
  return { formula: nextFormula, label: nextLabel };
}
