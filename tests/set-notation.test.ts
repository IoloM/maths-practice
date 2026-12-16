/**
 * Sets of values (x < 3 or x > 8) are marked right however they're written: inequalities, intervals or
 * set notation, typed in the plain box or on the maths keyboard. Checked on every question that asks
 * for one, along with wrong answers written the same ways, which must stay wrong.
 */
import { describe, expect, it } from 'vitest';
import { ALL_TEMPLATES } from '../src/content/templates/all.gen';
import { compareInterval } from '../src/engine/marking/compare';
import { ans, iv } from '../src/engine/templates/helpers';
import { generateInstance } from '../src/engine/templates/validate';
import { evaluate, neg, num, sym, tidy, toLatex } from '../src/engine/core/expr';
import type { Interval, IntervalSpec } from '../src/engine/marking/types';

const INF = sym('infty');
const status = (spec: IntervalSpec, s: string) => compareInterval(spec, s).status;
const two = (extra = {}) => ans.interval([iv(neg(INF), num(3), false, false), iv(num(8), INF, false, false)], 'x', extra);
const between = (extra = {}) => ans.interval([iv(num(3), num(8), false, false)], 'x', extra);

describe('x < 3 or x > 8, written every way', () => {
  it.each([
    // the one that was refused, exactly as the maths keyboard sends it
    '\\left\\lbrace x<3\\right\\rbrace U\\left\\lbrace x>8\\right\\rbrace',
    '{x < 3} U {x > 8}',
    '{x<3}u{x>8}',
    '{x < 3} ∪ {x > 8}',
    '{x<3} UU {x>8}',
    '{x : x < 3} U {x : x > 8}',
    '{x | x < 3} ∪ {x | x > 8}',
    '{x: x<3} union {x: x>8}',
    '{x<3} or {x>8}',
    '{x<3}, {x>8}',
    '{x : x < 3 or x > 8}',
    '{x : x < 3 ∪ x > 8}',
    '{x : x < 3, x > 8}',
    '{x < 3 or x > 8}',
    '{x<3, x>8}',
    '{x ∈ ℝ : x < 3} ∪ {x ∈ ℝ : x > 8}',
    '{x ∈ R : x < 3 or x > 8}',
    '{x in R | x < 3} U {x in R | x > 8}',
    '{x ∈ ℝ, x < 3 or x > 8}',
    '\\left\\lbrace x\\in\\mathbb{R}:x<3\\right\\rbrace\\cup\\left\\lbrace x\\in\\mathbb{R}:x>8\\right\\rbrace',
    '\\left\\lbrace x\\mid x<3\\right\\rbrace U\\left\\lbrace x\\mid x>8\\right\\rbrace',
    '\\left\\lbrace x\\,\\middle\\vert\\,x<3\\right\\rbrace\\cup\\left\\lbrace x\\,\\middle\\vert\\,x>8\\right\\rbrace',
    '\\left\\lbrace x\\,\\middle{\\vert}\\,x<3\\right\\rbrace\\cup\\left\\lbrace x\\,\\middle{\\vert}\\,x>8\\right\\rbrace',
    '\\left\\lbrace x:\\,\\middle{\\vert}\\,x-5.5\\,\\middle{\\vert}\\,>2.5\\right\\rbrace',
    '(x < 3) U (x > 8)',
    '(x < 3) or (x > 8)',
    '{x : x < 3 ∪ {x : x > 8}}',
    // the bracket closed too early, or typed twice, or not at all
    '\\left\\lbrace x:x<3\\right\\rbrace\\lor x>8\\rbrace',
    '\\left\\lbrace x<3\\right\\rbrace\\rbrace U\\left\\lbrace x>8\\right\\rbrace',
    '{x<3} U {x>8',
    'x<3 or x>8',
    'x<3 U x>8',
    'x < 3 or > 8',
    'x < 3, x > 8',
    'X < 3 or X > 8',
    '8 < x or 3 > x',
    'x ∈ ℝ, x < 3 or x > 8',
    'x ∈ ℝ : x < 3 or x > 8',
    'x : x < 3 or x > 8',
    '(-∞, 3) ∪ (8, ∞)',
    '(-∞, 3) U (8, ∞)',
    '(-oo,3)U(8,oo)',
    '(-infinity, 3) union (8, infinity)',
    '\\left(-\\infty,3\\right)U\\left(8,\\infty\\right)',
    'x ∈ (-∞, 3) ∪ (8, ∞)',
    'x in (-inf, 3) U (8, inf)',
    'x ∈ (-∞, 3) ∪ x ∈ (8, ∞)',
    'x ∈ {x < 3} ∪ {x > 8}',
    '-∞ < x < 3 or 8 < x < ∞',
    'ℝ \\setminus [3, 8]',
  ])('%s', (s) => expect(compareInterval(two(), s)).toMatchObject({ status: 'correct' }));

  it.each(['{x ≤ 3} U {x ≥ 8}', '{3 < x < 8}', '{x : 3 < x < 8}', '(-∞, 3] ∪ (8, ∞)'])('%s: right numbers, wrong set', (s) => expect(status(two(), s)).toBe('accuracy'));
  it.each(['{x < 3} ∩ {x > 8}', '{x < 3} and {x > 8}', '{x < 3}', '{x < 4} U {x > 8}', '{}', 'ℝ', '{x : x ∈ ℝ}', '{3, 8}'])('%s: wrong', (s) => expect(status(two(), s)).toBe('wrong'));

  it('says what is missing when it can’t be read', () => {
    expect(compareInterval(two(), '{x < 3} {x > 8}')).toEqual({ status: 'invalid', messages: ['Put ∪ or the word "or" between the two sets.'] });
    expect(compareInterval(two(), 'x<3x>8')).toEqual({ status: 'invalid', messages: ['Put the word "or" (or ∪) between your two inequalities.'] });
    expect(compareInterval(two(), '{y : y < 3} U {y : y > 8}').messages[0]).toContain('{x : x < 2} ∪ {x : x > 5}');
  });
});

describe('3 < x < 8', () => {
  it.each(['{3 < x < 8}', '{x : 3 < x < 8}', '{x > 3} ∩ {x < 8}', '{x>3}n{x<8}', '{x > 3 and x < 8}', '{x : x > 3} and {x : x < 8}', '(3, 8)', 'x ∈ (3, 8)', '{x ∈ ℝ | 3 < x < 8}', 'x > 3, x < 8', '{x : x > 3, x < 8}', 'x > 3 and < 8'])('%s', (s) =>
    expect(status(between(), s)).toBe('correct'),
  );
  it.each(['x > 3 or x < 8', '{x > 3} ∪ {x < 8}', '{x : x > 3}'])('%s: wrong', (s) => expect(status(between(), s)).not.toBe('correct'));
});

describe('other sets', () => {
  const except = ans.interval([iv(neg(INF), num(2), false, false), iv(num(2), INF, false, false)]);
  it.each(['x ≠ 2', 'x ∈ ℝ, x ≠ 2', '{x ∈ ℝ : x ≠ 2}', 'x ∈ ℝ \\setminus {2}', 'ℝ \\backslash {2}', 'x<2 or x>2', 'x ∈ ℝ and x ≠ 2'])('every number but 2: %s', (s) => expect(status(except, s)).toBe('correct'));
  it('a comma after the first condition narrows it down', () => {
    const s = ans.interval([iv(num(0), num(2), true, false), iv(num(2), INF, false, false)]);
    expect(status(s, 'x ≥ 0, x ≠ 2')).toBe('correct');
    expect(status(s, '[0, 2) ∪ (2, ∞)')).toBe('correct');
    expect(status(s, 'x ≥ 0')).toBe('wrong');
  });
  it('critical regions: whole numbers from 0 to n', () => {
    const s = ans.interval([iv(neg(INF), num(2), false, true), iv(num(9), INF, true, false)], 'X', { integer: true, max: 10 });
    for (const a of ['X ≤ 2 or X ≥ 9', '{X ≤ 2} U {X ≥ 9}', 'x ≤ 2, x ≥ 9', '0 ≤ X ≤ 2 or 9 ≤ X ≤ 10', '{0, 1, 2} ∪ {9, 10}', '{0,1,2,9,10}', '{0, ..., 2} U {9, 10}', '[0, 2] ∪ [9, 10]']) expect([a, status(s, a)]).toEqual([a, 'correct']);
    for (const a of ['{0, 1, 2}', '{1, 2} ∪ {9, 10}', 'X ≤ 2 or X = 9', '0 < X ≤ 2 or X ≥ 9']) expect([a, status(s, a)]).toEqual([a, 'wrong']);
  });
});

describe('questions that ask for set notation', () => {
  const full = (s: string) => expect([s, status(two({ setNotation: true }), s)]).toEqual([s, 'correct']);
  it('takes set notation or intervals for full marks', () => ['{x : x < 3} ∪ {x : x > 8}', '{x : x < 3 or x > 8}', '(-∞, 3) ∪ (8, ∞)', 'x ∈ (-∞, 3) ∪ (8, ∞)'].forEach(full));
  it('takes {x < 3}, and says how to write it in the exam', () => {
    const r = compareInterval(two({ setNotation: true }), '{x < 3} U {x > 8}');
    expect(r.status).toBe('correct');
    expect(r.messages[0]).toContain('{x : x < 2}');
  });
  it('inequalities alone still lose the mark', () => {
    expect(status(two({ setNotation: true }), 'x < 3 or x > 8')).toBe('accuracy');
    expect(status(two({ setNotation: true }), 'x ∈ ℝ, x < 3 or x > 8')).toBe('accuracy');
  });
});

// ---- every question
const tex = (i: Interval, side: 'lo' | 'hi') => toLatex(tidy(i[side]));
const finite = (i: Interval) => [Number.isFinite(evaluate(i.lo)), Number.isFinite(evaluate(i.hi))];
/** the set in inequalities about v */
function ineq(i: Interval, v: string): string {
  const [lo, hi] = finite(i);
  const [a, b] = [i.loClosed ? '\\le ' : '<', i.hiClosed ? '\\le ' : '<'];
  if (lo && hi) return evaluate(i.lo) === evaluate(i.hi) ? `${v}=${tex(i, 'lo')}` : `${tex(i, 'lo')}${a}${v}${b}${tex(i, 'hi')}`;
  if (lo) return `${v}${i.loClosed ? '\\ge ' : '>'}${tex(i, 'lo')}`;
  return hi ? `${v}${b}${tex(i, 'hi')}` : `${v}\\in\\mathbb{R}`;
}
const range = (i: Interval) => {
  const [lo, hi] = finite(i);
  return `\\left${i.loClosed && lo ? '\\lbrack' : '('}${lo ? tex(i, 'lo') : '-\\infty'},${hi ? tex(i, 'hi') : '\\infty'}\\right${i.hiClosed && hi ? '\\rbrack ' : ')'}`;
};
const L = '\\left\\lbrace ',
  R = '\\right\\rbrace ';
function ways(set: Interval[], v: string, inSets: boolean): string[] {
  const xs = set.map((i) => ineq(i, v));
  const sets = [
    ...['U', '\\cup ', ' or ', ','].flatMap((j) => [xs.map((x) => `${L}${x}${R}`).join(j), xs.map((x) => `${L}${v}:${x}${R}`).join(j), xs.map((x) => `{${v}|${x}}`).join(j), xs.map((x) => `{${v} \\in R : ${x}}`).join(j)]),
    ...['U', ' or ', '\\lor '].map((j) => `${L}${v}:${xs.join(j)}${R}`),
    `{${xs.join(' or ')}}`,
    ...['U', '\\cup '].flatMap((j) => [set.map(range).join(j), `${v}\\in ${set.map(range).join(j)}`]),
  ];
  return inSets ? sets : [...sets, ...[' or ', 'U', '\\cup ', '\\lor '].map((j) => xs.join(j)), `${v}\\in\\mathbb{R},${xs.join(' or ')}`];
}
const shift = (i: Interval): Interval => ({ ...i, lo: Number.isFinite(evaluate(i.lo)) ? num(evaluate(i.lo) === 0 ? 1 : 0) : i.lo, hi: Number.isFinite(evaluate(i.hi)) ? num(997) : i.hi });

describe('every question whose answer is a set of values', () => {
  const cases = ALL_TEMPLATES.flatMap((t) =>
    [1, 2, 3, 4, 5, 6].flatMap((seed) => {
      try {
        return generateInstance(t, seed).parts.flatMap((p) => (p.answer.type === 'interval' ? [{ id: `${t.id}:${seed}${p.label}`, t: t.id, spec: p.answer }] : []));
      } catch {
        return []; // not every seed makes a question
      }
    }),
  );
  it('finds them', () => expect(new Set(cases.map((c) => c.t)).size).toBeGreaterThan(20));

  it('marks the right answer correct in every form', () => {
    const bad: string[] = [];
    let n = 0;
    for (const { id, spec } of cases)
      for (const v of new Set([spec.v === 'theta' ? '\\theta ' : spec.v, ...(spec.aliases ?? [])]))
        for (const s of ways(spec.set, v, !!spec.setNotation)) {
          n++;
          const r = compareInterval(spec, s);
          if (r.status !== 'correct') bad.push(`${id} ${s} → ${r.status} ${r.messages.join(' ')}`);
        }
    expect(bad.slice(0, 12)).toEqual([]);
    expect(n).toBeGreaterThan(2000);
  });

  it('never marks a different set correct', () => {
    const bad: string[] = [];
    for (const { id, spec } of cases) {
      const v = spec.v === 'theta' ? '\\theta ' : spec.v;
      const wrong = [spec.set.map(shift)];
      if (!spec.integer && !spec.endsEither) wrong.push(spec.set.map((i) => ({ ...i, loClosed: !i.loClosed, hiClosed: !i.hiClosed })));
      if (spec.set.length > 1) wrong.push(spec.set.slice(1));
      for (const w of wrong) for (const s of ways(w, v, false)) if (compareInterval(spec, s).status === 'correct') bad.push(`${id} ${s}`);
    }
    expect(bad.slice(0, 12)).toEqual([]);
  });
});
