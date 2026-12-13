/** Mechanics Year 2, Chapter 8 — more vectors in kinematics: constant velocity, projectiles with vectors, and calculus with vectors. */
import { Q } from '../../../engine/core/rational';
import { evaluate, num, sym } from '../../../engine/core/expr';
import { derivative, expect, expectClose, integrate } from '../../../engine/core/numeric';
import { fmtNum, fmtSF } from '../../../engine/core/format';
import { answerTex } from '../../../engine/marking/mark';
import type { EquationSpec, ExactSpec, NumericSpec, VectorSpec } from '../../../engine/marking/types';
import { A1, ACC_G, B1, M1, ans, defineTemplate, dM1, err, md, part, sgn } from '../../../engine/templates/helpers';
import type { Template } from '../../../engine/templates/types';
import { coefBody, ex, sumTex } from '../shared/calculus';
import { G, U, deg } from '../shared/mech';

const I = '\\mathbf{i}',
  J = '\\mathbf{j}';
const ij = (x: number | Q, y: number | Q) => sumTex([[x, I], [y, J]]);
const exact = (x: number | Q) => ans.exact(num(Q.from(x)));
const vec2 = (x: number | Q, y: number | Q) => ans.vec([exact(x), exact(y)]);
const vals = (v: VectorSpec) => v.comps.map((c) => (c.type === 'exact' ? evaluate(c.value) : c.value));
const valOf = (s: ExactSpec | NumericSpec) => (s.type === 'exact' ? evaluate(s.value) : s.value);
const numOf = (i: { parts: { answer: unknown }[] }, k: number) => valOf(i.parts[k].answer as ExactSpec | NumericSpec);
const DEG = '^{\\circ}';
const AXES = md`(The unit vectors $\mathbf{i}$ and $\mathbf{j}$ are horizontal and vertically upwards. Take $g = 9.8$ m s$^{-2}$.)`;

// ---------------------------------------------------------------- 8.1 constant velocity: position vectors, bearings
const shipVectors = defineTemplate({
  id: 'sm2.8.constant-velocity-position-vectors',
  family: 'sm2.8.vectors-in-kinematics',
  title: 'A ship with constant velocity: speed, bearing, position vector and when it is due north or east',
  spec: ['P10.5', 'P10.4', 'M7.1'],
  chapter: 'SM2.8',
  sections: ['8.1'],
  level: 'A2',
  paper: [3],
  difficulty: 2,
  marks: 8,
  time: 9,
  commands: ['Find'],
  tags: ['vectors', 'position vector', 'velocity vector', 'bearings', 'constant velocity'],
  generate(r) {
    const a = r.intNZ(-12, 12),
      b = r.intNZ(-12, 12);
    const north = r.bool();
    const t0 = r.pick([0.5, 1, 1.5, 2, 2.5, 3, 4]);
    const other = r.int(-20, 20);
    // due north/south of O: i component zero; due east/west: j component zero
    const x0 = north ? -a * t0 : other,
      y0 = north ? other : -b * t0;
    const T = r.pick([2, 3, 4, 5]);
    const at = north ? y0 + b * t0 : x0 + a * t0;
    r.require(Number.isInteger(x0) && Number.isInteger(y0) && T !== t0 && at !== 0 && x0 !== 0 && y0 !== 0);
    const where = north ? (at > 0 ? 'north' : 'south') : at > 0 ? 'east' : 'west';
    const speed = Math.hypot(a, b);
    let brg = deg(Math.atan2(a, b));
    if (brg < 0) brg += 360;
    const S: NumericSpec = ans.num(speed, { sf: 3 }, { unit: '\\text{km h}^{-1}', exactAllowed: true }),
      B: NumericSpec = ans.num(brg, { dp: 0 }, { unit: DEG }),
      R = vec2(x0 + a * T, y0 + b * T),
      Tt = ans.exact(num(Q.from(t0)), undefined, { allowDecimal: true, unit: '\\text{hours}' });
    const acute = deg(Math.atan(Math.abs(a) / Math.abs(b)));
    const turn = a > 0 ? (b > 0 ? 'north-east' : 'south-east') : b > 0 ? 'north-west' : 'south-west';
    const bearingLine = a > 0 && b > 0 ? md`$\theta$` : a > 0 ? md`$180^{\circ} - \theta$` : b < 0 ? md`$180^{\circ} + \theta$` : md`$360^{\circ} - \theta$`;
    return {
      stem: md`In this question $\mathbf{i}$ and $\mathbf{j}$ are unit vectors due east and due north, and position vectors are given relative to a fixed origin $O$. A ship $S$ moves with constant velocity $(${ij(a, b)})$ km h$^{-1}$. At noon, $S$ is at the point with position vector $(${ij(x0, y0)})$ km.`,
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find the speed of $S$, to 3 significant figures.`, answer: S, scheme: [M1(md`$\sqrt{(${a})^{2} + (${b})^{2}}$`), A1(md`$${answerTex(S)}$`)], hints: ['Speed is the magnitude of the velocity.', 'Use Pythagoras on the two components.', md`$\sqrt{(${a})^{2} + (${b})^{2}}$`], solution: [md`$\sqrt{(${a})^{2} + (${b})^{2}} = \sqrt{${a * a + b * b}}$`, md`Speed $= ${answerTex(S)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the bearing on which $S$ is moving, to the nearest degree.`, answer: B, scheme: [M1(md`$\tan\theta = \dfrac{${Math.abs(a)}}{${Math.abs(b)}}$ for the angle with the north–south line (or equivalent)`), A1(md`$${answerTex(B)}$`)], hints: ['Draw the velocity vector: which quarter of the compass is it in?', md`The angle with the north–south line has $\tan\theta = \dfrac{${Math.abs(a)}}{${Math.abs(b)}}$.`, 'A bearing is measured clockwise from north.'], errors: [err('acute-angle', ans.num(acute, { dp: 0 }), 'That is the angle with the north–south line. Turn it into a bearing, measured clockwise from north.', 1)], solution: [md`$S$ is moving roughly ${turn}. The angle between its path and the north–south line is $\theta$, where $\tan\theta = \dfrac{${Math.abs(a)}}{${Math.abs(b)}}$, so $\theta = ${fmtSF(acute, 4)}^{\circ}$.`, md`The bearing is ${bearingLine}, which is $${answerTex(B)}$ to the nearest degree.`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the position vector of $S$ at $${T}$ pm.`, answer: R, scheme: [M1(md`$\mathbf{r} = \mathbf{r}_{0} + t\mathbf{v}$ with $t = ${T}$`), A1(md`$(${answerTex(R)})$ km`)], hints: [md`$\mathbf{r} = \mathbf{r}_{0} + t\mathbf{v}$`, md`$${T}$ pm is $${T}$ hours after noon.`, md`$(${ij(x0, y0)}) + ${T}(${ij(a, b)})$`], solution: [md`$\mathbf{r} = (${ij(x0, y0)}) + ${T}(${ij(a, b)}) = ${answerTex(R)}$`] }),
        part({ label: 'd', marks: 2, prompt: md`Find how long after noon $S$ is due ${where} of $O$.`, answer: Tt, scheme: [M1(md`Sets the $${north ? I : J}$ component of the position vector to zero`), A1(md`$t = ${answerTex(Tt)}$`)], hints: [md`Due ${where} of $O$ means the position vector has no $${north ? I : J}$ component.`, md`$${north ? `${x0}${sgn(a, 't')}` : `${y0}${sgn(b, 't')}`} = 0$`, 'Solve for t.'], solution: [md`$\mathbf{r} = (${x0}${sgn(a, 't')})\mathbf{i} + (${y0}${sgn(b, 't')})\mathbf{j}$`, md`Due ${where}: $${north ? `${x0}${sgn(a, 't')}` : `${y0}${sgn(b, 't')}`} = 0 \Rightarrow t = ${answerTex(Tt)}$`] }),
      ],
      params: { a, b, x0, y0, T, north },
    };
  },
  verify(inst) {
    const { a, b, x0, y0, T, north } = inst.params as { a: number; b: number; x0: number; y0: number; T: number; north: boolean };
    expectClose(numOf(inst, 0) ** 2, a * a + b * b, 'speed');
    const th = (numOf(inst, 1) * Math.PI) / 180;
    expectClose(numOf(inst, 0) * Math.sin(th), a, 'east component');
    expectClose(numOf(inst, 0) * Math.cos(th), b, 'north component');
    const R = vals(inst.parts[2].answer as VectorSpec);
    expect((R[0] - x0) / T === a && (R[1] - y0) / T === b, 'displacement ÷ time = velocity');
    const t = numOf(inst, 3);
    expect(t > 0 && Math.abs(north ? x0 + a * t : y0 + b * t) < 1e-12, 'on the axis');
  },
});

// ---------------------------------------------------------------- 8.2 find the velocity of projection from a point on the path
const throughPoint = defineTemplate({
  id: 'sm2.8.projectile-through-a-point',
  family: 'sm2.8.projectile-vectors',
  title: 'Projectile passing through a given point: find the velocity, speed and angle of projection',
  spec: ['M7.5', 'P10.5'],
  chapter: 'SM2.8',
  sections: ['8.2'],
  level: 'A2',
  paper: [3],
  difficulty: 3,
  marks: 8,
  time: 9,
  commands: ['Find'],
  tags: ['projectiles', 'vectors', 'position vector', 'angle of projection'],
  generate(r) {
    const T = r.pick([1, 2, 3]),
      p = r.int(4, 18),
      Y = r.int(2, 30);
    const X = p * T;
    const q = (Y + 4.9 * T * T) / T;
    const ang = deg(Math.atan2(q, p));
    const speed = Math.hypot(p, q);
    const u = ans.vec([exact(p), ans.num(q, ACC_G)]);
    const S: NumericSpec = ans.num(speed, ACC_G, { unit: U.ms }),
      A: NumericSpec = ans.num(ang, ACC_G, { unit: DEG });
    r.require(Math.abs(ang - 45) > 1);
    return {
      stem: md`A ball is projected from a fixed origin $O$ on horizontal ground with velocity $(p\mathbf{i} + q\mathbf{j})$ m s$^{-1}$, where $p$ and $q$ are constants, and moves freely under gravity. After $${T}$ s the ball passes through the point $A$ with position vector $(${ij(X, Y)})$ m. ${AXES}`,
      parts: [
        part({ label: 'a', marks: 4, prompt: md`Find the velocity of projection of the ball, giving your answer in the form $p\mathbf{i} + q\mathbf{j}$.`, answer: u, scheme: [B1(md`$${T === 1 ? '' : T}p = ${X}$, so $p = ${p}$`), M1(md`Uses $s = ut + \frac{1}{2}at^{2}$ vertically with $a = -9.8$`), A1(md`$${Y} = ${T === 1 ? '' : T}q - 4.9 \times ${T}^{2}$`), A1(md`$q = ${fmtSF(q, 3)}$`)], hints: ['Treat the horizontal and vertical motion separately.', md`Horizontally: $${X} = p \times ${T}$.`, md`Vertically: $${Y} = q \times ${T} - \frac{1}{2} \times 9.8 \times ${T}^{2}$.`], errors: [err('no-gravity', vec2(p, Q.of(Y, T)), md`The vertical motion has acceleration $-9.8$ m s$^{-2}$: use $s = ut + \frac{1}{2}at^{2}$.`, 1)], solution: [md`Horizontally: $p \times ${T} = ${X} \Rightarrow p = ${p}$`, md`Vertically: $q \times ${T} - 4.9 \times ${T}^{2} = ${Y} \Rightarrow q = \dfrac{${Y} + 4.9 \times ${T}^{2}}{${T}} = ${fmtNum(q, 4)}$`, md`The velocity of projection is $${answerTex(u)}$ (3 s.f.)`] }),
        part({ label: 'b', marks: 2, prompt: 'Find the speed of projection.', answer: S, ft: (prev) => (prev.a?.values?.length === 2 ? ans.num(Math.hypot(prev.a.values[0], prev.a.values[1]), ACC_G) : null), scheme: [M1('Uses Pythagoras on the components'), A1(md`$${answerTex(S)}$`)], hints: ['Speed is the magnitude of the velocity.', md`$\sqrt{p^{2} + q^{2}}$`, 'Use the unrounded value of q.'], solution: [md`$\sqrt{${p}^{2} + ${fmtNum(q, 4)}^{2}}$, so the speed is $${answerTex(S)}$`] }),
        part({ label: 'c', marks: 2, prompt: 'Find the angle of projection above the horizontal, in degrees.', answer: A, scheme: [M1(md`$\tan\theta = \dfrac{q}{p}$`), A1(md`$${answerTex(A)}$`)], hints: ['Sketch the velocity vector as a right-angled triangle.', md`$\tan\theta = \dfrac{\text{vertical component}}{\text{horizontal component}}$`, md`$\tan\theta = \dfrac{${fmtNum(q, 4)}}{${p}}$`], errors: [err('complement', ans.num(90 - ang, ACC_G), 'That is the angle with the vertical: use tan θ = vertical ÷ horizontal.', 1)], solution: [md`$\tan\theta = \dfrac{${fmtNum(q, 4)}}{${p}} \Rightarrow \theta = ${answerTex(A)}$`] }),
      ],
      params: { X, Y, T },
    };
  },
  verify(inst) {
    const { X, Y, T } = inst.params as Record<string, number>;
    const S = numOf(inst, 1),
      th = (numOf(inst, 2) * Math.PI) / 180;
    expectClose(S * Math.cos(th) * T, X, 'reaches A horizontally');
    expectClose(S * Math.sin(th) * T - 0.5 * G * T * T, Y, 'reaches A vertically');
    const [p, q] = vals(inst.parts[0].answer as VectorSpec);
    expectClose(Math.hypot(p, q), S, 'components and speed agree');
  },
});

// ---------------------------------------------------------------- 8.2 direction of motion of a projectile
const direction = defineTemplate({
  id: 'sm2.8.projectile-direction-of-motion',
  family: 'sm2.8.projectile-vectors',
  title: 'When is a projectile moving parallel to i − j, or at right angles to its first direction?',
  spec: ['M7.5', 'M7.3', 'P10.3'],
  chapter: 'SM2.8',
  sections: ['8.2'],
  level: 'A2',
  paper: [3],
  difficulty: 4,
  marks: 8,
  time: 10,
  commands: ['Find'],
  tags: ['projectiles', 'vectors', 'direction of motion', 'perpendicular'],
  generate(r) {
    const p = r.int(4, 18),
      q = r.int(8, 28);
    const k = r.pick([1, 2]); // parallel to i − kj
    r.require(p * k < q && p < q && p * p !== k * p * q);
    const t1 = (q + k * p) / G,
      t2 = (p * p + q * q) / (G * q);
    const T1: NumericSpec = ans.num(t1, ACC_G, { unit: U.s }),
      T2: NumericSpec = ans.num(t2, ACC_G, { unit: U.s });
    const V = vec2(p, Q.of(-p * p, q));
    const dirTex = `\\mathbf{i} - ${k === 1 ? '' : k}\\mathbf{j}`;
    return {
      stem: md`At time $t = 0$ a particle $P$ is projected from a point on horizontal ground with velocity $(${ij(p, q)})$ m s$^{-1}$. It moves freely under gravity until it hits the ground. ${AXES}`,
      parts: [
        part({ label: 'a', marks: 3, prompt: md`Find the value of $t$ when $P$ is moving in the direction of the vector $${dirTex}$.`, answer: T1, scheme: [M1(md`Velocity $${p}\mathbf{i} + (${q} - 9.8t)\mathbf{j}$`), M1(md`$${q} - 9.8t = ${-k * p}$`), A1(md`$t = ${answerTex(T1)}$`)], hints: [md`$\mathbf{v} = \mathbf{u} + \mathbf{a}t = ${p}\mathbf{i} + (${q} - 9.8t)\mathbf{j}$`, md`Parallel to $${dirTex}$: the $\mathbf{j}$ component is $${-k}$ times the $\mathbf{i}$ component.`, md`$${q} - 9.8t = ${-k * p}$`], errors: [err('wrong-sign', ans.num((q - k * p) / G, ACC_G), md`In the direction $${dirTex}$ the $\mathbf{j}$ component is negative: $P$ is on its way down.`, 1)], solution: [md`$\mathbf{v} = ${p}\mathbf{i} + (${q} - 9.8t)\mathbf{j}$`, md`In the direction of $${dirTex}$: $${q} - 9.8t = ${-k * p}$`, md`$9.8t = ${q + k * p} \Rightarrow t = ${answerTex(T1)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`Find the value of $t$ when $P$ is moving at right angles to its initial direction of motion.`, answer: T2, scheme: [M1('Uses the product of the gradients of the two velocities equal to −1'), A1(md`$\dfrac{${q} - 9.8t}{${p}} \times \dfrac{${q}}{${p}} = -1$`), A1(md`$t = ${answerTex(T2)}$`)], hints: [md`The initial direction has gradient $\dfrac{${q}}{${p}}$.`, md`At time $t$ the direction of motion has gradient $\dfrac{${q} - 9.8t}{${p}}$.`, 'Perpendicular gradients multiply to −1.'], solution: [md`Gradient of the initial velocity $= \dfrac{${q}}{${p}}$; gradient of the velocity at time $t$ is $\dfrac{${q} - 9.8t}{${p}}$`, md`Perpendicular: $\dfrac{${q} - 9.8t}{${p}} \times \dfrac{${q}}{${p}} = -1$, so $${q}(${q} - 9.8t) = -${p * p}$`, md`$${fmtNum(9.8 * q)}t = ${p * p + q * q} \Rightarrow t = ${answerTex(T2)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the exact velocity of $P$ at the instant in part (b).`, answer: V, scheme: [M1(md`$\mathbf{j}$ component from the perpendicular gradient: $-\dfrac{${p}}{${q}} \times ${p}$`), A1(md`$(${answerTex(V)})$ m s$^{-1}$`)], hints: [md`The $\mathbf{i}$ component is still $${p}$.`, md`The gradient of the velocity is now $-\dfrac{${p}}{${q}}$.`, md`So the $\mathbf{j}$ component is $-\dfrac{${p}}{${q}} \times ${p}$.`], solution: [md`The $\mathbf{i}$ component is still $${p}$, and the direction has gradient $-\dfrac{${p}}{${q}}$, so the $\mathbf{j}$ component is $-\dfrac{${p}}{${q}} \times ${p} = ${Q.of(-p * p, q).toLatex()}$`, md`$\mathbf{v} = ${answerTex(V)}$`] }),
      ],
      params: { p, q, k },
    };
  },
  verify(inst) {
    const { p, q, k } = inst.params as Record<string, number>;
    const v = (t: number) => [p, q - G * t];
    const t1 = numOf(inst, 0),
      t2 = numOf(inst, 1),
      land = (2 * q) / G;
    expect(t1 > 0 && t1 < land && t2 > 0 && t2 < land, 'before it lands');
    expectClose(v(t1)[1] / v(t1)[0], -k, 'direction');
    expect(Math.abs(p * v(t2)[0] + q * v(t2)[1]) < 1e-8, 'scalar product zero');
    const V = vals(inst.parts[2].answer as VectorSpec);
    expectClose(V[1], v(t2)[1], 'velocity');
  },
});

// ---------------------------------------------------------------- 8.2 equation of the path, clearing a wall
const path = defineTemplate({
  id: 'sm2.8.projectile-path-clears-wall',
  family: 'sm2.8.projectile-vectors',
  title: 'Equation of the path of a projectile with velocity pi + qj, and clearing a wall',
  spec: ['M7.5', 'P3.4'],
  chapter: 'SM2.8',
  sections: ['8.2'],
  level: 'A2',
  paper: [3],
  difficulty: 4,
  marks: 9,
  time: 11,
  commands: ['Show that', 'Find'],
  tags: ['projectiles', 'vectors', 'cartesian equation', 'range'],
  generate(r) {
    const p = r.pick([7, 14, 21, 28, 10, 20]),
      q = r.int(6, 24);
    const m = Q.of(q, p),
      c = Q.of(49, 10 * p * p);
    const range = (2 * p * q) / G;
    const d = r.int(4, Math.max(5, Math.floor(range * 0.7)));
    const yd = m.value * d - c.value * d * d;
    const h = Math.max(1, Math.floor(yd) - r.int(1, 3));
    const clear = yd - h;
    r.require(d < range - 2 && yd > 2 && clear > 0.4 && clear < 6 && c.d <= 5000);
    const PATH: EquationSpec = ans.eq(sym('y'), ex(`${coefBody(m, 'x')} - ${coefBody(c, 'x^{2}')}`), ['x', 'y']);
    const C: NumericSpec = ans.num(clear, ACC_G, { unit: U.m }),
      X: NumericSpec = ans.num(range, ACC_G, { unit: U.m });
    const noHalf = ans.eq(sym('y'), ex(`${coefBody(m, 'x')} - ${coefBody(c.mul(2), 'x^{2}')}`), ['x', 'y']);
    return {
      stem: md`A golf ball is hit from a point $O$ on horizontal ground with velocity $(${ij(p, q)})$ m s$^{-1}$. It is modelled as a particle moving freely under gravity. At time $t$ seconds its position vector relative to $O$ is $(x\mathbf{i} + y\mathbf{j})$ m. ${AXES}`,
      parts: [
        part({ label: 'a', marks: 4, prompt: md`Find the equation of the path of the ball, giving $y$ in terms of $x$ with exact coefficients.`, answer: PATH, scheme: [B1(md`$x = ${p}t$`), M1(md`$y = ${q}t - 4.9t^{2}$`), dM1(md`Substitutes $t = \dfrac{x}{${p}}$`), A1(md`$${answerTex(PATH)}$`)], hints: [md`Write $x$ and $y$ in terms of $t$.`, md`$x = ${p}t$ and $y = ${q}t - 4.9t^{2}$`, md`Substitute $t = \dfrac{x}{${p}}$.`], errors: [err('no-half', noHalf, md`Check the $\frac{1}{2}$ in $s = ut + \frac{1}{2}at^{2}$: the vertical equation has $4.9t^{2}$.`, 2)], solution: [md`Horizontally $x = ${p}t$; vertically $y = ${q}t - 4.9t^{2}$`, md`$t = \dfrac{x}{${p}}$, so $y = ${q}\left(\dfrac{x}{${p}}\right) - 4.9\left(\dfrac{x}{${p}}\right)^{2}$`, md`$${answerTex(PATH)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`A vertical wall of height $${h}$ m stands at right angles to the path of the ball, $${d}$ m horizontally from $O$. Find the height at which the ball passes above the top of the wall.`, answer: C, scheme: [M1(md`Substitutes $x = ${d}$ into their equation`), A1(md`$y = ${fmtSF(yd, 4)}$`), A1(md`$${answerTex(C)}$ above the wall`)], hints: [md`Find the height of the ball when $x = ${d}$.`, md`Substitute $x = ${d}$ into the equation of the path.`, md`Then subtract $${h}$.`], errors: [err('height-not-clearance', ans.num(yd, ACC_G), md`That is the height of the ball above the ground. Subtract the height of the wall.`, 2)], solution: [md`When $x = ${d}$, $y = ${fmtSF(yd, 5)}$`, md`The ball passes $${answerTex(C)}$ above the top of the wall.`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the distance from $O$ of the point where the ball first hits the ground.`, answer: X, scheme: [M1(md`Sets $y = 0$ with $x \neq 0$`), A1(md`$${answerTex(X)}$`)], hints: [md`On the ground, $y = 0$.`, md`Factorise: one solution is $x = 0$, the start.`, 'The other solution is the range.'], solution: [md`$y = 0$ and $x \neq 0$: $\;${c.toLatex()}x = ${m.toLatex()}$`, md`The ball lands $${answerTex(X)}$ from $O$.`] }),
      ],
      params: { p, q, d, h },
    };
  },
  verify(inst) {
    const { p, q, d, h } = inst.params as Record<string, number>;
    const E = inst.parts[0].answer as EquationSpec;
    for (const t of [0.3, 1.1, 2]) expectClose(evaluate(E.rhs, { x: p * t }) + 50, q * t - 4.9 * t * t + 50, 'on the path');
    const t = d / p;
    expectClose(numOf(inst, 1) + h, q * t - 4.9 * t * t, 'clearance');
    expectClose(numOf(inst, 2), p * (q / 4.9), 'range = horizontal speed × time of flight');
    expect(d < numOf(inst, 2), 'wall before landing');
  },
});

// ---------------------------------------------------------------- 8.2 two projectiles that collide
const collide = defineTemplate({
  id: 'sm2.8.two-projectiles-collide',
  family: 'sm2.8.projectile-vectors',
  title: 'Two particles projected at the same time collide: time, unknown component and position',
  spec: ['M7.5', 'M7.3', 'P10.5'],
  chapter: 'SM2.8',
  sections: ['8.2'],
  level: 'A2',
  paper: [3],
  difficulty: 5,
  marks: 9,
  time: 12,
  commands: ['Find'],
  tags: ['projectiles', 'vectors', 'collision', 'position vector'],
  generate(r) {
    const T = r.pick([1, 1.5, 2, 2.5]);
    const p = r.int(3, 14),
      w = r.int(2, 10),
      s = r.int(0, 8);
    const D = (p + w) * T;
    const H = r.int(5, 30);
    const q = s + H / T;
    const yc = q * T - 4.9 * T * T;
    r.require(Number.isInteger(D) && Number.isInteger(q * 5) && yc > 1);
    const Tt = ans.exact(num(Q.from(T)), undefined, { allowDecimal: true, unit: U.s }),
      Qq = ans.exact(num(Q.from(q)), undefined, { allowDecimal: true });
    const xc = p * T;
    const R = ans.vec([Number.isInteger(xc) ? exact(xc) : ans.num(xc, ACC_G), ans.num(yc, ACC_G)]);
    return {
      stem: md`The point $A$ has position vector $(${ij(D, H)})$ m relative to an origin $O$ on horizontal ground. At time $t = 0$ a particle $P$ is projected from $O$ with velocity $(${p}\mathbf{i} + q\mathbf{j})$ m s$^{-1}$, where $q$ is a constant. At the same instant a particle $Q$ is projected from $A$ with velocity $(${ij(-w, s)})$ m s$^{-1}$. Both particles move freely under gravity, and they collide before either of them reaches the ground. ${AXES}`,
      parts: [
        part({ label: 'a', marks: 3, prompt: 'Find the time at which the particles collide.', answer: Tt, scheme: [M1(md`Equates the $\mathbf{i}$ components of the two position vectors`), A1(md`$${p}t = ${D} - ${w}t$`), A1(md`$t = ${answerTex(Tt)}$`)], hints: ['When they collide, their position vectors are equal.', md`The $\mathbf{i}$ components are $${p}t$ and $${D} - ${w}t$.`, md`Solve $${p}t = ${D} - ${w}t$.`], errors: [err('forgot-Q-moves', ans.exact(num(Q.of(D, p)), undefined, { allowDecimal: true }), md`$Q$ is moving towards $P$ as well: its $\mathbf{i}$ component is $${D} - ${w}t$.`, 0)], solution: [md`$\mathbf{r}_{P} = ${p}t\mathbf{i} + (qt - 4.9t^{2})\mathbf{j}$ and $\mathbf{r}_{Q} = (${D} - ${w}t)\mathbf{i} + (${H}${s ? ` + ${s === 1 ? '' : s}t` : ''} - 4.9t^{2})\mathbf{j}$`, md`$\mathbf{i}$ components: $${p}t = ${D} - ${w}t \Rightarrow ${p + w}t = ${D} \Rightarrow t = ${answerTex(Tt)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`Find the value of $q$.`, answer: Qq, scheme: [M1(md`Equates the $\mathbf{j}$ components at their time`), A1(md`$qt = ${H}${s ? ` + ${s === 1 ? '' : s}t` : ''}$ (the $4.9t^{2}$ terms cancel)`), A1(md`$q = ${answerTex(Qq)}$`)], hints: [md`Now use the $\mathbf{j}$ components of the two position vectors.`, md`$qt - 4.9t^{2} = ${H}${s ? ` + ${s === 1 ? '' : s}t` : ''} - 4.9t^{2}$`, md`The $4.9t^{2}$ terms cancel; put $t = ${fmtNum(T)}$.`], solution: [md`$\mathbf{j}$ components: $qt - 4.9t^{2} = ${H}${s ? ` + ${s === 1 ? '' : s}t` : ''} - 4.9t^{2}$, so $qt = ${H}${s ? ` + ${s === 1 ? '' : s}t` : ''}$`, md`At $t = ${fmtNum(T)}$: $q \times ${fmtNum(T)} = ${fmtNum(H + s * T)} \Rightarrow q = ${answerTex(Qq)}$`] }),
        part({ label: 'c', marks: 3, prompt: 'Find the position vector of the point where they collide.', answer: R, scheme: [M1(md`Substitutes their time into $\mathbf{r}_{P}$ or $\mathbf{r}_{Q}$`), A1(md`$\mathbf{i}$ component $${fmtNum(p * T)}$`), A1(md`$(${answerTex(R)})$ m`)], hints: ['Substitute the time into the position vector of either particle.', md`$P$: $${p}t\mathbf{i} + (qt - 4.9t^{2})\mathbf{j}$`, 'Use the other particle as a check.'], solution: [md`$\mathbf{i}$ component: $${p} \times ${fmtNum(T)} = ${fmtNum(p * T)}$`, md`$\mathbf{j}$ component: $${fmtNum(q)} \times ${fmtNum(T)} - 4.9 \times ${fmtNum(T)}^{2} = ${fmtNum(yc, 6)}$`, md`Position vector $(${answerTex(R)})$ m (3 s.f.)`] }),
      ],
      params: { p, w, s, D, H },
    };
  },
  verify(inst) {
    const { p, w, s, D, H } = inst.params as Record<string, number>;
    const t = numOf(inst, 0),
      q = numOf(inst, 1);
    const rP = [p * t, q * t - 0.5 * G * t * t],
      rQ = [D - w * t, H + s * t - 0.5 * G * t * t];
    expectClose(rP[0], rQ[0], 'same x');
    expectClose(rP[1], rQ[1], 'same y');
    const R = vals(inst.parts[2].answer as VectorSpec);
    expectClose(R[0], rQ[0], 'x');
    expectClose(R[1], rQ[1], 'y');
    expect(rP[1] > 0, 'above the ground');
  },
});

// ---------------------------------------------------------------- 8.3 variable acceleration in one dimension
const expVelocity = defineTemplate({
  id: 'sm2.8.variable-acceleration-exponential',
  family: 'sm2.8.variable-acceleration',
  title: 'Velocity V(1 − e^(−kt)) in a straight line: acceleration, limiting speed and distance',
  spec: ['M7.4', 'P7.2', 'P8.2'],
  chapter: 'SM2.8',
  sections: ['8.3'],
  level: 'A2',
  paper: [3],
  difficulty: 3,
  marks: 9,
  time: 10,
  commands: ['Find', 'State'],
  tags: ['variable acceleration', 'exponentials', 'differentiation', 'integration', 'modelling'],
  generate(r) {
    const k = r.pick([Q.of(1, 2), Q.of(1, 4), Q.of(1, 5), Q.of(1, 10), Q.of(2, 5)]);
    const V = r.pick([6, 8, 10, 12, 15, 20, 24, 30]);
    const t1 = r.int(1, 6),
      T = r.int(3, 12);
    r.require(t1 !== T);
    const kt = fmtNum(k.value);
    const Vk = k.mul(V),
      Vok = Q.of(V).div(k);
    const who = r.pick(['A cyclist', 'A skydiver falling vertically', 'A sprinter', 'A small boat']);
    const acc = Vk.value * Math.exp(-k.value * t1);
    const dist = V * T + Vok.value * (Math.exp(-k.value * T) - 1);
    const A: NumericSpec = ans.num(acc, { sf: 3 }, { unit: U.ms2, exactAllowed: true }),
      L = ans.exact(num(V), undefined, { unit: U.ms }),
      S: NumericSpec = ans.num(dist, { sf: 3 }, { unit: U.m, exactAllowed: true });
    return {
      stem: md`${who} starts from rest and moves in a straight line. After $t$ seconds the velocity is modelled by $v = ${V}\left(1 - e^{-${kt}t}\right)$ m s$^{-1}$, $t \geqslant 0$.`,
      parts: [
        part({ label: 'a', marks: 3, prompt: md`Find the acceleration when $t = ${t1}$, to 3 significant figures.`, answer: A, scheme: [M1(md`Differentiates $v$ with respect to $t$`), A1(md`$a = ${Vk.value === 1 ? '' : fmtNum(Vk.value)}e^{-${kt}t}$`), A1(md`$${answerTex(A)}$`)], hints: [md`$a = \dfrac{\mathrm{d}v}{\mathrm{d}t}$`, md`$\dfrac{\mathrm{d}}{\mathrm{d}t}\left(e^{-${kt}t}\right) = -${kt}e^{-${kt}t}$`, md`$a = ${V} \times ${kt}e^{-${kt}t}$; put $t = ${t1}$.`], errors: [err('no-chain', ans.num(V * Math.exp(-k.value * t1), { sf: 3 }), md`Use the chain rule: $e^{-${kt}t}$ differentiates to $-${kt}e^{-${kt}t}$.`, 1)], solution: [md`$v = ${V} - ${V}e^{-${kt}t}$, so $a = \dfrac{\mathrm{d}v}{\mathrm{d}t} = ${V} \times ${kt}e^{-${kt}t} = ${Vk.value === 1 ? '' : fmtNum(Vk.value)}e^{-${kt}t}$`, md`At $t = ${t1}$: $a = ${answerTex(A)}$`] }),
        part({ label: 'b', marks: 1, prompt: 'State the limiting speed predicted by the model.', answer: L, scheme: [B1(md`$${answerTex(L)}$`)], hints: [md`What happens to $e^{-${kt}t}$ as $t$ gets very large?`, 'It tends to 0.', md`So $v$ tends to $${V}(1 - 0)$.`], solution: [md`As $t \to \infty$, $e^{-${kt}t} \to 0$, so the speed tends to $${answerTex(L)}$`] }),
        part({ label: 'c', marks: 5, prompt: md`Find the distance travelled in the first $${T}$ seconds, to 3 significant figures.`, answer: S, scheme: [M1(md`Distance $= \displaystyle\int_{0}^{${T}} v\,\mathrm{d}t$`), M1(md`Integrates $e^{-${kt}t}$ to a multiple of $e^{-${kt}t}$`), A1(md`$${V}t + ${fmtNum(Vok.value)}e^{-${kt}t}$`), dM1(md`Uses both limits $0$ and $${T}$`), A1(md`$${answerTex(S)}$`)], hints: ['Distance is the area under the velocity–time graph: integrate v.', md`$\displaystyle\int e^{-${kt}t}\,\mathrm{d}t = -\dfrac{1}{${kt}}e^{-${kt}t}$`, md`The limit $t = 0$ does not give zero here, because $e^{0} = 1$.`], errors: [err('lower-limit', ans.num(V * T + Vok.value * Math.exp(-k.value * T), { sf: 3 }), md`At $t = 0$ the exponential term is $${fmtNum(Vok.value)}e^{0} = ${fmtNum(Vok.value)}$, not $0$: subtract it.`, 3)], solution: [md`$\displaystyle\int_{0}^{${T}} \left(${V} - ${V}e^{-${kt}t}\right)\mathrm{d}t = \left[${V}t + ${fmtNum(Vok.value)}e^{-${kt}t}\right]_{0}^{${T}}$`, md`$= \left(${V * T} + ${fmtNum(Vok.value)}e^{-${fmtNum(k.value * T)}}\right) - ${fmtNum(Vok.value)}$`, md`Distance $= ${answerTex(S)}$`] }),
      ],
      params: { k: k.value, V, t1, T },
    };
  },
  verify(inst) {
    const { k, V, t1, T } = inst.params as Record<string, number>;
    const v = (t: number) => V * (1 - Math.exp(-k * t));
    expectClose(numOf(inst, 0), derivative(v, t1), 'acceleration', 1e-6);
    expectClose(numOf(inst, 1), v(1000), 'limit');
    expectClose(numOf(inst, 2), integrate(v, 0, T), 'distance', 1e-7);
  },
});

// ---------------------------------------------------------------- 8.4 differentiating vectors with sin and cos
const TRIG: { th: string; n: number; s: string; c: string; v: number }[] = [
  { th: '\\frac{\\pi}{6}', n: 6, s: '\\frac{1}{2}', c: '\\frac{\\sqrt{3}}{2}', v: Math.PI / 6 },
  { th: '\\frac{\\pi}{4}', n: 4, s: '\\frac{\\sqrt{2}}{2}', c: '\\frac{\\sqrt{2}}{2}', v: Math.PI / 4 },
  { th: '\\frac{\\pi}{3}', n: 3, s: '\\frac{\\sqrt{3}}{2}', c: '\\frac{1}{2}', v: Math.PI / 3 },
];
/** k/2 · √m as LaTeX (m = 1 for no surd). */
const halfSurd = (k: number, trig: string) => {
  const root = /\\sqrt\{(\d)\}/.exec(trig);
  const q = Q.of(k, 2);
  if (!root) return q.toLatex();
  const n = Math.abs(q.n);
  const top = `${n === 1 ? '' : n}\\sqrt{${root[1]}}`;
  return `${q.sign < 0 ? '-' : ''}${q.d === 1 ? top : `\\frac{${top}}{${q.d}}`}`;
};

const trigVector = defineTemplate({
  id: 'sm2.8.trig-position-vector',
  family: 'sm2.8.vector-calculus',
  title: 'Position vector with cos and sin: exact velocity, size of the acceleration, direction',
  spec: ['M7.4', 'P7.2', 'P5.9'],
  chapter: 'SM2.8',
  sections: ['8.4'],
  level: 'A2',
  paper: [3],
  difficulty: 4,
  marks: 10,
  time: 12,
  commands: ['Find'],
  tags: ['vectors', 'differentiation', 'trigonometric functions', 'exact values', 'variable acceleration'],
  generate(r) {
    const w = r.pick([1, 2, 3, 4]),
      a = r.int(2, 8),
      b = r.int(2, 8);
    const T = r.pick(TRIG);
    r.require(a !== b);
    const wt = w === 1 ? 't' : `${w}t`;
    const tTex = `\\frac{\\pi}{${T.n * w}}`;
    const vx = halfSurd(-a * w, T.s),
      vy = halfSurd(b * w, T.c);
    const V = ans.vec([ans.exact(ex(vx), ['exact']), ans.exact(ex(vy), ['exact'])]);
    const ax = -a * w * w * Math.cos(T.v),
      ay = -b * w * w * Math.sin(T.v);
    const mag = Math.hypot(ax, ay);
    const M: NumericSpec = ans.num(mag, { sf: 3 }, { unit: U.ms2, exactAllowed: true });
    const PJ = ans.exact(ex(w === 1 ? '\\pi' : `\\frac{\\pi}{${w}}`), ['exact']);
    return {
      stem: md`A particle $P$ moves in a horizontal plane. At time $t$ seconds, $t \geqslant 0$, its position vector relative to a fixed origin $O$ is $\mathbf{r} = \left(${a}\cos ${wt}\right)\mathbf{i} + \left(${b}\sin ${wt}\right)\mathbf{j}$ metres.`,
      parts: [
        part({ label: 'a', marks: 4, prompt: md`Find the exact velocity of $P$ when $t = ${tTex}$.`, answer: V, scheme: [M1(md`Differentiates $\mathbf{r}$ with respect to $t$`), A1(md`$\mathbf{v} = ${coefBody(-a * w, `\\sin ${wt}`)}\mathbf{i} + ${coefBody(b * w, `\\cos ${wt}`)}\mathbf{j}$`), M1(md`Substitutes $t = ${tTex}$ and uses exact values`), A1(md`$(${answerTex(V)})$ m s$^{-1}$`)], hints: [md`$\mathbf{v} = \dfrac{\mathrm{d}\mathbf{r}}{\mathrm{d}t}$: differentiate each component.`, md`$\cos ${wt}$ differentiates to $${coefBody(-w, `\\sin ${wt}`)}$ and $\sin ${wt}$ to $${coefBody(w, `\\cos ${wt}`)}$.`, md`At this time $${wt} = ${T.th}$: $\sin ${T.th} = ${T.s}$ and $\cos ${T.th} = ${T.c}$.`], solution: [md`$\mathbf{v} = ${coefBody(-a * w, `\\sin ${wt}`)}\mathbf{i} + ${coefBody(b * w, `\\cos ${wt}`)}\mathbf{j}$`, md`When $t = ${tTex}$, $${wt} = ${T.th}$, so $\mathbf{v} = ${answerTex(V)}$`] }),
        part({ label: 'b', marks: 4, prompt: md`Find the magnitude of the acceleration of $P$ when $t = ${tTex}$, to 3 significant figures.`, answer: M, scheme: [M1(md`Differentiates $\mathbf{v}$`), A1(md`$\mathbf{a} = ${coefBody(-a * w * w, `\\cos ${wt}`)}\mathbf{i} - ${coefBody(b * w * w, `\\sin ${wt}`)}\mathbf{j}$`), dM1('Substitutes the time and uses Pythagoras'), A1(md`$${answerTex(M)}$`)], hints: [md`$\mathbf{a} = \dfrac{\mathrm{d}\mathbf{v}}{\mathrm{d}t}$`, md`$\mathbf{a} = ${coefBody(-a * w * w, `\\cos ${wt}`)}\mathbf{i} - ${coefBody(b * w * w, `\\sin ${wt}`)}\mathbf{j}$`, 'Magnitude: use Pythagoras on the two components.'], solution: [md`$\mathbf{a} = ${coefBody(-a * w * w, `\\cos ${wt}`)}\mathbf{i} - ${coefBody(b * w * w, `\\sin ${wt}`)}\mathbf{j}$`, md`When $t = ${tTex}$, the components are $${fmtSF(ax, 5)}$ and $${fmtSF(ay, 5)}$`, md`$|\mathbf{a}| = \sqrt{(${fmtSF(ax, 5)})^{2} + (${fmtSF(ay, 5)})^{2}}$, which is $${answerTex(M)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the first value of $t$, with $t > 0$, at which $P$ is moving parallel to $\mathbf{j}$.`, answer: PJ, scheme: [M1(md`Sets the $\mathbf{i}$ component of $\mathbf{v}$ to zero: $\sin ${wt} = 0$`), A1(md`$t = ${answerTex(PJ)}$`)], hints: [md`Moving parallel to $\mathbf{j}$: the velocity has no $\mathbf{i}$ component.`, md`$\sin ${wt} = 0$`, md`The first positive solution has $${wt} = \pi$.`], errors: [err('parallel-to-i', ans.exact(ex(`\\frac{\\pi}{${2 * w}}`)), md`That is when the $\mathbf{j}$ component is zero, so $P$ is moving parallel to $\mathbf{i}$.`, 0)], solution: [md`$${coefBody(-a * w, `\\sin ${wt}`)} = 0 \Rightarrow \sin ${wt} = 0$, so $${wt} = \pi$ for the first positive solution`, md`$t = ${answerTex(PJ)}$`] }),
      ],
      params: { a, b, w, n: T.n },
    };
  },
  verify(inst) {
    const { a, b, w, n } = inst.params as Record<string, number>;
    const X = (t: number) => a * Math.cos(w * t),
      Y = (t: number) => b * Math.sin(w * t);
    const t = Math.PI / (n * w);
    const V = vals(inst.parts[0].answer as VectorSpec);
    expectClose(V[0], derivative(X, t), 'v_x', 1e-6);
    expectClose(V[1], derivative(Y, t), 'v_y', 1e-6);
    const h = 1e-4;
    const dd = (f: (x: number) => number) => (f(t + h) - 2 * f(t) + f(t - h)) / (h * h);
    expectClose(numOf(inst, 1), Math.hypot(dd(X), dd(Y)), '|a|', 1e-5);
    const tj = numOf(inst, 2);
    expect(Math.abs(derivative(X, tj)) < 1e-6 && Math.abs(derivative(X, tj / 2)) > 0.1, 'parallel to j');
  },
});

// ---------------------------------------------------------------- 8.4 acceleration parallel to a given vector
const accParallel = defineTemplate({
  id: 'sm2.8.acceleration-parallel-to-a-vector',
  family: 'sm2.8.vector-calculus',
  title: 'Find when the acceleration is parallel to a given vector, and its magnitude',
  spec: ['M7.4', 'P10.3', 'P7.2'],
  chapter: 'SM2.8',
  sections: ['8.4'],
  level: 'A2',
  paper: [3],
  difficulty: 4,
  marks: 6,
  time: 8,
  commands: ['Find'],
  tags: ['vectors', 'parallel vectors', 'differentiation', 'variable acceleration'],
  generate(r) {
    const T = r.int(1, 5),
      m = r.int(1, 4),
      n = r.intNZ(-4, 4),
      lam = r.int(2, 5),
      p = r.int(1, 4),
      d = r.intNZ(-3, 3);
    // v = (p t² + b t) i + (d t² + c t) j; a = (2pt + b) i + (2dt + c) j = λ(m i + n j) at t = T
    const b = lam * m - 2 * p * T,
      c = lam * n - 2 * d * T;
    r.require(b !== 0 && c !== 0 && 2 * p * n !== 2 * d * m && !(m === Math.abs(n) && m > 1) && Math.abs(b) <= 20 && Math.abs(c) <= 20);
    r.require(!(m % 2 === 0 && n % 2 === 0) && !(m % 3 === 0 && n % 3 === 0));
    const aI = sumTex([[2 * p, 't'], [b, '']]),
      aJ = sumTex([[2 * d, 't'], [c, '']]);
    const Tt = ans.exact(num(T));
    const lhs = `${m === 1 ? '' : m}${m === 1 ? aJ : `(${aJ})`}`,
      rhs = n === 1 ? aI : `${n === -1 ? '-' : n}(${aI})`;
    const M: NumericSpec = ans.num(lam * Math.hypot(m, n), { sf: 3 }, { unit: U.ms2, exactAllowed: true });
    return {
      stem: md`A particle $P$ moves in a horizontal plane. At time $t$ seconds, $t \geqslant 0$, its velocity is $\mathbf{v} = \left(${sumTex([[p, 't^{2}'], [b, 't']])}\right)\mathbf{i} + \left(${sumTex([[d, 't^{2}'], [c, 't']])}\right)\mathbf{j}$ m s$^{-1}$. At time $T$ seconds the acceleration of $P$ is parallel to the vector $(${ij(m, n)})$.`,
      parts: [
        part({ label: 'a', marks: 4, prompt: md`Find the value of $T$.`, answer: Tt, scheme: [M1(md`Differentiates $\mathbf{v}$ with respect to $t$`), A1(md`$\mathbf{a} = (${aI})\mathbf{i} + (${aJ})\mathbf{j}$`), M1(md`Uses the ratio of the components: $${lhs} = ${rhs}$`), A1(md`$T = ${T}$`)], hints: [md`$\mathbf{a} = \dfrac{\mathrm{d}\mathbf{v}}{\mathrm{d}t}$`, md`Parallel vectors are multiples of each other, so $\dfrac{\mathbf{j}\text{ component}}{\mathbf{i}\text{ component}} = ${Q.of(n, m).toLatex()}$.`, md`$${lhs} = ${rhs}$`], solution: [md`$\mathbf{a} = (${aI})\mathbf{i} + (${aJ})\mathbf{j}$`, md`Parallel to $${ij(m, n)}$: $\dfrac{${aJ}}{${aI}} = \dfrac{${n}}{${m}}$, so $${lhs} = ${rhs}$`, md`$${sumTex([[2 * d * m, 't'], [c * m, '']])} = ${sumTex([[2 * p * n, 't'], [b * n, '']])} \Rightarrow T = ${answerTex(Tt)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the magnitude of the acceleration of $P$ at this time, to 3 significant figures.`, answer: M, scheme: [M1(md`Substitutes their $T$ and uses Pythagoras`), A1(md`$${answerTex(M)}$`)], hints: [md`Substitute $t = ${T}$ into $\mathbf{a}$.`, md`$\mathbf{a} = ${ij(lam * m, lam * n)}$`, 'Magnitude: use Pythagoras.'], solution: [md`When $t = ${T}$, $\mathbf{a} = ${ij(lam * m, lam * n)}$`, md`$|\mathbf{a}| = \sqrt{(${lam * m})^{2} + (${lam * n})^{2}} = \sqrt{${lam * lam * (m * m + n * n)}}$, so $|\mathbf{a}| = ${answerTex(M)}$`] }),
      ],
      params: { p, b, d, c, m, n },
    };
  },
  verify(inst) {
    const { p, b, d, c, m, n } = inst.params as Record<string, number>;
    const a = (t: number) => [derivative((x) => p * x * x + b * x, t), derivative((x) => d * x * x + c * x, t)];
    const T = numOf(inst, 0);
    const [ax, ay] = a(T);
    expect(Math.abs(ax * n - ay * m) < 1e-6 && T >= 0, 'parallel');
    expect(Math.abs(a(T + 1)[0] * n - a(T + 1)[1] * m) > 0.5, 'only at T');
    expectClose(numOf(inst, 1), Math.hypot(ax, ay), 'magnitude', 1e-6);
  },
});

// ---------------------------------------------------------------- 8.5 variable force as a vector
const variableForce = defineTemplate({
  id: 'sm2.8.variable-force-vector',
  family: 'sm2.8.vector-calculus',
  title: 'A variable force on a particle: F = ma with vectors, then integrate for the velocity',
  spec: ['M8.2', 'M7.4', 'P8.2'],
  chapter: 'SM2.8',
  sections: ['8.5'],
  level: 'A2',
  paper: [3],
  difficulty: 4,
  marks: 9,
  time: 11,
  commands: ['Find'],
  tags: ['vectors', 'F = ma', 'integration', 'variable acceleration', 'speed'],
  generate(r) {
    const mass = r.pick([Q.of(1, 2), Q.of(2), Q.of(3), Q.of(4), Q.of(1, 4), Q.of(5)]);
    const p = r.int(1, 4),
      q = r.intNZ(-5, 5);
    // a = 3p t² i + 2q t j; F = ma
    const Fx = mass.mul(3 * p),
      Fy = mass.mul(2 * q);
    const c = r.intNZ(-6, 6),
      d = r.intNZ(-6, 6),
      T = r.int(1, 3);
    const vx = p * T ** 3 + c,
      vy = q * T * T + d;
    r.require(vx !== 0 && vy !== 0 && Fx.d <= 4 && Fy.d <= 4);
    const A = vec2(3 * p * T * T, 2 * q * T),
      V = vec2(vx, vy);
    const S: NumericSpec = ans.num(Math.hypot(vx, vy), { sf: 3 }, { unit: U.ms, exactAllowed: true });
    const mTex = fmtNum(mass.value);
    const aTex = `${3 * p}t^{2}\\mathbf{i}${sgn(2 * q, 't\\mathbf{j}')}`;
    const vTex = `(${sumTex([[p, 't^{3}'], [c, '']])})\\mathbf{i} + (${sumTex([[q, 't^{2}'], [d, '']])})\\mathbf{j}`;
    return {
      stem: md`A particle $P$ of mass $${mTex}$ kg moves in a horizontal plane under the action of a single force. At time $t$ seconds, $t \geqslant 0$, the force is $\mathbf{F} = \left(${coefBody(Fx, 't^{2}')}\mathbf{i}${sgn(Fy, 't\\mathbf{j}')}\right)$ N. When $t = 0$ the velocity of $P$ is $(${ij(c, d)})$ m s$^{-1}$.`,
      parts: [
        part({ label: 'a', marks: 3, prompt: md`Find the acceleration of $P$ when $t = ${T}$.`, answer: A, scheme: [M1(md`Uses $\mathbf{F} = m\mathbf{a}$`), A1(md`$\mathbf{a} = ${aTex}$`), A1(md`$(${answerTex(A)})$ m s$^{-2}$`)], hints: [md`$\mathbf{F} = m\mathbf{a}$ works for vectors too.`, md`Divide each component of $\mathbf{F}$ by $${mTex}$.`, md`Substitute $t = ${T}$ into $\mathbf{a} = ${aTex}$.`], solution: [md`$\mathbf{a} = \dfrac{\mathbf{F}}{${mTex}} = ${aTex}$`, md`When $t = ${T}$: $\mathbf{a} = ${answerTex(A)}$`] }),
        part({ label: 'b', marks: 4, prompt: md`Find the velocity of $P$ when $t = ${T}$.`, answer: V, scheme: [M1(md`Integrates $\mathbf{a}$ with respect to $t$`), A1(md`$${coefBody(p, 't^{3}')}\mathbf{i}${sgn(q, 't^{2}\\mathbf{j}')}$ (before the constant)`), dM1(md`Uses the velocity at $t = 0$ to find the constant`), A1(md`$(${answerTex(V)})$ m s$^{-1}$`)], hints: [md`$\mathbf{v} = \displaystyle\int \mathbf{a}\,\mathrm{d}t + \mathbf{c}$`, md`When $t = 0$, $\mathbf{v} = ${ij(c, d)}$, so this is the constant $\mathbf{c}$.`, md`Substitute $t = ${T}$ into $\mathbf{v} = ${vTex}$.`], errors: [err('no-constant', vec2(vx - c, vy - d), md`Add the constant of integration: $P$ is already moving at $t = 0$.`, 2), err('integrated-force', vec2(Fx.mul(T ** 3).div(3).add(c), Fy.mul(T * T).div(2).add(d)), md`You have integrated the force. Divide by the mass first to get the acceleration.`, 1)], solution: [md`$\mathbf{v} = \displaystyle\int \left(${aTex}\right)\mathrm{d}t = ${coefBody(p, 't^{3}')}\mathbf{i}${sgn(q, 't^{2}\\mathbf{j}')} + \mathbf{c}$`, md`When $t = 0$, $\mathbf{v} = ${ij(c, d)}$, so $\mathbf{v} = ${vTex}$`, md`When $t = ${T}$: $\mathbf{v} = ${answerTex(V)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the speed of $P$ when $t = ${T}$, to 3 significant figures.`, answer: S, ft: (prev) => (prev.b?.values?.length === 2 ? ans.num(Math.hypot(prev.b.values[0], prev.b.values[1]), { sf: 3 }) : null), scheme: [M1('Uses Pythagoras on the components of their velocity'), A1(md`$${answerTex(S)}$`)], hints: ['Speed is the magnitude of the velocity.', 'Use Pythagoras.', md`$\sqrt{(${vx})^{2} + (${vy})^{2}}$`], solution: [md`$|\mathbf{v}| = \sqrt{(${vx})^{2} + (${vy})^{2}} = \sqrt{${vx * vx + vy * vy}}$`, md`Speed $= ${answerTex(S)}$`] }),
      ],
      params: { m: mass.value, Fx: Fx.value, Fy: Fy.value, c, d, T },
    };
  },
  verify(inst) {
    const { m, Fx, Fy, c, d, T } = inst.params as Record<string, number>;
    const ax = (t: number) => (Fx * t * t) / m,
      ay = (t: number) => (Fy * t) / m;
    const A = vals(inst.parts[0].answer as VectorSpec),
      V = vals(inst.parts[1].answer as VectorSpec);
    expectClose(A[0], ax(T), 'a_x');
    expectClose(A[1], ay(T), 'a_y');
    expectClose(V[0], c + integrate(ax, 0, T), 'v_x');
    expectClose(V[1], d + integrate(ay, 0, T), 'v_y');
    expectClose(numOf(inst, 2) ** 2, V[0] ** 2 + V[1] ** 2, 'speed');
  },
});

const templates: Template[] = [shipVectors, throughPoint, direction, path, collide, expVelocity, trigVector, accParallel, variableForce];
export default templates;
