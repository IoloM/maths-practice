/**
 * Checking the sums written in questions (engine/templates/arithmetic.ts). A student found a mark
 * scheme that read as 0.8 × 0.1 = 0.82 (it skipped the step to P(A ∪ B)); the question validator
 * now runs these checks on every question, so that can't come back.
 */
import { describe, expect, it } from 'vitest';
import { arithmeticIssues, checkArithmetic, checkSchemeReading, negativePowerIssues } from '../src/engine/templates/arithmetic';
import { ALL_TEMPLATES } from '../src/content/templates/all.gen';
import { generateInstance } from '../src/engine/templates/validate';

describe('sums that are false', () => {
  it('catches 0.8 × 0.1 = 0.82, and passes right ones', () => {
    expect(checkArithmetic('0.8 \\times 0.1 = 0.82')).toHaveLength(1);
    expect(checkArithmetic('0.8 + 0.1 - 0.8 \\times 0.1 = 0.82')).toEqual([]);
    expect(checkArithmetic('\\mathrm{P}(A \\cap B) = 0.8 \\times 0.1 = 0.08')).toEqual([]);
    expect(checkArithmetic('\\dfrac{3}{4} \\times 8 = 6 \\Rightarrow x = 2')).toEqual([]);
  });

  it('allows the rounding shown: decimal places, 3 significant figures, thousands', () => {
    expect(checkArithmetic('\\sqrt{24} = 4.90')).toEqual([]);
    expect(checkArithmetic('56.224 \\times 3.7 = 208')).toEqual([]);
    expect(checkArithmetic('10^{3.9} = 7940')).toEqual([]);
    expect(checkArithmetic('40 \\div 10\\,000 = \\frac{1}{250}')).toEqual([]);
  });

  it('leaves alone what isn’t "equals": approximations, ±, inequalities, probability notation', () => {
    for (const s of ['\\pi \\approx 3', 'x = 1 \\pm 2', '0.3 < 0.8', '\\mathrm{P}(X = 3) = 0.25', '\\sin 30^{\\circ} = 0.5']) expect(checkArithmetic(s), s).toEqual([]);
  });

  it('a sum you can check by hand must come out from the numbers shown (to its last figure)', () => {
    expect(arithmeticIssues('8.32 - 9.8 \\times 2.24 = -13.8')[0]?.kind).toBe('hand');
    expect(arithmeticIssues('0.0076 + 0.0171 = 0.0249')[0]?.kind).toBe('hand');
    // one out in the last figure is a value on a rounding boundary: allowed (not a 'hand' problem)
    expect(arithmeticIssues('0.0076 + 0.0171 = 0.0248').map((i) => i.kind)).toEqual(['shown']);
    // a long calculation from rounded values may be out in its last figure
    expect(arithmeticIssues('7943 \\times 0.7998^{31} = 7.82')[0]?.kind).toBe('shown');
  });
});

describe('reading a mark scheme', () => {
  it('flags a step whose next line reads as a false sum, and nothing else', () => {
    expect(checkSchemeReading([{ code: 'M1', text: '$\\mathrm{P}(A \\cap B) = 0.8 \\times 0.1$' }, { code: 'A1', text: '$0.82$' }])).toHaveLength(1);
    expect(checkSchemeReading([{ code: 'M1', text: '$\\mathrm{P}(A \\cup B) = 0.8 + 0.1 - 0.8 \\times 0.1$' }, { code: 'A1', text: '$0.82$' }])).toEqual([]);
    expect(checkSchemeReading([{ code: 'M1', text: 'Writes both as powers of $3$: $9 = 3^{2}$ and $243 = 3^{5}$' }, { code: 'A1', text: '$\\frac{5}{2}$' }])).toEqual([]);
    expect(checkSchemeReading([{ code: 'M1', text: '$S = \\dfrac{a}{1 - r}$ with $a = \\frac{21}{4}$' }, { code: 'A1', text: '$21$' }])).toEqual([]);
  });
});

describe('negative numbers to a power', () => {
  it('needs brackets: −20² is −400', () => {
    expect(negativePowerIssues('\\sqrt{-20^{2} + 21^{2}}')).toHaveLength(1);
    expect(negativePowerIssues('\\sqrt{(-20)^{2} + 21^{2}}')).toEqual([]);
    expect(negativePowerIssues('x - 3^{2}')).toEqual([]);
    expect(negativePowerIssues('-40^{\\circ}')).toEqual([]);
    expect(negativePowerIssues('y = -2^{-x}')).toEqual([]);
  });
});

describe('the question that was reported', () => {
  it('P(A ∪ B) for independent events: the mark scheme and solution show the step, in decimals', () => {
    const t = ALL_TEMPLATES.find((x) => x.id === 'sm1.5.mutually-exclusive-or-independent')!;
    const b = generateInstance(t, 71).parts[1];
    expect(b.scheme.map((l) => l.text)).toEqual(['$\\mathrm{P}(A \\cup B) = 0.8 + 0.1 - 0.8 \\times 0.1$', '$0.82$']);
    expect(b.solution).toEqual(['$\\mathrm{P}(A \\cap B) = 0.8 \\times 0.1 = 0.08$', '$\\mathrm{P}(A \\cup B) = 0.8 + 0.1 - 0.08 = 0.82$']);
  });
});
