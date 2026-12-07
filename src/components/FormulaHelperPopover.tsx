import { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Sparkles, Wand2, X } from 'lucide-react';
import type { CharacterSheet } from '../types/vtt';
import { previewFormulaBonus } from '../lib/diceEngine';

interface FormulaHelperPopoverProps {
  value: string;
  onChange: (nextValue: string) => void;
  sheet?: CharacterSheet | null;
  mode?: 'roll' | 'derived';
  compact?: boolean;
}

interface RecipeItem {
  title: string;
  subtitle: string;
  formula: string;
}

const ROLL_RECIPES: RecipeItem[] = [
  {
    title: 'Vantagem (Maior de 2)',
    subtitle: 'Rola 2d20 e pega o maior',
    formula: '2d20k1',
  },
  {
    title: 'Desvantagem (Menor de 2)',
    subtitle: 'Rola 2d20 e pega o menor',
    formula: '2d20kl1',
  },
  {
    title: 'Atributo Clássico (4d6)',
    subtitle: 'Mantém os 3 maiores dados',
    formula: '4d6k3',
  },
  {
    title: 'Descartar o Menor',
    subtitle: 'Rola 4d6 e descarta o menor',
    formula: '4d6d1',
  },
  {
    title: 'Descartar o Maior',
    subtitle: 'Rola 4d6 e descarta o maior',
    formula: '4d6dh1',
  },
  {
    title: 'Manter 2 Menores',
    subtitle: 'Rola 4d6 e fica com os 2 menores',
    formula: '4d6kl2',
  },
  {
    title: 'Contar Sucessos (7+)',
    subtitle: 'Quantos d10 tiram 7, 8, 9 ou 10',
    formula: '5d10>7',
  },
  {
    title: 'Sucessos menos Falhas',
    subtitle: '7+ soma +1 · 1 a 3 subtrai -1',
    formula: '5d10>7f<3',
  },
  {
    title: 'Se passar, rola outro dado',
    subtitle: 'Se d20 > 10 rola d8, senão d4',
    formula: 'if(d20 > 10, d8, d4)',
  },
  {
    title: 'Metade Arredondada',
    subtitle: 'Divide o resultado por 2 p/ baixo',
    formula: 'floor(1d10 / 2)',
  },
  {
    title: 'Maior entre 2 Grupos',
    subtitle: 'Rola 2d6 e 1d8 e fica com o maior',
    formula: '{2d6, 1d8}k1',
  },
  {
    title: 'Dano Explosivo',
    subtitle: 'Se tirar máximo, rola dado extra',
    formula: '2d6!',
  },
];

const DERIVED_RECIPES: RecipeItem[] = [
  {
    title: 'Base + Atributo',
    subtitle: 'Soma 10 + valor do atributo',
    formula: '10 + {Constituição}',
  },
  {
    title: 'Metade Arredondada',
    subtitle: 'Divide atributo por 2 p/ baixo',
    formula: 'floor({Poder} / 2)',
  },
  {
    title: 'Média Arredondada p/ Cima',
    subtitle: 'Útil para Vida / Resistência',
    formula: '10 + 5 * ceil(({Corpo} + {Vontade}) / 2)',
  },
  {
    title: 'Mínimo Garantido',
    subtitle: 'Nunca fica menor que 1',
    formula: 'max(1, {Constituição} + 5)',
  },
  {
    title: 'Condicional (if ... then ... else)',
    subtitle: 'Muda o valor conforme condição ou texto',
    formula: 'if {Nível} >= 5 then 4 else 2',
  },
  {
    title: 'Regra de Atribuição (then {Z} = F)',
    subtitle: 'Altera outra variável automaticamente',
    formula: 'if {Classe} = "Bárbaro", then {Dado de Vida} = 12',
  },
  {
    title: 'Soma de Coluna da Tabela',
    subtitle: 'Puxa a soma de uma coluna de tabela',
    formula: '10 + {Destreza} + {Proteções.Defesa}',
  },
  {
    title: 'Bônus por Treino ({marcado})',
    subtitle: 'Soma bônus se perícia estiver marcada',
    formula: '{Destreza} + if({marcado} = 1, {Bônus de Proficiência}, 0) + {outros}',
  },
];

const DIE_MOD_BUTTONS = [
  { label: 'Explodir (!)', token: '!', hint: 'Rola dado extra no máximo' },
  { label: 'Composto (!!)', token: '!!', hint: 'Soma explosões no mesmo dado' },
  { label: 'Penetrante (!p)', token: '!p', hint: 'Explode com -1 em cada extra' },
  { label: 'Rerrolar 1 (r1)', token: 'r1', hint: 'Rerrola sempre que cair 1' },
  { label: 'Rerrolar 1x (ro1)', token: 'ro1', hint: 'Rerrola 1 apenas uma vez' },
  { label: 'Crítico 19+ (cs>=19)', token: 'cs>=19', hint: 'Marca 19 ou 20 como crítico' },
  { label: 'Falha 1 (cf<=1)', token: 'cf<=1', hint: 'Marca 1 como falha crítica' },
  { label: 'Ordenar (sd)', token: 'sd', hint: 'Ordena dados do maior ao menor' },
  { label: 'Contar Pares (m)', token: 'm', hint: 'Conta dados com faces iguais' },
];

const OPERATOR_GUIDE: Array<{ code: string; desc: string }> = [
  { code: '4d6k3 / 4d6kl2', desc: 'Mantém os 3 maiores (k) ou 2 menores (kl). Sem número, mantém 1.' },
  { code: '4d6d1 / 4d6dh1', desc: 'Descarta o menor (d) ou o maior (dh). Sem número, descarta 1.' },
  { code: '5d10>7 / 5d10<4 / 5d10=6', desc: 'Conta sucessos (7+, 4 ou menos, ou exatamente 6).' },
  { code: '5d10f<4 / 5d10>7f<3', desc: 'Conta falhas negativas (-1 cada) ou sucessos menos falhas.' },
  { code: '! / !! / !p', desc: 'Explodir padrão, composto (soma junto) ou penetrante (-1 por extra).' },
  { code: 'r1 / ro1', desc: 'Rerrola resultados (r = sempre, ro = apenas uma vez).' },
  { code: 'floor() / ceil() / round()', desc: 'Arredonda para baixo, para cima ou para o inteiro mais próximo.' },
  { code: 'min() / max() / abs()', desc: 'Escolhe o menor, o maior ou o valor absoluto.' },
  { code: 'if {X} = Y then A else B', desc: 'Condicional legível (aceita "se ... entao ... senao" e textos entre aspas).' },
  { code: 'if {X} = Y, then {Z} = F', desc: 'Regra que altera outra variável da ficha automaticamente.' },
  { code: '{Tabela.Coluna} / {Tabela.Linha}', desc: 'Usa valores ou soma de colunas de qualquer tabela como variável.' },
  { code: '{marcado} / {outros}', desc: '1 se perícia marcada/treinada e bônus extra do próprio bloco.' },
  { code: '{Força} ou @{Força}', desc: 'Puxa automaticamente o valor da ficha do personagem.' },
  { code: '[Fogo]', desc: 'Adiciona um rótulo descritivo ao trecho da rolagem.' },
];

export function FormulaHelperPopover({
  value,
  onChange,
  sheet,
  mode = 'roll',
  compact = false,
}: FormulaHelperPopoverProps) {
  const [open, setOpen] = useState(false);
  const [showMods, setShowMods] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const preview = useMemo(
    () => previewFormulaBonus(value, sheet?.blocks || []),
    [value, sheet?.blocks]
  );

  const sheetAttrs = useMemo(
    () => (sheet?.blocks || []).filter((b) => b.type === 'attribute'),
    [sheet?.blocks]
  );

  const sheetBars = useMemo(
    () => (sheet?.blocks || []).filter((b) => b.type === 'bar'),
    [sheet?.blocks]
  );

  const recipes = mode === 'derived' ? DERIVED_RECIPES : ROLL_RECIPES;

  const appendAttrRef = (label: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      onChange(mode === 'derived' ? `{${label}}` : `1d20 + {${label}}`);
      return;
    }
    const endsWithOp = /[+\-*/%(,]\s*$/.test(trimmed);
    onChange(endsWithOp ? `${trimmed} {${label}}` : `${trimmed} + {${label}}`);
  };

  const appendDieMod = (token: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      onChange(`1d20${token}`);
      return;
    }
    // Attach directly to the last die token if present without spaces
    const replaced = trimmed.replace(/(\d*d\d+[^\s+\-*/%(),[\]]*)(?!.*\d*d\d+)/i, `$1${token}`);
    onChange(replaced !== trimmed ? replaced : `${trimmed}${token}`);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`border vtt-border vtt-surface hover:opacity-90 flex items-center gap-1 whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-2 text-xs'
        } ${open ? 'vtt-accent-btn border-transparent font-semibold' : 'vtt-muted'}`}
        title="Abrir assistente visual de fórmulas (sem precisar decorar códigos)"
      >
        <Wand2 className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'Fórmula Fácil' : 'Assistente'}</span>
      </button>

      {open && (
        <div className="mt-2 p-3 border vtt-border vtt-surface shadow-xl space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2 border-b vtt-border pb-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
              <span className="font-bold font-typewriter truncate">
                Construtor Fácil de Fórmulas
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 vtt-muted hover:opacity-80 shrink-0"
              aria-label="Fechar assistente"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Live Plain-Language Explanation & Summed Bonus Preview */}
          {value.trim() && (
            <div className="p-2.5 border vtt-border vtt-subtle space-y-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] uppercase tracking-wider vtt-muted">
                  Como vai rolar
                </span>
                <span className="font-mono font-bold text-xs vtt-accent-text tabular-nums">
                  {preview.simplifiedFormula || preview.resolvedFormula}
                </span>
              </div>
              {preview.variables.length > 0 && (
                <p className="text-[11px] vtt-muted tabular-nums">
                  Soma da ficha:{' '}
                  {preview.variables
                    .map((v) => `${v.name} (${v.value >= 0 ? `+${v.value}` : v.value})`)
                    .join(' · ')}
                  {preview.variables.length >= 2 && (
                    <span className="font-semibold text-[var(--text-primary)]">
                      {' '}
                      = {preview.flatBonusTotal >= 0 ? `+${preview.flatBonusTotal}` : preview.flatBonusTotal}
                    </span>
                  )}
                </p>
              )}
              {preview.plainExplanation.length > 0 && (
                <p className="text-[11px] leading-snug">
                  {preview.plainExplanation.join(' · ')}
                </p>
              )}
            </div>
          )}

          {/* 1. One-click Sheet Attributes & Resources */}
          {(sheetAttrs.length > 0 || sheetBars.length > 0) && (
            <div className="space-y-1.5">
              <p className="text-[10px] uppercase tracking-wider vtt-muted font-semibold">
                1. Somar atributos da ficha (clique para adicionar)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {sheetAttrs.map((attr) => {
                  const val = Number(attr.value ?? 0);
                  const valText = val >= 0 ? `+${val}` : String(val);
                  return (
                    <button
                      key={attr.id}
                      type="button"
                      onClick={() => appendAttrRef(attr.label)}
                      className="px-2 py-1 text-[11px] border vtt-border vtt-canvas hover:vtt-accent-btn transition-colors flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>+ {attr.label}</span>
                      <span className="font-mono text-[10px] opacity-80 tabular-nums">
                        ({valText})
                      </span>
                    </button>
                  );
                })}
                {sheetBars.map((bar) => (
                  <button
                    key={bar.id}
                    type="button"
                    onClick={() => appendAttrRef(`${bar.label}.max`)}
                    className="px-2 py-1 text-[11px] border vtt-border vtt-canvas hover:vtt-accent-btn transition-colors flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>+ {bar.label} Máx</span>
                    <span className="font-mono text-[10px] opacity-80 tabular-nums">
                      ({bar.max ?? 0})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 2. Plain-Portuguese 1-click Recipes */}
          <div className="space-y-1.5">
            <p className="text-[10px] uppercase tracking-wider vtt-muted font-semibold">
              {sheetAttrs.length > 0 ? '2. Receitas prontas (1 clique)' : 'Receitas prontas (1 clique)'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
              {recipes.map((r) => (
                <button
                  key={r.formula}
                  type="button"
                  onClick={() => onChange(r.formula)}
                  className="p-2 text-left border vtt-border vtt-canvas hover:border-[var(--accent)] transition-colors space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[11px] truncate">{r.title}</span>
                    <code className="text-[10px] font-mono vtt-accent-text shrink-0">
                      {r.formula}
                    </code>
                  </div>
                  <p className="text-[10px] vtt-muted leading-tight">{r.subtitle}</p>
                </button>
              ))}
            </div>
          </div>

          {/* 3. Expandable Die Modifiers (Roll mode only) */}
          {mode === 'roll' && (
            <div className="border-t vtt-border pt-2">
              <button
                type="button"
                onClick={() => setShowMods((v) => !v)}
                className="w-full flex items-center justify-between text-[11px] font-semibold vtt-muted hover:text-[var(--text-primary)] py-0.5"
              >
                <span>Adicionar efeito especial ao dado (explodir, rerrolar, crítico...)</span>
                {showMods ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {showMods && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {DIE_MOD_BUTTONS.map((m) => (
                    <button
                      key={m.token}
                      type="button"
                      onClick={() => appendDieMod(m.token)}
                      title={m.hint}
                      className="px-2 py-1 text-[11px] border vtt-border vtt-canvas hover:vtt-accent-btn transition-colors whitespace-nowrap"
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. Collapsible Quick Reference Guide */}
          <div className="border-t vtt-border pt-2">
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="w-full flex items-center justify-between text-[11px] font-semibold vtt-muted hover:text-[var(--text-primary)] py-0.5"
            >
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                Guia rápido de comandos e funções
              </span>
              {showGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            {showGuide && (
              <div className="mt-2 space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {OPERATOR_GUIDE.map((row) => (
                  <div
                    key={row.code}
                    className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-[11px] border-b vtt-border/50 pb-1"
                  >
                    <code className="font-mono font-semibold vtt-accent-text shrink-0">
                      {row.code}
                    </code>
                    <span className="vtt-muted text-[10px] sm:text-right">{row.desc}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
