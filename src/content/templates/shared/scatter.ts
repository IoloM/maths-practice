/** Scatter diagrams and paired data for the correlation questions. */
import { esc } from '../../../engine/core/svg';
import type { Rng } from '../../../engine/core/rng';

export type Pt = [number, number];

/** round step (1, 2 or 5 × 10ⁿ) that gives about `n` ticks over a span */
function niceStep(span: number, n = 5): number {
  const raw = span / n,
    p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw * 0.999)!;
}
const tidy = (v: number) => `${Number(v.toPrecision(6))}`.replace('-', '−');

/** A scatter diagram with ticks on both axes. `rings` draws a circle round chosen points (by index). */
export function scatterSvg(pts: readonly Pt[], o: { x: string; y: string; rings?: number[] }): string {
  const W = 380,
    H = 270,
    L = 58,
    R = 14,
    T = 16,
    B = 48;
  const fit = (vs: number[]): [number, number, number] => {
    const lo = Math.min(...vs),
      hi = Math.max(...vs),
      s = niceStep(hi - lo || 1);
    const start = Math.floor(lo / s - 0.25) * s;
    // positive data never need an axis that starts below zero
    return [lo >= 0 ? Math.max(0, start) : start, Math.ceil(hi / s + 0.25) * s, s];
  };
  const [x0, x1, xs] = fit(pts.map((p) => p[0])),
    [y0, y1, ys] = fit(pts.map((p) => p[1]));
  const n = (v: number) => Math.round(v * 10) / 10;
  const X = (x: number) => n(L + ((x - x0) / (x1 - x0)) * (W - L - R)),
    Y = (y: number) => n(H - B - ((y - y0) / (y1 - y0)) * (H - T - B));
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="dg" role="img">`];
  out.push(`<line class="dg-axis" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/><line class="dg-axis" x1="${L}" y1="${H - B}" x2="${L}" y2="${T}"/>`);
  for (let v = x0; v <= x1 + xs / 1e6; v += xs) out.push(`<line class="dg-axis" x1="${X(v)}" y1="${H - B}" x2="${X(v)}" y2="${H - B + 4}"/><text class="dg-label dg-small dg-fixed" x="${X(v)}" y="${H - B + 17}" text-anchor="middle">${tidy(v)}</text>`);
  for (let v = y0; v <= y1 + ys / 1e6; v += ys) out.push(`<line class="dg-axis" x1="${L - 4}" y1="${Y(v)}" x2="${L}" y2="${Y(v)}"/><text class="dg-label dg-small dg-fixed" x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${tidy(v)}</text>`);
  for (const p of pts) out.push(`<circle class="dg-point" cx="${X(p[0])}" cy="${Y(p[1])}" r="3.6"/>`);
  for (const i of o.rings ?? []) out.push(`<circle class="dg-axis" fill="none" cx="${X(pts[i][0])}" cy="${Y(pts[i][1])}" r="8"/>`);
  out.push(`<text class="dg-label dg-small dg-fixed" x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle">${esc(o.x)}</text>`);
  out.push(`<text class="dg-label dg-small dg-fixed" x="14" y="${(T + H - B) / 2}" text-anchor="middle" transform="rotate(-90 14 ${(T + H - B) / 2})">${esc(o.y)}</text></svg>`);
  return out.join('');
}

/** roughly normal, mean 0 and standard deviation about 1 */
export function noise(r: Rng): number {
  return (r.real(-1, 1, 3) + r.real(-1, 1, 3) + r.real(-1, 1, 3)) as number;
}
const to = (v: number, dp: number) => Number(v.toFixed(dp));

/** n pairs spread across [x0, x1] about a line from y0 to y1; `scatter` is the size of the noise as a fraction of the rise */
export function pairs(r: Rng, n: number, x: [number, number], y: [number, number], scatter: number, dp: [number, number] = [0, 0]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5 + 0.4 * r.real(-1, 1, 3)) / n;
    out.push([to(x[0] + u * (x[1] - x[0]), dp[0]), to(y[0] + u * (y[1] - y[0]) + noise(r) * scatter * Math.abs(y[1] - y[0]), dp[1])]);
  }
  return out;
}

/** Σx, Σy, Σx², Σy², Σxy — for checking a correlation coefficient without the function that made it */
export function sums(pts: readonly Pt[]) {
  const s = { n: pts.length, x: 0, y: 0, xx: 0, yy: 0, xy: 0 };
  for (const [x, y] of pts) {
    s.x += x;
    s.y += y;
    s.xx += x * x;
    s.yy += y * y;
    s.xy += x * y;
  }
  return { ...s, Sxx: s.xx - (s.x * s.x) / s.n, Syy: s.yy - (s.y * s.y) / s.n, Sxy: s.xy - (s.x * s.y) / s.n };
}
export const rFromSums = (pts: readonly Pt[]) => {
  const s = sums(pts);
  return s.Sxy / Math.sqrt(s.Sxx * s.Syy);
};
