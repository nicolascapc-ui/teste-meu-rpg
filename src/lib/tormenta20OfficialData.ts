// Auto-structured from Tormenta 20 (Jogo do Ano) v2 official rules JSON.
// Do not edit raw official entries without updating corresponding rule definitions.

import type { T20ClassRule, T20OriginRule, T20RaceRule } from './tormenta20Rules';

export const T20_OFFICIAL_DIVINDADES: string[] = [
  "Aharadak",
  "Allihanna",
  "Arsenal",
  "Azgher",
  "Hyninn",
  "Kallyadranoch",
  "Khalmyr",
  "Lena",
  "Lin-Wu",
  "Marah",
  "Megalokk",
  "Nimb",
  "Oceano",
  "Sszzaas",
  "Tanna-Toh",
  "Tenebra",
  "Thwor",
  "Thyatis",
  "Valkaria",
  "Wynna"
];

export const T20_OFFICIAL_RACAS: T20RaceRule[] = [
  {
    "id": "humano",
    "name": "Humano",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {},
    "features": [
      "Versátil: Você se torna treinado em duas perícias a sua escolha (não precisam ser da sua classe). Você pode trocar uma dessas perícias por um poder geral a sua escolha."
    ],
    "attributeChoice": {
      "count": 3,
      "value": 1,
      "options": [
        "for",
        "des",
        "con",
        "int",
        "sab",
        "car"
      ],
      "label": "+1 em 3 Atributos Diferentes"
    }
  },
  {
    "id": "anao",
    "name": "Anão",
    "tamanho": "Médio",
    "deslocamento": 6,
    "fixedAttributes": {
      "con": 2,
      "sab": 1,
      "des": -1
    },
    "features": [
      "Conhecimento das Rochas: Visão no Escuro e +2 em testes de Percepção e Sobrevivência no subterrâneo.",
      "Devagar e Sempre: Seu deslocamento é 6m, mas não é reduzido por uso de armadura ou excesso de carga.",
      "Duro como Pedra: +3 PV no 1º nível e +1 PV por nível seguinte.",
      "Tradição de Heredrimm: Proficiência com machados, martelos, marretas e picaretas; para você, são armas simples e dão +2 em ataques."
    ],
    "vidaExtra": 2,
    "vidaExtraPorNivel": 1
  },
  {
    "id": "dahllan",
    "name": "Dahllan",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {
      "sab": 2,
      "des": 1,
      "int": -1
    },
    "features": [
      "Amiga das Plantas: Pode lançar Controlar Plantas (atributo-chave Sabedoria). Se aprender novamente, o custo diminui em -1 PM.",
      "Armadura de Allihanna: Ação de movimento e 1 PM para receber +2 na Defesa até o fim da cena.",
      "Empatia Selvagem: Pode se comunicar com animais por linguagem corporal e vocalizações; +2 em Adestramento para mudar atitude."
    ]
  },
  {
    "id": "elfo",
    "name": "Elfo",
    "tamanho": "Médio",
    "deslocamento": 12,
    "fixedAttributes": {
      "int": 2,
      "des": 1,
      "con": -1
    },
    "features": [
      "Graça de Glórienn: Seu deslocamento é 12m (em vez de 9m).",
      "Sangue Mágico: Você recebe +1 PM por nível.",
      "Sentidos Élficos: Visão na Penumbra e +2 em Misticismo e Percepção."
    ],
    "manaExtraPorNivel": 1,
    "skillBonuses": {
      "misticismo": 2,
      "percepcao": 2
    }
  },
  {
    "id": "goblin",
    "name": "Goblin",
    "tamanho": "Pequeno",
    "deslocamento": 9,
    "fixedAttributes": {
      "des": 2,
      "int": 1,
      "car": -1
    },
    "features": [
      "Engenhoso: Não sofre penalidade em testes de perícia por não usar ferramentas; se usar, recebe +2.",
      "Espelunqueiro: Visão no Escuro e deslocamento de escalada igual ao deslocamento terrestre.",
      "Peste Esguia: Tamanho Pequeno, mas deslocamento permanece 9m.",
      "Rato das Ruas: +2 em Fortitude; recuperação de PV e PM nunca é inferior ao seu nível."
    ],
    "skillBonuses": {
      "fortitude": 2
    }
  },
  {
    "id": "lefou",
    "name": "Lefou",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {
      "car": -1
    },
    "features": [
      "Cria da Tormenta: Tipo monstro; +5 em testes de resistência contra efeitos causados por lefeu e pela Tormenta.",
      "Deformidade: +2 em duas perícias a sua escolha (ou +2 em uma perícia e um Poder da Tormenta)."
    ],
    "attributeChoice": {
      "count": 3,
      "value": 1,
      "options": [
        "for",
        "des",
        "con",
        "int",
        "sab"
      ],
      "label": "+1 em 3 Atributos Diferentes (exceto Carisma)"
    }
  },
  {
    "id": "minotauro",
    "name": "Minotauro",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {
      "for": 2,
      "con": 1,
      "sab": -1
    },
    "features": [
      "Chifres: Arma natural de chifres (dano 1d6, crítico x2, perfuração). Ao atacar, pode gastar 1 PM para ataque extra com chifres.",
      "Couro Rígido: +1 na Defesa.",
      "Faro: Olfato apurado; contra inimigos em alcance curto que não possa ver, não fica desprevenido e camuflagem total vira camuflagem leve.",
      "Medo de Altura: Fica abalado se estiver próximo a uma queda de 3m ou mais."
    ],
    "outrosDefesa": 1
  },
  {
    "id": "qareen",
    "name": "Qareen",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {
      "car": 2,
      "int": 1,
      "sab": -1
    },
    "features": [
      "Desejos: Se lançar uma magia que alguém tenha pedido desde seu último turno, o custo dela diminui em -1 PM.",
      "Resistência Elemental: Redução de dano 10 a um tipo de dano conforme sua descendência (frio, eletricidade, fogo, ácido, luz ou trevas).",
      "Tatuagem Mística: Aprende e pode lançar uma magia de 1º círculo a sua escolha (atributo-chave Carisma)."
    ]
  },
  {
    "id": "golem",
    "name": "Golem",
    "tamanho": "Médio",
    "deslocamento": 6,
    "fixedAttributes": {
      "for": 2,
      "con": 1,
      "car": -1
    },
    "features": [
      "Canalizar Reparos: Ação completa para gastar pontos de mana e recuperar 5 PV por PM gasto.",
      "Chassi: +2 na Defesa, penalidade de armadura -2; não pode vestir armaduras, mas pode receber melhorias e encantos.",
      "Criatura Artificial: Tipo construto; Visão no Escuro, imunidade a cansaço, efeitos metabólicos e veneno. Não respira, come ou dorme.",
      "Espírito Elemental: Escolha água, ar, fogo ou terra (imunidade ao dano elemental correspondente; dano mágico desse elemento cura PV).",
      "Propósito de Criação: Não escolhe Origem; em vez disso, recebe um Poder Geral a sua escolha."
    ],
    "outrosDefesa": 2
  },
  {
    "id": "hynne",
    "name": "Hynne",
    "tamanho": "Pequeno",
    "deslocamento": 6,
    "fixedAttributes": {
      "des": 2,
      "car": 1,
      "for": -1
    },
    "features": [
      "Arremessador: Dano de armas de arremesso e fundas aumenta em um passo.",
      "Pequeno e Rechonchudo: Tamanho Pequeno, deslocamento 6m; +2 em Enganação e usa Destreza como atributo-chave de Atletismo.",
      "Sorte Salvadora: Quando faz um teste de resistência, pode gastar 1 PM para rolar novamente."
    ],
    "skillBonuses": {
      "enganacao": 2
    }
  },
  {
    "id": "kliren",
    "name": "Kliren",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {
      "int": 2,
      "car": 1,
      "for": -1
    },
    "features": [
      "Híbrido: Você se torna treinado em uma perícia a sua escolha.",
      "Engenhosidade: Ao fazer um teste de perícia, pode gastar 2 PM para somar sua Inteligência no teste (não usa em ataques).",
      "Ossos Frágeis: Sofre 1 ponto de dano adicional por dado de dano de impacto.",
      "Vanguardista: Proficiência com armas de fogo e +2 em um Ofício a sua escolha."
    ]
  },
  {
    "id": "medusa",
    "name": "Medusa",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {
      "des": 2,
      "car": 1
    },
    "features": [
      "Cria de Megalokk: Tipo monstro e Visão no Escuro.",
      "Natureza Venenosa: RD 5 a veneno; pode gastar ação de movimento e 1 PM para envenenar uma arma (+1d12 veneno no próximo acerto).",
      "Olhar Atordoante: Ação de movimento e 1 PM para forçar criatura em alcance curto a fazer teste de Fortitude (CD Car) ou ficar atordoada por 1 rodada."
    ]
  },
  {
    "id": "osteon",
    "name": "Osteon",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {
      "con": -1
    },
    "features": [
      "Armadura Óssea: Redução de dano 5 contra corte, frio e perfuração.",
      "Memória Póstuma: Recebe 1 perícia, 1 poder geral ou 1 habilidade racial de sua raça original em vida.",
      "Natureza Esquelética: Morto-vivo; Visão no Escuro, imune a cansaço, doença, veneno, sono e paralisia. Cura mágica de luz causa dano; dano de trevas cura PV.",
      "Preço da Não Vida: Precisa passar 8 horas em repouso sob escuridão ou silêncio para recuperar PV e PM."
    ],
    "attributeChoice": {
      "count": 3,
      "value": 1,
      "options": [
        "for",
        "des",
        "int",
        "sab",
        "car"
      ],
      "label": "+1 em 3 Atributos Diferentes (exceto Constituição)"
    }
  },
  {
    "id": "sereia_tritao",
    "name": "Sereia / Tritão",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {},
    "features": [
      "Canção dos Mares: Pode lançar Amedrontar, Comando, Despedaçar, Enfeitiçar, Hipnotismo ou Sono (escolha 2; atributo-chave Carisma).",
      "Mestre do Tridente: Para você, o tridente é uma arma simples; +2 em rolagens de dano com azagaias, lanças e tridentes.",
      "Transformação Anfíbia: Respira debaixo d'água e possui deslocamento de natação igual ao terrestre (ou 12m em forma aquática)."
    ],
    "attributeChoice": {
      "count": 3,
      "value": 1,
      "options": [
        "for",
        "des",
        "con",
        "int",
        "sab",
        "car"
      ],
      "label": "+1 em 3 Atributos Diferentes"
    }
  },
  {
    "id": "silfide",
    "name": "Sílfide",
    "tamanho": "Minúsculo",
    "deslocamento": 6,
    "fixedAttributes": {
      "car": 2,
      "des": 1,
      "for": -1
    },
    "features": [
      "Asas de Borboleta: Tamanho Minúsculo; pode pairar a 1,5m do chão com deslocamento 9m (ou gastar 1 PM/rodada para voar 12m).",
      "Espírito da Natureza: Tipo espírito e Visão na Penumbra; pode falar com animais livremente.",
      "Magia das Fadas: Pode lançar duas magias de 1º círculo (Ilusão ou Encantamento, atributo-chave Carisma)."
    ]
  },
  {
    "id": "suraggel_aggelus",
    "name": "Suraggel (Aggelus)",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {
      "sab": 2,
      "car": 1
    },
    "features": [
      "Herança Divina: Tipo espírito e Visão no Escuro.",
      "Luz Sagrada: +2 em Diplomacia e Intuição; pode lançar a magia Luz (atributo-chave Carisma)."
    ],
    "skillBonuses": {
      "diplomacia": 2,
      "intuicao": 2
    }
  },
  {
    "id": "suraggel_sulfure",
    "name": "Suraggel (Sulfure)",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {
      "des": 2,
      "int": 1
    },
    "features": [
      "Herança Divina: Tipo espírito e Visão no Escuro.",
      "Sombras Profanas: +2 em Enganação e Furtividade; pode lançar a magia Escuridão (atributo-chave Inteligência)."
    ],
    "skillBonuses": {
      "enganacao": 2,
      "furtividade": 2
    }
  },
  {
    "id": "trog",
    "name": "Trog",
    "tamanho": "Médio",
    "deslocamento": 9,
    "fixedAttributes": {
      "con": 2,
      "for": 1,
      "int": -1
    },
    "features": [
      "Mau Cheiro: Ação padrão e 2 PM para expelir gás fétido em alcance curto (Fortitude CD Con ou fica enjoado por 1d6 rodadas).",
      "Mordida: Arma natural de mordida (1d6 perfuração, crítico x2). Pode gastar 1 PM para ataque extra de mordida.",
      "Reptiliano: Tipo monstro, Visão no Escuro, +1 na Defesa e +5 em Furtividade se não estiver usando armadura.",
      "Sangue Frio: Sofre 1 ponto de dano adicional por dado de dano de frio."
    ],
    "outrosDefesa": 1
  }
];

export const T20_OFFICIAL_ORIGENS: T20OriginRule[] = [
  {
    "id": "acolito",
    "name": "Acólito",
    "itensIniciais": [
      "Símbolo sagrado",
      "Traje de sacerdote"
    ],
    "benefitCount": 2,
    "pericias": [
      "cura",
      "religiao",
      "vontade"
    ],
    "poderes": [
      "Medicina",
      "Membro da Igreja",
      "Vontade de Ferro"
    ]
  },
  {
    "id": "amigo_animais",
    "name": "Amigo dos Animais",
    "itensIniciais": [
      "Cão de caça, cavalo, pônei ou trobo"
    ],
    "benefitCount": 2,
    "pericias": [
      "adestramento",
      "cavalgar"
    ],
    "poderes": [
      "Amigo Especial"
    ]
  },
  {
    "id": "amnesico",
    "name": "Amnésico",
    "itensIniciais": [
      "Um ou mais itens misteriosos (a critério do mestre)"
    ],
    "benefitCount": 2,
    "pericias": [],
    "poderes": [
      "Lembranças Graduais (2 perícias e 1 poder escolhidos pelo mestre)"
    ]
  },
  {
    "id": "aristocrata",
    "name": "Aristocrata",
    "itensIniciais": [
      "Joia de 300 T$",
      "Traje da corte"
    ],
    "benefitCount": 2,
    "pericias": [
      "diplomacia",
      "enganacao",
      "nobreza"
    ],
    "poderes": [
      "Comandar",
      "Sangue Azul"
    ]
  },
  {
    "id": "artesao",
    "name": "Artesão",
    "itensIniciais": [
      "Instrumentos de ofício",
      "Item de até 50 T$"
    ],
    "benefitCount": 2,
    "pericias": [
      "oficio_1",
      "vontade"
    ],
    "poderes": [
      "Frutos do Trabalho",
      "Sortudo"
    ]
  },
  {
    "id": "artista",
    "name": "Artista",
    "itensIniciais": [
      "Estojo de disfarces ou instrumento musical"
    ],
    "benefitCount": 2,
    "pericias": [
      "atuacao",
      "enganacao"
    ],
    "poderes": [
      "Atraente",
      "Dom Artístico",
      "Sortudo",
      "Torcida"
    ]
  },
  {
    "id": "assistente_lab",
    "name": "Assistente de Laboratório",
    "itensIniciais": [
      "Instrumentos de Ofício (Alquimia)"
    ],
    "benefitCount": 2,
    "pericias": [
      "oficio_1",
      "misticismo"
    ],
    "poderes": [
      "Esse Cheiro...",
      "Venefício",
      "Poder da Tormenta (1)"
    ]
  },
  {
    "id": "batedor",
    "name": "Batedor",
    "itensIniciais": [
      "Barraca",
      "Equipamento de viagem",
      "Arma simples ou marcial de ataque à distância"
    ],
    "benefitCount": 2,
    "pericias": [
      "furtividade",
      "percepcao",
      "sobrevivencia"
    ],
    "poderes": [
      "À Prova de Tudo",
      "Estilo de Disparo",
      "Sentidos Aguçados"
    ]
  },
  {
    "id": "capanga",
    "name": "Capanga",
    "itensIniciais": [
      "Tatuagem ou adereço de gangue",
      "Arma simples corpo a corpo"
    ],
    "benefitCount": 2,
    "pericias": [
      "intimidacao",
      "luta"
    ],
    "poderes": [
      "Confissão",
      "Poder de Combate (1)"
    ]
  },
  {
    "id": "charlatao",
    "name": "Charlatão",
    "itensIniciais": [
      "Estojo de disfarces",
      "Joia falsificada"
    ],
    "benefitCount": 2,
    "pericias": [
      "enganacao",
      "jogatina"
    ],
    "poderes": [
      "Alpinista Social",
      "Aparência Inofensiva",
      "Sortudo"
    ]
  },
  {
    "id": "circense",
    "name": "Circense",
    "itensIniciais": [
      "3 bolas para malabarismo (+1 em Atuação)"
    ],
    "benefitCount": 2,
    "pericias": [
      "acrobacia",
      "atuacao",
      "reflexos"
    ],
    "poderes": [
      "Acrobático",
      "Torcida",
      "Truque de Mágica"
    ]
  },
  {
    "id": "criminoso",
    "name": "Criminoso",
    "itensIniciais": [
      "Estojo de disfarces ou gazua"
    ],
    "benefitCount": 2,
    "pericias": [
      "enganacao",
      "furtividade",
      "ladinagem"
    ],
    "poderes": [
      "Punguista",
      "Venefício"
    ]
  },
  {
    "id": "curandeiro",
    "name": "Curandeiro",
    "itensIniciais": [
      "Bálsamo restaurador (2)",
      "Maleta de medicamentos"
    ],
    "benefitCount": 2,
    "pericias": [
      "cura",
      "vontade"
    ],
    "poderes": [
      "Medicina",
      "Médico de Campo",
      "Venefício"
    ]
  },
  {
    "id": "eremita",
    "name": "Eremita",
    "itensIniciais": [
      "Barraca",
      "Equipamento de viagem"
    ],
    "benefitCount": 2,
    "pericias": [
      "misticismo",
      "religiao",
      "sobrevivencia"
    ],
    "poderes": [
      "Busca Interior",
      "Lobo Solitário"
    ]
  },
  {
    "id": "escravo",
    "name": "Escravo",
    "itensIniciais": [
      "Algemas",
      "Ferramenta pesada (como maça)"
    ],
    "benefitCount": 2,
    "pericias": [
      "atletismo",
      "fortitude",
      "furtividade"
    ],
    "poderes": [
      "Desejo de Liberdade",
      "Vitalidade"
    ]
  },
  {
    "id": "estudioso",
    "name": "Estudioso",
    "itensIniciais": [
      "Coleção de livros (+1 em Conhecimento)"
    ],
    "benefitCount": 2,
    "pericias": [
      "conhecimento",
      "guerra",
      "misticismo"
    ],
    "poderes": [
      "Aparência Inofensiva",
      "Palpite Fundamentado"
    ]
  },
  {
    "id": "fazendeiro",
    "name": "Fazendeiro",
    "itensIniciais": [
      "Carroça",
      "Ferramenta agrícola (como lança)",
      "10 rações",
      "Animal não combativo"
    ],
    "benefitCount": 2,
    "pericias": [
      "adestramento",
      "cavalgar",
      "oficio_1",
      "sobrevivencia"
    ],
    "poderes": [
      "Água no Feijão",
      "Ginete"
    ]
  },
  {
    "id": "forasteiro",
    "name": "Forasteiro",
    "itensIniciais": [
      "Equipamento de viagem",
      "Instrumento musical exótico",
      "Traje estrangeiro"
    ],
    "benefitCount": 2,
    "pericias": [
      "cavalgar",
      "pilotagem",
      "sobrevivencia"
    ],
    "poderes": [
      "Cultura Exótica",
      "Lobo Solitário"
    ]
  },
  {
    "id": "gladiador",
    "name": "Gladiador",
    "itensIniciais": [
      "Arma marcial ou exótica",
      "Item sem valor de um admirador"
    ],
    "benefitCount": 2,
    "pericias": [
      "atuacao",
      "luta"
    ],
    "poderes": [
      "Atraente",
      "Pão e Circo",
      "Torcida",
      "Poder de Combate (1)"
    ]
  },
  {
    "id": "guarda",
    "name": "Guarda",
    "itensIniciais": [
      "Apito",
      "Insígnia da milícia",
      "Arma marcial"
    ],
    "benefitCount": 2,
    "pericias": [
      "investigacao",
      "luta",
      "percepcao"
    ],
    "poderes": [
      "Detetive",
      "Investigador",
      "Poder de Combate (1)"
    ]
  },
  {
    "id": "herdeiro",
    "name": "Herdeiro",
    "itensIniciais": [
      "Símbolo de herança (anel, brasão)"
    ],
    "benefitCount": 2,
    "pericias": [
      "misticismo",
      "nobreza",
      "oficio_1"
    ],
    "poderes": [
      "Comandar",
      "Herança"
    ]
  },
  {
    "id": "heroi_campones",
    "name": "Herói Camponês",
    "itensIniciais": [
      "Instrumentos de ofício ou arma simples",
      "Traje de plebeu"
    ],
    "benefitCount": 2,
    "pericias": [
      "adestramento",
      "oficio_1"
    ],
    "poderes": [
      "Amigo dos Plebeus",
      "Sortudo",
      "Surto Heroico",
      "Torcida"
    ]
  },
  {
    "id": "marujo",
    "name": "Marujo",
    "itensIniciais": [
      "2d6 T$",
      "Corda"
    ],
    "benefitCount": 2,
    "pericias": [
      "atletismo",
      "jogatina",
      "pilotagem"
    ],
    "poderes": [
      "Acrobático",
      "Passagem de Navio"
    ]
  },
  {
    "id": "mateiro",
    "name": "Mateiro",
    "itensIniciais": [
      "Arco curto",
      "20 flechas",
      "Equipamento de viagem"
    ],
    "benefitCount": 2,
    "pericias": [
      "atletismo",
      "furtividade",
      "sobrevivencia"
    ],
    "poderes": [
      "Lobo Solitário",
      "Sentidos Aguçados",
      "Vendedor de Carcaças"
    ]
  },
  {
    "id": "membro_guilda",
    "name": "Membro de Guilda",
    "itensIniciais": [
      "Gazua ou instrumentos de ofício"
    ],
    "benefitCount": 2,
    "pericias": [
      "diplomacia",
      "enganacao",
      "misticismo",
      "oficio_1"
    ],
    "poderes": [
      "Foco em Perícia",
      "Rede de Contatos"
    ]
  },
  {
    "id": "mercador",
    "name": "Mercador",
    "itensIniciais": [
      "Carroça",
      "Trobo",
      "Mercadorias de 100 T$"
    ],
    "benefitCount": 2,
    "pericias": [
      "diplomacia",
      "intuicao",
      "oficio_1"
    ],
    "poderes": [
      "Negociação",
      "Proficiência (Armas Exóticas)",
      "Sortudo"
    ]
  },
  {
    "id": "minerador",
    "name": "Minerador",
    "itensIniciais": [
      "Gemas preciosas no valor de 100 T$",
      "Picareta"
    ],
    "benefitCount": 2,
    "pericias": [
      "atletismo",
      "fortitude",
      "oficio_1"
    ],
    "poderes": [
      "Ataque Poderoso",
      "Escavador",
      "Sentidos Aguçados"
    ]
  },
  {
    "id": "nomade",
    "name": "Nômade",
    "itensIniciais": [
      "Bordão",
      "Equipamento de viagem"
    ],
    "benefitCount": 2,
    "pericias": [
      "cavalgar",
      "pilotagem",
      "sobrevivencia"
    ],
    "poderes": [
      "Lobo Solitário",
      "Mochileiro",
      "Sentidos Aguçados"
    ]
  },
  {
    "id": "pivete",
    "name": "Pivete",
    "itensIniciais": [
      "Gazua",
      "Traje esfarrapado",
      "Animal urbano pequeno"
    ],
    "benefitCount": 2,
    "pericias": [
      "furtividade",
      "iniciativa",
      "ladinagem"
    ],
    "poderes": [
      "Acrobático",
      "Aparência Inofensiva",
      "Quebra-Galho"
    ]
  },
  {
    "id": "refugiado",
    "name": "Refugiado",
    "itensIniciais": [
      "Item estrangeiro de até 100 T$"
    ],
    "benefitCount": 2,
    "pericias": [
      "fortitude",
      "reflexos",
      "vontade"
    ],
    "poderes": [
      "Estoico",
      "Vontade de Ferro"
    ]
  },
  {
    "id": "seguidor",
    "name": "Seguidor",
    "itensIniciais": [
      "Item recebido de seu mestre de até 100 T$"
    ],
    "benefitCount": 2,
    "pericias": [
      "adestramento",
      "oficio_1"
    ],
    "poderes": [
      "Antigo Mestre",
      "Proficiência",
      "Surto Heroico"
    ]
  },
  {
    "id": "selvagem",
    "name": "Selvagem",
    "itensIniciais": [
      "Arma simples",
      "Pequeno animal de estimação"
    ],
    "benefitCount": 2,
    "pericias": [
      "percepcao",
      "reflexos",
      "sobrevivencia"
    ],
    "poderes": [
      "Lobo Solitário",
      "Vida Rústica",
      "Vitalidade"
    ]
  },
  {
    "id": "soldado",
    "name": "Soldado",
    "itensIniciais": [
      "Arma marcial",
      "Uniforme militar",
      "Insígnia de exército"
    ],
    "benefitCount": 2,
    "pericias": [
      "fortitude",
      "guerra",
      "luta",
      "pontaria"
    ],
    "poderes": [
      "Influência Militar",
      "Poder de Combate (1)"
    ]
  },
  {
    "id": "taverneiro",
    "name": "Taverneiro",
    "itensIniciais": [
      "Rolo de macarrão ou martelo de carne (como clava)",
      "Panela",
      "Avental",
      "Caneca",
      "Pano sujo"
    ],
    "benefitCount": 2,
    "pericias": [
      "diplomacia",
      "jogatina",
      "oficio_1"
    ],
    "poderes": [
      "Gororoba",
      "Proficiência (Armas Improvisadas)",
      "Vitalidade"
    ]
  },
  {
    "id": "trabalhador",
    "name": "Trabalhador",
    "itensIniciais": [
      "Ferramenta pesada (como maça ou lança)"
    ],
    "benefitCount": 2,
    "pericias": [
      "atletismo",
      "fortitude"
    ],
    "poderes": [
      "Atlético",
      "Esforçado"
    ]
  }
];

export const T20_OFFICIAL_CLASSES: T20ClassRule[] = [
  {
    "id": "arcanista",
    "name": "Arcanista",
    "pvInicial": 8,
    "pvPorNivel": 2,
    "pmPorNivel": 6,
    "periciasFixas": [
      "misticismo",
      "vontade"
    ],
    "periciasEscolha": {
      "count": 2,
      "options": [
        "conhecimento",
        "diplomacia",
        "enganacao",
        "guerra",
        "iniciativa",
        "intimidacao",
        "intuicao",
        "investigacao",
        "nobreza",
        "oficio_1",
        "percepcao"
      ]
    },
    "proficiencias": "Nenhuma (apenas armas simples).",
    "conjuracao": {
      "tipo": "arcana",
      "atributoChaveOpcoes": [
        "int",
        "car"
      ],
      "circuloPorNivel": {
        "1": 1,
        "5": 2,
        "9": 3,
        "13": 4,
        "17": 5
      }
    },
    "levelFeatures": {
      "1": [
        "Caminho do Arcanista (Bruxo, Feiticeiro ou Mago)",
        "Magias (1º Círculo)"
      ],
      "2": [
        "Poder de Classe"
      ],
      "3": [
        "Poder de Classe"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe",
        "Magias (2º Círculo)"
      ],
      "6": [
        "Poder de Classe"
      ],
      "7": [
        "Poder de Classe"
      ],
      "8": [
        "Poder de Classe"
      ],
      "9": [
        "Poder de Classe",
        "Magias (3º Círculo)"
      ],
      "10": [
        "Poder de Classe"
      ],
      "11": [
        "Poder de Classe"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe",
        "Magias (4º Círculo)"
      ],
      "14": [
        "Poder de Classe"
      ],
      "15": [
        "Poder de Classe"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe",
        "Magias (5º Círculo)"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe"
      ],
      "20": [
        "Poder de Classe",
        "Alta Arcana (Reduz custo de todas as magias arcanas pela metade)"
      ]
    }
  },
  {
    "id": "barbaro",
    "name": "Bárbaro",
    "pvInicial": 24,
    "pvPorNivel": 6,
    "pmPorNivel": 3,
    "periciasFixas": [
      "fortitude",
      "luta"
    ],
    "periciasEscolha": {
      "count": 4,
      "options": [
        "adestramento",
        "atletismo",
        "cavalgar",
        "iniciativa",
        "intimidacao",
        "oficio_1",
        "percepcao",
        "pontaria",
        "sobrevivencia",
        "vontade"
      ]
    },
    "proficiencias": "Armas marciais e escudos.",
    "conjuracao": null,
    "levelFeatures": {
      "1": [
        "Fúria (+2 ataque e dano corpo a corpo, 2 PM)"
      ],
      "2": [
        "Poder de Classe"
      ],
      "3": [
        "Poder de Classe",
        "Instinto Selvagem (+1 Percepção e Reflexos)"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe",
        "Redução de Dano 2"
      ],
      "6": [
        "Poder de Classe",
        "Fúria (+3 ataque e dano)"
      ],
      "7": [
        "Poder de Classe"
      ],
      "8": [
        "Poder de Classe",
        "Redução de Dano 4"
      ],
      "9": [
        "Poder de Classe",
        "Instinto Selvagem (+2)"
      ],
      "10": [
        "Poder de Classe"
      ],
      "11": [
        "Poder de Classe",
        "Fúria (+4 ataque e dano)",
        "Redução de Dano 6"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe"
      ],
      "14": [
        "Poder de Classe",
        "Redução de Dano 8"
      ],
      "15": [
        "Poder de Classe",
        "Instinto Selvagem (+3)"
      ],
      "16": [
        "Poder de Classe",
        "Fúria (+5 ataque e dano)"
      ],
      "17": [
        "Poder de Classe",
        "Redução de Dano 10"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe"
      ],
      "20": [
        "Poder de Classe",
        "Fúria Titânica (Dobra os bônus de ataque e dano da Fúria)"
      ]
    }
  },
  {
    "id": "bardo",
    "name": "Bardo",
    "pvInicial": 12,
    "pvPorNivel": 3,
    "pmPorNivel": 4,
    "periciasFixas": [
      "atuacao",
      "reflexos"
    ],
    "periciasEscolha": {
      "count": 6,
      "options": [
        "acrobacia",
        "cavalgar",
        "conhecimento",
        "diplomacia",
        "enganacao",
        "furtividade",
        "iniciativa",
        "intuicao",
        "investigacao",
        "jogatina",
        "ladinagem",
        "luta",
        "misticismo",
        "nobreza",
        "percepcao",
        "pontaria",
        "vontade"
      ]
    },
    "proficiencias": "Armas marciais.",
    "conjuracao": {
      "tipo": "arcana",
      "atributoChaveOpcoes": [
        "car"
      ],
      "circuloPorNivel": {
        "1": 1,
        "6": 2,
        "10": 3,
        "14": 4
      }
    },
    "levelFeatures": {
      "1": [
        "Inspiração (+1 em testes de perícia para aliados, 2 PM)",
        "Magias (1º Círculo, 3 escolas)"
      ],
      "2": [
        "Poder de Classe",
        "Eclético (Gasta 1 PM para receber benefícios de treinado em perícia)"
      ],
      "3": [
        "Poder de Classe"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe",
        "Inspiração (+2)"
      ],
      "6": [
        "Poder de Classe",
        "Magias (2º Círculo)"
      ],
      "7": [
        "Poder de Classe"
      ],
      "8": [
        "Poder de Classe"
      ],
      "9": [
        "Poder de Classe",
        "Inspiração (+3)"
      ],
      "10": [
        "Poder de Classe",
        "Magias (3º Círculo)"
      ],
      "11": [
        "Poder de Classe"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe",
        "Inspiração (+4)"
      ],
      "14": [
        "Poder de Classe",
        "Magias (4º Círculo)"
      ],
      "15": [
        "Poder de Classe"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe",
        "Inspiração (+5)"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe"
      ],
      "20": [
        "Poder de Classe",
        "Artista Completo (Pode usar Inspiração como ação livre; custo de habilidades de Bardo diminui pela metade)"
      ]
    }
  },
  {
    "id": "bucaneiro",
    "name": "Bucaneiro",
    "pvInicial": 16,
    "pvPorNivel": 4,
    "pmPorNivel": 3,
    "periciasFixas": [
      "reflexos"
    ],
    "periciasEscolha": {
      "count": 4,
      "options": [
        "acrobacia",
        "atletismo",
        "atuacao",
        "enganacao",
        "fortitude",
        "furtividade",
        "iniciativa",
        "intimidacao",
        "jogatina",
        "ladinagem",
        "luta",
        "oficio_1",
        "percepcao",
        "pilotagem",
        "pontaria"
      ]
    },
    "proficiencias": "Armas marciais.",
    "conjuracao": null,
    "levelFeatures": {
      "1": [
        "Audácia (+CAR em teste de perícia, 2 PM)",
        "Insolência (+CAR na Defesa sem armadura pesada)"
      ],
      "2": [
        "Poder de Classe",
        "Evasão"
      ],
      "3": [
        "Poder de Classe",
        "Esquiva Sagaz (+1 Defesa)"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe",
        "Panache (Recupera 1 PM ao acertar crítico ou reduzir inimigo a 0 PV)"
      ],
      "6": [
        "Poder de Classe"
      ],
      "7": [
        "Poder de Classe",
        "Esquiva Sagaz (+2 Defesa)"
      ],
      "8": [
        "Poder de Classe"
      ],
      "9": [
        "Poder de Classe"
      ],
      "10": [
        "Poder de Classe",
        "Evasão Aprimorada"
      ],
      "11": [
        "Poder de Classe",
        "Esquiva Sagaz (+3 Defesa)"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe"
      ],
      "14": [
        "Poder de Classe"
      ],
      "15": [
        "Poder de Classe",
        "Esquiva Sagaz (+4 Defesa)"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe",
        "Esquiva Sagaz (+5 Defesa)"
      ],
      "20": [
        "Poder de Classe",
        "Sorte de Nimb (Soma +2 na margem de ameaça e +1 no multiplicador de crítico; recupera 1 PM ao tirar 20 natural)"
      ]
    }
  },
  {
    "id": "cacador",
    "name": "Caçador",
    "pvInicial": 16,
    "pvPorNivel": 4,
    "pmPorNivel": 4,
    "periciasFixas": [
      "sobrevivencia"
    ],
    "periciasEscolha": {
      "count": 6,
      "options": [
        "adestramento",
        "atletismo",
        "cavalgar",
        "cura",
        "fortitude",
        "furtividade",
        "iniciativa",
        "investigacao",
        "luta",
        "oficio_1",
        "percepcao",
        "pontaria",
        "reflexos"
      ]
    },
    "proficiencias": "Armas marciais e escudos.",
    "conjuracao": null,
    "levelFeatures": {
      "1": [
        "Marca da Presa (+1d4 dano contra alvo marcado, 1 PM)",
        "Rastreador (+2 Sobrevivência para rastrear)"
      ],
      "2": [
        "Poder de Classe"
      ],
      "3": [
        "Poder de Classe",
        "Explorador (+2 em perícias em terreno escolhido)"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe",
        "Caminho do Explorador",
        "Marca da Presa (+1d8)"
      ],
      "6": [
        "Poder de Classe"
      ],
      "7": [
        "Poder de Classe",
        "Explorador (2º terreno)"
      ],
      "8": [
        "Poder de Classe"
      ],
      "9": [
        "Poder de Classe",
        "Marca da Presa (+1d10)"
      ],
      "10": [
        "Poder de Classe"
      ],
      "11": [
        "Poder de Classe",
        "Explorador (3º terreno)"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe",
        "Marca da Presa (+1d12)"
      ],
      "14": [
        "Poder de Classe"
      ],
      "15": [
        "Poder de Classe",
        "Explorador (4º terreno)"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe",
        "Marca da Presa (+2d8)"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe",
        "Explorador (5º terreno)"
      ],
      "20": [
        "Poder de Classe",
        "Mestre Caçador (Pode usar Marca da Presa como ação livre; aumenta multiplicador de crítico em +1 contra presa)"
      ]
    }
  },
  {
    "id": "cavaleiro",
    "name": "Cavaleiro",
    "pvInicial": 20,
    "pvPorNivel": 5,
    "pmPorNivel": 3,
    "periciasFixas": [
      "fortitude",
      "luta"
    ],
    "periciasEscolha": {
      "count": 2,
      "options": [
        "adestramento",
        "atletismo",
        "cavalgar",
        "diplomacia",
        "guerra",
        "iniciativa",
        "intimidacao",
        "nobreza",
        "percepcao",
        "vontade"
      ]
    },
    "proficiencias": "Armas marciais, armaduras pesadas e escudos.",
    "conjuracao": null,
    "levelFeatures": {
      "1": [
        "Baluarte (+2 Defesa e Resistências, 1 PM)",
        "Código de Honra"
      ],
      "2": [
        "Poder de Classe",
        "Duelo (+2 ataque e dano contra alvo desafiado, 2 PM)"
      ],
      "3": [
        "Poder de Classe"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe",
        "Baluarte (+4)",
        "Bastião (RD 5 com armadura pesada)",
        "Caminho do Cavaleiro (Bastião ou Montaria)"
      ],
      "6": [
        "Poder de Classe"
      ],
      "7": [
        "Poder de Classe",
        "Duelo (+3)"
      ],
      "8": [
        "Poder de Classe"
      ],
      "9": [
        "Poder de Classe",
        "Baluarte (+6)"
      ],
      "10": [
        "Poder de Classe"
      ],
      "11": [
        "Poder de Classe",
        "Resoluto (Gasta 1 PM para rolar novamente teste de resistência)"
      ],
      "12": [
        "Poder de Classe",
        "Duelo (+4)"
      ],
      "13": [
        "Poder de Classe",
        "Baluarte (+8)"
      ],
      "14": [
        "Poder de Classe"
      ],
      "15": [
        "Poder de Classe"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe",
        "Baluarte (+10)",
        "Duelo (+5)"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe"
      ],
      "20": [
        "Poder de Classe",
        "Bravura Final (Cura todos os PV/PM e fica imune a condições mentais/medo ao cair a 0 PV uma vez por cena)"
      ]
    }
  },
  {
    "id": "clerigo",
    "name": "Clérigo",
    "pvInicial": 16,
    "pvPorNivel": 4,
    "pmPorNivel": 5,
    "periciasFixas": [
      "religiao",
      "vontade"
    ],
    "periciasEscolha": {
      "count": 2,
      "options": [
        "conhecimento",
        "cura",
        "diplomacia",
        "fortitude",
        "iniciativa",
        "intuicao",
        "luta",
        "misticismo",
        "nobreza",
        "oficio_1",
        "percepcao"
      ]
    },
    "proficiencias": "Armaduras pesadas e escudos.",
    "conjuracao": {
      "tipo": "divina",
      "atributoChaveOpcoes": [
        "sab"
      ],
      "circuloPorNivel": {
        "1": 1,
        "5": 2,
        "9": 3,
        "13": 4,
        "17": 5
      }
    },
    "levelFeatures": {
      "1": [
        "Devoto Fiel (2 poderes concedidos)",
        "Magias (1º Círculo)"
      ],
      "2": [
        "Poder de Classe"
      ],
      "3": [
        "Poder de Classe"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe",
        "Magias (2º Círculo)"
      ],
      "6": [
        "Poder de Classe"
      ],
      "7": [
        "Poder de Classe"
      ],
      "8": [
        "Poder de Classe"
      ],
      "9": [
        "Poder de Classe",
        "Magias (3º Círculo)"
      ],
      "10": [
        "Poder de Classe"
      ],
      "11": [
        "Poder de Classe"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe",
        "Magias (4º Círculo)"
      ],
      "14": [
        "Poder de Classe"
      ],
      "15": [
        "Poder de Classe"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe",
        "Magias (5º Círculo)"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe"
      ],
      "20": [
        "Poder de Classe",
        "Mão da Divindade (Ação completa e 15 PM para lançar 3 magias divinas sem pagar PM extra)"
      ]
    }
  },
  {
    "id": "druida",
    "name": "Druida",
    "pvInicial": 16,
    "pvPorNivel": 4,
    "pmPorNivel": 4,
    "periciasFixas": [
      "sobrevivencia",
      "vontade"
    ],
    "periciasEscolha": {
      "count": 4,
      "options": [
        "adestramento",
        "atletismo",
        "cavalgar",
        "conhecimento",
        "cura",
        "fortitude",
        "iniciativa",
        "intuicao",
        "luta",
        "misticismo",
        "oficio_1",
        "percepcao",
        "religiao"
      ]
    },
    "proficiencias": "Escudos.",
    "conjuracao": {
      "tipo": "divina",
      "atributoChaveOpcoes": [
        "sab"
      ],
      "circuloPorNivel": {
        "1": 1,
        "6": 2,
        "10": 3,
        "14": 4
      }
    },
    "levelFeatures": {
      "1": [
        "Devoto Fiel (Allihanna, Megalokk ou Oceano)",
        "Empatia Selvagem",
        "Magias (1º Círculo, 3 escolas)"
      ],
      "2": [
        "Poder de Classe",
        "Caminho dos Ermos (Ignora terreno difícil natural)"
      ],
      "3": [
        "Poder de Classe"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe"
      ],
      "6": [
        "Poder de Classe",
        "Magias (2º Círculo)"
      ],
      "7": [
        "Poder de Classe"
      ],
      "8": [
        "Poder de Classe"
      ],
      "9": [
        "Poder de Classe"
      ],
      "10": [
        "Poder de Classe",
        "Magias (3º Círculo)"
      ],
      "11": [
        "Poder de Classe"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe"
      ],
      "14": [
        "Poder de Classe",
        "Magias (4º Círculo)"
      ],
      "15": [
        "Poder de Classe"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe"
      ],
      "20": [
        "Poder de Classe",
        "Força da Natureza (Reduz custo de todas as magias divinas pela metade e dobra bônus de Forma Selvagem)"
      ]
    }
  },
  {
    "id": "guerreiro",
    "name": "Guerreiro",
    "pvInicial": 20,
    "pvPorNivel": 5,
    "pmPorNivel": 3,
    "periciasFixas": [
      "fortitude"
    ],
    "periciasEscolha": {
      "count": 2,
      "options": [
        "adestramento",
        "atletismo",
        "cavalgar",
        "guerra",
        "iniciativa",
        "intimidacao",
        "luta",
        "oficio_1",
        "percepcao",
        "pontaria",
        "reflexos"
      ]
    },
    "proficiencias": "Armas marciais, armaduras pesadas e escudos.",
    "conjuracao": null,
    "levelFeatures": {
      "1": [
        "Ataque Especial (+4 ataque ou dano, 1 PM)"
      ],
      "2": [
        "Poder de Classe"
      ],
      "3": [
        "Poder de Classe",
        "Durão (Gasta 3 PM para reduzir dano sofrido pela metade)"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe",
        "Ataque Especial (+8, 2 PM)"
      ],
      "6": [
        "Poder de Classe",
        "Ataque Extra (Gasta 2 PM para ataque adicional)"
      ],
      "7": [
        "Poder de Classe"
      ],
      "8": [
        "Poder de Classe"
      ],
      "9": [
        "Poder de Classe",
        "Ataque Especial (+12, 3 PM)"
      ],
      "10": [
        "Poder de Classe"
      ],
      "11": [
        "Poder de Classe"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe",
        "Ataque Especial (+16, 4 PM)"
      ],
      "14": [
        "Poder de Classe"
      ],
      "15": [
        "Poder de Classe"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe",
        "Ataque Especial (+20, 5 PM)"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe"
      ],
      "20": [
        "Poder de Classe",
        "Campeão (Dano de todos os ataques aumenta em dois passos; recupera 5 PM ao acertar crítico ou reduzir inimigo a 0 PV)"
      ]
    }
  },
  {
    "id": "inventor",
    "name": "Inventor",
    "pvInicial": 12,
    "pvPorNivel": 3,
    "pmPorNivel": 4,
    "periciasFixas": [
      "oficio_1",
      "vontade"
    ],
    "periciasEscolha": {
      "count": 4,
      "options": [
        "conhecimento",
        "cura",
        "diplomacia",
        "fortitude",
        "iniciativa",
        "investigacao",
        "luta",
        "misticismo",
        "oficio_2",
        "percepcao",
        "pilotagem",
        "pontaria"
      ]
    },
    "proficiencias": "Nenhuma (apenas armas simples).",
    "conjuracao": null,
    "levelFeatures": {
      "1": [
        "Engenhosidade (+INT em teste de perícia, 2 PM)",
        "Protótipo (1 item superior de até 500 T$ ou 10 itens alquímicos)"
      ],
      "2": [
        "Poder de Classe",
        "Fabricar Item Superior (1 melhoria)"
      ],
      "3": [
        "Poder de Classe"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe",
        "Comerciante (+10% venda de itens)",
        "Fabricar Item Superior (2 melhorias)"
      ],
      "6": [
        "Poder de Classe"
      ],
      "7": [
        "Poder de Classe"
      ],
      "8": [
        "Poder de Classe",
        "Fabricar Item Superior (3 melhorias)"
      ],
      "9": [
        "Poder de Classe",
        "Encontrar Fraqueza"
      ],
      "10": [
        "Poder de Classe",
        "Fabricar Item Mágico (Menor)"
      ],
      "11": [
        "Poder de Classe",
        "Fabricar Item Superior (4 melhorias)"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe"
      ],
      "14": [
        "Poder de Classe",
        "Fabricar Item Mágico (Médio)"
      ],
      "15": [
        "Poder de Classe"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe"
      ],
      "18": [
        "Poder de Classe",
        "Fabricar Item Mágico (Maior)"
      ],
      "19": [
        "Poder de Classe"
      ],
      "20": [
        "Poder de Classe",
        "Obra-Prima (Pode fabricar um item obra-prima com 5 melhorias ou encantos extras)"
      ]
    }
  },
  {
    "id": "ladino",
    "name": "Ladino",
    "pvInicial": 12,
    "pvPorNivel": 3,
    "pmPorNivel": 4,
    "periciasFixas": [
      "ladinagem",
      "reflexos"
    ],
    "periciasEscolha": {
      "count": 8,
      "options": [
        "acrobacia",
        "atletismo",
        "atuacao",
        "cavalgar",
        "conhecimento",
        "diplomacia",
        "enganacao",
        "furtividade",
        "iniciativa",
        "intimidacao",
        "intuicao",
        "investigacao",
        "jogatina",
        "luta",
        "oficio_1",
        "percepcao",
        "pilotagem",
        "pontaria"
      ]
    },
    "proficiencias": "Nenhuma (apenas armas simples).",
    "conjuracao": null,
    "levelFeatures": {
      "1": [
        "Ataque Furtivo (+1d6)",
        "Especialista (Gasta 1 PM para dobrar bônus de treinamento em perícias escolhidas)"
      ],
      "2": [
        "Poder de Classe",
        "Evasão"
      ],
      "3": [
        "Poder de Classe",
        "Ataque Furtivo (+2d6)"
      ],
      "4": [
        "Poder de Classe",
        "Esquiva Sobrenatural (Nunca fica surpreendido)"
      ],
      "5": [
        "Poder de Classe",
        "Ataque Furtivo (+3d6)"
      ],
      "6": [
        "Poder de Classe"
      ],
      "7": [
        "Poder de Classe",
        "Ataque Furtivo (+4d6)"
      ],
      "8": [
        "Poder de Classe",
        "Olhos nas Costas (Não pode ser flanqueado)"
      ],
      "9": [
        "Poder de Classe",
        "Ataque Furtivo (+5d6)"
      ],
      "10": [
        "Poder de Classe",
        "Evasão Aprimorada"
      ],
      "11": [
        "Poder de Classe",
        "Ataque Furtivo (+6d6)"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe",
        "Ataque Furtivo (+7d6)"
      ],
      "14": [
        "Poder de Classe"
      ],
      "15": [
        "Poder de Classe",
        "Ataque Furtivo (+8d6)"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe",
        "Ataque Furtivo (+9d6)"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe",
        "Ataque Furtivo (+10d6)"
      ],
      "20": [
        "Poder de Classe",
        "A Pessoa Certa para o Trabalho (Recebe +10 em ataques furtivos e dobra os dados de Ataque Furtivo ao gastar 5 PM)"
      ]
    }
  },
  {
    "id": "lutador",
    "name": "Lutador",
    "pvInicial": 20,
    "pvPorNivel": 5,
    "pmPorNivel": 3,
    "periciasFixas": [
      "fortitude",
      "luta"
    ],
    "periciasEscolha": {
      "count": 4,
      "options": [
        "acrobacia",
        "adestramento",
        "atletismo",
        "enganacao",
        "furtividade",
        "iniciativa",
        "intimidacao",
        "oficio_1",
        "percepcao",
        "pontaria",
        "reflexos"
      ]
    },
    "proficiencias": "Nenhuma (foco em ataques desarmados).",
    "conjuracao": null,
    "levelFeatures": {
      "1": [
        "Briga (Ataque desarmado 1d6 letal)",
        "Golpe Relâmpago (Gasta 1 PM para ataque desarmado extra)"
      ],
      "2": [
        "Poder de Classe"
      ],
      "3": [
        "Poder de Classe",
        "Casca Grossa (+CON na Defesa sem armadura)"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe",
        "Briga (1d8)",
        "Golpe Cruel (+1 margem de ameaça)"
      ],
      "6": [
        "Poder de Classe"
      ],
      "7": [
        "Poder de Classe",
        "Casca Grossa (+1 Defesa extra)"
      ],
      "8": [
        "Poder de Classe"
      ],
      "9": [
        "Poder de Classe",
        "Briga (1d10)",
        "Golpe Violento (+1 multiplicador de crítico)"
      ],
      "10": [
        "Poder de Classe"
      ],
      "11": [
        "Poder de Classe",
        "Casca Grossa (+2 Defesa extra)"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe",
        "Briga (2d6)"
      ],
      "14": [
        "Poder de Classe"
      ],
      "15": [
        "Poder de Classe",
        "Casca Grossa (+3 Defesa extra)"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe",
        "Briga (2d8)"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe",
        "Casca Grossa (+4 Defesa extra)"
      ],
      "20": [
        "Poder de Classe",
        "Dono da Rua (Dano desarmado vira 2d10; pode usar Golpe Relâmpago gratuitamente e recebe +2 ataques extras por 2 PM)"
      ]
    }
  },
  {
    "id": "nobre",
    "name": "Nobre",
    "pvInicial": 16,
    "pvPorNivel": 4,
    "pmPorNivel": 4,
    "periciasFixas": [
      "vontade"
    ],
    "periciasEscolha": {
      "count": 4,
      "options": [
        "adestramento",
        "atuacao",
        "cavalgar",
        "conhecimento",
        "diplomacia",
        "enganacao",
        "fortitude",
        "guerra",
        "iniciativa",
        "intimidacao",
        "intuicao",
        "investigacao",
        "jogatina",
        "luta",
        "nobreza",
        "oficio_1",
        "percepcao",
        "pontaria"
      ]
    },
    "proficiencias": "Armas marciais, armaduras pesadas e escudos.",
    "conjuracao": null,
    "levelFeatures": {
      "1": [
        "Autoconfiança (Usa Carisma em vez de Destreza na Defesa)",
        "Espólio (Item de até 2.000 T$)",
        "Orgulho (Gasta até CAR PM para +2/PM em perícia)"
      ],
      "2": [
        "Poder de Classe",
        "Riqueza (Recebe renda semanal de T$)"
      ],
      "3": [
        "Poder de Classe",
        "Gritar Ordens (+1 em testes de aliados, 1 PM)"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe"
      ],
      "6": [
        "Poder de Classe"
      ],
      "7": [
        "Poder de Classe",
        "Gritar Ordens (+2)"
      ],
      "8": [
        "Poder de Classe"
      ],
      "9": [
        "Poder de Classe"
      ],
      "10": [
        "Poder de Classe"
      ],
      "11": [
        "Poder de Classe",
        "Gritar Ordens (+3)"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe"
      ],
      "14": [
        "Poder de Classe"
      ],
      "15": [
        "Poder de Classe",
        "Gritar Ordens (+4)"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe"
      ],
      "18": [
        "Poder de Classe"
      ],
      "19": [
        "Poder de Classe",
        "Gritar Ordens (+5)"
      ],
      "20": [
        "Poder de Classe",
        "Realeza (Gasta 5 PM para forçar criaturas a obedecerem ou ficarem pasmas; bônus de Gritar Ordens dobra)"
      ]
    }
  },
  {
    "id": "paladino",
    "name": "Paladino",
    "pvInicial": 20,
    "pvPorNivel": 5,
    "pmPorNivel": 3,
    "periciasFixas": [
      "luta",
      "vontade"
    ],
    "periciasEscolha": {
      "count": 2,
      "options": [
        "adestramento",
        "atletismo",
        "cavalgar",
        "cura",
        "diplomacia",
        "fortitude",
        "guerra",
        "iniciativa",
        "intuicao",
        "nobreza",
        "percepcao",
        "religiao"
      ]
    },
    "proficiencias": "Armas marciais, armaduras pesadas e escudos.",
    "conjuracao": null,
    "levelFeatures": {
      "1": [
        "Abençoado (+CAR nos PM máximos)",
        "Código do Herói",
        "Golpe Divino (+CAR ataque e +1d8 dano, 2 PM)"
      ],
      "2": [
        "Poder de Classe",
        "Cura pelas Mãos (1d8+1 PV, 1 PM)"
      ],
      "3": [
        "Poder de Classe",
        "Aura Sagrada (+CAR nas resistências de aliados em 9m, 1 PM)"
      ],
      "4": [
        "Poder de Classe"
      ],
      "5": [
        "Poder de Classe",
        "Bênção da Justiça (Égide Sagrada ou Montaria Sagrada)",
        "Golpe Divino (+2d8)"
      ],
      "6": [
        "Poder de Classe",
        "Cura pelas Mãos (2d8+2)"
      ],
      "7": [
        "Poder de Classe"
      ],
      "8": [
        "Poder de Classe"
      ],
      "9": [
        "Poder de Classe",
        "Golpe Divino (+3d8)"
      ],
      "10": [
        "Poder de Classe",
        "Cura pelas Mãos (3d8+3)"
      ],
      "11": [
        "Poder de Classe"
      ],
      "12": [
        "Poder de Classe"
      ],
      "13": [
        "Poder de Classe",
        "Golpe Divino (+4d8)"
      ],
      "14": [
        "Poder de Classe",
        "Cura pelas Mãos (4d8+4)"
      ],
      "15": [
        "Poder de Classe"
      ],
      "16": [
        "Poder de Classe"
      ],
      "17": [
        "Poder de Classe",
        "Golpe Divino (+5d8)"
      ],
      "18": [
        "Poder de Classe",
        "Cura pelas Mãos (5d8+5)"
      ],
      "19": [
        "Poder de Classe"
      ],
      "20": [
        "Poder de Classe",
        "Vingador Sagrado (Gasta 10 PM para virar avatar de luz: deslocamento de voo 18m, RD 20 e +4d8 dano de luz em ataques)"
      ]
    }
  }
];
