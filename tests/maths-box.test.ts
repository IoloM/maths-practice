/**
 * What the maths box makes of answers typed on a keyboard (from e2e/typing.spec.ts, MathLive 0.111) must mean the
 * same as the same keys in the plain box. The marker has to read MathLive's quirks, such as \log_{_2}.
 */
import { describe, expect, it } from 'vitest';
import { parseExpr } from '../src/engine/marking/parse';
import { evaluate, freeSyms } from '../src/engine/core/expr';

const at = (src: string) => {
  const e = parseExpr(src);
  const env: Record<string, number> = {};
  for (const v of freeSyms(e)) env[v] = 1.37;
  env.x = 0.613;
  return evaluate(e, env);
};

// typed, then what the maths box holds afterwards
const TYPED: [string, string][] = [
  ['3/4x', '\\frac34x'],
  ['1/x+2', '\\frac{1}{x}+2'],
  ['sqrt(3)/2', '\\frac{\\sqrt{\\left(3\\right)}}{2}'],
  ['e^x(x+1)', 'e^{x}\\left(x+1\\right)'],
  ['e^(2x)(x+1)', 'e^{\\left(2x\\right)}\\left(x+1\\right)'],
  ['cos^5(x)', '\\cos^5\\left(x\\right)'],
  ['log_2(8)', '\\log_{_2}\\left(8\\right)'],
  ['log_a(x)', '\\log_{_{a}}\\left(x\\right)'],
  ['2/(x+1)+3', '\\frac{2}{\\left(x+1\\right)}+3'],
  ['1/(2x)', '\\frac{1}{\\left(2x\\right)}'],
  ['2^x3', '2^{x}3'],
  ['x^(1/2)+1', 'x^{\\left(\\frac12\\right)}+1'],
  ['e^-2(x+1)', 'e^{-2}\\left(x+1\\right)'],
];

describe('answers typed in the maths box', () => {
  for (const [plain, box] of TYPED) it(`${plain} means the same in both boxes`, () => expect(at(box)).toBeCloseTo(at(plain), 12));

  it('reads a log base however MathLive writes it', () => {
    expect(at('\\log_{_2}\\left(8\\right)')).toBeCloseTo(3, 12);
    expect(at('\\log_{_{2}}8')).toBeCloseTo(3, 12);
    expect(at('\\log_{_{10}}\\left(1000\\right)')).toBeCloseTo(3, 12);
    expect(at('\\log_{2}\\left(8\\right)')).toBeCloseTo(3, 12);
  });
});
