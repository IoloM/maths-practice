/** Mechanics Year 2, Chapter 7 — more applications of forces: smooth planes, strings over pegs and pulleys, two planes, rough floors, up and back down. */
import { expect, expectClose } from '../../../engine/core/numeric';
import { fmtNum, fmtSF } from '../../../engine/core/format';
import { esc } from '../../../engine/core/svg';
import { answerTex } from '../../../engine/marking/mark';
import type { NumericSpec } from '../../../engine/marking/types';
import { A1, B1, M1, dM1, ans, defineTemplate, err, md, part } from '../../../engine/templates/helpers';
import type { Instance, Template } from '../../../engine/templates/types';
import { G, U, deg, forceDiagram, pickAngle, planeDiagram, polar, rad, tableDiagram, vAdd, vLen, vScale, type Angle, type V2 } from '../shared/mech';
import { NG, angleText, cosT, lbl, sinT } from './applications';

/** the shared diagrams with a larger frame, so that long labels and weights on shallow slopes are not cut off */
const frame = (svg: string, w: number, h: number) => svg.replace(/viewBox="0 0 \d+ \d+" class="dg"/, `viewBox="0 0 ${w} ${h}" class="dg"`);
const planeSvg = (o: Parameters<typeof planeDiagram>[0]) => frame(planeDiagram(o), o.hanging ? 400 : 360, 266);
const tableSvg = (...a: Parameters<typeof tableDiagram>) => frame(tableDiagram(...a), 360, 220);
/** dashed axes that stop before the force along the positive x-axis, so the line does not run through its label */
const axesBehind = (svg: string) => svg.replace('</defs>', '</defs><line class="dg-tick dg-dash" x1="30" y1="120" x2="130" y2="120"/><line class="dg-tick dg-dash" x1="130" y1="20" x2="130" y2="220"/>');

const up = (a: Angle): V2 => [a.cos, a.sin];
const nrm = (a: Angle): V2 => [-a.sin, a.cos];
/** weight and mass × a, without a written 1: g, 3g, a, 3a */
const wt = (m: number) => (m === 1 ? 'g' : `${m}g`);
const ma = (m: number) => (m === 1 ? 'a' : `${m}a`);
/** sin α or sin 25° for hints, whichever the question uses */
const sA = (a: Angle) => `\\sin ${a.tex}`;
const cA = (a: Angle) => `\\cos ${a.tex}`;
const val = (i: Instance, k: number) => (i.parts[k].answer as NumericSpec).value;

/** Newton's second law as vectors: the forces add to mass × acceleration. */
function balance(forces: V2[], m: number, acc: number, dir: V2) {
  const net = vAdd(...forces);
  expectClose(net[0], m * acc * dir[0], 'horizontal', 1e-8);
  expectClose(net[1], m * acc * dir[1], 'vertical', 1e-8);
}

// ---------------------------------------------------------------- 7.1 smooth plane, held by a string
const smoothPlane = defineTemplate({
  id: 'sm2.7.smooth-plane-held-by-string',
  family: 'sm2.7.statics-planes',
  title: 'Particle held on a smooth plane by a string: tension, reaction, and when the string breaks',
  spec: ['M8.4', 'M8.5', 'M8.2'],
  chapter: 'SM2.7',
  sections: ['7.1', '7.5'],
  level: 'A2',
  paper: [3],
  difficulty: 2,
  marks: 6,
  time: 7,
  commands: ['Find'],
  tags: ['equilibrium', 'inclined plane', 'smooth', 'tension', 'resolving'],
  generate(r) {
    const a = pickAngle(r);
    const m = r.pick([0.5, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12]);
    const T = m * G * a.sin,
      R = m * G * a.cos,
      acc = G * a.sin;
    const Tn = NG(T, U.N),
      Rn = NG(R, U.N),
      A = NG(acc, U.ms2);
    return {
      stem: md`A particle of mass $${m}$ kg is held at rest on ${angleText(a, 'a fixed smooth plane')}. It is held by a light inextensible string that is parallel to a line of greatest slope of the plane.`,
      diagram: { svg: planeSvg({ angleDeg: a.deg, angleLabel: lbl(a), forces: [{ kind: 'up', label: 'T' }, { kind: 'normal', label: 'R' }, { kind: 'weight', label: `${m}g` }] }), alt: 'Particle on a smooth inclined plane with tension T up the plane, normal reaction R and its weight.' },
      parts: [
        part({ label: 'a', marks: 2, prompt: 'Find the tension in the string.', answer: Tn, scheme: [M1('Resolves parallel to the plane'), A1(md`$T = ${answerTex(Tn)}$`)], hints: ['The particle is in equilibrium: resolve along the plane.', md`The component of the weight down the plane is $mg${sA(a)}$.`, md`$T = ${m}g${sinT(a)}$`], errors: [err('cos-not-sin', NG(R), md`The component of the weight down the plane is $mg${sA(a)}$, not $mg${cA(a)}$.`, 1)], solution: [md`Parallel to the plane: $T = ${m}g${sinT(a)}$`, md`$T = ${answerTex(Tn)}$`] }),
        part({ label: 'b', marks: 2, prompt: 'Find the magnitude of the normal reaction between the particle and the plane.', answer: Rn, scheme: [M1('Resolves perpendicular to the plane'), A1(md`$R = ${answerTex(Rn)}$`)], hints: ['Resolve at right angles to the plane.', md`The component of the weight into the plane is $mg${cA(a)}$.`, md`$R = ${m}g${cosT(a)}$`], errors: [err('R-is-weight', NG(m * G), md`On a slope the reaction balances only the component of the weight into the plane, $mg${cA(a)}$.`, 0)], solution: [md`Perpendicular to the plane: $R = ${m}g${cosT(a)}$`, md`$R = ${answerTex(Rn)}$`] }),
        part({ label: 'c', marks: 2, prompt: 'The string breaks. Find the acceleration of the particle down the plane.', answer: A, scheme: [M1(md`$${m}g${sinT(a)} = ${m}a$`), A1(md`$a = ${answerTex(A)}$`)], hints: ['Only the component of the weight acts down the plane now.', 'Use F = ma down the plane.', 'The mass cancels.'], solution: [md`Down the plane: $${m}g${sinT(a)} = ${m}a \Rightarrow a = g${sinT(a)}$`, md`$a = ${answerTex(A)}$`] }),
      ],
      params: { sin: a.sin, cos: a.cos, m },
    };
  },
  verify(inst) {
    const { sin, cos, m } = inst.params as Record<string, number>;
    const A = { sin, cos } as Angle;
    const R = vScale(val(inst, 1), nrm(A)),
      W: V2 = [0, -m * G];
    balance([vScale(val(inst, 0), up(A)), R, W], m, 0, up(A));
    balance([R, W], m, val(inst, 2), vScale(-1, up(A)));
  },
});

// ---------------------------------------------------------------- 7.1 three forces in equilibrium, unknown size and direction
const threeForces = defineTemplate({
  id: 'sm2.7.three-forces-unknown-force-and-angle',
  family: 'sm2.7.statics',
  title: 'Three forces in equilibrium: find the size and direction of the third',
  spec: ['M8.4', 'M8.5'],
  chapter: 'SM2.7',
  sections: ['7.1'],
  level: 'A2',
  paper: [3],
  difficulty: 3,
  marks: 7,
  time: 8,
  commands: ['Find'],
  tags: ['equilibrium', 'resolving', 'resultant', 'simultaneous equations'],
  generate(r) {
    const a = r.int(4, 20),
      b = r.int(4, 20),
      th = r.pick([25, 30, 35, 40, 50, 55, 60, 65, 70, 110, 120, 130]);
    const px = a + b * Math.cos(rad(th)),
      py = b * Math.sin(rad(th));
    r.require(px > 1.5);
    const P = Math.hypot(px, py),
      ang = deg(Math.atan2(py, px));
    r.require(ang > 8 && ang < 82 && Math.abs(ang - 45) > 1);
    const Pn = ans.num(P, { sf: 3 }, { unit: U.N }),
      An = ans.num(ang, { sf: 3 }, { unit: '^{\\circ}' });
    const obt = th > 90;
    const acute = obt ? 180 - th : th;
    const horiz = obt ? md`$P\cos\theta = ${a} - ${b}\cos ${acute}^{\circ}$` : md`$P\cos\theta = ${a} + ${b}\cos ${acute}^{\circ}$`;
    return {
      stem: md`A particle is in equilibrium on a smooth horizontal table under the action of three horizontal forces. Taking the $x$-axis and $y$-axis along the table: a force of $${a}$ N acts in the positive $x$ direction; a force of $${b}$ N acts at $${th}^{\circ}$ to the first force, measured anticlockwise; and a force of magnitude $P$ N acts at an angle $\theta$ below the negative $x$-axis.`,
      diagram: { svg: axesBehind(forceDiagram([{ angle: 0, label: `${a} N` }, { angle: th, label: `${b} N` }, { angle: 180 + ang, label: 'P N' }], false)), alt: `Forces of ${a} N along the positive x-axis, ${b} N at ${th} degrees anticlockwise from it, and P N pointing left and down at angle theta below the negative x-axis.` },
      parts: [
        part({ label: 'a', marks: 5, prompt: md`Find the value of $P$, to 3 significant figures.`, answer: Pn, scheme: [M1('Resolves in the x direction'), A1(horiz), M1('Resolves in the y direction'), A1(md`$P\sin\theta = ${b}\sin ${acute}^{\circ}$`), A1(md`$P = ${answerTex(Pn)}$`)], hints: ['Equilibrium: the components add to zero in each direction.', md`$x$ direction: ${horiz}. $y$ direction: $P\sin\theta = ${b}\sin ${acute}^{\circ}$.`, 'Square both equations and add: cos²θ + sin²θ = 1.'], solution: [md`$x$ direction: ${horiz}, so $P\cos\theta = ${fmtSF(px, 5)}$`, md`$y$ direction: $P\sin\theta = ${b}\sin ${acute}^{\circ} = ${fmtSF(py, 5)}$`, md`Squaring and adding: $P^{2} = ${fmtSF(px, 5)}^{2} + ${fmtSF(py, 5)}^{2}$, so $P = ${answerTex(Pn)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the size of the angle $\theta$, to 3 significant figures.`, answer: An, scheme: [M1('Divides the two equations to get tan θ'), A1(md`$\theta = ${answerTex(An)}$`)], hints: [md`$\dfrac{P\sin\theta}{P\cos\theta} = \tan\theta$`, md`$\tan\theta = \dfrac{${fmtSF(py, 5)}}{${fmtSF(px, 5)}}$`, 'Use the inverse tangent.'], errors: [err('complement', ans.num(90 - ang, { sf: 3 }), 'tan θ is the y-component divided by the x-component.', 1)], solution: [md`$\tan\theta = \dfrac{${fmtSF(py, 5)}}{${fmtSF(px, 5)}} \Rightarrow \theta = ${answerTex(An)}$`] }),
      ],
      params: { a, b, th },
    };
  },
  verify(inst) {
    const { a, b, th } = inst.params as Record<string, number>;
    balance([polar(a, 0), polar(b, th), polar(val(inst, 0), 180 + val(inst, 1))], 1, 0, [1, 0]);
  },
});

// ---------------------------------------------------------------- 7.3 box pulled along a rough floor by an angled rope
const ropeFloor = defineTemplate({
  id: 'sm2.7.rope-at-angle-on-rough-floor',
  family: 'sm2.7.statics',
  title: 'Box pulled by a rope at an angle along a rough floor: reaction, friction and acceleration',
  spec: ['M8.6', 'M8.4', 'M8.2'],
  chapter: 'SM2.7',
  sections: ['7.3', '7.2'],
  level: 'A2',
  paper: [3],
  difficulty: 3,
  marks: 9,
  time: 10,
  commands: ['Find'],
  tags: ['friction', 'limiting equilibrium', 'resolving', 'F = ma'],
  generate(r) {
    const m = r.pick([5, 8, 10, 12, 15, 20, 25]);
    const th = r.pick([15, 20, 25, 30, 35, 40]);
    const T = r.int(2, 12) * 5;
    const R = m * G - T * Math.sin(rad(th)),
      F = T * Math.cos(rad(th)),
      mu = F / R;
    r.require(R > 10 && mu > 0.12 && mu < 0.8);
    const T2 = T + r.pick([5, 10, 15, 20, 25]);
    const R2 = m * G - T2 * Math.sin(rad(th));
    const acc = (T2 * Math.cos(rad(th)) - mu * R2) / m;
    r.require(R2 > 5 && acc > 0.2);
    const Rn = NG(R, U.N),
      Mu = NG(mu),
      A = NG(acc, U.ms2);
    return {
      stem: md`A box of mass $${m}$ kg is at rest on rough horizontal ground. It is pulled by a light rope that makes an angle of $${th}^{\circ}$ above the horizontal. When the tension in the rope is $${T}$ N, the box is on the point of moving. The box is modelled as a particle.`,
      diagram: { svg: forceDiagram([{ angle: th, label: `${T} N` }, { angle: 90, label: 'R' }, { angle: 180, label: 'F' }, { angle: 270, label: `${m}g` }], false), alt: `Forces on the box: tension ${T} N at ${th} degrees above the horizontal, reaction R upwards, friction F to the left and weight ${m}g downwards.` },
      parts: [
        part({ label: 'a', marks: 3, prompt: 'Find the magnitude of the normal reaction between the box and the ground.', answer: Rn, scheme: [M1('Resolves vertically, with three terms'), A1(md`$R + ${T}\sin ${th}^{\circ} = ${m}g$`), A1(md`$R = ${answerTex(Rn)}$`)], hints: ['Resolve vertically. The rope helps to hold the box up.', md`The vertical component of the tension is $${T}\sin ${th}^{\circ}$.`, md`$R = ${m}g - ${T}\sin ${th}^{\circ}$`], errors: [err('R-is-mg', NG(m * G), 'The rope has an upward component, so R is less than the weight.', 0), err('wrong-sign', NG(m * G + T * Math.sin(rad(th))), 'The rope pulls upwards, so it reduces the reaction.', 1)], solution: [md`Vertically: $R + ${T}\sin ${th}^{\circ} = ${m}g$`, md`$R = ${fmtNum(m * G)} - ${fmtSF(T * Math.sin(rad(th)), 5)}$, so $R = ${answerTex(Rn)}$`] }),
        part({ label: 'b', marks: 3, prompt: 'Find the coefficient of friction between the box and the ground.', answer: Mu, ft: (prev) => (prev.a?.value ? NG(F / prev.a.value) : null), scheme: [B1(md`Horizontally: $F = ${T}\cos ${th}^{\circ}$`), M1(md`Uses $F = \mu R$ (on the point of moving)`), A1(md`$\mu = ${answerTex(Mu)}$`)], hints: ['Resolve horizontally to find the friction.', md`$F = ${T}\cos ${th}^{\circ}$`, 'On the point of moving: F = μR.'], solution: [md`Horizontally: $F = ${T}\cos ${th}^{\circ} = ${fmtSF(F, 5)}$`, md`Limiting equilibrium: $F = \mu R \Rightarrow \mu = \dfrac{${fmtSF(F, 5)}}{${fmtSF(R, 5)}}$, so $\mu = ${answerTex(Mu)}$`] }),
        part({ label: 'c', marks: 3, prompt: md`The tension in the rope is now increased to $${T2}$ N, with the rope at the same angle. Find the acceleration of the box.`, answer: A, scheme: [M1(md`New reaction $${m}g - ${T2}\sin ${th}^{\circ}$`), M1(md`$${T2}\cos ${th}^{\circ} - \mu R = ${m}a$`), A1(md`$a = ${answerTex(A)}$`)], hints: ['The reaction changes when the tension changes, so find it again.', md`Friction is now $\mu$ times the new reaction.`, md`$${T2}\cos ${th}^{\circ} - \mu R = ${m}a$`], errors: [err('old-reaction', NG((T2 * Math.cos(rad(th)) - F) / m), 'The bigger tension also lifts the box more: work out the new reaction, then the new friction.', 1)], solution: [md`New reaction: $${m}g - ${T2}\sin ${th}^{\circ} = ${fmtSF(R2, 5)}$, so friction is $${fmtSF(mu, 5)} \times ${fmtSF(R2, 5)} = ${fmtSF(mu * R2, 4)}$`, md`Horizontally: $${T2}\cos ${th}^{\circ} - ${fmtSF(mu * R2, 4)} = ${m}a$`, md`$a = ${answerTex(A)}$`] }),
      ],
      params: { m, th, T, T2 },
    };
  },
  verify(inst) {
    const { m, th, T, T2 } = inst.params as Record<string, number>;
    const R = val(inst, 0),
      mu = val(inst, 1),
      acc = val(inst, 2);
    balance([polar(T, th), [0, R], [0, -m * G], [-mu * R, 0]], m, 0, [1, 0]);
    const R2 = m * G - T2 * Math.sin(rad(th));
    balance([polar(T2, th), [0, R2], [0, -m * G], [-mu * R2, 0]], m, acc, [1, 0]);
  },
});

// ---------------------------------------------------------------- 7.6 rough table, string over a pulley, force on the pulley
const tablePulley = defineTemplate({
  id: 'sm2.7.rough-table-pulley-force',
  family: 'sm2.7.connected',
  title: 'Rough table and pulley: acceleration, tension and the force on the pulley',
  spec: ['M8.4', 'M8.6', 'M8.5'],
  chapter: 'SM2.7',
  sections: ['7.6'],
  level: 'A2',
  paper: [3],
  difficulty: 3,
  marks: 10,
  time: 12,
  commands: ['Find'],
  tags: ['connected particles', 'pulley', 'friction', 'tension', 'resultant'],
  generate(r) {
    const m1 = r.pick([1, 2, 3, 4, 5, 6]),
      m2 = r.pick([1, 2, 3, 4, 5, 6]);
    const mu = r.pick([0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.5]);
    const acc = ((m2 - mu * m1) * G) / (m1 + m2);
    r.require(acc > 0.5);
    const T = m2 * (G - acc);
    const fr = mu * m1 * G;
    const A = NG(acc, U.ms2),
      Tn = NG(T, U.N),
      P = NG(T * Math.SQRT2, U.N);
    return {
      stem: md`A particle $A$ of mass $${m1}$ kg is held at rest on a rough horizontal table. It is attached to one end of a light inextensible string, which passes over a small smooth pulley fixed at the edge of the table. A particle $B$ of mass $${m2}$ kg hangs freely from the other end. The coefficient of friction between $A$ and the table is $${mu}$. The system is released from rest with the string taut, and $B$ moves downwards.`,
      diagram: { svg: tableSvg(`A (${m1} kg)`, `B (${m2} kg)`, 'rough'), alt: 'Particle A on a horizontal table joined by a string over a pulley at the edge to particle B hanging freely.' },
      parts: [
        part({ label: 'a', marks: 6, prompt: 'Find the acceleration of the particles while A is moving on the table.', answer: A, scheme: [B1(md`$R = ${wt(m1)}$ and $F = ${mu} \times ${wt(m1)}$`), M1(md`Equation of motion for $A$ (two force terms)`), A1(md`$T - F = ${ma(m1)}$`), M1(md`Equation of motion for $B$: $${wt(m2)} - T = ${ma(m2)}$`), dM1('Eliminates T'), A1(md`$a = ${answerTex(A)}$`)], hints: ['Write F = ma for each particle separately.', md`$A$: $T - F = ${ma(m1)}$, with $F = ${mu}R$ and $R = ${wt(m1)}$.`, md`$B$: $${wt(m2)} - T = ${ma(m2)}$. Add the equations.`], errors: [err('no-friction', NG((m2 * G) / (m1 + m2)), 'The table is rough: include the friction μR on A.', 3)], solution: [md`For $A$: $R = ${wt(m1)}$, so $F = ${mu} \times ${m1} \times 9.8 = ${fmtNum(fr, 4)}$`, md`$A$: $T - ${fmtNum(fr, 4)} = ${ma(m1)}$; $\quad B$: $${wt(m2)} - T = ${ma(m2)}$`, md`Adding: $${fmtNum(m2 * G)} - ${fmtNum(fr, 4)} = ${m1 + m2}a \Rightarrow a = ${answerTex(A)}$`] }),
        part({ label: 'b', marks: 2, prompt: 'Find the tension in the string.', answer: Tn, ft: (prev) => (prev.a?.value ? NG(m2 * (G - prev.a.value)) : null), scheme: [M1('Substitutes the acceleration into either equation'), A1(md`$T = ${answerTex(Tn)}$`)], hints: [md`Use the equation for $B$.`, md`$T = ${wt(m2)} - ${ma(m2)}$`, 'Use the unrounded acceleration.'], solution: [md`$T = ${m2}(9.8 - ${fmtSF(acc, 5)})$, so $T = ${answerTex(Tn)}$`] }),
        part({ label: 'c', marks: 2, prompt: 'Find the magnitude of the force exerted on the pulley by the string.', answer: P, ft: (prev) => (prev.b?.value ? NG(prev.b.value * Math.SQRT2) : null), scheme: [M1(md`Resultant of two perpendicular tensions: $\sqrt{T^{2} + T^{2}}$`), A1(md`$${answerTex(P)}$`)], hints: ['The string pulls the pulley horizontally with force T and vertically with force T.', 'These two forces are at right angles.', md`$\sqrt{T^{2} + T^{2}} = \sqrt{2}\,T$`], errors: [err('2T', NG(2 * T), 'The two parts of the string are at right angles, so use Pythagoras rather than adding.', 0)], solution: [md`The string pulls the pulley with force $T$ horizontally and $T$ vertically downwards.`, md`Resultant $= \sqrt{T^{2} + T^{2}} = \sqrt{2}\,T$, which is $${answerTex(P)}$`] }),
      ],
      params: { m1, m2, mu },
    };
  },
  verify(inst) {
    const { m1, m2, mu } = inst.params as Record<string, number>;
    const a = val(inst, 0),
      T = val(inst, 1);
    balance([[T, 0], [0, m1 * G], [0, -m1 * G], [-mu * m1 * G, 0]], m1, a, [1, 0]);
    balance([[0, T], [0, -m2 * G]], m2, a, [0, -1]);
    expectClose(val(inst, 2), vLen(vAdd([-T, 0], [0, -T])), 'force on the pulley');
  },
});

// ---------------------------------------------------------------- 7.3 string over a smooth peg at the top of a rough plane, limiting equilibrium
const overPeg = defineTemplate({
  id: 'sm2.7.string-over-peg-limiting',
  family: 'sm2.7.statics-planes',
  title: 'String over a smooth peg: limiting equilibrium on a rough plane and the force on the peg',
  spec: ['M8.4', 'M8.6', 'M8.5'],
  chapter: 'SM2.7',
  sections: ['7.3', '7.6'],
  level: 'A2',
  paper: [3],
  difficulty: 4,
  marks: 10,
  time: 13,
  commands: ['Find'],
  tags: ['connected particles', 'peg', 'limiting equilibrium', 'friction', 'inclined plane', 'resultant'],
  generate(r) {
    const a = pickAngle(r);
    const m1 = r.pick([2, 3, 4, 5, 6, 8]),
      m2 = r.pick([1, 1.5, 2, 2.5, 3, 4, 5, 6]);
    const upwards = r.bool(0.6);
    const R = m1 * G * a.cos,
      T = m2 * G,
      W = m1 * G * a.sin;
    const F = upwards ? T - W : W - T;
    const mu = F / R;
    r.require(mu > 0.08 && mu < 0.85);
    const peg = 2 * T * Math.cos(rad((90 - a.deg) / 2));
    const Tn = NG(T, U.N),
      Mu = NG(mu),
      P = NG(peg, U.N);
    const way = upwards ? 'up' : 'down',
      other = upwards ? 'down' : 'up';
    const eq = upwards ? md`$T = ${wt(m1)}${sinT(a)} + F$` : md`$T + F = ${wt(m1)}${sinT(a)}$`;
    const between = 90 - a.deg;
    return {
      stem: md`A particle $A$ of mass $${m1}$ kg rests on ${angleText(a)}. A light inextensible string is attached to $A$, lies along a line of greatest slope, and passes over a small smooth peg at the top of the plane. A particle $B$ of mass $${m2}$ kg hangs freely from the other end. The system is in equilibrium with $A$ on the point of moving ${way} the plane.`,
      diagram: { svg: planeSvg({ angleDeg: a.deg, angleLabel: lbl(a), particle: 'A', forces: [{ kind: upwards ? 'friction-down' : 'friction-up', label: 'F' }, { kind: 'normal', label: 'R' }, { kind: 'weight', label: `${wt(m1)}` }], pulley: true, hanging: `B (${m2} kg)` }), alt: `Particle A on a rough plane, joined by a string over a smooth peg at the top to particle B hanging vertically; friction on A acts ${other} the plane.` },
      parts: [
        part({ label: 'a', marks: 1, prompt: 'Find the tension in the string.', answer: Tn, scheme: [B1(md`$T = ${wt(m2)} = ${answerTex(Tn)}$`)], hints: [md`Look at $B$ on its own.`, md`$B$ is in equilibrium under two forces.`, md`$T = ${wt(m2)}$`], solution: [md`$B$ is in equilibrium: $T = ${wt(m2)} = ${answerTex(Tn)}$`] }),
        part({ label: 'b', marks: 6, prompt: md`Find the coefficient of friction between $A$ and the plane.`, answer: Mu, scheme: [M1('Resolves perpendicular to the plane'), A1(md`$R = ${wt(m1)}${cosT(a)}$`), M1(md`Resolves parallel to the plane, with friction acting ${other} the plane`), A1(eq), dM1(md`Uses $F = \mu R$`), A1(md`$\mu = ${answerTex(Mu)}$`)], hints: [md`$A$ is about to move ${way} the plane, so friction acts ${other} the plane.`, md`Parallel: ${eq}. Perpendicular: $R = ${wt(m1)}${cosT(a)}$.`, 'In limiting equilibrium F = μR.'], errors: [err('sin-cos', NG(Math.abs(T - m1 * G * a.cos) / (m1 * G * a.sin)), md`Check the components: $mg${sA(a)}$ acts down the plane and $mg${cA(a)}$ into it.`, 2)], solution: [md`Perpendicular: $R = ${wt(m1)}${cosT(a)}$, so $R$ is $${fmtSF(R, 5)}$ N`, md`$A$ is about to move ${way} the plane, so friction acts ${other} the plane: ${eq}`, md`$F = ${upwards ? `${fmtSF(T, 5)} - ${fmtSF(W, 5)}` : `${fmtSF(W, 5)} - ${fmtSF(T, 5)}`}$, so $F$ is $${fmtSF(F, 5)}$ N`, md`$F = \mu R \Rightarrow \mu = \dfrac{${fmtSF(F, 5)}}{${fmtSF(R, 5)}}$, so $\mu = ${answerTex(Mu)}$`] }),
        part({ label: 'c', marks: 3, prompt: 'Find the magnitude of the force exerted by the string on the peg.', answer: P, scheme: [M1('Two forces of size T on the peg: one down the plane, one vertically down'), A1(md`Resultant $2T\cos\left(\dfrac{${fmtSF(between, 4)}^{\circ}}{2}\right)$ (or equivalent)`), A1(md`$${answerTex(P)}$`)], hints: ['The string pulls the peg along the plane with force T, and vertically downwards with force T.', md`The angle between these two pulls is $90^{\circ} - ${a.exact ? '\\alpha' : `${a.deg}^{\\circ}`} = ${fmtSF(between, 4)}^{\circ}$.`, 'Two equal forces: the resultant bisects the angle between them, so it is 2T cos(half the angle).'], errors: [err('2T', NG(2 * T), 'The two parts of the string are not parallel, so the tensions do not simply add.', 0)], solution: [md`The string pulls the peg with force $T$ down the plane and with force $T$ vertically downwards. The angle between these forces is $${fmtSF(between, 4)}^{\circ}$.`, md`The resultant bisects this angle: $2T\cos\left(\dfrac{${fmtSF(between, 4)}^{\circ}}{2}\right)$ with $T = ${fmtNum(T)}$`, md`The force on the peg is $${answerTex(P)}$`] }),
      ],
      params: { sin: a.sin, cos: a.cos, m1, m2, upwards },
    };
  },
  verify(inst) {
    const { sin, cos, m1, m2, upwards } = inst.params as { sin: number; cos: number; m1: number; m2: number; upwards: boolean };
    const A = { sin, cos } as Angle;
    const T = val(inst, 0),
      mu = val(inst, 1);
    const R = m1 * G * cos;
    balance([[0, T], [0, -m2 * G]], m2, 0, [0, 1]);
    balance([vScale(T, up(A)), vScale(R, nrm(A)), [0, -m1 * G], vScale((upwards ? -1 : 1) * mu * R, up(A))], m1, 0, up(A));
    expectClose(val(inst, 2), vLen(vAdd(vScale(-T, up(A)), [0, -T])), 'force on the peg', 1e-7);
  },
});

// ---------------------------------------------------------------- 7.6 two particles on the two faces of a wedge
function wedgeSvg(a1: number, a2: number, l1: string, l2: string, m1: string, m2: string): string {
  const A = rad(Math.max(16, Math.min(60, a1))),
    B = rad(Math.max(16, Math.min(60, a2)));
  const W = 300,
    base = 190,
    x0 = 45;
  const h = W / (1 / Math.tan(A) + 1 / Math.tan(B));
  const k = Math.min(1, 140 / h);
  const H = h * k,
    xL = x0 + (W * (1 - k)) / 2,
    xT = xL + H / Math.tan(A),
    xR = xT + H / Math.tan(B),
    yT = base - H;
  const f = (n: number) => n.toFixed(1);
  const block = (x: number, y: number, ux: number, uy: number, nx: number, ny: number) => {
    const s = 11;
    const c = [x + nx * s, y + ny * s];
    const pts = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([p, q]) => `${f(c[0] + ux * p * s + nx * q * s)},${f(c[1] + uy * p * s + ny * q * s)}`);
    return { svg: `<polygon class="dg-shade" points="${pts.join(' ')}" style="stroke:currentColor"/>`, c };
  };
  const mid = 0.5;
  const pL = block(xL + (xT - xL) * mid, base - H * mid, Math.cos(A), -Math.sin(A), -Math.sin(A), -Math.cos(A));
  const pR = block(xT + (xR - xT) * mid, yT + H * mid, Math.cos(B), Math.sin(B), Math.sin(B), -Math.cos(B));
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 410 225" class="dg" role="img">`,
    `<polygon class="dg-line" points="${f(xL)},${base} ${f(xR)},${base} ${f(xT)},${f(yT)}" style="fill:none"/>`,
    `<line class="dg-line" x1="${f(pL.c[0])}" y1="${f(pL.c[1])}" x2="${f(xT - 7)}" y2="${f(yT - 16)}"/><line class="dg-line" x1="${f(pR.c[0])}" y1="${f(pR.c[1])}" x2="${f(xT + 7)}" y2="${f(yT - 16)}"/>`,
    `<circle class="dg-line" cx="${f(xT)}" cy="${f(yT - 10)}" r="9" style="fill:none"/>`,
    pL.svg,
    pR.svg,
    `<text class="dg-label" x="${f(pL.c[0] - 14)}" y="${f(pL.c[1] - 10)}" text-anchor="end">${esc(m1)}</text><text class="dg-label" x="${f(pR.c[0] + 14)}" y="${f(pR.c[1] - 10)}">${esc(m2)}</text>`,
    `<text class="dg-label" x="${f(xL + 38)}" y="${base - 6}">${esc(l1)}</text><text class="dg-label" x="${f(xR - 38)}" y="${base - 6}" text-anchor="end">${esc(l2)}</text>`,
    `</svg>`,
  ].join('');
}

const twoPlanes = defineTemplate({
  id: 'sm2.7.two-inclined-planes-pulley',
  family: 'sm2.7.connected',
  title: 'Two particles on the two faces of a wedge, joined over a pulley: one smooth, one rough',
  spec: ['M8.4', 'M8.6', 'M7.3'],
  chapter: 'SM2.7',
  sections: ['7.6'],
  level: 'A2',
  paper: [3],
  difficulty: 5,
  marks: 11,
  time: 14,
  commands: ['Find'],
  tags: ['connected particles', 'pulley', 'inclined plane', 'friction', 'suvat'],
  generate(r) {
    const da = r.pick([20, 25, 30, 35, 40]),
      db = r.pick([30, 35, 40, 45, 50, 55, 60]);
    const m1 = r.pick([1, 2, 3, 4]),
      m2 = r.pick([3, 4, 5, 6, 8]);
    const mu = r.pick([0.1, 0.15, 0.2, 0.25, 0.3, 0.4]);
    const sa = Math.sin(rad(da)),
      sb = Math.sin(rad(db)),
      cb = Math.cos(rad(db));
    const acc = (m2 * G * sb - mu * m2 * G * cb - m1 * G * sa) / (m1 + m2);
    r.require(acc > 0.4);
    const T = m1 * (acc + G * sa);
    const t = r.pick([0.5, 1, 1.5, 2]);
    const d = 0.5 * acc * t * t;
    const F = mu * m2 * G * cb;
    const A = NG(acc, U.ms2),
      Tn = NG(T, U.N),
      D = NG(d, U.m);
    return {
      stem: md`A fixed wedge has two plane faces. Particle $A$, of mass $${m1}$ kg, is on the smooth face, which is inclined at $${da}^{\circ}$ to the horizontal. Particle $B$, of mass $${m2}$ kg, is on the rough face, which is inclined at $${db}^{\circ}$ to the horizontal. The particles are joined by a light inextensible string that passes over a small smooth pulley at the top of the wedge; each part of the string is parallel to a line of greatest slope. The coefficient of friction between $B$ and its face is $${mu}$. The system is released from rest with the string taut, and $B$ moves down its face.`,
      diagram: { svg: wedgeSvg(da, db, `${da}°`, `${db}°`, `A (${m1} kg)`, `B (${m2} kg)`), alt: `A wedge with particle A on the left face at ${da} degrees and particle B on the right face at ${db} degrees, joined by a string over a pulley at the top.` },
      parts: [
        part({ label: 'a', marks: 7, prompt: 'Find the acceleration of the particles.', answer: A, scheme: [B1(md`$R = ${wt(m2)}\cos ${db}^{\circ}$ and $F = ${mu}R$`), M1(md`Equation of motion for $A$ up its face`), A1(md`$T - ${wt(m1)}\sin ${da}^{\circ} = ${ma(m1)}$`), M1(md`Equation of motion for $B$ down its face, with friction up the face`), A1(md`$${wt(m2)}\sin ${db}^{\circ} - T - F = ${ma(m2)}$`), dM1('Eliminates T'), A1(md`$a = ${answerTex(A)}$`)], hints: [md`Resolve along each face: $A$ moves up, $B$ moves down, with the same size of acceleration.`, md`$A$: $T - ${wt(m1)}\sin ${da}^{\circ} = ${ma(m1)}$. $B$: $${wt(m2)}\sin ${db}^{\circ} - T - F = ${ma(m2)}$.`, md`$F = ${mu} \times ${wt(m2)}\cos ${db}^{\circ}$. Add the two equations to remove $T$.`], errors: [err('no-friction', NG((m2 * G * sb - m1 * G * sa) / (m1 + m2)), md`Include the friction on $B$, which acts up its face.`, 4)], solution: [md`For $B$: $F = ${mu} \times ${wt(m2)}\cos ${db}^{\circ} = ${fmtSF(F, 5)}$`, md`$A$, up its face: $T - ${wt(m1)}\sin ${da}^{\circ} = ${ma(m1)}$`, md`$B$, down its face: $${wt(m2)}\sin ${db}^{\circ} - T - ${fmtSF(F, 5)} = ${ma(m2)}$`, md`Adding: $${fmtSF(m2 * G * sb, 5)} - ${fmtSF(F, 5)} - ${fmtSF(m1 * G * sa, 5)} = ${m1 + m2}a \Rightarrow a = ${answerTex(A)}$`] }),
        part({ label: 'b', marks: 2, prompt: 'Find the tension in the string.', answer: Tn, ft: (prev) => (prev.a?.value ? NG(m1 * (prev.a.value + G * sa)) : null), scheme: [M1('Substitutes the acceleration into either equation'), A1(md`$T = ${answerTex(Tn)}$`)], hints: [md`The equation for $A$ is the simpler one.`, md`$T = ${ma(m1)} + ${wt(m1)}\sin ${da}^{\circ}$`, 'Use the unrounded acceleration.'], solution: [md`$T = ${wt(m1)}\sin ${da}^{\circ} + ${ma(m1)}$ with $a = ${fmtSF(acc, 5)}$, so $T = ${answerTex(Tn)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the distance that $B$ moves in the first $${fmtNum(t)}$ s, assuming that $A$ has not reached the pulley.`, answer: D, ft: (prev) => (prev.a?.value ? NG(0.5 * prev.a.value * t * t) : null), scheme: [M1(md`$s = \frac{1}{2}at^{2}$ with $t = ${fmtNum(t)}$`), A1(md`$${answerTex(D)}$`)], hints: ['Constant acceleration from rest.', md`$s = ut + \frac{1}{2}at^{2}$ with $u = 0$`, md`$t = ${fmtNum(t)}$`], solution: [md`$s = \frac{1}{2}at^{2}$ with $a = ${fmtSF(acc, 5)}$ and $t = ${fmtNum(t)}$, so $s = ${answerTex(D)}$`] }),
      ],
      params: { da, db, m1, m2, mu, t },
    };
  },
  verify(inst) {
    const { da, db, m1, m2, mu, t } = inst.params as Record<string, number>;
    const acc = val(inst, 0),
      T = val(inst, 1);
    // A on the left face (rising to the right at da), B on the right face (falling to the right at db)
    const upA = polar(1, da),
      nA = polar(1, da + 90),
      downB = polar(1, -db),
      nB = polar(1, 90 - db);
    const RA = m1 * G * Math.cos(rad(da)),
      RB = m2 * G * Math.cos(rad(db));
    balance([vScale(T, upA), vScale(RA, nA), [0, -m1 * G]], m1, acc, upA);
    balance([vScale(-T, downB), vScale(RB, nB), [0, -m2 * G], vScale(-mu * RB, downB)], m2, acc, downB);
    const v = acc * t;
    expectClose(val(inst, 2), (v / 2) * t, 'average speed × time');
  },
});

// ---------------------------------------------------------------- 7.5 projected up a rough plane, then slides back down
const upAndBack = defineTemplate({
  id: 'sm2.7.up-rough-plane-and-back-down',
  family: 'sm2.7.dynamics-planes',
  title: 'Projected up a rough plane: distance to rest, why it slides back, and its speed on return',
  spec: ['M8.6', 'M8.2', 'M7.3'],
  chapter: 'SM2.7',
  sections: ['7.5'],
  level: 'A2',
  paper: [3],
  difficulty: 5,
  marks: 12,
  time: 15,
  commands: ['Find', 'Explain'],
  tags: ['inclined plane', 'friction', 'F = ma', 'suvat'],
  generate(r) {
    const a = pickAngle(r);
    const m = r.pick([0.5, 1, 2, 3, 4, 5]);
    const mu = Number(r.real(0.1, 0.5, 2).toFixed(2));
    r.require(a.tan > mu + 0.08);
    const u = r.int(5, 16);
    const dec = G * (a.sin + mu * a.cos),
      d = (u * u) / (2 * dec),
      acc = G * (a.sin - mu * a.cos),
      v = Math.sqrt(2 * acc * d);
    r.require(v > 1);
    const De = NG(dec, U.ms2),
      D = NG(d, U.m),
      V = NG(v, U.ms);
    const mg = m === 1 ? 'g' : `${m}g`;
    const opts = r.shuffle([
      'The component of the weight down the plane is greater than the maximum friction, so there is a resultant force down the plane.',
      'The component of the weight down the plane is equal to the maximum friction, so the forces balance.',
      'Friction still acts down the plane when the particle is at rest, so it is pushed down the plane.',
    ]);
    const C = ans.choice(opts, opts.findIndex((o) => o.includes('is greater than')));
    const g = (x: number) => fmtSF(x, 5);
    return {
      stem: md`A particle of mass $${m}$ kg is projected with speed $${u}$ m s$^{-1}$ up a line of greatest slope of ${angleText(a)}. The coefficient of friction between the particle and the plane is $${mu}$. The particle comes to instantaneous rest at the point $A$ on the plane.`,
      diagram: { svg: planeSvg({ angleDeg: a.deg, angleLabel: lbl(a), forces: [{ kind: 'friction-down', label: 'F' }, { kind: 'normal', label: 'R' }, { kind: 'weight', label: mg }] }), alt: 'Particle moving up a rough plane with friction F down the plane, reaction R and its weight.' },
      parts: [
        part({ label: 'a', marks: 5, prompt: 'Find the magnitude of the deceleration of the particle as it moves up the plane.', answer: De, scheme: [B1(md`$R = ${mg}${cosT(a)}$`), M1(md`$F = ${mu}R$, acting down the plane`), M1('Equation of motion along the plane, with weight component and friction'), A1(md`$${mg}${sinT(a)} + F = ${m === 1 ? '' : m}d$ for the deceleration $d$`), A1(md`$${answerTex(De)}$`)], hints: ['On the way up, friction and the weight component both act down the plane.', md`$R = ${mg}${cA(a)}$ and $F = ${mu}R$`, md`The mass cancels: the deceleration is $g(${sA(a)} + ${mu}${cA(a)})$.`], errors: [err('friction-wrong-way', NG(acc), 'On the way up, friction acts down the plane, so it adds to the component of the weight.', 2)], solution: [md`$R = ${mg}${cosT(a)}$, so $F = ${mu}R = ${g(mu * m * G * a.cos)}$, acting down the plane`, md`The component of the weight down the plane is $${mg}${sinT(a)}$, which is $${g(m * G * a.sin)}$ N`, md`Total force down the plane $= ${g(m * G * a.sin)} + ${g(mu * m * G * a.cos)}$ N; dividing by $${m}$ gives a deceleration of $${answerTex(De)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the distance the particle moves up the plane before it reaches $A$.`, answer: D, ft: (prev) => (prev.a?.value && prev.a.value > 0 ? NG((u * u) / (2 * prev.a.value)) : null), scheme: [M1(md`$0 = ${u}^{2} - 2ds$ with their deceleration $d$`), A1(md`$${answerTex(D)}$`)], hints: ['Constant deceleration: use v² = u² + 2as.', md`$v = 0$ at $A$ and $u = ${u}$.`, md`$s = \dfrac{${u}^{2}}{2 \times \text{deceleration}}$`], solution: [md`$v^{2} = u^{2} + 2as$: $\;0 = ${u}^{2} - 2 \times ${g(dec)} \times s$`, md`$s = ${answerTex(D)}$`] }),
        part({ label: 'c', marks: 1, prompt: md`Which statement explains why the particle does not stay at rest at $A$?`, answer: C, scheme: [B1('Weight component down the plane greater than the maximum friction μR')], hints: [md`At $A$ the particle is about to slide down, so friction acts up the plane.`, md`Friction can be at most $${mu}R$.`, md`Compare $${mg}${sA(a)}$ with $${mu} \times ${mg}${cA(a)}$.`], solution: [md`The component of the weight down the plane is $${g(m * G * a.sin)}$ N, but the friction can be at most $${g(mu * m * G * a.cos)}$ N, so the particle slides back down.`] }),
        part({ label: 'd', marks: 4, prompt: 'Find the speed of the particle when it returns to its starting point.', answer: V, scheme: [M1('New equation of motion, with friction up the plane'), A1(md`Acceleration $g(${sA(a)} - ${mu}${cA(a)})$, which is $${fmtSF(acc, 3)}$ m s$^{-2}$`), dM1(md`$v^{2} = 2as$ with the distance from part (b)`), A1(md`$${answerTex(V)}$`)], hints: ['On the way down friction acts up the plane, so the acceleration is different.', md`$a = g(${sA(a)} - ${mu}${cA(a)})$`, 'Use v² = u² + 2as from rest over the distance in part (b).'], errors: [err('same-speed', NG(u), 'Friction acts on the way up and on the way down, so the particle returns more slowly than it started.', 0)], solution: [md`Down the plane, friction acts up the plane: $${g(m * G * a.sin)} - ${g(mu * m * G * a.cos)} = ${m === 1 ? '' : m}a$, so $a$ is $${g(acc)}$ m s$^{-2}$`, md`$v^{2} = 2as$ with $s = ${g(d)}$`, md`$v = ${answerTex(V)}$`] }),
      ],
      params: { sin: a.sin, cos: a.cos, m, mu, u },
    };
  },
  verify(inst) {
    const { sin, cos, m, mu, u } = inst.params as Record<string, number>;
    const A = { sin, cos } as Angle;
    const R = m * G * cos;
    const dec = val(inst, 0),
      d = val(inst, 1),
      v = val(inst, 3);
    balance([vScale(R, nrm(A)), [0, -m * G], vScale(-mu * R, up(A))], m, -dec, up(A));
    // energy: kinetic lost = gained potential + work against friction, up and then down
    expectClose(0.5 * m * u * u, m * G * d * sin + mu * R * d, 'energy on the way up');
    expectClose(0.5 * m * v * v, m * G * d * sin - mu * R * d, 'energy on the way down');
    expect(v < u, 'returns more slowly');
  },
});

const templates: Template[] = [smoothPlane, threeForces, ropeFloor, tablePulley, overPeg, twoPlanes, upAndBack];
export default templates;
