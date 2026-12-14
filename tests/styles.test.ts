/** A phone style placed above the plain rule for the same thing does nothing: the later one wins. */
import { readFileSync } from 'node:fs';
import postcss, { type Declaration, type Rule } from 'postcss';
import { expect, it } from 'vitest';

it('no @media style is overridden by a later plain rule', () => {
  const plain: { key: string; line: number }[] = [];
  const media: { key: string; also: string; line: number; text: string }[] = [];
  postcss.parse(readFileSync('src/styles/app.css', 'utf8')).walkRules((rule: Rule) => {
    const at = rule.parent?.type === 'atrule' ? (rule.parent as postcss.AtRule) : null;
    if (at && at.name !== 'media') return;
    rule.each((d) => {
      if (d.type !== 'decl' || (d as Declaration).important) return;
      const line = d.source!.start!.line;
      for (const sel of rule.selectors) {
        if (at) media.push({ key: `${sel}|${d.prop}`, also: `${sel}|${d.prop.split('-')[0]}`, line, text: `line ${line}: ${sel} { ${d.prop} }` });
        else plain.push({ key: `${sel}|${d.prop}`, line });
      }
    });
  });
  expect(media.length).toBeGreaterThan(50);
  expect(media.filter((m) => plain.some((p) => p.line > m.line && (p.key === m.key || p.key === m.also))).map((m) => m.text)).toEqual([]);
});
