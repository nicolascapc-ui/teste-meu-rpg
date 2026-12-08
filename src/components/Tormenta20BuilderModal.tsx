import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Edit3,
  Globe,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  User,
  Wand2,
  X,
} from 'lucide-react';
import type { SheetBlock } from '../types/vtt';
import {
  applyT20BuildToBlocks,
  formatT20RaceAttributesSummary,
  getT20ClassFeaturesUpToLevel,
  getT20HalfLevel,
  getT20MaxSpellCircle,
  getT20TrainingBonus,
  readT20BuildStateFromBlocks,
  T20_ATTRIBUTES,
  T20_DIVINDADES,
  T20_OFFICIAL_RULESET,
  T20_SIZES,
  T20_SKILL_BY_ID,
  T20_SKILLS,
  type T20AttributeId,
  type T20BuildState,
  type T20ClassRule,
  type T20HomebrewCategory,
  type T20HomebrewDoc,
  type T20OriginRule,
  type T20RaceRule,
  type T20Ruleset,
  type T20Size,
  type T20SkillId,
} from '../lib/tormenta20Rules';

interface Tormenta20BuilderModalProps {
  open: boolean;
  onClose: () => void;
  blocks: SheetBlock[];
  ruleset: T20Ruleset;
  homebrewDocs: T20HomebrewDoc[];
  canSaveCampaignHomebrew: boolean;
  currentUserUid: string;
  isGM: boolean;
  onApplyBlocks: (nextBlocks: SheetBlock[], feedbackMsg: string) => void;
  onSaveHomebrew: (params: {
    id?: string;
    category: T20HomebrewCategory;
    name: string;
    scope: 'personal' | 'campaign';
    payload: T20ClassRule | T20RaceRule | T20OriginRule;
  }) => Promise<T20HomebrewDoc | null>;
  onDeleteHomebrew: (doc: T20HomebrewDoc) => Promise<void>;
}

const DEFAULT_BUILD: T20BuildState = {
  level: 1,
  raceId: 'humano',
  originId: 'acolito',
  classId: 'guerreiro',
  deity: '',
  size: 'Médio',
  raceAttributeChoices: ['for', 'con', 'des'],
  classSkillIds: [],
  originSkillIds: [],
  originPowers: [],
  spellAttribute: 'int',
  addOriginItems: true,
};

export function Tormenta20BuilderModal({
  open,
  onClose,
  blocks,
  ruleset,
  homebrewDocs,
  canSaveCampaignHomebrew,
  currentUserUid,
  isGM,
  onApplyBlocks,
  onSaveHomebrew,
  onDeleteHomebrew,
}: Tormenta20BuilderModalProps) {
  const [mainTab, setMainTab] = useState<'build' | 'homebrew'>('build');
  const [build, setBuild] = useState<T20BuildState>(DEFAULT_BUILD);
  const [resetResourcesToMax, setResetResourcesToMax] = useState(true);

  // Homebrew Studio state
  const [hbCategory, setHbCategory] = useState<T20HomebrewCategory>('class');
  const [hbEditingId, setHbEditingId] = useState<string | null>(null);
  const [hbScope, setHbScope] = useState<'personal' | 'campaign'>('personal');
  const [hbSaving, setHbSaving] = useState(false);

  // Class Homebrew form
  const [clsName, setClsName] = useState('');
  const [clsPvInit, setClsPvInit] = useState(16);
  const [clsPvLvl, setClsPvLvl] = useState(4);
  const [clsPmLvl, setClsPmLvl] = useState(4);
  const [clsProfs, setClsProfs] = useState('Armas marciais e escudos.');
  const [clsFixedSkills, setClsFixedSkills] = useState<T20SkillId[]>(['luta', 'fortitude']);
  const [clsChoiceCount, setClsChoiceCount] = useState(2);
  const [clsChoiceOptions, setClsChoiceOptions] = useState<T20SkillId[]>([
    'atletismo',
    'iniciativa',
    'intimidacao',
    'percepcao',
    'pontaria',
    'reflexos',
  ]);
  const [clsSpellType, setClsSpellType] = useState<'none' | 'arcana' | 'divina'>('none');
  const [clsSpellAttrs, setClsSpellAttrs] = useState<('int' | 'sab' | 'car')[]>(['int']);
  const [clsSpellCadence, setClsSpellCadence] = useState<'full' | 'partial'>('full');
  const [clsProg, setClsProg] = useState<Record<string, string>>({
    '1': 'Habilidade Principal',
    '2': 'Poder de Classe',
    '5': 'Poder de Classe',
    '20': 'Habilidade de Nível 20',
  });
  const [clsProgShowAll, setClsProgShowAll] = useState(false);

  // Race Homebrew form
  const [raceName, setRaceName] = useState('');
  const [raceSize, setRaceSize] = useState<T20Size>('Médio');
  const [raceSpeed, setRaceSpeed] = useState(9);
  const [raceFixedAttrs, setRaceFixedAttrs] = useState<Partial<Record<T20AttributeId, number>>>({
    for: 2,
    con: 1,
    int: -1,
  });
  const [raceUseChoice, setRaceUseChoice] = useState(false);
  const [raceChoiceCount, setRaceChoiceCount] = useState(3);
  const [raceChoiceOptions, setRaceChoiceOptions] = useState<T20AttributeId[]>([
    'for',
    'des',
    'con',
    'int',
    'sab',
    'car',
  ]);
  const [raceDefBonus, setRaceDefBonus] = useState(0);
  const [racePvExtra, setRacePvExtra] = useState(0);
  const [racePvExtraLvl, setRacePvExtraLvl] = useState(0);
  const [racePmExtraLvl, setRacePmExtraLvl] = useState(0);
  const [raceFeaturesText, setRaceFeaturesText] = useState('');

  // Origin Homebrew form
  const [oriName, setOriName] = useState('');
  const [oriBenefitCount, setOriBenefitCount] = useState(2);
  const [oriSkills, setOriSkills] = useState<T20SkillId[]>(['percepcao', 'sobrevivencia']);
  const [oriPowersText, setOriPowersText] = useState('Poder de Origem 1\nPoder de Origem 2');
  const [oriItemsText, setOriItemsText] = useState('Item inicial 1\nItem inicial 2');

  useEffect(() => {
    if (!open) return;
    const existing = readT20BuildStateFromBlocks(blocks, ruleset);
    if (existing) {
      setBuild({
        ...DEFAULT_BUILD,
        ...existing,
        addOriginItems: existing.addOriginItems ?? false,
      });
      setResetResourcesToMax(false);
    } else {
      setBuild(DEFAULT_BUILD);
      setResetResourcesToMax(true);
    }
  }, [open, blocks, ruleset]);

  const selectedRace = useMemo(
    () => ruleset.races.find((r) => r.id === build.raceId),
    [ruleset.races, build.raceId]
  );
  const selectedOrigin = useMemo(
    () => ruleset.origins.find((o) => o.id === build.originId),
    [ruleset.origins, build.originId]
  );
  const selectedClass = useMemo(
    () => ruleset.classes.find((c) => c.id === build.classId),
    [ruleset.classes, build.classId]
  );

  const originBenefitsUsed = build.originSkillIds.length + build.originPowers.length;
  const originBenefitLimit = selectedOrigin?.benefitCount ?? 2;

  const classPreview = useMemo(() => {
    if (!selectedClass) return null;
    return getT20ClassFeaturesUpToLevel(selectedClass, build.level);
  }, [selectedClass, build.level]);

  const maxSpellCircle = useMemo(
    () => getT20MaxSpellCircle(selectedClass, build.level),
    [selectedClass, build.level]
  );

  if (!open) return null;

  const toggleRaceAttrChoice = (attrId: T20AttributeId) => {
    const limit = selectedRace?.attributeChoice?.count || 3;
    setBuild((prev) => {
      const has = prev.raceAttributeChoices.includes(attrId);
      if (has) {
        return {
          ...prev,
          raceAttributeChoices: prev.raceAttributeChoices.filter((id) => id !== attrId),
        };
      }
      if (prev.raceAttributeChoices.length >= limit) {
        return {
          ...prev,
          raceAttributeChoices: [...prev.raceAttributeChoices.slice(1), attrId],
        };
      }
      return { ...prev, raceAttributeChoices: [...prev.raceAttributeChoices, attrId] };
    });
  };

  const toggleClassSkill = (skillId: T20SkillId) => {
    if (!selectedClass) return;
    if (selectedClass.periciasFixas.includes(skillId)) return;
    const limit = selectedClass.periciasEscolha.count;
    setBuild((prev) => {
      const has = prev.classSkillIds.includes(skillId);
      if (has) {
        return { ...prev, classSkillIds: prev.classSkillIds.filter((s) => s !== skillId) };
      }
      if (prev.classSkillIds.length >= limit) {
        return { ...prev, classSkillIds: [...prev.classSkillIds.slice(1), skillId] };
      }
      return { ...prev, classSkillIds: [...prev.classSkillIds, skillId] };
    });
  };

  const toggleOriginSkill = (skillId: T20SkillId) => {
    setBuild((prev) => {
      const has = prev.originSkillIds.includes(skillId);
      if (has) {
        return { ...prev, originSkillIds: prev.originSkillIds.filter((s) => s !== skillId) };
      }
      if (prev.originSkillIds.length + prev.originPowers.length >= originBenefitLimit) return prev;
      return { ...prev, originSkillIds: [...prev.originSkillIds, skillId] };
    });
  };

  const toggleOriginPower = (power: string) => {
    setBuild((prev) => {
      const has = prev.originPowers.includes(power);
      if (has) {
        return { ...prev, originPowers: prev.originPowers.filter((p) => p !== power) };
      }
      if (prev.originSkillIds.length + prev.originPowers.length >= originBenefitLimit) return prev;
      return { ...prev, originPowers: [...prev.originPowers, power] };
    });
  };

  const handleApplyBuild = () => {
    const { blocks: nextBlocks } = applyT20BuildToBlocks(blocks, build, ruleset, {
      resetResourcesToMax,
    });
    const summaryParts = [
      selectedRace?.name,
      selectedClass ? `${selectedClass.name} Nv ${build.level}` : '',
      selectedOrigin?.name,
    ].filter(Boolean);
    onApplyBlocks(nextBlocks, `Ficha Tormenta 20 atualizada: ${summaryParts.join(' · ')}`);
    onClose();
  };

  // --- Homebrew Studio Helpers ---
  const resetHbForms = () => {
    setHbEditingId(null);
    setClsName('');
    setClsPvInit(16);
    setClsPvLvl(4);
    setClsPmLvl(4);
    setClsProfs('Armas marciais e escudos.');
    setClsFixedSkills(['luta', 'fortitude']);
    setClsChoiceCount(2);
    setClsChoiceOptions(['atletismo', 'iniciativa', 'intimidacao', 'percepcao', 'pontaria', 'reflexos']);
    setClsSpellType('none');
    setClsSpellAttrs(['int']);
    setClsSpellCadence('full');
    setClsProg({ '1': '', '2': 'Poder de Classe', '5': 'Poder de Classe', '20': '' });

    setRaceName('');
    setRaceSize('Médio');
    setRaceSpeed(9);
    setRaceFixedAttrs({ for: 2, con: 1, int: -1 });
    setRaceUseChoice(false);
    setRaceChoiceCount(3);
    setRaceChoiceOptions(['for', 'des', 'con', 'int', 'sab', 'car']);
    setRaceDefBonus(0);
    setRacePvExtra(0);
    setRacePvExtraLvl(0);
    setRacePmExtraLvl(0);
    setRaceFeaturesText('');

    setOriName('');
    setOriBenefitCount(2);
    setOriSkills(['percepcao', 'sobrevivencia']);
    setOriPowersText('');
    setOriItemsText('');
  };

  const cloneOfficialClass = (cls: T20ClassRule, asEditId?: string) => {
    setHbCategory('class');
    setHbEditingId(asEditId || null);
    setClsName(asEditId ? cls.name : `${cls.name} (Homebrew)`);
    setClsPvInit(cls.pvInicial);
    setClsPvLvl(cls.pvPorNivel);
    setClsPmLvl(cls.pmPorNivel);
    setClsProfs(cls.proficiencias);
    setClsFixedSkills([...cls.periciasFixas]);
    setClsChoiceCount(cls.periciasEscolha.count);
    setClsChoiceOptions([...cls.periciasEscolha.options]);
    if (cls.conjuracao) {
      setClsSpellType(cls.conjuracao.tipo);
      setClsSpellAttrs([...cls.conjuracao.atributoChaveOpcoes]);
      const circles = Object.values(cls.conjuracao.circuloPorNivel || {});
      setClsSpellCadence(circles.includes(5) ? 'full' : 'partial');
    } else {
      setClsSpellType('none');
      setClsSpellAttrs(['int']);
    }
    const progMap: Record<string, string> = {};
    for (let lv = 1; lv <= 20; lv++) {
      if (cls.levelFeatures[lv]?.length) {
        progMap[String(lv)] = cls.levelFeatures[lv].join(' | ');
      }
    }
    setClsProg(progMap);
  };

  const cloneOfficialRace = (race: T20RaceRule, asEditId?: string) => {
    setHbCategory('species');
    setHbEditingId(asEditId || null);
    setRaceName(asEditId ? race.name : `${race.name} (Homebrew)`);
    setRaceSize(race.tamanho);
    setRaceSpeed(race.deslocamento);
    setRaceFixedAttrs({ ...race.fixedAttributes });
    setRaceUseChoice(Boolean(race.attributeChoice));
    setRaceChoiceCount(race.attributeChoice?.count || 3);
    setRaceChoiceOptions(race.attributeChoice?.options || ['for', 'des', 'con', 'int', 'sab', 'car']);
    setRaceDefBonus(race.outrosDefesa || 0);
    setRacePvExtra(race.vidaExtra || 0);
    setRacePvExtraLvl(race.vidaExtraPorNivel || 0);
    setRacePmExtraLvl(race.manaExtraPorNivel || 0);
    setRaceFeaturesText(race.features.join('\n'));
  };

  const cloneOfficialOrigin = (origin: T20OriginRule, asEditId?: string) => {
    setHbCategory('background');
    setHbEditingId(asEditId || null);
    setOriName(asEditId ? origin.name : `${origin.name} (Homebrew)`);
    setOriBenefitCount(origin.benefitCount || 2);
    setOriSkills([...origin.pericias]);
    setOriPowersText(origin.poderes.join('\n'));
    setOriItemsText(origin.itensIniciais.join('\n'));
  };

  const handleSaveHomebrewClick = async (andUse: boolean) => {
    setHbSaving(true);
    try {
      let name = '';
      let payload: T20ClassRule | T20RaceRule | T20OriginRule;

      if (hbCategory === 'class') {
        name = clsName.trim() || 'Classe Homebrew';
        const levelFeatures: Record<number, string[]> = {};
        for (let lv = 1; lv <= 20; lv++) {
          const raw = (clsProg[String(lv)] || '').trim();
          if (raw) {
            levelFeatures[lv] = raw
              .split('|')
              .map((s) => s.trim())
              .filter(Boolean);
          } else if (lv >= 2) {
            levelFeatures[lv] = ['Poder de Classe'];
          }
        }
        payload = {
          id: hbEditingId || `t20_cls_${Date.now().toString(36)}`,
          name,
          pvInicial: Math.max(4, Number(clsPvInit) || 12),
          pvPorNivel: Math.max(1, Number(clsPvLvl) || 3),
          pmPorNivel: Math.max(0, Number(clsPmLvl) || 3),
          periciasFixas: clsFixedSkills,
          periciasEscolha: {
            count: Math.max(0, Number(clsChoiceCount) || 2),
            options: clsChoiceOptions.length > 0 ? clsChoiceOptions : T20_SKILLS.map((s) => s.id),
          },
          proficiencias: clsProfs.trim() || 'Armas simples.',
          conjuracao:
            clsSpellType === 'none'
              ? null
              : {
                  tipo: clsSpellType,
                  atributoChaveOpcoes: clsSpellAttrs.length > 0 ? clsSpellAttrs : ['int'],
                  circuloPorNivel:
                    clsSpellCadence === 'full'
                      ? { 1: 1, 5: 2, 9: 3, 13: 4, 17: 5 }
                      : { 1: 1, 6: 2, 10: 3, 14: 4 },
                },
          levelFeatures,
        };
      } else if (hbCategory === 'species') {
        name = raceName.trim() || 'Raça Homebrew';
        const cleanFixed: Partial<Record<T20AttributeId, number>> = {};
        for (const attr of T20_ATTRIBUTES) {
          const val = Number(raceFixedAttrs[attr.id] || 0);
          if (val !== 0) cleanFixed[attr.id] = val;
        }
        payload = {
          id: hbEditingId || `t20_rac_${Date.now().toString(36)}`,
          name,
          tamanho: raceSize,
          deslocamento: Math.max(3, Number(raceSpeed) || 9),
          fixedAttributes: cleanFixed,
          attributeChoice: raceUseChoice
            ? {
                count: Math.max(1, Math.min(6, Number(raceChoiceCount) || 3)),
                value: 1,
                options: raceChoiceOptions.length > 0 ? raceChoiceOptions : ['for', 'des', 'con', 'int', 'sab', 'car'],
                label: `+1 em ${raceChoiceCount} Atributos Diferentes`,
              }
            : undefined,
          outrosDefesa: raceDefBonus || undefined,
          vidaExtra: racePvExtra || undefined,
          vidaExtraPorNivel: racePvExtraLvl || undefined,
          manaExtraPorNivel: racePmExtraLvl || undefined,
          features: raceFeaturesText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        };
      } else {
        name = oriName.trim() || 'Origem Homebrew';
        payload = {
          id: hbEditingId || `t20_ori_${Date.now().toString(36)}`,
          name,
          benefitCount: Math.max(1, Math.min(4, Number(oriBenefitCount) || 2)),
          pericias: oriSkills,
          poderes: oriPowersText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          itensIniciais: oriItemsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        };
      }

      const saved = await onSaveHomebrew({
        id: hbEditingId || undefined,
        category: hbCategory,
        name,
        scope: canSaveCampaignHomebrew ? hbScope : 'personal',
        payload,
      });

      if (saved && andUse) {
        setBuild((prev) => ({
          ...prev,
          classId: hbCategory === 'class' ? saved.id : prev.classId,
          raceId: hbCategory === 'species' ? saved.id : prev.raceId,
          originId: hbCategory === 'background' ? saved.id : prev.originId,
        }));
        setMainTab('build');
      }
      resetHbForms();
    } finally {
      setHbSaving(false);
    }
  };

  const categoryHomebrews = homebrewDocs.filter((d) => d.category === hbCategory);

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-amber-500/30 bg-[#121216] text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#17161c] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-400">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold tracking-wide text-amber-100">
                Tormenta 20 (JdA) · Construtor & Homebrew
              </h2>
              <p className="text-[11px] text-stone-400">
                18 Raças · 35 Origens · 14 Classes (Nv 1–20) · 20 Divindades + Homebrew na Nuvem
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMainTab('build')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  mainTab === 'build'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                <Wand2 className="h-3.5 w-3.5" />
                Montar Ficha
              </button>
              <button
                type="button"
                onClick={() => setMainTab('homebrew')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  mainTab === 'homebrew'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Homebrew ({homebrewDocs.length})
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-stone-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {mainTab === 'build' ? (
          <div className="flex-1 overflow-y-auto p-5">
            {/* Top Bar: Level, Deity, Size & Live Stats */}
            <div className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-amber-300/90">
                  Nível (1–20)
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={build.level}
                  onChange={(e) =>
                    setBuild((prev) => ({
                      ...prev,
                      level: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                    }))
                  }
                  className="w-full rounded-lg border border-amber-500/35 bg-black/50 px-3 py-2 text-sm font-bold text-amber-200 focus:border-amber-400 focus:outline-none"
                />
                <div className="mt-1 text-[10px] text-stone-400">
                  ½ Nível: +{getT20HalfLevel(build.level)} · Treino: +{getT20TrainingBonus(build.level)}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Divindade
                </label>
                <select
                  value={build.deity || ''}
                  onChange={(e) => setBuild((prev) => ({ ...prev, deity: e.target.value }))}
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                >
                  <option value="">Sem devoção</option>
                  {T20_DIVINDADES.map((div) => (
                    <option key={div} value={div}>
                      {div}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Tamanho
                </label>
                <select
                  value={build.size || selectedRace?.tamanho || 'Médio'}
                  onChange={(e) => setBuild((prev) => ({ ...prev, size: e.target.value as T20Size }))}
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                >
                  {T20_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col justify-center rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs">
                <div className="font-semibold text-amber-300">Resumo PV / PM Base</div>
                {selectedClass ? (
                  <div className="mt-1 space-y-0.5 text-[11px] text-stone-300">
                    <div>
                      PV Classe: {selectedClass.pvInicial} + {selectedClass.pvPorNivel}/nv
                      {selectedRace?.vidaExtra || selectedRace?.vidaExtraPorNivel
                        ? ` (+${selectedRace.vidaExtra || 0} / +${selectedRace.vidaExtraPorNivel || 0}/nv Raça)`
                        : ''}
                    </div>
                    <div>
                      PM Classe: {selectedClass.pmPorNivel}/nv
                      {selectedRace?.manaExtraPorNivel ? ` (+${selectedRace.manaExtraPorNivel}/nv Raça)` : ''}
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-stone-500">Selecione uma classe</div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Column 1: RAÇA */}
              <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    1. Raça ({ruleset.races.length})
                  </h3>
                  {selectedRace && (
                    <span className="text-[11px] text-stone-400">
                      {selectedRace.tamanho} · {selectedRace.deslocamento}m
                    </span>
                  )}
                </div>

                <select
                  value={build.raceId}
                  onChange={(e) => {
                    const nextRace = ruleset.races.find((r) => r.id === e.target.value);
                    setBuild((prev) => ({
                      ...prev,
                      raceId: e.target.value,
                      size: nextRace?.tamanho || prev.size,
                      raceAttributeChoices: nextRace?.attributeChoice
                        ? nextRace.attributeChoice.options.slice(0, nextRace.attributeChoice.count)
                        : [],
                    }));
                  }}
                  className="w-full rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                >
                  <optgroup label="Oficiais — Tormenta 20 JdA">
                    {ruleset.races
                      .filter((r) => !r.isHomebrew)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                  </optgroup>
                  {ruleset.races.some((r) => r.isHomebrew) && (
                    <optgroup label="Homebrew">
                      {ruleset.races
                        .filter((r) => r.isHomebrew)
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            ★ {r.name}
                          </option>
                        ))}
                    </optgroup>
                  )}
                </select>

                {selectedRace && (
                  <>
                    <div className="rounded-lg border border-white/10 bg-black/30 p-2.5 text-xs">
                      <div className="font-semibold text-amber-200">Modificadores de Atributo</div>
                      <div className="mt-0.5 text-stone-300">
                        {formatT20RaceAttributesSummary(selectedRace)}
                      </div>
                      {selectedRace.outrosDefesa ? (
                        <div className="mt-1 text-[11px] text-emerald-300">
                          +{selectedRace.outrosDefesa} Defesa racial automática
                        </div>
                      ) : null}
                      {selectedRace.skillBonuses && Object.keys(selectedRace.skillBonuses).length > 0 && (
                        <div className="mt-1 text-[11px] text-sky-300">
                          Bônus em Perícias:{' '}
                          {Object.entries(selectedRace.skillBonuses)
                            .map(([k, v]) => `${T20_SKILL_BY_ID[k as T20SkillId]?.namePt || k} +${v}`)
                            .join(', ')}
                        </div>
                      )}
                    </div>

                    {selectedRace.attributeChoice && (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5">
                        <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-amber-300">
                          <span>{selectedRace.attributeChoice.label}</span>
                          <span>
                            {build.raceAttributeChoices.length}/{selectedRace.attributeChoice.count}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {selectedRace.attributeChoice.options.map((attrId) => {
                            const active = build.raceAttributeChoices.includes(attrId);
                            const meta = T20_ATTRIBUTES.find((a) => a.id === attrId)!;
                            return (
                              <button
                                key={attrId}
                                type="button"
                                onClick={() => toggleRaceAttrChoice(attrId)}
                                className={`rounded-md border px-2 py-1 text-xs font-semibold transition ${
                                  active
                                    ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                                    : 'border-white/10 bg-black/40 text-stone-400 hover:border-white/25'
                                }`}
                              >
                                {meta.abbrPt} +{selectedRace.attributeChoice!.value}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1 text-[11px] text-stone-300">
                      {selectedRace.features.map((feat, idx) => (
                        <div key={idx} className="rounded-md bg-black/30 px-2.5 py-1.5 leading-relaxed">
                          {feat}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Column 2: ORIGEM */}
              <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    2. Origem ({ruleset.origins.length})
                  </h3>
                  {selectedOrigin && (
                    <span className="text-[11px] text-amber-200">
                      Benefícios: {originBenefitsUsed}/{originBenefitLimit}
                    </span>
                  )}
                </div>

                <select
                  value={build.originId}
                  onChange={(e) =>
                    setBuild((prev) => ({
                      ...prev,
                      originId: e.target.value,
                      originSkillIds: [],
                      originPowers: [],
                    }))
                  }
                  className="w-full rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="">Sem Origem (ex: Golem)</option>
                  <optgroup label="Oficiais — Tormenta 20 JdA">
                    {ruleset.origins
                      .filter((o) => !o.isHomebrew)
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                  </optgroup>
                  {ruleset.origins.some((o) => o.isHomebrew) && (
                    <optgroup label="Homebrew">
                      {ruleset.origins
                        .filter((o) => o.isHomebrew)
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            ★ {o.name}
                          </option>
                        ))}
                    </optgroup>
                  )}
                </select>

                {selectedOrigin && (
                  <>
                    <div className="space-y-2 rounded-lg border border-white/10 bg-black/30 p-2.5">
                      <div className="text-[11px] font-semibold text-stone-300">
                        Escolha até {originBenefitLimit} benefícios (entre Perícias e Poderes):
                      </div>

                      {selectedOrigin.pericias.length > 0 && (
                        <div>
                          <div className="mb-1 text-[10px] uppercase tracking-wider text-stone-400">
                            Perícias da Origem
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedOrigin.pericias.map((skId) => {
                              const active = build.originSkillIds.includes(skId);
                              const disabled = !active && originBenefitsUsed >= originBenefitLimit;
                              return (
                                <button
                                  key={skId}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => toggleOriginSkill(skId)}
                                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                                    active
                                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                      : disabled
                                      ? 'cursor-not-allowed border-white/5 bg-black/20 text-stone-600'
                                      : 'border-white/15 bg-black/40 text-stone-300 hover:border-amber-400/50'
                                  }`}
                                >
                                  {T20_SKILL_BY_ID[skId]?.namePt || skId}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {selectedOrigin.poderes.length > 0 && (
                        <div>
                          <div className="mb-1 text-[10px] uppercase tracking-wider text-stone-400">
                            Poderes da Origem
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedOrigin.poderes.map((pw) => {
                              const active = build.originPowers.includes(pw);
                              const disabled = !active && originBenefitsUsed >= originBenefitLimit;
                              return (
                                <button
                                  key={pw}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => toggleOriginPower(pw)}
                                  className={`rounded-md border px-2 py-1 text-left text-[11px] font-medium transition ${
                                    active
                                      ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                                      : disabled
                                      ? 'cursor-not-allowed border-white/5 bg-black/20 text-stone-600'
                                      : 'border-white/15 bg-black/40 text-stone-300 hover:border-amber-400/50'
                                  }`}
                                >
                                  {pw}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {selectedOrigin.itensIniciais.length > 0 && (
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2.5 text-[11px]">
                        <label className="flex cursor-pointer items-center gap-2 font-semibold text-stone-200">
                          <input
                            type="checkbox"
                            checked={Boolean(build.addOriginItems)}
                            onChange={(e) =>
                              setBuild((prev) => ({ ...prev, addOriginItems: e.target.checked }))
                            }
                            className="accent-amber-500"
                          />
                          Adicionar itens iniciais ao Inventário
                        </label>
                        <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-stone-400">
                          {selectedOrigin.itensIniciais.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Column 3: CLASSE */}
              <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    3. Classe ({ruleset.classes.length})
                  </h3>
                  {selectedClass && (
                    <span className="text-[11px] text-amber-200">
                      PV {selectedClass.pvInicial}+{selectedClass.pvPorNivel} · PM {selectedClass.pmPorNivel}
                    </span>
                  )}
                </div>

                <select
                  value={build.classId}
                  onChange={(e) => {
                    const nextCls = ruleset.classes.find((c) => c.id === e.target.value);
                    setBuild((prev) => ({
                      ...prev,
                      classId: e.target.value,
                      classSkillIds: [],
                      spellAttribute: nextCls?.conjuracao?.atributoChaveOpcoes[0] || prev.spellAttribute,
                    }));
                  }}
                  className="w-full rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                >
                  <optgroup label="Oficiais — Tormenta 20 JdA">
                    {ruleset.classes
                      .filter((c) => !c.isHomebrew)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </optgroup>
                  {ruleset.classes.some((c) => c.isHomebrew) && (
                    <optgroup label="Homebrew">
                      {ruleset.classes
                        .filter((c) => c.isHomebrew)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            ★ {c.name}
                          </option>
                        ))}
                    </optgroup>
                  )}
                </select>

                {selectedClass && (
                  <>
                    <div className="rounded-lg border border-white/10 bg-black/30 p-2.5 text-[11px] text-stone-300">
                      <div>
                        <span className="font-semibold text-stone-200">Proficiências:</span>{' '}
                        {selectedClass.proficiencias}
                      </div>
                      {selectedClass.conjuracao && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sky-300">
                          <span>
                            Magia {selectedClass.conjuracao.tipo === 'arcana' ? 'Arcana' : 'Divina'} · até{' '}
                            <strong>{maxSpellCircle}º Círculo</strong>
                          </span>
                          {selectedClass.conjuracao.atributoChaveOpcoes.length > 1 && (
                            <div className="flex gap-1">
                              {selectedClass.conjuracao.atributoChaveOpcoes.map((attr) => (
                                <button
                                  key={attr}
                                  type="button"
                                  onClick={() =>
                                    setBuild((prev) => ({ ...prev, spellAttribute: attr }))
                                  }
                                  className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                    build.spellAttribute === attr
                                      ? 'border-sky-400 bg-sky-500/25 text-white'
                                      : 'border-white/15 bg-black/40 text-stone-400'
                                  }`}
                                >
                                  {attr}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Class Skills */}
                    <div className="rounded-lg border border-white/10 bg-black/30 p-2.5">
                      <div className="mb-1 text-[11px] font-semibold text-stone-200">
                        Perícias Fixas:{' '}
                        <span className="text-emerald-300">
                          {selectedClass.periciasFixas
                            .map((s) => T20_SKILL_BY_ID[s]?.namePt || s)
                            .join(', ') || 'Nenhuma'}
                        </span>
                      </div>
                      <div className="mb-1.5 flex items-center justify-between text-[11px] text-stone-400">
                        <span>Escolha de Classe:</span>
                        <span className="font-semibold text-amber-300">
                          {build.classSkillIds.length}/{selectedClass.periciasEscolha.count}
                        </span>
                      </div>
                      <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                        {selectedClass.periciasEscolha.options
                          .filter((sk) => !selectedClass.periciasFixas.includes(sk))
                          .map((skId) => {
                            const active = build.classSkillIds.includes(skId);
                            return (
                              <button
                                key={skId}
                                type="button"
                                onClick={() => toggleClassSkill(skId)}
                                className={`rounded border px-2 py-0.5 text-[10px] font-medium transition ${
                                  active
                                    ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                                    : 'border-white/10 bg-black/40 text-stone-400 hover:border-white/25'
                                }`}
                              >
                                {T20_SKILL_BY_ID[skId]?.namePt || skId}
                              </button>
                            );
                          })}
                      </div>
                    </div>

                    {/* Level Progression Preview */}
                    {classPreview && (
                      <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-white/10 bg-black/30 p-2.5 text-[11px]">
                        <div className="font-semibold text-amber-300">
                          Desbloqueado até o Nível {build.level}
                        </div>
                        {classPreview.classPowerCount > 0 && (
                          <div className="text-emerald-300">
                            • {classPreview.classPowerCount}× Poder de Classe acumulado(s)
                          </div>
                        )}
                        {classPreview.namedFeatures.map((nf, idx) => (
                          <div key={idx} className="text-stone-300">
                            <span className="font-semibold text-amber-400/90">[Nv {nf.level}]</span>{' '}
                            {nf.text}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* TAB 2: HOMEBREW STUDIO */
          <div className="flex-1 overflow-y-auto p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'class', label: 'Classes Homebrew' },
                    { id: 'species', label: 'Raças Homebrew' },
                    { id: 'background', label: 'Origens Homebrew' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setHbCategory(tab.id);
                      setHbEditingId(null);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      hbCategory === tab.id
                        ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                        : 'border-white/10 bg-white/[0.03] text-stone-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {canSaveCampaignHomebrew && (
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-stone-400">Salvar em:</span>
                  <button
                    type="button"
                    onClick={() => setHbScope('personal')}
                    className={`flex items-center gap-1 rounded-md border px-2.5 py-1 ${
                      hbScope === 'personal'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                        : 'border-white/10 text-stone-400'
                    }`}
                  >
                    <User className="h-3 w-3" /> Pessoal
                  </button>
                  <button
                    type="button"
                    onClick={() => setHbScope('campaign')}
                    className={`flex items-center gap-1 rounded-md border px-2.5 py-1 ${
                      hbScope === 'campaign'
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                        : 'border-white/10 text-stone-400'
                    }`}
                  >
                    <Globe className="h-3 w-3" /> Campanha
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Saved List + Clone Official */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-300">
                    Salvos ({categoryHomebrews.length})
                  </span>
                  <button
                    type="button"
                    onClick={resetHbForms}
                    className="flex items-center gap-1 rounded border border-white/15 px-2 py-0.5 text-[11px] text-amber-300 hover:bg-white/5"
                  >
                    <Plus className="h-3 w-3" /> Novo
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-[10px] uppercase text-stone-400">
                    Clonar Oficial como Base
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const id = e.target.value;
                      if (!id) return;
                      if (hbCategory === 'class') {
                        const found = T20_OFFICIAL_RULESET.classes.find((c) => c.id === id);
                        if (found) cloneOfficialClass(found);
                      } else if (hbCategory === 'species') {
                        const found = T20_OFFICIAL_RULESET.races.find((r) => r.id === id);
                        if (found) cloneOfficialRace(found);
                      } else {
                        const found = T20_OFFICIAL_RULESET.origins.find((o) => o.id === id);
                        if (found) cloneOfficialOrigin(found);
                      }
                      e.target.value = '';
                    }}
                    className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-stone-200"
                  >
                    <option value="">Selecionar oficial para clonar...</option>
                    {hbCategory === 'class' &&
                      T20_OFFICIAL_RULESET.classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    {hbCategory === 'species' &&
                      T20_OFFICIAL_RULESET.races.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    {hbCategory === 'background' &&
                      T20_OFFICIAL_RULESET.origins.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {categoryHomebrews.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-white/10 p-4 text-center text-xs text-stone-500">
                      Nenhum homebrew salvo nesta categoria ainda.
                    </div>
                  ) : (
                    categoryHomebrews.map((doc) => {
                      const canDelete = doc.creatorUid === currentUserUid || isGM;
                      return (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between rounded-lg border border-white/10 bg-black/40 px-2.5 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-amber-100">{doc.name}</div>
                            <div className="text-[10px] text-stone-400">
                              {doc.scope === 'campaign' ? 'Campanha' : 'Pessoal'} · {doc.creatorName}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title="Editar"
                              onClick={() => {
                                try {
                                  const parsed = JSON.parse(doc.payloadJson);
                                  if (doc.category === 'class') cloneOfficialClass(parsed, doc.id);
                                  else if (doc.category === 'species') cloneOfficialRace(parsed, doc.id);
                                  else cloneOfficialOrigin(parsed, doc.id);
                                } catch {
                                  // Ignore
                                }
                              }}
                              className="rounded p-1 text-stone-400 hover:bg-white/10 hover:text-amber-300"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                title="Excluir"
                                onClick={() => onDeleteHomebrew(doc)}
                                className="rounded p-1 text-stone-400 hover:bg-red-500/20 hover:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Editor Form */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 lg:col-span-2">
                {hbCategory === 'class' && (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] text-stone-400">Nome da Classe</label>
                        <input
                          value={clsName}
                          onChange={(e) => setClsName(e.target.value)}
                          placeholder="Ex: Samurai, Místico..."
                          className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-stone-400">PV Inicial</label>
                        <input
                          type="number"
                          value={clsPvInit}
                          onChange={(e) => setClsPvInit(Number(e.target.value) || 8)}
                          className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <label className="mb-1 block text-[11px] text-stone-400">PV/Nv</label>
                          <input
                            type="number"
                            value={clsPvLvl}
                            onChange={(e) => setClsPvLvl(Number(e.target.value) || 2)}
                            className="w-full rounded-lg border border-white/15 bg-black/50 px-2 py-1.5 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] text-stone-400">PM/Nv</label>
                          <input
                            type="number"
                            value={clsPmLvl}
                            onChange={(e) => setClsPmLvl(Number(e.target.value) || 3)}
                            className="w-full rounded-lg border border-white/15 bg-black/50 px-2 py-1.5 text-sm text-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] text-stone-400">Proficiências</label>
                        <input
                          value={clsProfs}
                          onChange={(e) => setClsProfs(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[11px] text-stone-400">Conjuração</label>
                          <select
                            value={clsSpellType}
                            onChange={(e) =>
                              setClsSpellType(e.target.value as 'none' | 'arcana' | 'divina')
                            }
                            className="w-full rounded-lg border border-white/15 bg-black/50 px-2 py-1.5 text-xs text-white"
                          >
                            <option value="none">Nenhuma</option>
                            <option value="arcana">Arcana</option>
                            <option value="divina">Divina</option>
                          </select>
                        </div>
                        {clsSpellType !== 'none' && (
                          <div>
                            <label className="mb-1 block text-[11px] text-stone-400">Progressão</label>
                            <select
                              value={clsSpellCadence}
                              onChange={(e) =>
                                setClsSpellCadence(e.target.value as 'full' | 'partial')
                              }
                              className="w-full rounded-lg border border-white/15 bg-black/50 px-2 py-1.5 text-xs text-white"
                            >
                              <option value="full">1º–5º Círculo (Nv 1/5/9/13/17)</option>
                              <option value="partial">1º–4º Círculo (Nv 1/6/10/14)</option>
                            </select>
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px] text-stone-400">
                        <span>Perícias Fixas + Qtd. à Escolha</span>
                        <input
                          type="number"
                          min={0}
                          max={12}
                          value={clsChoiceCount}
                          onChange={(e) => setClsChoiceCount(Number(e.target.value) || 0)}
                          className="w-16 rounded border border-white/15 bg-black/50 px-2 py-0.5 text-xs text-white"
                        />
                      </div>
                      <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto rounded-lg border border-white/10 bg-black/30 p-2">
                        {T20_SKILLS.map((sk) => {
                          const isFixed = clsFixedSkills.includes(sk.id);
                          return (
                            <button
                              key={sk.id}
                              type="button"
                              onClick={() =>
                                setClsFixedSkills((prev) =>
                                  prev.includes(sk.id)
                                    ? prev.filter((x) => x !== sk.id)
                                    : [...prev, sk.id]
                                )
                              }
                              className={`rounded border px-1.5 py-0.5 text-[10px] ${
                                isFixed
                                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                  : 'border-white/10 text-stone-400'
                              }`}
                            >
                              {sk.namePt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px] text-stone-400">
                        <span>Progressão de Habilidades por Nível (separe várias com | )</span>
                        <button
                          type="button"
                          onClick={() => setClsProgShowAll((v) => !v)}
                          className="text-amber-300 underline"
                        >
                          {clsProgShowAll ? 'Mostrar níveis principais' : 'Editar todos 1–20'}
                        </button>
                      </div>
                      <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                        {(clsProgShowAll
                          ? Array.from({ length: 20 }, (_, i) => i + 1)
                          : [1, 2, 3, 5, 9, 13, 17, 20]
                        ).map((lv) => (
                          <div key={lv} className="flex items-center gap-1.5">
                            <span className="w-10 text-right text-[10px] font-bold text-amber-300">
                              Nv {lv}
                            </span>
                            <input
                              value={clsProg[String(lv)] || ''}
                              onChange={(e) =>
                                setClsProg((prev) => ({ ...prev, [String(lv)]: e.target.value }))
                              }
                              placeholder={lv === 1 ? 'Habilidade inicial' : 'Poder de Classe'}
                              className="flex-1 rounded border border-white/10 bg-black/50 px-2 py-1 text-xs text-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {hbCategory === 'species' && (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11px] text-stone-400">Nome da Raça</label>
                        <input
                          value={raceName}
                          onChange={(e) => setRaceName(e.target.value)}
                          placeholder="Ex: Meio-Dragão..."
                          className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-stone-400">Tamanho</label>
                        <select
                          value={raceSize}
                          onChange={(e) => setRaceSize(e.target.value as T20Size)}
                          className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white"
                        >
                          {T20_SIZES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-stone-400">Deslocamento (m)</label>
                        <input
                          type="number"
                          value={raceSpeed}
                          onChange={(e) => setRaceSpeed(Number(e.target.value) || 9)}
                          className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px] text-stone-400">
                        <span>Modificadores Fixos de Atributo</span>
                        <label className="flex items-center gap-1.5 text-amber-300">
                          <input
                            type="checkbox"
                            checked={raceUseChoice}
                            onChange={(e) => setRaceUseChoice(e.target.checked)}
                            className="accent-amber-500"
                          />
                          +1 livre em {raceChoiceCount} atributos
                        </label>
                      </div>
                      <div className="grid grid-cols-6 gap-1.5">
                        {T20_ATTRIBUTES.map((attr) => (
                          <div key={attr.id} className="text-center">
                            <div className="text-[10px] font-bold text-stone-400">{attr.abbrPt}</div>
                            <input
                              type="number"
                              min={-4}
                              max={4}
                              value={raceFixedAttrs[attr.id] ?? 0}
                              onChange={(e) =>
                                setRaceFixedAttrs((prev) => ({
                                  ...prev,
                                  [attr.id]: Number(e.target.value) || 0,
                                }))
                              }
                              className="w-full rounded border border-white/15 bg-black/50 px-1.5 py-1 text-center text-xs text-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      <div>
                        <label className="mb-1 block text-[10px] text-stone-400">+Defesa</label>
                        <input
                          type="number"
                          value={raceDefBonus}
                          onChange={(e) => setRaceDefBonus(Number(e.target.value) || 0)}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] text-stone-400">+PV Extra</label>
                        <input
                          type="number"
                          value={racePvExtra}
                          onChange={(e) => setRacePvExtra(Number(e.target.value) || 0)}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] text-stone-400">+PV/Nível</label>
                        <input
                          type="number"
                          value={racePvExtraLvl}
                          onChange={(e) => setRacePvExtraLvl(Number(e.target.value) || 0)}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] text-stone-400">+PM/Nível</label>
                        <input
                          type="number"
                          value={racePmExtraLvl}
                          onChange={(e) => setRacePmExtraLvl(Number(e.target.value) || 0)}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] text-stone-400">
                        Habilidades Raciais (uma por linha)
                      </label>
                      <textarea
                        rows={4}
                        value={raceFeaturesText}
                        onChange={(e) => setRaceFeaturesText(e.target.value)}
                        placeholder="Visão no Escuro: Enxerga no escuro até alcance médio..."
                        className="w-full rounded-lg border border-white/15 bg-black/50 p-2.5 text-xs text-white"
                      />
                    </div>
                  </>
                )}

                {hbCategory === 'background' && (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] text-stone-400">Nome da Origem</label>
                        <input
                          value={oriName}
                          onChange={(e) => setOriName(e.target.value)}
                          placeholder="Ex: Caçador de Relíquias..."
                          className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-stone-400">Qtd. Benefícios</label>
                        <input
                          type="number"
                          min={1}
                          max={4}
                          value={oriBenefitCount}
                          onChange={(e) => setOriBenefitCount(Number(e.target.value) || 2)}
                          className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] text-stone-400">
                        Perícias Disponíveis na Origem
                      </label>
                      <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto rounded-lg border border-white/10 bg-black/30 p-2">
                        {T20_SKILLS.map((sk) => {
                          const active = oriSkills.includes(sk.id);
                          return (
                            <button
                              key={sk.id}
                              type="button"
                              onClick={() =>
                                setOriSkills((prev) =>
                                  prev.includes(sk.id)
                                    ? prev.filter((x) => x !== sk.id)
                                    : [...prev, sk.id]
                                )
                              }
                              className={`rounded border px-1.5 py-0.5 text-[10px] ${
                                active
                                  ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                                  : 'border-white/10 text-stone-400'
                              }`}
                            >
                              {sk.namePt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] text-stone-400">
                          Poderes Disponíveis (um por linha)
                        </label>
                        <textarea
                          rows={4}
                          value={oriPowersText}
                          onChange={(e) => setOriPowersText(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-black/50 p-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-stone-400">
                          Itens Iniciais (um por linha)
                        </label>
                        <textarea
                          rows={4}
                          value={oriItemsText}
                          onChange={(e) => setOriItemsText(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-black/50 p-2 text-xs text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={hbSaving}
                    onClick={() => handleSaveHomebrewClick(false)}
                    className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-stone-200 hover:bg-white/10 disabled:opacity-50"
                  >
                    {hbEditingId ? 'Atualizar Homebrew' : 'Salvar Homebrew'}
                  </button>
                  <button
                    type="button"
                    disabled={hbSaving}
                    onClick={() => handleSaveHomebrewClick(true)}
                    className="flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" /> Salvar e Usar na Ficha
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer (Build Tab) */}
        {mainTab === 'build' && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#17161c] px-5 py-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-300">
              <input
                type="checkbox"
                checked={resetResourcesToMax}
                onChange={(e) => setResetResourcesToMax(e.target.checked)}
                className="accent-amber-500"
              />
              Restaurar PV e PM atuais para o novo máximo
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-stone-300 hover:bg-white/5"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleApplyBuild}
                className="flex items-center gap-1.5 rounded-lg bg-amber-600 px-5 py-2 text-xs font-bold text-white shadow hover:bg-amber-500"
              >
                <Check className="h-4 w-4" /> Aplicar na Ficha
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
