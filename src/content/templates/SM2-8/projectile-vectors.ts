/** Mechanics Year 2, Chapter 8 — projectiles with i and j vectors, and integrating an acceleration vector. */
import { evaluate, num } from '../../../engine/core/expr';
import { Q } from '../../../engine/core/rational';
import { expect, expectClose, integrate } from '../../../engine/core/numeric';
import { fmtNum, fmtSF } from '../../../engine/core/format';
import { answerTex } from '../../../engine/marking/mark';
import type { NumericSpec, VectorSpec } from '../../../engine/marking/types';
import { A1, ACC_G, M1, ans, defineTemplate, dM1, err, md, part } from '../../../engine/templates/helpers';
import type { Template } from '../../../engine/templates/types';
import { sumTex } from '../shared/calculus';
import { G, U } from '../shared/mech';

const ij = (x: number | Q, y: number | Q) => sumTex([[x, '\\mathbf{i}'], [y, '\\mathbf{j}']]);
const exact2 = (x: number, y: number) => ans.vec([ans.exact(num(Q.from(x))), ans.exact(num(Q.from(y)))]);
const g2 = (x: number, y: number) => ans.vec([ans.exact(num(Q.from(x))), ans.num(y, ACC_G)]);
const vals = (v: VectorSpec) => v.comps.map((c) => (c.type === 'exact' ? evaluate(c.value) : c.value));
const AXES = md`(The unit vectors $\mathbf{i}$ and $\mathbf{j}$ are horizontal and vertically upwards. Take $g = 9.8$ m s$^{-2}$.)`;

// ---------------------------------------------------------------- 8.2 projectile: velocity and position vectors
const projectileVectors = defineTemplate({
  id: 'sm2.8.projectile-velocity-position-vectors',
  family: 'sm2.8.projectile-vectors',
  title: 'Projectile with velocity pi + qj: velocity, position vector and highest point',
  spec: ['M7.5', 'M7.3', 'P10.5'],
  chapter: 'SM2.8',
  sections: ['8.2'],
  level: 'A2',
  paper: [3],
  difficulty: 2,
  marks: 7,
  time: 8,
  commands: ['Find'],
  tags: ['projectiles', 'vectors', 'position vector', 'velocity vector'],
  generate(r) {
    const p = r.int(3, 16),
      q = r.int(8, 28),
      T = r.pick([1, 2, 3]);
    const vy = q - G * T,
      y = q * T - 4.9 * T * T;
    r.require(Math.abs(vy) > 0.5 && y > 1);
    const V = g2(p, vy),
      R = g2(p * T, y),
      Top: NumericSpec = ans.num(q / G, ACC_G, { unit: U.s });
    return {
      stem: md`A particle $P$ is projected from a fixed origin $O$ on horizontal ground with velocity $(${ij(p, q)})$ m s$^{-1}$ and moves freely under gravity. ${AXES}`,
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find the velocity of $P$, in terms of $\mathbf{i}$ and $\mathbf{j}$, $${T}$ s after projection.`, answer: V, scheme: [M1(md`Uses $\mathbf{v} = \mathbf{u} + \mathbf{a}t$ with $\mathbf{a} = -9.8\mathbf{j}$`), A1(md`$(${answerTex(V)})$ m s$^{-1}$`)], hints: [md`The acceleration is $-9.8\mathbf{j}$ m s$^{-2}$.`, md`Use $\mathbf{v} = \mathbf{u} + \mathbf{a}t$.`, md`The $\mathbf{i}$ component stays at $${p}$.`], errors: [err('g-upwards', g2(p, q + G * T), md`Gravity acts downwards, so the acceleration is $-9.8\mathbf{j}$.`)], solution: [md`$\mathbf{v} = (${ij(p, q)}) - 9.8 \times ${T}\mathbf{j}$`, md`$\mathbf{v} = ${answerTex(V)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`Find the position vector of $P$ at this time.`, answer: R, scheme: [M1(md`Uses $\mathbf{r} = \mathbf{u}t + \frac{1}{2}\mathbf{a}t^{2}$`), A1(md`Correct $\mathbf{i}$ component`), A1(md`$(${answerTex(R)})$ m`)], hints: [md`Use $\mathbf{r} = \mathbf{u}t + \frac{1}{2}\mathbf{a}t^{2}$.`, 'There is no horizontal acceleration.', md`The $\mathbf{j}$ component is $${q}t - 4.9t^{2}$.`], errors: [err('no-half', g2(p * T, q * T - G * T * T), md`Remember the $\frac{1}{2}$ in $\frac{1}{2}\mathbf{a}t^{2}$.`, 1)], solution: [md`$\mathbf{r} = ${p}t\mathbf{i} + (${q}t - 4.9t^{2})\mathbf{j}$`, md`At $t = ${T}$: $\mathbf{r} = ${answerTex(R)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the time at which $P$ is at its greatest height.`, answer: Top, scheme: [M1(md`Sets the $\mathbf{j}$ component of velocity to zero: $${q} - 9.8t = 0$`), A1(md`$t = ${answerTex(Top)}$`)], hints: ['At the greatest height P is moving horizontally.', md`So the $\mathbf{j}$ component of the velocity is zero.`, md`Solve $${q} - 9.8t = 0$.`], solution: [md`$${q} - 9.8t = 0 \Rightarrow t = ${answerTex(Top)}$`] }),
      ],
      params: { p, q, T },
    };
  },
  verify(inst) {
    const { p, q, T } = inst.params as Record<string, number>;
    const v = vals(inst.parts[0].answer as VectorSpec),
      s = vals(inst.parts[1].answer as VectorSpec);
    expectClose(s[0], ((p + v[0]) / 2) * T, 'x from the average velocity');
    expectClose(s[1], ((q + v[1]) / 2) * T, 'y from the average velocity');
    expectClose(v[1] ** 2, q * q - 2 * G * s[1], 'v² = u² + 2as');
    const t = (inst.parts[2].answer as NumericSpec).value;
    const h = (x: number) => q * x - 4.9 * x * x;
    expect(h(t) > h(t - 0.01) && h(t) > h(t + 0.01), 'greatest height');
  },
});

// ---------------------------------------------------------------- 8.5 integrating an acceleration vector twice
const integrateAcceleration = defineTemplate({
  id: 'sm2.8.integrate-acceleration-vector',
  family: 'sm2.8.vector-calculus',
  title: 'Acceleration vector in t: integrate for the velocity, speed and position vector',
  spec: ['M7.4', 'P8.2'],
  chapter: 'SM2.8',
  sections: ['8.5'],
  level: 'A2',
  paper: [3],
  difficulty: 4,
  marks: 10,
  time: 12,
  commands: ['Find'],
  tags: ['vectors', 'variable acceleration', 'integration', 'velocity vector', 'position vector'],
  generate(r) {
    const p = r.int(1, 3),
      q = r.intNZ(-5, 5),
      c = r.intNZ(-8, 8),
      d = r.intNZ(-8, 8),
      T = r.int(1, 4);
    const vx = 3 * p * T * T + c,
      vy = 2 * q * T + d,
      x = p * T ** 3 + c * T,
      y = q * T * T + d * T;
    r.require(vx !== 0 && vy !== 0 && x !== 0 && y !== 0);
    const V = exact2(vx, vy),
      S: NumericSpec = ans.num(Math.hypot(vx, vy), { sf: 3 }, { unit: U.ms, exactAllowed: true }),
      R = exact2(x, y);
    const vTex = md`(${sumTex([[3 * p, 't^{2}'], [c, '']])})\mathbf{i} + (${sumTex([[2 * q, 't'], [d, '']])})\mathbf{j}`;
    return {
      stem: md`A particle $P$ moves in a horizontal plane. At time $t$ seconds, $t \geqslant 0$, its acceleration is $(${ij(6 * p, 0).replace('\\mathbf{i}', 't\\mathbf{i}')}${q < 0 ? ' - ' : ' + '}${Math.abs(2 * q)}\mathbf{j})$ m s$^{-2}$. When $t = 0$, $P$ is at the origin $O$ and has velocity $(${ij(c, d)})$ m s$^{-1}$.`,
      parts: [
        part({ label: 'a', marks: 4, prompt: md`Find the velocity of $P$ when $t = ${T}$.`, answer: V, scheme: [M1('Integrates the acceleration with respect to t'), A1(md`$${3 * p}t^{2}\mathbf{i}${q < 0 ? ' - ' : ' + '}${Math.abs(2 * q)}t\mathbf{j}$ (before the constant)`), dM1(md`Uses the velocity at $t = 0$ to find the constant`), A1(md`$(${answerTex(V)})$ m s$^{-1}$`)], hints: [md`$\mathbf{v} = \displaystyle\int \mathbf{a}\,\mathrm{d}t + \mathbf{c}$`, md`When $t = 0$, $\mathbf{v} = ${ij(c, d)}$, and this is the constant.`, md`Substitute $t = ${T}$ into $\mathbf{v} = ${vTex}$.`], errors: [err('no-constant', exact2(vx - c, vy - d), md`Add the constant of integration: $P$ is already moving when $t = 0$.`, 2)], solution: [md`$\mathbf{v} = ${vTex}$`, md`At $t = ${T}$: $\mathbf{v} = ${answerTex(V)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the speed of $P$ when $t = ${T}$, to 3 significant figures.`, answer: S, ft: (prev) => (prev.a?.values?.length === 2 ? ans.num(Math.hypot(prev.a.values[0], prev.a.values[1]), { sf: 3 }) : null), scheme: [M1('Uses Pythagoras on the two components of the velocity'), A1(md`$${answerTex(S)}$`)], hints: ['Speed is the magnitude of the velocity.', 'Use Pythagoras on the two components.', md`$\sqrt{(${vx})^{2} + (${vy})^{2}}$`], solution: [md`$|\mathbf{v}| = \sqrt{(${vx})^{2} + (${vy})^{2}} = \sqrt{${vx * vx + vy * vy}}$`, md`Speed $= ${answerTex(S)}$`] }),
        part({ label: 'c', marks: 4, prompt: md`Find the position vector of $P$ when $t = ${T}$.`, answer: R, scheme: [M1(md`Integrates $\mathbf{v}$ with respect to $t$`), A1(md`Correct $\mathbf{i}$ component: $${sumTex([[p, 't^{3}'], [c, 't']])}$`), A1(md`Correct $\mathbf{j}$ component: $${sumTex([[q, 't^{2}'], [d, 't']])}$`), A1(md`$(${answerTex(R)})$ m`)], hints: [md`$\mathbf{r} = \displaystyle\int \mathbf{v}\,\mathrm{d}t$`, md`$P$ starts at $O$, so this constant of integration is zero.`, md`Substitute $t = ${T}$.`], solution: [md`$\mathbf{r} = (${sumTex([[p, 't^{3}'], [c, 't']])})\mathbf{i} + (${sumTex([[q, 't^{2}'], [d, 't']])})\mathbf{j}$`, md`At $t = ${T}$: $\mathbf{r} = ${answerTex(R)}$`] }),
      ],
      params: { p, q, c, d, T },
    };
  },
  verify(inst) {
    const { p, q, c, d, T } = inst.params as Record<string, number>;
    const vx = (t: number) => c + integrate((s) => 6 * p * s, 0, t),
      vy = (t: number) => d + integrate(() => 2 * q, 0, t);
    const v = vals(inst.parts[0].answer as VectorSpec),
      s = vals(inst.parts[2].answer as VectorSpec);
    expectClose(v[0], vx(T), 'v_x');
    expectClose(v[1], vy(T), 'v_y');
    expectClose((inst.parts[1].answer as NumericSpec).value ** 2, vx(T) ** 2 + vy(T) ** 2, 'speed');
    expectClose(s[0], integrate(vx, 0, T), 'x');
    expectClose(s[1], integrate(vy, 0, T), 'y');
  },
});

// ---------------------------------------------------------------- 8.2 projected from a cliff
const cliffProjectile = defineTemplate({
  id: 'sm2.8.projectile-vectors-from-a-cliff',
  family: 'sm2.8.projectile-vectors',
  title: 'Projected from a cliff with velocity pi + qj: time of flight, distance and speed at the sea',
  spec: ['M7.5', 'M7.3', 'P10.5'],
  chapter: 'SM2.8',
  sections: ['8.2'],
  level: 'A2',
  paper: [3],
  difficulty: 4,
  marks: 9,
  time: 11,
  commands: ['Find'],
  tags: ['projectiles', 'vectors', 'quadratic', 'speed'],
  generate(r) {
    const p = r.int(6, 20),
      q = r.int(3, 16),
      h = r.pick([15, 20, 25, 30, 35, 40, 45, 50, 60]);
    const T = (q + Math.sqrt(q * q + 19.6 * h)) / G;
    const X = p * T,
      speed = Math.sqrt(p * p + (q - G * T) ** 2);
    const Ts: NumericSpec = ans.num(T, ACC_G, { unit: U.s }),
      Xs: NumericSpec = ans.num(X, ACC_G, { unit: U.m }),
      Ss: NumericSpec = ans.num(speed, ACC_G, { unit: U.ms });
    return {
      stem: md`A stone is thrown from a point $A$ at the top of a vertical cliff, $${h}$ m above the sea, with velocity $(${ij(p, q)})$ m s$^{-1}$. The stone moves freely under gravity until it hits the sea at the point $B$. ${AXES}`,
      parts: [
        part({ label: 'a', marks: 4, prompt: md`Find the time taken for the stone to travel from $A$ to $B$.`, answer: Ts, scheme: [M1(md`Uses $s = ut + \frac{1}{2}at^{2}$ vertically with $s = -${h}$`), A1(md`$-${h} = ${q}t - 4.9t^{2}$`), dM1('Solves the quadratic for the positive root'), A1(md`$t = ${answerTex(Ts)}$`)], hints: [md`Use only the $\mathbf{j}$ components to find the time.`, md`The stone finishes $${h}$ m below $A$, so its vertical displacement is $-${h}$.`, md`Solve $4.9t^{2} - ${q}t - ${h} = 0$.`], errors: [err('thrown-down', ans.num((-q + Math.sqrt(q * q + 19.6 * h)) / G, ACC_G), md`Check the signs: the stone starts by moving upwards but finishes $${h}$ m below $A$.`, 1)], solution: [md`Vertically: $-${h} = ${q}t - 4.9t^{2}$, so $4.9t^{2} - ${q}t - ${h} = 0$`, md`Taking the positive root: $t = \dfrac{${q} + \sqrt{(-${q})^{2} + 4 \times 4.9 \times ${h}}}{2 \times 4.9}$`, md`$t = ${answerTex(Ts)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the horizontal distance between $A$ and $B$.`, answer: Xs, ft: (prev) => (prev.a?.value && prev.a.value > 0 ? ans.num(p * prev.a.value, ACC_G) : null), scheme: [M1(md`Horizontal speed $${p}$ m s$^{-1}$ multiplied by their time`), A1(md`$${answerTex(Xs)}$`)], hints: ['There is no horizontal acceleration.', 'Distance = horizontal speed × time.', 'Use the unrounded time.'], solution: [md`Distance $= ${p}t$ with $t = ${fmtSF(T, 5)}$`, md`Distance $= ${answerTex(Xs)}$`] }),
        part({ label: 'c', marks: 3, prompt: md`Find the speed of the stone as it hits the sea.`, answer: Ss, scheme: [M1('Finds the vertical component of the velocity at B'), M1('Uses Pythagoras with the horizontal component'), A1(md`$${answerTex(Ss)}$`)], hints: [md`The $\mathbf{i}$ component of the velocity is still $${p}$.`, md`For the $\mathbf{j}$ component use $v^{2} = ${q}^{2} + 2 \times 9.8 \times ${h}$.`, 'Speed is the magnitude of the velocity, so use Pythagoras.'], errors: [err('vertical-only', ans.num(Math.abs(q - G * T), ACC_G), 'That is only the vertical component: combine it with the horizontal component.', 1)], solution: [md`Vertically: $v^{2} = ${q}^{2} + 2 \times 9.8 \times ${h} = ${fmtNum(q * q + 19.6 * h)}$`, md`Speed $= \sqrt{${p}^{2} + ${fmtNum(q * q + 19.6 * h)}}$, which is $${answerTex(Ss)}$`] }),
      ],
      params: { p, q, h },
    };
  },
  verify(inst) {
    const { p, q, h } = inst.params as Record<string, number>;
    const [T, X, S] = inst.parts.map((x) => (x.answer as NumericSpec).value);
    expect(T > 0 && Math.abs(h + q * T - 4.9 * T * T) < 1e-8, 'at sea level');
    expectClose(X / T, p, 'horizontal speed');
    expectClose(S * S, p * p + q * q + 2 * G * h, 'conservation of energy');
  },
});

const templates: Template[] = [projectileVectors, integrateAcceleration, cliffProjectile];
export default templates;
