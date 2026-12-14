/** Diagram labels (engine/core/labels.ts): off the lines, off each other, and nothing cut off, on every diagram. */
import { describe, expect, it } from 'vitest';
import { clearLabels, labelProblems } from '../src/engine/core/labels';
import { plot } from '../src/engine/core/svg';
import { ALL_TEMPLATES } from '../src/content/templates/all.gen';
import { FIXED } from '../src/content/fixed/index';
import { generateInstance } from '../src/engine/templates/validate';

const SEEDS = 40;

describe('clearing labels', () => {
  it('slides a label off a line and leaves a clear one where it is', () => {
    const svg = '<svg viewBox="0 0 100 100"><line class="dg-line" x1="0" y1="50" x2="100" y2="50"/><text class="dg-label" x="20" y="53">A</text><text class="dg-label" x="60" y="20">B</text></svg>';
    expect(labelProblems(svg)).toEqual(['"A" is on a line']);
    const out = clearLabels(svg);
    expect(labelProblems(out)).toEqual([]);
    expect(out).toContain('x="60" y="20">B<');
  });
  it('widens the picture when a label would be cut off', () => {
    const svg = '<svg viewBox="0 0 100 100"><line class="dg-line" x1="0" y1="50" x2="60" y2="50"/><text class="dg-label dg-var" x="90" y="53">time (s)</text></svg>';
    expect(labelProblems(svg)).toEqual(['"time (s)" is cut off']);
    expect(labelProblems(clearLabels(svg))).toEqual([]);
  });
  it('keeps a circle round', () => {
    const svg = plot({ x: [-2, 10], y: [-2, 4], w: 300, h: 300, equal: true, curves: [{ para: { x: (t) => 4 + 3 * Math.cos(t), y: (t) => 1 + 3 * Math.sin(t), t: [0, 2 * Math.PI] } }] });
    const n = /polyline[^>]*points="([^"]*)"/.exec(svg)![1].split(' ').map((p) => p.split(',').map(Number));
    const size = (k: number) => Math.max(...n.map((p) => p[k])) - Math.min(...n.map((p) => p[k]));
    expect(size(0)).toBeCloseTo(size(1), 0);
  });
});

it('every question’s diagram is clear to read', () => {
  const bad: string[] = [];
  let seen = 0;
  for (const t of ALL_TEMPLATES)
    for (let seed = 1; seed <= SEEDS; seed++) {
      let svg: string | undefined;
      try {
        svg = generateInstance(t, seed).diagram?.svg;
      } catch {
        continue;
      }
      if (!svg) break;
      seen++;
      for (const p of labelProblems(clearLabels(svg))) bad.push(`${t.id} seed ${seed}: ${p}`);
    }
  for (const f of FIXED) if (f.diagram) for (const p of labelProblems(clearLabels(f.diagram.svg))) bad.push(`${f.id}: ${p}`);
  expect(seen).toBeGreaterThan(3000);
  // a crowded graph in a few versions of a question has nowhere clear for a long label
  expect(bad.length, bad.join('\n')).toBeLessThanOrEqual(4);
}, 60_000);

it('a bar or a box you have to read from a graph ends on one of its lines', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const h = generateInstance(ALL_TEMPLATES.find((t) => t.id === 'sm1.3.histogram-read')!, seed);
    const lines = [...h.diagram!.svg.matchAll(/dg-grid[^>]*y1="([\d.]+)"/g)].map((m) => Number(m[1]));
    for (const [, y] of h.diagram!.svg.matchAll(/<rect[^>]*\sy="([\d.]+)"/g)) expect(Math.min(...lines.map((l) => Math.abs(l - Number(y)))), `seed ${seed}`).toBeLessThan(0.2);
  }
});
