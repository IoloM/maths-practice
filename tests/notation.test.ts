/** Maths written the way an exam paper writes it (engine/templates/notation.ts), whatever numbers a question comes out with. */
import { describe, expect, it } from 'vitest';
import { notationIssues, tidyMath, tidyText } from '../src/engine/templates/notation';
import { exactTex } from '../src/engine/templates/helpers';
import { renderMarkdown } from '../src/lib/markdown';

describe('tidying', () => {
  it.each([
    ['1x^{2} + 3x', 'x^{2} + 3x'],
    ['-1x \\leqslant 1', '-x \\leqslant 1'],
    ['y = \\ln\\left(1x + 1\\right)', 'y = \\ln\\left(x + 1\\right)'],
    ['2 + -1t = -4', '2 - t = -4'],
    ['7 + 1\\sin(30t)^{\\circ}', '7 + \\sin(30t)^{\\circ}'],
    ['x^{2} + 0x + (7 - k) = 0', 'x^{2} + (7 - k) = 0'],
    ['y = x + 0', 'y = x'],
    ['y - -5 = m(x - -2)', 'y - (-5) = m(x - (-2))'],
    ['x^{2} - -3x', 'x^{2} + 3x'],
    ['\\left(e^{1}\\right)^{2} = e^{2}', '\\left(e\\right)^{2} = e^{2}'],
  ])('%s becomes %s', (a, b) => expect(tidyMath(a)).toBe(b));

  it('leaves alone what is right: 21x, 0.1x, substitutions, a mass of 1 kg, indices', () => {
    for (const s of ['21x', '0.1x', '10^{1.5t}', '7 = 1(3) + c', 'y - 6 = -1(x - 2)', 'T - 1g = 1a', 'x = x^{1}', '\\sqrt{(-7)^{2} + 0^{2}}', 'x_1x_2', '1 - x', '\\binom{5}{1}(0.2)^{1}']) expect(tidyMath(s), s).toBe(s);
  });

  it('only touches maths, and gives negative numbers in words a minus sign', () => {
    expect(tidyText('Add -4 to $1x$ in part 1b, part-time.')).toBe('Add −4 to $x$ in part 1b, part-time.');
  });

  it('says what is wrong if it gets through', () => {
    expect(notationIssues('2.6666666667 \\times 15')).toHaveLength(1);
    expect(notationIssues('0.000000947')).toEqual([]);
    expect(notationIssues('x - 3')).toEqual([]);
  });

  it('writes a decimal that never ends as a fraction', () => {
    expect(exactTex(8 / 3)).toBe('\\frac{8}{3}');
    expect(exactTex(2.25)).toBe('2.25');
  });
});

describe('what stays on one line', () => {
  const kept = (src: string) => [...renderMarkdown(src, { inline: true }).matchAll(/<span class="nobr">([^<]*)<span class="katex">[\s\S]*?<\/span><\/span><\/span>([^<]*)/g)];
  it('a unit and its power, a number and its unit, a letter and its full stop', () => {
    expect(renderMarkdown('at $5$ m s$^{-1}$.', { inline: true })).toMatch(/<span class="nobr">m s<span class="katex">/);
    expect(renderMarkdown('for $40$ s, then', { inline: true })).toMatch(/ s,<\/span> then$/);
    expect(renderMarkdown('the area of $R$.', { inline: true })).toMatch(/\.<\/span>$/);
    expect(kept('nothing $x$ here')).toHaveLength(0);
  });
  it('£ and its amount, a bracket and what it opens with', () => {
    expect(renderMarkdown('Scheme A: £$21\\,000$ in year 1', { inline: true })).toMatch(/<span class="nobr">£<span class="katex">/);
    expect(renderMarkdown('costs \\$$5$ each', { inline: true })).toMatch(/<span class="nobr">\$<span class="katex">/);
    expect(renderMarkdown('so f(x) = 0 ($k > 2$ only)', { inline: true })).toMatch(/<span class="nobr">\(<span class="katex">/);
  });
  it('long maths can still wrap', () => {
    expect(renderMarkdown('so $y = 3x^{3} - 14x^{2} + 16x + 32$.', { inline: true })).not.toContain('nobr');
  });
});
