/**
 * Tables in questions: drawn as real tables (row headers down the first column, as on exam papers;
 * a two-way table with headers both ways), found even with no blank line round them, read out row
 * by row, and every question with a table renders one.
 */
import { describe, expect, it } from 'vitest';
import { renderMarkdown, tableSpeech } from '../src/lib/markdown';
import { md, table } from '../src/engine/templates/helpers';
import { ALL_TEMPLATES } from '../src/content/templates/all.gen';
import { generateInstance } from '../src/engine/templates/validate';
import { questionSpeech } from '../src/lib/speech';

describe('drawing a table', () => {
  it('labels down the first column become row headers (the exam layout)', () => {
    const html = renderMarkdown(md`The table shows the data.${table([['$x$', 1, 2, 3], ['Frequency', 4, 5, 6]])}Find the mean.`);
    expect(html).toMatch(/^<p>The table shows the data\.<\/p><div class="table-wrap"/);
    expect(html).toContain('<table class="md-table md-rows" role="table" style="--cols:4;--rows:2">');
    expect(html).not.toContain('<thead');
    expect(html.match(/<th scope="row" role="rowheader"/g)).toHaveLength(2);
    expect(html).toContain('<th scope="row" role="rowheader">Frequency</th><td role="cell">4</td>');
    // a header that is only maths is named in words (typeset maths alone gives it no name)
    expect(html).toContain('<th scope="row" role="rowheader" aria-label="x">');
    expect(html).toMatch(/<\/div><p>Find the mean\.<\/p>$/);
    // no stray backslash-n, no leftover bars
    expect(html).not.toMatch(/\\n|\|/);
  });

  it('a two-way table has headers across the top and down the side', () => {
    const html = renderMarkdown(table([['', 'Football', 'Netball', 'Total'], ['Year 12', 3, 4, 7], ['Total', 5, 6, 11]], { head: true }));
    expect(html).toContain('<thead role="rowgroup"><tr role="row"><td role="cell"></td><th scope="col" role="columnheader">Football</th>');
    expect(html).toContain('<th scope="row" role="rowheader">Year 12</th>');
    expect(html).not.toContain('md-rows');
  });

  it('finds a table with no blank line round it, and skips empty blocks', () => {
    const html = renderMarkdown('The data are:\n| $t$ | 1 | 2 |\n| $y$ | 3 | 4 |\nThe line is shown.\n\n\n');
    expect(html).toMatch(/^<p>The data are:<\/p><div class="table-wrap".*<\/div><p>The line is shown\.<\/p>$/);
    expect(renderMarkdown('One.\n\n\n\nTwo.')).toBe('<p>One.</p><p>Two.</p>');
  });

  it('maths in a cell is typeset', () => {
    expect(renderMarkdown(table([['$\\mathrm{P}(X = x)$', '$a$', '0.2']]))).toContain('class="katex"');
  });

  it('is read out row by row', () => {
    expect(tableSpeech(['| x | 1 | 2 |', '| Frequency | 4 | |'])).toBe('x: 1, 2. Frequency: 4, blank.');
    expect(tableSpeech(['| | Tea | Coffee |', '|---|---|---|', '| Year 12 | 3 | 4 |'])).toBe('Year 12: Tea 3, Coffee 4.');
  });
});

describe('every question with a table', () => {
  const ids = [
    'p2.10.trapezium-rule-from-data-in-context',
    'p2.11.trapezium-rule',
    'p2.11.trapezium-over-under',
    'sm1.1.stratified-sample',
    'sm1.2.mean-sd-frequency-table',
    'sm1.2.grouped-mean-sd',
    'sm1.2.median-interpolation',
    'sm1.3.histogram-frequency-density',
    'sm1.3.histogram-estimate-range',
    'sm1.6.discrete-two-unknowns',
    'sm2.1.pmcc-calculate-interpret',
    'sm2.1.long-exponential-model-and-correlation-test',
    'sm2.2.two-way-table-conditional',
  ];
  const withTables = ALL_TEMPLATES.filter((t) => ids.includes(t.id));

  it('the known table questions are all here', () => {
    expect(withTables.map((t) => t.id).sort()).toEqual([...ids].sort());
  });

  it('no other question has a table that is not drawn as one', () => {
    for (const t of ALL_TEMPLATES.filter((x) => !ids.includes(x.id)))
      for (const seed of [1, 2]) {
        const s = generateInstance(t, seed).stem ?? '';
        expect(/^\s*\|.*\|\s*$/m.test(s) && !renderMarkdown(s).includes('<table'), t.id).toBe(false);
      }
  });

  it.each(withTables.map((t) => [t.id, t] as const))('%s shows its table as a table, on its own', (_id, t) => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const inst = generateInstance(t, seed);
      const html = renderMarkdown(inst.stem ?? '');
      expect(html, `seed ${seed}`).toContain('<table class="md-table');
      // nothing of the table left as text
      expect(html.replace(/<[^>]+>/g, ''), `seed ${seed}`).not.toMatch(/\|\s*-{2,}|\\n/);
      // and read aloud as a table
      expect(questionSpeech(inst, 1)).toContain('Table.');
    }
  });
});
