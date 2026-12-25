/** A unit, £, ≈, % or thousands separator round a number is ignored, as in the exam; the number is still marked. */
import { describe, expect, it } from 'vitest';
import { compare } from '../src/engine/marking/compare';
import { markPart } from '../src/engine/marking/mark';
import { ans } from '../src/engine/templates/helpers';
import { parseExpr } from '../src/engine/marking/parse';
import { per100, undress } from '../src/engine/marking/undress';
import { dropLhs } from '../src/engine/marking/compare';

const st = (spec: Parameters<typeof compare>[0], r: Parameters<typeof compare>[1]) => compare(spec, r).status;

describe('what a student writes round a number', () => {
  const v = ans.num(61.4, { sf: 3 });
  it.each([
    '61.4 cm', '61.4cm', '£61.4', '£ 61.40', '61.4 m/s', '61.4 m s^-1', '61.4 ms^{-1}', '61.4 m s⁻¹', '61.4 m/s^2', '61.4 N', '61.4kg',
    '61.4 cm²', '61.4 cm^2', '61.4 square units', '61.4 units', '61.4 seconds', '61.4 years', '≈ 61.4', 'x ≈ 61.4', 'approx 61.4',
    '61.4\\text{ cm}', '61.4\\mathrm{cm}', '\\approx 61.4', 'v = 61.4 m/s', '= 61.4',
  ])('%s is 61.4', (r) => expect(st(v, r)).toBe('correct'));
  it.each(['61.5 cm', '£61.5', '62 m/s', '≈ 61.5'])('%s is still wrong', (r) => expect(st(v, r)).toBe('wrong'));
  it('a unit on an answer to too few figures still loses the accuracy mark', () => expect(st(v, '61 cm')).toBe('accuracy'));

  it('21,000 and 21 000 are one number when one is asked for', () => {
    const big = ans.num(21000, { sf: 3 });
    for (const r of ['21,000', '21 000', '£21,000', '21\\,000', '21,000.0']) expect(st(big, r)).toBe('correct');
    expect(st(big, '21,500')).toBe('wrong');
  });
  it('a comma in a list still separates the values', () => {
    const l = ans.list([ans.num(1, { dp: 0 }), ans.num(90, { dp: 0 })]);
    expect(st(l, '1, 90')).toBe('correct');
    expect(undress('1,090', false).s).toBe('1,090');
  });
  it('a percentage is read as the number or as a fraction of 100', () => {
    expect(st(ans.num(12.5, { sf: 3 }), '12.5%')).toBe('correct');
    expect(st(ans.num(0.25, { sf: 2 }), '25%')).toBe('correct');
    expect(st(ans.num(0.25, { sf: 2 }), '25\\%')).toBe('correct');
    expect(st(ans.num(0.25, { sf: 2 }), '30%')).toBe('wrong');
    expect(per100('25')).toBe('0.25');
    expect(per100('12.5')).toBe('0.125');
    expect(per100('5')).toBe('0.05');
    expect(per100('125')).toBe('1.25');
    expect(per100('-0.5')).toBe('-0.005');
  });
  it('angles in degrees, written out', () => {
    const l = ans.list([ans.num(30, { dp: 1 }), ans.num(150, { dp: 1 })], { angle: 'deg' });
    expect(st(l, ['30 degrees', '150 degrees'])).toBe('correct');
  });
  it('exact answers too', () => {
    const e = ans.exact(parseExpr('3sqrt(2)'));
    expect(st(e, '3\\sqrt{2} cm')).toBe('correct');
    expect(st(e, '3√2 cm')).toBe('correct');
    expect(st(ans.exact(parseExpr('5pi')), '5pi cm^2')).toBe('correct');
  });
  it('what the maths box writes for a unit', () => {
    for (const r of ['61.4\\operatorname{\\mathrm{cm}}', '61.4\\operatorname{\\mathrm{cm}}^2', '\\frac{61.4m}{s}', '\\frac{61.4\\operatorname{\\mathrm{km}}}{h}', '\\pounds61.4', '61.4ms^{-1}'])
      expect(st(v, r)).toBe('correct');
    expect(st(ans.list([ans.num(30, { dp: 1 })], { angle: 'deg' }), ['30\\degree rees'])).toBe('correct');
    expect(undress('\\operatorname{cosec}x', true).s).toBe('\\operatorname{cosec}x');
  });
  it('letters that are maths are left alone', () => {
    for (const s of ['2e', '3 ln 2', 'x = 3', '2^{3}', '\\frac{1}{2}', 'cos 30']) expect(undress(s, true).s).toBe(s);
  });
});

describe('points and vectors written the usual ways', () => {
  const pt = ans.coord(ans.num(-4, { dp: 0 }), ans.num(2.5, { sf: 3 }));
  it.each([
    [['x = -4', 'y = 2.5']],
    [['(-4, 2.5)', '']],
    [['-4, 2.5', '']],
    [['', '(-4, 2.5)']],
    [['\\left(-4,2.5\\right)', '']],
  ])('%j is (-4, 2.5)', (r) => expect(st(pt, r)).toBe('correct'));
  it('the wrong point, or half of one, is not', () => {
    expect(st(pt, ['(2.5, -4)', ''])).toBe('wrong');
    expect(st(pt, ['-4', ''])).toBe('invalid');
    expect(st(pt, ['1,000', ''])).toBe('invalid');
  });
  const v = ans.vec([ans.num(-15, { dp: 0 }), ans.num(1, { dp: 0 })]);
  it.each([[['-15i', 'j']], [['-15\\mathbf{i}', '+j']], [['-15i + j', '']], [['-15', '1']]])('%j is -15i + j', (r) => expect(st(v, r)).toBe('correct'));
  it('i, j still have to be in the right boxes', () => {
    expect(st(v, ['-15j', 'i'])).not.toBe('correct');
    expect(st(ans.vec([ans.exact(parseExpr('2pi')), ans.num(1, { dp: 0 })]), ['2pi', '1'])).toBe('correct');
  });
});

describe('what goes before = when the answer is an expression', () => {
  const e = ans.expr(parseExpr('3x^2 + 2'));
  it.each([
    'f(x) = 3x^2 + 2', "f'(x) = 3x^2 + 2", "f''(x)=3x^2+2", 'g(t) = 3x^2 + 2', 'f^-1(x) = 3x^2 + 2', 'f^{-1}(x) = 3x^2 + 2', 'dy/dx = 3x^2 + 2',
    'd^2y/dx^2 = 3x^2 + 2', '= 3x^2 + 2', "y' = 3x^2 + 2", 'y = 3x^2 + 2',
    // as the maths box writes them
    'f^{\\prime}\\left(x\\right)=3x^2+2', 'f^{\\doubleprime}\\left(x\\right)=3x^2+2', '\\differentialD\\frac{y}{\\differentialD x}=3x^2+2',
    '\\frac{d^2y}{\\differentialD x^2}=3x^2+2', '\\frac{\\mathrm{d}y}{\\mathrm{d}x}=3x^2+2', 'f^{-1}\\left(x\\right)=3x^2+2', '\\mathrm{f}(x) = 3x^2 + 2',
  ])('%s', (r) => expect(st(e, r)).toBe('correct'));
  it('the wrong expression is still wrong', () => {
    expect(st(e, 'f(x) = 3x^2 + 3')).toBe('wrong');
    expect(st(e, 'dy/dx = 6x')).toBe('wrong');
  });
  it('an integral with its sign', () => expect(st(ans.integral(parseExpr('x^3')), '∫3x^2 dx = x^3 + c')).toBe('correct'));
  it('nothing else is taken off', () => {
    for (const s of ['3x^2 + 2', 'x = 2', '(x+1)(x-1)', 'f(x)']) expect(dropLhs(s)).toBe(s);
  });
});

describe('slips the checker explains', () => {
  const part = (answer: Parameters<typeof compare>[0]) => ({ label: '', marks: 2, prompt: '', answer, scheme: [], hints: [], solution: [], errors: [] }) as unknown as Parameters<typeof markPart>[0];
  it('x2 for x² is read as x × 2, and says so when x^2 would have been right', () => {
    const p = part(ans.expr(parseExpr('3x^2 + 2x')));
    expect(markPart(p, '3x2 + 2x')).toMatchObject({ verdict: 'invalid', messages: ['x2 reads as x × 2. For a power, type x^2.'] });
    expect(markPart(p, '3x3 + 2x').verdict).toBe('incorrect');
    expect(markPart(p, '3x^2 + 2x').verdict).toBe('correct');
  });
  it('a decimal comma', () => {
    expect(compare(ans.num(2.5, { sf: 3 }), '2,5').messages).toEqual(['Use a decimal point, e.g. 2.5 rather than 2,5.']);
  });
});

describe('leftovers from the maths box', () => {
  const quad = ans.expr(parseExpr('3x^2 - 2x - 2'), ['x']);
  it.each([
    ['an empty box left at the end', '3x^2-2x-2\\placeholder{}'],
    ['its own brackets', '\\mleft(3x^2\\mright)-2x-2'],
  ])('%s', (_, s) => expect(compare(quad, s).status).toBe('correct'));
  it('| written as \\mid', () => expect(compare(ans.expr(parseExpr('ln|x|'), ['x'], { domain: { x: [0.3, 2] } }), '\\ln\\mid x\\mid').status).toBe('correct'));
  it('an upright π', () => expect(compare(ans.expr(parseExpr('pi x'), ['x']), '\\mathrm{\\pi}x').status).toBe('correct'));
});
