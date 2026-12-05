import { useState } from 'react';
import { Dices, Eye, EyeOff, Send, Sparkles } from 'lucide-react';
import type { CharacterSheet, DiceRoll, PublicRollSummary } from '../types/vtt';
import type { RollMode } from '../lib/diceEngine';
import { FormulaAutocompleteInput } from './FormulaAutocompleteInput';
import { FormulaHelperPopover } from './FormulaHelperPopover';

interface DiceChatPanelProps {
  rolls: Array<DiceRoll | PublicRollSummary>;
  isGM: boolean;
  activeSheet?: CharacterSheet | null;
  campaignSystem?: string;
  onExecuteInput: (params: {
    input: string;
    label?: string;
    mode: RollMode;
    explode: boolean;
    visibility: 'public' | 'gm_only';
    extraBonus?: number;
    critMin?: number;
  }) => Promise<void>;
}

const QUICK_DICE = [
  { label: 'd4', formula: '1d4' },
  { label: 'd6', formula: '1d6' },
  { label: 'd8', formula: '1d8' },
  { label: 'd10', formula: '1d10' },
  { label: 'd12', formula: '1d12' },
  { label: 'd20', formula: '1d20' },
  { label: '4d6k3', formula: '4d6k3' },
  { label: '5d10>7', formula: '5d10>7' },
];

export function DiceChatPanel({
  rolls,
  isGM,
  activeSheet = null,
  campaignSystem,
  onExecuteInput,
}: DiceChatPanelProps) {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<RollMode>('normal');
  const [explode, setExplode] = useState(false);
  const [visibility, setVisibility] = useState<'public' | 'gm_only'>('public');
  const [extraBonus, setExtraBonus] = useState<number>(0);
  const [critMin, setCritMin] = useState<number>(20);
  const [rollingKey, setRollingKey] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input.trim();
    setInput('');
    await onExecuteInput({
      input: text,
      mode,
      explode,
      visibility,
      extraBonus: extraBonus || undefined,
      critMin: critMin !== 20 ? critMin : undefined,
    });
  }

  async function handleQuickRoll(formula: string, label: string) {
    setRollingKey(label);
    window.setTimeout(() => setRollingKey(null), 500);
    await onExecuteInput({
      input: formula,
      label,
      mode,
      explode,
      visibility,
      extraBonus: extraBonus || undefined,
      critMin: critMin !== 20 ? critMin : undefined,
    });
  }

  function getOutcomeLabel(outcome: string): { text: string; toneClass: string } | null {
    switch (outcome) {
      case 'crit':
        return { text: 'CRÍTICO', toneClass: 'text-emerald-600 dark:text-emerald-400 font-bold' };
      case 'fumble':
        return { text: 'FALHA CRÍTICA', toneClass: 'text-red-600 dark:text-red-400 font-bold' };
      case 'success':
        return { text: 'SUCESSO', toneClass: 'text-emerald-700 dark:text-emerald-400 font-semibold' };
      case 'failure':
        return { text: 'FALHA', toneClass: 'text-red-700 dark:text-red-400 font-semibold' };
      default:
        return null;
    }
  }

  return (
    <div className="h-full flex flex-col">
      {/* Roll Modifiers & Quick Dice */}
      <div className="p-3 border-b vtt-border space-y-2.5 vtt-subtle">
        <div className="grid grid-cols-4 gap-1.5">
          {QUICK_DICE.map((d) => {
            const isRolling = rollingKey === `Rolagem ${d.label}`;
            return (
              <button
                key={d.label}
                type="button"
                onClick={() => void handleQuickRoll(d.formula, `Rolagem ${d.label}`)}
                className={`py-2 px-1 text-xs font-semibold border vtt-border vtt-surface hover:opacity-85 active:scale-95 transition-transform tabular-nums whitespace-nowrap truncate ${
                  isRolling ? 'vtt-accent-btn border-transparent' : ''
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>

        {/* Mode, Explode, and Visibility controls */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <div className="flex items-center border vtt-border vtt-surface">
            {(
              [
                ['normal', 'Normal'],
                ['advantage', 'Vant.'],
                ['disadvantage', 'Desv.'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-2 py-1.5 whitespace-nowrap ${
                  mode === m ? 'vtt-accent-btn font-semibold' : 'vtt-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setExplode((v) => !v)}
            className={`px-2.5 py-1.5 border flex items-center gap-1 whitespace-nowrap ${
              explode
                ? 'vtt-accent-btn border-transparent font-semibold'
                : 'vtt-surface vtt-border vtt-muted'
            }`}
            title="Ativar dados explosivos (!)"
          >
            <Sparkles className="w-3 h-3" />
            Explosivo
          </button>

          <button
            type="button"
            onClick={() => setVisibility((v) => (v === 'public' ? 'gm_only' : 'public'))}
            className={`px-2.5 py-1.5 border flex items-center gap-1 whitespace-nowrap ${
              visibility === 'gm_only'
                ? 'vtt-accent-btn border-transparent font-semibold'
                : 'vtt-surface vtt-border vtt-muted'
            }`}
            title="Alternar entre rolagem aberta ou oculta (só o mestre vê)"
          >
            {visibility === 'gm_only' ? (
              <>
                <EyeOff className="w-3 h-3" />
                {isGM ? 'Oculta (Só Mestre)' : 'Oculta p/ Mestre'}
              </>
            ) : (
              <>
                <Eye className="w-3 h-3" />
                Aberta
              </>
            )}
          </button>
        </div>

        {/* Quick Bonus / Debuff & Critical Margin Bar */}
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <div className="flex items-center justify-between gap-1 px-2 py-1 border vtt-border vtt-surface">
            <span className="vtt-muted whitespace-nowrap">Bônus/Debuff</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setExtraBonus((v) => Math.max(-20, v - 1))}
                className="px-1.5 py-0.5 border vtt-border hover:vtt-subtle tabular-nums"
                aria-label="Diminuir bônus"
              >
                -
              </button>
              <span
                className={`min-w-[26px] text-center font-mono font-bold tabular-nums ${
                  extraBonus > 0
                    ? 'text-emerald-500'
                    : extraBonus < 0
                      ? 'text-rose-400'
                      : 'vtt-muted'
                }`}
              >
                {extraBonus > 0 ? `+${extraBonus}` : extraBonus}
              </span>
              <button
                type="button"
                onClick={() => setExtraBonus((v) => Math.min(30, v + 1))}
                className="px-1.5 py-0.5 border vtt-border hover:vtt-subtle tabular-nums"
                aria-label="Aumentar bônus"
              >
                +
              </button>
            </div>
          </div>

          <label className="flex items-center justify-between gap-1.5 px-2 py-1 border vtt-border vtt-surface">
            <span className="vtt-muted whitespace-nowrap">Crítico</span>
            <select
              value={critMin}
              onChange={(e) => setCritMin(Number(e.target.value))}
              className="bg-transparent font-mono font-semibold text-xs focus:outline-none text-right"
              title="Margem de acerto crítico no d20"
            >
              <option value={20}>20</option>
              <option value={19}>19–20</option>
              <option value={18}>18–20</option>
              <option value={17}>17–20</option>
              <option value={16}>16–20</option>
              <option value={15}>15–20</option>
            </select>
          </label>
        </div>
      </div>

      {/* Clean Chronological Feed */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {rolls.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Dices className="w-7 h-7 mx-auto vtt-muted" />
            <p className="text-xs font-semibold">Rolador Universal</p>
            <p className="text-[11px] vtt-muted leading-relaxed">
              Funciona com qualquer sistema: use <code>4d6k3</code>, <code>5d10&gt;7f&lt;3</code>,{' '}
              <code>if(d20 &gt; 10, d8, d4)</code>, <code>floor(1d10 / 2)</code> ou clique em{' '}
              <strong>Assistente</strong> abaixo para montar fórmulas sem decorar códigos.
            </p>
          </div>
        ) : (
          rolls.map((item) => {
            const isHidden = 'visibility' in item && item.visibility === 'gm_only';
            const badge = getOutcomeLabel(item.outcome);
            const borderHighlight =
              item.outcome === 'crit'
                ? 'border-emerald-500/60 bg-emerald-500/5'
                : item.outcome === 'fumble'
                  ? 'border-red-500/60 bg-red-500/5'
                  : isHidden
                    ? 'vtt-subtle border-dashed'
                    : 'vtt-canvas';

            return (
              <article
                key={item.id}
                className={`p-3 border vtt-border space-y-1.5 ${borderHighlight}`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] vtt-muted">
                  <span className="font-semibold text-[var(--text-primary)] truncate">
                    {item.rollerName}
                    {item.label ? ` · ${item.label}` : ''}
                  </span>
                  <span className="shrink-0 whitespace-nowrap font-mono">
                    {isHidden ? 'Oculta (Mestre)' : item.outcome === 'chat' ? 'Chat' : item.formula}
                  </span>
                </div>

                {item.outcome === 'chat' ? (
                  <p className="text-xs leading-relaxed whitespace-pre-wrap">{item.summary}</p>
                ) : (
                  <>
                    <div className="flex items-baseline justify-between gap-2 pt-0.5">
                      <span
                        className={`text-xl font-bold font-typewriter tabular-nums ${
                          item.outcome === 'crit'
                            ? 'text-emerald-500'
                            : item.outcome === 'fumble'
                              ? 'text-red-500'
                              : ''
                        }`}
                      >
                        {item.total}
                      </span>
                      <span className={`text-xs text-right tabular-nums ${badge ? badge.toneClass : 'vtt-muted'}`}>
                        {item.summary}
                      </span>
                    </div>
                    {item.breakdown && (
                      <p className="text-[11px] font-mono vtt-muted tabular-nums break-words pt-1 border-t vtt-border/60">
                        {item.breakdown}
                      </p>
                    )}
                  </>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Formula / Chat Input Bar with Sheet Autocomplete & Visual Formula Builder */}
      <div className="p-3 border-t vtt-border vtt-surface space-y-2">
        <FormulaHelperPopover
          value={input}
          onChange={setInput}
          sheet={activeSheet}
          mode="roll"
          compact
        />
        <form onSubmit={handleSubmit} className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <FormulaAutocompleteInput
              value={input}
              onChange={setInput}
              sheet={activeSheet}
              campaignSystem={campaignSystem}
              mode="roll"
              placeholder="Ex: 1d20 + {Força}, 4d6k3, 5d10>7f<3 ou mensagem..."
              className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas min-w-0"
            />
          </div>
          <button
            type="submit"
            disabled={!input.trim()}
            className="px-3.5 py-2 text-xs font-semibold vtt-accent-btn flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            Rolar
          </button>
        </form>
      </div>
    </div>
  );
}
