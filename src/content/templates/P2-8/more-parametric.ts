/** Pure Year 2, Chapter 8 — more parametric equations: gradients, tangents and normals, rational Cartesian forms, and areas under curves. */
import { Q } from '../../../engine/core/rational';
import { evaluate, num, sym } from '../../../engine/core/expr';
import { expect, expectClose, integrate, rootsIn } from '../../../engine/core/numeric';
import { plot, range } from '../../../engine/core/svg';
import { answerTex } from '../../../engine/marking/mark';
import type { CoordSpec, EquationSpec, ExactSpec, ExprSpec, IntervalSpec, NumericSpec } from '../../../engine/marking/types';
import { A1, B1, M1, ans, defineTemplate, dM1, err, iv, md, part } from '../../../engine/templates/helpers';
import type { Instance, Template } from '../../../engine/templates/types';
import { coefBody, ex, linTex, sumTex } from '../shared/calculus';
const co1 = (t: string | number) => (String(t) === '1' ? '' : String(t) === '-1' ? '-' : String(t));

const exq = (q: Q | number) => num(Q.from(q));
const valOf = (s: ExactSpec | NumericSpec) => (s.type === 'exact' ? evaluate(s.value) : s.value);
const numOf = (i: Instance, k: number) => valOf(i.parts[k].answer as ExactSpec | NumericSpec);
const at = (i: Instance, k: number) => {
  const c = i.parts[k].answer as CoordSpec;
  return [valOf(c.x), valOf(c.y)] as [number, number];
};
const pt = (x: Q | number, y: Q | number): CoordSpec => ans.coord(ans.exact(exq(x)), ans.exact(exq(y)));
const br = (n: number) => (n < 0 ? `(${n})` : `${n}`);
/** px + qy + c = 0 with whole-number coefficients, the first one positive, for the line of gradient m through (x, y) */
function lineInts(m: Q, x: Q, y: Q): [number, number, number] {
  const c = y.sub(m.mul(x)); // y = mx + c
  const lcm = (p: number, q: number) => Math.abs(p * q) / gcd(p, q);
  const d = lcm(m.d, c.d);
  let v: [number, number, number] = [m.mul(d).n, -d, c.mul(d).n];
  const g = gcd(gcd(v[0], v[1]), v[2]);
  v = v.map((t) => t / g) as [number, number, number];
  if (v[0] < 0 || (v[0] === 0 && v[1] < 0)) v = v.map((t) => -t) as [number, number, number];
  return v;
}
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) || 1 : gcd(b, a % b));
const lineTex = ([p, q, c]: [number, number, number]) => sumTex([[p, 'x'], [q, 'y'], [c, '']]);
const dydx = '\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}',
  dxdt = '\\dfrac{\\mathrm{d}x}{\\mathrm{d}t}',
  dydt = '\\dfrac{\\mathrm{d}y}{\\mathrm{d}t}';
/** the line must touch the curve at t0: same point and same gradient */
function checkTangent(E: EquationSpec, x: (t: number) => number, y: (t: number) => number, t0: number): void {
  const F = (X: number, Y: number) => evaluate(E.lhs, { x: X, y: Y }) - evaluate(E.rhs, { x: X, y: Y });
  expect(Math.abs(F(x(t0), y(t0))) < 1e-7, 'line passes through the point');
  const h = 1e-5;
  expect(Math.abs((F(x(t0 + h), y(t0 + h)) - F(x(t0 - h), y(t0 - h))) / (2 * h)) < 1e-4, 'line touches the curve');
}

// ---------------------------------------------------------------- gradient and tangent at a given t
const gradientAt = defineTemplate({
  id: 'p2.8.gradient-and-tangent-at-a-point',
  family: 'p2.8.gradients',
  title: 'Parametric curve: the point, the gradient and the tangent for a given value of t',
  spec: ['P7.5'],
  chapter: 'P2.8',
  sections: ['8.1', '8.3'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 2,
  marks: 7,
  time: 8,
  commands: ['Find'],
  tags: ['parametric differentiation', 'tangent', 'gradient'],
  generate(r) {
    const a = r.int(1, 4),
      b = r.intNZ(-6, 6),
      c = r.int(1, 3),
      d = r.intNZ(-8, 8),
      k = r.pick([-2, -1, 1, 2]);
    const dx = 2 * a * k + b,
      dy = 3 * c * k * k;
    r.require(dx !== 0 && Math.abs(dx) <= 12);
    const m = Q.of(dy, dx);
    const X = a * k * k + b * k,
      Y = c * k ** 3 + d;
    const line = lineInts(m, Q.of(X), Q.of(Y));
    const P = pt(X, Y);
    const t1 = Math.abs(b) / (2 * a) + 1.2;
    const DY: ExprSpec = ans.expr(ex(`\\frac{${coefBody(3 * c, 't^{2}')}}{${linTex(2 * a, b, 't')}}`), ['t'], { domain: { t: [t1, t1 + 3] }, label: '\\frac{dy}{dx} =' });
    const UP: ExprSpec = ans.expr(ex(`\\frac{${linTex(2 * a, b, 't')}}{${coefBody(3 * c, 't^{2}')}}`), ['t'], { domain: { t: [t1, t1 + 3] } });
    const G: ExactSpec = ans.exact(exq(m));
    const T: EquationSpec = ans.eq(ex(lineTex(line)), num(0), ['x', 'y'], ['ax+by+c=0']);
    return {
      stem: md`The curve $C$ has parametric equations $x = ${sumTex([[a, 't^{2}'], [b, 't']])}$, $\;y = ${sumTex([[c, 't^{3}'], [d, '']])}$. The point $P$ on $C$ is where $t = ${k}$.`,
      parts: [
        part({ label: 'a', marks: 1, prompt: md`Find the coordinates of $P$.`, answer: P, scheme: [B1(md`$${answerTex(P)}$`)], hints: [md`Substitute $t = ${k}$ into both equations.`, 'The first equation gives the x-coordinate and the second gives the y-coordinate.', k < 0 ? 'Put brackets round the negative number when you square or cube it.' : 'Work out each power before you multiply.'], solution: [md`$x = ${a === 1 ? '' : `${a} \\times `}${br(k)}^{2} ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : `${Math.abs(b)} \\times `}${br(k)} = ${X}$ and $y = ${c === 1 ? '' : `${c} \\times `}${br(k)}^{3} ${d < 0 ? '-' : '+'} ${Math.abs(d)} = ${Y}$`, md`$P$ is $${answerTex(P)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`Find $${dydx}$ in terms of $t$.`, answer: DY, scheme: [B1(md`$${dxdt} = ${linTex(2 * a, b, 't')}$ and $${dydt} = ${coefBody(3 * c, 't^{2}')}$`), M1(md`$${dydx} = ${dydt} \div ${dxdt}$`), A1(md`$${answerTex(DY)}$`)], hints: [md`Differentiate $x$ and $y$ separately with respect to $t$.`, md`$${dxdt} = ${linTex(2 * a, b, 't')}$`, md`$${dydx} = \dfrac{\mathrm{d}y/\mathrm{d}t}{\mathrm{d}x/\mathrm{d}t}$`], errors: [err('upside-down', UP, md`That is $\dfrac{\mathrm{d}x}{\mathrm{d}y}$: divide $${dydt}$ by $${dxdt}$.`, 1)], solution: [md`$${dxdt} = ${linTex(2 * a, b, 't')}$ and $${dydt} = ${coefBody(3 * c, 't^{2}')}$`, md`$${answerTex(DY)}$`] }),
        part({ label: 'c', marks: 1, prompt: md`Find the gradient of $C$ at $P$.`, answer: G, scheme: [B1(md`$${m.toLatex()}$`)], hints: [md`Substitute $t = ${k}$ into $${dydx}$.`, md`Use $t$, not $x$.`, md`The denominator is $${dx}$.`], solution: [md`$${dydx} = \dfrac{${dy}}{${dx}}$, so the gradient is $${answerTex(G)}$`] }),
        part({ label: 'd', marks: 2, prompt: md`Find an equation of the tangent to $C$ at $P$, giving your answer in the form $ax + by + c = 0$, where $a$, $b$ and $c$ are integers.`, answer: T, scheme: [M1(md`$y ${Y < 0 ? '+' : '-'} ${Math.abs(Y)} = ${co1(m.toLatex())}\left(x ${X < 0 ? '+' : '-'} ${Math.abs(X)}\right)$`), A1(md`$${answerTex(T)}$`)], hints: [md`$y - y_{1} = m(x - x_{1})$ with the point from (a) and the gradient from (c).`, m.isInt ? 'Expand the bracket.' : md`Multiply both sides by $${m.d}$ to clear the fraction.`, 'Collect every term on one side.'], solution: [md`$y ${Y < 0 ? '+' : '-'} ${Math.abs(Y)} = ${co1(m.toLatex())}\left(x ${X < 0 ? '+' : '-'} ${Math.abs(X)}\right)$`, md`$${answerTex(T)}$`] }),
      ],
      params: { a, b, c, d, k },
    };
  },
  verify(inst) {
    const { a, b, c, d, k } = inst.params as Record<string, number>;
    const x = (t: number) => a * t * t + b * t,
      y = (t: number) => c * t ** 3 + d;
    const [X, Y] = at(inst, 0);
    expectClose(X + 99, x(k) + 99, 'x');
    expectClose(Y + 99, y(k) + 99, 'y');
    const h = 1e-5,
      slope = (t: number) => (y(t + h) - y(t - h)) / (x(t + h) - x(t - h));
    for (const t of [4.3, 5.1]) expectClose(evaluate((inst.parts[1].answer as ExprSpec).value, { t }), slope(t), 'dy/dx', 1e-5);
    expectClose(numOf(inst, 2), slope(k), 'gradient at P', 1e-5);
    checkTangent(inst.parts[3].answer as EquationSpec, x, y, k);
  },
});

// ---------------------------------------------------------------- normal to x = at², y = 2at
const normalParabola = defineTemplate({
  id: 'p2.8.normal-to-a-parametric-parabola',
  family: 'p2.8.gradients',
  title: 'Normal to x = at², y = 2at: equation, where it crosses the x-axis, and a triangle area',
  spec: ['P7.5', 'P3.3', 'P3.1'],
  chapter: 'P2.8',
  sections: ['8.1', '8.3', '8.4'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 3,
  marks: 9,
  time: 11,
  commands: ['Find'],
  tags: ['parametric differentiation', 'normal', 'coordinate geometry', 'area of a triangle', 'diagram'],
  generate(r) {
    const a = r.int(1, 6),
      b = r.int(1, 6),
      p = r.pick([1, 2, 3, 4]);
    // x = a t², y = 2b t: dy/dx = b/(a t), normal gradient −a t/b
    const X = a * p * p,
      Y = 2 * b * p;
    const n = Q.of(-a * p, b);
    const c = Q.of(Y).sub(n.mul(X));
    const qx = c.div(n).neg();
    r.require(Y <= 30 && X <= 64 && c.abs().value < 200 && qx.value < 90);
    const DY: ExprSpec = ans.expr(ex(Q.of(b, a).d === 1 ? `\\frac{${Q.of(b, a).n}}{t}` : `\\frac{${Q.of(b, a).n}}{${Q.of(b, a).d}t}`), ['t'], { domain: { t: [0.5, 4] }, label: '\\frac{dy}{dx} =' });
    const N: EquationSpec = ans.eq(sym('y'), ex(sumTex([[n, 'x'], [c, '']])), ['x', 'y'], ['y=mx+c']);
    const m = n.neg().inv();
    const TAN: EquationSpec = ans.eq(sym('y'), ex(sumTex([[m, 'x'], [Q.of(Y).sub(m.mul(X)), '']])), ['x', 'y']);
    const QP = pt(qx, 0);
    const area = qx.mul(Y).div(2);
    const AR: ExactSpec = ans.exact(exq(area));
    const tTop = Math.sqrt((qx.value * 1.08) / a);
    const svg = plot({
      x: [-0.08 * qx.value, qx.value * 1.15],
      y: [-0.12 * Y, Math.max(2 * b * tTop, Y) * 1.12],
      curves: [
        { para: { x: (t) => a * t * t, y: (t) => 2 * b * t, t: [0, tTop] }, label: 'C', labelAt: tTop * 0.97, labelDy: -8 },
        { f: (x) => n.value * x + c.value, from: X - (qx.value - X) * 0.15, to: qx.value, cls: 'dg-line' },
        { f: (x) => (Y / X) * x, from: 0, to: X, cls: 'dg-line', dash: true },
      ],
      points: [
        { x: X, y: Y, label: 'P', dx: 4, dy: -10 },
        { x: qx.value, y: 0, label: 'Q', dx: 2, dy: 16 },
      ],
    });
    return {
      stem: md`The curve $C$ has parametric equations $x = ${coefBody(a, 't^{2}')}$, $\;y = ${2 * b}t$, $\;t \geqslant 0$. The point $P$ on $C$ is where $t = ${p}$. The normal to $C$ at $P$ meets the $x$-axis at the point $Q$, and $O$ is the origin.`,
      diagram: { svg, alt: 'The curve C starts at the origin and rises to the right. P is a point on C. The normal at P slopes down to meet the x-axis at Q. A dashed line joins the origin to P.' },
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find $${dydx}$ in terms of $t$.`, answer: DY, scheme: [M1(md`$${dydx} = ${dydt} \div ${dxdt}$ with $${dxdt} = ${2 * a}t$ and $${dydt} = ${2 * b}$`), A1(md`$${answerTex(DY)}$`)], hints: [md`$${dydx} = \dfrac{\mathrm{d}y/\mathrm{d}t}{\mathrm{d}x/\mathrm{d}t}$`, md`$${dxdt} = ${2 * a}t$`, md`$${dydt} = ${2 * b}$`], solution: [md`$${dxdt} = ${2 * a}t$ and $${dydt} = ${2 * b}$, so $${dydx} = \dfrac{${2 * b}}{${2 * a}t}$`, md`$${answerTex(DY)}$`] }),
        part({ label: 'b', marks: 4, prompt: md`Find an equation of the normal to $C$ at $P$, giving your answer in the form $y = mx + c$.`, answer: N, scheme: [B1(md`$P$ is $\left(${X}, ${Y}\right)$`), M1(md`Gradient of the tangent at $P$ is $${m.toLatex()}$, so the normal has gradient $${n.toLatex()}$`), dM1(md`$y - ${Y} = ${co1(n.toLatex())}\left(x - ${X}\right)$`), A1(md`$${answerTex(N)}$`)], hints: [md`Find the coordinates of $P$ and the gradient of the curve there.`, 'The normal is perpendicular to the tangent: use −1 ÷ the gradient.', md`$P$ is $\left(${X}, ${Y}\right)$ and the normal has gradient $${n.toLatex()}$.`], errors: [err('tangent', TAN, 'That is the tangent. The normal is perpendicular to it, so its gradient is −1 ÷ the gradient of the curve.', 1)], solution: [md`At $t = ${p}$, $P$ is $\left(${X}, ${Y}\right)$ and $${dydx} = ${m.toLatex()}$, so the normal has gradient $${n.toLatex()}$`, md`$y - ${Y} = ${co1(n.toLatex())}\left(x - ${X}\right)$`, md`$${answerTex(N)}$`] }),
        part({ label: 'c', marks: 1, prompt: md`Find the coordinates of $Q$.`, answer: QP, scheme: [B1(md`$${answerTex(QP)}$`)], hints: [md`On the $x$-axis $y = 0$.`, md`Solve $${sumTex([[n, 'x'], [c, '']])} = 0$.`, 'Write the answer as a pair of coordinates.'], solution: [md`$${sumTex([[n, 'x'], [c, '']])} = 0 \Rightarrow x = ${qx.toLatex()}$, so $Q$ is $${answerTex(QP)}$`] }),
        part({ label: 'd', marks: 2, prompt: md`Find the area of triangle $OPQ$.`, answer: AR, scheme: [M1(md`$\frac{1}{2} \times OQ \times {}$the $y$-coordinate of $P$`), A1(md`$${answerTex(AR)}$`)], hints: [md`Use $OQ$ as the base.`, md`The height of the triangle is the $y$-coordinate of $P$.`, md`$\frac{1}{2} \times ${qx.toLatex()} \times ${Y}$`], solution: [md`Area $= \frac{1}{2} \times ${qx.toLatex()} \times ${Y} = ${answerTex(AR)}$`] }),
      ],
      params: { a, b, p },
    };
  },
  verify(inst) {
    const { a, b, p } = inst.params as Record<string, number>;
    const X = a * p * p,
      Y = 2 * b * p;
    for (const t of [0.7, 2.3]) expectClose(evaluate((inst.parts[0].answer as ExprSpec).value, { t }), (2 * b) / (2 * a * t), 'dy/dx');
    const N = inst.parts[1].answer as EquationSpec;
    const f = (x: number) => evaluate(N.rhs, { x });
    expectClose(f(X), Y, 'normal passes through P');
    // direction of the normal · direction of the curve = 0
    expect(Math.abs(1 * (2 * a * p) + (f(1) - f(0)) * (2 * b)) < 1e-9, 'perpendicular to the curve');
    const [qx, qy] = at(inst, 2);
    expect(Math.abs(f(qx)) < 1e-9 && qy === 0, 'Q on the normal and the axis');
    expectClose(numOf(inst, 3), Math.abs(X * 0 - qx * Y) / 2, 'area of OPQ');
  },
});

// ---------------------------------------------------------------- tangents parallel to the axes
const parallelAxes = defineTemplate({
  id: 'p2.8.tangents-parallel-to-the-axes',
  family: 'p2.8.gradients',
  title: 'Points on a parametric curve where the tangent is parallel to the x-axis or the y-axis',
  spec: ['P7.5', 'P7.3'],
  chapter: 'P2.8',
  sections: ['8.1', '8.3'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 4,
  marks: 9,
  time: 11,
  commands: ['Find'],
  tags: ['parametric differentiation', 'stationary points', 'tangent parallel to the y-axis'],
  generate(r) {
    const a = r.pick([1, 1, 2, 3]),
      m = r.intNZ(-4, 4),
      e = r.int(-6, 6),
      n = r.int(1, 3),
      c = r.pick([1, 1, 2]),
      d = r.int(-6, 6);
    r.require(Math.abs(m) !== n);
    // x = a t² − 2am t + e, y = c t³ − 3cn² t + d
    const x = (t: number) => a * t * t - 2 * a * m * t + e,
      y = (t: number) => c * t ** 3 - 3 * c * n * n * t + d;
    const xT = sumTex([[a, 't^{2}'], [-2 * a * m, 't'], [e, '']]),
      yT = sumTex([[c, 't^{3}'], [-3 * c * n * n, 't'], [d, '']]);
    const dx = linTex(2 * a, -2 * a * m, 't'),
      dy = sumTex([[3 * c, 't^{2}'], [-3 * c * n * n, '']]);
    const lo = Math.abs(m) + 1;
    const DY: ExprSpec = ans.expr(ex(`\\frac{${dy}}{${dx}}`), ['t'], { domain: { t: [lo, lo + 4] }, label: '\\frac{dy}{dx} =' });
    const P1 = pt(x(-n), y(-n)),
      P2 = pt(x(n), y(n)),
      V = pt(x(m), y(m));
    r.require([x(-n), x(n), x(m), y(m)].every((v) => Math.abs(v) <= 120));
    return {
      stem: md`The curve $C$ has parametric equations $x = ${xT}$, $\;y = ${yT}$, $\;t \in \mathbb{R}$.`,
      parts: [
        part({ label: 'a', marks: 3, prompt: md`Find $${dydx}$ in terms of $t$.`, answer: DY, scheme: [B1(md`$${dxdt} = ${dx}$ and $${dydt} = ${dy}$`), M1(md`$${dydx} = ${dydt} \div ${dxdt}$`), A1(md`$${answerTex(DY)}$`)], hints: [md`Find $${dxdt}$ and $${dydt}$ first.`, md`$${dydt} = ${dy}$`, md`Divide $${dydt}$ by $${dxdt}$.`], solution: [md`$${dxdt} = ${dx}$ and $${dydt} = ${dy}$`, md`$${answerTex(DY)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`There are two points on $C$ where the tangent is parallel to the $x$-axis. Find the coordinates of the one where $t$ is positive.`, answer: P2, scheme: [M1(md`Solves $${dydt} = 0$: $t = \pm ${n}$`), A1(md`$${answerTex(P2)}$`)], hints: [md`Parallel to the $x$-axis means the gradient is $0$.`, md`The numerator must be zero: $${dy} = 0$.`, md`$t = ${n}$ gives the point you want.`], errors: [err('other-point', P1, md`That is the point where $t = ${-n}$: the question asks for the positive value of $t$.`, 1)], solution: [md`$${dydx} = 0$ when $${dy} = 0$, so $t^{2} = ${n * n}$ and $t = \pm ${n}$`, md`At $t = ${n}$ the point is $${answerTex(P2)}$`] }),
        part({ label: 'c', marks: 1, prompt: md`Find the coordinates of the other point where the tangent is parallel to the $x$-axis.`, answer: P1, scheme: [B1(md`$${answerTex(P1)}$`)], hints: [md`Use the other root of $${dy} = 0$.`, md`$t = ${-n}$`, 'Put brackets round the negative number when you square or cube it.'], solution: [md`At $t = ${-n}$ the point is $${answerTex(P1)}$`] }),
        part({ label: 'd', marks: 3, prompt: md`Find the coordinates of the point on $C$ where the tangent is parallel to the $y$-axis.`, answer: V, scheme: [M1(md`Sets $${dxdt} = 0$`), A1(md`$t = ${m}$`), A1(md`$${answerTex(V)}$`)], hints: [md`Parallel to the $y$-axis means $\dfrac{\mathrm{d}y}{\mathrm{d}x}$ has no value, because you would be dividing by zero.`, md`The denominator must be zero: $${dx} = 0$.`, md`$t = ${m}$`], solution: [md`The tangent is parallel to the $y$-axis when $${dxdt} = 0$: $\;${dx} = 0 \Rightarrow t = ${m}$`, md`The point is $${answerTex(V)}$`] }),
      ],
      params: { a, m, e, n, c, d },
    };
  },
  verify(inst) {
    const { a, m, e, n, c, d } = inst.params as Record<string, number>;
    const x = (t: number) => a * t * t - 2 * a * m * t + e,
      y = (t: number) => c * t ** 3 - 3 * c * n * n * t + d;
    const h = 1e-4,
      dx = (t: number) => (x(t + h) - x(t - h)) / (2 * h),
      dy = (t: number) => (y(t + h) - y(t - h)) / (2 * h);
    for (const t of [5.2, 6.1]) expectClose(evaluate((inst.parts[0].answer as ExprSpec).value, { t }), dy(t) / dx(t), 'dy/dx', 1e-5);
    const same = (k: number, t: number) => {
      const [X, Y] = at(inst, k);
      return Math.abs(X - x(t)) < 1e-6 && Math.abs(Y - y(t)) < 1e-6;
    };
    const flat = rootsIn(dy, -6.013, 6.017);
    expect(flat.length === 2 && same(2, flat[0]) && same(1, flat[1]), 'both points with dy/dt = 0');
    const up = rootsIn(dx, -6.013, 6.017);
    expect(up.length === 1 && same(3, up[0]) && Math.abs(dy(up[0])) > 0.1, 'the point with dx/dt = 0');
  },
});

// ---------------------------------------------------------------- rational parametric → Cartesian, domain and range
const rational = defineTemplate({
  id: 'p2.8.rational-parametric-to-cartesian',
  family: 'p2.8.cartesian-form',
  title: 'Rational parametric equations to Cartesian form y = f(x), with the domain and range',
  spec: ['P3.3', 'P2.8'],
  chapter: 'P2.8',
  sections: ['8.1'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 4,
  marks: 8,
  time: 10,
  commands: ['Find', 'Show that'],
  tags: ['parametric equations', 'Cartesian equation', 'algebraic fractions', 'domain', 'range'],
  generate(r) {
    const type = r.pick(['recip', 'frac'] as const);
    const a = r.int(1, 7),
      b = r.int(1, 7),
      c = r.int(1, 8),
      d = r.int(1, 7);
    r.require(b !== d && (type === 'frac' || a !== 1 || c !== 1));
    // recip: x = a/(t+b) → t = (a − bx)/x → y = c/(t+d) = cx/(a + (d − b)x)
    // frac:  x = t/(t+b) → t = bx/(1 − x) → y = c(1 − x)/(d + (b − d)x)
    const xTex = type === 'recip' ? `\\dfrac{${a}}{t + ${b}}` : `\\dfrac{t}{t + ${b}}`;
    const yTex = `\\dfrac{${c}}{t + ${d}}`;
    const hiX = type === 'recip' ? Q.of(a, b) : Q.ONE;
    const tTex = type === 'recip' ? `\\frac{${sumTex([[a, ''], [-b, 'x']])}}{x}` : `\\frac{${coefBody(b, 'x')}}{1 - x}`;
    const yx = type === 'recip' ? `\\frac{${coefBody(c, 'x')}}{${sumTex([[a, ''], [d - b, 'x']])}}` : `\\frac{${c === 1 ? '1 - x' : `${c}(1 - x)`}}{${sumTex([[d, ''], [b - d, 'x']])}}`;
    const Tt: ExprSpec = ans.expr(ex(tTex), ['x'], { domain: { x: [0.1 * hiX.value, 0.9 * hiX.value] }, label: 't =' });
    const C: ExprSpec = ans.expr(ex(yx), ['x'], { domain: { x: [0.1 * hiX.value, 0.9 * hiX.value] }, label: 'y =' });
    const Dm: IntervalSpec = ans.interval([iv(num(0), exq(hiX), false, false)], 'x');
    const Rg: IntervalSpec = ans.interval([iv(num(0), exq(Q.of(c, d)), false, false)], 'y', { aliases: ['f(x)', 'f', 'y'], display: '\\mathrm{f}(x)' });
    const step = type === 'recip' ? md`$x(t + ${b}) = ${a} \Rightarrow ${coefBody(1, 'xt')} = ${sumTex([[a, ''], [-b, 'x']])}$` : md`$x(t + ${b}) = t \Rightarrow ${coefBody(b, 'x')} = t - xt = t(1 - x)$`;
    const sub = type === 'recip' ? `\\dfrac{${c}}{\\frac{${sumTex([[a, ''], [-b, 'x']])}}{x} + ${d}}` : `\\dfrac{${c}}{\\frac{${coefBody(b, 'x')}}{1 - x} + ${d}}`;
    const times = type === 'recip' ? 'x' : '1 - x';
    const tidy = type === 'recip' ? `\\dfrac{${coefBody(c, 'x')}}{${sumTex([[a, ''], [-b, 'x']])} + ${coefBody(d, 'x')}}` : `\\dfrac{${c === 1 ? '1 - x' : `${c}(1 - x)`}}{${coefBody(b, 'x')} + ${d === 1 ? '(1 - x)' : `${d}(1 - x)`}}`;
    return {
      stem: md`A curve has parametric equations $x = ${xTex}$, $\;y = ${yTex}$, $\;t > 0$.`,
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Express $t$ in terms of $x$.`, answer: Tt, scheme: [M1(md`Multiplies by $(t + ${b})$ and collects the terms in $t$`), A1(md`$${answerTex(Tt)}$`)], hints: [md`Multiply both sides of $x = ${xTex}$ by $(t + ${b})$.`, md`Get every term with $t$ on one side.`, type === 'recip' ? md`$xt = ${sumTex([[a, ''], [-b, 'x']])}$` : md`Factorise: $t(1 - x) = ${coefBody(b, 'x')}$.`], solution: [step, md`$${answerTex(Tt)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`Hence find a Cartesian equation of the curve in the form $y = \mathrm{f}(x)$, giving $\mathrm{f}(x)$ as a single fraction in its simplest form.`, answer: C, scheme: [M1(md`Substitutes their expression for $t$ into $y = ${yTex}$`), M1(md`Multiplies top and bottom by $${times}$ to clear the fraction inside the fraction`), A1(md`$${answerTex(C)}$`)], hints: [md`$y = ${sub}$`, md`Multiply the top and the bottom by $${times}$.`, 'Collect like terms in the denominator.'], solution: [md`$y = ${sub} = ${tidy}$`, md`$${answerTex(C)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`State the domain of $\mathrm{f}$.`, answer: Dm, scheme: [M1(md`Considers $x$ at $t = 0$ and as $t$ becomes very large`), A1(md`$${answerTex(Dm)}$`)], hints: [md`The domain of $\mathrm{f}$ is the set of values that $x$ can take.`, md`What is $x$ when $t = 0$? What does $x$ get close to when $t$ is very large?`, md`$t = 0$ is not included, so neither end value is reached.`], solution: [type === 'recip' ? md`When $t = 0$, $x = ${hiX.toLatex()}$; as $t$ increases $x$ decreases towards $0$. Neither value is reached.` : md`When $t = 0$, $x = 0$; as $t$ increases $x$ increases towards $1$. Neither value is reached.`, md`$${answerTex(Dm)}$`] }),
        part({ label: 'd', marks: 1, prompt: md`State the range of $\mathrm{f}$.`, answer: Rg, scheme: [B1(md`$${answerTex(Rg)}$`)], hints: [md`The range of $\mathrm{f}$ is the set of values that $y$ can take.`, md`When $t = 0$, $y = ${Q.of(c, d).toLatex()}$.`, md`As $t$ increases, $y$ decreases towards $0$.`], solution: [md`When $t = 0$, $y = ${Q.of(c, d).toLatex()}$, and $y$ decreases towards $0$ as $t$ increases, so $${answerTex(Rg)}$`] }),
      ],
      params: { type, a, b, c, d },
    };
  },
  verify(inst) {
    const { type, a, b, c, d } = inst.params as { type: string; a: number; b: number; c: number; d: number };
    const x = (t: number) => (type === 'recip' ? a / (t + b) : t / (t + b)),
      y = (t: number) => c / (t + d);
    for (const t of [0.4, 1.7, 6, 30]) {
      expectClose(evaluate((inst.parts[0].answer as ExprSpec).value, { x: x(t) }), t, 't in terms of x', 1e-6);
      expectClose(evaluate((inst.parts[1].answer as ExprSpec).value, { x: x(t) }), y(t), 'Cartesian matches the curve', 1e-6);
    }
    const ends = (k: number) => {
      const s = (inst.parts[k].answer as IntervalSpec).set[0];
      return [evaluate(s.lo), evaluate(s.hi)];
    };
    for (const [k, f] of [[2, x], [3, y]] as [number, (t: number) => number][]) {
      const [p, q] = ends(k);
      const e = [f(1e-9), f(1e9)].sort((u, v) => u - v);
      expect(Math.abs(p - e[0]) < 1e-6 && Math.abs(q - e[1]) < 1e-6, 'ends of the interval');
    }
  },
});

// ---------------------------------------------------------------- area under x = at² + c, y = kt(b − t)
const areaPoly = defineTemplate({
  id: 'p2.8.area-under-polynomial-parametric-curve',
  family: 'p2.8.areas',
  title: 'Area between a parametric curve and the x-axis, by integrating y dx/dt',
  spec: ['P8.3', 'P7.5'],
  chapter: 'P2.8',
  sections: ['8.1', '8.4'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 4,
  marks: 10,
  time: 12,
  commands: ['Find'],
  tags: ['parametric integration', 'area under a curve', 'maximum', 'diagram'],
  generate(r) {
    const a = r.int(1, 3),
      c = r.int(0, 5),
      k = r.int(1, 4),
      b = r.int(2, 5);
    const x = (t: number) => a * t * t + c,
      y = (t: number) => k * t * (b - t);
    const xT = sumTex([[a, 't^{2}'], [c, '']]),
      yT = sumTex([[k * b, 't'], [-k, 't^{2}']]);
    const A = pt(c, 0),
      B = pt(a * b * b + c, 0);
    const top = pt(Q.of(a * b * b, 4).add(c), Q.of(k * b * b, 4));
    const integ = sumTex([[2 * a * k * b, 't^{2}'], [-2 * a * k, 't^{3}']]);
    const F = sumTex([[Q.of(2 * a * k * b, 3), 't^{3}'], [Q.of(-a * k, 2), 't^{4}']]);
    const area = Q.of(a * k * b ** 4, 6);
    r.require(area.value < 700);
    const AR: ExactSpec = ans.exact(exq(area), ['exact']);
    const svg = plot({
      x: range([c, a * b * b + c], 0.12),
      y: [-0.18 * y(b / 2), 1.2 * y(b / 2)],
      curves: [{ para: { x, y, t: [0, b] }, label: 'C', labelAt: b * 0.66, labelDy: -8 }],
      shade: [{ upper: (X) => y(Math.sqrt(Math.max(0, (X - c) / a))), from: c, to: a * b * b + c, label: 'R' }],
      points: [...(c ? [{ x: c, y: 0, label: 'A', dy: 16 }] : []), { x: a * b * b + c, y: 0, label: 'B', dy: 16 }],
    });
    return {
      stem: md`The curve $C$ has parametric equations $x = ${xT}$, $\;y = ${yT}$, $\;0 \leqslant t \leqslant ${b}$. $C$ starts at the point $A$${c === 0 ? ', which is the origin,' : ''} and ends at the point $B$, and both points are on the $x$-axis. The region $R$, shown shaded, is bounded by $C$ and the $x$-axis.`,
      diagram: { svg, alt: 'The curve C rises from a point A on the x-axis to a maximum and comes back down to B on the x-axis. The region R under the curve is shaded.' },
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find the coordinates of $B$.`, answer: B, scheme: [M1(md`Uses $y = 0$ to get $t = 0$ or $t = ${b}$`), A1(md`$${answerTex(B)}$`)], hints: [md`$B$ is at the end of the curve.`, md`Which value of $t$ makes $y = 0$, other than $t = 0$?`, md`Substitute $t = ${b}$ into $x$.`], errors: [err('start-point', A, md`That is $A$, where $t = 0$.`, 1)], solution: [md`$y = ${coefBody(k, 't')}(${b} - t) = 0$ when $t = 0$ (at $A$) or $t = ${b}$ (at $B$)`, md`$x = ${a === 1 ? '' : `${a} \\times `}${b}^{2}${c ? ` + ${c}` : ''} = ${a * b * b + c}$, so $B$ is $${answerTex(B)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`Find the coordinates of the highest point of $C$.`, answer: top, scheme: [M1(md`Sets $${dydt} = ${sumTex([[k * b, ''], [-2 * k, 't']])}$ equal to $0$`), A1(md`$t = ${Q.of(b, 2).toLatex()}$`), A1(md`$${answerTex(top)}$`)], hints: [md`At the highest point $${dydx} = 0$, so $${dydt} = 0$.`, md`$${dydt} = ${sumTex([[k * b, ''], [-2 * k, 't']])}$`, md`Substitute $t = ${Q.of(b, 2).toLatex()}$ into both equations.`], solution: [md`$${dydt} = ${sumTex([[k * b, ''], [-2 * k, 't']])} = 0 \Rightarrow t = ${Q.of(b, 2).toLatex()}$`, md`The highest point is $${answerTex(top)}$`] }),
        part({ label: 'c', marks: 5, prompt: md`Use integration to find the exact area of $R$.`, answer: AR, scheme: [M1(md`Area $= \displaystyle\int y\,${dxdt}\,\mathrm{d}t$ with $${dxdt} = ${2 * a}t$`), A1(md`$\displaystyle\int_{0}^{${b}} \left(${integ}\right)\mathrm{d}t$`), M1('Integrates, raising each power of t by 1'), A1(md`$${F}$`), A1(md`$${answerTex(AR)}$`)], hints: [md`Area $= \displaystyle\int y\,${dxdt}\,\mathrm{d}t$, with limits that are values of $t$.`, md`$${dxdt} = ${2 * a}t$, so you need $\displaystyle\int_{0}^{${b}} \left(${yT}\right)\left(${2 * a}t\right)\mathrm{d}t$.`, md`Expand first: $${integ}$.`], errors: [err('no-dxdt', ans.exact(exq(Q.of(k * b ** 3, 6))), md`Include $${dxdt}$: the area is $\displaystyle\int y\,${dxdt}\,\mathrm{d}t$, not $\displaystyle\int y\,\mathrm{d}t$.`, 0)], solution: [md`$${dxdt} = ${2 * a}t$, so the area is $\displaystyle\int_{0}^{${b}} \left(${yT}\right)\left(${2 * a}t\right)\mathrm{d}t = \int_{0}^{${b}} \left(${integ}\right)\mathrm{d}t$`, md`$= \left[${F}\right]_{0}^{${b}}$`, md`$= ${Q.of(2 * a * k * b ** 4, 3).toLatex()} - ${Q.of(a * k * b ** 4, 2).toLatex()} = ${answerTex(AR)}$`] }),
      ],
      params: { a, b, c, k },
    };
  },
  verify(inst) {
    const { a, b, c, k } = inst.params as Record<string, number>;
    const y = (t: number) => k * b * t - k * t * t;
    const [bx, by] = at(inst, 0);
    expect(by === 0 && Math.abs(y(b)) < 1e-9 && Math.abs(bx - (a * b * b + c)) < 1e-9, 'B');
    const [tx, ty] = at(inst, 1);
    for (let t = 0; t <= b; t += 0.01) expect(y(t) <= ty + 1e-9, 'nothing on the curve is higher');
    const yx = (X: number) => y(Math.sqrt(Math.max(0, (X - c) / a)));
    expectClose(yx(tx), ty, 'highest point is on the curve');
    expectClose(numOf(inst, 2), integrate(yx, c, bx), 'area from the Cartesian form', 1e-4);
  },
});

// ---------------------------------------------------------------- x = ln(t + a), y = k/(t + b): area by partial fractions
const areaLn = defineTemplate({
  id: 'p2.8.area-with-logs-and-partial-fractions',
  family: 'p2.8.areas',
  title: 'Curve with x = ln(t + a): Cartesian form, and an exact area using partial fractions',
  spec: ['P8.3', 'P8.6', 'P3.3'],
  chapter: 'P2.8',
  sections: ['8.1', '8.4'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 5,
  marks: 11,
  time: 14,
  commands: ['Find', 'Show that'],
  tags: ['parametric integration', 'area under a curve', 'partial fractions', 'logarithms'],
  generate(r) {
    const a = r.int(1, 6),
      b = r.int(1, 6),
      m = r.int(1, 4),
      t2 = r.int(1, 8);
    r.require(a !== b);
    const g = b - a; // 1/((t+a)(t+b)) = (1/g)[1/(t+a) − 1/(t+b)]
    const k = m * Math.abs(g);
    // area = (k/g)[ln((t+a)/(t+b))] from 0 to t2, written as a positive log
    const q0 = Q.of((t2 + a) * b, (t2 + b) * a);
    const ratio = g > 0 ? q0 : q0.inv();
    r.require(ratio.value > 1.02 && k <= 16);
    const lnQ = (q: Q) => `\\ln\\left(${q.toLatex()}\\right)`;
    const AR: ExactSpec = ans.exact(ex(`${m === 1 ? '' : m}${lnQ(ratio)}`), ['exact']);
    const CART: ExprSpec = ans.expr(ex(`\\frac{${k}}{e^{x} ${g > 0 ? '+' : '-'} ${Math.abs(g)}}`), ['x'], { domain: { x: [Math.log(a + 0.2), Math.log(a + t2 + 1)] }, label: 'y =' });
    const integrand = `\\frac{${k}}{(t + ${a})(t + ${b})}`;
    const s = Math.sign(g);
    const PF = s > 0 ? `\\frac{${m}}{t + ${a}} - \\frac{${m}}{t + ${b}}` : `\\frac{${m}}{t + ${b}} - \\frac{${m}}{t + ${a}}`;
    const PFx: ExprSpec = ans.expr(ex(PF), ['t'], { domain: { t: [0.2, 6] } });
    const [p, q] = s > 0 ? [a, b] : [b, a];
    const mT = m === 1 ? '' : `${m}`;
    return {
      stem: md`The curve $C$ has parametric equations $x = \ln(t + ${a})$, $\;y = \dfrac{${k}}{t + ${b}}$, $\;t \geqslant 0$. The region $R$ is bounded by $C$, the $x$-axis and the lines with equations $x = ${a === 1 ? '0' : `\\ln ${a}`}$ and $x = \ln ${t2 + a}$.`,
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find a Cartesian equation of $C$ in the form $y = \mathrm{f}(x)$.`, answer: CART, scheme: [M1(md`$t = \mathrm{e}^{x} - ${a}$`), A1(md`$${answerTex(CART)}$`)], hints: [md`Make $t$ the subject of $x = \ln(t + ${a})$.`, md`$t + ${a} = \mathrm{e}^{x}$`, md`Substitute $t = \mathrm{e}^{x} - ${a}$ into $y$.`], solution: [md`$\mathrm{e}^{x} = t + ${a} \Rightarrow t = \mathrm{e}^{x} - ${a}$`, md`$${answerTex(CART)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`Show that the area of $R$ is given by $\displaystyle\int_{0}^{${t2}} ${integrand}\,\mathrm{d}t$.`, answer: ans.self(md`$${dxdt} = \dfrac{1}{t + ${a}}$. When $x = ${a === 1 ? '0' : `\\ln ${a}`}$, $t = 0$, and when $x = \ln ${t2 + a}$, $t = ${t2}$. So the area is $\displaystyle\int y\,${dxdt}\,\mathrm{d}t = \int_{0}^{${t2}} \frac{${k}}{t + ${b}} \times \frac{1}{t + ${a}}\,\mathrm{d}t = \int_{0}^{${t2}} ${integrand}\,\mathrm{d}t$.`), scheme: [B1(md`$${dxdt} = \dfrac{1}{t + ${a}}$`), M1(md`Uses $\displaystyle\int y\,${dxdt}\,\mathrm{d}t$`), { code: 'A1*', text: md`Shows that the limits are $t = 0$ and $t = ${t2}$ and reaches the given integral`, final: true }], hints: [md`Area $= \displaystyle\int y\,${dxdt}\,\mathrm{d}t$`, md`Differentiate $\ln(t + ${a})$.`, md`Change the limits: what is $t$ when $x = \ln ${t2 + a}$?`], solution: [md`$${dxdt} = \dfrac{1}{t + ${a}}$`, md`When $x = ${a === 1 ? '0' : `\\ln ${a}`}$, $t = 0$; when $x = \ln ${t2 + a}$, $t = ${t2}$`, md`Area $= \displaystyle\int_{0}^{${t2}} \frac{${k}}{t + ${b}} \times \frac{1}{t + ${a}}\,\mathrm{d}t = \int_{0}^{${t2}} ${integrand}\,\mathrm{d}t$`] }),
        part({ label: 'c', marks: 2, prompt: md`Express $${integrand}$ in partial fractions.`, answer: PFx, scheme: [M1(md`$${k} = A(t + ${b}) + B(t + ${a})$ and substitutes a value of $t$`), A1(md`$${PF}$`)], hints: [md`Write $\dfrac{A}{t + ${a}} + \dfrac{B}{t + ${b}}$.`, md`$${k} = A(t + ${b}) + B(t + ${a})$`, md`Use $t = ${-a}$ and $t = ${-b}$.`], solution: [md`$${k} = A(t + ${b}) + B(t + ${a})$`, md`$t = ${-a}$ gives $A = ${s * m}$ and $t = ${-b}$ gives $B = ${-s * m}$`, md`$${answerTex(PFx)}$`] }),
        part({ label: 'd', marks: 4, prompt: md`Hence find the exact area of $R$, giving your answer as a single logarithm or a multiple of a single logarithm.`, answer: AR, scheme: [M1('Integrates to logarithms'), A1(md`$${mT}\ln(t + ${p}) - ${mT}\ln(t + ${q})$`), dM1(md`Substitutes the limits $${t2}$ and $0$ and uses a law of logarithms`), A1(md`$${answerTex(AR)}$`)], hints: [md`$\displaystyle\int \frac{1}{t + a}\,\mathrm{d}t = \ln|t + a| + c$`, md`$\left[${mT}\ln\left(\dfrac{t + ${p}}{t + ${q}}\right)\right]_{0}^{${t2}}$`, md`$\ln u - \ln v = \ln\dfrac{u}{v}$`], solution: [md`$\displaystyle\int_{0}^{${t2}} \left(${PF}\right)\mathrm{d}t = \left[${mT}\ln\left(\frac{t + ${p}}{t + ${q}}\right)\right]_{0}^{${t2}}$`, md`$= ${mT}${lnQ(Q.of(t2 + p, t2 + q))} - ${mT}${lnQ(Q.of(p, q))}$`, md`$= ${answerTex(AR)}$`] }),
      ],
      params: { a, b, k, t2 },
    };
  },
  verify(inst) {
    const { a, b, k, t2 } = inst.params as Record<string, number>;
    const f = (x: number) => evaluate((inst.parts[0].answer as ExprSpec).value, { x });
    for (const t of [0.3, 1, 4]) {
      expectClose(f(Math.log(t + a)), k / (t + b), 'Cartesian matches the curve');
      expectClose(evaluate((inst.parts[2].answer as ExprSpec).value, { t }), k / ((t + a) * (t + b)), 'partial fractions');
    }
    expectClose(numOf(inst, 3), integrate(f, Math.log(a), Math.log(t2 + a)), 'area under y = f(x)', 1e-6);
  },
});

// ---------------------------------------------------------------- tangent meets the curve again
const tangentAgain = defineTemplate({
  id: 'p2.8.tangent-meets-curve-again',
  family: 'p2.8.intersections',
  title: 'Tangent to a parametric curve, and the second point where it meets the curve',
  spec: ['P7.5', 'P3.3', 'P2.4'],
  chapter: 'P2.8',
  sections: ['8.1', '8.4'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 5,
  marks: 11,
  time: 14,
  commands: ['Find'],
  tags: ['parametric differentiation', 'tangent', 'intersection', 'factor theorem', 'cubic'],
  generate(r) {
    const p = r.pick([-3, -2, -2, -1, -1, 1, 1, 2, 2, 3]),
      k = r.pick([-7, -5, -4, -3, 1, 3, 4, 5, 7, 8, 9, 12, 15]),
      c = r.int(-5, 5);
    // x = t³ − kt, y = t² + c; the tangent at t = p meets C again at t = q = −(p² + k)/(2p)
    const q = Q.of(-(p * p + k), 2 * p);
    r.require(q.isInt && Math.abs(q.value) <= 5 && q.value !== p && !q.isZero && 3 * p * p !== k);
    const qn = q.value;
    const x = (t: number) => t ** 3 - k * t,
      y = (t: number) => t * t + c;
    const m = Q.of(2 * p, 3 * p * p - k);
    const line = lineInts(m, Q.of(x(p)), Q.of(y(p)));
    const T: EquationSpec = ans.eq(ex(lineTex(line)), num(0), ['x', 'y'], ['ax+by+c=0']);
    const A = pt(x(p), y(p)),
      B = pt(x(qn), y(qn));
    const xT = sumTex([[1, 't^{3}'], [-k, 't']]),
      yT = sumTex([[1, 't^{2}'], [c, '']]);
    const [P, R, S] = line;
    // substitute: P(t³ − kt) + R(t² + c) + S = 0
    const cubic = sumTex([[P, 't^{3}'], [R, 't^{2}'], [-P * k, 't'], [R * c + S, '']]);
    const br2 = p > 0 ? `(t - ${p})^{2}` : `(t + ${-p})^{2}`;
    // P t³ + … = (t − p)²(P t − Pq)
    const last = linTex(P, -P * qn, 't');
    const dx = sumTex([[3, 't^{2}'], [-k, '']]);
    return {
      stem: md`The curve $C$ has parametric equations $x = ${xT}$, $\;y = ${yT}$, $\;t \in \mathbb{R}$. The point $A$ on $C$ is where $t = ${p}$.`,
      parts: [
        part({ label: 'a', marks: 1, prompt: md`Find the coordinates of $A$.`, answer: A, scheme: [B1(md`$${answerTex(A)}$`)], hints: [md`Substitute $t = ${p}$ into both equations.`, md`$x = ${br(p)}^{3} ${k < 0 ? '+' : '-'} ${Math.abs(k)} \times ${br(p)}$`, md`$y = ${br(p)}^{2}${c ? (c < 0 ? ` - ${-c}` : ` + ${c}`) : ''}$`], solution: [md`$x = ${br(p)}^{3} ${k < 0 ? '+' : '-'} ${Math.abs(k)} \times ${br(p)} = ${x(p)}$ and $y = ${br(p)}^{2}${c ? (c < 0 ? ` - ${-c}` : ` + ${c}`) : ''} = ${y(p)}$`, md`$A$ is $${answerTex(A)}$`] }),
        part({ label: 'b', marks: 5, prompt: md`Find an equation of the tangent to $C$ at $A$, giving your answer in the form $ax + by + c = 0$, where $a$, $b$ and $c$ are integers.`, answer: T, scheme: [M1(md`Differentiates both with respect to $t$`), A1(md`$${dydx} = \dfrac{2t}{${dx}}$`), M1(md`Substitutes $t = ${p}$ to get $${m.toLatex()}$`), dM1(md`Uses $y - y_{1} = m(x - x_{1})$ with the coordinates of $A$`), A1(md`$${answerTex(T)}$`)], hints: [md`$${dydx} = \dfrac{\mathrm{d}y/\mathrm{d}t}{\mathrm{d}x/\mathrm{d}t}$`, md`$${dxdt} = ${dx}$ and $${dydt} = 2t$`, md`The gradient at $A$ is $${m.toLatex()}$.`], solution: [md`$${dxdt} = ${dx}$ and $${dydt} = 2t$, so $${dydx} = \dfrac{2t}{${dx}}$`, md`At $t = ${p}$ the gradient is $${m.toLatex()}$`, md`$y ${y(p) < 0 ? '+' : '-'} ${Math.abs(y(p))} = ${co1(m.toLatex())}\left(x ${x(p) < 0 ? '+' : '-'} ${Math.abs(x(p))}\right)$`, md`$${answerTex(T)}$`] }),
        part({ label: 'c', marks: 5, prompt: md`The tangent at $A$ meets $C$ again at the point $B$. Find the coordinates of $B$.`, answer: B, scheme: [M1(md`Substitutes $x = ${xT}$ and $y = ${yT}$ into the equation of the tangent`), A1(md`$${cubic} = 0$`), M1(md`Uses the factor $(t ${p < 0 ? '+' : '-'} ${Math.abs(p)})$, which is repeated, to factorise`), A1(md`$t = ${qn}$`), A1(md`$${answerTex(B)}$`)], hints: [md`Replace $x$ and $y$ in the tangent by their expressions in $t$.`, md`You get $${cubic} = 0$, and $t = ${p}$ must be a root because $A$ is on the line.`, md`The line touches $C$ at $A$, so $${br2}$ is a factor.`], errors: [err('same-point', A, md`That is $A$ itself. Find the other value of $t$.`, 1)], solution: [md`Substituting: $${cubic} = 0$`, md`The line touches $C$ at $t = ${p}$, so $${br2}$ is a factor: $${br2}(${last}) = 0$`, md`At $B$, $t = ${qn}$, so $B$ is $${answerTex(B)}$`] }),
      ],
      params: { p, k, c, q: qn },
    };
  },
  verify(inst) {
    const { p, k, c, q } = inst.params as Record<string, number>;
    const x = (t: number) => t ** 3 - k * t,
      y = (t: number) => t * t + c;
    const [ax, ay] = at(inst, 0);
    expect(ax === x(p) && ay === y(p), 'A');
    const T = inst.parts[1].answer as EquationSpec;
    checkTangent(T, x, y, p);
    const g = (t: number) => evaluate(T.lhs, { x: x(t), y: y(t) });
    const [bx, by] = at(inst, 2);
    expect(bx === x(q) && by === y(q) && Math.abs(g(q)) < 1e-7, 'B is on the line and on the curve');
    // a cubic with a double root at p has exactly one other root
    for (const t of [-7.3, 2.6, 8.1]) expectClose(g(t) / ((t - p) ** 2 * (t - q)), g(10.7) / ((10.7 - p) ** 2 * (10.7 - q)), 'no other intersections', 1e-6);
  },
});

// ---------------------------------------------------------------- tangent to an ellipse and the triangle it cuts off
const ellipse = defineTemplate({
  id: 'p2.8.ellipse-tangent-triangle',
  family: 'p2.8.gradients',
  title: 'Tangent to x = a cos θ, y = b sin θ, and the triangle it makes with the axes',
  spec: ['P7.5', 'P5.6', 'P3.3'],
  chapter: 'P2.8',
  sections: ['8.2', '8.4'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 5,
  marks: 11,
  time: 14,
  commands: ['Find', 'Show that'],
  tags: ['parametric differentiation', 'tangent', 'ellipse', 'exact values', 'double angle', 'diagram'],
  generate(r) {
    const a = r.int(1, 9),
      b = r.int(1, 9),
      w = r.pick([3, 6] as const);
    r.require(a !== b && Math.max(a, b) / Math.min(a, b) < 4);
    const th = Math.PI / w,
      thT = `\\frac{\\pi}{${w}}`;
    /** q√n as LaTeX */
    const root = (q: Q, n: number) => {
      const s = q.sign < 0 ? '-' : '',
        N = Math.abs(q.n),
        top = `${N === 1 ? '' : N}\\sqrt{${n}}`;
      return q.d === 1 ? `${s}${top}` : `${s}\\frac{${top}}{${q.d}}`;
    };
    // tangent: (x cos θ)/a + (y sin θ)/b = 1
    const T = { 6: { m: root(Q.of(-b, a), 3), c: `${2 * b}`, X: root(Q.of(2 * a, 3), 3), P: [root(Q.of(a, 2), 3), Q.of(b, 2).toLatex()], A: root(Q.of(2 * a * b, 3), 3) }, 3: { m: root(Q.of(-b, 3 * a), 3), c: root(Q.of(2 * b, 3), 3), X: `${2 * a}`, P: [Q.of(a, 2).toLatex(), root(Q.of(b, 2), 3)], A: root(Q.of(2 * a * b, 3), 3) } }[w];
    const DY: ExprSpec = ans.expr(ex(`-\\frac{${coefBody(b, '\\cos\\theta')}}{${coefBody(a, '\\sin\\theta')}}`), ['theta'], { domain: { theta: [0.2, 1.4] }, label: '\\frac{dy}{dx} =' });
    const E: EquationSpec = ans.eq(sym('y'), ex(`${T.m}x + ${T.c}`), ['x', 'y']);
    const AR: ExactSpec = ans.exact(ex(T.A), ['exact']);
    const LEAST: ExactSpec = ans.exact(exq(a * b));
    const X0 = a / Math.cos(th),
      Y0 = b / Math.sin(th);
    const svg = plot({
      x: [-0.12 * X0, 1.15 * X0],
      y: [-0.15 * Y0, 1.15 * Y0],
      curves: [
        { para: { x: (t) => a * Math.cos(t), y: (t) => b * Math.sin(t), t: [0, Math.PI / 2] }, label: 'C', labelAt: w === 6 ? 1.2 : 0.25, labelDx: -14, labelDy: 14 },
        { f: (x) => Y0 - (Y0 / X0) * x, from: 0, to: X0, cls: 'dg-line' },
      ],
      points: [
        { x: a * Math.cos(th), y: b * Math.sin(th), label: 'P', dx: 8, dy: -6 },
        { x: X0, y: 0, label: 'A', dy: 16 },
        { x: 0, y: Y0, label: 'B', dx: -14 },
      ],
    });
    return {
      stem: md`The curve $C$ has parametric equations $x = ${coefBody(a, '\\cos\\theta')}$, $\;y = ${coefBody(b, '\\sin\\theta')}$, $\;0 \leqslant \theta \leqslant \dfrac{\pi}{2}$. The tangent to $C$ at the point $P$ meets the $x$-axis at $A$ and the $y$-axis at $B$. $O$ is the origin.`,
      diagram: { svg, alt: 'A quarter of an ellipse C in the first quadrant. The tangent at a point P on C slopes down from B on the y-axis to A on the x-axis.' },
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find $${dydx}$ in terms of $\theta$.`, answer: DY, scheme: [M1(md`Divides $\dfrac{\mathrm{d}y}{\mathrm{d}\theta} = ${coefBody(b, '\\cos\\theta')}$ by $\dfrac{\mathrm{d}x}{\mathrm{d}\theta} = -${coefBody(a, '\\sin\\theta')}$`), A1(md`$${answerTex(DY)}$`)], hints: [md`$\dfrac{\mathrm{d}x}{\mathrm{d}\theta} = -${coefBody(a, '\\sin\\theta')}$`, md`$\dfrac{\mathrm{d}y}{\mathrm{d}\theta} = ${coefBody(b, '\\cos\\theta')}$`, md`$${dydx} = \dfrac{\mathrm{d}y/\mathrm{d}\theta}{\mathrm{d}x/\mathrm{d}\theta}$`], errors: [err('lost-sign', ans.expr(ex(`\\frac{${coefBody(b, '\\cos\\theta')}}{${coefBody(a, '\\sin\\theta')}}`), ['theta'], { domain: { theta: [0.2, 1.4] } }), md`$\cos\theta$ differentiates to $-\sin\theta$.`, 1)], solution: [md`$\dfrac{\mathrm{d}x}{\mathrm{d}\theta} = -${coefBody(a, '\\sin\\theta')}$ and $\dfrac{\mathrm{d}y}{\mathrm{d}\theta} = ${coefBody(b, '\\cos\\theta')}$`, md`$${answerTex(DY)}$`] }),
        part({ label: 'b', marks: 4, prompt: md`Given that $\theta = ${thT}$ at $P$, find an equation of the tangent at $P$ in the form $y = mx + c$, where $m$ and $c$ are exact.`, answer: E, scheme: [B1(md`$P$ is $\left(${T.P[0]}, ${T.P[1]}\right)$`), M1(md`Gradient at $P$: $${T.m}$`), dM1(md`Uses $y - y_{1} = m(x - x_{1})$`), A1(md`$${answerTex(E)}$`)], hints: [md`Find the exact coordinates of $P$ and the gradient there.`, md`$P$ is $\left(${T.P[0]}, ${T.P[1]}\right)$.`, md`The gradient is $${T.m}$.`], solution: [md`$P$ is $\left(${T.P[0]}, ${T.P[1]}\right)$ and the gradient there is $${T.m}$`, md`$y - ${T.P[1]} = ${co1(T.m)}\left(x - ${T.P[0]}\right)$`, md`$${answerTex(E)}$`] }),
        part({ label: 'c', marks: 3, prompt: md`Find the exact area of triangle $OAB$ when $\theta = ${thT}$ at $P$.`, answer: AR, scheme: [M1(md`Finds where the tangent meets each axis`), A1(md`$OA = ${T.X}$ and $OB = ${T.c}$`), A1(md`$${answerTex(AR)}$`)], hints: [md`Put $y = 0$ to find $OA$ and $x = 0$ to find $OB$.`, md`$OB = ${T.c}$`, md`The triangle has a right angle at $O$: area $= \frac{1}{2} \times OA \times OB$.`], solution: [md`$x = 0$ gives $OB = ${T.c}$, and $y = 0$ gives $OA = ${T.X}$`, md`Area $= \frac{1}{2} \times ${T.X} \times ${T.c} = ${answerTex(AR)}$`] }),
        part({ label: 'd', marks: 2, prompt: md`In general the area of triangle $OAB$ is $\dfrac{${a * b}}{\sin 2\theta}$ for $0 < \theta < \dfrac{\pi}{2}$. Find the least possible area of triangle $OAB$.`, answer: LEAST, scheme: [M1(md`The area is least when $\sin 2\theta$ is greatest, which is $1$`), A1(md`$${answerTex(LEAST)}$`)], hints: ['A fraction with a fixed numerator is least when its denominator is greatest.', md`What is the greatest value of $\sin 2\theta$?`, md`It happens when $\theta = \dfrac{\pi}{4}$.`], solution: [md`The greatest value of $\sin 2\theta$ is $1$ (when $\theta = \dfrac{\pi}{4}$), so the least area is $${answerTex(LEAST)}$`] }),
      ],
      params: { a, b, w },
    };
  },
  verify(inst) {
    const { a, b, w } = inst.params as Record<string, number>;
    const x = (t: number) => a * Math.cos(t),
      y = (t: number) => b * Math.sin(t);
    for (const t of [0.4, 1.1]) expectClose(evaluate((inst.parts[0].answer as ExprSpec).value, { theta: t }), (b * Math.cos(t)) / (-a * Math.sin(t)), 'dy/dx');
    const E = inst.parts[1].answer as EquationSpec;
    checkTangent(E, x, y, Math.PI / w);
    const f = (X: number) => evaluate(E.rhs, { x: X });
    const tri = (t: number) => {
      const m = (b * Math.cos(t)) / (-a * Math.sin(t)),
        c = y(t) - m * x(t);
      return Math.abs((c * (c / m)) / 2);
    };
    expectClose(numOf(inst, 2), (f(0) * f(0)) / (2 * (f(0) - f(1))), 'area from the tangent');
    expectClose(numOf(inst, 2), tri(Math.PI / w), 'area from first principles');
    expectClose((a * b) / Math.sin(2 * 0.37), tri(0.37), 'general area formula');
    let least = Infinity;
    for (let t = 0.002; t < Math.PI / 2; t += 0.002) least = Math.min(least, tri(t));
    expectClose(numOf(inst, 3), least, 'least area', 1e-4);
  },
});

const templates: Template[] = [gradientAt, normalParabola, parallelAxes, rational, areaPoly, areaLn, tangentAgain, ellipse];
export default templates;
