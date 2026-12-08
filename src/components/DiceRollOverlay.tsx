import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, X } from 'lucide-react';
import type { RollOutcome } from '../types/vtt';

export interface ActiveDiceAnimation {
  id: string;
  rollerName: string;
  label: string;
  formula: string;
  total: number;
  summary: string;
  breakdown?: string;
  outcome: RollOutcome;
}

interface DiceRollOverlayProps {
  roll: ActiveDiceAnimation | null;
  onComplete: () => void;
  onReroll?: () => void;
  position?: 'center' | 'bottom-right';
}

function detectDieSides(formula: string): number {
  const m = formula.match(/d(\d+)/i);
  if (!m) return 20;
  const s = Number(m[1]);
  return s >= 2 && s <= 1000 ? s : 20;
}

function getOutcomeBadge(outcome: RollOutcome): { text: string; tone: string } | null {
  if (outcome === 'crit') {
    return { text: 'Crítico', tone: 'text-emerald-600 dark:text-emerald-400' };
  }
  if (outcome === 'fumble') {
    return { text: 'Falha Crítica', tone: 'text-red-600 dark:text-red-400' };
  }
  if (outcome === 'success') {
    return { text: 'Sucesso', tone: 'text-emerald-700 dark:text-emerald-400' };
  }
  if (outcome === 'failure') {
    return { text: 'Falha', tone: 'text-amber-600 dark:text-amber-400' };
  }
  return null;
}

export function DiceRollOverlay({
  roll,
  onComplete,
  onReroll,
  position = 'bottom-right',
}: DiceRollOverlayProps) {
  const [phase, setPhase] = useState<'rolling' | 'settled'>('rolling');
  const [displayNum, setDisplayNum] = useState<number>(1);

  useEffect(() => {
    if (!roll) return;
    setPhase('rolling');

    const sides = detectDieSides(roll.formula);
    const interval = window.setInterval(() => {
      setDisplayNum(Math.floor(Math.random() * sides) + 1);
    }, 48);

    const settleTimer = window.setTimeout(() => {
      window.clearInterval(interval);
      setDisplayNum(roll.total);
      setPhase('settled');
    }, 520);

    const dismissTimer = window.setTimeout(() => {
      onComplete();
    }, 4200);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(settleTimer);
      window.clearTimeout(dismissTimer);
    };
  }, [roll, onComplete]);

  const outcomeTone =
    roll?.outcome === 'crit'
      ? 'text-emerald-600 dark:text-emerald-400 border-emerald-500/70'
      : roll?.outcome === 'fumble'
      ? 'text-red-600 dark:text-red-400 border-red-500/70'
      : roll?.outcome === 'success'
      ? 'text-emerald-700 dark:text-emerald-400 border-emerald-500/45'
      : 'vtt-accent-text vtt-border';

  const badge = roll ? getOutcomeBadge(roll.outcome) : null;

  // z-[120] ensures the overlay always renders above the Fullscreen Sheet Modal (z-[70]) and drawers
  const containerPos =
    position === 'center'
      ? 'fixed inset-0 z-[120] flex items-center justify-center pointer-events-none p-4'
      : 'fixed bottom-6 right-6 z-[120] pointer-events-none';

  return (
    <AnimatePresence>
      {roll && (
        <div className={containerPos}>
          <motion.div
            key={roll.id}
            initial={{ opacity: 0, scale: 0.76, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
            onClick={onComplete}
            role="status"
            aria-live="polite"
            className={`pointer-events-auto relative overflow-hidden vtt-surface border shadow-2xl rounded-xl px-5 py-4 flex items-center gap-4 text-left max-w-md cursor-pointer ${
              phase === 'settled' ? outcomeTone : 'vtt-border'
            }`}
            title="Clique para fechar"
          >
            {/* Tumbling Polyhedron SVG */}
            <motion.div
              key={`${roll.id}-${phase}`}
              animate={
                phase === 'rolling'
                  ? {
                      rotate: [0, 125, 260, 390, 540],
                      scale: [0.92, 1.12, 0.95, 1.08, 1],
                      y: [0, -6, 2, -4, 0],
                    }
                  : {
                      rotate: 0,
                      scale: [1.18, 1],
                      y: 0,
                    }
              }
              transition={
                phase === 'rolling'
                  ? { duration: 0.52, ease: 'easeInOut' }
                  : { type: 'spring', stiffness: 420, damping: 20 }
              }
              className="relative w-16 h-16 shrink-0 flex items-center justify-center"
            >
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full drop-shadow-sm"
                aria-hidden="true"
              >
                <polygon
                  points="50,4 94,28 94,72 50,96 6,72 6,28"
                  fill="var(--bg-subtle)"
                  stroke={
                    phase === 'settled' && roll.outcome === 'crit'
                      ? '#10b981'
                      : phase === 'settled' && roll.outcome === 'fumble'
                      ? '#ef4444'
                      : 'var(--accent-primary)'
                  }
                  strokeWidth="3.5"
                />
                <polygon
                  points="50,16 82,34 82,66 50,84 18,66 18,34"
                  fill="none"
                  stroke="var(--border-hairline)"
                  strokeWidth="1.5"
                />
                <line x1="50" y1="4" x2="50" y2="16" stroke="var(--border-hairline)" strokeWidth="1.5" />
                <line x1="94" y1="28" x2="82" y2="34" stroke="var(--border-hairline)" strokeWidth="1.5" />
                <line x1="94" y1="72" x2="82" y2="66" stroke="var(--border-hairline)" strokeWidth="1.5" />
                <line x1="50" y1="96" x2="50" y2="84" stroke="var(--border-hairline)" strokeWidth="1.5" />
                <line x1="6" y1="72" x2="18" y2="66" stroke="var(--border-hairline)" strokeWidth="1.5" />
                <line x1="6" y1="28" x2="18" y2="34" stroke="var(--border-hairline)" strokeWidth="1.5" />
              </svg>

              <span
                className={`absolute inset-0 flex items-center justify-center font-typewriter font-bold tabular-nums ${
                  String(displayNum).length >= 3 ? 'text-lg' : 'text-2xl'
                } ${
                  phase === 'settled' && roll.outcome === 'crit'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : phase === 'settled' && roll.outcome === 'fumble'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {displayNum}
              </span>
            </motion.div>

            {/* Result Details */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-[11px] vtt-muted">
                <span className="truncate">
                  {roll.rollerName} · <span className="font-mono">{roll.formula}</span>
                </span>
                {phase === 'settled' && badge && (
                  <span className={`font-semibold uppercase tracking-wider text-[10px] shrink-0 ${badge.tone}`}>
                    {badge.text}
                  </span>
                )}
              </div>
              <div className="font-typewriter font-bold text-sm text-[var(--text-primary)] truncate mt-0.5">
                {roll.label || 'Rolagem de Dados'}
              </div>
              <div className="text-xs font-semibold mt-1 tabular-nums">
                {phase === 'rolling' ? (
                  <span className="vtt-muted">Rolando dados...</span>
                ) : (
                  <span
                    className={
                      roll.outcome === 'crit'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : roll.outcome === 'fumble'
                        ? 'text-red-600 dark:text-red-400'
                        : roll.outcome === 'success'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-[var(--text-primary)]'
                    }
                  >
                    {roll.summary}
                  </span>
                )}
              </div>
              {phase === 'settled' && roll.breakdown && (
                <div className="text-[10px] font-mono vtt-muted mt-0.5 tabular-nums line-clamp-2">
                  {roll.breakdown}
                </div>
              )}
            </div>

            {/* Quiet Quick Actions (Re-roll + Close) */}
            <div
              className="flex flex-col items-center gap-1.5 shrink-0 pl-1"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={onComplete}
                className="p-1 vtt-muted hover:text-[var(--text-primary)] transition-colors"
                title="Fechar"
                aria-label="Fechar rolagem"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              {onReroll && phase === 'settled' && (
                <button
                  type="button"
                  onClick={onReroll}
                  className="p-1 vtt-muted hover:vtt-accent-text transition-colors"
                  title="Rolar novamente"
                  aria-label="Rolar novamente"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Subtle Auto-Dismiss Progress Line */}
            <motion.div
              key={`bar-${roll.id}`}
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: 4.2, ease: 'linear' }}
              style={{ transformOrigin: 'left center', backgroundColor: 'var(--accent-primary)' }}
              className="absolute bottom-0 left-0 right-0 h-[2px] opacity-40"
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

