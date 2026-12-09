/**
 * Checking the sums written in questions, hints, mark schemes and worked solutions: wherever a
 * line says "a × b = c" with only numbers, work out both sides and check they agree (allowing for
 * the rounding shown). And mark-scheme steps that, read with the next line, look like a false sum:
 * "M1 P(A ∩ B) = 0.8 × 0.1" then "A1 0.82" reads as 0.8 × 0.1 = 0.82, though 0.82 is P(A ∪ B).
 * Used by the question checks (validate.ts) over every question.
 */
import { parseExpr } from '../marking/parse';
import { evaluate, freeSyms } from '../core/expr';
import type { SchemeLine } from '../marking/types';
import { mathSegments } from './validate';

/** things that aren't "equals": approximations, inequalities, ± (two values), set membership… */
const NOT_EXACT = /\\approx|\\simeq|\\sim\b|\\pm|\\mp|\\le|\\ge|\\leq|\\geq|\\leqslant|\\geqslant|<|>|\\neq|\\ne\b|\\in\b|\\to\b|\\dots|\\ldots|\.\.\.|%|\\%|awrt|\\equiv|\\circ|°|\\sin|\\cos|\\tan|\\sec|\\cot|\\csc|\\cosec|\\arc|!|\\binom|\\mathrm\{C\}|C_|\\choose/;

/** split at a top-level separator (not inside brackets or braces) */
function splitTop(s: string, at: RegExp): string[] {
  const out: string[] = [];
  let depth = 0,
    from = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '{' || c === '[') depth++;
    else if (c === ')' || c === '}' || c === ']') depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      at.lastIndex = i;
      const m = at.exec(s);
      if (m && m.index === i) {
        out.push(s.slice(from, i));
        from = i + m[0].length;
        i = from - 1;
      }
    }
  }
  out.push(s.slice(from));
  return out;
}

const STATEMENT = /\\Rightarrow|\\implies|\\therefore|\\iff|\\qquad|\\quad|\\text\{[^}]*\}|;|\\\\|,\s/y;

/** the value of a side made only of numbers, or null */
export function numericValue(side: string): number | null {
  const s = side.trim();
  if (!s || !/\d/.test(s)) return null;
  try {
    const e = parseExpr(s);
    if (freeSyms(e).size) return null;
    const v = evaluate(e);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

/**
 * How far a written number may be from the value it stands for because it was rounded: half a unit
 * in its last decimal place, or for a whole number ending in zeros (7940, 2100) half a unit in its
 * last non-zero digit, as when an answer is given to 3 significant figures. Whole numbers otherwise
 * are taken as they are... except that a result may also be rounded to 3 s.f. (208 for 208.03).
 */
function roundingTolerance(side: string, isResult: boolean): number {
  const s = side.trim();
  const dp = /^-?\d*\.(\d+)$/.exec(s);
  if (dp) return 0.5 * 10 ** -dp[1].length;
  const whole = /^-?(\d+?)(0*)$/.exec(s);
  if (whole) {
    const zeros = whole[2].length;
    const sig = whole[1].length;
    // 3 significant figures: 208, 7940, 2100
    if (isResult && sig <= 3) return 0.5 * 10 ** zeros;
    return zeros ? 0.5 * 10 ** zeros : 0;
  }
  return 0;
}

/**
 * How much a sum's value can move because the numbers written in it were rounded (2.9167 for a
 * mean, 8.32 for a speed): each decimal nudged by half its last place, the effects added.
 */
function inputSlack(side: string): number {
  const base = numericValue(side);
  if (base === null) return 0;
  let slack = 0;
  for (const m of side.matchAll(/\d+\.(\d+)/g)) {
    const h = 0.5 * 10 ** -m[1].length;
    const nudged = numericValue(side.slice(0, m.index) + String(Number(m[0]) + h) + side.slice(m.index! + m[0].length));
    if (nudged !== null) slack += Math.abs(nudged - base);
  }
  return slack;
}

const close = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol + 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

/** maths as written for print → as the parser reads it: no \left/\right or spacing, 10 000 → 10000 */
const tidyTex = (s: string) =>
  s
    .replace(/\\left|\\right|\\displaystyle|\\[,;!:]|\\ |~/g, ' ')
    .replace(/(\d)\s+(?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d)\{,\}(?=\d{3})/g, '$1');

export interface ArithmeticIssue {
  /**
   * wrong: the sum is false however its numbers were rounded. hand: a sum you can check by hand
   * (just numbers with + − × ÷ and brackets) that doesn't come out with the numbers as shown.
   * shown: a longer calculation (powers, roots, e…) out in its last figure because the numbers
   * shown in it were rounded: usual in mark schemes ("answers which round to…").
   */
  kind: 'wrong' | 'hand' | 'shown';
  message: string;
}

/** just numbers with + − × ÷ and brackets: a sum you'd check by hand */
const byHand = (side: string) => /^[\d.\s+\-*/()]*$/.test(side.replace(/\\times|\\cdot|\\div/g, '*').replace(/\\(?:left|right)/g, '')) && /\d/.test(side);

/** The false sums in one piece of maths (its TeX, no dollars): "0.8 \times 0.1 = 0.82" is wrong. */
export function arithmeticIssues(tex: string): ArithmeticIssue[] {
  const out: ArithmeticIssue[] = [];
  for (const statement of splitTop(tidyTex(tex), STATEMENT)) {
    if (!statement.includes('=') || NOT_EXACT.test(statement)) continue;
    const sides = splitTop(statement, /=/y);
    const vals = sides.map(numericValue);
    for (let i = 0; i + 1 < sides.length; i++) {
      const a = vals[i],
        b = vals[i + 1];
      if (a === null || b === null) continue;
      const shown = Math.max(roundingTolerance(sides[i], false), roundingTolerance(sides[i + 1], true));
      if (close(a, b, shown)) continue;
      const msg = `${sides[i].trim()} = ${sides[i + 1].trim()} (${+a.toPrecision(10)} ≠ ${+b.toPrecision(10)})`;
      const slack = shown + inputSlack(sides[i]) + inputSlack(sides[i + 1]);
      if (!close(a, b, slack)) out.push({ kind: 'wrong', message: `is false: ${msg}` });
      // a sum you'd check by hand may be out by one in its last figure at most (a value exactly on a rounding boundary)
      else if (byHand(sides[i]) && byHand(sides[i + 1]) && !close(a, b, 2 * shown)) out.push({ kind: 'hand', message: `doesn't come out with the numbers shown: ${msg}` });
      else out.push({ kind: 'shown', message: `is out in its last figure with the numbers shown: ${msg}` });
    }
  }
  return out;
}

/**
 * A negative number raised to a power with no brackets: "-20^{2}" means −(20²) = −400, so where
 * (−20)² is meant it's wrong. Flagged where the minus starts a term (after =, +, ×, an opening
 * bracket or at the start), so "x - 3^{2}" (a subtraction) is fine.
 */
export function negativePowerIssues(tex: string): string[] {
  const out: string[] = [];
  const s = tidyTex(tex);
  // a number for the power (not degrees, and not a variable: −2^{−x} is a reflection, meant as it reads)
  // (a fractional power, −4^{−½}, is how −(4^{−½}) is written, so whole-number powers only)
  for (const m of s.matchAll(/(^|[=+(\[{,]|\\times|\\cdot|\+\s*)\s*(-\s*\d+(?:\.\d+)?)\s*\^\s*(\{\d+\}|\d)/g)) out.push(`${m[2]}^${m[3]} means −(${m[2].replace(/-\s*/, '')}^${m[3]}); bracket it: (${m[2]})^${m[3]}`);
  return out;
}

/** Only the false sums (kind 'wrong'), as messages. */
export const checkArithmetic = (tex: string): string[] => arithmeticIssues(tex).filter((i) => i.kind === 'wrong').map((i) => i.message);

/**
 * Mark-scheme steps that read as a false sum with the line after: a method line ending in a sum
 * of numbers, then an accuracy line that is just a number which isn't that sum's value.
 */
export function checkSchemeReading(scheme: SchemeLine[]): string[] {
  const out: string[] = [];
  for (let i = 0; i + 1 < scheme.length; i++) {
    const l = scheme[i],
      n = scheme[i + 1];
    if (!/^d?M/.test(l.code) || !/^A/.test(n.code)) continue;
    const nm = mathSegments(n.text);
    if (nm.length !== 1 || n.text.replace(/\$[^$]*\$/g, '').trim()) continue;
    const c = numericValue(tidyTex(nm[0]));
    if (c === null || nm[0].includes('=')) continue;
    const lm = mathSegments(l.text);
    if (!lm.length) continue;
    const last = splitTop(tidyTex(lm[lm.length - 1]), STATEMENT).pop()!;
    if (NOT_EXACT.test(last)) continue;
    const sides = splitTop(last, /=/y);
    // "something = a sum": the sum isn't worked out, so the next line's number reads as its value
    // (not "243 = 3^5", already a whole statement, nor a sum on its own with no "=")
    if (sides.length < 2 || sides.slice(0, -1).some((s) => numericValue(s) !== null)) continue;
    const end = sides[sides.length - 1];
    // a sum to work out (not a single number or a plain fraction given as a value)
    const e = end.trim().replace(/^-/, '');
    if (/^\d+(\.\d+)?$|^\\[dt]?frac\{\d+\}\{\d+\}$/.test(e)) continue;
    if (!/\\times|\\div|\\frac|[-+*/^]|\\sqrt/.test(e)) continue;
    const v = numericValue(end);
    if (v === null || close(v, c, roundingTolerance(nm[0], true))) continue;
    out.push(`"${l.code} ${l.text}" then "${n.code} ${n.text}" reads as ${end.trim()} = ${nm[0].trim()} (it is ${+v.toPrecision(10)})`);
  }
  return out;
}
