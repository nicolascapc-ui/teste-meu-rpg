import type { SheetBlock } from '../types/vtt';
import { recalculateDerivedBars } from './sheetIntelligence';

export type OfficialSystemId = 'dnd5e_2024' | 'tormenta20_jda' | 'coc_1920s_6e';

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
    editionLabel: 'd20 · Regras 2024',
    description:
      'Atributos com modificadores automáticos, proficiência por nível, 6 salvaguardas, 18 perícias, conjuração, espaços de magia com contadores e moedas.',
    baseDie: '1d20',
    highlights: ['Modificadores & Proficiência automáticos', '18 Perícias + Percepção Passiva', 'Magias 1º–9º círculo com contadores'],
    accentColor: '#b91c1c',
  },
  {
    id: 'tormenta20_jda',
    name: 'Tormenta 20 (Jogo do Ano)',
    shortName: 'Tormenta 20 (JdA)',
    editionLabel: 'd20 · Jogo do Ano',
    description:
      'Atributos diretos, PV/PM com tabela de classe e multiclasse, Defesa ligada à tabela de Proteções com penalidade de armadura, 32 perícias e carga.',
    baseDie: '1d20',
    highlights: ['PV/PM com suporte a Multiclasse', 'Defesa e Penalidade via tabela Proteções', 'Todas as 32 Perícias + CD de Magia'],
    accentColor: '#d97706',
  },
  {
    id: 'coc_1920s_6e',
    name: 'Call of Cthulhu (6ª Edição — 1920s)',
    shortName: 'Call of Cthulhu 6e',
    editionLabel: 'd100 · Anos 1920',
    description:
      'Características 3–18 com testes x5, Sorte/Ideia/Conhecimento, Bônus de Dano automático, Sanidade ligada a Cthulhu Mythos e todas as 59 perícias roláveis.',
    baseDie: '1d100',
    highlights: ['Testes d100 com Crítico/Extremo/Bom', 'Bônus de Dano calculado por FOR+TAM', '59 Perícias + Armas corpo a corpo e fogo'],
    accentColor: '#059669',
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
        '{Vida e Mana.PV Inicial Classe 1} + ({Vida e Mana.PV por Nível Classe 1} * max(0, {Vida e Mana.Nível Classe 1} - 1)) + {Vida e Mana.PV Extra} + ({Vida e Mana.PV por Nível Classe 2} * {Vida e Mana.Nível Classe 2}) + ({Vida e Mana.PV por Nível Classe 3} * {Vida e Mana.Nível Classe 3}) + ({Vida e Mana.PV por Nível Classe 4} * {Vida e Mana.Nível Classe 4}) + ({Constituição} * {Nível})',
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
        '({Vida e Mana.PM por Nível Classe 1} * {Vida e Mana.Nível Classe 1}) + {Vida e Mana.PM Extra} + ({Vida e Mana.PM por Nível Classe 2} * {Vida e Mana.Nível Classe 2}) + ({Vida e Mana.PM por Nível Classe 3} * {Vida e Mana.Nível Classe 3}) + ({Vida e Mana.PM por Nível Classe 4} * {Vida e Mana.Nível Classe 4})',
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
        ['PM Extra', '0'],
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
      value: 5,
      valueFormula: '5 + ({Força} * 5) + {Carga Extra}',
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
    case 'coc_1920s_6e':
      blocks = buildCoC6e1920sBlocks();
      break;
    default:
      blocks = buildDnD5e2024Blocks();
  }

  return { meta, blocks };
}
