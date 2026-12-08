import type { SheetBlock } from '../types/vtt';
import { recalculateDerivedBars } from './sheetIntelligence';

export type CpRedSkillBonusTarget =
  | 'Drive Land Vehicle'
  | 'Pilot Air Vehicle (x2)'
  | 'Pilot Sea Vehicle'
  | 'Riding';

export interface CpRedRoleRule {
  id: string;
  name: string;
  roleAbility: string;
  startingRank: number;
  description: string;
  coreFeature: string;
  /** Skills that receive +RoleRank automatically (e.g., Nomad Moto) */
  rankBonusSkills?: string[];
  /** Rank 1..10 summary text */
  rankSummaries: Record<number, string>;
  roleLifepathPrompts: string[];
  isHomebrew?: boolean;
  homebrewScope?: 'personal' | 'campaign';
  creatorName?: string;
}

export const CPRED_OFFICIAL_ROLES: CpRedRoleRule[] = [
  {
    id: 'rockerboy',
    name: 'Rockerboy',
    roleAbility: 'Charismatic Impact',
    startingRank: 4,
    description:
      'Rebeldes, músicos, artistas e influenciadores que usam carisma e arte para mobilizar multidões contra as megacorporações.',
    coreFeature:
      'Charismatic Impact: Role 1d10 + Rank contra DV para influenciar fãs (Fã único DV 8, Pequeno grupo DV 10, Multidão DV 12).',
    rankSummaries: {
      1: 'Pequenos clubes locais; pode pedir pequenos favores a um único fã (DV 8).',
      2: 'Pequenos clubes locais; fãs compram bebidas ou dão informações básicas.',
      3: 'Clubes conhecidos na cidade; convence pequenos grupos (até 6 fãs) a favores simples (DV 10).',
      4: 'Clubes conhecidos; fãs fazem favores maiores e ajudam em pequenos crimes não violentos.',
      5: 'Casas de show médias; influencia multidões inteiras em shows (DV 12) e cria distrações.',
      6: 'Casas de show médias; fãs aceitam riscos reais por você.',
      7: 'Grandes casas de show; fãs escondem você ou iniciam protestos.',
      8: 'Grandes casas de show; influência regional massiva.',
      9: 'Estádios e turnês internacionais; multidões iniciam rebeliões ou bloqueios.',
      10: 'Lenda viva global; fãs arriscam a própria vida e enfrentam corporações inteiras por você.',
    },
    roleLifepathPrompts: [
      'Tipo de Rockerboy (Músico, Poeta, Hacker Artista, etc.)',
      'Você faz parte de um grupo ou é artista solo?',
      'Onde você se apresenta?',
      'Quem está atrás de você?',
    ],
  },
  {
    id: 'solo',
    name: 'Solo',
    roleAbility: 'Combat Awareness',
    startingRank: 4,
    description:
      'Mercenários, guarda-costas e assassinos profissionais treinados para sobreviver e dominar o campo de batalha.',
    coreFeature:
      'Combat Awareness: Pool igual ao Rank para distribuir no turno entre Damage Deflection (2 pts = -1 dano), Fumble Recovery (4 pts = ignora 1 natural), Initiative Reaction (1 pt = +1 Iniciativa), Precision Attack (3 pts = +1 ataque), Spot Weakness (1 pt = +1 dano), Threat Detection (1 pt = +1 Percepção).',
    rankSummaries: Object.fromEntries(
      Array.from({ length: 10 }, (_, i) => [
        i + 1,
        `Combat Awareness Pool: ${i + 1} ponto(s) distribuíveis entre Iniciativa, Percepção, Dano, Precisão, Deflexão de Dano e Recuperação de Falha Crítica.`,
      ])
    ),
    roleLifepathPrompts: [
      'Tipo de Solo (Guarda-costas, Mercenário de Rua, Operador Corporativo, etc.)',
      'Qual é sua bússola moral?',
      'Qual seu território de atuação?',
      'Quem está caçando você?',
    ],
  },
  {
    id: 'netrunner',
    name: 'Netrunner',
    roleAbility: 'Interface',
    startingRank: 4,
    description:
      'Hackers neurais que invadem arquiteturas NET locais com cyberdecks para controlar câmeras, drones e roubar dados.',
    coreFeature:
      'Interface: Permite realizar Ações de NET (Backdoor, Cloak, Control, Eye-Dee, Pathfinder, Scanner, Slide, Virus, Zap) somando 1d10 + Interface Rank.',
    rankSummaries: {
      1: '2 Ações de NET por turno. Roll Interface = 1d10 + 1.',
      2: '2 Ações de NET por turno. Roll Interface = 1d10 + 2.',
      3: '2 Ações de NET por turno. Roll Interface = 1d10 + 3.',
      4: '3 Ações de NET por turno. Roll Interface = 1d10 + 4.',
      5: '3 Ações de NET por turno. Roll Interface = 1d10 + 5.',
      6: '3 Ações de NET por turno. Roll Interface = 1d10 + 6.',
      7: '4 Ações de NET por turno. Roll Interface = 1d10 + 7.',
      8: '4 Ações de NET por turno. Roll Interface = 1d10 + 8.',
      9: '4 Ações de NET por turno. Roll Interface = 1d10 + 9.',
      10: '5 Ações de NET por turno. Roll Interface = 1d10 + 10.',
    },
    roleLifepathPrompts: [
      'Tipo de Netrunner (Freelancer, Hacktivista, Corporativo, etc.)',
      'Trabalha com parceiro ou solo?',
      'Como é seu espaço de trabalho?',
      'Quem são seus clientes e inimigos?',
    ],
  },
  {
    id: 'tech',
    name: 'Tech',
    roleAbility: 'Maker',
    startingRank: 4,
    description:
      'Engenheiros, mecânicos e inventores capazes de consertar, aprimorar, fabricar e inventar armas, veículos e cyberwares.',
    coreFeature:
      'Maker: A cada Rank ganha 2 pontos para distribuir entre Field, Upgrade, Fabrication e Invention Expertise (máx. por especialidade = Rank atual).',
    rankSummaries: Object.fromEntries(
      Array.from({ length: 10 }, (_, i) => [
        i + 1,
        `Maker Rank ${i + 1}: ${(i + 1) * 2} pontos distribuíveis entre Field, Upgrade, Fabrication e Invention Expertise (máx. ${i + 1} por especialidade).`,
      ])
    ),
    roleLifepathPrompts: [
      'Tipo de Tech (Ciberware, Armas, Veículos, Sucateiro, etc.)',
      'Trabalha com parceiro ou sozinho?',
      'Como é sua oficina?',
      'Quem são seus clientes e onde consegue peças?',
    ],
  },
  {
    id: 'medtech',
    name: 'Medtech',
    roleAbility: 'Medicine',
    startingRank: 4,
    description:
      'Médicos de rua, paramédicos da Trauma Team e cirurgiões clandestinos especialistas em remendar carne e cromo.',
    coreFeature:
      'Medicine: A cada Rank ganha 1 ponto para distribuir entre Surgery (+2 em Cirurgia por ponto), Pharmaceuticals (drogas médicas) e Cryosystem Operation (Cryopumps/Cryotanks).',
    rankSummaries: Object.fromEntries(
      Array.from({ length: 10 }, (_, i) => [
        i + 1,
        `Medicine Rank ${i + 1}: ${i + 1} ponto(s) distribuíveis entre Surgery (+2 Cirurgia/pt), Pharmaceuticals (1 receita/pt) e Cryosystem Operation.`,
      ])
    ),
    roleLifepathPrompts: [
      'Tipo de Medtech (Cirurgião de Rua, Trauma Team, Ripperdoc, etc.)',
      'Trabalha com parceiro?',
      'Como é sua clínica/espaço?',
      'Quem são seus clientes e onde consegue suprimentos?',
    ],
  },
  {
    id: 'media',
    name: 'Media',
    roleAbility: 'Credibility',
    startingRank: 4,
    description:
      'Repórteres investigativos, streamers e denunciantes que derrubam impérios expondo a verdade nas ruas e na Data Pool.',
    coreFeature:
      'Credibility: Coleta rumores passivos (1d10 + Rank), acessa fontes exclusivas e publica matérias capazes de convencer o público e gerar impacto real.',
    rankSummaries: {
      1: 'Audiência: Bairro / Blogueiro local. Rumor Passivo: 1d10+1.',
      2: 'Audiência: Comunidade local. Acesso a fontes de rua.',
      3: 'Audiência: Cidade (pequeno alcance). Matérias atingem milhares.',
      4: 'Audiência: Repórter respeitado na cidade. Fontes confiam na sua proteção.',
      5: 'Audiência: Toda a cidade; matérias pressionam políticos e corporações locais.',
      6: 'Audiência: Regional; forte impacto na opinião pública.',
      7: 'Audiência: Celebridade nacional; fontes corporativas vazam segredos.',
      8: 'Audiência: Grande nome nacional; investigações derrubam executivos.',
      9: 'Audiência: Referência internacional; milhões acompanham suas transmissões.',
      10: 'Audiência: Lenda global da imprensa; uma matéria derruba governos ou megacorporações.',
    },
    roleLifepathPrompts: [
      'Tipo de Media (Blogger, Repórter Investigativo, Documentarista, etc.)',
      'Como sua mídia chega ao público?',
      'Qual sua ética jornalística?',
      'Que tipo de histórias você cobre?',
    ],
  },
  {
    id: 'exec',
    name: 'Exec',
    roleAbility: 'Teamwork',
    startingRank: 4,
    description:
      'Executivos corporativos com recursos da empresa, moradia gratuita, plano Trauma Team e equipe subordinada.',
    coreFeature:
      'Teamwork: Concede benefícios corporativos (moradia gratuita, cobertura Trauma Team e membros de equipe subordinados conforme o Rank).',
    rankSummaries: {
      1: '1 Membro de Equipe subordinado. Businesswear gratuito. Moradia: Cube/Cargo.',
      2: '1 Membro de Equipe. Corporate Conapt (grátis).',
      3: '1 Membro de Equipe. Corporate Conapt (grátis).',
      4: '1 Membro de Equipe. Corporate Conapt (grátis) + Trauma Team Silver.',
      5: '2 Membros de Equipe subordinados. Corporate Conapt + Trauma Team Silver.',
      6: '2 Membros de Equipe. Corporate Beaverville House (grátis) + Trauma Team Silver.',
      7: '2 Membros de Equipe. Beaverville House + Trauma Team Executive (grátis).',
      8: '2 Membros de Equipe. Corporate Beaverville McMansion (grátis) + Trauma Team Executive.',
      9: '3 Membros de Equipe subordinados. Beaverville McMansion + Trauma Team Executive.',
      10: '3 Membros de Equipe. Executive Zone Penthouse (grátis) + Trauma Team Executive.',
    },
    roleLifepathPrompts: [
      'Tipo de Corporação',
      'Qual sua divisão?',
      'Quão ética é sua corporação?',
      'Onde fica a sede e quem está tentando te derrubar?',
    ],
  },
  {
    id: 'lawman',
    name: 'Lawman',
    roleAbility: 'Backup',
    startingRank: 4,
    description:
      'Policiais da NCPD, seguranças corporativos e agentes federais capazes de chamar reforços armados em situações críticas.',
    coreFeature:
      'Backup: Use uma Ação para chamar reforços (1d10 <= Rank). Se passar, reforços chegam em 1d6 rodadas conforme seu nível de autoridade.',
    rankSummaries: {
      1: 'Reforço (1d10 <= 1): 2 Policiais/Seguranças básicos (SP 7) em 1d6 rodadas.',
      2: 'Reforço (1d10 <= 2): 2 Policiais/Seguranças básicos (SP 7).',
      3: 'Reforço (1d10 <= 3): 4 Oficiais de Patrulha (SP 11, Kevlar e pistolas/espingardas).',
      4: 'Reforço (1d10 <= 4): 4 Oficiais de Patrulha equipados (SP 11).',
      5: 'Reforço (1d10 <= 5): 2 Oficiais Pesados NCPD/SWAT (SP 13, rifles de assalto).',
      6: 'Reforço (1d10 <= 6): 2 Oficiais Pesados com suporte tático (SP 13).',
      7: 'Reforço (1d10 <= 7): 2 Oficiais Pesados + viatura blindada.',
      8: 'Reforço (1d10 <= 8): 4 Agentes Táticos Pesados (C-SWAT / Elite) + suporte aéreo AV-4.',
      9: 'Reforço (1d10 <= 9): Esquadrão MAX-TAC ou Equipe de Operações Especiais de elite.',
      10: 'Reforço (sucesso garantido): Força máxima MAX-TAC / Militar pesada imediata.',
    },
    roleLifepathPrompts: [
      'Qual sua posição na força?',
      'Qual sua jurisdição?',
      'Quão corrupto é seu departamento?',
      'Quem está atrás de você e quem são seus alvos?',
    ],
  },
  {
    id: 'fixer',
    name: 'Fixer',
    roleAbility: 'Operator',
    startingRank: 4,
    description:
      'Negociantes, atravessadores e corretores do mercado negro que conseguem qualquer item, contato ou serviço em Night City.',
    coreFeature:
      'Operator: Concede Contatos, Reach (comprar itens raros sem Night Market), Haggle (1d10 + COOL + Trading + Rank) e Grease (idiomas e etiqueta cultural).',
    rankSummaries: {
      1: 'Reach: até 100 eb (Premium). Grease: +1 Idioma (Nv 4). Haggle: 10% desconto/lucro.',
      2: 'Reach: até 100 eb. Contatos locais em gangues e lojas de esquina.',
      3: 'Reach: até 500 eb (Expensive). Haggle: 10% desconto ou 1 item grátis a cada 5.',
      4: 'Reach: até 500 eb (Expensive). Grease: +1 Idioma adicional (Nv 4).',
      5: 'Reach: até 1.000 eb (Very Expensive). Pode organizar 1 Night Market por mês.',
      6: 'Reach: até 1.000 eb. Haggle: 20% desconto/lucro em negociações.',
      7: 'Reach: até 5.000 eb (Luxury). Contatos em megacorporações e sindicatos.',
      8: 'Reach: até 5.000 eb (Luxury). Grease: +1 Idioma adicional (Nv 4).',
      9: 'Reach: Super Luxury (10.000+ eb). Acesso a protótipos.',
      10: 'Reach: Ilimitado (Super Luxury). Rei do Mercado Negro; Night Markets lendários.',
    },
    roleLifepathPrompts: [
      'Tipo de Fixer (Corretor, Contrabandista, Agenciador, etc.)',
      'Trabalha com parceiro?',
      'Como é seu escritório?',
      'Quem são seus clientes e inimigos?',
    ],
  },
  {
    id: 'nomad',
    name: 'Nomad',
    roleAbility: 'Moto',
    startingRank: 4,
    description:
      'Pilotos, contrabandistas de estrada e membros de clãs nômades com acesso a veículos modificados da frota da família.',
    coreFeature:
      'Moto: Soma o Rank de Moto automaticamente em Drive Land Vehicle, Pilot Air Vehicle, Pilot Sea Vehicle e Riding. Ganha 1 veículo ou upgrade da Família por Rank.',
    rankBonusSkills: [
      'Drive Land Vehicle',
      'Pilot Air Vehicle (x2)',
      'Pilot Sea Vehicle',
      'Riding',
    ],
    rankSummaries: {
      1: '+1 em pilotagem. 1 veículo básico da Família (Compact Groundcar, Gyrocopter, Jetski ou Roadbike).',
      2: '+2 em pilotagem. 2 veículos/upgrades de Rank 1.',
      3: '+3 em pilotagem. 3 veículos/upgrades de Rank 1.',
      4: '+4 em pilotagem. 4 veículos/upgrades de Rank 1.',
      5: '+5 em pilotagem. Desbloqueia Rank 5 (High Perf. Groundcar, Helicopter, Speedboat, Superbike, blindagem/armas).',
      6: '+6 em pilotagem. 6 veículos/upgrades (até Rank 5).',
      7: '+7 em pilotagem. Desbloqueia Rank 7 (AV-4 Aerodyne, Aerozep, Yacht, metralhadora pesada montada).',
      8: '+8 em pilotagem. 8 veículos/upgrades (até Rank 7).',
      9: '+9 em pilotagem. 9 veículos/upgrades (até Rank 7).',
      10: '+10 em pilotagem. Rank 10 (Líder de Frota; acesso a veículos militares/corporativos de topo).',
    },
    roleLifepathPrompts: [
      'Tamanho do Clã Nômade',
      'O clã atua em terra, mar ou ar?',
      'Qual sua função no clã?',
      'Qual a filosofia do clã e quem é o inimigo?',
    ],
  },
];

export const CPRED_LIFEPATH_TABLES = {
  culturalOrigins: [
    { name: 'North American', languages: ['Chinese', 'Cree', 'Creole', 'English', 'French', 'Navajo', 'Spanish'] },
    { name: 'South/Central American', languages: ['Creole', 'English', 'German', 'Guarani', 'Mayan', 'Portuguese', 'Quechua', 'Spanish'] },
    { name: 'Western European', languages: ['Dutch', 'English', 'French', 'German', 'Italian', 'Norwegian', 'Portuguese', 'Spanish'] },
    { name: 'Eastern European', languages: ['English', 'Finnish', 'Polish', 'Romanian', 'Russian', 'Ukrainian'] },
    { name: 'Middle Eastern/North African', languages: ['Arabic', 'Berber', 'English', 'Farsi', 'French', 'Hebrew', 'Turkish'] },
    { name: 'Sub-Saharan African', languages: ['Arabic', 'English', 'French', 'Hausa', 'Lingala', 'Oromo', 'Portuguese', 'Swahili', 'Twi', 'Yoruba'] },
    { name: 'South Asian', languages: ['Bengali', 'Dari', 'English', 'Hindi', 'Nepali', 'Sinhalese', 'Tamil', 'Urdu'] },
    { name: 'South East Asian', languages: ['Arabic', 'Burmese', 'English', 'Filipino', 'Hindi', 'Indonesian', 'Khmer', 'Malayan', 'Vietnamese'] },
    { name: 'East Asian', languages: ['Cantonese Chinese', 'English', 'Japanese', 'Korean', 'Mandarin Chinese', 'Mongolian'] },
    { name: 'Oceania/Pacific Islander', languages: ['English', 'French', 'Hawaiian', 'Maori', 'Pama-Nyungan', 'Tahitian'] },
  ],
  personality: [
    'Shy and secretive',
    'Rebellious, antisocial, and violent',
    'Arrogant, proud, and aloof',
    'Moody, rash, and headstrong',
    'Picky, fussy, and nervous',
    'Stable and serious',
    'Silly and fluff-headed',
    'Sneaky and deceptive',
    'Intellectual and detached',
    'Friendly and outgoing',
  ],
  clothingStyle: [
    'Generic Chic (Standard, Colorful, Modular)',
    'Leisurewear (Comfort, Agility, Athleticism)',
    'Urban Flash (Flashy, Technological, Streetwear)',
    'Businesswear (Leadership, Presence, Authority)',
    'High Fashion (Exclusive, Designer, Couture)',
    'Bohemian (Folksy, Retro, Free-spirited)',
    'Bag Lady Chic (Homeless, Ragged, Vagrant)',
    'Gang Colors (Dangerous, Violent, Rebellious)',
    'Nomad Leathers (Western, Rugged, Tribal)',
    'Asia Pop (Bright, Costume-like, Youthful)',
  ],
  hairstyle: [
    'Mohawk',
    'Long and ratty',
    'Short and spiked',
    'Wild and all over',
    'Bald',
    'Striped',
    'Wild colors',
    'Neat and short',
    'Short and curly',
    'Long and straight',
  ],
  affectation: [
    'Tattoos',
    'Mirrorshades',
    'Ritual scars',
    'Spiked gloves',
    'Nose rings',
    'Tongue or other piercings',
    'Strange fingernail implants',
    'Spiked boots or heels',
    'Fingerless gloves',
    'Strange contacts',
  ],
  whatDoYouValueMost: ['Money', 'Honor', 'Your word', 'Honesty', 'Knowledge', 'Vengeance', 'Love', 'Power', 'Family', 'Friendship'],
  feelingsAboutPeople: [
    'I stay neutral.',
    'I like almost everyone.',
    'I hate almost everyone.',
    'People are tools. Use them for your own goals then discard them.',
    'Every person is a valuable individual.',
    'People are obstacles to be destroyed if they cross me.',
    "People are untrustworthy. Don't depend on anyone.",
    "Wipe 'em all out and let the cockroaches take over.",
    'People are wonderful!',
  ],
  mostValuedPerson: ['A parent', 'A brother or sister', 'A lover', 'A friend', 'Yourself', 'A pet', 'A teacher or mentor', 'A public figure', 'A personal hero', 'No one'],
  mostValuedPossession: ['A weapon', 'A tool', 'A piece of clothing', 'A photograph', 'A book or diary', 'A recording', 'A musical instrument', 'A piece of jewelry', 'A toy', 'A letter'],
  familyBackground: ['Corporate Execs', 'Corporate Managers', 'Corporate Technicians', 'Nomad Pack', "Ganger 'Family'", 'Combat Zoners', 'Urban Homeless', 'Megastructure Warren Rats', 'Reclaimers', 'Edgerunners'],
  childhoodEnvironment: [
    'Ran on The Street, with no adult supervision.',
    'Spent in a safe Corp Zone walled off from the rest of the City.',
    'In a Nomad pack moving from place to place.',
    'In a Nomad pack with roots in transport (ships, planes, caravans).',
    'In a decaying, once upscale neighborhood, now holding off the boosters.',
    'In the heart of the Combat Zone, living in a wrecked building or squat.',
    "In a huge 'megastructure' building controlled by a Corp or the City.",
    'In the ruins of a deserted town or city taken over by Reclaimers.',
    'In a Drift Nation (a floating offshore city) that is a meeting place for all kinds of people.',
    "In a Corporate luxury 'starscraper' high above the rest of the teeming rabble.",
  ],
  familyCrisis: [
    'Your family lost everything through betrayal.',
    'Your family lost everything through bad management.',
    'Your family was exiled or otherwise driven from their original home/nation/Corporation.',
    'Your family is imprisoned, and you alone escaped.',
    'Your family vanished. You are the only remaining member.',
    'Your family was killed, and you were the only survivor.',
    'Your family is involved in a long-term conspiracy, organization, or association.',
    'Your family was scattered to the winds due to misfortune.',
    'Your family is cursed with a hereditary feud that has lasted for generations.',
    'You are the inheritor of a family debt; you must honor this debt before moving on with your life.',
  ],
  lifeGoals: [
    'Get rid of a bad reputation.',
    'Gain power and control.',
    'Get off The Street no matter how hard it takes.',
    'Cause pain and suffering to anyone who crosses you.',
    'Live down your past life and try to forget it.',
    'Hunt down those responsible for your miserable life and make them pay.',
    "Get what's rightfully yours.",
    'Save, if possible, anyone else involved in your background.',
    'Gain fame and recognition.',
    'Become feared and respected.',
  ],
};

export interface CpRedHomebrewDoc {
  id: string;
  systemId: 'cyberpunk_red';
  category: 'role';
  name: string;
  scope: 'personal' | 'campaign';
  campaignId?: string;
  gmUid?: string;
  creatorUid: string;
  creatorName: string;
  payloadJson: string;
  updatedAtMs: number;
}

export interface CpRedBuildState {
  roleId: string;
  roleRank: number;
  culturalOrigin?: string;
  nativeLanguage?: string;
  lifepathText?: string;
  appliedRoleSkillBonuses?: Record<string, number>;
}

const LOCAL_CPRED_HB_PREFIX = 'folio_vtt_cpred_homebrew_v1_';

export function loadLocalCpRedHomebrews(userId?: string): CpRedHomebrewDoc[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_CPRED_HB_PREFIX}${userId || 'anon'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CpRedHomebrewDoc =>
        item &&
        typeof item === 'object' &&
        item.systemId === 'cyberpunk_red' &&
        typeof item.id === 'string' &&
        typeof item.payloadJson === 'string'
    );
  } catch {
    return [];
  }
}

export function saveLocalCpRedHomebrew(docItem: CpRedHomebrewDoc, userId?: string): CpRedHomebrewDoc[] {
  const next = [docItem, ...loadLocalCpRedHomebrews(userId).filter((x) => x.id !== docItem.id)];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${LOCAL_CPRED_HB_PREFIX}${userId || 'anon'}`, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function deleteLocalCpRedHomebrew(ruleId: string, userId?: string): CpRedHomebrewDoc[] {
  const next = loadLocalCpRedHomebrews(userId).filter((x) => x.id !== ruleId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${LOCAL_CPRED_HB_PREFIX}${userId || 'anon'}`, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function mergeCpRedRoles(homebrews: CpRedHomebrewDoc[]): CpRedRoleRule[] {
  const list: CpRedRoleRule[] = [...CPRED_OFFICIAL_ROLES];
  const seen = new Set<string>();
  for (const hb of [...homebrews].sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0))) {
    if (!hb || seen.has(hb.id)) continue;
    seen.add(hb.id);
    try {
      const parsed = JSON.parse(hb.payloadJson) as Partial<CpRedRoleRule>;
      list.push({
        id: hb.id,
        name: String(parsed.name || hb.name || 'Role Homebrew'),
        roleAbility: String(parsed.roleAbility || 'Custom Ability'),
        startingRank: Math.max(1, Math.min(10, Number(parsed.startingRank) || 4)),
        description: String(parsed.description || ''),
        coreFeature: String(parsed.coreFeature || ''),
        rankBonusSkills: Array.isArray(parsed.rankBonusSkills) ? parsed.rankBonusSkills : [],
        rankSummaries: parsed.rankSummaries && typeof parsed.rankSummaries === 'object' ? parsed.rankSummaries : {},
        roleLifepathPrompts: Array.isArray(parsed.roleLifepathPrompts) ? parsed.roleLifepathPrompts : [],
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

export function getCpRedNextRoleRankIpCost(currentRank: number): number {
  const r = Math.max(1, Math.min(10, Math.floor(currentRank || 1)));
  return r < 10 ? 60 * (r + 1) : 0;
}

// -----------------------------------------------------------------------------
// Sheet Block Read / Apply / Auto Rank-Up Sync
// -----------------------------------------------------------------------------
const AUTO_START = '=== AUTOMAÇÃO CYBERPUNK RED (ROLE & RANK) ===';
const AUTO_END = '=== NOTAS DO EDGERUNNER ===';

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

export function readCpRedBuildStateFromBlocks(
  blocks: SheetBlock[],
  roles: CpRedRoleRule[] = CPRED_OFFICIAL_ROLES
): CpRedBuildState {
  const roleIdx = findIdx(blocks, 'Role');
  const rankIdx = findIdx(blocks, 'Role Rank');
  const currentRank =
    rankIdx >= 0 ? Math.max(1, Math.min(10, Math.floor(Number(blocks[rankIdx].value) || 4))) : 4;

  if (roleIdx >= 0 && blocks[roleIdx].cpRedBuildJson) {
    try {
      const parsed = JSON.parse(blocks[roleIdx].cpRedBuildJson!) as CpRedBuildState;
      return {
        ...parsed,
        roleRank: currentRank,
      };
    } catch {
      // Fallback
    }
  }

  const roleText = roleIdx >= 0 ? String(blocks[roleIdx].text || '') : '';
  const matched = roles.find((r) => norm(r.name) === norm(roleText));
  return {
    roleId: matched?.id || 'solo',
    roleRank: currentRank,
  };
}

export function applyCpRedBuildToBlocks(
  blocks: SheetBlock[],
  build: CpRedBuildState,
  roles: CpRedRoleRule[] = CPRED_OFFICIAL_ROLES,
  options?: { spendIpForRankUp?: boolean }
): SheetBlock[] {
  const prev = readCpRedBuildStateFromBlocks(blocks, roles);
  const next = blocks.map((b) => ({
    ...b,
    tableRows: b.tableRows ? b.tableRows.map((r) => [...r]) : undefined,
  }));

  const role = roles.find((r) => r.id === build.roleId);
  const rank = Math.max(1, Math.min(10, Math.floor(Number(build.roleRank) || 4)));

  // Optional IP deduction on rank up
  if (options?.spendIpForRankUp && rank > prev.roleRank) {
    const ipIdx = findIdx(next, 'Improvement Points (IP)');
    if (ipIdx >= 0) {
      let totalCost = 0;
      for (let r = prev.roleRank; r < rank; r++) totalCost += 60 * (r + 1);
      next[ipIdx].value = Math.max(0, (Number(next[ipIdx].value) || 0) - totalCost);
    }
  }

  const roleIdx = findIdx(next, 'Role');
  if (roleIdx >= 0 && role) next[roleIdx].text = role.name;

  const rankIdx = findIdx(next, 'Role Rank');
  if (rankIdx >= 0) next[rankIdx].value = rank;

  const abilityIdx = findIdx(next, 'Role Ability');
  if (abilityIdx >= 0 && role) {
    next[abilityIdx].text = role.roleAbility;
  } else if (role) {
    // Legacy v1 Cyberpunk RED sheet fallback
    const legacyAbIdx = findIdx(next, 'Role Ability + Rank');
    if (legacyAbIdx >= 0) {
      next[legacyAbIdx].text = `${role.roleAbility} ${rank}`;
    }
  }

  const nextIpIdx = findIdx(next, 'Custo IP Próx. Rank');
  if (nextIpIdx >= 0) next[nextIpIdx].value = getCpRedNextRoleRankIpCost(rank);

  // Reversible Role Skill Bonuses (e.g., Nomad Moto +RoleRank on Drive/Pilot/Riding)
  const prevSkillBonuses = prev.appliedRoleSkillBonuses || {};
  const newSkillBonuses: Record<string, number> = {};
  if (role?.rankBonusSkills?.length) {
    for (const skName of role.rankBonusSkills) {
      newSkillBonuses[skName] = rank;
    }
  }

  const allTouchedSkills = new Set([...Object.keys(prevSkillBonuses), ...Object.keys(newSkillBonuses)]);
  const normalizedTargetBonusSet = new Set(Object.keys(newSkillBonuses).map((s) => norm(s)));
  const normalizedTouchedSet = new Set(Array.from(allTouchedSkills).map((s) => norm(s)));

  // 1) Update matching rows inside Cyberpunk RED's `Perícias: *` tables
  for (const blk of next) {
    if (blk.type !== 'table' || !blk.tableRows?.length || !norm(blk.label).startsWith('pericias')) {
      continue;
    }
    const headers = (blk.tableHeaders || []).map((h) => norm(h));
    const testeCol = headers.findIndex((h) => h.includes('teste'));
    if (testeCol < 0) continue;

    for (const row of blk.tableRows) {
      const rowSkillKey = norm(row[0] || '');
      if (!normalizedTouchedSet.has(rowSkillKey)) continue;
      const rawCell = String(row[testeCol] || '');
      const stripped = rawCell.replace(/\s*\+\s*\{Role Rank\}/gi, '').trim();
      if (normalizedTargetBonusSet.has(rowSkillKey)) {
        row[testeCol] = stripped ? `${stripped} + {Role Rank}` : '1d10 + {Role Rank}';
      } else {
        row[testeCol] = stripped;
      }
    }
  }

  // 2) Also update standalone attribute blocks if present
  for (const skName of allTouchedSkills) {
    const prevBonus = Number(prevSkillBonuses[skName] || 0);
    const nextBonus = Number(newSkillBonuses[skName] || 0);
    const diff = nextBonus - prevBonus;
    if (diff !== 0) {
      const skIdx = findIdx(next, skName);
      if (skIdx >= 0 && next[skIdx].type === 'attribute') {
        next[skIdx].bonus = (Number(next[skIdx].bonus) || 0) + diff;
      }
    }
  }

  // Update Role Summary / Lifepath block
  const lifepathIdx = findIdx(next, 'Lifepath, Contatos & Moradia');
  if (lifepathIdx >= 0 && lifepathIdx < next.length && role) {
    const rankDesc = role.rankSummaries[rank] || `Rank ${rank} ativo.`;
    const nextCost = getCpRedNextRoleRankIpCost(rank);
    const lines = [
      `▸ ROLE: ${role.name} · ${role.roleAbility} (Rank ${rank}/10)`,
      `  ${role.description}`,
      `  • Habilidade: ${role.coreFeature}`,
      `  • Efeito no Rank ${rank}: ${rankDesc}`,
      nextCost > 0
        ? `  • Evolução: Próximo Rank (${rank + 1}) custa ${nextCost} IP (Perícia x1: 20×Nv · Perícia x2: 40×Nv)`
        : '  • Rank Máximo (10) atingido!',
      role.rankBonusSkills?.length
        ? `  • Bônus Automático em Perícias (+${rank}): ${role.rankBonusSkills.join(', ')}`
        : '',
      build.culturalOrigin
        ? `  • Origem Cultural: ${build.culturalOrigin}${build.nativeLanguage ? ` (Idioma Nativo: ${build.nativeLanguage})` : ''}`
        : '',
    ].filter(Boolean);

    if (build.lifepathText) {
      next[lifepathIdx].text = `${AUTO_START}\n${lines.join('\n')}\n\n${AUTO_END}\n${build.lifepathText}`;
    } else {
      next[lifepathIdx].text = preserveNotes(next[lifepathIdx].text, lines.join('\n'));
    }
  }

  if (roleIdx >= 0) {
    const savedState: CpRedBuildState = {
      roleId: role?.id || '',
      roleRank: rank,
      culturalOrigin: build.culturalOrigin || prev.culturalOrigin,
      nativeLanguage: build.nativeLanguage || prev.nativeLanguage,
      appliedRoleSkillBonuses: newSkillBonuses,
    };
    next[roleIdx].cpRedBuildJson = JSON.stringify(savedState);
  }

  return recalculateDerivedBars(next);
}

export function syncCpRedRankChangeOnBlocks(
  blocks: SheetBlock[],
  newRank: number,
  roles: CpRedRoleRule[] = CPRED_OFFICIAL_ROLES
): SheetBlock[] {
  const clamped = Math.max(1, Math.min(10, Math.floor(Number(newRank) || 1)));
  const existing = readCpRedBuildStateFromBlocks(blocks, roles);
  return applyCpRedBuildToBlocks(blocks, { ...existing, roleRank: clamped }, roles);
}
