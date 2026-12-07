import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CharacterSheet } from '../types/vtt';
import { previewFormulaBonus } from '../lib/diceEngine';
import {
  evaluateDerivedExpression,
  getSheetFormulaSuggestions,
  type FormulaSuggestion,
} from '../lib/sheetIntelligence';

interface FormulaAutocompleteInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  sheet?: CharacterSheet | null;
  campaignSystem?: string;
  mode?: 'roll' | 'derived';
  placeholder?: string;
  className?: string;
  showPreview?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  ariaLabel?: string;
}

const CATEGORY_LABELS: Record<FormulaSuggestion['category'], string> = {
  atributo: 'Atributo',
  recurso: 'Recurso',
  formula: 'Fórmula',
  critico: 'Crítico',
  sistema: 'Sistema',
};

export function FormulaAutocompleteInput({
  value,
  onChange,
  sheet,
  campaignSystem,
  mode = 'roll',
  placeholder,
  className = '',
  showPreview = true,
  onKeyDown,
  ariaLabel,
}: FormulaAutocompleteInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [focused, setFocused] = useState(false);
  const [cursorPos, setCursorPos] = useState(value.length);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const { fragment, suggestions } = useMemo(
    () => getSheetFormulaSuggestions(value, cursorPos, sheet, campaignSystem, mode),
    [value, cursorPos, sheet, campaignSystem, mode]
  );

  const shouldShowDropdown =
    focused &&
    !dismissed &&
    suggestions.length > 0 &&
    (fragment.insideBraces || fragment.query.length >= 1 || value.trim().length === 0);

  useEffect(() => {
    setActiveIndex(0);
  }, [fragment.query, suggestions.length]);

  useEffect(() => {
    const handleOutside = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setFocused(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, []);

  const applySuggestion = (sug: FormulaSuggestion) => {
    const before = value.slice(0, fragment.start);
    let after = value.slice(fragment.end);
    // Avoid double closing brace if typing inside `{...}`
    if (fragment.insideBraces && after.startsWith('}')) {
      after = after.slice(1);
    }
    const needsSpaceBefore =
      before.length > 0 &&
      !before.endsWith(' ') &&
      !before.endsWith('+') &&
      !before.endsWith('-') &&
      !before.endsWith('*') &&
      !before.endsWith('/') &&
      !before.endsWith('(') &&
      !fragment.insideBraces &&
      sug.category === 'critico';

    const inserted = (needsSpaceBefore ? ' ' : '') + sug.insertText;
    const nextVal = `${before}${inserted}${after}`;
    const nextCaret = before.length + inserted.length;
    onChange(nextVal);
    setCursorPos(nextCaret);
    setDismissed(true);

    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const livePreview = useMemo(() => {
    if (!showPreview || !value.trim()) return null;
    const blocks = sheet?.blocks || [];
    if (mode === 'derived') {
      if (/(?:then|ent[aã]o)\s+@?\{[^}]+\}\s*=/i.test(value)) {
        return {
          headline: 'Regra condicional ativa',
          varsText: 'Atualiza a variável destino automaticamente',
          explanation: '',
        };
      }
      const computed = evaluateDerivedExpression(value, blocks);
      if (computed === null) return null;
      const preview = previewFormulaBonus(value, blocks);
      return {
        headline: typeof computed === 'string' ? `= "${computed}"` : `= ${computed}`,
        varsText:
          preview.variables.length > 0
            ? preview.variables
                .map((v) => `${v.name} ${v.value >= 0 ? `+${v.value}` : v.value}`)
                .join(' · ')
            : '',
        explanation: '',
      };
    }

    const preview = previewFormulaBonus(value, blocks);
    const hasUsefulInfo =
      preview.variables.length > 0 ||
      preview.plainExplanation.length > 0 ||
      (preview.hasDice && preview.flatBonusTotal !== 0);
    if (!hasUsefulInfo) return null;

    const varsText =
      preview.variables.length > 0
        ? preview.variables
            .map((v) => `${v.name} ${v.value >= 0 ? `+${v.value}` : v.value}`)
            .join(' · ')
        : '';

    return {
      headline: preview.simplifiedFormula || preview.resolvedFormula,
      varsText,
      explanation: preview.plainExplanation.slice(0, 2).join(' · '),
    };
  }, [showPreview, value, sheet, mode]);

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        ref={inputRef}
        type="text"
        value={value}
        aria-label={ariaLabel}
        placeholder={placeholder}
        onFocus={(e) => {
          setFocused(true);
          setDismissed(false);
          setCursorPos(e.currentTarget.selectionStart ?? value.length);
        }}
        onClick={(e) => {
          setCursorPos(e.currentTarget.selectionStart ?? value.length);
          setDismissed(false);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setCursorPos(e.target.selectionStart ?? e.target.value.length);
          setDismissed(false);
        }}
        onKeyUp={(e) => {
          if (
            e.key !== 'ArrowDown' &&
            e.key !== 'ArrowUp' &&
            e.key !== 'Enter' &&
            e.key !== 'Tab' &&
            e.key !== 'Escape'
          ) {
            setCursorPos(e.currentTarget.selectionStart ?? value.length);
          }
        }}
        onKeyDown={(e) => {
          if (shouldShowDropdown) {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIndex((prev) => (prev + 1) % suggestions.length);
              return;
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
              return;
            }
            if (e.key === 'Tab' || (e.key === 'Enter' && fragment.query.length > 0)) {
              e.preventDefault();
              const chosen = suggestions[activeIndex] || suggestions[0];
              if (chosen) applySuggestion(chosen);
              return;
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              setDismissed(true);
              return;
            }
          }
          onKeyDown?.(e);
        }}
        className={className}
      />

      {livePreview && (
        <div className="mt-1 space-y-0.5 text-[10px] vtt-muted px-0.5">
          <div className="flex items-center justify-between gap-2 font-mono">
            <span className="truncate">
              Prévia:{' '}
              <span className="vtt-accent-text font-semibold tabular-nums">
                {livePreview.headline}
              </span>
            </span>
            {livePreview.varsText && (
              <span className="truncate opacity-85 tabular-nums">{livePreview.varsText}</span>
            )}
          </div>
          {livePreview.explanation && (
            <p className="text-[10px] vtt-muted truncate">{livePreview.explanation}</p>
          )}
        </div>
      )}

      {shouldShowDropdown && (
        <div
          className="absolute left-0 right-0 top-full mt-1 rounded-md border vtt-border vtt-surface shadow-2xl z-[90] max-h-52 overflow-y-auto py-1"
          role="listbox"
        >
          <div className="px-2.5 py-1 text-[10px] font-mono uppercase vtt-muted border-b vtt-border flex items-center justify-between">
            <span>Sugestões da Ficha</span>
            <span>Tab / Enter</span>
          </div>
          {suggestions.map((sug, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={sug.id}
                type="button"
                role="option"
                aria-selected={isActive}
                onMouseDown={(e) => {
                  e.preventDefault();
                  applySuggestion(sug);
                }}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                  isActive
                    ? 'bg-[var(--vtt-accent)]/20 text-[var(--vtt-text)]'
                    : 'hover:bg-black/10'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold truncate">{sug.label}</span>
                    <span className="text-[10px] font-mono vtt-muted shrink-0">
                      · {CATEGORY_LABELS[sug.category]}
                    </span>
                  </div>
                  <p className="text-[10px] vtt-muted truncate">{sug.detail}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="block font-mono text-[11px] vtt-accent">
                    {sug.insertText}
                  </span>
                  {sug.liveValue && (
                    <span className="block font-mono text-[10px] vtt-muted tabular-nums">
                      {sug.liveValue}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
