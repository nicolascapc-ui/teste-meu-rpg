import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { SheetBlock } from '../types/vtt';
import {
  applyConditionsStateToBlocks,
  computeConditionSummary,
  getAllConditionsForSheet,
  readSheetConditionsState,
  type ConditionCategory,
  type ConditionDefinition,
  type ConditionSystemId,
  type CustomConditionRule,
} from '../lib/sheetConditions';

interface SheetConditionsTabProps {
  systemId: ConditionSystemId;
  blocks: SheetBlock[];
  isA4View?: boolean;
  onApplyBlocks: (nextBlocks: SheetBlock[], feedbackMsg?: string) => void;
}

const CATEGORY_LABELS: Record<ConditionCategory, string> = {
  combate: 'Combate',
  movimento: 'Movimento',
  mental: 'Mental',
  sentidos: 'Sentidos',
  fadiga: 'Fadiga',
  medo: 'Medo',
  metabolismo: 'Metabolismo',
  ferimento: 'Ferimentos',
  buff: 'Buffs',
  outro: 'Personalizadas',
};

const SYSTEM_HEADER_HINTS: Record<ConditionSystemId, { title: string; subtitle: string }> = {
  tormenta20_jda: {
    title: 'Condições — Tormenta 20 (JdA)',
    subtitle:
      'Marque as condições ativas: Defesa, Deslocamento, Perícias e Ataques são recalculados automaticamente sem acumular penalidades iguais.',
  },
  dnd5e_2024: {
    title: 'Condições — D&D 5e (2024)',
    subtitle:
      'Marque condições ou nível de Exaustão (0–6): Vantagem/Desvantagem, Deslocamento, Salvaguardas e Perícias se ajustam automaticamente.',
  },
  coc_7e_ptbr: {
    title: 'Condições — Chamado de Cthulhu 7ª Ed.',
    subtitle:
      'Acompanhe Ferimentos Graves, Insanidade e Dados de Penalidade/Bônus diretamente nas rolagens da ficha.',
  },
  coc_1920s_6e: {
    title: 'Condições — Call of Cthulhu',
    subtitle:
      'Acompanhe ferimentos, insanidade e penalidades ativas diretamente na ficha.',
  },
  cyberpunk_red: {
    title: 'Condições & Lesões — Cyberpunk RED',
    subtitle:
      'Ferido Gravemente (-2), Mortalmente Ferido (-4 / -6 MOVE) e Lesões Críticas se aplicam automaticamente em todas as rolagens e no MOVE.',
  },
  custom: {
    title: 'Condições & Estados Ativos',
    subtitle:
      'Ative condições prontas ou crie Buffs/Debuffs personalizados que ajustam automaticamente Defesa, Deslocamento, Perícias e Rolagens.',
  },
};

export const SheetConditionsTab: React.FC<SheetConditionsTabProps> = ({
  systemId,
  blocks,
  isA4View = false,
  onApplyBlocks,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showCustomForm, setShowCustomForm] = useState(false);

  // Custom condition form fields
  const [cName, setCName] = useState('');
  const [cTone, setCTone] = useState<'debuff' | 'buff'>('debuff');
  const [cDef, setCDef] = useState('');
  const [cSpeed, setCSpeed] = useState('');
  const [cSkills, setCSkills] = useState('');
  const [cAttack, setCAttack] = useState('');
  const [cActions, setCActions] = useState('');
  const [cNote, setCNote] = useState('');

  const state = useMemo(() => readSheetConditionsState(blocks), [blocks]);
  const allConditions = useMemo(
    () => getAllConditionsForSheet(systemId, state),
    [systemId, state]
  );
  const summary = useMemo(
    () => computeConditionSummary(systemId, state),
    [systemId, state]
  );

  const activeSet = useMemo(() => new Set(state.activeIds || []), [state.activeIds]);

  const availableCategories = useMemo(() => {
    const cats = new Set<ConditionCategory>();
    for (const c of allConditions) cats.add(c.category);
    return Array.from(cats);
  }, [allConditions]);

  const filteredConditions = useMemo(() => {
    const q = search
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return allConditions.filter((c) => {
      if (selectedCategory === 'active' && !activeSet.has(c.id)) return false;
      if (selectedCategory !== 'all' && selectedCategory !== 'active' && c.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay = `${c.name} ${c.summary} ${c.autoBadges.join(' ')}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allConditions, activeSet, selectedCategory, search]);

  const activeCount = summary.activeConditions.length + (summary.exhaustionLevel > 0 ? 1 : 0);
  const headerInfo = SYSTEM_HEADER_HINTS[systemId] || SYSTEM_HEADER_HINTS.custom;

  function toggleCondition(cond: ConditionDefinition) {
    const isCurrentlyActive = activeSet.has(cond.id);
    const nextActiveIds = isCurrentlyActive
      ? (state.activeIds || []).filter((id) => id !== cond.id)
      : [...(state.activeIds || []), cond.id];

    const nextBlocks = applyConditionsStateToBlocks(
      blocks,
      {
        activeIds: nextActiveIds,
        exhaustionLevel: state.exhaustionLevel,
        customConditions: state.customConditions,
      },
      systemId
    );
    onApplyBlocks(
      nextBlocks,
      isCurrentlyActive
        ? `Condição "${cond.name}" removida.`
        : `Condição "${cond.name}" aplicada à ficha!`
    );
  }

  function handleSetExhaustion(level: number) {
    const clamped = Math.max(0, Math.min(6, level));
    const nextBlocks = applyConditionsStateToBlocks(
      blocks,
      {
        activeIds: state.activeIds,
        exhaustionLevel: clamped,
        customConditions: state.customConditions,
      },
      systemId
    );
    onApplyBlocks(
      nextBlocks,
      clamped === 0
        ? 'Exaustão zerada.'
        : `Exaustão Nível ${clamped} aplicada (-${clamped * 2} testes d20, -${clamped * 1.5}m desl.).`
    );
  }

  function handleClearAll() {
    const nextBlocks = applyConditionsStateToBlocks(
      blocks,
      {
        activeIds: [],
        exhaustionLevel: 0,
        customConditions: state.customConditions,
      },
      systemId
    );
    onApplyBlocks(nextBlocks, 'Todas as condições foram removidas e os valores base restaurados.');
  }

  function handleAddCustomCondition(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = cName.trim();
    if (!cleanName) return;

    const parseOptNum = (v: string): number | undefined => {
      const n = Number(v.trim().replace(',', '.'));
      return v.trim() !== '' && Number.isFinite(n) && n !== 0 ? n : undefined;
    };

    const newRule: CustomConditionRule = {
      id: `ccond_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      name: cleanName,
      tone: cTone,
      defenseDelta: parseOptNum(cDef),
      speedDelta: parseOptNum(cSpeed),
      allSkillsDelta: parseOptNum(cSkills),
      attackDelta: parseOptNum(cAttack),
      allActionsDelta: parseOptNum(cActions),
      turnReminder: cNote.trim() || undefined,
      summary: cNote.trim() || undefined,
    };

    const nextCustom = [newRule, ...(state.customConditions || [])];
    const nextActiveIds = [...(state.activeIds || []), newRule.id];
    const nextBlocks = applyConditionsStateToBlocks(
      blocks,
      {
        activeIds: nextActiveIds,
        exhaustionLevel: state.exhaustionLevel,
        customConditions: nextCustom,
      },
      systemId
    );

    setCName('');
    setCDef('');
    setCSpeed('');
    setCSkills('');
    setCAttack('');
    setCActions('');
    setCNote('');
    setShowCustomForm(false);
    onApplyBlocks(nextBlocks, `Condição "${cleanName}" criada e ativada!`);
  }

  function handleDeleteCustomCondition(ruleId: string, name: string) {
    const nextCustom = (state.customConditions || []).filter((r) => r.id !== ruleId);
    const nextActiveIds = (state.activeIds || []).filter((id) => id !== ruleId);
    const nextBlocks = applyConditionsStateToBlocks(
      blocks,
      {
        activeIds: nextActiveIds,
        exhaustionLevel: state.exhaustionLevel,
        customConditions: nextCustom,
      },
      systemId
    );
    onApplyBlocks(nextBlocks, `Condição personalizada "${name}" excluída.`);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 vtt-accent-text" />
            <span>{headerInfo.title}</span>
          </h3>
          <p className="text-xs vtt-muted mt-0.5 max-w-2xl">{headerInfo.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCustomForm((v) => !v)}
            className="px-3 py-1.5 text-xs font-semibold border vtt-border vtt-surface hover:vtt-subtle inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 vtt-accent-text" />
            <span>{showCustomForm ? 'Fechar formulário' : 'Nova condição / Buff'}</span>
          </button>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="px-3 py-1.5 text-xs font-semibold border vtt-border vtt-surface hover:border-red-500/60 hover:text-red-500 inline-flex items-center gap-1.5"
              title="Desmarcar todas as condições e restaurar valores originais"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpar ({activeCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Effects Live Summary Card */}
      {activeCount > 0 && (
        <div className="border border-red-500/40 bg-red-500/5 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-red-500 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Efeitos Aplicados Agora na Ficha</span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {summary.activeEffectChips.length > 0 ? (
                summary.activeEffectChips.map((chip) => (
                  <span
                    key={chip}
                    className="px-2 py-0.5 text-[11px] font-mono font-semibold border border-red-500/30 vtt-surface"
                  >
                    {chip}
                  </span>
                ))
              ) : (
                <span className="text-[11px] vtt-muted">Apenas lembretes táticos ativos</span>
              )}
            </div>
          </div>

          {/* Active Condition Tags */}
          <div className="flex flex-wrap items-center gap-1.5">
            {summary.exhaustionLevel > 0 && (
              <button
                type="button"
                onClick={() => handleSetExhaustion(0)}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold border border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                title="Clique para zerar Exaustão"
              >
                <span>Exaustão {summary.exhaustionLevel}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {summary.activeConditions.map((c) => {
              const isBuff = c.tone === 'buff';
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCondition(c)}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold border transition-colors ${
                    isBuff
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400'
                  }`}
                  title="Clique para remover esta condição"
                >
                  <span>{c.name}</span>
                  <X className="w-3 h-3" />
                </button>
              );
            })}
          </div>

          {/* Turn Reminders */}
          {summary.reminders.length > 0 && (
            <div className="pt-2 border-t border-red-500/20 space-y-1">
              {summary.reminders.map((rem, idx) => (
                <p key={idx} className="text-[11px] leading-relaxed vtt-text opacity-90">
                  • {rem}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* D&D 5e (2024) Exaustão 0..6 Stepper */}
      {systemId === 'dnd5e_2024' && (
        <div className="border vtt-border vtt-surface p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold">Exaustão (Regras 2024 — Nível 0 a 6)</div>
            <div className="text-[11px] vtt-muted">
              Aplica automaticamente <span className="font-mono">-2 × nível</span> em todos os testes d20 (perícias, salvaguardas, ataques, iniciativa) e <span className="font-mono">-1,5m × nível</span> no deslocamento.
            </div>
          </div>
          <div className="flex items-center gap-1">
            {[0, 1, 2, 3, 4, 5, 6].map((lvl) => {
              const active = (state.exhaustionLevel || 0) === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleSetExhaustion(lvl)}
                  className={`w-8 h-8 text-xs font-mono font-bold border transition-colors ${
                    active
                      ? lvl === 0
                        ? 'vtt-accent-btn border-transparent'
                        : lvl >= 6
                          ? 'bg-red-700 text-white border-red-700'
                          : 'bg-amber-600 text-white border-amber-600'
                      : 'vtt-canvas vtt-border hover:vtt-subtle'
                  }`}
                  title={lvl === 0 ? 'Sem exaustão' : `Nível ${lvl}: -${lvl * 2} testes d20, -${lvl * 1.5}m desl.`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Collapsible Custom Condition / Buff Creator */}
      {showCustomForm && (
        <form
          onSubmit={handleAddCustomCondition}
          className="border vtt-border vtt-surface p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 vtt-accent-text" />
              <span>Criar Condição ou Buff Personalizado</span>
            </span>
            <div className="flex items-center gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => setCTone('debuff')}
                className={`px-2.5 py-1 border font-semibold ${
                  cTone === 'debuff'
                    ? 'border-red-500 bg-red-500/15 text-red-500'
                    : 'vtt-border vtt-muted'
                }`}
              >
                Debuff / Penalidade
              </button>
              <button
                type="button"
                onClick={() => setCTone('buff')}
                className={`px-2.5 py-1 border font-semibold ${
                  cTone === 'buff'
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                    : 'vtt-border vtt-muted'
                }`}
              >
                Buff / Bônus
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="block sm:col-span-2">
              <span className="text-[11px] vtt-muted block mb-1">Nome da condição / estado</span>
              <input
                type="text"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Ex: Fúria, Bênção, Flanqueando, Maldição..."
                className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-canvas"
                required
              />
            </label>
            <label className="block">
              <span className="text-[11px] vtt-muted block mb-1">Defesa / CA (+/-)</span>
              <input
                type="number"
                value={cDef}
                onChange={(e) => setCDef(e.target.value)}
                placeholder="Ex: -2 ou +2"
                className="w-full px-2.5 py-1.5 text-xs font-mono border vtt-border vtt-canvas"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <label className="block">
              <span className="text-[11px] vtt-muted block mb-1">Perícias (+/-)</span>
              <input
                type="number"
                value={cSkills}
                onChange={(e) => setCSkills(e.target.value)}
                placeholder="Ex: -2"
                className="w-full px-2.5 py-1.5 text-xs font-mono border vtt-border vtt-canvas"
              />
            </label>
            <label className="block">
              <span className="text-[11px] vtt-muted block mb-1">Ataques (+/-)</span>
              <input
                type="number"
                value={cAttack}
                onChange={(e) => setCAttack(e.target.value)}
                placeholder="Ex: +2"
                className="w-full px-2.5 py-1.5 text-xs font-mono border vtt-border vtt-canvas"
              />
            </label>
            <label className="block">
              <span className="text-[11px] vtt-muted block mb-1">Todas Ações (+/-)</span>
              <input
                type="number"
                value={cActions}
                onChange={(e) => setCActions(e.target.value)}
                placeholder="Ex: +1"
                className="w-full px-2.5 py-1.5 text-xs font-mono border vtt-border vtt-canvas"
              />
            </label>
            <label className="block">
              <span className="text-[11px] vtt-muted block mb-1">
                {systemId === 'cyberpunk_red' ? 'MOVE (+/-)' : 'Deslocamento m (+/-)'}
              </span>
              <input
                type="number"
                step="0.5"
                value={cSpeed}
                onChange={(e) => setCSpeed(e.target.value)}
                placeholder="Ex: +3 ou -3"
                className="w-full px-2.5 py-1.5 text-xs font-mono border vtt-border vtt-canvas"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-[11px] vtt-muted block mb-1">Regra / Lembrete de turno (opcional)</span>
            <input
              type="text"
              value={cNote}
              onChange={(e) => setCNote(e.target.value)}
              placeholder="Ex: +2 em dano corpo a corpo; não pode conjurar magias."
              className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-canvas"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="px-3 py-1.5 text-xs vtt-muted hover:vtt-text"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-semibold vtt-accent-btn"
            >
              Salvar e Ativar
            </button>
          </div>
        </form>
      )}

      {/* Search + Category Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="w-3.5 h-3.5 vtt-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar condição (ex: Abalado, Caído, Defesa)..."
            className="w-full pl-8 pr-7 py-1.5 text-xs border vtt-border vtt-surface"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 vtt-muted hover:vtt-text"
              aria-label="Limpar filtro"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
              selectedCategory === 'all'
                ? 'vtt-accent-btn border-transparent'
                : 'vtt-surface vtt-border vtt-muted hover:vtt-text'
            }`}
          >
            Todas ({allConditions.length})
          </button>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => setSelectedCategory('active')}
              className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                selectedCategory === 'active'
                  ? 'bg-red-600 text-white border-red-600'
                  : 'vtt-surface border-red-500/40 text-red-500 hover:bg-red-500/10'
              }`}
            >
              Ativas ({summary.activeConditions.length})
            </button>
          )}
          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                selectedCategory === cat
                  ? 'vtt-accent-btn border-transparent'
                  : 'vtt-surface vtt-border vtt-muted hover:vtt-text'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Condition Toggle Grid */}
      {filteredConditions.length === 0 ? (
        <div className="border vtt-border vtt-surface p-6 text-center text-xs vtt-muted">
          Nenhuma condição encontrada para este filtro.
        </div>
      ) : (
        <div
          className={`grid gap-2.5 ${
            isA4View
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {filteredConditions.map((cond) => {
            const isActive = activeSet.has(cond.id);
            const isBuff = cond.tone === 'buff';

            return (
              <div
                key={cond.id}
                onClick={() => toggleCondition(cond)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleCondition(cond);
                  }
                }}
                className={`group text-left border p-3 transition-all cursor-pointer select-none flex flex-col justify-between gap-2 ${
                  isActive
                    ? isBuff
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-red-500 bg-red-500/10'
                    : 'vtt-border vtt-surface hover:vtt-subtle'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`mt-0.5 w-4 h-4 shrink-0 border flex items-center justify-center transition-colors ${
                        isActive
                          ? isBuff
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-red-600 border-red-600 text-white'
                          : 'vtt-border vtt-canvas'
                      }`}
                    >
                      {isActive && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-snug truncate">
                        {cond.name}
                      </div>
                      <span className="text-[10px] uppercase tracking-wider vtt-muted">
                        {cond.isCustom ? 'Personalizada' : CATEGORY_LABELS[cond.category]}
                      </span>
                    </div>
                  </div>

                  {cond.isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCustomCondition(cond.id, cond.name);
                      }}
                      className="p-1 vtt-muted hover:text-red-500 opacity-70 hover:opacity-100"
                      title="Excluir condição personalizada"
                      aria-label="Excluir condição personalizada"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <p className="text-[11px] leading-relaxed vtt-muted">{cond.summary}</p>

                {cond.autoBadges.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {cond.autoBadges.map((badge) => (
                      <span
                        key={badge}
                        className={`px-1.5 py-0.5 text-[10px] font-mono font-semibold border ${
                          isActive
                            ? isBuff
                              ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400 vtt-canvas'
                              : 'border-red-500/40 text-red-600 dark:text-red-400 vtt-canvas'
                            : 'vtt-border vtt-canvas vtt-muted'
                        }`}
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
