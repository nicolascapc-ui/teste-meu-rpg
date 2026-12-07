import type { RollOutcome, SheetBlock } from '../types/vtt';
import {
  evaluateDerivedFormula,
  lookupSheetTypedValue,
  type SheetFormulaContext,
} from './sheetIntelligence';

export type RollMode = 'normal' | 'advantage' | 'disadvantage';

export interface DiceEvaluation {
  formula: string;
  resolvedFormula: string;
  total: number;
  summary: string;
  breakdown: string;
  outcome: RollOutcome;
  naturalTotal?: number;
  naturalRolls?: number[];
  modifierTotal?: number;
  critThreshold?: number;
  fumbleThreshold?: number;
  critMultiplier?: number;
}

export interface FormulaBonusPreview {
  rawFormula: string;
  resolvedFormula: string;
  simplifiedFormula: string;
  variables: Array<{ name: string; value: number }>;
  flatBonusTotal: number;
  hasDice: boolean;
  isValid: boolean;
  plainExplanation: string[];
}

export function buildAutoItemFormula(params: {
  diceType?: string;
  linkedAttribute?: string;
  secondaryAttribute?: string;
  bonus?: number;
}): string {
  const dice = (params.diceType || '1d20').trim();
  const attr1 = (params.linkedAttribute || '').trim();
  const attr2 = (params.secondaryAttribute || '').trim();
  const bonus = Number(params.bonus || 0);
  const bonusPart =
    bonus > 0 ? ` + ${bonus}` : bonus < 0 ? ` - ${Math.abs(bonus)}` : '';

  if (dice === 'pool_d20') {
    const countPart = attr1 ? `{${attr1}}` : '1';
    const secPart = attr2 ? ` + {${attr2}}` : '';
    return `${countPart}d20kh1${secPart}${bonusPart}`;
  }

  if (dice === 'pool_d10') {
    const countPart = attr1 ? `{${attr1}}` : '4';
    return `${countPart}d10>6`;
  }

  if (dice === 'pool_d6') {
    const countPart = attr1 ? `{${attr1}}` : '2';
    const secPart = attr2 ? ` + {${attr2}}` : '';
    return `${countPart}d6${secPart}${bonusPart}`;
  }

  if (dice === '1d100') {
    if (attr1) {
      return `1d100<={${attr1}}`;
    }
    return `1d100<=${bonus > 0 ? bonus : 50}`;
  }

  const attr1Part = attr1 ? ` + {${attr1}}` : '';
  const attr2Part = attr2 ? ` + {${attr2}}` : '';
  return `${dice}${attr1Part}${attr2Part}${bonusPart}`;
}

/**
 * Resolves `{Atributo}`, `{Barra.max}`, `{Tabela.Linha.Coluna}`, `{Tabela.Coluna}`,
 * row-local variables, and Quest Portal `@{Atributo}` references while preserving
 * grouped rolls like `{2d6, 1d8}k1`.
 * Also expands text variable boxes that contain dice/modifier tokens (e.g., `+1d4`, `-1d6`, `+0`).
 */
export function resolveSheetFormulaWithNotes(
  formula: string,
  blocks: SheetBlock[] = [],
  context?: SheetFormulaContext
): {
  resolved: string;
  namedRefs: Array<{ name: string; value: number }>;
} {
  if (!formula.includes('{')) {
    return { resolved: formula.trim(), namedRefs: [] };
  }

  const namedRefs: Array<{ name: string; value: number }> = [];
  const resolved = formula
    .replace(/(@?)\{([^}]+)\}/g, (fullMatch, atPrefix: string, rawInside: string) => {
      const inner = rawInside.trim();
      // Preserve grouped rolls like `{2d6, 1d8}k1` or `{1d6 + 2, 1d8}` when not prefixed with `@`
      if (!atPrefix) {
        const looksLikeGroupedRoll = inner.includes(',') || /^\s*\d*d\d+/i.test(inner);
        if (looksLikeGroupedRoll) {
          return fullMatch;
        }
      }
      const found = lookupSheetTypedValue(inner, blocks, context);
      if (found) {
        // Support dice/modifier strings stored in text variable boxes (e.g., CoC Damage Bonus `+1d4`, `-1d6`, `+0`)
        if (found.isText && found.text) {
          const cleanText = found.text.trim();
          if (/^[+-]?\s*(?:\d*d\d+|\d+)(?:\s*[+-]\s*(?:\d*d\d+|\d+))*$/i.test(cleanText)) {
            return cleanText;
          }
        }
        namedRefs.push({ name: found.resolvedName, value: found.value });
        return String(found.value);
      }
      return '0';
    })
    .replace(/\+\s*\+/g, '+ ')
    .replace(/\+\s*-/g, '- ')
    .replace(/-\s*\+/g, '- ')
    .replace(/-\s*-/g, '+ ')
    .trim();

  return { resolved, namedRefs };
}

export function resolveSheetFormula(
  formula: string,
  blocks: SheetBlock[] = [],
  context?: SheetFormulaContext
): string {
  return resolveSheetFormulaWithNotes(formula, blocks, context).resolved;
}

function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

// -----------------------------------------------------------------------------
// Die Modifier Parsing & Execution (Quest Portal Complete Spec)
// -----------------------------------------------------------------------------
type CompareOp = '=' | '>' | '>=' | '<' | '<=';

interface TargetCondition {
  op: CompareOp;
  value: number;
}

interface ParsedDieModifiers {
  keepHighest?: number;
  keepLowest?: number;
  dropLowest?: number;
  dropHighest?: number;
  explode?: { kind: 'standard' | 'compound' | 'penetrating'; cond: TargetCondition };
  reroll?: { once: boolean; cond: TargetCondition };
  successCond?: TargetCondition;
  failureCond?: TargetCondition;
  critCond?: TargetCondition;
  fumbleCond?: TargetCondition;
  sort?: 'asc' | 'desc';
  match?: { kind: 'count' | 'total'; minSize: number };
}

function matchesCondition(
  val: number,
  cond: TargetCondition,
  inclusiveInequality = true
): boolean {
  switch (cond.op) {
    case '=':
      return val === cond.value;
    case '>=':
      return val >= cond.value;
    case '<=':
      return val <= cond.value;
    case '>':
      // Per Quest Portal spec: `5d10>7` counts 7, 8, 9, 10 (inclusive)
      return inclusiveInequality ? val >= cond.value : val > cond.value;
    case '<':
      // Per Quest Portal spec: `5d10<4` counts 1, 2, 3, 4 (inclusive)
      return inclusiveInequality ? val <= cond.value : val < cond.value;
  }
}

function parseOptionalComparePoint(
  str: string,
  pos: number,
  defaultOp: CompareOp,
  defaultVal: number
): { cond: TargetCondition; nextPos: number } {
  let p = pos;
  let op: CompareOp | null = null;
  if (str.startsWith('>=', p)) {
    op = '>=';
    p += 2;
  } else if (str.startsWith('<=', p)) {
    op = '<=';
    p += 2;
  } else if (str[p] === '>' || str[p] === '<' || str[p] === '=') {
    op = str[p] as CompareOp;
    p += 1;
  }

  let numStr = '';
  while (p < str.length && /[0-9]/.test(str[p])) {
    numStr += str[p++];
  }

  if (numStr.length > 0) {
    return {
      cond: { op: op ?? defaultOp, value: Number(numStr) },
      nextPos: p,
    };
  }
  return {
    cond: { op: op ?? defaultOp, value: defaultVal },
    nextPos: pos,
  };
}

function parseDieModifierString(modStr: string, sides: number): ParsedDieModifiers {
  const mods: ParsedDieModifiers = {};
  const s = modStr;
  let p = 0;

  const readOptInt = (fallback: number): number => {
    let digits = '';
    while (p < s.length && /[0-9]/.test(s[p])) {
      digits += s[p++];
    }
    return digits.length > 0 ? Math.max(1, Number(digits)) : fallback;
  };

  while (p < s.length) {
    const rest = s.slice(p);
    const low = rest.toLowerCase();

    // Compound explode `!!`
    if (low.startsWith('!!')) {
      p += 2;
      const parsed = parseOptionalComparePoint(s, p, '=', sides);
      mods.explode = { kind: 'compound', cond: parsed.cond };
      p = parsed.nextPos;
      continue;
    }

    // Penetrating explode `!p`
    if (low.startsWith('!p')) {
      p += 2;
      const parsed = parseOptionalComparePoint(s, p, '=', sides);
      mods.explode = { kind: 'penetrating', cond: parsed.cond };
      p = parsed.nextPos;
      continue;
    }

    // Standard explode `!`
    if (low.startsWith('!')) {
      p += 1;
      const parsed = parseOptionalComparePoint(s, p, '=', sides);
      mods.explode = { kind: 'standard', cond: parsed.cond };
      p = parsed.nextPos;
      continue;
    }

    // Critical success `cs`
    if (low.startsWith('cs')) {
      p += 2;
      const parsed = parseOptionalComparePoint(s, p, '=', sides);
      mods.critCond = parsed.cond;
      p = parsed.nextPos;
      continue;
    }

    // Critical failure `cf`
    if (low.startsWith('cf')) {
      p += 2;
      const parsed = parseOptionalComparePoint(s, p, '=', 1);
      mods.fumbleCond = parsed.cond;
      p = parsed.nextPos;
      continue;
    }

    // Reroll once `ro`
    if (low.startsWith('ro')) {
      p += 2;
      const parsed = parseOptionalComparePoint(s, p, '=', 1);
      mods.reroll = { once: true, cond: parsed.cond };
      p = parsed.nextPos;
      continue;
    }

    // Reroll `r`
    if (low.startsWith('r')) {
      p += 1;
      const parsed = parseOptionalComparePoint(s, p, '=', 1);
      mods.reroll = { once: false, cond: parsed.cond };
      p = parsed.nextPos;
      continue;
    }

    // Keep highest `kh` / keep lowest `kl` / keep default highest `k`
    if (low.startsWith('kh')) {
      p += 2;
      mods.keepHighest = readOptInt(1);
      continue;
    }
    if (low.startsWith('kl')) {
      p += 2;
      mods.keepLowest = readOptInt(1);
      continue;
    }
    if (low.startsWith('k')) {
      p += 1;
      mods.keepHighest = readOptInt(1);
      continue;
    }

    // Drop highest `dh` / drop lowest `dl` / drop default lowest `d`
    if (low.startsWith('dh')) {
      p += 2;
      mods.dropHighest = readOptInt(1);
      continue;
    }
    if (low.startsWith('dl')) {
      p += 2;
      mods.dropLowest = readOptInt(1);
      continue;
    }
    if (low.startsWith('d')) {
      p += 1;
      mods.dropLowest = readOptInt(1);
      continue;
    }

    // Sort `sa` / `sd` / `s`
    if (low.startsWith('sd')) {
      p += 2;
      mods.sort = 'desc';
      continue;
    }
    if (low.startsWith('sa')) {
      p += 2;
      mods.sort = 'asc';
      continue;
    }
    if (low.startsWith('s')) {
      p += 1;
      mods.sort = 'asc';
      continue;
    }

    // Match total `mt` / Match count `m`
    if (low.startsWith('mt')) {
      p += 2;
      mods.match = { kind: 'total', minSize: readOptInt(2) };
      continue;
    }
    if (low.startsWith('m')) {
      p += 1;
      mods.match = { kind: 'count', minSize: readOptInt(2) };
      continue;
    }

    // Failure counting `f<4`, `f>7`, `f=1`, `f1`
    if (low.startsWith('f')) {
      p += 1;
      const parsed = parseOptionalComparePoint(s, p, '=', 1);
      mods.failureCond = parsed.cond;
      p = parsed.nextPos;
      continue;
    }

    // Success counting `>=N`, `<=N`, `>N`, `<N`, `=N`
    if (
      low.startsWith('>=') ||
      low.startsWith('<=') ||
      low.startsWith('>') ||
      low.startsWith('<') ||
      low.startsWith('=')
    ) {
      const parsed = parseOptionalComparePoint(s, p, '=', sides);
      mods.successCond = parsed.cond;
      p = parsed.nextPos;
      continue;
    }

    // Unrecognized character: stop to prevent infinite loop
    p += 1;
  }

  return mods;
}

interface RolledDieItem {
  value: number;
  kept: boolean;
  exploded?: boolean;
  rerolledFrom?: number[];
  isSuccess?: boolean;
  isFailure?: boolean;
  isCrit?: boolean;
  isFumble?: boolean;
}

interface DieExecutionResult {
  total: number;
  items: RolledDieItem[];
  keptValues: number[];
  allValues: number[];
  explodedCount: number;
  isSuccessPool: boolean;
  successCount: number;
  failureCount: number;
  matchGroupsCount: number;
  hasCrit: boolean;
  hasFumble: boolean;
  sides: number;
  displayText: string;
}

function executeDiceRollTerm(
  count: number,
  sides: number,
  mods: ParsedDieModifiers,
  forceExplode = false
): DieExecutionResult {
  const safeCount = Math.min(Math.max(Math.floor(count), 1), 100);
  const safeSides = Math.min(Math.max(Math.floor(sides), 2), 1000);
  const items: RolledDieItem[] = [];
  let explodedCount = 0;

  const effectiveExplode =
    mods.explode ||
    (forceExplode
      ? { kind: 'standard' as const, cond: { op: '=' as const, value: safeSides } }
      : undefined);

  for (let i = 0; i < safeCount; i++) {
    let val = rollDie(safeSides);
    const rerolledFrom: number[] = [];

    if (mods.reroll) {
      let guard = 0;
      const maxRerolls = mods.reroll.once ? 1 : 20;
      while (matchesCondition(val, mods.reroll.cond, true) && guard < maxRerolls) {
        rerolledFrom.push(val);
        val = rollDie(safeSides);
        guard++;
      }
    }

    if (effectiveExplode && safeSides > 1) {
      if (effectiveExplode.kind === 'compound') {
        let combined = val;
        let lastRoll = val;
        let didExplode = false;
        let guard = 0;
        while (matchesCondition(lastRoll, effectiveExplode.cond, true) && guard < 20) {
          lastRoll = rollDie(safeSides);
          combined += lastRoll;
          explodedCount++;
          didExplode = true;
          guard++;
        }
        items.push({
          value: combined,
          kept: true,
          exploded: didExplode,
          rerolledFrom: rerolledFrom.length ? rerolledFrom : undefined,
        });
      } else {
        items.push({
          value: val,
          kept: true,
          rerolledFrom: rerolledFrom.length ? rerolledFrom : undefined,
        });
        let lastRoll = val;
        let guard = 0;
        while (matchesCondition(lastRoll, effectiveExplode.cond, true) && guard < 20) {
          lastRoll = rollDie(safeSides);
          const pushedVal =
            effectiveExplode.kind === 'penetrating' ? Math.max(1, lastRoll - 1) : lastRoll;
          items.push({
            value: pushedVal,
            kept: true,
            exploded: true,
          });
          explodedCount++;
          guard++;
        }
      }
    } else {
      items.push({
        value: val,
        kept: true,
        rerolledFrom: rerolledFrom.length ? rerolledFrom : undefined,
      });
    }
  }

  // Apply Keep / Drop selection cleanly using indices so duplicate faces work accurately
  const n = items.length;
  const indexed = items.map((item, idx) => ({ idx, val: item.value }));

  if (typeof mods.keepHighest === 'number') {
    const keepN = Math.min(n, Math.max(0, mods.keepHighest));
    const keepSet = new Set(
      [...indexed]
        .sort((a, b) => b.val - a.val || a.idx - b.idx)
        .slice(0, keepN)
        .map((x) => x.idx)
    );
    items.forEach((it, idx) => {
      it.kept = keepSet.has(idx);
    });
  } else if (typeof mods.keepLowest === 'number') {
    const keepN = Math.min(n, Math.max(0, mods.keepLowest));
    const keepSet = new Set(
      [...indexed]
        .sort((a, b) => a.val - b.val || a.idx - b.idx)
        .slice(0, keepN)
        .map((x) => x.idx)
    );
    items.forEach((it, idx) => {
      it.kept = keepSet.has(idx);
    });
  }

  if (typeof mods.dropLowest === 'number') {
    const currentlyKept = items
      .map((it, idx) => ({ idx, val: it.value, kept: it.kept }))
      .filter((x) => x.kept);
    const dropSet = new Set(
      [...currentlyKept]
        .sort((a, b) => a.val - b.val || a.idx - b.idx)
        .slice(0, mods.dropLowest)
        .map((x) => x.idx)
    );
    items.forEach((it, idx) => {
      if (dropSet.has(idx)) it.kept = false;
    });
  }

  if (typeof mods.dropHighest === 'number') {
    const currentlyKept = items
      .map((it, idx) => ({ idx, val: it.value, kept: it.kept }))
      .filter((x) => x.kept);
    const dropSet = new Set(
      [...currentlyKept]
        .sort((a, b) => b.val - a.val || a.idx - b.idx)
        .slice(0, mods.dropHighest)
        .map((x) => x.idx)
    );
    items.forEach((it, idx) => {
      if (dropSet.has(idx)) it.kept = false;
    });
  }

  // Optional sorting
  if (mods.sort === 'asc') {
    items.sort((a, b) => a.value - b.value);
  } else if (mods.sort === 'desc') {
    items.sort((a, b) => b.value - a.value);
  }

  const keptItems = items.filter((it) => it.kept);
  const keptValues = keptItems.map((it) => it.value);
  const allValues = items.map((it) => it.value);

  // Critical success / failure flags on kept dice
  let hasCrit = false;
  let hasFumble = false;
  for (const it of keptItems) {
    if (mods.critCond && matchesCondition(it.value, mods.critCond, true)) {
      it.isCrit = true;
      hasCrit = true;
    }
    if (mods.fumbleCond && matchesCondition(it.value, mods.fumbleCond, true)) {
      it.isFumble = true;
      hasFumble = true;
    }
  }

  // Success / Failure counting OR Matching OR Standard Sum
  const isSuccessPool = Boolean(mods.successCond || mods.failureCond);
  let successCount = 0;
  let failureCount = 0;
  let matchGroupsCount = 0;
  let total = 0;

  if (isSuccessPool) {
    for (const it of keptItems) {
      const succ = mods.successCond ? matchesCondition(it.value, mods.successCond, true) : false;
      const fail = mods.failureCond ? matchesCondition(it.value, mods.failureCond, true) : false;
      it.isSuccess = succ;
      it.isFailure = fail;
      if (succ) successCount += 1;
      if (fail) failureCount += 1;
    }
    total = successCount - failureCount;
  } else if (mods.match) {
    const freq = new Map<number, number>();
    for (const v of keptValues) {
      freq.set(v, (freq.get(v) || 0) + 1);
    }
    let matchedDice = 0;
    let matchedSum = 0;
    for (const [face, cnt] of freq.entries()) {
      if (cnt >= mods.match.minSize) {
        matchGroupsCount += 1;
        matchedDice += cnt;
        matchedSum += face * cnt;
      }
    }
    total = mods.match.kind === 'total' ? matchedSum : matchedDice;
  } else {
    total = keptValues.reduce((acc, v) => acc + v, 0);
  }

  // Build crisp display text
  const anyDropped = items.some((it) => !it.kept);
  const formattedDice = items
    .map((it) => {
      const base = `${it.value}${it.exploded ? '!' : ''}`;
      if (!it.kept) return `~${base}~`;
      if (it.isSuccess && !it.isFailure) return `${base}✓`;
      if (it.isFailure && !it.isSuccess) return `${base}✗`;
      return base;
    })
    .join(', ');

  let displayText = `[${formattedDice}]`;
  if (isSuccessPool) {
    if (mods.successCond && mods.failureCond) {
      displayText = `[${formattedDice}] (${successCount}✓ - ${failureCount}✗ = ${total})`;
    } else if (mods.successCond) {
      displayText = `[${formattedDice}] (${successCount} sucesso${successCount === 1 ? '' : 's'})`;
    } else {
      displayText = `[${formattedDice}] (${failureCount} falha${failureCount === 1 ? '' : 's'} = ${total})`;
    }
  } else if (mods.match) {
    displayText = `[${formattedDice}] (${matchGroupsCount} par${matchGroupsCount === 1 ? '' : 'es'} = ${total})`;
  } else if (anyDropped) {
    displayText = `[${allValues.join(', ')} → ${keptValues.join(', ')}]`;
  }

  return {
    total,
    items,
    keptValues,
    allValues,
    explodedCount,
    isSuccessPool,
    successCount,
    failureCount,
    matchGroupsCount,
    hasCrit,
    hasFumble,
    sides: safeSides,
    displayText,
  };
}

// -----------------------------------------------------------------------------
// Tokenizer & Recursive Descent AST Evaluator (Zero eval / Zero Function)
// -----------------------------------------------------------------------------
type ExprToken =
  | { type: 'num'; val: number; raw: string }
  | { type: 'die'; count: number; sides: number; modStr: string; raw: string }
  | { type: 'op'; val: '+' | '-' | '*' | '/' | '%' | '**' }
  | { type: 'cmp'; val: '>' | '<' | '>=' | '<=' | '=' | '!=' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'lbrace' }
  | { type: 'rbrace'; modStr: string }
  | { type: 'comma' }
  | { type: 'ident'; val: string }
  | { type: 'label'; text: string };

const DIE_MODIFIER_REGEX =
  /^(?:(?:!!|!p|!|cs|cf|ro|r|f)(?:(?:>=|<=|>|<|=)?\d+)?|(?:kh|kl|dh|dl|k|d|mt|m)\d*|(?:sa|sd|s)|(?:>=|<=|>|<|=)\d+)/i;

function consumeDieModifiers(src: string, startIdx: number): { modStr: string; nextIdx: number } {
  let idx = startIdx;
  let modStr = '';
  while (idx < src.length) {
    // Stop immediately on whitespace — spaces terminate die modifiers so `d20 > 10` is a comparison!
    if (/\s/.test(src[idx])) break;
    const match = src.slice(idx).match(DIE_MODIFIER_REGEX);
    if (!match || match[0].length === 0) break;
    modStr += match[0];
    idx += match[0].length;
  }
  return { modStr, nextIdx: idx };
}

function tokenizeFormula(src: string): ExprToken[] | null {
  const tokens: ExprToken[] = [];
  let i = 0;

  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Inline label `[Fogo]` or `[Ataque]`
    if (ch === '[') {
      const end = src.indexOf(']', i + 1);
      if (end !== -1) {
        const text = src.slice(i + 1, end).trim();
        if (text) tokens.push({ type: 'label', text });
        i = end + 1;
        continue;
      }
      return null;
    }

    // Dice expression: `4d6k3`, `d20`, `5d10>7f<3`, `1d8!`
    const dieHead = src.slice(i).match(/^(\d*)d(\d+)/i);
    if (dieHead) {
      const count = dieHead[1] ? Number(dieHead[1]) : 1;
      const sides = Number(dieHead[2]);
      const afterHead = i + dieHead[0].length;
      const { modStr, nextIdx } = consumeDieModifiers(src, afterHead);
      tokens.push({
        type: 'die',
        count,
        sides,
        modStr,
        raw: src.slice(i, nextIdx),
      });
      i = nextIdx;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let numStr = '';
      while (i < src.length && /[0-9.]/.test(src[i])) {
        numStr += src[i++];
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) return null;
      tokens.push({ type: 'num', val, raw: numStr });
      continue;
    }

    // Identifiers (functions: floor, ceil, round, abs, min, max, if)
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) {
        id += src[i++];
      }
      tokens.push({ type: 'ident', val: id.toLowerCase() });
      continue;
    }

    // Two-character operators
    const two = src.slice(i, i + 2);
    if (two === '**') {
      tokens.push({ type: 'op', val: '**' });
      i += 2;
      continue;
    }
    if (two === '>=' || two === '<=' || two === '!=' || two === '==') {
      tokens.push({ type: 'cmp', val: two === '==' ? '=' : (two as '>=' | '<=' | '!=') });
      i += 2;
      continue;
    }

    // Single-character operators
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%') {
      tokens.push({ type: 'op', val: ch });
      i += 1;
      continue;
    }
    if (ch === '>' || ch === '<' || ch === '=') {
      tokens.push({ type: 'cmp', val: ch });
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === '{') {
      tokens.push({ type: 'lbrace' });
      i += 1;
      continue;
    }
    if (ch === '}') {
      i += 1;
      const { modStr, nextIdx } = consumeDieModifiers(src, i);
      tokens.push({ type: 'rbrace', modStr });
      i = nextIdx;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i += 1;
      continue;
    }

    return null;
  }

  return tokens;
}

type AstNode =
  | { kind: 'num'; val: number; label?: string }
  | { kind: 'die'; count: number; sides: number; modStr: string; raw: string; label?: string }
  | { kind: 'unary'; op: '+' | '-'; arg: AstNode }
  | { kind: 'bin'; op: '+' | '-' | '*' | '/' | '%' | '**'; left: AstNode; right: AstNode }
  | { kind: 'cmp'; op: '>' | '<' | '>=' | '<=' | '=' | '!='; left: AstNode; right: AstNode }
  | { kind: 'call'; fn: string; args: AstNode[]; label?: string }
  | { kind: 'group'; items: AstNode[]; modStr: string; label?: string };

function parseFormulaAst(tokens: ExprToken[]): AstNode | null {
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const consumeOptionalLabel = (): string | undefined => {
    const t = peek();
    if (t?.type === 'label') {
      consume();
      return t.text;
    }
    return undefined;
  };

  const parseComparison = (): AstNode => {
    let left = parseAdditive();
    while (peek()?.type === 'cmp') {
      const op = (consume() as { type: 'cmp'; val: '>' | '<' | '>=' | '<=' | '=' | '!=' }).val;
      const right = parseAdditive();
      left = { kind: 'cmp', op, left, right };
    }
    return left;
  };

  const parseAdditive = (): AstNode => {
    let left = parseMultiplicative();
    while (
      peek()?.type === 'op' &&
      ((peek() as { val: string }).val === '+' || (peek() as { val: string }).val === '-')
    ) {
      const op = (consume() as { type: 'op'; val: '+' | '-' }).val;
      const right = parseMultiplicative();
      left = { kind: 'bin', op, left, right };
    }
    return left;
  };

  const parseMultiplicative = (): AstNode => {
    let left = parsePower();
    while (
      peek()?.type === 'op' &&
      ((peek() as { val: string }).val === '*' ||
        (peek() as { val: string }).val === '/' ||
        (peek() as { val: string }).val === '%')
    ) {
      const op = (consume() as { type: 'op'; val: '*' | '/' | '%' }).val;
      const right = parsePower();
      left = { kind: 'bin', op, left, right };
    }
    return left;
  };

  const parsePower = (): AstNode => {
    const base = parseUnary();
    if (peek()?.type === 'op' && (peek() as { val: string }).val === '**') {
      consume();
      const exp = parsePower(); // right-associative
      return { kind: 'bin', op: '**', left: base, right: exp };
    }
    return base;
  };

  const parseUnary = (): AstNode => {
    const t = peek();
    if (t?.type === 'op' && (t.val === '+' || t.val === '-')) {
      consume();
      return { kind: 'unary', op: t.val, arg: parseUnary() };
    }
    return parsePrimary();
  };

  const parsePrimary = (): AstNode => {
    const t = peek();
    if (!t) throw new Error('Unexpected end of expression');

    if (t.type === 'num') {
      consume();
      const label = consumeOptionalLabel();
      return { kind: 'num', val: t.val, label };
    }

    if (t.type === 'die') {
      consume();
      const label = consumeOptionalLabel();
      return {
        kind: 'die',
        count: t.count,
        sides: t.sides,
        modStr: t.modStr,
        raw: t.raw,
        label,
      };
    }

    if (t.type === 'lparen') {
      consume();
      const inner = parseComparison();
      if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis');
      consume();
      consumeOptionalLabel();
      return inner;
    }

    if (t.type === 'lbrace') {
      consume();
      const items: AstNode[] = [];
      if (peek()?.type !== 'rbrace') {
        items.push(parseComparison());
        while (peek()?.type === 'comma') {
          consume();
          items.push(parseComparison());
        }
      }
      const closing = peek();
      if (closing?.type !== 'rbrace') throw new Error('Missing closing brace');
      consume();
      const label = consumeOptionalLabel();
      return { kind: 'group', items, modStr: closing.modStr, label };
    }

    if (t.type === 'ident') {
      consume();
      if (peek()?.type !== 'lparen') throw new Error(`Unknown identifier: ${t.val}`);
      consume();
      const args: AstNode[] = [];
      if (peek()?.type !== 'rparen') {
        args.push(parseComparison());
        while (peek()?.type === 'comma') {
          consume();
          args.push(parseComparison());
        }
      }
      if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis in call');
      consume();
      const label = consumeOptionalLabel();
      return { kind: 'call', fn: t.val, args, label };
    }

    throw new Error('Unexpected token');
  };

  try {
    const ast = parseComparison();
    // Skip any trailing standalone label
    while (peek()?.type === 'label') consume();
    if (pos < tokens.length) return null;
    return ast;
  } catch {
    return null;
  }
}

// -----------------------------------------------------------------------------
// Inline Critical / Fumble / Multiplier Directives (e.g. `crit:19`, `x3`)
// -----------------------------------------------------------------------------
function parseInlineRollDirectives(input: string): {
  cleaned: string;
  inlineCritMin?: number;
  inlineFumbleMax?: number;
  inlineCritMultiplier?: number;
} {
  let cleaned = input;
  let inlineCritMin: number | undefined;
  let inlineFumbleMax: number | undefined;
  let inlineCritMultiplier: number | undefined;

  cleaned = cleaned.replace(/(?:^|\s)crit\s*(?:>=|:|=)?\s*(\d{1,3})\b/gi, (_m, n) => {
    const val = Number(n);
    if (Number.isFinite(val) && val >= 1 && val <= 100) inlineCritMin = val;
    return ' ';
  });

  cleaned = cleaned.replace(/(?:^|\s)(?:fumble|falha)\s*(?:<=|:|=)?\s*(\d{1,3})\b/gi, (_m, n) => {
    const val = Number(n);
    if (Number.isFinite(val) && val >= 1 && val <= 100) inlineFumbleMax = val;
    return ' ';
  });

  cleaned = cleaned.replace(/(?:\s|^)\/?x([234])\b/gi, (_m, n) => {
    const val = Number(n);
    if (Number.isFinite(val) && val >= 2 && val <= 4) inlineCritMultiplier = val;
    return ' ';
  });

  return {
    cleaned: cleaned.replace(/\s+/g, ' ').trim(),
    inlineCritMin,
    inlineFumbleMax,
    inlineCritMultiplier,
  };
}

export function isDiceFormula(input: string): boolean {
  const clean = input.trim().toLowerCase();
  if (!clean) return false;
  if (clean.startsWith('/r ') || clean.startsWith('/roll ')) return true;
  if (/^(?:floor|ceil|round|abs|min|max|if)\s*\(/i.test(clean)) return true;
  if (clean.includes('@{')) return true;
  if (/^\{[^}]*,[^}]*\}/.test(clean)) return true;
  if (clean.includes('{') && /\bd\d+|\d+d\d+/i.test(clean)) return true;
  return /^(?:[+-]|\()?\s*\d*d\d+/i.test(clean);
}

// -----------------------------------------------------------------------------
// Plain-Language Modifier Explainer & Live Bonus Preview (For Lay GMs & Players)
// -----------------------------------------------------------------------------
export function explainFormulaInPortuguese(formula: string): string[] {
  const notes: string[] = [];
  const clean = formula.trim();
  if (!clean) return notes;

  const dieMatches = clean.match(/\d*d\d+[^\s+\-*/%(),[\]]*/gi) || [];
  for (const token of dieMatches) {
    const head = token.match(/^(\d*)d(\d+)(.*)$/i);
    if (!head) continue;
    const sides = Number(head[2]);
    const modStr = head[3] || '';
    if (!modStr) continue;
    const mods = parseDieModifierString(modStr, sides);

    if (mods.keepHighest) {
      notes.push(
        mods.keepHighest === 1
          ? 'Mantém o maior dado'
          : `Mantém os ${mods.keepHighest} maiores dados`
      );
    }
    if (mods.keepLowest) {
      notes.push(
        mods.keepLowest === 1
          ? 'Mantém o menor dado'
          : `Mantém os ${mods.keepLowest} menores dados`
      );
    }
    if (mods.dropLowest) {
      notes.push(
        mods.dropLowest === 1
          ? 'Descarta o menor dado'
          : `Descarta os ${mods.dropLowest} menores dados`
      );
    }
    if (mods.dropHighest) {
      notes.push(
        mods.dropHighest === 1
          ? 'Descarta o maior dado'
          : `Descarta os ${mods.dropHighest} maiores dados`
      );
    }
    if (mods.successCond) {
      const c = mods.successCond;
      if (c.op === '>' || c.op === '>=') notes.push(`Conta sucessos (${c.value}+)`);
      else if (c.op === '<' || c.op === '<=') notes.push(`Conta sucessos (${c.value} ou menos)`);
      else notes.push(`Conta sucessos (= ${c.value})`);
    }
    if (mods.failureCond) {
      const c = mods.failureCond;
      if (c.op === '<' || c.op === '<=') notes.push(`Subtrai falhas (${c.value} ou menos)`);
      else if (c.op === '>' || c.op === '>=') notes.push(`Subtrai falhas (${c.value}+)`);
      else notes.push(`Subtrai falhas (= ${c.value})`);
    }
    if (mods.explode) {
      if (mods.explode.kind === 'compound') notes.push('Explosão composta (soma no mesmo dado)');
      else if (mods.explode.kind === 'penetrating') notes.push('Explosão penetrante (-1 por extra)');
      else notes.push(`Explode no ${mods.explode.cond.value}`);
    }
    if (mods.reroll) {
      notes.push(
        mods.reroll.once
          ? `Rerrola 1x se cair ${mods.reroll.cond.value}`
          : `Rerrola sempre que cair ${mods.reroll.cond.value}`
      );
    }
    if (mods.critCond) {
      notes.push(`Crítico em ${mods.critCond.op === '=' ? '' : mods.critCond.op}${mods.critCond.value}`);
    }
    if (mods.fumbleCond) {
      notes.push(`Falha crítica em ${mods.fumbleCond.op === '=' ? '' : mods.fumbleCond.op}${mods.fumbleCond.value}`);
    }
    if (mods.match) {
      notes.push(
        mods.match.kind === 'total'
          ? `Soma dados repetidos (${mods.match.minSize}+ iguais)`
          : `Conta dados repetidos (${mods.match.minSize}+ iguais)`
      );
    }
    if (mods.sort) {
      notes.push(mods.sort === 'desc' ? 'Ordena do maior ao menor' : 'Ordena do menor ao maior');
    }
  }

  if (/\bif\s*\(/i.test(clean)) notes.push('Condicional: escolhe o resultado conforme a condição');
  if (/\bfloor\s*\(/i.test(clean)) notes.push('Arredonda para baixo');
  if (/\bceil\s*\(/i.test(clean)) notes.push('Arredonda para cima');
  if (/\bround\s*\(/i.test(clean)) notes.push('Arredonda para o inteiro mais próximo');
  if (/\bmax\s*\(/i.test(clean)) notes.push('Escolhe o maior valor');
  if (/\bmin\s*\(/i.test(clean)) notes.push('Escolhe o menor valor');
  if (/\{[^}]*,[^}]*\}/i.test(clean)) notes.push('Rolagem em grupo');

  return Array.from(new Set(notes));
}

/**
 * Previews resolved variables, summed flat bonus (e.g. `1d20 + 6`), and plain-Portuguese
 * explanations BEFORE the user clicks Roll.
 */
export function previewFormulaBonus(
  rawFormula: string,
  blocks: SheetBlock[] = []
): FormulaBonusPreview {
  const trimmed = rawFormula.trim().replace(/^\/(roll|r)\s+/i, '');
  if (!trimmed) {
    return {
      rawFormula: '',
      resolvedFormula: '',
      simplifiedFormula: '',
      variables: [],
      flatBonusTotal: 0,
      hasDice: false,
      isValid: false,
      plainExplanation: [],
    };
  }

  const { cleaned } = parseInlineRollDirectives(trimmed);
  const { resolved, namedRefs } = resolveSheetFormulaWithNotes(cleaned, blocks);
  const tokens = tokenizeFormula(resolved);
  const ast = tokens ? parseFormulaAst(tokens) : null;
  const hasDice = /\d*d\d+/i.test(resolved);

  // Extract top-level additive constant bonus and dice terms when expression is additive
  let flatBonusTotal = 0;
  const nonConstTerms: Array<{ sign: 1 | -1; text: string }> = [];
  let canSimplifyAdditive = Boolean(ast);

  const collectAdditive = (node: AstNode, sign: 1 | -1): void => {
    if (!canSimplifyAdditive) return;
    if (node.kind === 'bin' && (node.op === '+' || node.op === '-')) {
      collectAdditive(node.left, sign);
      collectAdditive(node.right, node.op === '-' ? ((sign * -1) as 1 | -1) : sign);
      return;
    }
    if (node.kind === 'unary') {
      collectAdditive(node.arg, node.op === '-' ? ((sign * -1) as 1 | -1) : sign);
      return;
    }
    if (node.kind === 'num') {
      flatBonusTotal += sign * node.val;
      return;
    }
    if (node.kind === 'die') {
      nonConstTerms.push({ sign, text: node.raw });
      return;
    }
    // Complex term (function, *, /, comparison, grouped roll)
    canSimplifyAdditive = false;
  };

  if (ast) {
    collectAdditive(ast, 1);
  }

  let simplifiedFormula = resolved;
  if (canSimplifyAdditive && nonConstTerms.length > 0) {
    const pieces = nonConstTerms.map((t, idx) =>
      idx === 0
        ? t.sign < 0
          ? `-${t.text}`
          : t.text
        : `${t.sign < 0 ? ' - ' : ' + '}${t.text}`
    );
    if (flatBonusTotal > 0) pieces.push(` + ${flatBonusTotal}`);
    else if (flatBonusTotal < 0) pieces.push(` - ${Math.abs(flatBonusTotal)}`);
    simplifiedFormula = pieces.join('');
  } else if (canSimplifyAdditive && nonConstTerms.length === 0) {
    simplifiedFormula = String(flatBonusTotal);
  } else if (namedRefs.length > 0) {
    flatBonusTotal = namedRefs.reduce((acc, r) => acc + r.value, 0);
  }

  return {
    rawFormula: trimmed,
    resolvedFormula: resolved,
    simplifiedFormula,
    variables: namedRefs,
    flatBonusTotal,
    hasDice,
    isValid: Boolean(ast),
    plainExplanation: explainFormulaInPortuguese(trimmed),
  };
}

// -----------------------------------------------------------------------------
// Main Evaluation Entry Point
// -----------------------------------------------------------------------------
export function evaluateDiceFormula(
  rawInput: string,
  options: {
    blocks?: SheetBlock[];
    rowVars?: Record<string, string | number>;
    mode?: RollMode;
    forceExplode?: boolean;
    critMin?: number;
    critMultiplier?: number;
    fumbleMax?: number;
    extraBonus?: number;
  } = {}
): DiceEvaluation {
  const trimmed = rawInput.trim().replace(/^\/(roll|r)\s+/i, '');
  const { cleaned, inlineCritMin, inlineFumbleMax, inlineCritMultiplier } =
    parseInlineRollDirectives(trimmed);

  const extraBonus = Number(options.extraBonus || 0);
  const formulaWithBonus =
    extraBonus !== 0
      ? `${cleaned} ${extraBonus > 0 ? `+ ${extraBonus}` : `- ${Math.abs(extraBonus)}`}`
      : cleaned;

  const { resolved, namedRefs } = resolveSheetFormulaWithNotes(
    formulaWithBonus,
    options.blocks || [],
    options.rowVars ? { rowVars: options.rowVars } : undefined
  );

  const effectiveCritMin = inlineCritMin ?? options.critMin;
  const effectiveFumbleMax = inlineFumbleMax ?? options.fumbleMax;
  const effectiveCritMult = inlineCritMultiplier ?? options.critMultiplier;

  // 1. Special Call of Cthulhu / Percentile d100 target check: e.g. `1d100<=65`, `1d100 <= 25 + 10`, `1d100 <= 10 * 2 + 5`
  const d100ExprMatch = resolved.trim().match(/^(\d*)d100\s*(<=|<)\s*(.+)$/i);
  const d100RhsVal =
    d100ExprMatch && (!d100ExprMatch[1] || Number(d100ExprMatch[1]) === 1)
      ? evaluateDerivedFormula(d100ExprMatch[3].trim(), options.blocks || [])
      : null;
  if (d100ExprMatch && d100RhsVal !== null && Number.isFinite(d100RhsVal)) {
    const d100Match = [d100ExprMatch[0], d100ExprMatch[1], d100ExprMatch[2], String(d100RhsVal)];
    const target = Math.max(1, Math.round(d100RhsVal));
    const strictLess = d100Match[2] === '<';
    let roll = rollDie(100);
    let modeNote = '';

    if (options.mode === 'advantage' || options.mode === 'disadvantage') {
      const alt = rollDie(100);
      const chosen =
        options.mode === 'advantage' ? Math.min(roll, alt) : Math.max(roll, alt);
      modeNote = `${options.mode === 'advantage' ? 'Vantagem' : 'Desvantagem'} [${roll}, ${alt}] -> `;
      roll = chosen;
    }

    const passed = strictLess ? roll < target : roll <= target;
    const critLimit =
      typeof effectiveCritMin === 'number' && effectiveCritMin >= 1 && effectiveCritMin <= 20
        ? effectiveCritMin
        : 1;
    const fumbleLimit =
      typeof effectiveFumbleMax === 'number' && effectiveFumbleMax >= 90
        ? effectiveFumbleMax
        : target < 50
          ? 96
          : 100;

    let outcome: RollOutcome = passed ? 'success' : 'failure';
    let label = passed ? 'Sucesso' : 'Falha';

    if (roll <= critLimit) {
      outcome = 'crit';
      label = `CRÍTICO (Natural ${roll})`;
    } else if (roll >= fumbleLimit) {
      outcome = 'fumble';
      label = `FALHA CRÍTICA (Natural ${roll})`;
    } else if (passed && roll <= Math.max(1, Math.floor(target / 5))) {
      outcome = 'crit';
      label = 'Sucesso Extremo';
    } else if (passed && roll <= Math.max(1, Math.floor(target / 2))) {
      outcome = 'success';
      label = 'Sucesso Bom';
    }

    return {
      formula: trimmed.slice(0, 120),
      resolvedFormula: resolved.slice(0, 120),
      total: roll,
      naturalTotal: roll,
      naturalRolls: [roll],
      modifierTotal: 0,
      critThreshold: critLimit,
      fumbleThreshold: fumbleLimit,
      summary: `Natural ${roll} / Alvo ${target} · ${label}`.slice(0, 240),
      breakdown: `${modeNote}Dado d100 = [${roll}] vs ${d100Match[2]} ${target}`.slice(0, 400),
      outcome,
    };
  }

  // 1b. Roll-under d10 target check (e.g. Cyberpunk RED Death Save `1d10 < 5` or `1d10 <= 4`)
  const d10UnderMatch = resolved.trim().match(/^(\d*)d10\s*(<=|<)\s*(.+)$/i);
  const d10RhsVal =
    d10UnderMatch && (!d10UnderMatch[1] || Number(d10UnderMatch[1]) === 1)
      ? evaluateDerivedFormula(d10UnderMatch[3].trim(), options.blocks || [])
      : null;
  if (d10UnderMatch && d10RhsVal !== null && Number.isFinite(d10RhsVal)) {
    const target = Math.round(d10RhsVal);
    const strictLess = d10UnderMatch[2] === '<';
    const roll = rollDie(10);
    const passed = roll !== 10 && (strictLess ? roll < target : roll <= target);
    const outcome: RollOutcome = roll === 10 ? 'fumble' : passed ? 'success' : 'failure';
    const label =
      roll === 10
        ? 'FALHA CRÍTICA (Natural 10)'
        : passed
          ? 'Sucesso (Sobreviveu)'
          : 'Falha';

    return {
      formula: trimmed.slice(0, 120),
      resolvedFormula: resolved.slice(0, 120),
      total: roll,
      naturalTotal: roll,
      naturalRolls: [roll],
      modifierTotal: 0,
      summary: `Natural ${roll} vs ${d10UnderMatch[2]} ${target} · ${label}`.slice(0, 240),
      breakdown: `Dado d10 = [${roll}] vs ${d10UnderMatch[2]} ${target}`.slice(0, 400),
      outcome,
    };
  }

  // 2. Apply Advantage / Disadvantage shorthand for `1d20` or `d20` (and handle 0d20kh1 -> 2d20kl1)
  let exprStr = resolved.replace(/^(0|-\d+)d20kh1/i, '2d20kl1');
  if (
    (options.mode === 'advantage' || options.mode === 'disadvantage') &&
    /^1?d20(?![a-z0-9!><=])/i.test(exprStr.trim())
  ) {
    exprStr = exprStr.replace(
      /^(\s*)1?d20/i,
      `$1${options.mode === 'advantage' ? '2d20kh1' : '2d20kl1'}`
    );
  }

  const tokens = tokenizeFormula(exprStr);
  const ast = tokens ? parseFormulaAst(tokens) : null;

  if (!ast) {
    return {
      formula: trimmed.slice(0, 120),
      resolvedFormula: resolved.slice(0, 120),
      total: 0,
      summary: trimmed.slice(0, 240),
      breakdown: '',
      outcome: 'chat',
    };
  }

  // Track telemetry while evaluating AST
  const naturalRolls: number[] = [];
  let diceTermsCount = 0;
  let naturalSum = 0;
  let explodedTotal = 0;
  let anySuccessPool = false;
  let totalPoolSuccesses = 0;
  let totalPoolFailures = 0;
  let onlyFailuresPool = false;
  let explicitCritHit = false;
  let explicitFumbleHit = false;
  let primaryDieSides: number | null = null;
  let primaryNaturalSingle: number | null = null;
  let primaryD20Natural: number | null = null;

  const evalNode = (node: AstNode): { val: number; text: string } => {
    switch (node.kind) {
      case 'num': {
        const tag = node.label ? ` [${node.label}]` : '';
        return { val: node.val, text: `${node.val}${tag}` };
      }

      case 'die': {
        const mods = parseDieModifierString(node.modStr, node.sides);
        const res = executeDiceRollTerm(node.count, node.sides, mods, Boolean(options.forceExplode));
        diceTermsCount += 1;
        naturalSum += res.total;
        naturalRolls.push(...res.keptValues);
        explodedTotal += res.explodedCount;
        if (res.hasCrit) explicitCritHit = true;
        if (res.hasFumble) explicitFumbleHit = true;

        if (res.isSuccessPool) {
          anySuccessPool = true;
          totalPoolSuccesses += res.successCount;
          totalPoolFailures += res.failureCount;
          if (!mods.successCond && mods.failureCond) {
            onlyFailuresPool = true;
          }
        }

        if (primaryDieSides === null) {
          primaryDieSides = res.sides;
          if (res.keptValues.length === 1 && !res.isSuccessPool) {
            primaryNaturalSingle = res.keptValues[0];
          }
        }
        if (
          res.sides === 20 &&
          res.keptValues.length === 1 &&
          !res.isSuccessPool &&
          primaryD20Natural === null
        ) {
          primaryD20Natural = res.keptValues[0];
        }

        const tag = node.label ? ` [${node.label}]` : '';
        return { val: res.total, text: `${res.displayText}${tag}` };
      }

      case 'unary': {
        const inner = evalNode(node.arg);
        if (node.op === '-') {
          return { val: -inner.val, text: `-(${inner.text})` };
        }
        return inner;
      }

      case 'bin': {
        const l = evalNode(node.left);
        const r = evalNode(node.right);
        let val = 0;
        switch (node.op) {
          case '+':
            val = l.val + r.val;
            break;
          case '-':
            val = l.val - r.val;
            break;
          case '*':
            val = l.val * r.val;
            break;
          case '/':
            val = r.val === 0 ? 0 : l.val / r.val;
            break;
          case '%':
            val = r.val === 0 ? 0 : l.val % r.val;
            break;
          case '**':
            val = Math.pow(l.val, r.val);
            break;
        }
        const safeVal = Number.isFinite(val) ? val : 0;
        return { val: safeVal, text: `${l.text} ${node.op} ${r.text}` };
      }

      case 'cmp': {
        const l = evalNode(node.left);
        const r = evalNode(node.right);
        let passed = false;
        switch (node.op) {
          case '>':
            passed = l.val > r.val;
            break;
          case '<':
            passed = l.val < r.val;
            break;
          case '>=':
            passed = l.val >= r.val;
            break;
          case '<=':
            passed = l.val <= r.val;
            break;
          case '=':
            passed = l.val === r.val;
            break;
          case '!=':
            passed = l.val !== r.val;
            break;
        }
        return {
          val: passed ? 1 : 0,
          text: `(${l.text} ${node.op} ${r.text} → ${passed ? 'Sim' : 'Não'})`,
        };
      }

      case 'group': {
        const evaluated = node.items.map((it) => evalNode(it));
        const mods = parseDieModifierString(node.modStr, 100);
        const keptMask = evaluated.map(() => true);
        const indexed = evaluated.map((ev, idx) => ({ idx, val: ev.val }));

        if (typeof mods.keepHighest === 'number') {
          const keepSet = new Set(
            [...indexed]
              .sort((a, b) => b.val - a.val || a.idx - b.idx)
              .slice(0, mods.keepHighest)
              .map((x) => x.idx)
          );
          keptMask.forEach((_, idx) => (keptMask[idx] = keepSet.has(idx)));
        } else if (typeof mods.keepLowest === 'number') {
          const keepSet = new Set(
            [...indexed]
              .sort((a, b) => a.val - b.val || a.idx - b.idx)
              .slice(0, mods.keepLowest)
              .map((x) => x.idx)
          );
          keptMask.forEach((_, idx) => (keptMask[idx] = keepSet.has(idx)));
        }
        if (typeof mods.dropLowest === 'number') {
          const active = indexed.filter((x) => keptMask[x.idx]);
          const dropSet = new Set(
            [...active]
              .sort((a, b) => a.val - b.val || a.idx - b.idx)
              .slice(0, mods.dropLowest)
              .map((x) => x.idx)
          );
          dropSet.forEach((idx) => (keptMask[idx] = false));
        }
        if (typeof mods.dropHighest === 'number') {
          const active = indexed.filter((x) => keptMask[x.idx]);
          const dropSet = new Set(
            [...active]
              .sort((a, b) => b.val - a.val || a.idx - b.idx)
              .slice(0, mods.dropHighest)
              .map((x) => x.idx)
          );
          dropSet.forEach((idx) => (keptMask[idx] = false));
        }

        const totalVal = evaluated.reduce((acc, ev, idx) => (keptMask[idx] ? acc + ev.val : acc), 0);
        const parts = evaluated.map((ev, idx) => (keptMask[idx] ? `${ev.val}` : `~${ev.val}~`));
        const tag = node.label ? ` [${node.label}]` : '';
        return { val: totalVal, text: `{${parts.join(', ')}}${tag}` };
      }

      case 'call': {
        const fn = node.fn;
        // LAZY evaluation for `if(condition, thenExpr, elseExpr)` so unchosen branch dice are NOT rolled!
        if (fn === 'if') {
          if (node.args.length < 2) return { val: 0, text: 'if(0)' };
          const cond = evalNode(node.args[0]);
          const truthy = cond.val !== 0;
          if (truthy) {
            const chosen = evalNode(node.args[1]);
            return { val: chosen.val, text: `if(${cond.text} ⇒ ${chosen.text})` };
          }
          if (node.args[2]) {
            const chosen = evalNode(node.args[2]);
            return { val: chosen.val, text: `if(${cond.text} ⇒ ${chosen.text})` };
          }
          return { val: 0, text: `if(${cond.text} ⇒ 0)` };
        }

        const evalArgs = node.args.map((a) => evalNode(a));
        const nums = evalArgs.map((a) => a.val);
        const argsText = evalArgs.map((a) => a.text).join(', ');
        let val = 0;

        switch (fn) {
          case 'floor':
            val = Math.floor(nums[0] ?? 0);
            break;
          case 'ceil':
            val = Math.ceil(nums[0] ?? 0);
            break;
          case 'round':
            val = Math.round(nums[0] ?? 0);
            break;
          case 'abs':
            val = Math.abs(nums[0] ?? 0);
            break;
          case 'min':
            val = nums.length ? Math.min(...nums) : 0;
            break;
          case 'max':
            val = nums.length ? Math.max(...nums) : 0;
            break;
          default:
            val = nums[0] ?? 0;
            break;
        }
        const tag = node.label ? ` [${node.label}]` : '';
        return { val, text: `${fn}(${argsText})${tag}` };
      }
    }
  };

  const evaluated = evalNode(ast);
  const rawTotal = Number.isFinite(evaluated.val) ? evaluated.val : 0;
  const total = Number.isInteger(rawTotal) ? rawTotal : Number(rawTotal.toFixed(2));

  // Determine outcome (crit / fumble / success / failure / normal)
  let outcome: RollOutcome = 'normal';
  let appliedCritMin: number | undefined;
  let appliedFumbleMax: number | undefined;

  if (explicitCritHit) {
    outcome = 'crit';
  } else if (explicitFumbleHit) {
    outcome = 'fumble';
  } else if (anySuccessPool) {
    if (total > 0) outcome = 'success';
    else if (total < 0) outcome = 'fumble';
    else outcome = 'failure';
  } else if (explodedTotal > 0) {
    outcome = 'crit';
  }

  if (!anySuccessPool && !explicitCritHit && !explicitFumbleHit) {
    if (primaryD20Natural !== null) {
      appliedCritMin =
        typeof effectiveCritMin === 'number' && effectiveCritMin >= 2 && effectiveCritMin <= 20
          ? effectiveCritMin
          : 20;
      appliedFumbleMax =
        typeof effectiveFumbleMax === 'number' &&
        effectiveFumbleMax >= 1 &&
        effectiveFumbleMax < appliedCritMin
          ? effectiveFumbleMax
          : 1;
      if (primaryD20Natural >= appliedCritMin) {
        outcome = 'crit';
      } else if (primaryD20Natural <= appliedFumbleMax) {
        outcome = 'fumble';
      }
    } else if (
      primaryNaturalSingle !== null &&
      primaryDieSides !== null &&
      typeof effectiveCritMin === 'number' &&
      effectiveCritMin <= primaryDieSides
    ) {
      appliedCritMin = effectiveCritMin;
      appliedFumbleMax = effectiveFumbleMax ?? 1;
      if (primaryNaturalSingle >= appliedCritMin) {
        outcome = 'crit';
      } else if (primaryNaturalSingle <= appliedFumbleMax) {
        outcome = 'fumble';
      }
    }
  }

  // Compute Natural vs Modifier breakdown for clear display
  const modifierTotal =
    diceTermsCount > 0 && !anySuccessPool ? Number((total - naturalSum).toFixed(2)) : 0;

  let summary = '';
  if (anySuccessPool) {
    if (onlyFailuresPool) {
      summary = `${totalPoolFailures} falha${totalPoolFailures === 1 ? '' : 's'} · Resultado ${total}`;
    } else if (totalPoolFailures > 0) {
      summary = `${totalPoolSuccesses} sucesso${totalPoolSuccesses === 1 ? '' : 's'} - ${totalPoolFailures} falha${totalPoolFailures === 1 ? '' : 's'} = ${total}`;
    } else {
      summary = `${total} sucesso${Math.abs(total) === 1 ? '' : 's'}`;
    }
    if (explodedTotal > 0) {
      summary += ` · ${explodedTotal} explosões`;
    }
  } else if (diceTermsCount > 0) {
    const natPart = `Natural ${naturalSum}`;
    const modPart =
      modifierTotal > 0
        ? ` + Bônus +${modifierTotal}`
        : modifierTotal < 0
          ? ` - Debuff ${Math.abs(modifierTotal)}`
          : '';
    const critRangeText =
      appliedCritMin !== undefined
        ? appliedCritMin < (primaryDieSides || 20)
          ? `${appliedCritMin}–${primaryDieSides || 20}`
          : `${appliedCritMin}`
        : '';
    const multText = effectiveCritMult && effectiveCritMult > 1 ? `/x${effectiveCritMult}` : '';
    const outcomeSuffix =
      outcome === 'crit'
        ? ` · CRÍTICO${critRangeText ? ` (${critRangeText}${multText})` : ''}`
        : outcome === 'fumble'
          ? ' · FALHA CRÍTICA'
          : '';
    summary = `${natPart}${modPart} = ${total}${outcomeSuffix}`;
  } else {
    summary = `Resultado = ${total}`;
  }

  const namedPart =
    namedRefs.length > 0
      ? ` · Ficha: ${namedRefs
          .map((r) => `${r.name} (${r.value >= 0 ? `+${r.value}` : r.value})`)
          .join(', ')}`
      : '';
  const extraPart =
    extraBonus !== 0
      ? ` · Mod. Manual (${extraBonus > 0 ? `+${extraBonus}` : extraBonus})`
      : '';
  const critRangeMeta =
    appliedCritMin !== undefined && (appliedCritMin !== 20 || effectiveCritMult)
      ? ` · Margem Crít: ${appliedCritMin}${effectiveCritMult && effectiveCritMult > 1 ? `/x${effectiveCritMult}` : ''}`
      : '';

  const breakdown = `${evaluated.text} = ${total}${namedPart}${extraPart}${critRangeMeta}`.slice(
    0,
    400
  );

  return {
    formula: trimmed.slice(0, 120),
    resolvedFormula: resolved.slice(0, 120),
    total,
    summary: summary.slice(0, 240),
    breakdown,
    outcome,
    naturalTotal: diceTermsCount > 0 ? naturalSum : total,
    naturalRolls,
    modifierTotal,
    critThreshold: appliedCritMin,
    fumbleThreshold: appliedFumbleMax,
    critMultiplier: effectiveCritMult,
  };
}
