/** Pure Year 2, Chapter 6 — more sec, cosec and cot: ratios, graphs, identities, inverse functions, and equations that lead to R sin(x ± α). */
import { Q, surdSimplify } from '../../../engine/core/rational';
import { evaluate, num } from '../../../engine/core/expr';
import { expect, expectClose } from '../../../engine/core/numeric';
import { fmtDP, fmtNum, fmtSF } from '../../../engine/core/format';
import { plot } from '../../../engine/core/svg';
import { answerTex } from '../../../engine/marking/mark';
import type { CoordSpec, ExactSpec, ExprSpec, IntervalSpec, ListSpec, NumericSpec } from '../../../engine/marking/types';
import { A1, B1, M1, ans, defineTemplate, dM1, err, iv, md, part } from '../../../engine/templates/helpers';
import type { Instance, Template } from '../../../engine/templates/types';
import { ex, sumTex } from '../shared/calculus';
import { piTex, solveTrigDeg, type TrigF } from '../shared/trig';

const D = Math.PI / 180;
const exq = (q: Q | number) => num(Q.from(q));
const valOf = (s: ExactSpec | NumericSpec) => (s.type === 'exact' ? evaluate(s.value) : s.value);
const numOf = (i: Instance, k: number) => valOf(i.parts[k].answer as ExactSpec | NumericSpec);
const whole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
const degList = (xs: number[], v = 'x') => ans.list(xs.map((x) => (whole(x) ? ans.exact(exq(Math.round(x))) : ans.num(x, { dp: 1 }))), { v, angle: 'deg' });
const surdTex = (n: number) => {
  const [a, b] = surdSimplify(n);
  return b === 1 ? `${a}` : `${a === 1 ? '' : a}\\sqrt{${b}}`;
};
const coef = (k: number) => (k === 1 ? '' : k === -1 ? '-' : `${k}`);
/** number of zeros of a continuous f on [lo, hi): sign changes on a fine grid, moved off the round numbers so no zero lands on it */
function countZeros(f: (x: number) => number, lo: number, hi: number, n = 36000): number {
  let c = 0;
  const h = (hi - lo) / n,
    s = lo - 0.0137 * h;
  for (let i = 0; i < n; i++) if (f(s + i * h) * f(s + (i + 1) * h) < 0) c++;
  return c;
}

type Rec = 'sec' | 'cosec' | 'cot';
const REC: Record<Rec, { tex: string; base: TrigF; baseTex: string }> = {
  sec: { tex: '\\sec', base: 'cos', baseTex: '\\cos' },
  cosec: { tex: '\\operatorname{cosec}', base: 'sin', baseTex: '\\sin' },
  cot: { tex: '\\cot', base: 'tan', baseTex: '\\tan' },
};

// ---------------------------------------------------------------- 6.1 one ratio given, find sec, cosec and cot exactly
const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [4, 3, 5],
  [5, 12, 13],
  [12, 5, 13],
  [8, 15, 17],
  [15, 8, 17],
  [7, 24, 25],
  [24, 7, 25],
];
const QUADS = [
  { name: md`$\theta$ is acute`, s: 1, c: 1, where: 'first' },
  { name: md`$\theta$ is obtuse`, s: 1, c: -1, where: 'second' },
  { name: md`$180^{\circ} < \theta < 270^{\circ}$`, s: -1, c: -1, where: 'third' },
  { name: md`$270^{\circ} < \theta < 360^{\circ}$`, s: -1, c: 1, where: 'fourth' },
];

const fromRatio = defineTemplate({
  id: 'p2.6.reciprocal-ratios-from-one-ratio',
  family: 'p2.6.reciprocal-functions',
  title: 'Given one trig ratio and the quadrant, find sec, cosec and cot exactly',
  spec: ['P5.4', 'P5.5'],
  chapter: 'P2.6',
  sections: ['6.1', '6.3'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 2,
  marks: 5,
  time: 5,
  commands: ['Find'],
  tags: ['sec', 'cosec', 'cot', 'exact values', 'CAST diagram'],
  generate(r) {
    const [o, a, h] = r.pick(TRIPLES);
    const qd = r.pick(QUADS);
    const given = r.pick(['sin', 'cos', 'tan'] as const);
    const S = Q.of(qd.s * o, h),
      C = Q.of(qd.c * a, h),
      T = S.div(C);
    const G = { sin: S, cos: C, tan: T }[given];
    const SEC = ans.exact(exq(C.inv()), ['exact']),
      CSC = ans.exact(exq(S.inv()), ['exact']),
      COT = ans.exact(exq(T.inv()), ['exact']);
    const sides = md`Draw a right-angled triangle with sides $${o}$, $${a}$ and $${h}$ ($${o}^{2} + ${a}^{2} = ${h}^{2}$).`;
    const signs = md`In the ${qd.where} quadrant $\sin\theta$ is ${qd.s > 0 ? 'positive' : 'negative'} and $\cos\theta$ is ${qd.c > 0 ? 'positive' : 'negative'}.`;
    return {
      stem: md`Given that $\${given} \theta = ${G.toLatex()}$ and that ${qd.name}, find the exact value of`.replace('\\${given}', `\\${given}`),
      parts: [
        part({ label: 'a', marks: 2, prompt: md`$\sec\theta$`, answer: SEC, scheme: [M1(md`Finds $\cos\theta$ from a right-angled triangle or an identity`), A1(md`$${C.inv().toLatex()}$`)], hints: [sides, signs, md`$\sec\theta = \dfrac{1}{\cos\theta}$`], errors: [err('sign', ans.exact(exq(C.inv().neg())), md`Check the sign of $\cos\theta$ in the ${qd.where} quadrant.`, 1)], solution: [`${sides} ${signs}`, md`$\cos\theta = ${C.toLatex()}$, so $\sec\theta = \dfrac{1}{\cos\theta} = ${answerTex(SEC)}$`] }),
        part({ label: 'b', marks: 1, prompt: md`$\operatorname{cosec}\theta$`, answer: CSC, scheme: [B1(md`$${S.inv().toLatex()}$`)], hints: [md`$\operatorname{cosec}\theta = \dfrac{1}{\sin\theta}$`, signs, md`$\sin\theta = ${S.toLatex()}$`], solution: [md`$\sin\theta = ${S.toLatex()}$, so $\operatorname{cosec}\theta = ${answerTex(CSC)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`$\cot\theta$`, answer: COT, scheme: [M1(md`Uses $\cot\theta = \dfrac{\cos\theta}{\sin\theta}$ or $\dfrac{1}{\tan\theta}$`), A1(md`$${T.inv().toLatex()}$`)], hints: [md`$\cot\theta = \dfrac{\cos\theta}{\sin\theta}$`, signs, 'Divide your two fractions.'], errors: [err('tan-not-cot', ans.exact(exq(T)), md`That is $\tan\theta$: $\cot\theta$ is its reciprocal.`, 1)], solution: [md`$\cot\theta = \dfrac{\cos\theta}{\sin\theta} = \left(${C.toLatex()}\right) \div \left(${S.toLatex()}\right) = ${answerTex(COT)}$`] }),
      ],
      params: { given, g: G.value, s: qd.s, c: qd.c },
    };
  },
  verify(inst) {
    const { given, g, s, c } = inst.params as { given: 'sin' | 'cos' | 'tan'; g: number; s: number; c: number };
    // rebuild the angle from its quadrant and the given ratio
    const acute = given === 'sin' ? Math.asin(Math.abs(g)) : given === 'cos' ? Math.acos(Math.abs(g)) : Math.atan(Math.abs(g));
    const th = s > 0 ? (c > 0 ? acute : Math.PI - acute) : c < 0 ? Math.PI + acute : 2 * Math.PI - acute;
    expectClose({ sin: Math.sin, cos: Math.cos, tan: Math.tan }[given](th), g, 'given ratio');
    expectClose(numOf(inst, 0), 1 / Math.cos(th), 'sec');
    expectClose(numOf(inst, 1), 1 / Math.sin(th), 'cosec');
    expectClose(numOf(inst, 2), 1 / Math.tan(th), 'cot');
  },
});

// ---------------------------------------------------------------- 6.3 sec(bx + c) = k and friends
const simpleSolve = defineTemplate({
  id: 'p2.6.solve-simple-reciprocal-equation',
  family: 'p2.6.reciprocal-functions',
  title: 'Solve sec(bx + c) = k, cosec(bx + c) = k or cot(bx + c) = k',
  spec: ['P5.4', 'P5.7'],
  chapter: 'P2.6',
  sections: ['6.3'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 2,
  marks: 4,
  time: 5,
  commands: ['Solve'],
  tags: ['sec', 'cosec', 'cot', 'trigonometric equations'],
  generate(r) {
    const f = r.pick(['sec', 'cosec', 'cot'] as const);
    const k = f === 'cot' ? r.pick([0.5, 0.8, 1.5, 2, 3, -0.4, -0.5, -2, -2.5]) : r.pick([1.25, 1.5, 1.6, 2, 2.5, 3, 4, -1.25, -1.5, -2, -2.4, -3, -5]);
    const b = r.pick([1, 2, 3]),
      c = r.pick([0, 0, 10, 20, 30, 40, -10, -20, -35]);
    r.require(b > 1 || c !== 0);
    const hi = b === 1 ? 360 : 180;
    const K = Q.from(k).inv();
    const base = REC[f];
    const xs = solveTrigDeg(base.base, K.value, b, c, 0, hi);
    r.require(xs.length >= 2 && xs.length <= 6 && xs.every((x) => x > 0.5 && x < hi - 0.5));
    const argT = `${b === 1 ? '' : b}x${c === 0 ? '' : c > 0 ? ` + ${c}^{\\circ}` : ` - ${-c}^{\\circ}`}`;
    const arg = c === 0 ? ` ${argT}` : `\\left(${argT}\\right)`;
    const L = degList(xs);
    const us = xs.map((x) => b * x + c);
    const naive = solveTrigDeg(base.base, k, b, c, 0, hi);
    return {
      parts: [
        part({
          label: '',
          marks: 4,
          prompt: md`Solve, for $0 \leqslant x < ${hi}^{\circ}$, the equation $${base.tex}${arg} = ${fmtNum(k)}$, giving your answers to 1 decimal place.`,
          answer: L,
          scheme: [M1(md`Writes the equation as $${base.baseTex}${arg} = ${K.toLatex()}$`), A1(md`One correct value of $${argT}$, e.g. $${fmtNum(us[0], 1)}^{\circ}$`), dM1(md`Finds the other values of $${argT}$ in the interval, then solves for $x$`), A1(md`$${answerTex(L)}$`)],
          hints: [md`$${base.tex}\theta = \dfrac{1}{${base.baseTex}\theta}$, so take reciprocals of both sides.`, md`Solve $${base.baseTex}${arg} = ${K.toLatex()}$.`, md`$0 \leqslant x < ${hi}^{\circ}$ means $${c}^{\circ} \leqslant ${argT} < ${b * hi + c}^{\circ}$: list every value in that range first.`],
          errors: f === 'cot' && naive.length ? [err('not-reciprocal', degList(naive), md`$\cot\theta = \dfrac{1}{\tan\theta}$, so $\tan${arg}$ is the reciprocal of $${fmtNum(k)}$.`, 0)] : [],
          solution: [md`$${base.baseTex}${arg} = \dfrac{1}{${fmtNum(k)}} = ${K.toLatex()}$`, md`In the range $${c}^{\circ} \leqslant ${argT} < ${b * hi + c}^{\circ}$: $\;${argT} = ${us.map((u) => `${fmtNum(u, 1)}^{\\circ}`).join(',\\; ')}$`, md`$${answerTex(L)}$`],
        }),
      ],
      params: { f, k, b, c, hi },
    };
  },
  verify(inst) {
    const { f, k, b, c, hi } = inst.params as { f: Rec; k: number; b: number; c: number; hi: number };
    const xs = (inst.parts[0].answer as ListSpec).items.map(valOf);
    // sec: 1 = k cos; cosec: 1 = k sin; cot: cos = k sin — no asymptotes to step over
    const g = (x: number) => {
      const u = (b * x + c) * D;
      return f === 'sec' ? k * Math.cos(u) - 1 : f === 'cosec' ? k * Math.sin(u) - 1 : k * Math.sin(u) - Math.cos(u);
    };
    for (const x of xs) expect(Math.abs(g(x)) < 1e-8, `x = ${x}`);
    expect(countZeros(g, 0, hi) === xs.length, 'every solution found');
  },
});

// ---------------------------------------------------------------- 6.2 translated and stretched sec and cosec graphs
const graphShift = defineTemplate({
  id: 'p2.6.translated-reciprocal-graph',
  family: 'p2.6.reciprocal-graphs',
  title: 'Graph of y = b sec(x − c) or y = b cosec(x − c): asymptotes, turning point, when there are no solutions',
  spec: ['P5.4', 'P2.9', 'P5.3'],
  chapter: 'P2.6',
  sections: ['6.2'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 3,
  marks: 6,
  time: 7,
  commands: ['Find', 'Write down'],
  tags: ['sec', 'cosec', 'graphs', 'asymptotes', 'transformations', 'diagram'],
  generate(r) {
    const f = r.pick(['sec', 'cosec'] as const);
    const c = r.pick([20, 25, 30, 35, 40, 45, 50, 60, 70, 75]) * (f === 'cosec' ? r.sign() : 1);
    const b = r.int(2, 6);
    const shift = c > 0 ? `x - ${c}^{\\circ}` : `x + ${-c}^{\\circ}`;
    const base = REC[f];
    const yTex = `${b}${base.tex}\\left(${shift}\\right)`;
    const norm = (x: number) => ((x % 360) + 360) % 360;
    const asy = (f === 'sec' ? [90 + c, 270 + c] : [c, 180 + c]).map(norm).sort((p, q) => p - q);
    const xMin = norm(f === 'sec' ? c : 90 + c),
      xMax = norm(f === 'sec' ? 180 + c : 270 + c);
    r.require([...asy, xMin, xMax].every((x) => x > 5 && x < 355));
    const As = ans.list(asy.map((x) => ans.exact(exq(x))), { v: 'x', angle: 'deg' });
    const MinPt: CoordSpec = ans.coord(ans.exact(exq(xMin)), ans.exact(exq(b)));
    const None: IntervalSpec = ans.interval([iv(exq(-b), exq(b), false, false)], 'k');
    const fn = (x: number) => b / (f === 'sec' ? Math.cos((x - c) * D) : Math.sin((x - c) * D));
    const svg = plot({ x: [0, 395], y: [-4.2 * b, 4.2 * b], w: 400, h: 260, curves: [{ f: fn, from: 0, to: 360 }], xTicks: [90, 180, 270, 360].map((v) => ({ v, label: `${v}°` })), vlines: asy.map((x) => ({ x, dash: true })) });
    const wrongC = norm(f === 'sec' ? -c : 90 - c);
    return {
      stem: md`The diagram shows the curve $C$ with equation $y = ${yTex}$, $0 \leqslant x \leqslant 360^{\circ}$, and its asymptotes.`,
      diagram: { svg, alt: `The graph of ${b} ${f} of (x ${c > 0 ? '−' : '+'} ${Math.abs(c)} degrees) from 0 to 360 degrees, in separate branches with two vertical asymptotes shown dashed.` },
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find the equations of the two asymptotes, as values of $x$.`, answer: As, scheme: [M1(md`Uses $${base.baseTex}\left(${shift}\right) = 0$`), A1(md`$${answerTex(As)}$`)], hints: [md`$${base.tex}\theta = \dfrac{1}{${base.baseTex}\theta}$ is not defined where $${base.baseTex}\theta = 0$.`, md`Solve $${base.baseTex}\left(${shift}\right) = 0$.`, md`The stretch by $${b}$ does not move the asymptotes, but the translation does.`], solution: [md`$y$ is not defined where $${base.baseTex}\left(${shift}\right) = 0$, so $${shift} = ${f === 'sec' ? '90^{\\circ}, 270^{\\circ}, \\dots' : '0^{\\circ}, 180^{\\circ}, 360^{\\circ}, \\dots'}$`, md`$${answerTex(As)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the coordinates of the minimum point on the part of $C$ above the $x$-axis.`, answer: MinPt, scheme: [B1(md`$y = ${b}$`), B1(md`$x = ${xMin}^{\circ}$`)], hints: [md`The least positive value of $${base.tex}\theta$ is $1$.`, md`That happens when $${base.baseTex}\left(${shift}\right) = 1$.`, md`$y = ${b} \times 1$`], errors: [err('wrong-way', ans.coord(ans.exact(exq(wrongC)), ans.exact(exq(b))), md`$${shift}$ translates the graph to the ${c > 0 ? 'right' : 'left'}.`, 1)], solution: [md`The minimum is where $${base.baseTex}\left(${shift}\right) = 1$, so $${shift} = ${f === 'sec' ? '0^{\\circ}' : '90^{\\circ}'}$${f === 'cosec' || c > 0 ? '' : ' or $360^{\\circ}$'}, and $y = ${b} \times 1$`, md`Minimum point $${answerTex(MinPt)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the set of values of $k$ for which the equation $${yTex} = k$ has no solutions.`, answer: None, scheme: [M1(md`Uses $\left|${base.tex}\theta\right| \geqslant 1$`), A1(md`$${answerTex(None)}$`)], hints: ['Think of the horizontal line y = k on the graph.', md`$${base.tex}\theta$ never takes a value between $-1$ and $1$.`, md`The gap between the two parts of the graph runs from $y = -${b}$ to $y = ${b}$.`], errors: [err('includes-ends', ans.interval([iv(exq(-b), exq(b), true, true)], 'k'), md`When $k = ${b}$ or $k = -${b}$ the line touches the curve, so there is a solution.`, 1)], solution: [md`$${base.tex}\theta \leqslant -1$ or $${base.tex}\theta \geqslant 1$, so $y \leqslant -${b}$ or $y \geqslant ${b}$. The line $y = k$ misses the curve in the gap between.`, md`$${answerTex(None)}$`] }),
      ],
      params: { f, b, c },
    };
  },
  verify(inst) {
    const { f, b, c } = inst.params as { f: string; b: number; c: number };
    const y = (x: number) => b / (f === 'sec' ? Math.cos((x - c) * D) : Math.sin((x - c) * D));
    for (const x of (inst.parts[0].answer as ListSpec).items.map(valOf)) expect(Math.abs(y(x + 1e-7)) > 1e5 && x >= 0 && x <= 360, 'asymptote');
    const P = inst.parts[1].answer as CoordSpec;
    const px = valOf(P.x);
    expectClose(y(px), valOf(P.y), 'on the curve');
    expect(y(px) > 0 && y(px - 1) > y(px) && y(px + 1) > y(px), 'minimum above the axis');
    let least = Infinity;
    for (let x = 0.05; x < 360; x += 0.1) least = Math.min(least, Math.abs(y(x)));
    expect(Math.abs(least - b) < 1e-3, 'no values of y between −b and b');
  },
});

// ---------------------------------------------------------------- 6.5 f(x) = a + b arcsin x: range, inverse, solving
const ARC = [
  { v: Q.of(1, 2), asin: Q.of(1, 6), acos: Q.of(1, 3), tex: '\\frac{1}{2}' },
  { v: Q.of(-1, 2), asin: Q.of(-1, 6), acos: Q.of(2, 3), tex: '-\\frac{1}{2}' },
  { v: null, n: Math.SQRT1_2, asin: Q.of(1, 4), acos: Q.of(1, 4), tex: '\\frac{\\sqrt{2}}{2}' },
  { v: null, n: Math.sqrt(3) / 2, asin: Q.of(1, 3), acos: Q.of(1, 6), tex: '\\frac{\\sqrt{3}}{2}' },
  { v: null, n: -Math.sqrt(3) / 2, asin: Q.of(-1, 3), acos: Q.of(5, 6), tex: '-\\frac{\\sqrt{3}}{2}' },
] as const;

/** a + qπ as LaTeX */
const plusPi = (a: number, q: Q) => (q.isZero ? `${a}` : a === 0 ? piTex(q) : `${a}${q.sign < 0 ? ' - ' : ' + '}${piTex(q.abs())}`);

const arcFunction = defineTemplate({
  id: 'p2.6.arcsin-arccos-function',
  family: 'p2.6.inverse-trig',
  title: 'f(x) = a + b arcsin x or a + b arccos x: range, solving, and the inverse function',
  spec: ['P5.4', 'P2.8'],
  chapter: 'P2.6',
  sections: ['6.5'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 4,
  marks: 8,
  time: 10,
  commands: ['Find', 'Solve'],
  tags: ['arcsin', 'arccos', 'inverse functions', 'range', 'exact values'],
  generate(r) {
    const f = r.pick(['arcsin', 'arccos'] as const);
    const a = r.intNZ(-4, 6),
      b = r.int(2, 6);
    const P = r.pick(ARC);
    const lo = f === 'arcsin' ? Q.of(-b, 2) : Q.ZERO,
      hi = f === 'arcsin' ? Q.of(b, 2) : Q.of(b);
    const u = f === 'arcsin' ? P.asin : P.acos;
    const K = u.mul(b);
    const fTex = `${a === 0 ? '' : `${a} + `}${b}\\${f} x`;
    const back = f === 'arcsin' ? '\\sin' : '\\cos';
    const RNG: IntervalSpec = ans.interval([iv(ex(plusPi(a, lo)), ex(plusPi(a, hi)), true, true)], 'y', { display: '\\mathrm{f}(x)', aliases: ['f(x)', 'f', 'y'] });
    const X: ExactSpec = ans.exact(ex(P.tex), ['exact'], { label: 'x =' });
    const inner = a === 0 ? `\\frac{x}{${b}}` : `\\frac{${sumTex([[1, 'x'], [-a, '']])}}{${b}}`;
    const INV: ExprSpec = ans.expr(ex(`${back}\\left(${inner}\\right)`), ['x'], { domain: { x: [a + lo.value * Math.PI + 0.1, a + hi.value * Math.PI - 0.1] } });
    const kTex = plusPi(a, K);
    const principal = f === 'arcsin' ? md`$-\dfrac{\pi}{2} \leqslant \arcsin x \leqslant \dfrac{\pi}{2}$` : md`$0 \leqslant \arccos x \leqslant \pi$`;
    return {
      stem: md`The function $\mathrm{f}$ is defined by $\mathrm{f}(x) = ${fTex}$, $\;-1 \leqslant x \leqslant 1$, where angles are measured in radians.`,
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find the range of $\mathrm{f}$, giving exact values.`, answer: RNG, scheme: [M1(md`Uses ${principal}`), A1(md`$${answerTex(RNG)}$`)], hints: [principal, md`Multiply through by $${b}$${a === 0 ? '' : md`, then add $${a}$`}.`, 'Both end values are reached, at x = −1 and x = 1.'], solution: [principal, md`Multiply by $${b}$${a === 0 ? '' : md` and add $${a}$`}: $\;${answerTex(RNG)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`Solve the equation $\mathrm{f}(x) = ${kTex}$, giving your answer in exact form.`, answer: X, scheme: [M1(md`Rearranges to $\${f} x = \dots$`.replace('\\${f}', `\\${f}`)), A1(md`$\${f} x = ${piTex(u)}$`.replace('\\${f}', `\\${f}`)), A1(md`$${answerTex(X)}$`)], hints: [md`Make $\${f} x$ the subject first.`.replace('\\${f}', `\\${f}`), md`$\${f} x = ${piTex(u)}$`.replace('\\${f}', `\\${f}`), md`Then $x = ${back}\left(${piTex(u)}\right)$.`], solution: [md`$${fTex} = ${kTex} \Rightarrow ${b}\${f} x = ${piTex(K)} \Rightarrow \${f} x = ${piTex(u)}$`.split('\\${f}').join(`\\${f}`), md`$x = ${back}\left(${piTex(u)}\right)$, so $${answerTex(X)}$`] }),
        part({ label: 'c', marks: 3, prompt: md`Find $\mathrm{f}^{-1}(x)$.`, answer: INV, scheme: [M1(md`Writes $y = ${fTex}$ and starts to make $x$ the subject`), A1(md`$\${f} x = \dfrac{${sumTex([[1, 'y'], [-a, '']])}}{${b}}$`.replace('\\${f}', `\\${f}`)), A1(md`$\mathrm{f}^{-1}(x) = ${answerTex(INV)}$`)], hints: [md`Write $y = ${fTex}$ and make $x$ the subject.`, md`Undo the ${a === 0 ? 'multiplying' : 'adding, then the multiplying'}, then undo $\${f}$ with $${back}$.`.replace('\\${f}', `\\${f}`), 'Swap the letters at the end so the answer is in terms of x.'], solution: [md`$y = ${fTex} \Rightarrow \${f} x = \dfrac{${sumTex([[1, 'y'], [-a, '']])}}{${b}} \Rightarrow x = ${back}\left(\dfrac{${sumTex([[1, 'y'], [-a, '']])}}{${b}}\right)$`.replace('\\${f}', `\\${f}`), md`$\mathrm{f}^{-1}(x) = ${answerTex(INV)}$`] }),
      ],
      params: { f, a, b, k: a + K.value * Math.PI },
    };
  },
  verify(inst) {
    const { f, a, b, k } = inst.params as { f: 'arcsin' | 'arccos'; a: number; b: number; k: number };
    const F = (x: number) => a + b * (f === 'arcsin' ? Math.asin(x) : Math.acos(x));
    const S = (inst.parts[0].answer as IntervalSpec).set[0];
    expectClose(evaluate(S.lo) + 50, Math.min(F(-1), F(1)) + 50, 'least value');
    expectClose(evaluate(S.hi) + 50, Math.max(F(-1), F(1)) + 50, 'greatest value');
    expectClose(F(numOf(inst, 1)) + 50, k + 50, 'solves f(x) = k');
    for (const x of [-0.8, 0.1, 0.65]) expectClose(evaluate((inst.parts[2].answer as ExprSpec).value, { x: F(x) }), x, 'inverse undoes f');
  },
});

// ---------------------------------------------------------------- 6.4 prove an identity, then use it
const proveSolve = defineTemplate({
  id: 'p2.6.prove-identity-then-solve',
  family: 'p2.6.identities',
  title: 'Prove an identity with cosec or sec, then use it to solve an equation',
  spec: ['P5.8', 'P5.5', 'P5.7'],
  chapter: 'P2.6',
  sections: ['6.3', '6.4'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 4,
  marks: 8,
  time: 10,
  commands: ['Prove', 'Hence', 'Solve'],
  tags: ['identities', 'proof', 'sec', 'cosec', 'cot', 'trigonometric equations'],
  generate(r) {
    const type = r.pick(['cosec', 'sec'] as const);
    const k = r.pick([Q.of(1, 2), Q.of(-1, 2), Q.of(1, 3), Q.of(-1, 3), Q.of(2, 3), Q.of(3, 2), Q.of(-3, 2), Q.of(2), Q.of(-2), Q.of(5, 2), Q.of(3), Q.of(-3), Q.of(4), Q.of(5), Q.of(1), Q.of(-1), Q.of(3, 4), Q.of(4, 3)]);
    const neg180 = r.bool(0.35);
    const lo = neg180 ? -180 : 0,
      hi = lo + 360;
    const kt = k.eq(1) ? '' : k.eq(-1) ? '-' : k.toLatex();
    const rangeTex = neg180 ? '-180^{\\circ} < x < 180^{\\circ}' : '0 < x < 360^{\\circ}';
    let lhs: string, rhs: string, eq: string, cancel: string, special: number[], tanVal: Q, proof: string[], eqStep: string;
    if (type === 'cosec') {
      lhs = '\\operatorname{cosec} x - \\sin x';
      rhs = '\\cos x\\cot x';
      eq = `${lhs} = ${kt}\\cos x`;
      cancel = '\\cos x';
      special = [90, 270].map((x) => (x >= hi ? x - 360 : x));
      tanVal = k.inv();
      proof = [md`$\operatorname{cosec} x - \sin x = \dfrac{1}{\sin x} - \sin x = \dfrac{1 - \sin^{2} x}{\sin x}$`, md`$= \dfrac{\cos^{2} x}{\sin x} = \cos x \times \dfrac{\cos x}{\sin x} = \cos x\cot x$`];
      eqStep = `\\cos x(\\cot x ${k.sign < 0 ? '+' : '-'} ${k.abs().toLatex()}) = 0`;
    } else {
      lhs = '\\sec x - \\cos x';
      rhs = '\\sin x\\tan x';
      eq = `${lhs} = ${kt}\\sin x`;
      cancel = '\\sin x';
      special = neg180 ? [0] : [180];
      tanVal = k;
      proof = [md`$\sec x - \cos x = \dfrac{1}{\cos x} - \cos x = \dfrac{1 - \cos^{2} x}{\cos x}$`, md`$= \dfrac{\sin^{2} x}{\cos x} = \sin x \times \dfrac{\sin x}{\cos x} = \sin x\tan x$`];
      eqStep = `\\sin x(\\tan x ${k.sign < 0 ? '+' : '-'} ${k.abs().toLatex()}) = 0`;
    }
    const tans = solveTrigDeg('tan', tanVal.value, 1, 0, lo, hi).filter((x) => x > lo + 1e-6);
    const xs = [...special, ...tans].sort((p, q) => p - q);
    const L = degList(xs);
    const trig = type === 'cosec' ? '\\cot x' : '\\tan x';
    return {
      parts: [
        part({ label: 'a', marks: 3, prompt: md`Prove that $${lhs} \equiv ${rhs}$, $\;x \neq ${type === 'cosec' ? '180n^{\\circ}' : '(180n + 90)^{\\circ}'}$, $n \in \mathbb{Z}$.`, answer: ans.self(proof.join(' ')), scheme: [M1(md`Writes $${type === 'cosec' ? '\\operatorname{cosec} x' : '\\sec x'}$ as $${type === 'cosec' ? '\\frac{1}{\\sin x}' : '\\frac{1}{\\cos x}'}$ and combines into a single fraction`), M1(md`Uses $\sin^{2} x + \cos^{2} x = 1$ in the numerator`), { code: 'A1*', text: md`Reaches $${rhs}$ with every step shown and no errors`, final: true }], hints: [md`Start with the left-hand side and write it in terms of $\sin x$ and $\cos x$.`, 'Write it as a single fraction.', md`Use $\sin^{2} x + \cos^{2} x = 1$, then split the fraction.`], solution: proof }),
        part({ label: 'b', marks: 5, prompt: md`Hence solve, for $${rangeTex}$, the equation $${eq}$, giving your answers to 1 decimal place where appropriate.`, answer: L, scheme: [M1(md`Uses part (a): $${rhs} = ${kt}${cancel}$`), M1(md`Factorises, or considers $${cancel} = 0$ as well as $${trig} = ${k.toLatex()}$`), A1(md`$x = ${special.map((x) => `${x}^{\\circ}`).join(',\\; ')}$ from $${cancel} = 0$`), M1(md`Solves $\tan x = ${tanVal.toLatex()}$`), A1(md`$${answerTex(L)}$`)], hints: [md`Replace the left-hand side using part (a).`, md`Do not divide by $${cancel}$: take everything to one side and factorise.`, md`$${cancel} = 0$ or $${trig} = ${k.toLatex()}$${type === 'cosec' ? md`, which means $\tan x = ${tanVal.toLatex()}$` : ''}`], errors: [err('divided-by-zero-factor', degList(tans), md`Dividing by $${cancel}$ loses the solutions where $${cancel} = 0$. Factorise instead.`, 2)], solution: [md`Using part (a): $${rhs} = ${kt}${cancel} \Rightarrow ${eqStep}$`, md`$${cancel} = 0$ gives $x = ${special.map((x) => `${x}^{\\circ}`).join(',\\; ')}$`, md`$${trig} = ${k.toLatex()}$${type === 'cosec' ? md`, so $\tan x = ${tanVal.toLatex()}$,` : ''} gives $x = ${tans.map((x) => `${fmtNum(x, 1)}^{\\circ}`).join(',\\; ')}$`, md`$${answerTex(L)}$`] }),
      ],
      params: { type, k: k.value, lo, hi },
    };
  },
  verify(inst) {
    const { type, k, lo, hi } = inst.params as { type: string; k: number; lo: number; hi: number };
    const xs = (inst.parts[1].answer as ListSpec).items.map(valOf);
    // multiply up by sin x or cos x so there is nothing to divide by
    const g = (x: number) => {
      const s = Math.sin(x * D),
        c = Math.cos(x * D);
      return type === 'cosec' ? 1 - s * s - k * c * s : 1 - c * c - k * s * c;
    };
    for (const x of xs) {
      expect(Math.abs(g(x)) < 1e-9 && Math.abs(type === 'cosec' ? Math.sin(x * D) : Math.cos(x * D)) > 1e-6 && x > lo && x < hi, `x = ${x}`);
    }
    // 1 − sin²x − k sin x cos x = 0 ⇔ cos x = 0 or tan x = 1/k: two of each in any 360° (and likewise for sec), one at −180°/0° left out
    expect(new Set(xs.map((x) => x.toFixed(6))).size === (type === 'cosec' ? 4 : 3), 'number of solutions');
    for (const x of [33, 127, 251]) {
      const s = Math.sin(x * D),
        c = Math.cos(x * D);
      expectClose(type === 'cosec' ? 1 / s - s : 1 / c - c, type === 'cosec' ? (c * c) / s : (s * s) / c, 'identity');
    }
  },
});

// ---------------------------------------------------------------- a tan x + b = c sec x → R sin(x ± α)
const secToR = defineTemplate({
  id: 'p2.6.tan-sec-equation-r-form',
  family: 'p2.6.r-form',
  title: 'a tan x ± b = c sec x: rewrite with R sin(x ± α) and solve',
  spec: ['P5.6', 'P5.4', 'P5.7'],
  chapter: 'P2.6',
  sections: ['6.3'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 4,
  marks: 9,
  time: 12,
  commands: ['Show that', 'Find', 'Solve'],
  tags: ['R sin(θ ± α)', 'harmonic form', 'sec', 'trigonometric equations'],
  generate(r) {
    const a = r.int(1, 9),
      b = r.int(1, 9),
      plus = r.bool();
    const R2 = a * a + b * b,
      R = Math.sqrt(R2);
    const c = r.int(1, Math.floor(R));
    r.require(a !== b && c < R - 0.1 && c !== a && c !== b);
    const al = Math.atan(b / a) / D;
    const sg = plus ? 1 : -1;
    const xs = solveTrigDeg('sin', c / R, 1, sg * al, 0, 360);
    r.require(xs.length === 2 && xs.every((x) => x > 0.5 && x < 359.5));
    const Rs = ans.exact(ex(surdTex(R2)), ['exact', 'surd']),
      Al: NumericSpec = ans.num(al, { dp: 2 }, { unit: '^{\\circ}' });
    const L = degList(xs);
    const op = plus ? '+' : '-';
    const A = coef(a);
    const eq = `${A}\\tan x ${op} ${b} = ${coef(c)}\\sec x`;
    const sinForm = `${A}\\sin x ${op} ${coef(b)}\\cos x`;
    const rForm = `R\\sin(x ${op} \\alpha)`;
    const prin = Math.asin(c / R) / D;
    const us = xs.map((x) => x + sg * al);
    return {
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Show that the equation $${eq}$ can be written as $${sinForm} = ${c}$.`, answer: ans.self(md`$${eq}$ is $\dfrac{${A}\sin x}{\cos x} ${op} ${b} = \dfrac{${c}}{\cos x}$. Multiplying every term by $\cos x$ gives $${sinForm} = ${c}$.`), scheme: [M1(md`Uses $\tan x = \dfrac{\sin x}{\cos x}$ and $\sec x = \dfrac{1}{\cos x}$`), { code: 'A1*', text: md`Multiplies every term by $\cos x$ to reach $${sinForm} = ${c}$`, final: true }], hints: [md`Write $\tan x$ and $\sec x$ in terms of $\sin x$ and $\cos x$.`, md`$\dfrac{${A}\sin x}{\cos x} ${op} ${b} = \dfrac{${c}}{\cos x}$`, md`Multiply every term by $\cos x$.`], solution: [md`$\dfrac{${A}\sin x}{\cos x} ${op} ${b} = \dfrac{${c}}{\cos x}$`, md`Multiply every term by $\cos x$: $\;${sinForm} = ${c}$`] }),
        part({ label: 'b', marks: 1, prompt: md`$${sinForm}$ is to be written in the form $${rForm}$, where $R > 0$ and $0 < \alpha < 90^{\circ}$. Find the exact value of $R$.`, answer: Rs, scheme: [B1(md`$R = \sqrt{${a}^{2} + ${b}^{2}} = ${surdTex(R2)}$`)], hints: [md`Expand $${rForm} = R\sin x\cos\alpha ${op} R\cos x\sin\alpha$.`, md`$R\cos\alpha = ${a}$ and $R\sin\alpha = ${b}$`, md`Square and add: $R^{2} = ${a}^{2} + ${b}^{2}$.`], solution: [md`$R\cos\alpha = ${a}$ and $R\sin\alpha = ${b}$, so $R^{2} = ${a}^{2} + ${b}^{2} = ${R2}$ and $R = ${answerTex(Rs)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the value of $\alpha$ in degrees, to 2 decimal places.`, answer: Al, scheme: [M1(md`$\tan\alpha = \dfrac{${b}}{${a}}$`), A1(md`$\alpha = ${answerTex(Al)}$`)], hints: [md`$R\sin\alpha = ${b}$ and $R\cos\alpha = ${a}$: divide.`, md`$\tan\alpha = \dfrac{${b}}{${a}}$`, 'Use your calculator in degrees.'], errors: [err('upside-down', ans.num(90 - al, { dp: 2 }), md`Upside down: $\tan\alpha = \dfrac{R\sin\alpha}{R\cos\alpha} = \dfrac{${b}}{${a}}$.`, 0)], solution: [md`$\tan\alpha = \dfrac{R\sin\alpha}{R\cos\alpha} = \dfrac{${b}}{${a}} \Rightarrow \alpha = ${answerTex(Al)}$`] }),
        part({ label: 'd', marks: 4, prompt: md`Hence solve, for $0 \leqslant x < 360^{\circ}$, the equation $${eq}$, giving your answers to 1 decimal place.`, answer: L, scheme: [M1(md`$\sin(x ${op} \alpha) = \dfrac{${c}}{${surdTex(R2)}}$`), A1(md`Principal value $${fmtDP(prin, 2)}^{\circ}$`), dM1(md`Finds the second value of $x ${op} \alpha$ in the range and solves for $x$`), A1(md`$${answerTex(L)}$`)], hints: [md`Use parts (a) to (c): $${surdTex(R2)}\sin(x ${op} ${fmtDP(al, 2)}^{\circ}) = ${c}$.`, md`$\sin(x ${op} ${fmtDP(al, 2)}^{\circ}) = \dfrac{${c}}{${surdTex(R2)}}$, and $\sin$ is positive in two quadrants.`, md`The second value is $180^{\circ} - ${fmtDP(prin, 2)}^{\circ}$. Adjust any value of $x$ that is outside the range by $360^{\circ}$.`], solution: [md`$\sin(x ${op} \alpha) = \dfrac{${c}}{${surdTex(R2)}}$, which is $${fmtSF(c / R, 5)}$`, md`$x ${op} \alpha = ${us.map((u) => `${fmtDP(u, 2)}^{\\circ}`).join(',\\; ')}$`, md`$${answerTex(L)}$`] }),
      ],
      params: { a, b: sg * b, c },
    };
  },
  verify(inst) {
    const { a, b, c } = inst.params as Record<string, number>;
    const R = numOf(inst, 1),
      al = numOf(inst, 2) * Math.sign(b) * D;
    for (const x of [0.4, 1.9, 5]) expectClose(R * Math.sin(x + al) + 20, a * Math.sin(x) + b * Math.cos(x) + 20, 'R form');
    const xs = (inst.parts[3].answer as ListSpec).items.map(valOf);
    for (const x of xs) expectClose(a * Math.tan(x * D) + b + 100, c / Math.cos(x * D) + 100, `x = ${x} in the original equation`, 1e-8);
    expect(countZeros((x) => a * Math.sin(x * D) + b * Math.cos(x * D) - c, 0, 360) === xs.length, 'every solution found');
  },
});

// ---------------------------------------------------------------- a sin 2x − b cos 2x in radians: greatest value, smallest x, solving
const rForm2x = defineTemplate({
  id: 'p2.6.r-form-double-angle-radians',
  family: 'p2.6.r-form',
  title: 'a sin 2x ± b cos 2x in the form R sin(2x ± α) in radians: greatest value and solving',
  spec: ['P5.6', 'P5.7'],
  chapter: 'P2.6',
  sections: ['6.3'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 5,
  marks: 10,
  time: 13,
  commands: ['Find', 'Solve'],
  tags: ['R sin(θ ± α)', 'harmonic form', 'radians', 'maximum value', 'trigonometric equations'],
  generate(r) {
    const a = r.int(1, 9),
      b = r.int(1, 9),
      plus = r.bool(),
      n = r.pick([2, 3]);
    const R2 = a * a + b * b,
      R = Math.sqrt(R2);
    const d = r.int(2, 9);
    const c = r.intNZ(-Math.floor(R), Math.floor(R));
    r.require(a !== b && Math.abs(c) < R - 0.1 && c !== b && c !== -b);
    const al = Math.atan(b / a),
      sg = plus ? 1 : -1;
    const hi = 180;
    const xsDeg = solveTrigDeg('sin', c / R, n, (sg * al) / D, 0, hi);
    r.require(xsDeg.length >= 2 && xsDeg.every((x) => x > 0.6 && x < hi - 0.6));
    const xs = xsDeg.map((x) => x * D);
    // greatest value of d + R sin(nx ± α) first at nx ± α = π/2
    const xMax = (Math.PI / 2 - sg * al) / n;
    const Rs = ans.exact(ex(surdTex(R2)), ['exact', 'surd']),
      Al: NumericSpec = ans.num(al, { dp: 3 }),
      Mx = ans.exact(ex(`${d} + ${surdTex(R2)}`), ['exact']),
      Xm: NumericSpec = ans.num(xMax, { sf: 3 });
    const L: ListSpec = ans.list(xs.map((x) => ans.num(x, { sf: 3 })), { v: 'x', angle: 'rad' });
    const op = plus ? '+' : '-';
    const lhs = `${coef(a)}\\sin ${n}x ${op} ${coef(b)}\\cos ${n}x`;
    const rf = `R\\sin(${n}x ${op} \\alpha)`;
    const us = xs.map((x) => n * x + sg * al);
    return {
      stem: md`$${lhs} \equiv ${rf}$, where $R > 0$ and $0 < \alpha < \dfrac{\pi}{2}$. In this question angles are measured in radians.`,
      parts: [
        part({ label: 'a', marks: 1, prompt: md`Find the exact value of $R$.`, answer: Rs, scheme: [B1(md`$R = \sqrt{${a}^{2} + ${b}^{2}} = ${surdTex(R2)}$`)], hints: [md`Expand $${rf}$ and compare coefficients.`, md`$R\cos\alpha = ${a}$ and $R\sin\alpha = ${b}$`, md`$R^{2} = ${a}^{2} + ${b}^{2}$`], solution: [md`$R\cos\alpha = ${a}$ and $R\sin\alpha = ${b}$, so $R^{2} = ${a}^{2} + ${b}^{2} = ${R2}$ and $R = ${answerTex(Rs)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the value of $\alpha$, to 3 decimal places.`, answer: Al, scheme: [M1(md`$\tan\alpha = \dfrac{${b}}{${a}}$`), A1(md`$\alpha = ${answerTex(Al)}$`)], hints: [md`Divide $R\sin\alpha = ${b}$ by $R\cos\alpha = ${a}$.`, md`$\tan\alpha = \dfrac{${b}}{${a}}$`, 'Your calculator must be in radians.'], errors: [err('upside-down', ans.num(Math.PI / 2 - al, { dp: 3 }), md`Upside down: $\tan\alpha = \dfrac{R\sin\alpha}{R\cos\alpha} = \dfrac{${b}}{${a}}$.`, 0), err('degrees', ans.num(al / D, { dp: 2 }), 'The question asks for radians: change the mode on your calculator.', 1)], solution: [md`$\tan\alpha = \dfrac{${b}}{${a}} \Rightarrow \alpha = ${answerTex(Al)}$`] }),
        part({ label: 'c', marks: 1, prompt: md`Write down the exact greatest value of $${d} + ${lhs}$.`, answer: Mx, scheme: [B1(md`$${answerTex(Mx)}$`)], hints: [md`Write it as $${d} + ${rf}$.`, 'The greatest value of sin is 1.', md`So the greatest value is $${d} + R$.`], solution: [md`$${d} + ${rf}$ is greatest when the sine is $1$, so its greatest value is $${answerTex(Mx)}$`] }),
        part({ label: 'd', marks: 2, prompt: md`Find the smallest positive value of $x$ at which this greatest value occurs, to 3 significant figures.`, answer: Xm, scheme: [M1(md`$${n}x ${op} \alpha = \dfrac{\pi}{2}$`), A1(md`$x = ${answerTex(Xm)}$`)], hints: [md`$\sin u = 1$ first when $u = \dfrac{\pi}{2}$.`, md`Solve $${n}x ${op} ${fmtDP(al, 4)} = \dfrac{\pi}{2}$.`, md`Remember to divide by $${n}$ at the end.`], errors: [err('sign', ans.num((Math.PI / 2 + sg * al) / n, { sf: 3 }), md`Check the sign when you rearrange $${n}x ${op} \alpha = \dfrac{\pi}{2}$.`, 1)], solution: [md`$${n}x ${op} ${fmtDP(al, 4)} = \dfrac{\pi}{2} \Rightarrow x = ${answerTex(Xm)}$`] }),
        part({ label: 'e', marks: 4, prompt: md`Solve, for $0 \leqslant x < \pi$, the equation $${lhs} = ${c}$, giving your answers to 3 significant figures.`, answer: L, scheme: [M1(md`$\sin(${n}x ${op} \alpha) = \dfrac{${c}}{${surdTex(R2)}}$`), A1(md`One correct value of $${n}x ${op} \alpha$`), dM1(md`Finds the other values of $${n}x ${op} \alpha$ in the range and solves for $x$`), A1(md`$${answerTex(L)}$`)], hints: [md`$${surdTex(R2)}\sin(${n}x ${op} ${fmtDP(al, 4)}) = ${c}$`, md`$0 \leqslant x < \pi$ means $${plus ? '' : '-'}${fmtDP(al, 4)} \leqslant ${n}x ${op} ${fmtDP(al, 4)} < ${fmtDP(n * Math.PI + sg * al, 4)}$.`, md`There are $${xs.length}$ solutions.`], solution: [md`$\sin(${n}x ${op} \alpha) = \dfrac{${c}}{${surdTex(R2)}}$, with $${plus ? '' : '-'}${fmtDP(al, 4)} \leqslant ${n}x ${op} \alpha < ${fmtDP(n * Math.PI + sg * al, 4)}$`, md`$${n}x ${op} \alpha = ${us.map((u) => fmtDP(u, 4)).join(',\\; ')}$`, md`$${answerTex(L)}$`] }),
      ],
      params: { a, b: sg * b, n, c, d },
    };
  },
  verify(inst) {
    const { a, b, n, c, d } = inst.params as Record<string, number>;
    const g = (x: number) => a * Math.sin(n * x) + b * Math.cos(n * x);
    const R = numOf(inst, 0),
      al = numOf(inst, 1) * Math.sign(b);
    for (const x of [0.4, 1.9, 5]) expectClose(R * Math.sin(n * x + al) + 20, g(x) + 20, 'R form');
    const xm = numOf(inst, 3);
    expectClose(d + g(xm), numOf(inst, 2), 'greatest value reached');
    let best = -Infinity,
      at = 0;
    for (let x = 0.0005; x < (2 * Math.PI) / n; x += 0.0005)
      if (g(x) > best + 1e-9) {
        best = g(x);
        at = x;
      }
    expect(Math.abs(at - xm) < 2e-3, 'first maximum');
    const xs = (inst.parts[4].answer as ListSpec).items.map(valOf);
    for (const x of xs) expectClose(g(x) + 20, c + 20, `x = ${x}`);
    expect(countZeros((x) => g(x) - c, 0, Math.PI) === xs.length, 'every solution found');
  },
});

// ---------------------------------------------------------------- sec θ + tan θ = k without solving for θ
const secPlusTan = defineTemplate({
  id: 'p2.6.sec-plus-tan-given',
  family: 'p2.6.identities',
  title: 'Given sec θ + tan θ (or cosec θ + cot θ), find exact values using the difference of two squares',
  spec: ['P5.5', 'P5.4', 'P5.7'],
  chapter: 'P2.6',
  sections: ['6.4'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 5,
  marks: 8,
  time: 10,
  commands: ['Hence', 'Find'],
  tags: ['identities', 'sec', 'cosec', 'cot', 'difference of two squares', 'exact values'],
  generate(r) {
    const type = r.pick(['sec', 'cosec'] as const);
    const k = r.pick([Q.of(2), Q.of(3), Q.of(4), Q.of(5), Q.of(3, 2), Q.of(5, 2), Q.of(4, 3), Q.of(5, 3), Q.of(7, 2), Q.of(1, 2), Q.of(1, 3), Q.of(2, 3), Q.of(3, 4), Q.of(-2), Q.of(-3), Q.of(-1, 2), Q.of(-3, 2), Q.of(-5, 2), Q.of(-2, 3), Q.of(-1, 4), Q.of(-1, 5), Q.of(6), Q.of(-4)]);
    const inv = k.inv();
    const P = k.add(inv).div(2), // sec θ (or cosec θ)
      Tn = k.sub(inv).div(2); // tan θ (or cot θ)
    const S = Tn.div(P); // sin θ (or cos θ)
    // the angle: sec type has cos = 1/P, sin = S; cosec type has sin = 1/P, cos = S
    let th = type === 'sec' ? Math.atan2(S.value, 1 / P.value) / D : Math.atan2(1 / P.value, S.value) / D;
    if (th < 0) th += 360;
    const big = type === 'sec' ? '\\sec\\theta' : '\\operatorname{cosec}\\theta',
      small = type === 'sec' ? '\\tan\\theta' : '\\cot\\theta',
      ratio = type === 'sec' ? '\\sin\\theta' : '\\cos\\theta';
    const DIFF = ans.exact(exq(inv), ['exact']),
      PP = ans.exact(exq(P), ['exact']),
      SS = ans.exact(exq(S), ['exact']),
      TH: NumericSpec = ans.num(th, { dp: 1 }, { unit: '^{\\circ}' });
    const why = type === 'sec' ? md`$\sin\theta = \dfrac{\tan\theta}{\sec\theta}$` : md`$\cos\theta = \dfrac{\cot\theta}{\operatorname{cosec}\theta}$`;
    const quad = P.sign > 0 ? (S.sign > 0 ? 'first' : type === 'sec' ? 'fourth' : 'second') : S.sign > 0 ? (type === 'sec' ? 'second' : 'fourth') : 'third';
    const ident = type === 'sec' ? '1 + \\tan^{2}\\theta \\equiv \\sec^{2}\\theta' : '1 + \\cot^{2}\\theta \\equiv \\operatorname{cosec}^{2}\\theta';
    const primary = type === 'sec' ? md`$\cos\theta = ${P.inv().toLatex()}$` : md`$\sin\theta = ${P.inv().toLatex()}$`;
    return {
      stem: md`It is given that $${big} + ${small} = ${k.toLatex()}$.`,
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Using the identity $${ident}$, find the value of $${big} - ${small}$.`, answer: DIFF, scheme: [M1(md`$\left(${big} + ${small}\right)\left(${big} - ${small}\right) = 1$`), A1(md`$${inv.toLatex()}$`)], hints: [md`Rearrange the identity so that $1$ is on its own.`, 'The other side is a difference of two squares.', md`$\left(${big} + ${small}\right)\left(${big} - ${small}\right) = 1$`], solution: [md`$${type === 'sec' ? '\\sec^{2}\\theta - \\tan^{2}\\theta' : '\\operatorname{cosec}^{2}\\theta - \\cot^{2}\\theta'} = 1$, so $\left(${big} + ${small}\right)\left(${big} - ${small}\right) = 1$`, md`$${big} - ${small} = 1 \div \left(${k.toLatex()}\right) = ${answerTex(DIFF)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Hence find the exact value of $${big}$.`, answer: PP, scheme: [M1(md`Adds the two equations: $2${big} = ${k.add(inv).toLatex()}$`), A1(md`$${P.toLatex()}$`)], hints: [md`You now have two equations in $${big}$ and $${small}$.`, md`Add them to remove $${small}$.`, md`$2${big} = ${k.toLatex()} + \left(${inv.toLatex()}\right)$`], errors: [err('not-halved', ans.exact(exq(k.add(inv))), md`That is $2${big}$: divide by $2$.`, 1)], solution: [md`Adding: $2${big} = ${k.toLatex()} + \left(${inv.toLatex()}\right) = ${k.add(inv).toLatex()}$`, md`$${big} = ${answerTex(PP)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the exact value of $${ratio}$.`, answer: SS, scheme: [M1(md`Finds $${small} = ${Tn.toLatex()}$ and uses ${why}`), A1(md`$${S.toLatex()}$`)], hints: [md`Subtract the two equations to find $${small}$.`, md`$${small} = ${Tn.toLatex()}$`, why], solution: [md`Subtracting: $2${small} = ${k.toLatex()} - \left(${inv.toLatex()}\right) = ${k.sub(inv).toLatex()}$, so $${small} = ${Tn.toLatex()}$`, md`${why}, so $${ratio} = \left(${Tn.toLatex()}\right) \div \left(${P.toLatex()}\right) = ${answerTex(SS)}$`] }),
        part({ label: 'd', marks: 2, prompt: md`Given that $0 < \theta < 360^{\circ}$, find the value of $\theta$ to 1 decimal place.`, answer: TH, scheme: [M1(md`Uses the signs of $\sin\theta$ and $\cos\theta$ to choose the quadrant`), A1(md`$${answerTex(TH)}$`)], hints: [md`${primary}. Are $\sin\theta$ and $\cos\theta$ positive or negative?`, md`$\theta$ is in the ${quad} quadrant.`, 'Only one angle in the range fits both signs.'], solution: [md`${primary} and $${ratio} = ${S.toLatex()}$, so $\theta$ is in the ${quad} quadrant`, md`$\theta = ${answerTex(TH)}$`] }),
      ],
      params: { type, k: k.value },
    };
  },
  verify(inst) {
    const { type, k } = inst.params as { type: string; k: number };
    const th = numOf(inst, 3) * D;
    const s = Math.sin(th),
      c = Math.cos(th);
    const big = type === 'sec' ? 1 / c : 1 / s,
      small = type === 'sec' ? s / c : c / s;
    expectClose(big + small, k, 'given equation holds at θ', 1e-7);
    expectClose(numOf(inst, 0), big - small, 'difference', 1e-7);
    expectClose(numOf(inst, 1), big, 'sec or cosec', 1e-7);
    expectClose(numOf(inst, 2), type === 'sec' ? s : c, 'sin or cos', 1e-7);
  },
});

const templates: Template[] = [fromRatio, simpleSolve, graphShift, arcFunction, proveSolve, secToR, rForm2x, secPlusTan];
export default templates;
