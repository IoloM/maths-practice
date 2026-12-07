/**
 * "root" typed for a square root is read as one (it was read as the letters r, o, o, t, so right
 * answers were marked wrong), and when the checker still misses a right answer you can say so and
 * give yourself the final answer mark too.
 */
import { describe, expect, it } from 'vitest';
import { ALL_TEMPLATES } from '../src/content/templates/all.gen';
import { generateInstance } from '../src/engine/templates/validate';
import { markPart } from '../src/engine/marking/mark';
import { parseExpr } from '../src/engine/marking/parse';
import { allowedTicks, awardable, selfAvailable, selfScore } from '../src/lib/self-mark';
import { partAttemptFrom } from '../src/lib/attempt';

describe('root means square root', () => {
  it('reads root(6), root 6 and ROOT6 as √6', () => {
    const six = JSON.stringify(parseExpr('sqrt(6)'));
    for (const s of ['root(6)', 'root 6', 'Root(6)', 'ROOT6', '√6']) expect(JSON.stringify(parseExpr(s)), s).toBe(six);
    expect(JSON.stringify(parseExpr('2root(3)'))).toBe(JSON.stringify(parseExpr('2sqrt(3)')));
  });

  it('marks 3x² − 6x + 1 = 0 answered as 1 ± root(6)/3 (as the maths keyboard sends it) correct', () => {
    const t = ALL_TEMPLATES.find((x) => x.id === 'p1.2.quadratic-formula-surds')!;
    const inst = generateInstance(t, 22);
    expect(inst.parts[0].prompt).toContain('3x^{2} - 6x + 1 = 0');
    const part = inst.parts[0];
    for (const r of [
      ['1+\\frac{root\\left(6\\right)}{3}', '1-\\frac{root\\left(6\\right)}{3}'],
      ['1 + root(6)/3', '1 - root(6)/3'],
      ['(3+root(6))/3', '(3-root(6))/3'],
      ['1 + 1/3 root(6)', '1 - (1/3)root(6)'],
    ])
      expect(markPart(part, r), r[0]).toMatchObject({ verdict: 'correct', score: 3 });
  });
});

describe('saying your final answer is right', () => {
  const scheme = [
    { code: 'M1', text: 'method' },
    { code: 'M1', text: 'surd' },
    { code: 'A1', text: 'answers' },
  ];

  it('the final answer mark is the checker’s, unless you say your answer is right', () => {
    expect(awardable(scheme)).toEqual([true, true, false]);
    expect(selfAvailable(scheme)).toBe(2);
    expect(selfScore(scheme, [true, true, true])).toBe(2);
    // said: every mark is yours to give
    expect(awardable(scheme, true)).toEqual([true, true, true]);
    expect(selfScore(scheme, [true, true, true], true)).toBe(3);
  });

  it('taking it back drops the answer mark, and what depended on a mark you untick', () => {
    expect(allowedTicks(scheme, [true, true, true])).toEqual([true, true, false]);
    expect(allowedTicks(scheme, [true, false, true], true)).toEqual([true, false, false]);
  });

  it('is kept with the attempt and counts', () => {
    const p = partAttemptFrom('', { verdict: 'incorrect', score: 0, max: 3, messages: [], selfMarkable: true }, ['1+r'], [true, true, true], scheme as never, 0, false, true);
    expect(p.self).toEqual({ score: 3, ticks: [0, 1, 2], claimed: true });
    const q = partAttemptFrom('', { verdict: 'incorrect', score: 0, max: 3, messages: [], selfMarkable: true }, ['1+r'], [true, true, true], scheme as never, 0);
    expect(q.self).toEqual({ score: 2, ticks: [0, 1, 2] });
  });
});
