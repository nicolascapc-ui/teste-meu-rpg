import type { SheetBlock } from '../types/vtt';
import { recalculateDerivedBars } from './sheetIntelligence';

export type CoC7eAttrId = 'for' | 'con' | 'tam' | 'des' | 'apa' | 'int' | 'pod' | 'edu';

export type CoC7eEra = '1920s' | 'Moderna';

export type CoC7eSkillId =
  | 'antropologia'
  | 'armas_fogo_pistolas'
  | 'armas_fogo_rifles'
  | 'armas_fogo_outra'
  | 'arqueologia'
  | 'arremessar'
  | 'arte_oficio_1'
  | 'arte_oficio_2'
  | 'avaliacao'
  | 'cavalgar'
  | 'charme'
  | 'chaveiro'
  | 'ciencia_1'
  | 'ciencia_2'
  | 'consertos_eletricos'
  | 'consertos_mecanicos'
  | 'contabilidade'
  | 'direito'
  | 'dirigir_automoveis'
  | 'disfarce'
  | 'eletronica'
  | 'encontrar'
  | 'escalar'
  | 'escutar'
  | 'esquivar'
  | 'furtividade'
  | 'historia'
  | 'intimidacao'
  | 'labia'
  | 'lingua_nativa'
  | 'lingua_outra_1'
  | 'lingua_outra_2'
  | 'lutar_briga'
  | 'lutar_outra'
  | 'medicina'
  | 'mundo_natural'
  | 'mythos_cthulhu'
  | 'natacao'
  | 'navegacao'
  | 'nivel_credito'
  | 'ocultismo'
  | 'operar_maquinario'
  | 'persuasao'
  | 'pilotar'
  | 'prestidigitacao'
  | 'primeiros_socorros'
  | 'psicanalise'
  | 'psicologia'
  | 'rastrear'
  | 'saltar'
  | 'sobrevivencia'
  | 'usar_bibliotecas'
  | 'usar_computadores';

export interface CoC7eAttrMeta {
  id: CoC7eAttrId;
  namePt: string;
  abbrPt: string;
  sheetLabel: string;
  genFormula: '3d6*5' | '(2d6+6)*5';
  defaultValue: number;
}

export const COC7E_ATTRS: CoC7eAttrMeta[] = [
  { id: 'for', namePt: 'Força', abbrPt: 'FOR', sheetLabel: 'Força', genFormula: '3d6*5', defaultValue: 50 },
  { id: 'con', namePt: 'Constituição', abbrPt: 'CON', sheetLabel: 'Constituição', genFormula: '3d6*5', defaultValue: 50 },
  { id: 'tam', namePt: 'Tamanho', abbrPt: 'TAM', sheetLabel: 'Tamanho', genFormula: '(2d6+6)*5', defaultValue: 65 },
  { id: 'des', namePt: 'Destreza', abbrPt: 'DES', sheetLabel: 'Destreza', genFormula: '3d6*5', defaultValue: 50 },
  { id: 'apa', namePt: 'Aparência', abbrPt: 'APA', sheetLabel: 'Aparência', genFormula: '3d6*5', defaultValue: 50 },
  { id: 'int', namePt: 'Inteligência (Ideia)', abbrPt: 'INT', sheetLabel: 'Inteligência', genFormula: '(2d6+6)*5', defaultValue: 65 },
  { id: 'pod', namePt: 'Poder', abbrPt: 'POD', sheetLabel: 'Poder', genFormula: '3d6*5', defaultValue: 50 },
  { id: 'edu', namePt: 'Educação (Saber)', abbrPt: 'EDU', sheetLabel: 'Educação', genFormula: '(2d6+6)*5', defaultValue: 65 },
];

export interface CoC7eSkillMeta {
  id: CoC7eSkillId;
  name: string;
  era: 'ambas' | 'moderna';
  base: number;
  baseType?: 'fixed' | 'half_des' | 'edu';
  canDevelop: boolean;
}

export const COC7E_SKILLS: CoC7eSkillMeta[] = [
  { id: 'antropologia', name: 'Antropologia', era: 'ambas', base: 1, canDevelop: true },
  { id: 'armas_fogo_pistolas', name: 'Armas de Fogo (Pistolas)', era: 'ambas', base: 20, canDevelop: true },
  { id: 'armas_fogo_rifles', name: 'Armas de Fogo (Rifles/Espingardas)', era: 'ambas', base: 25, canDevelop: true },
  { id: 'armas_fogo_outra', name: 'Armas de Fogo (Outra)', era: 'ambas', base: 10, canDevelop: true },
  { id: 'arqueologia', name: 'Arqueologia', era: 'ambas', base: 1, canDevelop: true },
  { id: 'arremessar', name: 'Arremessar', era: 'ambas', base: 20, canDevelop: true },
  { id: 'arte_oficio_1', name: 'Arte e Ofício (Especialidade 1)', era: 'ambas', base: 5, canDevelop: true },
  { id: 'arte_oficio_2', name: 'Arte e Ofício (Especialidade 2)', era: 'ambas', base: 5, canDevelop: true },
  { id: 'avaliacao', name: 'Avaliação', era: 'ambas', base: 5, canDevelop: true },
  { id: 'cavalgar', name: 'Cavalgar', era: 'ambas', base: 5, canDevelop: true },
  { id: 'charme', name: 'Charme', era: 'ambas', base: 15, canDevelop: true },
  { id: 'chaveiro', name: 'Chaveiro', era: 'ambas', base: 1, canDevelop: true },
  { id: 'ciencia_1', name: 'Ciência (Especialidade 1)', era: 'ambas', base: 1, canDevelop: true },
  { id: 'ciencia_2', name: 'Ciência (Especialidade 2)', era: 'ambas', base: 1, canDevelop: true },
  { id: 'consertos_eletricos', name: 'Consertos Elétricos', era: 'ambas', base: 10, canDevelop: true },
  { id: 'consertos_mecanicos', name: 'Consertos Mecânicos', era: 'ambas', base: 10, canDevelop: true },
  { id: 'contabilidade', name: 'Contabilidade', era: 'ambas', base: 5, canDevelop: true },
  { id: 'direito', name: 'Direito', era: 'ambas', base: 5, canDevelop: true },
  { id: 'dirigir_automoveis', name: 'Dirigir Automóveis', era: 'ambas', base: 20, canDevelop: true },
  { id: 'disfarce', name: 'Disfarce', era: 'ambas', base: 5, canDevelop: true },
  { id: 'eletronica', name: 'Eletrônica [Moderna]', era: 'moderna', base: 1, canDevelop: true },
  { id: 'encontrar', name: 'Encontrar', era: 'ambas', base: 25, canDevelop: true },
  { id: 'escalar', name: 'Escalar', era: 'ambas', base: 20, canDevelop: true },
  { id: 'escutar', name: 'Escutar', era: 'ambas', base: 20, canDevelop: true },
  { id: 'esquivar', name: 'Esquivar', era: 'ambas', base: 25, baseType: 'half_des', canDevelop: true },
  { id: 'furtividade', name: 'Furtividade', era: 'ambas', base: 20, canDevelop: true },
  { id: 'historia', name: 'História', era: 'ambas', base: 5, canDevelop: true },
  { id: 'intimidacao', name: 'Intimidação', era: 'ambas', base: 15, canDevelop: true },
  { id: 'labia', name: 'Lábia', era: 'ambas', base: 5, canDevelop: true },
  { id: 'lingua_nativa', name: 'Língua (Nativa)', era: 'ambas', base: 65, baseType: 'edu', canDevelop: true },
  { id: 'lingua_outra_1', name: 'Língua (Outra 1)', era: 'ambas', base: 1, canDevelop: true },
  { id: 'lingua_outra_2', name: 'Língua (Outra 2)', era: 'ambas', base: 1, canDevelop: true },
  { id: 'lutar_briga', name: 'Lutar (Briga)', era: 'ambas', base: 25, canDevelop: true },
  { id: 'lutar_outra', name: 'Lutar (Outra)', era: 'ambas', base: 15, canDevelop: true },
  { id: 'medicina', name: 'Medicina', era: 'ambas', base: 1, canDevelop: true },
  { id: 'mundo_natural', name: 'Mundo Natural', era: 'ambas', base: 10, canDevelop: true },
  { id: 'mythos_cthulhu', name: 'Mythos de Cthulhu', era: 'ambas', base: 0, canDevelop: false },
  { id: 'natacao', name: 'Natação', era: 'ambas', base: 20, canDevelop: true },
  { id: 'navegacao', name: 'Navegação', era: 'ambas', base: 10, canDevelop: true },
  { id: 'nivel_credito', name: 'Nível de Crédito', era: 'ambas', base: 0, canDevelop: false },
  { id: 'ocultismo', name: 'Ocultismo', era: 'ambas', base: 5, canDevelop: true },
  { id: 'operar_maquinario', name: 'Operar Maquinário Pesado', era: 'ambas', base: 1, canDevelop: true },
  { id: 'persuasao', name: 'Persuasão', era: 'ambas', base: 10, canDevelop: true },
  { id: 'pilotar', name: 'Pilotar', era: 'ambas', base: 1, canDevelop: true },
  { id: 'prestidigitacao', name: 'Prestidigitação', era: 'ambas', base: 10, canDevelop: true },
  { id: 'primeiros_socorros', name: 'Primeiros Socorros', era: 'ambas', base: 30, canDevelop: true },
  { id: 'psicanalise', name: 'Psicanálise', era: 'ambas', base: 1, canDevelop: true },
  { id: 'psicologia', name: 'Psicologia', era: 'ambas', base: 10, canDevelop: true },
  { id: 'rastrear', name: 'Rastrear', era: 'ambas', base: 10, canDevelop: true },
  { id: 'saltar', name: 'Saltar', era: 'ambas', base: 20, canDevelop: true },
  { id: 'sobrevivencia', name: 'Sobrevivência', era: 'ambas', base: 10, canDevelop: true },
  { id: 'usar_bibliotecas', name: 'Usar Bibliotecas', era: 'ambas', base: 20, canDevelop: true },
  { id: 'usar_computadores', name: 'Usar Computadores [Moderna]', era: 'moderna', base: 5, canDevelop: true },
];

export const COC7E_SKILL_BY_ID: Record<CoC7eSkillId, CoC7eSkillMeta> = COC7E_SKILLS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<CoC7eSkillId, CoC7eSkillMeta>
);

export type CoC7eOccPointsFormulaKey =
  | 'edu_4'
  | 'edu_2_des_or_for_2'
  | 'edu_2_apa_2'
  | 'edu_2_des_2'
  | 'edu_2_apa_des_for_2'
  | 'edu_2_pod_des_2'
  | 'edu_2_apa_pod_2';

export const COC7E_OCC_POINTS_FORMULAS: Record<
  CoC7eOccPointsFormulaKey,
  { label: string; sheetFormula: string }
> = {
  edu_4: {
    label: 'EDU × 4',
    sheetFormula: '{Educação} * 4',
  },
  edu_2_des_or_for_2: {
    label: 'EDU × 2 + (DES ou FOR) × 2',
    sheetFormula: '({Educação} * 2) + (max({Destreza}, {Força}) * 2)',
  },
  edu_2_apa_2: {
    label: 'EDU × 2 + APA × 2',
    sheetFormula: '({Educação} * 2) + ({Aparência} * 2)',
  },
  edu_2_des_2: {
    label: 'EDU × 2 + DES × 2',
    sheetFormula: '({Educação} * 2) + ({Destreza} * 2)',
  },
  edu_2_apa_des_for_2: {
    label: 'EDU × 2 + (APA, DES ou FOR) × 2',
    sheetFormula: '({Educação} * 2) + (max({Aparência}, {Destreza}, {Força}) * 2)',
  },
  edu_2_pod_des_2: {
    label: 'EDU × 2 + (POD ou DES) × 2',
    sheetFormula: '({Educação} * 2) + (max({Poder}, {Destreza}) * 2)',
  },
  edu_2_apa_pod_2: {
    label: 'EDU × 2 + (APA ou POD) × 2',
    sheetFormula: '({Educação} * 2) + (max({Aparência}, {Poder}) * 2)',
  },
};

export interface CoC7eSkillChoiceGroup {
  tipo: 'interpessoal' | 'especifica' | 'qualquer';
  quantidade: number;
  opcoes?: CoC7eSkillId[];
}

export interface CoC7eOccupationRule {
  id: string;
  name: string;
  era: 'ambas' | 'moderna';
  lovecraftiana: boolean;
  nivelCreditoMin: number;
  nivelCreditoMax: number;
  pointsFormulaKey: CoC7eOccPointsFormulaKey;
  periciasOcupacionais: CoC7eSkillId[];
  escolhasPericias: CoC7eSkillChoiceGroup[];
  isHomebrew?: boolean;
  homebrewScope?: 'personal' | 'campaign';
  creatorName?: string;
}

const INTERPESSOAL: CoC7eSkillId[] = ['charme', 'labia', 'intimidacao', 'persuasao'];

export const COC7E_OFFICIAL_OCCUPATIONS: CoC7eOccupationRule[] = [
  {
    id: 'advogado',
    name: 'Advogado',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 30,
    nivelCreditoMax: 80,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: ['contabilidade', 'direito', 'psicologia', 'usar_bibliotecas'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 2, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 2 },
    ],
  },
  {
    id: 'andarilho',
    name: 'Andarilho',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 0,
    nivelCreditoMax: 5,
    pointsFormulaKey: 'edu_2_apa_des_for_2',
    periciasOcupacionais: ['escalar', 'escutar', 'furtividade', 'navegacao', 'saltar'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 2 },
    ],
  },
  {
    id: 'antiquario',
    name: 'Antiquário',
    era: 'ambas',
    lovecraftiana: true,
    nivelCreditoMin: 30,
    nivelCreditoMax: 70,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: ['arte_oficio_1', 'avaliacao', 'encontrar', 'historia', 'lingua_outra_1', 'usar_bibliotecas'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 1 },
    ],
  },
  {
    id: 'artista',
    name: 'Artista',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 9,
    nivelCreditoMax: 50,
    pointsFormulaKey: 'edu_2_pod_des_2',
    periciasOcupacionais: ['arte_oficio_1', 'encontrar', 'lingua_outra_1', 'psicologia'],
    escolhasPericias: [
      { tipo: 'especifica', quantidade: 1, opcoes: ['historia', 'mundo_natural'] },
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 2 },
    ],
  },
  {
    id: 'atleta',
    name: 'Atleta',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 9,
    nivelCreditoMax: 70,
    pointsFormulaKey: 'edu_2_des_or_for_2',
    periciasOcupacionais: ['arremessar', 'cavalgar', 'escalar', 'lutar_briga', 'natacao', 'saltar'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 1 },
    ],
  },
  {
    id: 'autor',
    name: 'Autor',
    era: 'ambas',
    lovecraftiana: true,
    nivelCreditoMin: 9,
    nivelCreditoMax: 30,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: ['arte_oficio_1', 'historia', 'lingua_nativa', 'lingua_outra_1', 'psicologia', 'usar_bibliotecas'],
    escolhasPericias: [
      { tipo: 'especifica', quantidade: 1, opcoes: ['mundo_natural', 'ocultismo'] },
      { tipo: 'qualquer', quantidade: 1 },
    ],
  },
  {
    id: 'bibliotecario',
    name: 'Bibliotecário',
    era: 'ambas',
    lovecraftiana: true,
    nivelCreditoMin: 9,
    nivelCreditoMax: 35,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: ['contabilidade', 'lingua_nativa', 'lingua_outra_1', 'usar_bibliotecas'],
    escolhasPericias: [{ tipo: 'qualquer', quantidade: 4 }],
  },
  {
    id: 'membro_clero',
    name: 'Membro do Clero',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 9,
    nivelCreditoMax: 60,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: ['contabilidade', 'escutar', 'historia', 'lingua_outra_1', 'psicologia', 'usar_bibliotecas'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 1 },
    ],
  },
  {
    id: 'criminoso',
    name: 'Criminoso',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 5,
    nivelCreditoMax: 65,
    pointsFormulaKey: 'edu_2_des_or_for_2',
    periciasOcupacionais: ['encontrar', 'furtividade', 'psicologia'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      {
        tipo: 'especifica',
        quantidade: 4,
        opcoes: [
          'armas_fogo_pistolas',
          'armas_fogo_rifles',
          'avaliacao',
          'chaveiro',
          'consertos_mecanicos',
          'disfarce',
          'lutar_briga',
          'prestidigitacao',
        ],
      },
    ],
  },
  {
    id: 'detetive_particular',
    name: 'Detetive Particular',
    era: 'ambas',
    lovecraftiana: true,
    nivelCreditoMin: 9,
    nivelCreditoMax: 30,
    pointsFormulaKey: 'edu_2_des_or_for_2',
    periciasOcupacionais: ['arte_oficio_1', 'direito', 'disfarce', 'encontrar', 'psicologia', 'usar_bibliotecas'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 1 },
    ],
  },
  {
    id: 'diletante',
    name: 'Diletante',
    era: 'ambas',
    lovecraftiana: true,
    nivelCreditoMin: 50,
    nivelCreditoMax: 99,
    pointsFormulaKey: 'edu_2_apa_2',
    periciasOcupacionais: ['armas_fogo_pistolas', 'arte_oficio_1', 'cavalgar', 'lingua_outra_1'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 3 },
    ],
  },
  {
    id: 'engenheiro',
    name: 'Engenheiro',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 30,
    nivelCreditoMax: 60,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: [
      'arte_oficio_1',
      'consertos_eletricos',
      'ciencia_1',
      'ciencia_2',
      'consertos_mecanicos',
      'operar_maquinario',
      'usar_bibliotecas',
    ],
    escolhasPericias: [{ tipo: 'qualquer', quantidade: 1 }],
  },
  {
    id: 'fanatico',
    name: 'Fanático',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 0,
    nivelCreditoMax: 30,
    pointsFormulaKey: 'edu_2_apa_pod_2',
    periciasOcupacionais: ['furtividade', 'historia', 'psicologia'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 2, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 3 },
    ],
  },
  {
    id: 'fazendeiro',
    name: 'Fazendeiro',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 9,
    nivelCreditoMax: 30,
    pointsFormulaKey: 'edu_2_des_or_for_2',
    periciasOcupacionais: [
      'arte_oficio_1',
      'consertos_mecanicos',
      'dirigir_automoveis',
      'mundo_natural',
      'operar_maquinario',
      'rastrear',
    ],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 1 },
    ],
  },
  {
    id: 'hacker',
    name: 'Hacker [Moderna]',
    era: 'moderna',
    lovecraftiana: false,
    nivelCreditoMin: 10,
    nivelCreditoMax: 70,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: ['consertos_eletricos', 'eletronica', 'encontrar', 'usar_computadores', 'usar_bibliotecas'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 2 },
    ],
  },
  {
    id: 'investigador_policia',
    name: 'Investigador de Polícia',
    era: 'ambas',
    lovecraftiana: true,
    nivelCreditoMin: 20,
    nivelCreditoMax: 50,
    pointsFormulaKey: 'edu_2_des_or_for_2',
    periciasOcupacionais: ['armas_fogo_pistolas', 'direito', 'escutar', 'psicologia', 'encontrar'],
    escolhasPericias: [
      { tipo: 'especifica', quantidade: 1, opcoes: ['arte_oficio_1', 'disfarce'] },
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 1 },
    ],
  },
  {
    id: 'jornalista',
    name: 'Jornalista',
    era: 'ambas',
    lovecraftiana: true,
    nivelCreditoMin: 9,
    nivelCreditoMax: 30,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: ['arte_oficio_1', 'historia', 'usar_bibliotecas', 'lingua_nativa', 'psicologia'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 2 },
    ],
  },
  {
    id: 'medico',
    name: 'Médico',
    era: 'ambas',
    lovecraftiana: true,
    nivelCreditoMin: 30,
    nivelCreditoMax: 80,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: ['ciencia_1', 'ciencia_2', 'medicina', 'lingua_outra_1', 'primeiros_socorros', 'psicologia'],
    escolhasPericias: [{ tipo: 'qualquer', quantidade: 2 }],
  },
  {
    id: 'membro_tribo',
    name: 'Membro de Tribo',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 0,
    nivelCreditoMax: 15,
    pointsFormulaKey: 'edu_2_des_or_for_2',
    periciasOcupacionais: ['encontrar', 'escalar', 'escutar', 'mundo_natural', 'natacao', 'ocultismo', 'sobrevivencia'],
    escolhasPericias: [{ tipo: 'especifica', quantidade: 1, opcoes: ['arremessar', 'lutar_briga'] }],
  },
  {
    id: 'missionario',
    name: 'Missionário',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 0,
    nivelCreditoMax: 30,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: ['arte_oficio_1', 'consertos_mecanicos', 'medicina', 'mundo_natural', 'primeiros_socorros'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 2 },
    ],
  },
  {
    id: 'musico',
    name: 'Músico',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 9,
    nivelCreditoMax: 30,
    pointsFormulaKey: 'edu_2_pod_des_2',
    periciasOcupacionais: ['arte_oficio_1', 'escutar', 'psicologia'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 4 },
    ],
  },
  {
    id: 'oficial_policia',
    name: 'Oficial de Polícia',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 9,
    nivelCreditoMax: 30,
    pointsFormulaKey: 'edu_2_des_or_for_2',
    periciasOcupacionais: ['armas_fogo_pistolas', 'direito', 'encontrar', 'lutar_briga', 'primeiros_socorros', 'psicologia'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 1, opcoes: INTERPESSOAL },
      { tipo: 'especifica', quantidade: 1, opcoes: ['dirigir_automoveis', 'cavalgar'] },
    ],
  },
  {
    id: 'oficial_militar',
    name: 'Oficial Militar',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 20,
    nivelCreditoMax: 70,
    pointsFormulaKey: 'edu_2_des_or_for_2',
    periciasOcupacionais: ['armas_fogo_pistolas', 'contabilidade', 'navegacao', 'psicologia', 'sobrevivencia'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 2, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 1 },
    ],
  },
  {
    id: 'parapsicologo',
    name: 'Parapsicólogo',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 9,
    nivelCreditoMax: 30,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: [
      'antropologia',
      'arte_oficio_1',
      'historia',
      'usar_bibliotecas',
      'ocultismo',
      'lingua_outra_1',
      'psicologia',
    ],
    escolhasPericias: [{ tipo: 'qualquer', quantidade: 1 }],
  },
  {
    id: 'piloto',
    name: 'Piloto',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 20,
    nivelCreditoMax: 70,
    pointsFormulaKey: 'edu_2_des_2',
    periciasOcupacionais: [
      'consertos_eletricos',
      'consertos_mecanicos',
      'navegacao',
      'operar_maquinario',
      'pilotar',
      'ciencia_1',
    ],
    escolhasPericias: [{ tipo: 'qualquer', quantidade: 2 }],
  },
  {
    id: 'professor',
    name: 'Professor',
    era: 'ambas',
    lovecraftiana: true,
    nivelCreditoMin: 20,
    nivelCreditoMax: 70,
    pointsFormulaKey: 'edu_4',
    periciasOcupacionais: ['lingua_nativa', 'lingua_outra_1', 'psicologia', 'usar_bibliotecas'],
    escolhasPericias: [{ tipo: 'qualquer', quantidade: 4 }],
  },
  {
    id: 'profissional_entretenimento',
    name: 'Profissional de Entretenimento',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 9,
    nivelCreditoMax: 70,
    pointsFormulaKey: 'edu_2_apa_2',
    periciasOcupacionais: ['arte_oficio_1', 'disfarce', 'escutar', 'psicologia'],
    escolhasPericias: [
      { tipo: 'interpessoal', quantidade: 2, opcoes: INTERPESSOAL },
      { tipo: 'qualquer', quantidade: 2 },
    ],
  },
  {
    id: 'soldado',
    name: 'Soldado',
    era: 'ambas',
    lovecraftiana: false,
    nivelCreditoMin: 9,
    nivelCreditoMax: 30,
    pointsFormulaKey: 'edu_2_des_or_for_2',
    periciasOcupacionais: ['armas_fogo_rifles', 'esquivar', 'furtividade', 'lutar_briga', 'sobrevivencia'],
    escolhasPericias: [
      { tipo: 'especifica', quantidade: 1, opcoes: ['escalar', 'natacao'] },
      { tipo: 'especifica', quantidade: 2, opcoes: ['consertos_mecanicos', 'lingua_outra_1', 'primeiros_socorros'] },
    ],
  },
];

export interface CoC7eAgeBracket {
  faixa: string;
  min: number;
  max: number;
  verificacoesEDU: number;
  reducaoEDU: number;
  reducaoFisicaTotal: number;
  atributosFisicos: CoC7eAttrId[];
  reducaoAPA: number;
  reducaoMOV: number;
  sorteEspecial: string | null;
}

export const COC7E_AGE_MODIFIERS: CoC7eAgeBracket[] = [
  { faixa: '15-19', min: 15, max: 19, verificacoesEDU: 0, reducaoEDU: 5, reducaoFisicaTotal: 5, atributosFisicos: ['for', 'tam'], reducaoAPA: 0, reducaoMOV: 0, sorteEspecial: 'Jogue 2x (3d6×5) e fique com o maior valor.' },
  { faixa: '20-39', min: 20, max: 39, verificacoesEDU: 1, reducaoEDU: 0, reducaoFisicaTotal: 0, atributosFisicos: [], reducaoAPA: 0, reducaoMOV: 0, sorteEspecial: null },
  { faixa: '40-49', min: 40, max: 49, verificacoesEDU: 2, reducaoEDU: 0, reducaoFisicaTotal: 5, atributosFisicos: ['for', 'con', 'des'], reducaoAPA: 5, reducaoMOV: 1, sorteEspecial: null },
  { faixa: '50-59', min: 50, max: 59, verificacoesEDU: 3, reducaoEDU: 0, reducaoFisicaTotal: 10, atributosFisicos: ['for', 'con', 'des'], reducaoAPA: 10, reducaoMOV: 2, sorteEspecial: null },
  { faixa: '60-69', min: 60, max: 69, verificacoesEDU: 4, reducaoEDU: 0, reducaoFisicaTotal: 20, atributosFisicos: ['for', 'con', 'des'], reducaoAPA: 15, reducaoMOV: 3, sorteEspecial: null },
  { faixa: '70-79', min: 70, max: 79, verificacoesEDU: 4, reducaoEDU: 0, reducaoFisicaTotal: 40, atributosFisicos: ['for', 'con', 'des'], reducaoAPA: 20, reducaoMOV: 4, sorteEspecial: null },
  { faixa: '80-90', min: 80, max: 90, verificacoesEDU: 4, reducaoEDU: 0, reducaoFisicaTotal: 80, atributosFisicos: ['for', 'con', 'des'], reducaoAPA: 25, reducaoMOV: 5, sorteEspecial: null },
];

export function getCoC7eAgeBracket(age: number): CoC7eAgeBracket {
  const clamped = Math.max(15, Math.min(90, Math.floor(age || 25)));
  return (
    COC7E_AGE_MODIFIERS.find((b) => clamped >= b.min && clamped <= b.max) || COC7E_AGE_MODIFIERS[1]
  );
}

export function computeCoC7eDamageBonus(forVal: number, tamVal: number): { dx: string; corpo: number } {
  const sum = (Number(forVal) || 0) + (Number(tamVal) || 0);
  if (sum <= 64) return { dx: '-2', corpo: -2 };
  if (sum <= 84) return { dx: '-1', corpo: -1 };
  if (sum <= 124) return { dx: '0', corpo: 0 };
  if (sum <= 164) return { dx: '+1d4', corpo: 1 };
  if (sum <= 204) return { dx: '+1d6', corpo: 2 };
  const extraSteps = Math.ceil((sum - 204) / 80);
  return { dx: `+${1 + extraSteps}d6`, corpo: 2 + extraSteps };
}

export function computeCoC7eFinances(
  era: CoC7eEra,
  nc: number
): { padrao: string; nivelGastos: string; dinheiro: string; patrimonio: string } {
  const v = Math.max(0, Math.min(99, Math.floor(Number(nc) || 0)));
  const fmt = (n: number) => `$${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}`;
  if (era === 'Moderna') {
    if (v === 0) return { padrao: 'Pobretão', nivelGastos: '$10', dinheiro: '$10', patrimonio: '$0' };
    if (v <= 9) return { padrao: 'Pobre', nivelGastos: '$40', dinheiro: fmt(v * 20), patrimonio: fmt(v * 200) };
    if (v <= 49) return { padrao: 'Médio', nivelGastos: '$200', dinheiro: fmt(v * 40), patrimonio: fmt(v * 1000) };
    if (v <= 89) return { padrao: 'Abastado', nivelGastos: '$1.000', dinheiro: fmt(v * 100), patrimonio: fmt(v * 10000) };
    if (v <= 98) return { padrao: 'Rico', nivelGastos: '$5.000', dinheiro: fmt(v * 400), patrimonio: fmt(v * 40000) };
    return { padrao: 'Ricaço', nivelGastos: '$100.000', dinheiro: '$1.000.000', patrimonio: '$100.000.000' };
  }
  if (v === 0) return { padrao: 'Pobretão', nivelGastos: '$0,50', dinheiro: '$0,50', patrimonio: '$0' };
  if (v <= 9) return { padrao: 'Pobre', nivelGastos: '$2', dinheiro: fmt(v * 1), patrimonio: fmt(v * 10) };
  if (v <= 49) return { padrao: 'Médio', nivelGastos: '$10', dinheiro: fmt(v * 2), patrimonio: fmt(v * 50) };
  if (v <= 89) return { padrao: 'Abastado', nivelGastos: '$50', dinheiro: fmt(v * 5), patrimonio: fmt(v * 500) };
  if (v <= 98) return { padrao: 'Rico', nivelGastos: '$250', dinheiro: fmt(v * 20), patrimonio: fmt(v * 2000) };
  return { padrao: 'Ricaço', nivelGastos: '$5.000', dinheiro: '$50.000', patrimonio: '$5.000.000' };
}

export const COC7E_BACKGROUND_TABLES = {
  ideologiaCrenças: [
    'Existe um poder superior que você venera e para o qual ora',
    'A humanidade pode viver bem sem religiões (ateu/humanista/secularista)',
    'A ciência tem todas as respostas',
    'Acredita no destino (carma, superstições)',
    'Membro de uma sociedade ou sociedade secreta',
    'Há um mal da sociedade que deve ser eliminado',
    'O oculto (astrologia, espiritualismo, tarô)',
    'Política (conservador, socialista, liberal)',
    'Dinheiro é poder, e vou conseguir tanto quanto puder',
    'Militante / Ativista',
  ],
  pessoasSignificativasQuem: [
    'Pais (mãe, pai, madrasta)',
    'Avós',
    'Irmão ou irmã',
    'Filho ou filha',
    'Companheiro (cônjuge, noivo, amante)',
    'Pessoa que lhe ensinou sua mais alta perícia ocupacional',
    'Amigo de infância',
    'Uma pessoa famosa (ídolo ou herói)',
    'Um colega investigador na mesa',
    'Um PNJ escolhido pelo Guardião',
  ],
  pessoasSignificativasMotivo: [
    'Você está em dívida para com eles',
    'Eles te ensinaram algo fundamental',
    'Eles dão significado à sua vida',
    'Você os prejudicou e busca reconciliação',
    'Vivência compartilhada em momentos difíceis',
    'Você procura se provar para eles',
    'Você os idolatra',
    'Um sentimento de arrependimento',
    'Você quer provar que é melhor do que eles',
    'Eles o traíram e você busca vingança',
  ],
  locaisImportantes: [
    'Seu lugar de aprendizagem (escola, universidade)',
    'Sua cidade natal',
    'O lugar em que conheceu seu primeiro amor',
    'Um lugar para contemplação silenciosa',
    'Um lugar para se socializar (clube, bar)',
    'Um lugar relacionado à sua ideologia/crença',
    'O túmulo de uma pessoa significativa',
    'A casa de sua família',
    'O lugar onde foi mais feliz na vida',
    'Seu local de trabalho',
  ],
  pertencesQueridos: [
    'Um item conectado com sua perícia mais alta',
    'Um item essencial para sua ocupação',
    'Uma lembrança de infância',
    'Uma lembrança de uma pessoa que partiu',
    'Algo dado por sua Pessoa Significativa',
    'Sua coleção pessoal',
    'Algo que você encontrou e não sabe o que é',
    'Um item esportivo',
    'Uma arma pessoal',
    'Um animal de estimação',
  ],
  caracteristicas: [
    'Generoso',
    'Bom com Animais',
    'Sonhador',
    'Hedonista',
    'Apostador e amante do perigo',
    'Bom Cozinheiro',
    'Galanteador(a)',
    'Leal',
    'Boa reputação',
    'Ambicioso',
  ],
};

export interface CoC7eHomebrewDoc {
  id: string;
  systemId: 'coc_7e_ptbr';
  category: 'occupation';
  name: string;
  scope: 'personal' | 'campaign';
  campaignId?: string;
  gmUid?: string;
  creatorUid: string;
  creatorName: string;
  payloadJson: string;
  updatedAtMs: number;
}

export interface CoC7eBuildState {
  era: CoC7eEra;
  occupationId: string;
  age: number;
  chosenExtraSkills: CoC7eSkillId[];
  applyAgeModifiers?: boolean;
  appliedAgeApaDelta?: number;
  appliedAgeEduDelta?: number;
  backgroundSummary?: string;
}

const LOCAL_COC7E_HB_PREFIX = 'folio_vtt_coc7e_homebrew_v1_';

export function loadLocalCoC7eHomebrews(userId?: string): CoC7eHomebrewDoc[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_COC7E_HB_PREFIX}${userId || 'anon'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CoC7eHomebrewDoc =>
        item &&
        typeof item === 'object' &&
        item.systemId === 'coc_7e_ptbr' &&
        typeof item.id === 'string' &&
        typeof item.payloadJson === 'string'
    );
  } catch {
    return [];
  }
}

export function saveLocalCoC7eHomebrew(docItem: CoC7eHomebrewDoc, userId?: string): CoC7eHomebrewDoc[] {
  const existing = loadLocalCoC7eHomebrews(userId);
  const next = [docItem, ...existing.filter((x) => x.id !== docItem.id)];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${LOCAL_COC7E_HB_PREFIX}${userId || 'anon'}`, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function deleteLocalCoC7eHomebrew(ruleId: string, userId?: string): CoC7eHomebrewDoc[] {
  const next = loadLocalCoC7eHomebrews(userId).filter((x) => x.id !== ruleId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${LOCAL_COC7E_HB_PREFIX}${userId || 'anon'}`, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function mergeCoC7eOccupations(homebrews: CoC7eHomebrewDoc[]): CoC7eOccupationRule[] {
  const list: CoC7eOccupationRule[] = [...COC7E_OFFICIAL_OCCUPATIONS];
  const seen = new Set<string>();
  for (const hb of [...homebrews].sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0))) {
    if (!hb || seen.has(hb.id)) continue;
    seen.add(hb.id);
    try {
      const parsed = JSON.parse(hb.payloadJson) as Partial<CoC7eOccupationRule>;
      list.push({
        id: hb.id,
        name: String(parsed.name || hb.name || 'Ocupação Homebrew'),
        era: parsed.era === 'moderna' ? 'moderna' : 'ambas',
        lovecraftiana: Boolean(parsed.lovecraftiana),
        nivelCreditoMin: Math.max(0, Math.min(99, Number(parsed.nivelCreditoMin) || 0)),
        nivelCreditoMax: Math.max(0, Math.min(99, Number(parsed.nivelCreditoMax) || 50)),
        pointsFormulaKey:
          parsed.pointsFormulaKey && COC7E_OCC_POINTS_FORMULAS[parsed.pointsFormulaKey]
            ? parsed.pointsFormulaKey
            : 'edu_4',
        periciasOcupacionais: Array.isArray(parsed.periciasOcupacionais) ? parsed.periciasOcupacionais : [],
        escolhasPericias: Array.isArray(parsed.escolhasPericias) ? parsed.escolhasPericias : [],
        isHomebrew: true,
        homebrewScope: hb.scope,
        creatorName: hb.creatorName,
      });
    } catch {
      // Ignore
    }
  }
  return list;
}

// -----------------------------------------------------------------------------
// Sheet Block Read / Apply / Sync / Development Phase
// -----------------------------------------------------------------------------
const AUTO_START = '=== AUTOMAÇÃO CHAMADO DE CTHULHU 7ª ED. ===';
const AUTO_END = '=== NOTAS DO INVESTIGADOR ===';

function norm(s: string): string {
  return String(s || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function findIdx(blocks: SheetBlock[], label: string): number {
  const t = norm(label);
  return blocks.findIndex((b) => norm(b.label) === t);
}

function preserveNotes(existing: string | undefined, autoBody: string): string {
  const raw = String(existing || '');
  const endIdx = raw.indexOf(AUTO_END);
  const startIdx = raw.indexOf(AUTO_START);
  let manual = '';
  if (endIdx >= 0) manual = raw.slice(endIdx + AUTO_END.length).trim();
  else if (startIdx < 0) manual = raw.trim();
  return `${AUTO_START}\n${autoBody.trim()}\n\n${AUTO_END}${manual ? `\n${manual}` : '\n'}`;
}

export function readCoC7eBuildStateFromBlocks(
  blocks: SheetBlock[],
  occupations: CoC7eOccupationRule[] = COC7E_OFFICIAL_OCCUPATIONS
): CoC7eBuildState {
  const occIdx = findIdx(blocks, 'Ocupação');
  const ageIdx = findIdx(blocks, 'Idade');
  const eraIdx = findIdx(blocks, 'Era');
  const currentAge = ageIdx >= 0 ? Math.max(15, Math.min(90, Math.floor(Number(blocks[ageIdx].value) || 25))) : 25;
  const currentEra: CoC7eEra = eraIdx >= 0 && norm(blocks[eraIdx].text || '') === 'moderna' ? 'Moderna' : '1920s';

  if (occIdx >= 0 && blocks[occIdx].coc7eBuildJson) {
    try {
      const parsed = JSON.parse(blocks[occIdx].coc7eBuildJson!) as CoC7eBuildState;
      return {
        ...parsed,
        age: currentAge,
        era: parsed.era || currentEra,
        chosenExtraSkills: Array.isArray(parsed.chosenExtraSkills) ? parsed.chosenExtraSkills : [],
      };
    } catch {
      // Fallback
    }
  }

  const occText = occIdx >= 0 ? String(blocks[occIdx].text || '') : '';
  const matched = occupations.find((o) => norm(o.name) === norm(occText));

  return {
    era: currentEra,
    occupationId: matched?.id || 'detetive_particular',
    age: currentAge,
    chosenExtraSkills: [],
    applyAgeModifiers: false,
  };
}

export function syncCoC7eDerivedFieldsOnBlocks(blocks: SheetBlock[]): SheetBlock[] {
  const next = blocks.map((b) => ({
    ...b,
    tableRows: b.tableRows ? b.tableRows.map((r) => [...r]) : undefined,
  }));

  const forIdx = findIdx(next, 'Força');
  const tamIdx = findIdx(next, 'Tamanho');
  const dxIdx = findIdx(next, 'Dano Extra (DX)');
  if (forIdx >= 0 && tamIdx >= 0 && dxIdx >= 0) {
    const { dx } = computeCoC7eDamageBonus(Number(next[forIdx].value) || 50, Number(next[tamIdx].value) || 65);
    next[dxIdx].text = dx;
  }

  // Sync Finances table from Nível de Crédito + Era
  const eraIdx = findIdx(next, 'Era');
  const ncIdx = findIdx(next, 'Nível de Crédito');
  const finIdx = findIdx(next, 'Finanças & Padrão de Vida');
  if (ncIdx >= 0 && finIdx >= 0 && next[finIdx].type === 'table') {
    const era: CoC7eEra = eraIdx >= 0 && norm(next[eraIdx].text || '') === 'moderna' ? 'Moderna' : '1920s';
    const fin = computeCoC7eFinances(era, Number(next[ncIdx].value) || 0);
    next[finIdx].tableRows = [
      ['Padrão de Vida', fin.padrao],
      ['Nível de Gastos Diários', fin.nivelGastos],
      ['Dinheiro Disponível', fin.dinheiro],
      ['Patrimônio Total', fin.patrimonio],
    ];
  }

  return recalculateDerivedBars(next);
}

export function applyCoC7eBuildToBlocks(
  blocks: SheetBlock[],
  build: CoC7eBuildState,
  occupations: CoC7eOccupationRule[] = COC7E_OFFICIAL_OCCUPATIONS,
  options?: {
    rolledAttrs?: Partial<Record<CoC7eAttrId, number>>;
    rolledLuck?: number;
    resetResourcesToMax?: boolean;
  }
): SheetBlock[] {
  const prev = readCoC7eBuildStateFromBlocks(blocks, occupations);
  const next = blocks.map((b) => ({
    ...b,
    tableRows: b.tableRows ? b.tableRows.map((r) => [...r]) : undefined,
  }));

  const occ = occupations.find((o) => o.id === build.occupationId);
  const age = Math.max(15, Math.min(90, Math.floor(Number(build.age) || 25)));
  const ageBracket = getCoC7eAgeBracket(age);

  // 1. Optional rolled attributes & luck
  if (options?.rolledAttrs) {
    for (const attr of COC7E_ATTRS) {
      const rolledVal = options.rolledAttrs[attr.id];
      if (typeof rolledVal === 'number' && Number.isFinite(rolledVal)) {
        const idx = findIdx(next, attr.sheetLabel);
        if (idx >= 0) next[idx].value = rolledVal;
      }
    }
  }
  if (typeof options?.rolledLuck === 'number') {
    const luckIdx = findIdx(next, 'Sorte');
    if (luckIdx >= 0) next[luckIdx].value = options.rolledLuck;
  }

  // 2. Reversible Age APA / EDU Modifiers (only if toggled)
  const prevApaDelta = Number(prev.appliedAgeApaDelta || 0);
  const prevEduDelta = Number(prev.appliedAgeEduDelta || 0);
  const newApaDelta = build.applyAgeModifiers ? -ageBracket.reducaoAPA : 0;
  const newEduDelta = build.applyAgeModifiers ? -ageBracket.reducaoEDU : 0;

  if (!options?.rolledAttrs) {
    if (newApaDelta !== prevApaDelta) {
      const idx = findIdx(next, 'Aparência');
      if (idx >= 0) next[idx].value = Math.max(5, (Number(next[idx].value) || 50) + (newApaDelta - prevApaDelta));
    }
    if (newEduDelta !== prevEduDelta) {
      const idx = findIdx(next, 'Educação');
      if (idx >= 0) next[idx].value = Math.max(5, (Number(next[idx].value) || 65) + (newEduDelta - prevEduDelta));
    }
  } else if (build.applyAgeModifiers) {
    if (newApaDelta !== 0) {
      const idx = findIdx(next, 'Aparência');
      if (idx >= 0) next[idx].value = Math.max(5, (Number(next[idx].value) || 50) + newApaDelta);
    }
    if (newEduDelta !== 0) {
      const idx = findIdx(next, 'Educação');
      if (idx >= 0) next[idx].value = Math.max(5, (Number(next[idx].value) || 65) + newEduDelta);
    }
  }

  // 3. Header fields
  const eraIdx = findIdx(next, 'Era');
  if (eraIdx >= 0) next[eraIdx].text = build.era;

  const ageIdx = findIdx(next, 'Idade');
  if (ageIdx >= 0) next[ageIdx].value = age;

  const occIdx = findIdx(next, 'Ocupação');
  if (occIdx >= 0 && occ) next[occIdx].text = occ.name;

  // 4. Occupation Points Formula & Credit Rating Range
  const occPtsIdx = findIdx(next, 'Pontos Ocupacionais');
  if (occPtsIdx >= 0 && occ) {
    const formulaMeta = COC7E_OCC_POINTS_FORMULAS[occ.pointsFormulaKey] || COC7E_OCC_POINTS_FORMULAS.edu_4;
    next[occPtsIdx].valueFormula = formulaMeta.sheetFormula;
    next[occPtsIdx].derivedHint = formulaMeta.label;
  }

  // Clamp Nível de Crédito into occupation minimum if still 0
  const ncIdx = findIdx(next, 'Nível de Crédito');
  if (ncIdx >= 0 && occ && (Number(next[ncIdx].value) || 0) < occ.nivelCreditoMin) {
    next[ncIdx].value = occ.nivelCreditoMin;
  }

  // 5. Summary block
  const summaryIdx = findIdx(next, 'Ocupação, Idade & Desenvolvimento');
  if (summaryIdx >= 0 && summaryIdx < next.length) {
    const occSkillsNames = occ
      ? [...occ.periciasOcupacionais, ...(build.chosenExtraSkills || [])]
          .map((id) => COC7E_SKILL_BY_ID[id]?.name || id)
          .filter((v, i, a) => a.indexOf(v) === i)
      : [];
    const formulaLabel = occ
      ? (COC7E_OCC_POINTS_FORMULAS[occ.pointsFormulaKey] || COC7E_OCC_POINTS_FORMULAS.edu_4).label
      : 'EDU × 4';

    const lines = [
      occ
        ? `▸ OCUPAÇÃO: ${occ.name} (${build.era}) · Crédito: ${occ.nivelCreditoMin}–${occ.nivelCreditoMax} · Pontos: ${formulaLabel}`
        : `▸ ERA: ${build.era}`,
      occSkillsNames.length > 0 ? `  Perícias Ocupacionais: ${occSkillsNames.join(', ')}` : '',
      '',
      `▸ IDADE (${age} anos · Faixa ${ageBracket.faixa}):`,
      `  • Verificações de Melhoria de EDU: ${ageBracket.verificacoesEDU}x`,
      ageBracket.reducaoMOV > 0 ? `  • Redução de MOV aplicada automaticamente: -${ageBracket.reducaoMOV}` : '  • Sem redução de MOV',
      ageBracket.reducaoAPA > 0 ? `  • Penalidade de APA: -${ageBracket.reducaoAPA}` : '',
      ageBracket.reducaoEDU > 0 ? `  • Penalidade de EDU: -${ageBracket.reducaoEDU}` : '',
      ageBracket.reducaoFisicaTotal > 0
        ? `  • Redução Física recomendada: -${ageBracket.reducaoFisicaTotal} pts divididos entre ${ageBracket.atributosFisicos.map((a) => a.toUpperCase()).join('/')}`
        : '',
      ageBracket.sorteEspecial ? `  • Sorte Jovem: ${ageBracket.sorteEspecial}` : '',
      '',
      '▸ FASE DE DESENVOLVIMENTO (CoC 7e):',
      '  • Marque (●) as perícias usadas com sucesso. No fim do capítulo, execute a Fase de Desenvolvimento no construtor (1d100 > Perícia ou > 95 ganha +1d10; atingir 90%+ recupera +2d6 SAN).',
    ].filter((l) => l !== '');

    next[summaryIdx].text = preserveNotes(next[summaryIdx].text, lines.join('\n'));
  }

  // 6. Optional generated background text
  if (build.backgroundSummary) {
    const bioIdx = findIdx(next, 'Antecedentes & Mitologia');
    if (bioIdx >= 0 && next[bioIdx].type === 'text') {
      next[bioIdx].text = build.backgroundSummary;
    }
  }

  // 7. Save build state on Ocupação block
  if (occIdx >= 0) {
    const savedState: CoC7eBuildState = {
      era: build.era,
      occupationId: occ?.id || '',
      age,
      chosenExtraSkills: build.chosenExtraSkills || [],
      applyAgeModifiers: Boolean(build.applyAgeModifiers),
      appliedAgeApaDelta: newApaDelta,
      appliedAgeEduDelta: newEduDelta,
    };
    next[occIdx].coc7eBuildJson = JSON.stringify(savedState);
  }

  const synced = syncCoC7eDerivedFieldsOnBlocks(next);

  if (options?.resetResourcesToMax) {
    const pvIdx = findIdx(synced, 'Pontos de Vida (PV)');
    if (pvIdx >= 0) synced[pvIdx].current = synced[pvIdx].max;
    const pmIdx = findIdx(synced, 'Pontos de Magia (PM)');
    if (pmIdx >= 0) synced[pmIdx].current = synced[pmIdx].max;
    const sanIdx = findIdx(synced, 'Sanidade (SAN)');
    const podIdx = findIdx(synced, 'Poder');
    if (sanIdx >= 0 && podIdx >= 0) {
      synced[sanIdx].current = Math.min(Number(synced[sanIdx].max) || 99, Number(synced[podIdx].value) || 50);
    }
  }

  return synced;
}

export interface CoC7eDevPhaseResult {
  skillName: string;
  prevValue: number;
  roll: number;
  improved: boolean;
  gain: number;
  newValue: number;
  sanMasteryBonus?: number;
}

/**
 * Executes the official Call of Cthulhu 7e Investigator Development Phase on all marked skills:
 * Rolls 1d100 per marked skill (excluding Mythos & Nível de Crédito).
 * If roll > skillValue || roll > 95 -> gains +1d10! If crossing >= 90%, recovers +2d6 SAN!
 */
export function runCoC7eDevelopmentPhase(blocks: SheetBlock[]): {
  nextBlocks: SheetBlock[];
  results: CoC7eDevPhaseResult[];
} {
  const next = blocks.map((b) => ({ ...b }));
  const results: CoC7eDevPhaseResult[] = [];
  const nonDevelopable = new Set(['mythos de cthulhu', 'nivel de credito']);

  let totalSanGain = 0;

  for (const b of next) {
    if (b.type !== 'attribute' || b.section !== 'Perícias' || !b.marked) continue;
    if (nonDevelopable.has(norm(b.label))) {
      b.marked = false;
      continue;
    }
    const prevValue = Math.max(0, Math.min(99, Number(b.value) || 0));
    const roll = Math.floor(Math.random() * 100) + 1;
    const improved = roll > prevValue || roll > 95;
    let gain = 0;
    let newValue = prevValue;
    let sanMasteryBonus: number | undefined;

    if (improved) {
      gain = Math.floor(Math.random() * 10) + 1;
      newValue = Math.min(99, prevValue + gain);
      b.value = newValue;
      // If block had a base formula (Esquivar / Língua Nativa), clear valueFormula once developed past base or bump bonus
      if (b.valueFormula) {
        b.bonus = (Number(b.bonus) || 0) + gain;
      }
      if (prevValue < 90 && newValue >= 90) {
        sanMasteryBonus = Math.floor(Math.random() * 6) + 1 + (Math.floor(Math.random() * 6) + 1);
        totalSanGain += sanMasteryBonus;
      }
    }

    b.marked = false;
    results.push({ skillName: b.label, prevValue, roll, improved, gain, newValue, sanMasteryBonus });
  }

  if (totalSanGain > 0) {
    const sanIdx = findIdx(next, 'Sanidade (SAN)');
    if (sanIdx >= 0) {
      const maxSan = Number(next[sanIdx].max) || 99;
      next[sanIdx].current = Math.min(maxSan, (Number(next[sanIdx].current) || 0) + totalSanGain);
    }
  }

  return { nextBlocks: syncCoC7eDerivedFieldsOnBlocks(next), results };
}
