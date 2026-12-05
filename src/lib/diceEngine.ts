import type { RollOutcome, SheetBlock } from '../types/vtt';
import { lookupSheetValue } from './sheetIntelligence';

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
    return `${countPart}d10>=6`;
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

  // Standard additive dice (1d20, 2d6, 1d12, 1d10, 1d8, 1d6, 1d4, etc.)
  const attr1Part = attr1 ? ` + {${attr1}}` : '';
  const attr2Part = attr2 ? ` + {${attr2}}` : '';
  return `${dice}${attr1Part}${attr2Part}${bonusPart}`;
}

export function resolveSheetFormulaWithNotes(
  formula: string,
  blocks: SheetBlock[] = []
): {
  resolved: string;
  namedRefs: Array<{ name: string; value: number }>;
} {
  if (!formula.includes('{')) {
    return { resolved: formula.trim(), namedRefs: [] };
  }

  const namedRefs: Array<{ name: string; value: number }> = [];
  const resolved = formula
    .replace(/\{([^}]+)\}/g, (_match, rawName: string) => {
      const found = lookupSheetValue(rawName, blocks);
      if (found) {
        namedRefs.push({ name: found.resolvedName, value: found.value });
        return String(found.value);
      }
      return '0';
    })
    .replace(/\+\s*-/g, '- ')
    .replace(/-\s*-/g, '+ ')
    .trim();

  return { resolved, namedRefs };
}

export function resolveSheetFormula(formula: string, blocks: SheetBlock[] = []): string {
  return resolveSheetFormulaWithNotes(formula, blocks).resolved;
}

function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

function rollDiceGroup(
  count: number,
  sides: number,
  options: { explode?: boolean; keepHighest?: number; keepLowest?: number } = {}
): { all: number[]; kept: number[]; exploded: number[] } {
  const safeCount = Math.min(Math.max(count, 1), 100);
  const safeSides = Math.min(Math.max(sides, 2), 1000);
  const all: number[] = [];
  const exploded: number[] = [];

  for (let i = 0; i < safeCount; i++) {
    let val = rollDie(safeSides);
    all.push(val);
    if (options.explode && safeSides > 1) {
      let guard = 0;
      while (val === safeSides && guard < 20) {
        val = rollDie(safeSides);
        all.push(val);
        exploded.push(val);
        guard++;
      }
    }
  }

  let kept = [...all];
  if (
    typeof options.keepHighest === 'number' &&
    options.keepHighest > 0 &&
    options.keepHighest < all.length
  ) {
    kept = [...all].sort((a, b) => b - a).slice(0, options.keepHighest);
  } else if (
    typeof options.keepLowest === 'number' &&
    options.keepLowest > 0 &&
    options.keepLowest < all.length
  ) {
    kept = [...all].sort((a, b) => a - b).slice(0, options.keepLowest);
  }

  return { all, kept, exploded };
}

/**
 * Extracts inline critical / fumble / multiplier modifiers like `crit:19`, `cs>=18`, `fumble:2`, `x3`.
 */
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

  cleaned = cleaned.replace(/\b(?:crit|cs)\s*(?:>=|:|=)?\s*(\d{1,3})\b/gi, (_m, n) => {
    const val = Number(n);
    if (Number.isFinite(val) && val >= 1 && val <= 100) inlineCritMin = val;
    return '';
  });

  cleaned = cleaned.replace(/\b(?:fumble|cf|falha)\s*(?:<=|:|=)?\s*(\d{1,3})\b/gi, (_m, n) => {
    const val = Number(n);
    if (Number.isFinite(val) && val >= 1 && val <= 100) inlineFumbleMax = val;
    return '';
  });

  cleaned = cleaned.replace(/(?:\s|^)\/?x([234])\b/gi, (_m, n) => {
    const val = Number(n);
    if (Number.isFinite(val) && val >= 2 && val <= 4) inlineCritMultiplier = val;
    return '';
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
  if (clean.startsWith('/r ') || clean.startsWith('/roll ')) return true;
  if (clean.includes('{') && clean.includes('d')) return true;
  return /^-?\d*d\d+/i.test(clean);
}

export function evaluateDiceFormula(
  rawInput: string,
  options: {
    blocks?: SheetBlock[];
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
    options.blocks || []
  );
  const compact = resolved.replace(/\s+/g, '');

  const effectiveCritMin = inlineCritMin ?? options.critMin;
  const effectiveFumbleMax = inlineFumbleMax ?? options.fumbleMax;
  const effectiveCritMult = inlineCritMultiplier ?? options.critMultiplier;

  // 1. Target d100 comparison: e.g. 1d100<=65 or d100<=40
  const d100Match = compact.match(/^(\d*)d100(<=|<)(-?\d+)$/i);
  if (d100Match) {
    const target = Math.max(1, Number(d100Match[3]));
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
      breakdown: `${modeNote}Dado d100 = [${roll}] vs <= ${target}`.slice(0, 400),
      outcome,
    };
  }

  // 2. Dice Pool (Vampire / Storyteller / Shadowrun): e.g. 6d10>=6 or 5d10!>=8
  const poolMatch = compact.match(/^(-?\d+)d(\d+)(!?)(>=|>)(\d+)$/i);
  if (poolMatch) {
    const rawCount = Number(poolMatch[1]);
    const count = Math.max(1, rawCount);
    const sides = Number(poolMatch[2]);
    const explode = Boolean(poolMatch[3]) || Boolean(options.forceExplode);
    const op = poolMatch[4];
    const threshold = Number(poolMatch[5]);

    const { all, exploded } = rollDiceGroup(count, sides, { explode });
    const successes = all.filter((v) =>
      op === '>=' ? v >= threshold : v > threshold
    ).length;
    const ones = all.filter((v) => v === 1).length;
    const critFloor = effectiveCritMin ?? sides;
    const crits = all.filter((v) => v >= critFloor).length;

    let outcome: RollOutcome = successes > 0 ? 'success' : 'failure';
    let note = `${successes} sucesso${successes === 1 ? '' : 's'}`;

    if (successes === 0 && ones > 0) {
      outcome = 'fumble';
      note = `Falha Crítica (${ones}x "1")`;
    } else if (crits >= 2 && successes > 0) {
      outcome = 'crit';
      note = `${successes} sucessos · CRÍTICO (${crits}x ${critFloor}+)`;
    }

    const explodeNote = exploded.length > 0 ? ` · ${exploded.length} explosões` : '';

    return {
      formula: trimmed.slice(0, 120),
      resolvedFormula: resolved.slice(0, 120),
      total: successes,
      naturalTotal: successes,
      naturalRolls: all,
      modifierTotal: 0,
      critThreshold: critFloor,
      summary: `${note}${explodeNote}`.slice(0, 240),
      breakdown: `Naturais [${all.join(', ')}] · Alvo ${op}${threshold}`.slice(0, 400),
      outcome,
    };
  }

  // 3. Standard additive/subtractive dice expression (with !, khN, klN, advantage/disadvantage)
  let expr = compact.replace(/^(0|-\d+)d20kh1/i, '2d20kl1');
  if (
    (options.mode === 'advantage' || options.mode === 'disadvantage') &&
    /^1?d20(?![a-z])/i.test(expr)
  ) {
    expr = expr.replace(/^1?d20/i, options.mode === 'advantage' ? '2d20kh1' : '2d20kl1');
  }

  const tokenRegex = /([+-]?)(\d*d\d+!?(?:k[hl]\d+)?|\d+)/gi;
  const parts: string[] = [];
  const naturalRolls: number[] = [];
  let naturalTotal = 0;
  let modifierTotal = 0;
  let total = 0;
  let outcome: RollOutcome = 'normal';
  let matchedAnything = false;
  let primaryD20Natural: number | null = null;
  let primaryDieSides: number | null = null;
  let primaryNaturalSingle: number | null = null;

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(expr)) !== null) {
    matchedAnything = true;
    const sign = match[1] === '-' ? -1 : 1;
    const token = match[2];

    const dieMatch = token.match(/^(\d*)d(\d+)(!?)(?:k([hl])(\d+))?$/i);
    if (dieMatch) {
      const parsedCount = dieMatch[1] ? Number(dieMatch[1]) : 1;
      const count = Math.max(1, parsedCount);
      const sides = Number(dieMatch[2]);
      const explode = Boolean(dieMatch[3]) || Boolean(options.forceExplode);
      const keepDir = dieMatch[4]?.toLowerCase();
      const keepCount = dieMatch[5] ? Number(dieMatch[5]) : undefined;

      const { all, kept, exploded } = rollDiceGroup(count, sides, {
        explode,
        keepHighest: keepDir === 'h' ? keepCount : undefined,
        keepLowest: keepDir === 'l' ? keepCount : undefined,
      });

      const subtotal = kept.reduce((acc, v) => acc + v, 0);
      total += sign * subtotal;
      naturalTotal += sign * subtotal;
      naturalRolls.push(...kept);

      if (primaryDieSides === null) {
        primaryDieSides = sides;
        if (kept.length === 1) {
          primaryNaturalSingle = kept[0];
        }
      }

      if (sides === 20 && kept.length === 1 && primaryD20Natural === null) {
        primaryD20Natural = kept[0];
      }

      if (exploded.length > 0 && outcome === 'normal') {
        outcome = 'crit';
      }

      const prefix = parts.length === 0 ? (sign < 0 ? '-' : '') : sign < 0 ? ' - ' : ' + ';
      const keepTag = keepDir ? (keepDir === 'h' ? ' Maior' : ' Menor') : '';
      const expTag = exploded.length > 0 ? '!' : '';
      const detail =
        kept.length !== all.length
          ? `Dado [${all.join(', ')} -> ${kept.join(', ')}]${keepTag}`
          : `Dado [${all.join(', ')}]${expTag}`;
      parts.push(`${prefix}${detail}`);
    } else {
      const num = Number(token);
      if (!Number.isNaN(num)) {
        total += sign * num;
        modifierTotal += sign * num;
        const prefix = parts.length === 0 ? (sign < 0 ? '-' : '') : sign < 0 ? ' - ' : ' + ';
        parts.push(`${prefix}${num}`);
      }
    }
  }

  if (!matchedAnything) {
    return {
      formula: trimmed.slice(0, 120),
      resolvedFormula: trimmed.slice(0, 120),
      total: 0,
      summary: trimmed.slice(0, 240),
      breakdown: '',
      outcome: 'chat',
    };
  }

  // Evaluate Critical / Fumble against custom or system thresholds
  let appliedCritMin: number | undefined;
  let appliedFumbleMax: number | undefined;

  if (primaryD20Natural !== null) {
    appliedCritMin =
      typeof effectiveCritMin === 'number' && effectiveCritMin >= 2 && effectiveCritMin <= 20
        ? effectiveCritMin
        : 20;
    appliedFumbleMax =
      typeof effectiveFumbleMax === 'number' && effectiveFumbleMax >= 1 && effectiveFumbleMax < appliedCritMin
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

  // Build crisp Natural + Bonus/Debuff = Total summary
  const natPart = `Natural ${naturalTotal}`;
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
        ? ` · FALHA CRÍTICA`
        : '';

  const summary = `${natPart}${modPart} = ${total}${outcomeSuffix}`.slice(0, 240);

  // Enrich breakdown with named sheet attributes + extra bonus + crit margin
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
  const marginPart =
    critRangeText && (appliedCritMin !== 20 || effectiveCritMult)
      ? ` · Margem Crít: ${critRangeText}${multText}`
      : '';

  const breakdown = `${parts.join('')} = ${total}${namedPart}${extraPart}${marginPart}`.slice(
    0,
    400
  );

  return {
    formula: trimmed.slice(0, 120),
    resolvedFormula: resolved.slice(0, 120),
    total,
    summary,
    breakdown,
    outcome,
    naturalTotal,
    naturalRolls,
    modifierTotal,
    critThreshold: appliedCritMin,
    fumbleThreshold: appliedFumbleMax,
    critMultiplier: effectiveCritMult,
  };
}
