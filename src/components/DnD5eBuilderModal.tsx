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
  applyDnD5eBuildToBlocks,
  computeBackgroundAbilityBonuses,
  DND5E_ABILITIES,
  DND5E_ABILITY_BY_ID,
  DND5E_ALIGNMENTS,
  DND5E_ORIGIN_FEATS,
  DND5E_SKILL_BY_ID,
  DND5E_SKILLS,
  getSpellSlotsForLevel,
  OFFICIAL_DND5E_BACKGROUNDS,
  OFFICIAL_DND5E_CLASSES,
  OFFICIAL_DND5E_SPECIES,
  readDnD5eBuildStateFromBlocks,
  type DnD5eAbilityId,
  type DnD5eBackgroundRule,
  type DnD5eBuildState,
  type DnD5eClassRule,
  type DnD5eHomebrewCategory,
  type DnD5eHomebrewDoc,
  type DnD5eSize,
  type DnD5eSkillId,
  type DnD5eSpeciesRule,
  type DnD5eSpellcastingTableId,
  type MergedDnD5eRuleset,
} from '../lib/dnd5eRules';

interface DnD5eBuilderModalProps {
  open: boolean;
  onClose: () => void;
  blocks: SheetBlock[];
  ruleset: MergedDnD5eRuleset;
  homebrewDocs: DnD5eHomebrewDoc[];
  canSaveCampaignHomebrew: boolean;
  currentUserUid: string;
  isGM: boolean;
  onApplyBlocks: (nextBlocks: SheetBlock[], feedbackMsg: string) => void;
  onSaveHomebrew: (params: {
    id?: string;
    category: DnD5eHomebrewCategory;
    name: string;
    scope: 'personal' | 'campaign';
    payload: DnD5eClassRule | DnD5eSpeciesRule | DnD5eBackgroundRule;
  }) => Promise<DnD5eHomebrewDoc | null>;
  onDeleteHomebrew: (doc: DnD5eHomebrewDoc) => Promise<void>;
}

const SIZE_OPTIONS: DnD5eSize[] = ['Pequeno', 'Médio', 'Grande'];

export function DnD5eBuilderModal({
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
}: DnD5eBuilderModalProps) {
  const [mainTab, setMainTab] = useState<'build' | 'homebrew'>('build');
  const [build, setBuild] = useState<DnD5eBuildState>(() =>
    readDnD5eBuildStateFromBlocks(blocks, ruleset)
  );
  const [customSubclassMode, setCustomSubclassMode] = useState(false);

  // Homebrew Studio state
  const [hbCategory, setHbCategory] = useState<DnD5eHomebrewCategory>('class');
  const [hbEditingId, setHbEditingId] = useState<string | null>(null);
  const [hbScope, setHbScope] = useState<'personal' | 'campaign'>('personal');
  const [hbSaving, setHbSaving] = useState(false);

  // Class Homebrew form state
  const [clsName, setClsName] = useState('');
  const [clsHitDie, setClsHitDie] = useState<number>(8);
  const [clsHpAvg, setClsHpAvg] = useState<number>(5);
  const [clsSaves, setClsSaves] = useState<DnD5eAbilityId[]>(['str', 'con']);
  const [clsArmorLight, setClsArmorLight] = useState(true);
  const [clsArmorMedium, setClsArmorMedium] = useState(false);
  const [clsArmorHeavy, setClsArmorHeavy] = useState(false);
  const [clsArmorShields, setClsArmorShields] = useState(false);
  const [clsWeapons, setClsWeapons] = useState('Simple weapons');
  const [clsSkillCount, setClsSkillCount] = useState<number>(2);
  const [clsSkillAny, setClsSkillAny] = useState<boolean>(false);
  const [clsSkillOptions, setClsSkillOptions] = useState<DnD5eSkillId[]>([
    'athletics',
    'perception',
    'insight',
    'intimidation',
  ]);
  const [clsSpellMode, setClsSpellMode] = useState<'none' | DnD5eSpellcastingTableId>('none');
  const [clsSpellAbility, setClsSpellAbility] = useState<'int' | 'wis' | 'cha'>('int');
  const [clsSubclassesText, setClsSubclassesText] = useState('');
  const [clsProgression, setClsProgression] = useState<Record<string, string>>({
    '1': '',
    '2': '',
    '3': 'Subclasse',
    '4': 'Aumento no Valor de Atributo',
    '5': '',
  });
  const [clsProgShowAll, setClsProgShowAll] = useState(false);

  // Species Homebrew form state
  const [spcName, setSpcName] = useState('');
  const [spcSpeed, setSpcSpeed] = useState('9m (30 ft.)');
  const [spcSizes, setSpcSizes] = useState<DnD5eSize[]>(['Médio']);
  const [spcHpBonus, setSpcHpBonus] = useState<number>(0);
  const [spcTraitsText, setSpcTraitsText] = useState('Visão no Escuro (18m / 60 ft.)');
  const [spcSkillChoiceCount, setSpcSkillChoiceCount] = useState<number>(0);
  const [spcGrantOriginFeat, setSpcGrantOriginFeat] = useState<boolean>(false);
  const [spcLv3Trait, setSpcLv3Trait] = useState('');
  const [spcLv5Trait, setSpcLv5Trait] = useState('');

  // Background Homebrew form state
  const [bgName, setBgName] = useState('');
  const [bgAbilityOptions, setBgAbilityOptions] = useState<DnD5eAbilityId[]>(['str', 'con', 'wis']);
  const [bgSkills, setBgSkills] = useState<DnD5eSkillId[]>(['athletics', 'perception']);
  const [bgTool, setBgTool] = useState('');
  const [bgOriginFeat, setBgOriginFeat] = useState('Alert');
  const [bgHpBonus, setBgHpBonus] = useState<number>(0);
  const [bgNotes, setBgNotes] = useState('');

  // Re-initialize build state whenever modal opens
  useEffect(() => {
    if (!open) return;
    const extracted = readDnD5eBuildStateFromBlocks(blocks, ruleset);
    setBuild(extracted);
    const matchedCls = ruleset.classes.find((c) => c.id === extracted.classId);
    setCustomSubclassMode(
      Boolean(
        extracted.subclass &&
          matchedCls &&
          !matchedCls.subclasses.includes(extracted.subclass)
      )
    );
    setMainTab('build');
  }, [open, blocks, ruleset]);

  const selectedSpecies = useMemo(
    () => ruleset.species.find((s) => s.id === build.speciesId),
    [ruleset.species, build.speciesId]
  );
  const selectedBackground = useMemo(
    () => ruleset.backgrounds.find((b) => b.id === build.backgroundId),
    [ruleset.backgrounds, build.backgroundId]
  );
  const selectedClass = useMemo(
    () => ruleset.classes.find((c) => c.id === build.classId),
    [ruleset.classes, build.classId]
  );

  const previewBgBonuses = useMemo(
    () =>
      computeBackgroundAbilityBonuses(
        selectedBackground,
        build.bgBonusMode,
        build.bgBonusPrimary,
        build.bgBonusSecondary
      ),
    [selectedBackground, build.bgBonusMode, build.bgBonusPrimary, build.bgBonusSecondary]
  );

  const previewSpellSlots = useMemo(
    () => getSpellSlotsForLevel(selectedClass?.spellcasting || null, build.level),
    [selectedClass, build.level]
  );

  const activeSpellSlotEntries = useMemo(
    () =>
      Object.entries(previewSpellSlots)
        .map(([circle, count]) => ({ circle: Number(circle), count }))
        .filter((e) => e.count > 0),
    [previewSpellSlots]
  );

  const unlockedFeaturesPreview = useMemo(() => {
    const out: Array<{ level: number; source: 'class' | 'species'; text: string }> = [];
    for (let lv = 1; lv <= build.level; lv++) {
      const cFeats = selectedClass?.levelProgression[String(lv)] || [];
      for (const t of cFeats) out.push({ level: lv, source: 'class', text: t });
      const sFeats = selectedSpecies?.levelFeatures?.[String(lv)] || [];
      for (const t of sFeats) out.push({ level: lv, source: 'species', text: t });
    }
    return out;
  }, [build.level, selectedClass, selectedSpecies]);

  if (!open) return null;

  function handleSelectSpecies(speciesId: string) {
    const spc = ruleset.species.find((s) => s.id === speciesId);
    setBuild((prev) => ({
      ...prev,
      speciesId,
      size: spc?.sizeOptions[0] || prev.size || 'Médio',
      chosenSpeciesSkills: [],
      chosenSpeciesOriginFeat: spc?.originFeatChoiceCount ? prev.chosenSpeciesOriginFeat || 'Lucky' : '',
    }));
  }

  function handleSelectBackground(backgroundId: string) {
    const bg = ruleset.backgrounds.find((b) => b.id === backgroundId);
    setBuild((prev) => ({
      ...prev,
      backgroundId,
      bgBonusPrimary: bg?.abilityOptions[0],
      bgBonusSecondary: bg?.abilityOptions[1],
    }));
  }

  function handleSelectClass(classId: string) {
    const cls = ruleset.classes.find((c) => c.id === classId);
    setCustomSubclassMode(false);
    setBuild((prev) => ({
      ...prev,
      classId,
      subclass: '',
      chosenClassSkills: prev.chosenClassSkills.filter((sk) =>
        cls
          ? cls.skillChoices.options === 'ANY' || cls.skillChoices.options.includes(sk)
          : false
      ).slice(0, cls?.skillChoices.count || 0),
    }));
  }

  function toggleClassSkill(skillId: DnD5eSkillId) {
    const maxCount = selectedClass?.skillChoices.count || 0;
    setBuild((prev) => {
      const exists = prev.chosenClassSkills.includes(skillId);
      if (exists) {
        return {
          ...prev,
          chosenClassSkills: prev.chosenClassSkills.filter((s) => s !== skillId),
        };
      }
      if (prev.chosenClassSkills.length >= maxCount) {
        return {
          ...prev,
          chosenClassSkills: [...prev.chosenClassSkills.slice(1), skillId],
        };
      }
      return {
        ...prev,
        chosenClassSkills: [...prev.chosenClassSkills, skillId],
      };
    });
  }

  function toggleSpeciesSkill(skillId: DnD5eSkillId) {
    const maxCount = selectedSpecies?.skillChoice?.count || 0;
    setBuild((prev) => {
      const exists = prev.chosenSpeciesSkills.includes(skillId);
      if (exists) {
        return {
          ...prev,
          chosenSpeciesSkills: prev.chosenSpeciesSkills.filter((s) => s !== skillId),
        };
      }
      if (prev.chosenSpeciesSkills.length >= maxCount) {
        return {
          ...prev,
          chosenSpeciesSkills: [...prev.chosenSpeciesSkills.slice(1), skillId],
        };
      }
      return {
        ...prev,
        chosenSpeciesSkills: [...prev.chosenSpeciesSkills, skillId],
      };
    });
  }

  function handleApplyBuild() {
    const { blocks: nextBlocks, newlyUnlocked } = applyDnD5eBuildToBlocks({
      blocks,
      nextBuild: build,
      ruleset,
    });
    const parts: string[] = [];
    if (selectedClass) parts.push(`${selectedClass.name} Nv ${build.level}`);
    if (selectedSpecies) parts.push(selectedSpecies.name);
    if (selectedBackground) parts.push(selectedBackground.name);
    const summary =
      parts.length > 0
        ? `Build D&D 5e aplicada: ${parts.join(' · ')}!`
        : 'Ficha D&D 5e atualizada!';
    const unlockNote =
      newlyUnlocked.length > 0 ? ` Desbloqueado: ${newlyUnlocked.slice(0, 3).join(', ')}.` : '';
    onApplyBlocks(nextBlocks, `${summary}${unlockNote}`);
    onClose();
  }

  // ---- Homebrew Form Helpers ----
  function resetHomebrewForm(category: DnD5eHomebrewCategory) {
    setHbEditingId(null);
    setHbScope('personal');
    if (category === 'class') {
      setClsName('');
      setClsHitDie(8);
      setClsHpAvg(5);
      setClsSaves(['str', 'con']);
      setClsArmorLight(true);
      setClsArmorMedium(false);
      setClsArmorHeavy(false);
      setClsArmorShields(false);
      setClsWeapons('Simple weapons');
      setClsSkillCount(2);
      setClsSkillAny(false);
      setClsSkillOptions(['athletics', 'perception', 'insight', 'intimidation']);
      setClsSpellMode('none');
      setClsSpellAbility('int');
      setClsSubclassesText('');
      setClsProgression({
        '1': '',
        '2': '',
        '3': 'Subclasse',
        '4': 'Aumento no Valor de Atributo',
        '5': '',
      });
    } else if (category === 'species') {
      setSpcName('');
      setSpcSpeed('9m (30 ft.)');
      setSpcSizes(['Médio']);
      setSpcHpBonus(0);
      setSpcTraitsText('Visão no Escuro (18m / 60 ft.)');
      setSpcSkillChoiceCount(0);
      setSpcGrantOriginFeat(false);
      setSpcLv3Trait('');
      setSpcLv5Trait('');
    } else {
      setBgName('');
      setBgAbilityOptions(['str', 'con', 'wis']);
      setBgSkills(['athletics', 'perception']);
      setBgTool('');
      setBgOriginFeat('Alert');
      setBgHpBonus(0);
      setBgNotes('');
    }
  }

  function loadClassIntoForm(cls: DnD5eClassRule, isEditingDoc = false) {
    setClsName(isEditingDoc ? cls.name : `${cls.name} (Homebrew)`);
    setClsHitDie(cls.hitDie);
    setClsHpAvg(cls.hpPerLevelAverage);
    setClsSaves([...cls.savingThrows]);
    setClsArmorLight(cls.armorTraining.light);
    setClsArmorMedium(cls.armorTraining.medium);
    setClsArmorHeavy(cls.armorTraining.heavy);
    setClsArmorShields(cls.armorTraining.shields);
    setClsWeapons(cls.weaponProficiencies);
    setClsSkillCount(cls.skillChoices.count);
    if (cls.skillChoices.options === 'ANY') {
      setClsSkillAny(true);
      setClsSkillOptions([]);
    } else {
      setClsSkillAny(false);
      setClsSkillOptions([...cls.skillChoices.options]);
    }
    if (cls.spellcasting) {
      setClsSpellMode(cls.spellcasting.slotsTable);
      setClsSpellAbility(cls.spellcasting.ability);
    } else {
      setClsSpellMode('none');
    }
    setClsSubclassesText(cls.subclasses.join(', '));
    const prog: Record<string, string> = {};
    for (let lv = 1; lv <= 20; lv++) {
      const list = cls.levelProgression[String(lv)];
      if (list && list.length > 0) prog[String(lv)] = list.join(', ');
    }
    setClsProgression(prog);
  }

  function loadSpeciesIntoForm(spc: DnD5eSpeciesRule, isEditingDoc = false) {
    setSpcName(isEditingDoc ? spc.name : `${spc.name} (Homebrew)`);
    setSpcSpeed(spc.speed);
    setSpcSizes(spc.sizeOptions.length > 0 ? [...spc.sizeOptions] : ['Médio']);
    setSpcHpBonus(spc.hpBonusPerLevel || 0);
    setSpcTraitsText(spc.traits.join('\n'));
    setSpcSkillChoiceCount(spc.skillChoice?.count || 0);
    setSpcGrantOriginFeat(Boolean(spc.originFeatChoiceCount));
    setSpcLv3Trait((spc.levelFeatures?.['3'] || []).join('\n'));
    setSpcLv5Trait((spc.levelFeatures?.['5'] || []).join('\n'));
  }

  function loadBackgroundIntoForm(bg: DnD5eBackgroundRule, isEditingDoc = false) {
    setBgName(isEditingDoc ? bg.name : `${bg.name} (Homebrew)`);
    setBgAbilityOptions(bg.abilityOptions.length > 0 ? [...bg.abilityOptions] : ['str', 'con', 'wis']);
    setBgSkills(bg.skills.length > 0 ? [...bg.skills] : ['athletics', 'perception']);
    setBgTool(bg.toolProficiency || '');
    setBgOriginFeat(bg.originFeat || 'Alert');
    setBgHpBonus(bg.hpBonusPerLevel || 0);
    setBgNotes(bg.notes || '');
  }

  function handleEditHomebrewDoc(doc: DnD5eHomebrewDoc) {
    setHbCategory(doc.category);
    setHbEditingId(doc.id);
    setHbScope(doc.scope);
    try {
      const parsed = JSON.parse(doc.payloadJson);
      if (doc.category === 'class') loadClassIntoForm({ ...parsed, id: doc.id, name: doc.name }, true);
      if (doc.category === 'species') loadSpeciesIntoForm({ ...parsed, id: doc.id, name: doc.name }, true);
      if (doc.category === 'background') loadBackgroundIntoForm({ ...parsed, id: doc.id, name: doc.name }, true);
    } catch {
      // ignore malformed
    }
  }

  async function handleSubmitHomebrew(selectAfterSave: boolean) {
    const scopeToUse: 'personal' | 'campaign' =
      hbScope === 'campaign' && canSaveCampaignHomebrew ? 'campaign' : 'personal';

    if (hbCategory === 'class') {
      const cleanName = clsName.trim();
      if (!cleanName) return;
      const levelProgression: Record<string, string[]> = {};
      for (let lv = 1; lv <= 20; lv++) {
        const raw = (clsProgression[String(lv)] || '').trim();
        if (raw) {
          levelProgression[String(lv)] = raw
            .split(/[,;\n]+/)
            .map((s) => s.trim())
            .filter(Boolean);
        }
      }
      const payload: DnD5eClassRule = {
        id: hbEditingId || '',
        name: cleanName,
        hitDie: clsHitDie,
        hpPerLevelAverage: clsHpAvg,
        primaryAbility: clsSaves.slice(0, 1),
        savingThrows: clsSaves.slice(0, 2),
        armorTraining: {
          light: clsArmorLight,
          medium: clsArmorMedium,
          heavy: clsArmorHeavy,
          shields: clsArmorShields,
        },
        weaponProficiencies: clsWeapons.trim() || 'Simple weapons',
        skillChoices: {
          count: Math.max(0, Math.min(6, clsSkillCount)),
          options: clsSkillAny ? 'ANY' : clsSkillOptions,
        },
        spellcasting:
          clsSpellMode === 'none'
            ? null
            : {
                ability: clsSpellAbility,
                type:
                  clsSpellMode === 'full_caster'
                    ? 'full'
                    : clsSpellMode === 'half_caster_2024'
                    ? 'half'
                    : 'pact',
                slotsTable: clsSpellMode,
              },
        subclasses: clsSubclassesText
          .split(/[,;\n]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        levelProgression,
      };
      setHbSaving(true);
      try {
        const saved = await onSaveHomebrew({
          id: hbEditingId || undefined,
          category: 'class',
          name: cleanName,
          scope: scopeToUse,
          payload,
        });
        if (saved && selectAfterSave) {
          setBuild((prev) => ({ ...prev, classId: saved.id, subclass: '' }));
          setMainTab('build');
        }
        resetHomebrewForm('class');
      } finally {
        setHbSaving(false);
      }
    } else if (hbCategory === 'species') {
      const cleanName = spcName.trim();
      if (!cleanName) return;
      const levelFeatures: Record<string, string[]> = {};
      if (spcLv3Trait.trim()) {
        levelFeatures['3'] = spcLv3Trait
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      if (spcLv5Trait.trim()) {
        levelFeatures['5'] = spcLv5Trait
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      const payload: DnD5eSpeciesRule = {
        id: hbEditingId || '',
        name: cleanName,
        sizeOptions: spcSizes.length > 0 ? spcSizes : ['Médio'],
        speed: spcSpeed.trim() || '9m (30 ft.)',
        hpBonusPerLevel: spcHpBonus > 0 ? spcHpBonus : 0,
        traits: spcTraitsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        skillChoice:
          spcSkillChoiceCount > 0
            ? {
                count: spcSkillChoiceCount,
                options: 'ANY',
                label: `Perícia de Espécie (${spcSkillChoiceCount})`,
              }
            : undefined,
        originFeatChoiceCount: spcGrantOriginFeat ? 1 : undefined,
        levelFeatures,
      };
      setHbSaving(true);
      try {
        const saved = await onSaveHomebrew({
          id: hbEditingId || undefined,
          category: 'species',
          name: cleanName,
          scope: scopeToUse,
          payload,
        });
        if (saved && selectAfterSave) {
          setBuild((prev) => ({ ...prev, speciesId: saved.id, size: payload.sizeOptions[0] || 'Médio' }));
          setMainTab('build');
        }
        resetHomebrewForm('species');
      } finally {
        setHbSaving(false);
      }
    } else {
      const cleanName = bgName.trim();
      if (!cleanName) return;
      const payload: DnD5eBackgroundRule = {
        id: hbEditingId || '',
        name: cleanName,
        abilityOptions: bgAbilityOptions.length > 0 ? bgAbilityOptions : ['str', 'dex', 'con'],
        skills: bgSkills,
        toolProficiency: bgTool.trim() || 'Nenhum',
        originFeat: bgOriginFeat.trim() || 'Alert',
        hpBonusPerLevel: bgHpBonus > 0 ? bgHpBonus : 0,
        notes: bgNotes.trim(),
      };
      setHbSaving(true);
      try {
        const saved = await onSaveHomebrew({
          id: hbEditingId || undefined,
          category: 'background',
          name: cleanName,
          scope: scopeToUse,
          payload,
        });
        if (saved && selectAfterSave) {
          setBuild((prev) => ({
            ...prev,
            backgroundId: saved.id,
            bgBonusPrimary: payload.abilityOptions[0],
            bgBonusSecondary: payload.abilityOptions[1],
          }));
          setMainTab('build');
        }
        resetHomebrewForm('background');
      } finally {
        setHbSaving(false);
      }
    }
  }

  const filteredHomebrews = homebrewDocs.filter((d) => d.category === hbCategory);
  const officialClasses = ruleset.classes.filter((c) => !c.isHomebrew);
  const homebrewClasses = ruleset.classes.filter((c) => c.isHomebrew);
  const officialSpecies = ruleset.species.filter((s) => !s.isHomebrew);
  const homebrewSpecies = ruleset.species.filter((s) => s.isHomebrew);
  const officialBackgrounds = ruleset.backgrounds.filter((b) => !b.isHomebrew);
  const homebrewBackgrounds = ruleset.backgrounds.filter((b) => b.isHomebrew);

  const classSkillPool: DnD5eSkillId[] = selectedClass
    ? selectedClass.skillChoices.options === 'ANY'
      ? DND5E_SKILLS.map((s) => s.id)
      : selectedClass.skillChoices.options
    : [];

  const speciesSkillPool: DnD5eSkillId[] = selectedSpecies?.skillChoice
    ? selectedSpecies.skillChoice.options === 'ANY'
      ? DND5E_SKILLS.map((s) => s.id)
      : selectedSpecies.skillChoice.options
    : [];

  const bgFixedSkillsSet = new Set(selectedBackground?.skills || []);

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] vtt-surface border vtt-border shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b vtt-border flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 vtt-accent-text shrink-0" />
              <h2 className="text-sm sm:text-base font-bold tracking-tight truncate">
                D&amp;D 5e (2024) — Classes, Espécies, Origens &amp; Homebrew
              </h2>
            </div>
            <p className="text-[11px] vtt-muted mt-0.5 truncate">
              Automação de PV, proficiências, bônus de origem (+2/+1), espaços de magia e level up 1–20.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center border vtt-border vtt-canvas p-0.5">
              <button
                type="button"
                onClick={() => setMainTab('build')}
                className={`px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  mainTab === 'build' ? 'vtt-accent-btn' : 'vtt-muted hover:vtt-text'
                }`}
              >
                Montar Ficha
              </button>
              <button
                type="button"
                onClick={() => setMainTab('homebrew')}
                className={`px-2.5 py-1 text-[11px] font-semibold transition-colors inline-flex items-center gap-1 ${
                  mainTab === 'homebrew' ? 'vtt-accent-btn' : 'vtt-muted hover:vtt-text'
                }`}
              >
                <Wand2 className="w-3 h-3" />
                <span>Homebrew ({homebrewDocs.length})</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 border vtt-border vtt-canvas hover:vtt-subtle"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-5">
          {mainTab === 'build' ? (
            <>
              {/* Top Row: Level, Size, Alignment */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 border vtt-border vtt-canvas">
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider vtt-muted mb-1">
                    Nível (Level Up 1–20)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setBuild((p) => ({ ...p, level: Math.max(1, p.level - 1) }))
                      }
                      className="w-8 h-8 border vtt-border vtt-surface hover:vtt-subtle font-mono font-bold text-sm"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={build.level}
                      onChange={(e) =>
                        setBuild((p) => ({
                          ...p,
                          level: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                        }))
                      }
                      className="flex-1 h-8 px-2 text-center font-mono font-bold text-sm border vtt-border vtt-surface"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setBuild((p) => ({ ...p, level: Math.min(20, p.level + 1) }))
                      }
                      className="w-8 h-8 border vtt-border vtt-surface hover:vtt-subtle font-mono font-bold text-sm"
                    >
                      +
                    </button>
                  </div>
                  <p className="text-[10px] font-mono vtt-muted mt-1">
                    Proficiência: +{Math.ceil(build.level / 4) + 1}
                  </p>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider vtt-muted mb-1">
                    Tamanho
                  </label>
                  <select
                    value={build.size}
                    onChange={(e) => setBuild((p) => ({ ...p, size: e.target.value }))}
                    className="w-full h-8 px-2 text-xs border vtt-border vtt-surface"
                  >
                    {(selectedSpecies?.sizeOptions || SIZE_OPTIONS).map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider vtt-muted mb-1">
                    Tendência
                  </label>
                  <select
                    value={build.alignment}
                    onChange={(e) => setBuild((p) => ({ ...p, alignment: e.target.value }))}
                    className="w-full h-8 px-2 text-xs border vtt-border vtt-surface"
                  >
                    <option value="">— Selecionar —</option>
                    {DND5E_ALIGNMENTS.map((aln) => (
                      <option key={aln} value={aln}>
                        {aln}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 2-Column Main Builder */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* LEFT: Species + Background */}
                <div className="space-y-4">
                  {/* Species Card */}
                  <div className="p-3.5 border vtt-border vtt-canvas space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
                        1. Espécie
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setHbCategory('species');
                          resetHomebrewForm('species');
                          setMainTab('homebrew');
                        }}
                        className="text-[11px] font-medium vtt-accent-text hover:underline inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Criar Homebrew</span>
                      </button>
                    </div>

                    <select
                      value={build.speciesId}
                      onChange={(e) => handleSelectSpecies(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border vtt-border vtt-surface font-medium"
                    >
                      <option value="">— Escolher Espécie —</option>
                      <optgroup label="Espécies Oficiais (D&D 2024)">
                        {officialSpecies.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.speed})
                          </option>
                        ))}
                      </optgroup>
                      {homebrewSpecies.length > 0 && (
                        <optgroup label="Espécies Homebrew">
                          {homebrewSpecies.map((s) => (
                            <option key={s.id} value={s.id}>
                              ★ {s.name} ({s.homebrewScope === 'campaign' ? 'Campanha' : 'Pessoal'})
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>

                    {selectedSpecies && (
                      <div className="space-y-2.5 text-xs">
                        <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                          <span className="px-1.5 py-0.5 border vtt-border vtt-surface">
                            Deslocamento: {selectedSpecies.speed}
                          </span>
                          {selectedSpecies.hpBonusPerLevel ? (
                            <span className="px-1.5 py-0.5 border border-red-500/40 text-red-400">
                              +{selectedSpecies.hpBonusPerLevel} PV/Nível
                            </span>
                          ) : null}
                          {selectedSpecies.isHomebrew && (
                            <span className="px-1.5 py-0.5 border vtt-border vtt-accent-text">
                              Homebrew
                            </span>
                          )}
                        </div>

                        <ul className="space-y-1 text-[11px] vtt-muted">
                          {selectedSpecies.traits.map((t, idx) => (
                            <li key={idx} className="leading-snug">
                              • {t}
                            </li>
                          ))}
                        </ul>

                        {selectedSpecies.skillChoice && (
                          <div className="pt-2 border-t vtt-border space-y-1.5">
                            <p className="text-[11px] font-semibold">
                              {selectedSpecies.skillChoice.label} ({build.chosenSpeciesSkills.length}/
                              {selectedSpecies.skillChoice.count})
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {speciesSkillPool.map((skId) => {
                                const active = build.chosenSpeciesSkills.includes(skId);
                                return (
                                  <button
                                    key={skId}
                                    type="button"
                                    onClick={() => toggleSpeciesSkill(skId)}
                                    className={`px-2 py-0.5 text-[10px] border transition-colors ${
                                      active
                                        ? 'vtt-accent-btn border-transparent'
                                        : 'vtt-border vtt-surface vtt-muted hover:vtt-text'
                                    }`}
                                  >
                                    {DND5E_SKILL_BY_ID[skId]?.namePt || skId}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {selectedSpecies.originFeatChoiceCount ? (
                          <div className="pt-2 border-t vtt-border space-y-1">
                            <label className="block text-[11px] font-semibold">
                              Versatile — Talento de Origem Extra
                            </label>
                            <select
                              value={build.chosenSpeciesOriginFeat || ''}
                              onChange={(e) =>
                                setBuild((p) => ({
                                  ...p,
                                  chosenSpeciesOriginFeat: e.target.value,
                                }))
                              }
                              className="w-full px-2 py-1.5 text-xs border vtt-border vtt-surface"
                            >
                              <option value="">— Escolher Talento —</option>
                              {DND5E_ORIGIN_FEATS.map((f) => (
                                <option key={f} value={f}>
                                  {f}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>

                  {/* Background (Origem / Antecedente) Card */}
                  <div className="p-3.5 border vtt-border vtt-canvas space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
                        2. Origem / Antecedente
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setHbCategory('background');
                          resetHomebrewForm('background');
                          setMainTab('homebrew');
                        }}
                        className="text-[11px] font-medium vtt-accent-text hover:underline inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Criar Homebrew</span>
                      </button>
                    </div>

                    <select
                      value={build.backgroundId}
                      onChange={(e) => handleSelectBackground(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border vtt-border vtt-surface font-medium"
                    >
                      <option value="">— Escolher Origem —</option>
                      <optgroup label="Origens Oficiais (D&D 2024)">
                        {officialBackgrounds.map((bg) => (
                          <option key={bg.id} value={bg.id}>
                            {bg.name} · {bg.originFeat}
                          </option>
                        ))}
                      </optgroup>
                      {homebrewBackgrounds.length > 0 && (
                        <optgroup label="Origens Homebrew">
                          {homebrewBackgrounds.map((bg) => (
                            <option key={bg.id} value={bg.id}>
                              ★ {bg.name} ({bg.homebrewScope === 'campaign' ? 'Campanha' : 'Pessoal'})
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>

                    {selectedBackground && (
                      <div className="space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                          <div className="p-2 border vtt-border vtt-surface">
                            <span className="text-[10px] font-mono uppercase vtt-muted block">
                              Perícias Fixas
                            </span>
                            <span className="font-medium">
                              {selectedBackground.skills
                                .map((sk) => DND5E_SKILL_BY_ID[sk]?.namePt || sk)
                                .join(', ')}
                            </span>
                          </div>
                          <div className="p-2 border vtt-border vtt-surface">
                            <span className="text-[10px] font-mono uppercase vtt-muted block">
                              Talento de Origem
                            </span>
                            <span className="font-medium">{selectedBackground.originFeat}</span>
                          </div>
                        </div>
                        <p className="text-[11px] vtt-muted">
                          <strong>Ferramenta:</strong> {selectedBackground.toolProficiency}
                        </p>

                        {/* 2024 Ability Bonus Distributor */}
                        <div className="pt-2 border-t vtt-border space-y-2">
                          <span className="block text-[11px] font-semibold">
                            Bônus de Atributo da Origem (Regra 2024)
                          </span>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: '2_1', label: '+2 / +1' },
                                { id: '1_1_1', label: '+1 / +1 / +1' },
                                { id: 'none', label: 'Manual' },
                              ] as const
                            ).map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setBuild((p) => ({ ...p, bgBonusMode: m.id }))}
                                className={`py-1.5 text-[11px] font-semibold border transition-colors ${
                                  build.bgBonusMode === m.id
                                    ? 'vtt-accent-btn border-transparent'
                                    : 'vtt-border vtt-surface vtt-muted hover:vtt-text'
                                }`}
                              >
                                {m.label}
                              </button>
                            ))}
                          </div>

                          {build.bgBonusMode === '2_1' && (
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-mono vtt-muted mb-0.5">
                                  Atributo +2
                                </label>
                                <select
                                  value={
                                    build.bgBonusPrimary || selectedBackground.abilityOptions[0]
                                  }
                                  onChange={(e) => {
                                    const nextP = e.target.value as DnD5eAbilityId;
                                    setBuild((p) => ({
                                      ...p,
                                      bgBonusPrimary: nextP,
                                      bgBonusSecondary:
                                        p.bgBonusSecondary === nextP
                                          ? selectedBackground.abilityOptions.find(
                                              (a) => a !== nextP
                                            )
                                          : p.bgBonusSecondary,
                                    }));
                                  }}
                                  className="w-full px-2 py-1 text-xs border vtt-border vtt-surface"
                                >
                                  {selectedBackground.abilityOptions.map((ab) => (
                                    <option key={ab} value={ab}>
                                      {DND5E_ABILITY_BY_ID[ab].namePt} (+2)
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] font-mono vtt-muted mb-0.5">
                                  Atributo +1
                                </label>
                                <select
                                  value={
                                    build.bgBonusSecondary ||
                                    selectedBackground.abilityOptions.find(
                                      (a) =>
                                        a !==
                                        (build.bgBonusPrimary ||
                                          selectedBackground.abilityOptions[0])
                                    ) ||
                                    selectedBackground.abilityOptions[1]
                                  }
                                  onChange={(e) =>
                                    setBuild((p) => ({
                                      ...p,
                                      bgBonusSecondary: e.target.value as DnD5eAbilityId,
                                    }))
                                  }
                                  className="w-full px-2 py-1 text-xs border vtt-border vtt-surface"
                                >
                                  {selectedBackground.abilityOptions
                                    .filter(
                                      (ab) =>
                                        ab !==
                                        (build.bgBonusPrimary ||
                                          selectedBackground.abilityOptions[0])
                                    )
                                    .map((ab) => (
                                      <option key={ab} value={ab}>
                                        {DND5E_ABILITY_BY_ID[ab].namePt} (+1)
                                      </option>
                                    ))}
                                </select>
                              </div>
                            </div>
                          )}

                          {Object.keys(previewBgBonuses).length > 0 && (
                            <p className="text-[10px] font-mono vtt-accent-text">
                              Será aplicado automaticamente:{' '}
                              {Object.entries(previewBgBonuses)
                                .map(
                                  ([ab, val]) =>
                                    `${DND5E_ABILITY_BY_ID[ab as DnD5eAbilityId]?.abbrPt} +${val}`
                                )
                                .join(' · ')}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT: Class, Subclass, Skills & Progression Preview */}
                <div className="space-y-4">
                  <div className="p-3.5 border vtt-border vtt-canvas space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
                        3. Classe &amp; Subclasse
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setHbCategory('class');
                          resetHomebrewForm('class');
                          setMainTab('homebrew');
                        }}
                        className="text-[11px] font-medium vtt-accent-text hover:underline inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Criar Homebrew</span>
                      </button>
                    </div>

                    <select
                      value={build.classId}
                      onChange={(e) => handleSelectClass(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border vtt-border vtt-surface font-medium"
                    >
                      <option value="">— Escolher Classe —</option>
                      <optgroup label="Classes Oficiais (D&D 2024)">
                        {officialClasses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} (d{c.hitDie})
                          </option>
                        ))}
                      </optgroup>
                      {homebrewClasses.length > 0 && (
                        <optgroup label="Classes Homebrew">
                          {homebrewClasses.map((c) => (
                            <option key={c.id} value={c.id}>
                              ★ {c.name} (d{c.hitDie} ·{' '}
                              {c.homebrewScope === 'campaign' ? 'Campanha' : 'Pessoal'})
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>

                    {selectedClass && (
                      <div className="space-y-3 text-xs">
                        {/* Subclass */}
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[10px] font-mono uppercase vtt-muted">
                              Subclasse {build.level < 3 ? '(desbloqueia no Nv 3)' : ''}
                            </label>
                            <button
                              type="button"
                              onClick={() => setCustomSubclassMode((v) => !v)}
                              className="text-[10px] vtt-muted hover:vtt-text underline"
                            >
                              {customSubclassMode ? 'Usar lista' : 'Digitar personalizada'}
                            </button>
                          </div>
                          {customSubclassMode || selectedClass.subclasses.length === 0 ? (
                            <input
                              type="text"
                              value={build.subclass}
                              onChange={(e) =>
                                setBuild((p) => ({ ...p, subclass: e.target.value }))
                              }
                              placeholder="Ex: Oath of the Storm (Homebrew)..."
                              className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-surface"
                            />
                          ) : (
                            <select
                              value={build.subclass}
                              onChange={(e) =>
                                setBuild((p) => ({ ...p, subclass: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-surface"
                            >
                              <option value="">— Nenhuma / Escolher depois —</option>
                              {selectedClass.subclasses.map((sc) => (
                                <option key={sc} value={sc}>
                                  {sc}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        {/* Class Stats Summary */}
                        <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                          <span className="px-1.5 py-0.5 border vtt-border vtt-surface">
                            Dado de Vida: d{selectedClass.hitDie} (+{selectedClass.hpPerLevelAverage}/nv)
                          </span>
                          <span className="px-1.5 py-0.5 border vtt-border vtt-surface">
                            Salvaguardas:{' '}
                            {selectedClass.savingThrows
                              .map((a) => DND5E_ABILITY_BY_ID[a]?.abbrPt)
                              .join(', ')}
                          </span>
                          {selectedClass.spellcasting && (
                            <span className="px-1.5 py-0.5 border border-violet-500/40 text-violet-300">
                              Magia:{' '}
                              {DND5E_ABILITY_BY_ID[selectedClass.spellcasting.ability].abbrPt} (
                              {selectedClass.spellcasting.type === 'full'
                                ? 'Completa'
                                : selectedClass.spellcasting.type === 'half'
                                ? 'Meia 2024'
                                : 'Pacto'}
                              )
                            </span>
                          )}
                        </div>

                        {/* Class Skill Choices */}
                        {selectedClass.skillChoices.count > 0 && (
                          <div className="pt-2 border-t vtt-border space-y-1.5">
                            <p className="text-[11px] font-semibold">
                              Perícias Iniciais da Classe ({build.chosenClassSkills.length}/
                              {selectedClass.skillChoices.count})
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {classSkillPool.map((skId) => {
                                const active = build.chosenClassSkills.includes(skId);
                                const fromBg = bgFixedSkillsSet.has(skId);
                                return (
                                  <button
                                    key={skId}
                                    type="button"
                                    onClick={() => toggleClassSkill(skId)}
                                    className={`px-2 py-0.5 text-[10px] border transition-colors ${
                                      active
                                        ? 'vtt-accent-btn border-transparent'
                                        : fromBg
                                        ? 'border-emerald-500/40 text-emerald-400 vtt-surface'
                                        : 'vtt-border vtt-surface vtt-muted hover:vtt-text'
                                    }`}
                                    title={
                                      fromBg
                                        ? 'Já garantida pela sua Origem'
                                        : 'Selecionar proficiência'
                                    }
                                  >
                                    {DND5E_SKILL_BY_ID[skId]?.namePt || skId}
                                    {fromBg ? ' (Origem)' : ''}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Live Level-Up Preview Card */}
                  <div className="p-3.5 border vtt-border vtt-canvas space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono uppercase tracking-wider font-bold inline-flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 vtt-accent-text" />
                        <span>Desbloqueado até o Nível {build.level}</span>
                      </span>
                      {activeSpellSlotEntries.length > 0 && (
                        <span className="text-[10px] font-mono text-violet-300">
                          Espaços:{' '}
                          {activeSpellSlotEntries
                            .map((e) => `${e.circle}º:${e.count}`)
                            .join(' · ')}
                        </span>
                      )}
                    </div>

                    {unlockedFeaturesPreview.length === 0 ? (
                      <p className="text-[11px] vtt-muted">
                        Selecione uma Classe ou Espécie para ver todas as habilidades liberadas
                        automaticamente conforme você sobe de nível.
                      </p>
                    ) : (
                      <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
                        {unlockedFeaturesPreview.map((item, idx) => (
                          <div
                            key={`${item.source}_${item.level}_${idx}`}
                            className="flex items-start gap-2 text-[11px] py-1 border-b vtt-border/50 last:border-b-0"
                          >
                            <span className="font-mono text-[10px] px-1.5 py-0.5 vtt-surface border vtt-border shrink-0">
                              Nv {item.level}
                            </span>
                            <span className="leading-snug flex-1">{item.text}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* TAB 2: HOMEBREW STUDIO */
            <div className="space-y-4">
              {/* Category Selector */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b vtt-border">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'class', label: 'Classes Homebrew' },
                      { id: 'species', label: 'Espécies Homebrew' },
                      { id: 'background', label: 'Origens Homebrew' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setHbCategory(cat.id);
                        resetHomebrewForm(cat.id);
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${
                        hbCategory === cat.id
                          ? 'vtt-accent-btn border-transparent'
                          : 'vtt-border vtt-canvas vtt-muted hover:vtt-text'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => resetHomebrewForm(hbCategory)}
                  className="px-2.5 py-1.5 text-xs border vtt-border vtt-canvas hover:vtt-subtle inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Novo em branco</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Saved Homebrews List */}
                <div className="lg:col-span-4 space-y-2">
                  <span className="block text-[10px] font-mono uppercase tracking-wider vtt-muted">
                    Salvos ({filteredHomebrews.length})
                  </span>
                  {filteredHomebrews.length === 0 ? (
                    <div className="p-4 border border-dashed vtt-border text-center text-xs vtt-muted">
                      Nenhum Homebrew nesta categoria ainda. Crie ao lado ou clone uma regra oficial!
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                      {filteredHomebrews.map((doc) => {
                        const canDelete =
                          doc.scope === 'personal' ||
                          doc.creatorUid === currentUserUid ||
                          isGM;
                        return (
                          <div
                            key={doc.id}
                            className={`p-2.5 border transition-colors ${
                              hbEditingId === doc.id
                                ? 'border-[var(--vtt-accent)] vtt-subtle'
                                : 'vtt-border vtt-canvas'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-semibold truncate">{doc.name}</p>
                                <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-mono vtt-muted">
                                  {doc.scope === 'campaign' ? (
                                    <span className="inline-flex items-center gap-0.5 text-emerald-400">
                                      <Globe className="w-2.5 h-2.5" />
                                      Campanha
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-0.5">
                                      <User className="w-2.5 h-2.5" />
                                      Pessoal
                                    </span>
                                  )}
                                  <span>· por {doc.creatorName}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (doc.category === 'class') handleSelectClass(doc.id);
                                    if (doc.category === 'species') handleSelectSpecies(doc.id);
                                    if (doc.category === 'background') handleSelectBackground(doc.id);
                                    setMainTab('build');
                                  }}
                                  className="px-1.5 py-0.5 text-[10px] font-semibold vtt-accent-btn"
                                  title="Selecionar na ficha"
                                >
                                  Usar
                                </button>
                                {canDelete && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleEditHomebrewDoc(doc)}
                                      className="p-1 vtt-muted hover:vtt-text"
                                      title="Editar"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (hbEditingId === doc.id) resetHomebrewForm(hbCategory);
                                        void onDeleteHomebrew(doc);
                                      }}
                                      className="p-1 vtt-muted hover:text-red-400"
                                      title="Excluir"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Homebrew Editor Form */}
                <div className="lg:col-span-8 p-4 border vtt-border vtt-canvas space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b vtt-border">
                    <span className="text-xs font-bold">
                      {hbEditingId ? 'Editando Homebrew' : 'Criar Novo Homebrew'}
                    </span>
                    {/* Clone Official Helper */}
                    <div className="flex items-center gap-1.5">
                      <Copy className="w-3 h-3 vtt-muted" />
                      <select
                        value=""
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          if (hbCategory === 'class') {
                            const found = OFFICIAL_DND5E_CLASSES.find((c) => c.id === val);
                            if (found) loadClassIntoForm(found, false);
                          } else if (hbCategory === 'species') {
                            const found = OFFICIAL_DND5E_SPECIES.find((s) => s.id === val);
                            if (found) loadSpeciesIntoForm(found, false);
                          } else {
                            const found = OFFICIAL_DND5E_BACKGROUNDS.find((b) => b.id === val);
                            if (found) loadBackgroundIntoForm(found, false);
                          }
                        }}
                        className="px-2 py-1 text-[11px] border vtt-border vtt-surface"
                      >
                        <option value="">Clonar oficial como base...</option>
                        {hbCategory === 'class' &&
                          OFFICIAL_DND5E_CLASSES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        {hbCategory === 'species' &&
                          OFFICIAL_DND5E_SPECIES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        {hbCategory === 'background' &&
                          OFFICIAL_DND5E_BACKGROUNDS.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  {/* CLASS HOMEBREW FORM */}
                  {hbCategory === 'class' && (
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="sm:col-span-1">
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Nome da Classe *
                          </label>
                          <input
                            type="text"
                            value={clsName}
                            onChange={(e) => setClsName(e.target.value)}
                            placeholder="Ex: Artífice, Caçador de Sangue"
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Dado de Vida
                          </label>
                          <select
                            value={clsHitDie}
                            onChange={(e) => {
                              const hd = Number(e.target.value);
                              setClsHitDie(hd);
                              setClsHpAvg(Math.floor(hd / 2) + 1);
                            }}
                            className="w-full px-2 py-1.5 border vtt-border vtt-surface"
                          >
                            {[6, 8, 10, 12].map((d) => (
                              <option key={d} value={d}>
                                d{d}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            PV Médio / Nível
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={clsHpAvg}
                            onChange={(e) => setClsHpAvg(Math.max(1, Number(e.target.value) || 1))}
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface font-mono"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Salvaguardas (até 2)
                          </label>
                          <div className="flex flex-wrap gap-1">
                            {DND5E_ABILITIES.map((ab) => {
                              const on = clsSaves.includes(ab.id);
                              return (
                                <button
                                  key={ab.id}
                                  type="button"
                                  onClick={() =>
                                    setClsSaves((prev) =>
                                      prev.includes(ab.id)
                                        ? prev.filter((x) => x !== ab.id)
                                        : [...prev.slice(-1), ab.id]
                                    )
                                  }
                                  className={`px-2 py-1 text-[10px] font-mono border ${
                                    on ? 'vtt-accent-btn border-transparent' : 'vtt-border vtt-surface vtt-muted'
                                  }`}
                                >
                                  {ab.abbrPt}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Treinamento em Armaduras
                          </label>
                          <div className="flex flex-wrap gap-2 text-[11px]">
                            {[
                              { label: 'Leves', val: clsArmorLight, set: setClsArmorLight },
                              { label: 'Médias', val: clsArmorMedium, set: setClsArmorMedium },
                              { label: 'Pesadas', val: clsArmorHeavy, set: setClsArmorHeavy },
                              { label: 'Escudos', val: clsArmorShields, set: setClsArmorShields },
                            ].map((it) => (
                              <label key={it.label} className="inline-flex items-center gap-1 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={it.val}
                                  onChange={(e) => it.set(e.target.checked)}
                                />
                                <span>{it.label}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Proficiência em Armas
                          </label>
                          <input
                            type="text"
                            value={clsWeapons}
                            onChange={(e) => setClsWeapons(e.target.value)}
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Subclasses (separadas por vírgula)
                          </label>
                          <input
                            type="text"
                            value={clsSubclassesText}
                            onChange={(e) => setClsSubclassesText(e.target.value)}
                            placeholder="Ex: Alquimista, Armeiro, Artilheiro"
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Conjuração
                          </label>
                          <select
                            value={clsSpellMode}
                            onChange={(e) =>
                              setClsSpellMode(e.target.value as 'none' | DnD5eSpellcastingTableId)
                            }
                            className="w-full px-2 py-1.5 border vtt-border vtt-surface"
                          >
                            <option value="none">Não conjura</option>
                            <option value="full_caster">Conjurador Completo</option>
                            <option value="half_caster_2024">Meio Conjurador (2024)</option>
                            <option value="pact_magic">Magia de Pacto (Warlock)</option>
                          </select>
                        </div>
                        {clsSpellMode !== 'none' && (
                          <div>
                            <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                              Atributo Mágico
                            </label>
                            <select
                              value={clsSpellAbility}
                              onChange={(e) =>
                                setClsSpellAbility(e.target.value as 'int' | 'wis' | 'cha')
                              }
                              className="w-full px-2 py-1.5 border vtt-border vtt-surface"
                            >
                              <option value="int">Inteligência (INT)</option>
                              <option value="wis">Sabedoria (SAB)</option>
                              <option value="cha">Carisma (CAR)</option>
                            </select>
                          </div>
                        )}
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Qtd. Perícias Iniciais
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={6}
                            value={clsSkillCount}
                            onChange={(e) =>
                              setClsSkillCount(Math.max(0, Math.min(6, Number(e.target.value) || 0)))
                            }
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] font-mono uppercase vtt-muted">
                            Opções de Perícia da Classe
                          </label>
                          <label className="inline-flex items-center gap-1 text-[11px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={clsSkillAny}
                              onChange={(e) => setClsSkillAny(e.target.checked)}
                            />
                            <span>Qualquer perícia</span>
                          </label>
                        </div>
                        {!clsSkillAny && (
                          <div className="flex flex-wrap gap-1">
                            {DND5E_SKILLS.map((sk) => {
                              const on = clsSkillOptions.includes(sk.id);
                              return (
                                <button
                                  key={sk.id}
                                  type="button"
                                  onClick={() =>
                                    setClsSkillOptions((prev) =>
                                      prev.includes(sk.id)
                                        ? prev.filter((x) => x !== sk.id)
                                        : [...prev, sk.id]
                                    )
                                  }
                                  className={`px-1.5 py-0.5 text-[10px] border ${
                                    on ? 'vtt-accent-btn border-transparent' : 'vtt-border vtt-surface vtt-muted'
                                  }`}
                                >
                                  {sk.namePt}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Level Progression 1-20 */}
                      <div className="pt-2 border-t vtt-border space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-mono uppercase vtt-muted font-bold">
                            Progressão por Nível (habilidades separadas por vírgula)
                          </label>
                          <button
                            type="button"
                            onClick={() => setClsProgShowAll((v) => !v)}
                            className="text-[10px] vtt-accent-text hover:underline"
                          >
                            {clsProgShowAll ? 'Mostrar Nv 1–10' : 'Expandir Nv 1–20'}
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                          {Array.from({ length: clsProgShowAll ? 20 : 10 }, (_, idx) => idx + 1).map(
                            (lv) => (
                              <div key={lv} className="flex items-center gap-1.5">
                                <span className="w-10 text-[10px] font-mono vtt-muted shrink-0">
                                  Nv {lv}
                                </span>
                                <input
                                  type="text"
                                  value={clsProgression[String(lv)] || ''}
                                  onChange={(e) =>
                                    setClsProgression((prev) => ({
                                      ...prev,
                                      [String(lv)]: e.target.value,
                                    }))
                                  }
                                  placeholder="Ex: Ataque Extra, Talento..."
                                  className="flex-1 px-2 py-1 text-[11px] border vtt-border vtt-surface"
                                />
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SPECIES HOMEBREW FORM */}
                  {hbCategory === 'species' && (
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Nome da Espécie *
                          </label>
                          <input
                            type="text"
                            value={spcName}
                            onChange={(e) => setSpcName(e.target.value)}
                            placeholder="Ex: Forjado Bélico, Tabaxi"
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Deslocamento
                          </label>
                          <input
                            type="text"
                            value={spcSpeed}
                            onChange={(e) => setSpcSpeed(e.target.value)}
                            placeholder="9m (30 ft.)"
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Bônus PV/Nível
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            value={spcHpBonus}
                            onChange={(e) => setSpcHpBonus(Math.max(0, Number(e.target.value) || 0))}
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface font-mono"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4">
                        <div>
                          <span className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Tamanhos Permitidos
                          </span>
                          <div className="flex items-center gap-1.5">
                            {SIZE_OPTIONS.map((sz) => {
                              const on = spcSizes.includes(sz);
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  onClick={() =>
                                    setSpcSizes((prev) =>
                                      prev.includes(sz)
                                        ? prev.length > 1
                                          ? prev.filter((x) => x !== sz)
                                          : prev
                                        : [...prev, sz]
                                    )
                                  }
                                  className={`px-2 py-1 text-[10px] border ${
                                    on ? 'vtt-accent-btn border-transparent' : 'vtt-border vtt-surface vtt-muted'
                                  }`}
                                >
                                  {sz}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Perícias extras à escolha
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={4}
                            value={spcSkillChoiceCount}
                            onChange={(e) =>
                              setSpcSkillChoiceCount(Math.max(0, Math.min(4, Number(e.target.value) || 0)))
                            }
                            className="w-20 px-2 py-1 border vtt-border vtt-surface font-mono"
                          />
                        </div>

                        <label className="inline-flex items-center gap-1.5 cursor-pointer pt-4">
                          <input
                            type="checkbox"
                            checked={spcGrantOriginFeat}
                            onChange={(e) => setSpcGrantOriginFeat(e.target.checked)}
                          />
                          <span>Ganha 1 Talento de Origem extra</span>
                        </label>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                          Traços da Espécie (um por linha)
                        </label>
                        <textarea
                          rows={4}
                          value={spcTraitsText}
                          onChange={(e) => setSpcTraitsText(e.target.value)}
                          placeholder="Ex: Visão no Escuro (18m)&#10;Resistência a Dano Elétrico"
                          className="w-full px-2.5 py-1.5 border vtt-border vtt-surface text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Habilidade Desbloqueada no Nv 3 (opcional)
                          </label>
                          <input
                            type="text"
                            value={spcLv3Trait}
                            onChange={(e) => setSpcLv3Trait(e.target.value)}
                            placeholder="Ex: Forma Etérea (1/Descanso Longo)"
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Habilidade Desbloqueada no Nv 5 (opcional)
                          </label>
                          <input
                            type="text"
                            value={spcLv5Trait}
                            onChange={(e) => setSpcLv5Trait(e.target.value)}
                            placeholder="Ex: Asas Temporárias (10 min)"
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* BACKGROUND HOMEBREW FORM */}
                  {hbCategory === 'background' && (
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Nome da Origem / Antecedente *
                          </label>
                          <input
                            type="text"
                            value={bgName}
                            onChange={(e) => setBgName(e.target.value)}
                            placeholder="Ex: Caçador de Relíquias, Ex-Pirata"
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Talento de Origem (Origin Feat)
                          </label>
                          <input
                            type="text"
                            list="dnd5e-origin-feats-list"
                            value={bgOriginFeat}
                            onChange={(e) => setBgOriginFeat(e.target.value)}
                            placeholder="Ex: Alert, Lucky ou Talento Homebrew"
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface"
                          />
                          <datalist id="dnd5e-origin-feats-list">
                            {DND5E_ORIGIN_FEATS.map((f) => (
                              <option key={f} value={f} />
                            ))}
                          </datalist>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Proficiência em Ferramenta
                          </label>
                          <input
                            type="text"
                            value={bgTool}
                            onChange={(e) => setBgTool(e.target.value)}
                            placeholder="Ex: Ferramentas de Ladrão, Kit de Alquimia"
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                            Bônus PV/Nível (ex: 2 se Tough)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            value={bgHpBonus}
                            onChange={(e) => setBgHpBonus(Math.max(0, Number(e.target.value) || 0))}
                            className="w-full px-2.5 py-1.5 border vtt-border vtt-surface font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                          Atributos Elegíveis para +2/+1 ou +1/+1/+1 (selecione 3)
                        </label>
                        <div className="flex flex-wrap gap-1">
                          {DND5E_ABILITIES.map((ab) => {
                            const on = bgAbilityOptions.includes(ab.id);
                            return (
                              <button
                                key={ab.id}
                                type="button"
                                onClick={() =>
                                  setBgAbilityOptions((prev) =>
                                    prev.includes(ab.id)
                                      ? prev.filter((x) => x !== ab.id)
                                      : prev.length >= 3
                                      ? [...prev.slice(1), ab.id]
                                      : [...prev, ab.id]
                                  )
                                }
                                className={`px-2 py-1 text-[10px] font-mono border ${
                                  on ? 'vtt-accent-btn border-transparent' : 'vtt-border vtt-surface vtt-muted'
                                }`}
                              >
                                {ab.abbrPt} ({ab.namePt})
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                          Perícias Fixas (normalmente 2)
                        </label>
                        <div className="flex flex-wrap gap-1">
                          {DND5E_SKILLS.map((sk) => {
                            const on = bgSkills.includes(sk.id);
                            return (
                              <button
                                key={sk.id}
                                type="button"
                                onClick={() =>
                                  setBgSkills((prev) =>
                                    prev.includes(sk.id)
                                      ? prev.filter((x) => x !== sk.id)
                                      : [...prev, sk.id]
                                  )
                                }
                                className={`px-1.5 py-0.5 text-[10px] border ${
                                  on ? 'vtt-accent-btn border-transparent' : 'vtt-border vtt-surface vtt-muted'
                                }`}
                              >
                                {sk.namePt}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
                          Notas / Benefícios Extras da Origem
                        </label>
                        <textarea
                          rows={2}
                          value={bgNotes}
                          onChange={(e) => setBgNotes(e.target.value)}
                          placeholder="Equipamento inicial, contatos ou regra especial..."
                          className="w-full px-2.5 py-1.5 border vtt-border vtt-surface text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {/* Save Scope + Buttons */}
                  <div className="pt-3 border-t vtt-border flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-[11px]">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="hb_scope"
                          checked={hbScope === 'personal' || !canSaveCampaignHomebrew}
                          onChange={() => setHbScope('personal')}
                        />
                        <span>Minha conta (todas as mesas)</span>
                      </label>
                      {canSaveCampaignHomebrew && (
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name="hb_scope"
                            checked={hbScope === 'campaign'}
                            onChange={() => setHbScope('campaign')}
                          />
                          <span>Compartilhar nesta campanha</span>
                        </label>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={hbSaving}
                        onClick={() => void handleSubmitHomebrew(false)}
                        className="px-3 py-1.5 text-xs font-semibold border vtt-border vtt-surface hover:vtt-subtle disabled:opacity-50"
                      >
                        {hbSaving ? 'Salvando...' : 'Salvar Homebrew'}
                      </button>
                      <button
                        type="button"
                        disabled={hbSaving}
                        onClick={() => void handleSubmitHomebrew(true)}
                        className="px-3 py-1.5 text-xs font-semibold vtt-accent-btn inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Salvar e Usar</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {mainTab === 'build' && (
          <div className="px-4 sm:px-5 py-3 border-t vtt-border vtt-canvas flex items-center justify-between gap-3 shrink-0">
            <p className="text-[11px] vtt-muted hidden sm:block">
              <Shield className="w-3.5 h-3.5 inline mr-1 vtt-accent-text" />
              Suas notas manuais são preservadas e toda alteração suporta Desfazer (Ctrl+Z).
            </p>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium border vtt-border vtt-surface hover:vtt-subtle"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleApplyBuild}
                className="px-4 py-2 text-xs font-semibold vtt-accent-btn inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Aplicar na Ficha</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
