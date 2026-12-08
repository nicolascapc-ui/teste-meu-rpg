import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Dices,
  Edit3,
  Globe,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  User,
  Wand2,
  X,
} from 'lucide-react';
import type { SheetBlock } from '../types/vtt';
import {
  applyCoC7eBuildToBlocks,
  COC7E_ATTRS,
  COC7E_BACKGROUND_TABLES,
  COC7E_OCC_POINTS_FORMULAS,
  COC7E_OFFICIAL_OCCUPATIONS,
  COC7E_SKILL_BY_ID,
  COC7E_SKILLS,
  computeCoC7eFinances,
  getCoC7eAgeBracket,
  readCoC7eBuildStateFromBlocks,
  runCoC7eDevelopmentPhase,
  type CoC7eAttrId,
  type CoC7eBuildState,
  type CoC7eDevPhaseResult,
  type CoC7eEra,
  type CoC7eHomebrewDoc,
  type CoC7eOccPointsFormulaKey,
  type CoC7eOccupationRule,
  type CoC7eSkillId,
} from '../lib/coc7eRules';

interface CoC7eBuilderModalProps {
  open: boolean;
  onClose: () => void;
  blocks: SheetBlock[];
  occupations: CoC7eOccupationRule[];
  homebrewDocs: CoC7eHomebrewDoc[];
  canSaveCampaignHomebrew: boolean;
  currentUserUid: string;
  isGM: boolean;
  onApplyBlocks: (nextBlocks: SheetBlock[], feedbackMsg: string) => void;
  onSaveHomebrew: (params: {
    id?: string;
    name: string;
    scope: 'personal' | 'campaign';
    payload: CoC7eOccupationRule;
  }) => Promise<CoC7eHomebrewDoc | null>;
  onDeleteHomebrew: (doc: CoC7eHomebrewDoc) => Promise<void>;
}

const pickRandom = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const roll3d6x5 = () =>
  (Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1) * 5;
const roll2d6p6x5 = () =>
  (Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1 + 6) * 5;

export function CoC7eBuilderModal({
  open,
  onClose,
  blocks,
  occupations,
  homebrewDocs,
  canSaveCampaignHomebrew,
  currentUserUid,
  isGM,
  onApplyBlocks,
  onSaveHomebrew,
  onDeleteHomebrew,
}: CoC7eBuilderModalProps) {
  const [mainTab, setMainTab] = useState<'build' | 'dev' | 'homebrew'>('build');
  const [build, setBuild] = useState<CoC7eBuildState>(() =>
    readCoC7eBuildStateFromBlocks(blocks, occupations)
  );
  const [rolledAttrs, setRolledAttrs] = useState<Partial<Record<CoC7eAttrId, number>> | undefined>(undefined);
  const [rolledLuck, setRolledLuck] = useState<number | undefined>(undefined);
  const [resetResourcesToMax, setResetResourcesToMax] = useState(false);
  const [devResults, setDevResults] = useState<CoC7eDevPhaseResult[] | null>(null);

  // Homebrew form state (Occupation)
  const [hbEditingId, setHbEditingId] = useState<string | null>(null);
  const [hbScope, setHbScope] = useState<'personal' | 'campaign'>('personal');
  const [hbSaving, setHbSaving] = useState(false);
  const [occName, setOccName] = useState('');
  const [occEra, setOccEra] = useState<'ambas' | 'moderna'>('ambas');
  const [occLovecraft, setOccLovecraft] = useState(false);
  const [occCreditMin, setOccCreditMin] = useState(10);
  const [occCreditMax, setOccCreditMax] = useState(50);
  const [occFormulaKey, setOccFormulaKey] = useState<CoC7eOccPointsFormulaKey>('edu_4');
  const [occSkills, setOccSkills] = useState<CoC7eSkillId[]>(['encontrar', 'psicologia', 'usar_bibliotecas']);
  const [occAnyCount, setOccAnyCount] = useState(2);

  useEffect(() => {
    if (!open) return;
    setBuild(readCoC7eBuildStateFromBlocks(blocks, occupations));
    setRolledAttrs(undefined);
    setRolledLuck(undefined);
    setDevResults(null);
  }, [open, blocks, occupations]);

  const selectedOcc = useMemo(
    () => occupations.find((o) => o.id === build.occupationId),
    [occupations, build.occupationId]
  );

  const ageBracket = useMemo(() => getCoC7eAgeBracket(build.age), [build.age]);

  const markedSkillsCount = useMemo(
    () => blocks.filter((b) => b.type === 'attribute' && b.section === 'Perícias' && b.marked).length,
    [blocks]
  );

  const financesPreview = useMemo(
    () => computeCoC7eFinances(build.era, selectedOcc?.nivelCreditoMin ?? 20),
    [build.era, selectedOcc]
  );

  if (!open) return null;

  const handleRollStats = () => {
    const next: Partial<Record<CoC7eAttrId, number>> = {};
    for (const a of COC7E_ATTRS) {
      next[a.id] = a.genFormula === '(2d6+6)*5' ? roll2d6p6x5() : roll3d6x5();
    }
    const luck1 = roll3d6x5();
    const luck2 = build.age <= 19 ? roll3d6x5() : luck1;
    setRolledAttrs(next);
    setRolledLuck(Math.max(luck1, luck2));
    setResetResourcesToMax(true);
  };

  const handleRollBackground = () => {
    const bg = [
      `Ideologia / Crenças: ${pickRandom(COC7E_BACKGROUND_TABLES.ideologiaCrenças)}`,
      `Pessoa Significativa: ${pickRandom(COC7E_BACKGROUND_TABLES.pessoasSignificativasQuem)} — ${pickRandom(COC7E_BACKGROUND_TABLES.pessoasSignificativasMotivo)}`,
      `Local Importante: ${pickRandom(COC7E_BACKGROUND_TABLES.locaisImportantes)}`,
      `Pertence Querido: ${pickRandom(COC7E_BACKGROUND_TABLES.pertencesQueridos)}`,
      `Característica Marcante: ${pickRandom(COC7E_BACKGROUND_TABLES.caracteristicas)}`,
      '\nFerimentos / Cicatrizes:\nFobias / Manias:\nTomos, Feitiços & Artefatos:\nEncontros com Entidades:',
    ].join('\n');
    setBuild((prev) => ({ ...prev, backgroundSummary: bg }));
  };

  const handleApplyBuild = () => {
    const nextBlocks = applyCoC7eBuildToBlocks(blocks, build, occupations, {
      rolledAttrs,
      rolledLuck,
      resetResourcesToMax,
    });
    onApplyBlocks(
      nextBlocks,
      `Investigador CoC 7e atualizado: ${selectedOcc?.name || 'Sem Ocupação'} (${build.era}, ${build.age} anos)`
    );
    onClose();
  };

  const handleRunDevelopmentPhase = () => {
    const { nextBlocks, results } = runCoC7eDevelopmentPhase(blocks);
    setDevResults(results);
    if (results.length > 0) {
      const improvedCount = results.filter((r) => r.improved).length;
      onApplyBlocks(
        nextBlocks,
        `Fase de Desenvolvimento CoC 7e: ${improvedCount}/${results.length} perícia(s) evoluída(s)`
      );
    }
  };

  const resetHbForm = () => {
    setHbEditingId(null);
    setOccName('');
    setOccEra('ambas');
    setOccLovecraft(false);
    setOccCreditMin(10);
    setOccCreditMax(50);
    setOccFormulaKey('edu_4');
    setOccSkills(['encontrar', 'psicologia', 'usar_bibliotecas']);
    setOccAnyCount(2);
  };

  const cloneOccupation = (occ: CoC7eOccupationRule, editId?: string) => {
    setHbEditingId(editId || null);
    setOccName(editId ? occ.name : `${occ.name} (Homebrew)`);
    setOccEra(occ.era);
    setOccLovecraft(occ.lovecraftiana);
    setOccCreditMin(occ.nivelCreditoMin);
    setOccCreditMax(occ.nivelCreditoMax);
    setOccFormulaKey(occ.pointsFormulaKey);
    setOccSkills([...occ.periciasOcupacionais]);
    const anyGrp = occ.escolhasPericias.find((g) => g.tipo === 'qualquer');
    setOccAnyCount(anyGrp?.quantidade ?? 2);
  };

  const handleSaveOccHomebrew = async (andUse: boolean) => {
    setHbSaving(true);
    try {
      const name = occName.trim() || 'Ocupação Homebrew';
      const payload: CoC7eOccupationRule = {
        id: hbEditingId || `coc_occ_${Date.now().toString(36)}`,
        name,
        era: occEra,
        lovecraftiana: occLovecraft,
        nivelCreditoMin: Math.max(0, Math.min(99, occCreditMin)),
        nivelCreditoMax: Math.max(occCreditMin, Math.min(99, occCreditMax)),
        pointsFormulaKey: occFormulaKey,
        periciasOcupacionais: occSkills,
        escolhasPericias: occAnyCount > 0 ? [{ tipo: 'qualquer', quantidade: occAnyCount }] : [],
      };
      const saved = await onSaveHomebrew({
        id: hbEditingId || undefined,
        name,
        scope: canSaveCampaignHomebrew ? hbScope : 'personal',
        payload,
      });
      if (saved && andUse) {
        setBuild((prev) => ({ ...prev, occupationId: saved.id }));
        setMainTab('build');
      }
      resetHbForm();
    } finally {
      setHbSaving(false);
    }
  };

  const extraChoicesCount = (selectedOcc?.escolhasPericias || []).reduce((sum, g) => sum + g.quantidade, 0);

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-emerald-500/30 bg-[#101413] text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#141a18] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              <Wand2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold tracking-wide text-emerald-100">
                Chamado de Cthulhu 7ª Ed. · Investigador & Homebrew
              </h2>
              <p className="text-[11px] text-stone-400">
                28 Ocupações · Modificadores de Idade · Fase de Desenvolvimento · Finanças & Homebrew
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMainTab('build')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  mainTab === 'build' ? 'bg-emerald-700 text-white shadow' : 'text-stone-400 hover:text-white'
                }`}
              >
                <Wand2 className="h-3.5 w-3.5" /> Investigador
              </button>
              <button
                type="button"
                onClick={() => setMainTab('dev')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  mainTab === 'dev' ? 'bg-emerald-700 text-white shadow' : 'text-stone-400 hover:text-white'
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" /> Desenvolvimento ({markedSkillsCount})
              </button>
              <button
                type="button"
                onClick={() => setMainTab('homebrew')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  mainTab === 'homebrew' ? 'bg-emerald-700 text-white shadow' : 'text-stone-400 hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" /> Homebrew ({homebrewDocs.length})
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {mainTab === 'build' && (
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {/* Era, Age & Quick Roll */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-emerald-300">Era</label>
                <select
                  value={build.era}
                  onChange={(e) => setBuild((prev) => ({ ...prev, era: e.target.value as CoC7eEra }))}
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
                >
                  <option value="1920s">Anos 1920 (Clássica)</option>
                  <option value="Moderna">Era Moderna</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-emerald-300">
                  Idade (15–90)
                </label>
                <input
                  type="number"
                  min={15}
                  max={90}
                  value={build.age}
                  onChange={(e) =>
                    setBuild((prev) => ({
                      ...prev,
                      age: Math.max(15, Math.min(90, Number(e.target.value) || 25)),
                    }))
                  }
                  className="w-full rounded-lg border border-emerald-500/35 bg-black/50 px-3 py-2 text-sm font-bold text-emerald-200"
                />
                <div className="mt-1 text-[10px] text-stone-400">
                  Faixa {ageBracket.faixa} · MOV -{ageBracket.reducaoMOV} · {ageBracket.verificacoesEDU}× Melh. EDU
                </div>
              </div>
              <div className="flex flex-col justify-center gap-1.5">
                <button
                  type="button"
                  onClick={handleRollStats}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                >
                  <Dices className="h-3.5 w-3.5" /> Rolar Características
                </button>
                <button
                  type="button"
                  onClick={handleRollBackground}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] text-stone-300 hover:bg-white/10"
                >
                  <Sparkles className="h-3 w-3" /> Gerar Antecedentes (1d10)
                </button>
              </div>
              <div className="flex flex-col justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px]">
                <div className="font-semibold text-emerald-300">Modificador de Idade</div>
                <label className="mt-1 flex cursor-pointer items-center gap-2 text-stone-300">
                  <input
                    type="checkbox"
                    checked={Boolean(build.applyAgeModifiers)}
                    onChange={(e) =>
                      setBuild((prev) => ({ ...prev, applyAgeModifiers: e.target.checked }))
                    }
                    className="accent-emerald-500"
                  />
                  Aplicar penalidade APA (-{ageBracket.reducaoAPA}) / EDU (-{ageBracket.reducaoEDU})
                </label>
                {ageBracket.reducaoFisicaTotal > 0 && (
                  <div className="mt-1 text-[10px] text-amber-300/90">
                    Lembrete: reduza -{ageBracket.reducaoFisicaTotal} pts entre{' '}
                    {ageBracket.atributosFisicos.map((a) => a.toUpperCase()).join('/')}.
                  </div>
                )}
              </div>
            </div>

            {rolledAttrs && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-emerald-300">
                  <span>Características Roladas (serão aplicadas ao salvar)</span>
                  <span>Sorte: {rolledLuck}%</span>
                </div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {COC7E_ATTRS.map((a) => (
                    <div key={a.id} className="rounded-lg bg-black/40 p-2 text-center">
                      <div className="text-[10px] text-stone-400">{a.abbrPt}</div>
                      <div className="text-sm font-bold text-white">{rolledAttrs[a.id]}%</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Occupation Picker */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Ocupação ({occupations.length})
                  </h3>
                  {selectedOcc?.lovecraftiana && (
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      Clássica Lovecraftiana
                    </span>
                  )}
                </div>

                <select
                  value={build.occupationId}
                  onChange={(e) =>
                    setBuild((prev) => ({
                      ...prev,
                      occupationId: e.target.value,
                      chosenExtraSkills: [],
                    }))
                  }
                  className="w-full rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                >
                  <optgroup label="Oficiais — Chamado de Cthulhu 7ª Ed.">
                    {occupations
                      .filter((o) => !o.isHomebrew)
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name} {o.lovecraftiana ? '✦' : ''}
                        </option>
                      ))}
                  </optgroup>
                  {occupations.some((o) => o.isHomebrew) && (
                    <optgroup label="Homebrew">
                      {occupations
                        .filter((o) => o.isHomebrew)
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            ★ {o.name}
                          </option>
                        ))}
                    </optgroup>
                  )}
                </select>

                {selectedOcc && (
                  <div className="space-y-2.5 rounded-lg border border-white/10 bg-black/30 p-3 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-stone-400">Pontos Ocupacionais:</span>
                        <div className="font-semibold text-emerald-200">
                          {COC7E_OCC_POINTS_FORMULAS[selectedOcc.pointsFormulaKey].label}
                        </div>
                      </div>
                      <div>
                        <span className="text-stone-400">Nível de Crédito:</span>
                        <div className="font-semibold text-amber-200">
                          {selectedOcc.nivelCreditoMin} – {selectedOcc.nivelCreditoMax} ({financesPreview.padrao})
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 text-[11px] font-semibold text-stone-300">
                        Perícias Ocupacionais Fixas:
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {selectedOcc.periciasOcupacionais.map((id) => (
                          <span
                            key={id}
                            className="rounded border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-200"
                          >
                            {COC7E_SKILL_BY_ID[id]?.name || id}
                          </span>
                        ))}
                      </div>
                    </div>

                    {extraChoicesCount > 0 && (
                      <div>
                        <div className="mb-1 flex items-center justify-between text-[11px] text-stone-400">
                          <span>Perícias Ocupacionais de Escolha ({extraChoicesCount}):</span>
                          <span className="font-semibold text-emerald-300">
                            {build.chosenExtraSkills.length}/{extraChoicesCount}
                          </span>
                        </div>
                        <div className="flex max-h-32 flex-wrap gap-1 overflow-y-auto">
                          {COC7E_SKILLS.filter(
                            (s) =>
                              s.canDevelop &&
                              !selectedOcc.periciasOcupacionais.includes(s.id) &&
                              (build.era === 'Moderna' || s.era !== 'moderna')
                          ).map((sk) => {
                            const active = build.chosenExtraSkills.includes(sk.id);
                            return (
                              <button
                                key={sk.id}
                                type="button"
                                onClick={() =>
                                  setBuild((prev) => {
                                    const has = prev.chosenExtraSkills.includes(sk.id);
                                    if (has) {
                                      return {
                                        ...prev,
                                        chosenExtraSkills: prev.chosenExtraSkills.filter((x) => x !== sk.id),
                                      };
                                    }
                                    if (prev.chosenExtraSkills.length >= extraChoicesCount) return prev;
                                    return {
                                      ...prev,
                                      chosenExtraSkills: [...prev.chosenExtraSkills, sk.id],
                                    };
                                  })
                                }
                                className={`rounded border px-2 py-0.5 text-[10px] transition ${
                                  active
                                    ? 'border-emerald-400 bg-emerald-500/25 text-white'
                                    : 'border-white/10 bg-black/40 text-stone-400 hover:border-white/25'
                                }`}
                              >
                                {sk.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Background Preview & Finances */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Finanças ({build.era}) & Antecedentes
                </h3>
                <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-black/30 p-3 text-center text-xs">
                  <div>
                    <div className="text-[10px] text-stone-400">Gastos/Dia</div>
                    <div className="font-bold text-amber-200">{financesPreview.nivelGastos}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-stone-400">Dinheiro</div>
                    <div className="font-bold text-emerald-200">{financesPreview.dinheiro}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-stone-400">Patrimônio</div>
                    <div className="font-bold text-stone-100">{financesPreview.patrimonio}</div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-stone-400">
                    Antecedentes Gerados (opcional — edite livremente)
                  </label>
                  <textarea
                    rows={8}
                    value={build.backgroundSummary || ''}
                    onChange={(e) =>
                      setBuild((prev) => ({ ...prev, backgroundSummary: e.target.value }))
                    }
                    placeholder='Clique em "Gerar Antecedentes (1d10)" acima ou escreva a história do investigador...'
                    className="w-full rounded-lg border border-white/15 bg-black/50 p-2.5 text-xs text-stone-200"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DEVELOPMENT PHASE */}
        {mainTab === 'dev' && (
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs text-stone-300">
              <div className="text-sm font-bold text-emerald-200">
                Fase de Desenvolvimento do Investigador (CoC 7ª Edição)
              </div>
              <p className="mt-1 leading-relaxed">
                Em Chamado de Cthulhu não existem níveis tradicionais. Marque (●) na ficha toda perícia usada com
                sucesso (exceto Mythos de Cthulhu e Nível de Crédito). Ao executar esta fase, o sistema rola{' '}
                <strong>1d100</strong> para cada perícia marcada: se o resultado for{' '}
                <strong>maior que a perícia atual (ou &gt; 95)</strong>, ela evolui em <strong>+1d10%</strong>. Ao
                atingir <strong>90%+</strong>, o investigador recupera <strong>+2d6 de Sanidade</strong>!
              </p>
              <div className="mt-3 flex items-center gap-3">
                <button
                  type="button"
                  disabled={markedSkillsCount === 0}
                  onClick={handleRunDevelopmentPhase}
                  className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <TrendingUp className="h-4 w-4" />
                  Executar Fase de Desenvolvimento ({markedSkillsCount} marcada{markedSkillsCount === 1 ? '' : 's'})
                </button>
              </div>
            </div>

            {devResults && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Resultado das Rolagens
                </div>
                {devResults.map((r, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      r.improved
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                        : 'border-white/10 bg-black/30 text-stone-400'
                    }`}
                  >
                    <div>
                      <span className="font-bold">{r.skillName}</span> · 1d100 = <strong>{r.roll}</strong> (vs{' '}
                      {r.prevValue}%)
                    </div>
                    <div className="font-semibold">
                      {r.improved ? (
                        <>
                          +{r.gain}% → <span className="text-emerald-300">{r.newValue}%</span>
                          {r.sanMasteryBonus ? (
                            <span className="ml-2 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-200">
                              Maestria 90%+! +{r.sanMasteryBonus} SAN
                            </span>
                          ) : null}
                        </>
                      ) : (
                        'Sem evolução'
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: HOMEBREW OCCUPATIONS */}
        {mainTab === 'homebrew' && (
          <div className="flex-1 overflow-y-auto p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Criador de Ocupações Homebrew (CoC 7ª Ed.)
              </div>
              {canSaveCampaignHomebrew && (
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-stone-400">Salvar em:</span>
                  <button
                    type="button"
                    onClick={() => setHbScope('personal')}
                    className={`flex items-center gap-1 rounded border px-2.5 py-1 ${
                      hbScope === 'personal' ? 'border-emerald-400 bg-emerald-500/20 text-white' : 'border-white/10 text-stone-400'
                    }`}
                  >
                    <User className="h-3 w-3" /> Pessoal
                  </button>
                  <button
                    type="button"
                    onClick={() => setHbScope('campaign')}
                    className={`flex items-center gap-1 rounded border px-2.5 py-1 ${
                      hbScope === 'campaign' ? 'border-amber-400 bg-amber-500/20 text-white' : 'border-white/10 text-stone-400'
                    }`}
                  >
                    <Globe className="h-3 w-3" /> Campanha
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* List + Clone */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-300">Salvas ({homebrewDocs.length})</span>
                  <button
                    type="button"
                    onClick={resetHbForm}
                    className="flex items-center gap-1 rounded border border-white/15 px-2 py-0.5 text-[11px] text-emerald-300"
                  >
                    <Plus className="h-3 w-3" /> Nova
                  </button>
                </div>

                <select
                  defaultValue=""
                  onChange={(e) => {
                    const found = COC7E_OFFICIAL_OCCUPATIONS.find((o) => o.id === e.target.value);
                    if (found) cloneOccupation(found);
                    e.target.value = '';
                  }}
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-stone-200"
                >
                  <option value="">Clonar ocupação oficial...</option>
                  {COC7E_OFFICIAL_OCCUPATIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>

                <div className="max-h-72 space-y-1.5 overflow-y-auto">
                  {homebrewDocs.map((doc) => {
                    const canDelete = doc.creatorUid === currentUserUid || isGM;
                    return (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-black/40 px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-emerald-100">{doc.name}</div>
                          <div className="text-[10px] text-stone-400">
                            {doc.scope === 'campaign' ? 'Campanha' : 'Pessoal'} · {doc.creatorName}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                cloneOccupation(JSON.parse(doc.payloadJson), doc.id);
                              } catch {
                                // Ignore
                              }
                            }}
                            className="rounded p-1 text-stone-400 hover:bg-white/10 hover:text-emerald-300"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteHomebrew(doc)}
                              className="rounded p-1 text-stone-400 hover:bg-red-500/20 hover:text-red-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Editor */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 lg:col-span-2">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] text-stone-400">Nome da Ocupação</label>
                    <input
                      value={occName}
                      onChange={(e) => setOccName(e.target.value)}
                      placeholder="Ex: Ocultista Acadêmico, Agente Federal..."
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-stone-400">Era</label>
                    <select
                      value={occEra}
                      onChange={(e) => setOccEra(e.target.value as 'ambas' | 'moderna')}
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white"
                    >
                      <option value="ambas">1920s & Moderna</option>
                      <option value="moderna">Apenas Moderna</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] text-stone-400">Fórmula de Pontos</label>
                    <select
                      value={occFormulaKey}
                      onChange={(e) => setOccFormulaKey(e.target.value as CoC7eOccPointsFormulaKey)}
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-white"
                    >
                      {Object.entries(COC7E_OCC_POINTS_FORMULAS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-stone-400">Crédito Mín.</label>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={occCreditMin}
                      onChange={(e) => setOccCreditMin(Number(e.target.value) || 0)}
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-stone-400">Crédito Máx.</label>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={occCreditMax}
                      onChange={(e) => setOccCreditMax(Number(e.target.value) || 0)}
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-stone-400">
                    <span>Perícias Ocupacionais Fixas + Escolhas Livres</span>
                    <input
                      type="number"
                      min={0}
                      max={8}
                      value={occAnyCount}
                      onChange={(e) => setOccAnyCount(Number(e.target.value) || 0)}
                      className="w-16 rounded border border-white/15 bg-black/50 px-2 py-0.5 text-xs text-white"
                    />
                  </div>
                  <div className="flex max-h-36 flex-wrap gap-1 overflow-y-auto rounded-lg border border-white/10 bg-black/30 p-2">
                    {COC7E_SKILLS.filter((s) => s.canDevelop).map((sk) => {
                      const active = occSkills.includes(sk.id);
                      return (
                        <button
                          key={sk.id}
                          type="button"
                          onClick={() =>
                            setOccSkills((prev) =>
                              prev.includes(sk.id) ? prev.filter((x) => x !== sk.id) : [...prev, sk.id]
                            )
                          }
                          className={`rounded border px-1.5 py-0.5 text-[10px] ${
                            active ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100' : 'border-white/10 text-stone-400'
                          }`}
                        >
                          {sk.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={hbSaving}
                    onClick={() => handleSaveOccHomebrew(false)}
                    className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-stone-200 hover:bg-white/10"
                  >
                    {hbEditingId ? 'Atualizar Ocupação' : 'Salvar Ocupação'}
                  </button>
                  <button
                    type="button"
                    disabled={hbSaving}
                    onClick={() => handleSaveOccHomebrew(true)}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    <Check className="h-3.5 w-3.5" /> Salvar e Usar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        {mainTab === 'build' && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#141a18] px-5 py-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-300">
              <input
                type="checkbox"
                checked={resetResourcesToMax}
                onChange={(e) => setResetResourcesToMax(e.target.checked)}
                className="accent-emerald-500"
              />
              Restaurar PV, PM e SAN inicial (= POD) ao aplicar
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-stone-300 hover:bg-white/5"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleApplyBuild}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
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
