import type { SheetBlock } from '../types/vtt';
import { recalculateDerivedBars } from './sheetIntelligence';

import { COC7E_ATTRS, COC7E_SKILLS } from './coc7eRules';

export type OfficialSystemId =
  | 'dnd5e_2024'
  | 'tormenta20_jda'
  | 'coc_7e_ptbr'
  | 'coc_1920s_6e'
  | 'cyberpunk_red';

export interface OfficialSystemTemplateMeta {
  id: OfficialSystemId;
  name: string;
  shortName: string;
  editionLabel: string;
  description: string;
  baseDie: string;
  highlights: string[];
  accentColor: string;
}

export const OFFICIAL_SYSTEM_TEMPLATES: OfficialSystemTemplateMeta[] = [
  {
    id: 'dnd5e_2024',
    name: 'D&D 5e (Regras 2024)',
    shortName: 'D&D 5e (2024)',
    editionLabel: 'd20 · Regras 2024 v2',
    description:
      'Automação completa 2024: 12 classes com level up 1–20, 10 espécies, 16 origens (+2/+1), espaços de magia automáticos, PV por dado de vida e criador Homebrew.',
    baseDie: '1d20',
    highlights: [
      '12 Classes, 10 Espécies & 16 Origens (2024)',
      'Level Up 1–20 automático (PV, Magias & Traços)',
      'Criador Homebrew integrado para Classe/Espécie/Origem',
    ],
    accentColor: '#b91c1c',
  },
  {
    id: 'tormenta20_jda',
    name: 'Tormenta 20 (Jogo do Ano)',
    shortName: 'Tormenta 20 (JdA)',
    editionLabel: 'd20 · Jogo do Ano v2',
    description:
      'Automação completa JdA: 18 raças, 35 origens com escolha de 2 benefícios, 14 classes com level up 1–20, 20 divindades, PV/PM com multiclasse, 32 perícias e criador Homebrew.',
    baseDie: '1d20',
    highlights: [
      '18 Raças, 35 Origens, 14 Classes & 20 Divindades',
      'Level Up 1–20 automático (PV, PM, Poderes & Círculos)',
      'Criador Homebrew integrado para Classe/Raça/Origem',
    ],
    accentColor: '#d97706',
  },
  {
    id: 'coc_7e_ptbr',
    name: 'Chamado de Cthulhu (7ª Edição)',
    shortName: 'Cthulhu 7ª Ed.',
    editionLabel: 'd100 · 7ª Ed. PT-BR v2',
    description:
      'Automação completa 7e: 28 ocupações (1920s & Moderna), atributos 0–100, modificadores de idade, MOV/DX/Corpo automáticos, finanças por Nível de Crédito, 53 perícias com Fase de Desenvolvimento e criador Homebrew.',
    baseDie: '1d100',
    highlights: [
      '28 Ocupações oficiais (1920s & Moderna) + Homebrew',
      'Idade, MOV, Dano Extra, Corpo & Finanças automáticos',
      '53 Perícias marcáveis + Fase de Desenvolvimento 1d100',
    ],
    accentColor: '#059669',
  },
  {
    id: 'cyberpunk_red',
    name: 'Cyberpunk RED',
    shortName: 'Cyberpunk RED',
    editionLabel: 'd10 · Night City v2',
    description:
      'Automação completa RED: 10 Roles oficiais (Rank 1–10) com custo de IP, bônus automático de Moto (Nomad), gerador Lifepath (13 tabelas), Humanidade/EMP ligados a Cyberware, 74 perícias e criador Homebrew.',
    baseDie: '1d10',
    highlights: [
      '10 Roles oficiais (Rank 1–10) + Criador Homebrew',
      'Custo IP automático, Gerador Lifepath & Moto (Nomad)',
      'HP, Death Save, Humanidade/Cyberware & 74 Perícias',
    ],
    accentColor: '#ef4444',
  },
];

function makeId(prefix: string, idx: number): string {
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}_${idx}_${rand}`;
}

function buildDnD5e2024Blocks(): SheetBlock[] {
  let seq = 1;
  const id = (p: string) => makeId(p, seq++);

  const blocks: SheetBlock[] = [
    // --- Identidade ---
    {
      id: id('dnd_lvl'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Nível',
      value: 1,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#b91c1c',
    },
    {
      id: id('dnd_prof'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Bônus de Proficiência',
      value: 2,
      valueFormula: 'ceil({Nível} / 4) + 1',
      formula: '1d20 + {Bônus de Proficiência}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#b91c1c',
    },
    {
      id: id('dnd_xp'),
      type: 'attribute',
      section: 'Identidade',
      label: 'XP',
      value: 0,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('dnd_spd'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Deslocamento',
      text: '9m (30 ft.)',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
    },
    {
      id: id('dnd_cls'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Classe',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
    {
      id: id('dnd_sub'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Subclasse',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
    {
      id: id('dnd_spc'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Espécie',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
    {
      id: id('dnd_bg'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Antecedente',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
    {
      id: id('dnd_aln'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Tendência',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
    {
      id: id('dnd_siz'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Tamanho',
      text: 'Médio',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },

    // --- Vitalidade & Combate ---
    {
      id: id('dnd_hp'),
      type: 'bar',
      section: 'Vitalidade & Combate',
      label: 'Pontos de Vida (PV)',
      vttRole: 'hp',
      current: 10,
      max: 10,
      barColor: '#dc2626',
    },
    {
      id: id('dnd_hp_bonus'),
      type: 'attribute',
      section: 'Vitalidade & Combate',
      label: 'Bônus PV/Nível',
      value: 0,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#dc2626',
    },
    {
      id: id('dnd_thp'),
      type: 'attribute',
      section: 'Vitalidade & Combate',
      label: 'PV Temporários',
      value: 0,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#0284c7',
    },
    {
      id: id('dnd_ac'),
      type: 'attribute',
      section: 'Vitalidade & Combate',
      label: 'CA',
      vttRole: 'ac',
      value: 10,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#d97706',
    },
    {
      id: id('dnd_init'),
      type: 'attribute',
      section: 'Vitalidade & Combate',
      label: 'Iniciativa',
      vttRole: 'initiative',
      value: 0,
      valueFormula: '{Mod. Destreza}',
      formula: '1d20 + {Iniciativa}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#059669',
    },
    {
      id: id('dnd_pp'),
      type: 'attribute',
      section: 'Vitalidade & Combate',
      label: 'Percepção Passiva',
      value: 10,
      valueFormula: '10 + {Percepção}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('dnd_hd'),
      type: 'counter',
      section: 'Vitalidade & Combate',
      label: 'Dados de Vida (1d8)',
      count: 1,
      maxCount: 1,
    },
    {
      id: id('dnd_ds'),
      type: 'checklist',
      section: 'Vitalidade & Combate',
      label: 'Estado & Testes contra a Morte',
      checklistItems: [
        { id: id('chk'), label: 'Escudo Equipado', checked: false },
        { id: id('chk'), label: 'Inspiração Heroica', checked: false },
        { id: id('chk'), label: 'Morte — Sucesso 1', checked: false },
        { id: id('chk'), label: 'Morte — Sucesso 2', checked: false },
        { id: id('chk'), label: 'Morte — Sucesso 3', checked: false },
        { id: id('chk'), label: 'Morte — Falha 1', checked: false },
        { id: id('chk'), label: 'Morte — Falha 2', checked: false },
        { id: id('chk'), label: 'Morte — Falha 3', checked: false },
      ],
    },
  ];

  // --- 6 Scores & 6 Auto Modifiers ---
  const dndAttrs: Array<{ name: string; abbr: string }> = [
    { name: 'Força', abbr: 'FOR' },
    { name: 'Destreza', abbr: 'DES' },
    { name: 'Constituição', abbr: 'CON' },
    { name: 'Inteligência', abbr: 'INT' },
    { name: 'Sabedoria', abbr: 'SAB' },
    { name: 'Carisma', abbr: 'CAR' },
  ];

  for (const attr of dndAttrs) {
    blocks.push({
      id: id('dnd_score'),
      type: 'attribute',
      section: 'Atributos',
      label: attr.name,
      value: 10,
      diceType: '1d20',
      formula: `1d20 + {Mod. ${attr.name}}`,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
      boxBorderColor: '#d97706',
    });
  }

  for (const attr of dndAttrs) {
    blocks.push({
      id: id('dnd_mod'),
      type: 'attribute',
      section: 'Atributos',
      label: `Mod. ${attr.name}`,
      value: 0,
      valueFormula: `floor(({${attr.name}} - 10) / 2)`,
      diceType: '1d20',
      formula: `1d20 + {Mod. ${attr.name}}`,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
    });
  }

  // --- 6 Saving Throws ---
  for (const attr of dndAttrs) {
    const saveLabel = `Salvaguarda ${attr.name}`;
    blocks.push({
      id: id('dnd_save'),
      type: 'attribute',
      section: 'Salvaguardas',
      label: saveLabel,
      value: 0,
      bonus: 0,
      marked: false,
      attrTag: attr.abbr,
      diceType: '1d20',
      valueFormula: `{Mod. ${attr.name}} + if({marcado} = 1, {Bônus de Proficiência}, 0) + {outros}`,
      formula: `1d20 + {${saveLabel}}`,
    });
  }

  // --- 18 Skills ---
  const dndSkills: Array<{ name: string; attr: string; abbr: string }> = [
    { name: 'Acrobacia', attr: 'Destreza', abbr: 'DES' },
    { name: 'Adestrar Animais', attr: 'Sabedoria', abbr: 'SAB' },
    { name: 'Arcanismo', attr: 'Inteligência', abbr: 'INT' },
    { name: 'Atletismo', attr: 'Força', abbr: 'FOR' },
    { name: 'Atuação', attr: 'Carisma', abbr: 'CAR' },
    { name: 'Enganação', attr: 'Carisma', abbr: 'CAR' },
    { name: 'Furtividade', attr: 'Destreza', abbr: 'DES' },
    { name: 'História', attr: 'Inteligência', abbr: 'INT' },
    { name: 'Intimidação', attr: 'Carisma', abbr: 'CAR' },
    { name: 'Intuição', attr: 'Sabedoria', abbr: 'SAB' },
    { name: 'Investigação', attr: 'Inteligência', abbr: 'INT' },
    { name: 'Medicina', attr: 'Sabedoria', abbr: 'SAB' },
    { name: 'Natureza', attr: 'Inteligência', abbr: 'INT' },
    { name: 'Percepção', attr: 'Sabedoria', abbr: 'SAB' },
    { name: 'Persuasão', attr: 'Carisma', abbr: 'CAR' },
    { name: 'Prestidigitação', attr: 'Destreza', abbr: 'DES' },
    { name: 'Religião', attr: 'Inteligência', abbr: 'INT' },
    { name: 'Sobrevivência', attr: 'Sabedoria', abbr: 'SAB' },
  ];

  for (const sk of dndSkills) {
    blocks.push({
      id: id('dnd_sk'),
      type: 'attribute',
      section: 'Perícias',
      label: sk.name,
      value: 0,
      bonus: 0,
      marked: false,
      attrTag: sk.abbr,
      diceType: '1d20',
      valueFormula: `{Mod. ${sk.attr}} + if({marcado} = 1, {Bônus de Proficiência}, 0) + {outros}`,
      formula: `1d20 + {${sk.name}}`,
    });
  }

  // --- Combate ---
  blocks.push(
    {
      id: id('dnd_unarmed'),
      type: 'item',
      section: 'Combate',
      label: 'Ataque Desarmado',
      formula: '1d20 + {Mod. Força} + {Bônus de Proficiência}',
      damageFormula: '1 + {Mod. Força}',
      damageLabel: 'Concussão',
      text: 'Golpe corpo a corpo padrão (1 + Mod. Força de dano contundente).',
    },
    {
      id: id('dnd_atk_tbl'),
      type: 'table',
      section: 'Combate',
      label: 'Ataques & Armas',
      tableHeaders: ['Arma', 'Ataque', 'Dano', 'Notas'],
      tableRows: [
        ['Espada Longa', '1d20 + {Mod. Força} + {Bônus de Proficiência}', '1d8 + {Mod. Força}', 'Cortante · Versátil (1d10)'],
      ],
    },
    {
      id: id('dnd_arm_chk'),
      type: 'checklist',
      section: 'Combate',
      label: 'Treinamento em Armaduras',
      checklistItems: [
        { id: id('chk'), label: 'Armaduras Leves', checked: false },
        { id: id('chk'), label: 'Armaduras Médias', checked: false },
        { id: id('chk'), label: 'Armaduras Pesadas', checked: false },
        { id: id('chk'), label: 'Escudos', checked: false },
      ],
    },
    {
      id: id('dnd_profs'),
      type: 'text',
      section: 'Combate',
      label: 'Proficiências & Idiomas',
      text: 'Armas: \nFerramentas: \nIdiomas: Comum',
    }
  );

  // --- Magias ---
  blocks.push(
    {
      id: id('dnd_sp_ab'),
      type: 'attribute',
      section: 'Magias',
      label: 'Atributo de Conjuração',
      text: 'INT',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
      boxBorderColor: '#7c3aed',
    },
    {
      id: id('dnd_sp_mod'),
      type: 'attribute',
      section: 'Magias',
      label: 'Mod. de Conjuração',
      value: 0,
      valueFormula:
        'if {Atributo de Conjuração} = "INT" then {Mod. Inteligência} else if {Atributo de Conjuração} = "SAB" then {Mod. Sabedoria} else if {Atributo de Conjuração} = "WIS" then {Mod. Sabedoria} else if {Atributo de Conjuração} = "CAR" then {Mod. Carisma} else if {Atributo de Conjuração} = "CHA" then {Mod. Carisma} else 0',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('dnd_sp_dc'),
      type: 'attribute',
      section: 'Magias',
      label: 'CD de Magia',
      value: 10,
      valueFormula: '8 + {Bônus de Proficiência} + {Mod. de Conjuração}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#7c3aed',
    },
    {
      id: id('dnd_sp_atk'),
      type: 'attribute',
      section: 'Magias',
      label: 'Ataque Mágico',
      value: 2,
      valueFormula: '{Bônus de Proficiência} + {Mod. de Conjuração}',
      formula: '1d20 + {Ataque Mágico}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#7c3aed',
    },
    {
      id: id('dnd_slots'),
      type: 'table',
      section: 'Magias',
      label: 'Espaços de Magia',
      tableHeaders: ['Círculo', 'Espaços (Rest/Total)'],
      tableRows: [
        ['1º Círculo', '0/0'],
        ['2º Círculo', '0/0'],
        ['3º Círculo', '0/0'],
        ['4º Círculo', '0/0'],
        ['5º Círculo', '0/0'],
        ['6º Círculo', '0/0'],
        ['7º Círculo', '0/0'],
        ['8º Círculo', '0/0'],
        ['9º Círculo', '0/0'],
      ],
    },
    {
      id: id('dnd_spells'),
      type: 'table',
      section: 'Magias',
      label: 'Magias Preparadas',
      tableHeaders: ['Círculo', 'Magia', 'Rolagem / Dano', 'Notas'],
      tableRows: [['Truque', 'Raio de Fogo', '1d20 + {Ataque Mágico}', 'Dano 1d10 fogo · 36m']],
    }
  );

  // --- Inventário & História ---
  blocks.push(
    {
      id: id('dnd_coins'),
      type: 'table',
      section: 'Inventário & História',
      label: 'Moedas',
      tableHeaders: ['Moeda', 'Quantidade'],
      tableRows: [
        ['PC (Cobre)', '0'],
        ['PP (Prata)', '0'],
        ['PE (Electro)', '0'],
        ['PO (Ouro)', '0'],
        ['PL (Platina)', '0'],
      ],
    },
    {
      id: id('dnd_attune'),
      type: 'checklist',
      section: 'Inventário & História',
      label: 'Itens Sintonizados (Máx. 3)',
      checklistItems: [
        { id: id('chk'), label: 'Slot de Sintonização 1', checked: false },
        { id: id('chk'), label: 'Slot de Sintonização 2', checked: false },
        { id: id('chk'), label: 'Slot de Sintonização 3', checked: false },
      ],
    },
    {
      id: id('dnd_gear'),
      type: 'table',
      section: 'Inventário & História',
      label: 'Equipamento',
      tableHeaders: ['Item', 'Qtd', 'Peso', 'Notas'],
      tableRows: [['Mochila de Aventureiro', '1', '2 kg', '']],
    },
    {
      id: id('dnd_feats'),
      type: 'text',
      section: 'Inventário & História',
      label: 'Características de Classe, Espécie & Talentos',
      text: '',
    },
    {
      id: id('dnd_bio'),
      type: 'text',
      section: 'Inventário & História',
      label: 'Aparência, Personalidade & História',
      text: '',
    }
  );

  return recalculateDerivedBars(blocks);
}

function buildTormenta20JdABlocks(): SheetBlock[] {
  let seq = 1;
  const id = (p: string) => makeId(p, seq++);

  const blocks: SheetBlock[] = [
    // --- Identidade ---
    {
      id: id('t20_lvl'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Nível',
      value: 1,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#d97706',
    },
    {
      id: id('t20_half'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Metade do Nível',
      value: 0,
      valueFormula: 'floor({Nível} / 2)',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('t20_trn'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Bônus de Treinamento',
      value: 2,
      valueFormula: 'if {Nível} >= 15 then 6 else if {Nível} >= 7 then 4 else 2',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#d97706',
    },
    {
      id: id('t20_siz'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Tamanho',
      text: 'Médio',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
    },
    {
      id: id('t20_cls'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Classe',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
    },
    {
      id: id('t20_rac'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Raça',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
    },
    {
      id: id('t20_ori'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Origem',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
    },
    {
      id: id('t20_div'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Divindade',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
    },

    // --- Vitalidade & Combate ---
    {
      id: id('t20_pv'),
      type: 'bar',
      section: 'Vitalidade & Combate',
      label: 'Pontos de Vida (PV)',
      vttRole: 'hp',
      current: 10,
      max: 10,
      barColor: '#dc2626',
      maxFormula:
        '{Vida e Mana.PV Inicial Classe 1} + ({Vida e Mana.PV por Nível Classe 1} * max(0, {Vida e Mana.Nível Classe 1} - 1)) + {Vida e Mana.PV Extra} + ({Vida e Mana.PV Extra por Nível} * {Nível}) + ({Vida e Mana.PV por Nível Classe 2} * {Vida e Mana.Nível Classe 2}) + ({Vida e Mana.PV por Nível Classe 3} * {Vida e Mana.Nível Classe 3}) + ({Vida e Mana.PV por Nível Classe 4} * {Vida e Mana.Nível Classe 4}) + ({Constituição} * {Nível})',
      derivedHint: 'Calculado pela tabela Vida e Mana + Constituição × Nível',
    },
    {
      id: id('t20_pm'),
      type: 'bar',
      section: 'Vitalidade & Combate',
      label: 'Pontos de Mana (PM)',
      vttRole: 'mana',
      current: 3,
      max: 3,
      barColor: '#2563eb',
      maxFormula:
        '({Vida e Mana.PM por Nível Classe 1} * {Vida e Mana.Nível Classe 1}) + {Vida e Mana.PM Extra} + ({Vida e Mana.PM Extra por Nível} * {Nível}) + ({Vida e Mana.PM por Nível Classe 2} * {Vida e Mana.Nível Classe 2}) + ({Vida e Mana.PM por Nível Classe 3} * {Vida e Mana.Nível Classe 3}) + ({Vida e Mana.PM por Nível Classe 4} * {Vida e Mana.Nível Classe 4})',
      derivedHint: 'Calculado pela tabela Vida e Mana',
    },
    {
      id: id('t20_def'),
      type: 'attribute',
      section: 'Vitalidade & Combate',
      label: 'Defesa',
      vttRole: 'ac',
      value: 10,
      valueFormula: '10 + {Destreza} + {Proteções.Defesa} + {Outros Defesa}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#d97706',
    },
    {
      id: id('t20_odef'),
      type: 'attribute',
      section: 'Vitalidade & Combate',
      label: 'Outros Defesa',
      value: 0,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('t20_pen'),
      type: 'attribute',
      section: 'Vitalidade & Combate',
      label: 'Penalidade de Armadura',
      value: 0,
      valueFormula: '{Proteções.Penalidade}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#b91c1c',
    },
    {
      id: id('t20_desl'),
      type: 'attribute',
      section: 'Vitalidade & Combate',
      label: 'Deslocamento (m)',
      value: 9,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('t20_quad'),
      type: 'attribute',
      section: 'Vitalidade & Combate',
      label: 'Deslocamento (Quadrados)',
      value: 6,
      valueFormula: 'floor({Deslocamento (m)} / 1.5)',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('t20_vm'),
      type: 'table',
      section: 'Vitalidade & Combate',
      label: 'Vida e Mana',
      tableHeaders: ['Parâmetro de Classe / Multiclasse', 'Valor'],
      tableRows: [
        ['PV Inicial Classe 1', '10'],
        ['Nível Classe 1', '1'],
        ['PV por Nível Classe 1', '3'],
        ['PM por Nível Classe 1', '3'],
        ['Nível Classe 2', '0'],
        ['PV por Nível Classe 2', '0'],
        ['PM por Nível Classe 2', '1'],
        ['Nível Classe 3', '0'],
        ['PV por Nível Classe 3', '0'],
        ['PM por Nível Classe 3', '1'],
        ['Nível Classe 4', '0'],
        ['PV por Nível Classe 4', '0'],
        ['PM por Nível Classe 4', '1'],
        ['PV Extra', '0'],
        ['PV Extra por Nível', '0'],
        ['PM Extra', '0'],
        ['PM Extra por Nível', '0'],
      ],
    },
  ];

  // --- 6 Direct Attributes ---
  const t20Attrs = ['Força', 'Destreza', 'Constituição', 'Inteligência', 'Sabedoria', 'Carisma'];
  for (const attr of t20Attrs) {
    blocks.push({
      id: id('t20_attr'),
      type: 'attribute',
      section: 'Atributos',
      label: attr,
      value: 0,
      diceType: '1d20',
      formula: `1d20 + {${attr}}`,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
      boxBorderColor: '#d97706',
    });
  }

  // --- All 32 Tormenta 20 JdA Skills ---
  const t20Skills: Array<{
    name: string;
    attr: string;
    abbr: string;
    onlyTrained?: boolean;
    armorPenalty?: boolean;
    vttRole?: 'initiative';
  }> = [
    { name: 'Acrobacia', attr: 'Destreza', abbr: 'DES', armorPenalty: true },
    { name: 'Adestramento', attr: 'Carisma', abbr: 'CAR', onlyTrained: true },
    { name: 'Atletismo', attr: 'Força', abbr: 'FOR' },
    { name: 'Atuação', attr: 'Carisma', abbr: 'CAR' },
    { name: 'Cavalgar', attr: 'Destreza', abbr: 'DES' },
    { name: 'Conhecimento', attr: 'Inteligência', abbr: 'INT', onlyTrained: true },
    { name: 'Cura', attr: 'Sabedoria', abbr: 'SAB' },
    { name: 'Diplomacia', attr: 'Carisma', abbr: 'CAR' },
    { name: 'Enganação', attr: 'Carisma', abbr: 'CAR' },
    { name: 'Fortitude', attr: 'Constituição', abbr: 'CON' },
    { name: 'Furtividade', attr: 'Destreza', abbr: 'DES', armorPenalty: true },
    { name: 'Guerra', attr: 'Inteligência', abbr: 'INT', onlyTrained: true },
    { name: 'Iniciativa', attr: 'Destreza', abbr: 'DES', vttRole: 'initiative' },
    { name: 'Intimidação', attr: 'Carisma', abbr: 'CAR' },
    { name: 'Intuição', attr: 'Sabedoria', abbr: 'SAB' },
    { name: 'Investigação', attr: 'Inteligência', abbr: 'INT' },
    { name: 'Jogatina', attr: 'Carisma', abbr: 'CAR' },
    { name: 'Ladinagem', attr: 'Destreza', abbr: 'DES', armorPenalty: true },
    { name: 'Luta', attr: 'Força', abbr: 'FOR' },
    { name: 'Misticismo', attr: 'Inteligência', abbr: 'INT', onlyTrained: true },
    { name: 'Nobreza', attr: 'Inteligência', abbr: 'INT', onlyTrained: true },
    { name: 'Ofício (Especialidade 1)', attr: 'Inteligência', abbr: 'INT', onlyTrained: true },
    { name: 'Ofício (Especialidade 2)', attr: 'Inteligência', abbr: 'INT', onlyTrained: true },
    { name: 'Ofício (Especialidade 3)', attr: 'Inteligência', abbr: 'INT', onlyTrained: true },
    { name: 'Ofício (Especialidade 4)', attr: 'Inteligência', abbr: 'INT', onlyTrained: true },
    { name: 'Percepção', attr: 'Sabedoria', abbr: 'SAB' },
    { name: 'Pilotagem', attr: 'Destreza', abbr: 'DES', onlyTrained: true },
    { name: 'Pontaria', attr: 'Destreza', abbr: 'DES' },
    { name: 'Reflexos', attr: 'Destreza', abbr: 'DES' },
    { name: 'Religião', attr: 'Sabedoria', abbr: 'SAB', onlyTrained: true },
    { name: 'Sobrevivência', attr: 'Sabedoria', abbr: 'SAB' },
    { name: 'Vontade', attr: 'Sabedoria', abbr: 'SAB' },
  ];

  for (const sk of t20Skills) {
    const tagParts = [sk.abbr];
    if (sk.onlyTrained) tagParts.push('Treinada');
    if (sk.armorPenalty) tagParts.push('Pen. Arm.');
    const penaltyTerm = sk.armorPenalty ? ' - abs({Penalidade de Armadura})' : '';
    blocks.push({
      id: id('t20_sk'),
      type: 'attribute',
      section: 'Perícias',
      label: sk.name,
      vttRole: sk.vttRole,
      value: 0,
      bonus: 0,
      marked: false,
      attrTag: tagParts.join(' · '),
      diceType: '1d20',
      valueFormula: `{Metade do Nível} + {${sk.attr}} + if({marcado} = 1, {Bônus de Treinamento}, 0) + {outros}${penaltyTerm}`,
      formula: `1d20 + {${sk.name}}`,
    });
  }

  // --- Combate ---
  blocks.push(
    {
      id: id('t20_prot'),
      type: 'table',
      section: 'Combate',
      label: 'Proteções',
      tableHeaders: ['Armadura / Escudo', 'Defesa', 'Penalidade', 'Notas'],
      tableRows: [['Sem Armadura', '0', '0', 'Adicione armaduras e escudos aqui']],
    },
    {
      id: id('t20_atk'),
      type: 'table',
      section: 'Combate',
      label: 'Ataques',
      tableHeaders: ['Ataque', 'Teste', 'Dano', 'Crítico / Tipo'],
      tableRows: [['Ataque Desarmado', '1d20 + {Luta}', '1d3 + {Força}', '20 / x2 · Impacto']],
    },
    {
      id: id('t20_hab'),
      type: 'text',
      section: 'Combate',
      label: 'Habilidades, Poderes & Proficiências',
      text: 'Proficiências:\n\nPoderes & Habilidades:\n',
    }
  );

  // --- Magias ---
  blocks.push(
    {
      id: id('t20_mag_attr'),
      type: 'attribute',
      section: 'Magias',
      label: 'Atributo-Chave Magia',
      text: 'SAB',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
      boxBorderColor: '#2563eb',
    },
    {
      id: id('t20_dt_ext'),
      type: 'attribute',
      section: 'Magias',
      label: 'DT Extra',
      value: 0,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
    },
    {
      id: id('t20_cd'),
      type: 'attribute',
      section: 'Magias',
      label: 'CD de Magia',
      value: 10,
      valueFormula:
        '10 + {Metade do Nível} + (if {Atributo-Chave Magia} = "INT" then {Inteligência} else if {Atributo-Chave Magia} = "CAR" then {Carisma} else {Sabedoria}) + {DT Extra}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
      boxBorderColor: '#2563eb',
    },
    {
      id: id('t20_mag_tbl'),
      type: 'table',
      section: 'Magias',
      label: 'Magias',
      tableHeaders: ['Círculo', 'Magia', 'Custo PM', 'Efeito / Execução'],
      tableRows: [['1º', '', '1 PM', '']],
    }
  );

  // --- Inventário & História ---
  blocks.push(
    {
      id: id('t20_tib'),
      type: 'attribute',
      section: 'Inventário & História',
      label: 'Tibares (T$)',
      value: 0,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
      boxBorderColor: '#d97706',
    },
    {
      id: id('t20_cext'),
      type: 'attribute',
      section: 'Inventário & História',
      label: 'Carga Extra',
      value: 0,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
    },
    {
      id: id('t20_cmax'),
      type: 'attribute',
      section: 'Inventário & História',
      label: 'Carga Máxima',
      value: 10,
      valueFormula: '10 + (if {Força} > 0 then ({Força} * 2) else {Força}) + {Carga Extra}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
    },
    {
      id: id('t20_inv'),
      type: 'table',
      section: 'Inventário & História',
      label: 'Itens & Equipamento',
      tableHeaders: ['Item', 'Espaços', 'Preço (T$)', 'Notas'],
      tableRows: [['Mochila', '0', '2', '']],
    },
    {
      id: id('t20_bio'),
      type: 'text',
      section: 'Inventário & História',
      label: 'Antecedente & Anotações',
      text: 'Idade / Altura / Aparência:\n\nPersonalidade & Histórico:\n',
    }
  );

  return recalculateDerivedBars(blocks);
}

function buildCoC7ePtBrBlocks(): SheetBlock[] {
  let seq = 1;
  const id = (p: string) => makeId(p, seq++);

  const blocks: SheetBlock[] = [
    // --- Investigador (6) ---
    {
      id: id('coc7_era'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Era',
      text: '1920s',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
      boxBorderColor: '#059669',
    },
    {
      id: id('coc7_occ'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Ocupação',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
      boxBorderColor: '#059669',
    },
    {
      id: id('coc7_age'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Idade',
      value: 25,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
    },
    {
      id: id('coc7_res'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Residência',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
    {
      id: id('coc7_bp'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Local de Nascimento',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
    {
      id: id('coc7_sex'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Sexo / Pronomes',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },

    // --- Vitalidade & Derivados (10) ---
    {
      id: id('coc7_pv'),
      type: 'bar',
      section: 'Vitalidade & Derivados',
      label: 'Pontos de Vida (PV)',
      vttRole: 'hp',
      current: 11,
      max: 11,
      barColor: '#dc2626',
      maxFormula: 'floor(({Constituição} + {Tamanho}) / 10)',
      derivedHint: 'floor((CON + TAM) / 10)',
    },
    {
      id: id('coc7_san'),
      type: 'bar',
      section: 'Vitalidade & Derivados',
      label: 'Sanidade (SAN)',
      current: 50,
      max: 99,
      barColor: '#059669',
      maxFormula: '99 - {Mythos de Cthulhu}',
      derivedHint: 'Inicial igual a POD · Máximo 99 - Mythos de Cthulhu',
    },
    {
      id: id('coc7_pm'),
      type: 'bar',
      section: 'Vitalidade & Derivados',
      label: 'Pontos de Magia (PM)',
      vttRole: 'mana',
      current: 10,
      max: 10,
      barColor: '#2563eb',
      maxFormula: 'floor({Poder} / 5)',
      derivedHint: 'floor(POD / 5)',
    },
    {
      id: id('coc7_luck'),
      type: 'attribute',
      section: 'Vitalidade & Derivados',
      label: 'Sorte',
      value: 50,
      diceType: '1d100',
      formula: '1d100 <= {Sorte}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#d97706',
    },
    {
      id: id('coc7_sanroll'),
      type: 'attribute',
      section: 'Vitalidade & Derivados',
      label: 'Teste de Sanidade',
      value: 50,
      valueFormula: '{Sanidade (SAN)}',
      diceType: '1d100',
      formula: '1d100 <= {Sanidade (SAN)}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#dc2626',
    },
    {
      id: id('coc7_mov'),
      type: 'attribute',
      section: 'Vitalidade & Derivados',
      label: 'Taxa de Movimento (MOV)',
      value: 8,
      valueFormula:
        '(if {Força} < {Tamanho} and {Destreza} < {Tamanho} then 7 else if {Força} > {Tamanho} and {Destreza} > {Tamanho} then 9 else 8) - (if {Idade} >= 80 then 5 else if {Idade} >= 70 then 4 else if {Idade} >= 60 then 3 else if {Idade} >= 50 then 2 else if {Idade} >= 40 then 1 else 0)',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#059669',
    },
    {
      id: id('coc7_dx'),
      type: 'attribute',
      section: 'Vitalidade & Derivados',
      label: 'Dano Extra (DX)',
      text: '0',
      valueFormula:
        'if ({Força} + {Tamanho}) <= 64 then "-2" else if ({Força} + {Tamanho}) <= 84 then "-1" else if ({Força} + {Tamanho}) <= 124 then "0" else if ({Força} + {Tamanho}) <= 164 then "+1d4" else if ({Força} + {Tamanho}) <= 204 then "+1d6" else "+2d6"',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
      boxBorderColor: '#059669',
    },
    {
      id: id('coc7_corpo'),
      type: 'attribute',
      section: 'Vitalidade & Derivados',
      label: 'Corpo',
      value: 0,
      valueFormula:
        'if ({Força} + {Tamanho}) <= 64 then -2 else if ({Força} + {Tamanho}) <= 84 then -1 else if ({Força} + {Tamanho}) <= 124 then 0 else if ({Força} + {Tamanho}) <= 164 then 1 else if ({Força} + {Tamanho}) <= 204 then 2 else 2 + ceil(({Força} + {Tamanho} - 204) / 80)',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('coc7_occp'),
      type: 'attribute',
      section: 'Vitalidade & Derivados',
      label: 'Pontos Ocupacionais',
      value: 260,
      valueFormula: '{Educação} * 4',
      derivedHint: 'EDU × 4',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('coc7_intp'),
      type: 'attribute',
      section: 'Vitalidade & Derivados',
      label: 'Pontos Interesse Pessoal',
      value: 130,
      valueFormula: '{Inteligência} * 2',
      derivedHint: 'INT × 2',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
  ];

  // --- Atributos 0-100 (8) ---
  for (const attr of COC7E_ATTRS) {
    blocks.push({
      id: id('coc7_attr'),
      type: 'attribute',
      section: 'Atributos',
      label: attr.sheetLabel,
      vttRole: attr.id === 'des' ? 'initiative' : undefined,
      value: attr.defaultValue,
      diceType: '1d100',
      formula: `1d100 <= {${attr.sheetLabel}}`,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#059669',
    });
  }

  // --- 53 Perícias Oficiais 7ª Edição (marcáveis para Fase de Desenvolvimento) ---
  for (const sk of COC7E_SKILLS) {
    const tagParts: string[] = [];
    if (sk.baseType === 'half_des') tagParts.push('DES/2');
    else if (sk.baseType === 'edu') tagParts.push('EDU');
    else tagParts.push(`Base ${sk.base}%`);
    if (sk.era === 'moderna') tagParts.push('Moderna');
    if (!sk.canDevelop) tagParts.push('Fixa');

    blocks.push({
      id: id('coc7_sk'),
      type: 'attribute',
      section: 'Perícias',
      label: sk.name,
      value: sk.base,
      bonus: 0,
      marked: false,
      attrTag: tagParts.join(' · '),
      diceType: '1d100',
      valueFormula:
        sk.baseType === 'half_des'
          ? 'floor({Destreza} / 2) + {outros}'
          : sk.baseType === 'edu'
            ? '{Educação} + {outros}'
            : undefined,
      formula: `1d100 <= {${sk.name}}`,
    });
  }

  // --- Combate, Finanças, Equipamento & Antecedentes (5) ---
  blocks.push(
    {
      id: id('coc7_weapons'),
      type: 'table',
      section: 'Combate & Equipamentos',
      label: 'Armas & Combate',
      tableHeaders: ['Arma', 'Perícia %', 'Ataque', 'Dano', 'Alcance / Mun.'],
      tableRows: [
        ['Desarmado (Briga)', '25', '1d100 <= {Lutar (Briga)}', '1d3 + {Dano Extra (DX)}', 'Toque · 1/rod.'],
        ['Revólver .38', '20', '1d100 <= {Armas de Fogo (Pistolas)}', '1d10', '15m · 6/6'],
      ],
    },
    {
      id: id('coc7_fin'),
      type: 'table',
      section: 'Combate & Equipamentos',
      label: 'Finanças & Padrão de Vida',
      tableHeaders: ['Categoria', 'Valor'],
      tableRows: [
        ['Padrão de Vida', 'Pobretão'],
        ['Nível de Gastos Diários', '$0,50'],
        ['Dinheiro Disponível', '$0,50'],
        ['Patrimônio Total', '$0'],
      ],
    },
    {
      id: id('coc7_gear'),
      type: 'text',
      section: 'Combate & Equipamentos',
      label: 'Equipamento & Posses',
      text: '',
    },
    {
      id: id('coc7_summary'),
      type: 'text',
      section: 'Combate & Equipamentos',
      label: 'Ocupação, Idade & Desenvolvimento',
      text: 'Clique em "Construtor CoC 7e" no topo para escolher Ocupação (1920s/Moderna), rolar atributos, aplicar modificadores de idade e executar a Fase de Desenvolvimento.',
    },
    {
      id: id('coc7_bio'),
      type: 'text',
      section: 'Combate & Equipamentos',
      label: 'Antecedentes & Mitologia',
      text: 'Ideologia / Crenças:\nPessoas Significativas:\nLocais Importantes:\nPertences Queridos:\nCaracterísticas:\n\nTomos, Feitiços & Artefatos do Mythos:\n',
    }
  );

  return recalculateDerivedBars(blocks);
}

function buildCoC6e1920sBlocks(): SheetBlock[] {
  let seq = 1;
  const id = (p: string) => makeId(p, seq++);

  const blocks: SheetBlock[] = [
    // --- Investigador ---
    {
      id: id('coc_occ'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Ocupação',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
    {
      id: id('coc_deg'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Formação / Diplomas',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
    {
      id: id('coc_bp'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Local de Nascimento',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
    {
      id: id('coc_age'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Idade',
      value: 25,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('coc_sex'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Sexo',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
    },
    {
      id: id('coc_md'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Transtornos Mentais',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
    },
    {
      id: id('coc_camp'),
      type: 'attribute',
      section: 'Investigador',
      label: 'Cenário / Campanha',
      text: '1920s',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
    },

    // --- Recursos & Sanidade ---
    {
      id: id('coc_hp'),
      type: 'bar',
      section: 'Recursos & Sanidade',
      label: 'Pontos de Vida (PV)',
      vttRole: 'hp',
      current: 10,
      max: 10,
      barColor: '#dc2626',
      maxFormula: 'ceil(({CON} + {SIZ}) / 2)',
      derivedHint: 'ceil((CON + SIZ) / 2)',
    },
    {
      id: id('coc_mp'),
      type: 'bar',
      section: 'Recursos & Sanidade',
      label: 'Pontos de Magia (PM)',
      vttRole: 'mana',
      current: 10,
      max: 10,
      barColor: '#2563eb',
      maxFormula: '{POW}',
      derivedHint: 'Igual a POW',
    },
    {
      id: id('coc_san'),
      type: 'bar',
      section: 'Recursos & Sanidade',
      label: 'Sanidade (SAN)',
      current: 50,
      max: 99,
      barColor: '#059669',
      maxFormula: '99 - {Cthulhu Mythos (%)}',
      derivedHint: 'Inicial POW × 5 · Máximo 99 - Cthulhu Mythos',
    },
    {
      id: id('coc_myth'),
      type: 'attribute',
      section: 'Recursos & Sanidade',
      label: 'Cthulhu Mythos (%)',
      value: 0,
      diceType: '1d100',
      formula: '1d100 <= {Cthulhu Mythos (%)}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#059669',
    },
    {
      id: id('coc_edup'),
      type: 'attribute',
      section: 'Recursos & Sanidade',
      label: 'Pts. Ocupação (EDU×20)',
      value: 200,
      valueFormula: '{EDU} * 20',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('coc_intp'),
      type: 'attribute',
      section: 'Recursos & Sanidade',
      label: 'Pts. Interesse (INT×10)',
      value: 100,
      valueFormula: '{INT} * 10',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('coc_mreg'),
      type: 'attribute',
      section: 'Recursos & Sanidade',
      label: 'Recup. Magia (h/pt)',
      value: 2,
      valueFormula: 'round(24 / max(1, {POW}))',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('coc_db'),
      type: 'attribute',
      section: 'Recursos & Sanidade',
      label: 'Bônus de Dano',
      text: '+0',
      valueFormula:
        'if {STR} + {SIZ} <= 12 then "-1d6" else if {STR} + {SIZ} <= 16 then "-1d4" else if {STR} + {SIZ} <= 24 then "+0" else if {STR} + {SIZ} <= 32 then "+1d4" else if {STR} + {SIZ} <= 40 then "+1d6" else if {STR} + {SIZ} <= 56 then "+2d6" else if {STR} + {SIZ} <= 72 then "+3d6" else "+4d6"',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 2,
      boxBorderColor: '#059669',
    },
  ];

  // --- 8 Characteristics (3-18 scale, title click rolls 1d100 <= char * 5) ---
  const cocChars = ['STR', 'DEX', 'APP', 'SIZ', 'CON', 'POW', 'INT', 'EDU'];
  for (const ch of cocChars) {
    blocks.push({
      id: id('coc_ch'),
      type: 'attribute',
      section: 'Características',
      label: ch,
      value: 10,
      diceType: '1d100',
      formula: `1d100 <= {${ch}} * 5`,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#059669',
    });
  }

  // --- 4 Characteristic Rolls ---
  blocks.push(
    {
      id: id('coc_luck'),
      type: 'attribute',
      section: 'Testes de Característica',
      label: 'Sorte (Luck)',
      value: 50,
      valueFormula: '{POW} * 5',
      diceType: '1d100',
      formula: '1d100 <= {Sorte (Luck)}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#059669',
    },
    {
      id: id('coc_idea'),
      type: 'attribute',
      section: 'Testes de Característica',
      label: 'Ideia (Idea)',
      value: 50,
      valueFormula: '{INT} * 5',
      diceType: '1d100',
      formula: '1d100 <= {Ideia (Idea)}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#059669',
    },
    {
      id: id('coc_know'),
      type: 'attribute',
      section: 'Testes de Característica',
      label: 'Conhecimento (Know)',
      value: 50,
      valueFormula: '{EDU} * 5',
      diceType: '1d100',
      formula: '1d100 <= {Conhecimento (Know)}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#059669',
    },
    {
      id: id('coc_sanroll'),
      type: 'attribute',
      section: 'Testes de Característica',
      label: 'Teste de Sanidade',
      value: 50,
      valueFormula: '{Sanidade (SAN)}',
      diceType: '1d100',
      formula: '1d100 <= {Sanidade (SAN)}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#dc2626',
    }
  );

  // --- All 58 Remaining Official 6e Skills (Organized into 4 Interactive Rollable Tables) ---
  const skillRow = (name: string, base: number | string, rollOverride?: string): string[] => [
    name,
    String(base),
    '0',
    rollOverride || '1d100 <= {Base} + {Pontos}',
  ];

  blocks.push(
    {
      id: id('coc_sk1'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Investigação & Acadêmicas',
      tableHeaders: ['Perícia', 'Base', 'Pontos', 'Teste'],
      tableRows: [
        skillRow('Accounting (Contabilidade)', 10),
        skillRow('Anthropology (Antropologia)', 1),
        skillRow('Archaeology (Arqueologia)', 1),
        skillRow('Astronomy (Astronomia)', 1),
        skillRow('Biology (Biologia)', 1),
        skillRow('Chemistry (Química)', 1),
        skillRow('Geology (Geologia)', 1),
        skillRow('History (História)', 20),
        skillRow('Law (Direito)', 5),
        skillRow('Library Use (Usar Bibliotecas)', 25),
        skillRow('Medicine (Medicina)', 5),
        skillRow('Natural History (História Natural)', 10),
        skillRow('Occult (Ocultismo)', 5),
        skillRow('Pharmacy (Farmácia)', 1),
        skillRow('Physics (Física)', 1),
      ],
    },
    {
      id: id('coc_sk2'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Social & Percepção',
      tableHeaders: ['Perícia', 'Base', 'Pontos', 'Teste'],
      tableRows: [
        skillRow('Bargain (Pechinchar)', 5),
        skillRow('Credit Rating (Nível de Crédito)', 15),
        skillRow('Fast Talk (Lábia)', 5),
        skillRow('First Aid (Primeiros Socorros)', 30),
        skillRow('Listen (Escutar)', 25),
        skillRow('Own Language (Língua Nativa)', 'EDU×5', '1d100 <= {EDU} * 5 + {Pontos}'),
        skillRow('Other Language 1', 1),
        skillRow('Other Language 2', 1),
        skillRow('Other Language 3', 1),
        skillRow('Persuade (Persuasão)', 15),
        skillRow('Photography (Fotografia)', 10),
        skillRow('Psychoanalysis (Psicanálise)', 1),
        skillRow('Psychology (Psicologia)', 5),
        skillRow('Spot Hidden (Encontrar)', 25),
        skillRow('Track (Rastrear)', 10),
      ],
    },
    {
      id: id('coc_sk3'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Ação & Furtividade',
      tableHeaders: ['Perícia', 'Base', 'Pontos', 'Teste'],
      tableRows: [
        skillRow('Climb (Escalar)', 40),
        skillRow('Conceal (Ocultar)', 15),
        skillRow('Disguise (Disfarce)', 1),
        skillRow('Dodge (Esquivar)', 'DEX×2', '1d100 <= {DEX} * 2 + {Pontos}'),
        skillRow('Drive Auto (Dirigir)', 20),
        skillRow('Electrical Repair (Conserto Elétrico)', 10),
        skillRow('Heavy Machinery (Maquinário Pesado)', 1),
        skillRow('Hide (Esconder)', 10),
        skillRow('Jump (Saltar)', 25),
        skillRow('Locksmith (Chaveiro)', 1),
        skillRow('Mechanical Repair (Conserto Mecânico)', 20),
        skillRow('Navigate (Navegação)', 10),
        skillRow('Ride (Cavalgar)', 5),
        skillRow('Sneak (Furtividade)', 10),
      ],
    },
    {
      id: id('coc_sk4'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Ofícios, Esportes & Armas',
      tableHeaders: ['Perícia', 'Base', 'Pontos', 'Teste'],
      tableRows: [
        skillRow('Art (Especialidade 1)', 5),
        skillRow('Art (Especialidade 2)', 5),
        skillRow('Craft (Especialidade 1)', 5),
        skillRow('Craft (Especialidade 2)', 5),
        skillRow('Martial Arts (Artes Marciais)', 1),
        skillRow('Pilot (Especialidade 1)', 1),
        skillRow('Pilot (Especialidade 2)', 1),
        skillRow('Swim (Natação)', 25),
        skillRow('Throw (Arremessar)', 25),
        skillRow('Firearms: Handgun (Pistola)', 20),
        skillRow('Firearms: Machine Gun (Metralhadora)', 15),
        skillRow('Firearms: Rifle', 25),
        skillRow('Firearms: Shotgun (Espingarda)', 30),
        skillRow('Firearms: SMG (Submetralhadora)', 15),
      ],
    }
  );

  // --- Combate ---
  blocks.push(
    {
      id: id('coc_melee'),
      type: 'table',
      section: 'Combate',
      label: 'Armas Corpo a Corpo',
      tableHeaders: ['Arma', 'Perícia %', 'Ataque', 'Dano', 'Alcance / Atq'],
      tableRows: [
        ['Fist (Soco)', '50', '1d100 <= {Perícia %}', '1d4 + {Bônus de Dano}', 'Toque · 1/rod.'],
        ['Grapple (Agarrar)', '25', '1d100 <= {Perícia %}', 'Especial', 'Toque · 1/rod.'],
        ['Head (Cabeçada)', '10', '1d100 <= {Perícia %}', '1d4 + {Bônus de Dano}', 'Toque · 1/rod.'],
        ['Kick (Chute)', '25', '1d100 <= {Perícia %}', '1d6 + {Bônus de Dano}', 'Toque · 1/rod.'],
      ],
    },
    {
      id: id('coc_firearms'),
      type: 'table',
      section: 'Combate',
      label: 'Armas de Fogo',
      tableHeaders: ['Arma', 'Perícia %', 'Ataque', 'Dano', 'Munição / Alcance'],
      tableRows: [
        ['Revólver .38', '20', '1d100 <= {Perícia %}', '1d10', '6/6 · 15m'],
      ],
    }
  );

  // --- Finanças, Mythos & Notas ---
  blocks.push(
    {
      id: id('coc_fin'),
      type: 'table',
      section: 'Finanças & Mythos',
      label: 'Finanças & Bens',
      tableHeaders: ['Categoria', 'Valor / Descrição'],
      tableRows: [
        ['Renda Anual', '$'],
        ['Dinheiro em Mãos', '$'],
        ['Poupança', '$'],
        ['Bens Pessoais', ''],
        ['Imóveis', ''],
      ],
    },
    {
      id: id('coc_gear'),
      type: 'text',
      section: 'Finanças & Mythos',
      label: 'Equipamento & Posses',
      text: '',
    },
    {
      id: id('coc_tomes'),
      type: 'text',
      section: 'Finanças & Mythos',
      label: 'Tomos do Mythos, Artefatos & Magias',
      text: 'Tomos lidos:\n\nArtefatos:\n\nMagias conhecidas:\n',
    },
    {
      id: id('coc_hist'),
      type: 'text',
      section: 'Finanças & Mythos',
      label: 'Histórico, Ferimentos & Episódios de Insanidade',
      text: 'Residência & Descrição:\n\nFamília & Amigos:\n\nFerimentos & Cicatrizes:\n\nEpisódios de Insanidade:\n',
    }
  );

  return recalculateDerivedBars(blocks);
}

function buildCyberpunkRedBlocks(): SheetBlock[] {
  let seq = 1;
  const id = (p: string) => makeId(p, seq++);

  const cpSkillRow = (
    name: string,
    statLabel: string,
    statVar: string,
    level: number,
    cost: number
  ): string[] => [
    name,
    statLabel,
    String(level),
    String(cost),
    `1d10 + {${statVar}} + {Nível}`,
  ];

  const blocks: SheetBlock[] = [
    // --- Identidade ---
    {
      id: id('cp_handle'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Handle',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_role'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Role',
      text: 'Solo',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_role_ab'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Role Ability',
      text: 'Combat Awareness',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
    {
      id: id('cp_role_rank'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Role Rank',
      value: 4,
      diceType: '1d10',
      formula: '1d10 + {Role Rank}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_next_ip'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Custo IP Próx. Rank',
      value: 300,
      valueFormula: 'if {Role Rank} < 10 then (60 * ({Role Rank} + 1)) else 0',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('cp_eb'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Eurobucks (eb)',
      value: 2550,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#d97706',
    },
    {
      id: id('cp_ip'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Improvement Points (IP)',
      value: 0,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('cp_rep'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Reputation',
      value: 0,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('cp_repev'),
      type: 'attribute',
      section: 'Identidade',
      label: 'Reputation Events',
      text: '',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 4,
    },

    // --- Vitalidade & Humanidade ---
    {
      id: id('cp_hp'),
      type: 'bar',
      section: 'Vitalidade & Humanidade',
      label: 'Hit Points (HP)',
      vttRole: 'hp',
      current: 40,
      max: 40,
      barColor: '#ef4444',
      maxFormula: '10 + (5 * ceil(({WILL} + {BODY}) / 2))',
      derivedHint: '10 + 5 × ceil((WILL + BODY) / 2)',
    },
    {
      id: id('cp_hum'),
      type: 'bar',
      section: 'Vitalidade & Humanidade',
      label: 'Humanidade',
      vttRole: 'mana',
      current: 20,
      max: 20,
      barColor: '#06b6d4',
      maxFormula: '{EMP Base} * 10',
      derivedHint: 'EMP Base × 10 (reduza conforme Perda HL de Cyberware)',
    },
    {
      id: id('cp_luck'),
      type: 'bar',
      section: 'Vitalidade & Humanidade',
      label: 'LUCK',
      current: 8,
      max: 8,
      barColor: '#f59e0b',
    },
    {
      id: id('cp_emp_cur'),
      type: 'attribute',
      section: 'Vitalidade & Humanidade',
      label: 'EMP Atual',
      value: 2,
      valueFormula: 'floor({Humanidade} / 10)',
      diceType: '1d10',
      formula: '1d10 + {EMP Atual}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#06b6d4',
    },
    {
      id: id('cp_hum_cyber'),
      type: 'attribute',
      section: 'Vitalidade & Humanidade',
      label: 'Humanidade c/ Cyberware',
      value: 20,
      valueFormula: 'max(0, {Humanidade.max} - {Cyberware.Perda HL})',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
    },
    {
      id: id('cp_sw'),
      type: 'attribute',
      section: 'Vitalidade & Humanidade',
      label: 'Ferido Gravemente (HP <=)',
      value: 20,
      valueFormula: 'ceil({Hit Points (HP).max} / 2)',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_dsave'),
      type: 'attribute',
      section: 'Vitalidade & Humanidade',
      label: 'Death Save',
      value: 3,
      valueFormula: '{BODY}',
      diceType: '1d10',
      formula: '1d10 < {Death Save}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#b91c1c',
    },
    {
      id: id('cp_stat_pts'),
      type: 'attribute',
      section: 'Vitalidade & Humanidade',
      label: 'Pts. Atributos (Máx 62)',
      value: 56,
      valueFormula:
        '{INT} + {REF} + {DEX} + {TECH} + {COOL} + {WILL} + {LUCK.max} + {MOVE} + {BODY} + {EMP Base}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 2,
    },
    {
      id: id('cp_skill_pts'),
      type: 'attribute',
      section: 'Vitalidade & Humanidade',
      label: 'Pts. Perícias (Máx 86)',
      value: 26,
      valueFormula:
        '{Perícias: Percepção.Custo} + {Perícias: Corpo.Custo} + {Perícias: Controle.Custo} + {Perícias: Educação.Custo} + {Perícias: Combate.Custo} + {Perícias: Performance.Custo} + {Perícias: Armas à Distância.Custo} + {Perícias: Social.Custo} + {Perícias: Técnica.Custo}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 2,
    },
    {
      id: id('cp_cond'),
      type: 'checklist',
      section: 'Vitalidade & Humanidade',
      label: 'Condições & Lesões',
      checklistItems: [
        { id: id('chk'), label: 'Ferido Gravemente (-2 em todas as ações)', checked: false },
        { id: id('chk'), label: 'Mortalmente Ferido (-4 ações, teste Death Save)', checked: false },
      ],
    },

    // --- Atributos (STATs 2-8) ---
    {
      id: id('cp_int'),
      type: 'attribute',
      section: 'Atributos (STATs)',
      label: 'INT',
      value: 6,
      diceType: '1d10',
      formula: '1d10 + {INT}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_ref'),
      type: 'attribute',
      section: 'Atributos (STATs)',
      label: 'REF',
      value: 8,
      diceType: '1d10',
      formula: '1d10 + {REF}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_dex'),
      type: 'attribute',
      section: 'Atributos (STATs)',
      label: 'DEX',
      value: 2,
      diceType: '1d10',
      formula: '1d10 + {DEX}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_tech'),
      type: 'attribute',
      section: 'Atributos (STATs)',
      label: 'TECH',
      value: 5,
      diceType: '1d10',
      formula: '1d10 + {TECH}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_cool'),
      type: 'attribute',
      section: 'Atributos (STATs)',
      label: 'COOL',
      value: 8,
      diceType: '1d10',
      formula: '1d10 + {COOL}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_will'),
      type: 'attribute',
      section: 'Atributos (STATs)',
      label: 'WILL',
      value: 8,
      diceType: '1d10',
      formula: '1d10 + {WILL}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_move'),
      type: 'attribute',
      section: 'Atributos (STATs)',
      label: 'MOVE',
      value: 6,
      diceType: '1d10',
      formula: '1d10 + {MOVE}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_body'),
      type: 'attribute',
      section: 'Atributos (STATs)',
      label: 'BODY',
      value: 3,
      diceType: '1d10',
      formula: '1d10 + {BODY}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#ef4444',
    },
    {
      id: id('cp_emp_base'),
      type: 'attribute',
      section: 'Atributos (STATs)',
      label: 'EMP Base',
      value: 2,
      diceType: '1d10',
      formula: '1d10 + {EMP Atual}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#06b6d4',
    },
    {
      id: id('cp_init'),
      type: 'attribute',
      section: 'Atributos (STATs)',
      label: 'Iniciativa',
      vttRole: 'initiative',
      value: 8,
      valueFormula: '{REF}',
      diceType: '1d10',
      formula: '1d10 + {REF}',
      boxOnly: true,
      boxMode: 'number',
      boxCols: 4,
      boxBorderColor: '#059669',
    },

    // --- All 74 Official Cyberpunk RED Skills (9 Category Tables) ---
    {
      id: id('cp_sk_aw'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Percepção',
      tableHeaders: ['Perícia', 'Atrib.', 'Nível', 'Custo', 'Teste'],
      tableRows: [
        cpSkillRow('Concentration *', 'WILL', 'WILL', 2, 2),
        cpSkillRow('Conceal/Reveal Object', 'INT', 'INT', 0, 0),
        cpSkillRow('Lip Reading', 'INT', 'INT', 0, 0),
        cpSkillRow('Perception *', 'INT', 'INT', 2, 2),
        cpSkillRow('Tracking', 'INT', 'INT', 0, 0),
      ],
    },
    {
      id: id('cp_sk_body'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Corpo',
      tableHeaders: ['Perícia', 'Atrib.', 'Nível', 'Custo', 'Teste'],
      tableRows: [
        cpSkillRow('Athletics *', 'DEX', 'DEX', 2, 2),
        cpSkillRow('Contortionist', 'DEX', 'DEX', 0, 0),
        cpSkillRow('Dance', 'DEX', 'DEX', 0, 0),
        cpSkillRow('Endurance', 'WILL', 'WILL', 0, 0),
        cpSkillRow('Resist Torture/Drugs', 'WILL', 'WILL', 0, 0),
        cpSkillRow('Stealth *', 'DEX', 'DEX', 2, 2),
      ],
    },
    {
      id: id('cp_sk_ctrl'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Controle',
      tableHeaders: ['Perícia', 'Atrib.', 'Nível', 'Custo', 'Teste'],
      tableRows: [
        cpSkillRow('Drive Land Vehicle', 'REF', 'REF', 0, 0),
        cpSkillRow('Pilot Air Vehicle (x2)', 'REF', 'REF', 0, 0),
        cpSkillRow('Pilot Sea Vehicle', 'REF', 'REF', 0, 0),
        cpSkillRow('Riding', 'REF', 'REF', 0, 0),
      ],
    },
    {
      id: id('cp_sk_edu'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Educação',
      tableHeaders: ['Perícia', 'Atrib.', 'Nível', 'Custo', 'Teste'],
      tableRows: [
        cpSkillRow('Accounting', 'INT', 'INT', 0, 0),
        cpSkillRow('Animal Handling', 'INT', 'INT', 0, 0),
        cpSkillRow('Bureaucracy', 'INT', 'INT', 0, 0),
        cpSkillRow('Business', 'INT', 'INT', 0, 0),
        cpSkillRow('Composition', 'INT', 'INT', 0, 0),
        cpSkillRow('Criminology', 'INT', 'INT', 0, 0),
        cpSkillRow('Cryptography', 'INT', 'INT', 0, 0),
        cpSkillRow('Deduction', 'INT', 'INT', 0, 0),
        cpSkillRow('Education *', 'INT', 'INT', 2, 2),
        cpSkillRow('Gamble', 'INT', 'INT', 0, 0),
        cpSkillRow('Language (Streetslang) *', 'INT', 'INT', 2, 2),
        cpSkillRow('Language (Nativa) *', 'INT', 'INT', 4, 0),
        cpSkillRow('Language (Especialidade 1)', 'INT', 'INT', 0, 0),
        cpSkillRow('Language (Especialidade 2)', 'INT', 'INT', 0, 0),
        cpSkillRow('Library Search', 'INT', 'INT', 0, 0),
        cpSkillRow('Local Expert (Seu Lar) *', 'INT', 'INT', 2, 2),
        cpSkillRow('Local Expert (Espec. 1)', 'INT', 'INT', 0, 0),
        cpSkillRow('Local Expert (Espec. 2)', 'INT', 'INT', 0, 0),
        cpSkillRow('Science (Espec. 1)', 'INT', 'INT', 0, 0),
        cpSkillRow('Science (Espec. 2)', 'INT', 'INT', 0, 0),
        cpSkillRow('Tactics', 'INT', 'INT', 0, 0),
        cpSkillRow('Wilderness Survival', 'INT', 'INT', 0, 0),
      ],
    },
    {
      id: id('cp_sk_fight'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Combate',
      tableHeaders: ['Perícia', 'Atrib.', 'Nível', 'Custo', 'Teste'],
      tableRows: [
        cpSkillRow('Brawling *', 'DEX', 'DEX', 2, 2),
        cpSkillRow('Evasion *', 'DEX', 'DEX', 2, 2),
        cpSkillRow('Martial Arts (Espec. 1) (x2)', 'DEX', 'DEX', 0, 0),
        cpSkillRow('Martial Arts (Espec. 2) (x2)', 'DEX', 'DEX', 0, 0),
        cpSkillRow('Melee Weapon', 'DEX', 'DEX', 0, 0),
      ],
    },
    {
      id: id('cp_sk_perf'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Performance',
      tableHeaders: ['Perícia', 'Atrib.', 'Nível', 'Custo', 'Teste'],
      tableRows: [
        cpSkillRow('Acting', 'COOL', 'COOL', 0, 0),
        cpSkillRow('Play Instrument (Espec. 1)', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Play Instrument (Espec. 2)', 'TECH', 'TECH', 0, 0),
      ],
    },
    {
      id: id('cp_sk_ranged'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Armas à Distância',
      tableHeaders: ['Perícia', 'Atrib.', 'Nível', 'Custo', 'Teste'],
      tableRows: [
        cpSkillRow('Archery', 'REF', 'REF', 0, 0),
        cpSkillRow('Autofire (x2)', 'REF', 'REF', 0, 0),
        cpSkillRow('Handgun', 'REF', 'REF', 0, 0),
        cpSkillRow('Heavy Weapons (x2)', 'REF', 'REF', 0, 0),
        cpSkillRow('Shoulder Arms', 'REF', 'REF', 0, 0),
      ],
    },
    {
      id: id('cp_sk_soc'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Social',
      tableHeaders: ['Perícia', 'Atrib.', 'Nível', 'Custo', 'Teste'],
      tableRows: [
        cpSkillRow('Bribery', 'COOL', 'COOL', 0, 0),
        cpSkillRow('Conversation *', 'EMP', 'EMP Atual', 2, 2),
        cpSkillRow('Human Perception *', 'EMP', 'EMP Atual', 2, 2),
        cpSkillRow('Interrogation', 'COOL', 'COOL', 0, 0),
        cpSkillRow('Persuasion *', 'COOL', 'COOL', 2, 2),
        cpSkillRow('Personal Grooming', 'COOL', 'COOL', 0, 0),
        cpSkillRow('Streetwise', 'COOL', 'COOL', 0, 0),
        cpSkillRow('Trading', 'COOL', 'COOL', 0, 0),
        cpSkillRow('Wardrobe & Style', 'COOL', 'COOL', 0, 0),
      ],
    },
    {
      id: id('cp_sk_tech'),
      type: 'table',
      section: 'Perícias',
      label: 'Perícias: Técnica',
      tableHeaders: ['Perícia', 'Atrib.', 'Nível', 'Custo', 'Teste'],
      tableRows: [
        cpSkillRow('Air Vehicle Tech', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Basic Tech', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Cybertech', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Demolitions (x2)', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Electronics/Security Tech (x2)', 'TECH', 'TECH', 0, 0),
        cpSkillRow('First Aid *', 'TECH', 'TECH', 2, 2),
        cpSkillRow('Forgery', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Land Vehicle Tech', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Paint/Draw/Sculpt', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Paramedic (x2)', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Photography/Film', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Pick Lock', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Pick Pocket', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Sea Vehicle Tech', 'TECH', 'TECH', 0, 0),
        cpSkillRow('Weaponstech', 'TECH', 'TECH', 0, 0),
      ],
    },

    // --- Combate & Cyberware ---
    {
      id: id('cp_weapons'),
      type: 'table',
      section: 'Combate & Cyberware',
      label: 'Armas',
      tableHeaders: ['Arma', 'Ataque', 'Dano', 'Munição / ROF', 'Notas'],
      tableRows: [
        ['Pistola Pesada', '1d10 + {REF}', '3d6', '8/8', 'ROF 2 · Ocultável'],
      ],
    },
    {
      id: id('cp_armor'),
      type: 'table',
      section: 'Combate & Cyberware',
      label: 'Armaduras (SP)',
      tableHeaders: ['Local', 'Armadura', 'SP Atual/Máx', 'Penalidade'],
      tableRows: [
        ['Cabeça', 'Armadura Leve (LAJ)', '11/11', '0'],
        ['Corpo', 'Armadura Leve (LAJ)', '11/11', '0'],
      ],
    },
    {
      id: id('cp_cyberware'),
      type: 'table',
      section: 'Combate & Cyberware',
      label: 'Cyberware',
      tableHeaders: ['Implante', 'Perda HL', 'Custo (eb)', 'Efeito'],
      tableRows: [['Link Neural', '0', '500', 'Base para implantes neurais']],
    },
    {
      id: id('cp_injuries'),
      type: 'text',
      section: 'Combate & Cyberware',
      label: 'Lesões Críticas & Vícios',
      text: 'Lesões Críticas:\n\nVícios:\n',
    },

    // --- Equipamento & Lifepath ---
    {
      id: id('cp_gear'),
      type: 'table',
      section: 'Equipamento & Lifepath',
      label: 'Equipamento & Moda',
      tableHeaders: ['Item', 'Qtd', 'Custo (eb)', 'Notas'],
      tableRows: [
        ['Agente (Smartphone IA)', '1', '100', 'Orçamentos iniciais: 2550 eb Equip. · 800 eb Moda'],
      ],
    },
    {
      id: id('cp_lifepath'),
      type: 'text',
      section: 'Equipamento & Lifepath',
      label: 'Lifepath, Contatos & Moradia',
      text: 'Origem Cultural & Idioma Nativo:\nPersonalidade & Estilo:\nValor Principal & Pessoa/Posse Mais Importante:\n\nFamília & Infância:\nAmigos / Amores Trágicos / Inimigos:\n\nMoradia / Aluguel (eb) / Estilo de Vida:\nLifepath da Role:\n',
    },
  ];

  return recalculateDerivedBars(blocks);
}

export function buildOfficialSystemSheet(systemId: OfficialSystemId): {
  meta: OfficialSystemTemplateMeta;
  blocks: SheetBlock[];
} {
  const meta =
    OFFICIAL_SYSTEM_TEMPLATES.find((s) => s.id === systemId) || OFFICIAL_SYSTEM_TEMPLATES[0];

  let blocks: SheetBlock[];
  switch (systemId) {
    case 'dnd5e_2024':
      blocks = buildDnD5e2024Blocks();
      break;
    case 'tormenta20_jda':
      blocks = buildTormenta20JdABlocks();
      break;
    case 'coc_7e_ptbr':
      blocks = buildCoC7ePtBrBlocks();
      break;
    case 'coc_1920s_6e':
      blocks = buildCoC6e1920sBlocks();
      break;
    case 'cyberpunk_red':
      blocks = buildCyberpunkRedBlocks();
      break;
    default:
      blocks = buildDnD5e2024Blocks();
  }

  return { meta, blocks };
}

/**
 * Detects which official RPG system template (or 'custom') an active sheet belongs to,
 * powering system-aware quick weapon/spell/cyberware/armor creators and automated builders.
 */
export function detectOfficialSystemId(
  templateId?: string,
  blocks: SheetBlock[] = []
): OfficialSystemId | 'custom' {
  const key = (templateId || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const labels = new Set(
    blocks.map((b) =>
      b.label
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
    )
  );

  if (key.includes('cyberpunk') || key.includes('cp red')) return 'cyberpunk_red';
  if (key.includes('tormenta') || key.includes('t20')) return 'tormenta20_jda';
  if (
    key.includes('coc_7e') ||
    key.includes('7a ed') ||
    key.includes('7e') ||
    key.includes('chamado de cthulhu')
  ) {
    return 'coc_7e_ptbr';
  }
  if (key.includes('cthulhu') || key.includes('coc')) {
    if (
      labels.has('taxa de movimento (mov)') ||
      labels.has('pontos ocupacionais') ||
      labels.has('dano extra (dx)')
    ) {
      return 'coc_7e_ptbr';
    }
    return 'coc_1920s_6e';
  }
  if (key.includes('d&d') || key.includes('dnd') || key.includes('5e')) return 'dnd5e_2024';

  if (labels.has('eurobucks (eb)') || labels.has('death save') || labels.has('emp atual')) {
    return 'cyberpunk_red';
  }
  if (
    labels.has('taxa de movimento (mov)') ||
    labels.has('pontos ocupacionais') ||
    labels.has('dano extra (dx)') ||
    labels.has('mythos de cthulhu')
  ) {
    return 'coc_7e_ptbr';
  }
  if (labels.has('cthulhu mythos (%)') || labels.has('sorte (luck)')) {
    return 'coc_1920s_6e';
  }
  if (labels.has('tibares (t$)') || labels.has('bonus de treinamento')) {
    return 'tormenta20_jda';
  }
  if (labels.has('bonus de proficiencia') || labels.has('percepcao passiva')) {
    return 'dnd5e_2024';
  }
  return 'custom';
}
