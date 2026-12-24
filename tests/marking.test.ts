/** Marking engine: equivalent / non-equivalent answer pairs (expanded to ≥ 300 in Phase 2). */
import { describe, expect, it } from 'vitest';
import { compare } from '../src/engine/marking/compare';
import { ans } from '../src/engine/templates/helpers';
import { parseExpr } from '../src/engine/marking/parse';
import { num, sym } from '../src/engine/core/expr';
import { Q } from '../src/engine/core/rational';
import { accuracyShort } from '../src/engine/core/format';

const E = (s: string) => parseExpr(s);
const ok = (spec: Parameters<typeof compare>[0], r: Parameters<typeof compare>[1]) => compare(spec, r).status;

describe('integrals', () => {
  const spec = ans.integral(E('x^3/3 + 2x'));
  it.each([
    ['\\frac{x^3}{3}+2x+c', 'correct'],
    ['\\frac{1}{3}x^{3}+2x+C', 'correct'],
    ['x^3/3 + 2x + 7 + k', 'correct'],
    ['\\frac{x^3}{3}+2x', 'accuracy'],
    ['x^3 + 2x + c', 'wrong'],
    ['x^2 + 2', 'wrong'],
  ])('%s → %s', (r, s) => expect(ok(spec, r)).toBe(s));
});

describe('exact values', () => {
  const spec = ans.exact(num(Q.of(32, 3)));
  it.each([
    ['\\frac{32}{3}', 'correct'],
    ['32/3', 'correct'],
    ['10\\frac{2}{3}', 'wrong'], // mixed numbers read as 10 × 2/3
    ['10.67', 'accuracy'],
    ['-\\frac{32}{3}', 'wrong'],
  ])('%s → %s', (r, s) => expect(ok(spec, r)).toBe(s));
});

describe('numeric awrt', () => {
  const spec = ans.num(2.3487, { sf: 3 });
  it.each([
    ['2.35', 'correct'],
    ['2.349', 'correct'],
    ['2.3487', 'correct'],
    ['2.3', 'accuracy'],
    ['2.34', 'wrong'],
    ['2.36', 'wrong'],
  ])('%s → %s', (r, s) => expect(ok(spec, r)).toBe(s));

  // more figures than asked, rounded right, even where those figures round the other way at 3 s.f.
  const edge = ans.num(12.3456789, { sf: 3 });
  it.each([
    ['12.3', 'correct'],
    ['12.35', 'correct'],
    ['12.346', 'correct'],
    ['12.34', 'correct'],
    ['12.4', 'wrong'],
    ['12.36', 'wrong'],
    ['12.355', 'wrong'],
  ])('12.3456789 to 3 s.f.: %s → %s', (r, s) => expect(ok(edge, r)).toBe(s));
  const dp = ans.num(12.3456789, { dp: 1 });
  it.each([
    ['12.3', 'correct'],
    ['12.35', 'correct'],
    ['12.4', 'wrong'],
    ['12', 'accuracy'],
  ])('12.3456789 to 1 d.p.: %s → %s', (r, s) => expect(ok(dp, r)).toBe(s));
});

it('says the accuracy wanted in a few characters', () => {
  expect([{ sf: 3 }, { dp: 1 }, { dp: 4 }, { dp: 0 }, { sfRange: [2, 3] as [number, number] }, { tol: 0.1 }].map(accuracyShort)).toEqual(['3 s.f.', '1 d.p.', '4 d.p.', 'whole number', '2 or 3 s.f.', '']);
});

describe('lists', () => {
  const spec = ans.list([ans.exact(num(2)), ans.exact(num(6))], { v: 'x' });
  it.each([
    [['2', '6'], 'correct'],
    [['6', '2'], 'correct'],
    ['x = 2, x = 6', 'correct'],
    [['2'], 'accuracy'],
    [['2', '6', '-1'], 'accuracy'],
    [['3', '5'], 'wrong'],
  ])('%j → %s', (r, s) => expect(ok(spec, r as never)).toBe(s));
});

describe('expressions', () => {
  it('equivalent rearrangements', () => {
    const spec = ans.expr(E('(x+1)^2'));
    expect(ok(spec, 'x^2+2x+1')).toBe('correct');
    expect(ok(spec, 'x^2+2x')).toBe('wrong');
    expect(ok(spec, '(x+y)^2')).toBe('wrong');
  });
  it('√(x²) is |x|, not x, over a domain including negatives', () => {
    const spec = ans.expr({ k: 'fn', f: 'abs', a: sym('x') }, ['x'], { domain: { x: [-3, 3] } });
    expect(ok(spec, '\\sqrt{x^2}')).toBe('correct');
    expect(ok(spec, 'x')).toBe('wrong');
  });
});
