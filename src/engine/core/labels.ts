/**
 * Clearing up the labels on a finished diagram. Questions are drawn from random numbers, so a label
 * that sits well in one can land on a line, on another label or off the edge in the next. This looks
 * at what's on the diagram, widens it if anything would be cut off, and slides each label the
 * shortest way to a clear spot. Labels with the class dg-fixed (the numbers along an axis) stay put.
 * Nothing but labels ever moves.
 */

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
type Seg = [number, number, number, number];
interface Label {
  box: Box;
  fixed: boolean;
  region: boolean;
  /** where its tag starts in the SVG, and its x and y */
  at: number;
  x: number;
  y: number;
}

/** how far a label may be slid, and the steps tried */
const REACH = 46;
const STEP = 2;
/** clear space kept round a label */
const GAP = 1.5;

const num = (attrs: string, name: string, d = 0): number => {
  const m = new RegExp(`(?:^|\\s)${name}="(-?[\\d.]+)`).exec(attrs);
  return m ? Number(m[1]) : d;
};
const str = (attrs: string, name: string): string => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attrs)?.[1] ?? '';

/** a character's width in ems, near enough for the serif fonts the diagrams use */
function em(c: string): number {
  if (/[iltjfI.,;:'|!()[\]\s]/.test(c)) return 0.33;
  if (/[mwMW°%]/.test(c)) return c === '°' ? 0.4 : 0.85;
  if (/[A-Z+−=<>×≤≥]/.test(c)) return 0.72;
  if (/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻₀₁₂₃₄₅₆₇₈₉]/.test(c)) return 0.35;
  return 0.52;
}

function textBox(attrs: string, body: string): Box {
  const text = body.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const size = /\bdg-small\b/.test(str(attrs, 'class')) ? 12 : 15;
  const w = [...text].reduce((s, c) => s + em(c), 0) * size;
  const x = num(attrs, 'x'),
    y = num(attrs, 'y'),
    anchor = str(attrs, 'text-anchor');
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const up = /[^acegmnopqrsuvwxyz.,\s]/.test(text) ? 0.7 : 0.48,
    down = /[gjpqyQ(),;]/.test(text) ? 0.22 : 0.02;
  return { x0: left, x1: left + w, y0: y - up * size, y1: y + down * size };
}

/** the length of a segment inside a box (0 if it misses) */
function inside([ax, ay, bx, by]: Seg, b: Box): number {
  const dx = bx - ax,
    dy = by - ay;
  let t0 = 0,
    t1 = 1;
  for (const [p, q] of [
    [-dx, ax - b.x0],
    [dx, b.x1 - ax],
    [-dy, ay - b.y0],
    [dy, b.y1 - ay],
  ]) {
    if (p === 0) {
      if (q < 0) return 0;
    } else {
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      if (t0 >= t1) return 0;
    }
  }
  return (t1 - t0) * Math.hypot(dx, dy);
}

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const grow = (b: Box, g: number): Box => ({ x0: b.x0 - g, y0: b.y0 - g, x1: b.x1 + g, y1: b.y1 + g });
const shift = (b: Box, dx: number, dy: number): Box => ({ x0: b.x0 + dx, y0: b.y0 + dy, x1: b.x1 + dx, y1: b.y1 + dy });

function inPolygon(x: number, y: number, pts: [number, number][]): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i],
      [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** An arc "A r r 0 large sweep x y" from a point, as short segments. */
function arc(x0: number, y0: number, r: number, large: number, sweep: number, x1: number, y1: number): [number, number][] {
  const dx = (x0 - x1) / 2,
    dy = (y0 - y1) / 2,
    half = Math.hypot(dx, dy);
  const R = Math.max(r, half);
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, R * R - half * half)) / (half || 1);
  const cx = k * dy + (x0 + x1) / 2,
    cy = -k * dx + (y0 + y1) / 2;
  const a0 = Math.atan2(y0 - cy, x0 - cx);
  let turn = Math.atan2(y1 - cy, x1 - cx) - a0;
  if (sweep && turn < 0) turn += 2 * Math.PI;
  if (!sweep && turn > 0) turn -= 2 * Math.PI;
  return Array.from({ length: 24 }, (_, i) => {
    const a = a0 + (turn * (i + 1)) / 24;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  });
}

interface Shapes {
  segs: Seg[];
  dots: [number, number, number][];
  regions: [number, number][][];
  labels: Label[];
  /** rotated text, which is left alone */
  other: Box[];
  bounds: Box;
}

function read(svg: string): Shapes {
  const segs: Seg[] = [],
    dots: [number, number, number][] = [],
    regions: [number, number][][] = [],
    labels: Label[] = [],
    other: Box[] = [];
  const bounds: Box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const reach = (x: number, y: number) => {
    bounds.x0 = Math.min(bounds.x0, x);
    bounds.x1 = Math.max(bounds.x1, x);
    bounds.y0 = Math.min(bounds.y0, y);
    bounds.y1 = Math.max(bounds.y1, y);
  };
  const path = (pts: [number, number][], closed: boolean) => {
    for (const [x, y] of pts) reach(x, y);
    for (let i = 1; i < pts.length; i++) segs.push([...pts[i - 1], ...pts[i]]);
    if (closed && pts.length > 2) segs.push([...pts[pts.length - 1], ...pts[0]]);
  };
  const body = svg.replace(/<defs>[\s\S]*?<\/defs>/g, (d) => ' '.repeat(d.length));
  const re = /<(line|polyline|polygon|circle|rect|path|text)\b([^>]*?)\/?>(?:([^<]*)<\/text>)?/g;
  for (let m = re.exec(body); m; m = re.exec(body)) {
    const [, tag, attrs, words] = m;
    const cls = str(attrs, 'class');
    if (tag === 'text') {
      const box = textBox(attrs, words ?? '');
      const x = num(attrs, 'x'),
        y = num(attrs, 'y');
      const turned = /rotate\(-?90/.test(attrs);
      if (attrs.includes('transform=')) other.push(turned ? { x0: x + (box.y0 - y), x1: x + (box.y1 - y), y0: y - (box.x1 - x), y1: y - (box.x0 - x) } : box);
      else labels.push({ box, fixed: /\bdg-(fixed|var)\b/.test(cls), region: /\bdg-region\b/.test(cls), at: m.index, x, y });
    } else if (/\bdg-grid\b/.test(cls)) {
      reach(num(attrs, 'x1'), num(attrs, 'y1'));
    } else if (tag === 'line') {
      const a: [number, number] = [num(attrs, 'x1'), num(attrs, 'y1')],
        b: [number, number] = [num(attrs, 'x2'), num(attrs, 'y2')];
      path([a, b], false);
      if (attrs.includes('marker-end=')) dots.push([b[0], b[1], 4]);
    } else if (tag === 'polyline' || tag === 'polygon') {
      const n = (str(attrs, 'points').match(/-?[\d.]+/g) ?? []).map(Number);
      const pts: [number, number][] = [];
      for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
      path(pts, tag === 'polygon');
      if (/\bdg-shade\b/.test(cls)) regions.push(pts);
    } else if (tag === 'circle') {
      const cx = num(attrs, 'cx'),
        cy = num(attrs, 'cy'),
        r = num(attrs, 'r');
      if (r < 5) {
        dots.push([cx, cy, r]);
        reach(cx, cy);
      } else path(Array.from({ length: 36 }, (_, i) => [cx + r * Math.cos((i * Math.PI) / 18), cy + r * Math.sin((i * Math.PI) / 18)]), true);
    } else if (tag === 'rect') {
      const x = num(attrs, 'x'),
        y = num(attrs, 'y'),
        w = num(attrs, 'width'),
        h = num(attrs, 'height');
      path([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true);
    } else {
      // paths here are M, L, A and Z only
      const pts: [number, number][] = [];
      for (const c of str(attrs, 'd').matchAll(/([MLAZ])([^MLAZ]*)/gi)) {
        const n = (c[2].match(/-?[\d.]+/g) ?? []).map(Number);
        const letter = c[1].toUpperCase();
        if ((letter === 'M' || letter === 'L') && n.length >= 2) pts.push([n[0], n[1]]);
        else if (letter === 'A' && n.length >= 7 && pts.length) pts.push(...arc(...pts[pts.length - 1], n[0], n[3], n[4], n[5], n[6]));
      }
      path(pts, /z\s*$/i.test(str(attrs, 'd')));
      if (/\bdg-shade\b/.test(cls)) regions.push(pts);
    }
  }
  return { segs, dots, regions, labels, other, bounds };
}

/** How badly a box sits among the lines, points and other labels: 0 is clear. */
function clash(box: Box, shapes: Pick<Shapes, 'segs' | 'dots'>, others: Box[]): number {
  let cost = 0;
  const near = grow(box, GAP);
  for (const s of shapes.segs) {
    const l = inside(s, near);
    if (l > 0) cost += 6 + 3 * l;
  }
  for (const [x, y, r] of shapes.dots) if (x + r > near.x0 && x - r < near.x1 && y + r > near.y0 && y - r < near.y1) cost += 60;
  for (const o of others) {
    const a = overlap(near, { x0: o.x0 - 5, x1: o.x1 + 5, y0: o.y0 - 1, y1: o.y1 + 1 });
    if (a > 0) cost += 80 + 2 * a;
  }
  return cost;
}

const view = (svg: string): Box => {
  const [x, y, w, h] = (/viewBox="([^"]*)"/.exec(svg)?.[1] ?? '0 0 0 0').split(/\s+/).map(Number);
  return { x0: x, y0: y, x1: x + w, y1: y + h };
};
const r1 = (n: number) => Math.round(n * 10) / 10;

/** The same diagram with its labels clear of everything, and nothing cut off. */
export function clearLabels(svg: string): string {
  const v = view(svg);
  if (!(v.x1 > v.x0)) return svg;
  const shapes = read(svg);
  const { labels, other, regions, bounds } = shapes;
  // wide enough for every line and every label where it was put
  const edge = { ...v };
  const include = (b: Box, g: number) => {
    edge.x0 = Math.min(edge.x0, b.x0 - g);
    edge.y0 = Math.min(edge.y0, b.y0 - g);
    edge.x1 = Math.max(edge.x1, b.x1 + g);
    edge.y1 = Math.max(edge.y1, b.y1 + g);
  };
  if (bounds.x1 > bounds.x0) include(bounds, 2);
  for (const b of [...labels.map((l) => l.box), ...other]) include(b, 3);

  const moves: { at: number; dx: number; dy: number; x: number; y: number }[] = [];
  const place = labels.map((l) => l.box);
  labels.forEach((l, i) => {
    if (l.fixed) return;
    const others = [...place.filter((_, j) => j !== i), ...other];
    const home = l.region ? regions.find((g) => inPolygon((l.box.x0 + l.box.x1) / 2, (l.box.y0 + l.box.y1) / 2, g)) : undefined;
    const around = grow(l.box, REACH + 4);
    const local = { segs: shapes.segs.filter((s) => inside(s, around) > 0), dots: shapes.dots.filter(([x, y]) => x > around.x0 && x < around.x1 && y > around.y0 && y < around.y1) };
    const cost = (dx: number, dy: number) => {
      const b = shift(l.box, dx, dy);
      const out = Math.max(0, edge.x0 - b.x0) + Math.max(0, b.x1 - edge.x1) + Math.max(0, edge.y0 - b.y0) + Math.max(0, b.y1 - edge.y1);
      const away = home && !inPolygon((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, home) ? 90 : 0;
      return clash(b, local, others) + out * 40 + away + Math.hypot(dx, dy) * 0.9;
    };
    let best = { c: cost(0, 0), dx: 0, dy: 0 };
    if (best.c === 0) return;
    for (let dx = -REACH; dx <= REACH; dx += STEP)
      for (let dy = -REACH; dy <= REACH; dy += STEP) {
        const d = Math.hypot(dx, dy);
        if (d > REACH || d * 0.9 >= best.c) continue;
        const c = cost(dx, dy);
        if (c < best.c - 1e-9) best = { c, dx, dy };
      }
    if (!best.dx && !best.dy) return;
    place[i] = shift(l.box, best.dx, best.dy);
    moves.push({ at: l.at, dx: best.dx, dy: best.dy, x: l.x, y: l.y });
  });

  let out = svg;
  for (const m of moves.sort((a, b) => b.at - a.at)) {
    const end = out.indexOf('>', m.at);
    const tag = out.slice(m.at, end).replace(/(\s)x="[^"]*"/, `$1x="${r1(m.x + m.dx)}"`).replace(/(\s)y="[^"]*"/, `$1y="${r1(m.y + m.dy)}"`);
    out = out.slice(0, m.at) + tag + out.slice(end);
  }
  if (edge.x0 < v.x0 || edge.y0 < v.y0 || edge.x1 > v.x1 || edge.y1 > v.y1)
    out = out.replace(/viewBox="[^"]*"/, `viewBox="${r1(edge.x0)} ${r1(edge.y0)} ${r1(edge.x1 - edge.x0)} ${r1(edge.y1 - edge.y0)}"`);
  return out;
}

/** What's still wrong with a diagram's labels, for the tests. */
export function labelProblems(svg: string): string[] {
  const v = view(svg);
  const { labels, other, segs, dots, bounds } = read(svg);
  const out: string[] = [];
  const word = (l: Label) => /^[^>]*>([^<]*)/.exec(svg.slice(l.at))?.[1] ?? '';
  const off = (b: Box) => b.x0 < v.x0 - 1 || b.y0 < v.y0 - 1 || b.x1 > v.x1 + 1 || b.y1 > v.y1 + 1;
  if (bounds.x1 > bounds.x0 && off(bounds)) out.push('a line runs off the edge');
  labels.forEach((l, i) => {
    if (off(l.box)) out.push(`"${word(l)}" is cut off`);
    labels.forEach((o, j) => {
      if (j > i && overlap(l.box, o.box) > 2) out.push(`"${word(l)}" is on "${word(o)}"`);
    });
    if (other.some((o) => overlap(l.box, o) > 2)) out.push(`"${word(l)}" is on a side label`);
    if (l.fixed) return;
    const length = segs.reduce((s, g) => s + inside(g, l.box), 0);
    if (length > 3) out.push(`"${word(l)}" is on a line`);
    if (dots.some(([x, y, r]) => x + r - 1 > l.box.x0 && x - r + 1 < l.box.x1 && y + r - 1 > l.box.y0 && y - r + 1 < l.box.y1)) out.push(`"${word(l)}" is on a point`);
  });
  return out;
}
