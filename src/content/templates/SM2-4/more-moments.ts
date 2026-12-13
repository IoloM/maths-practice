/** Mechanics Year 2, Chapter 4 — more moments: resultant moments, seesaws, tilting planks, unknown reactions, ropes and climbing a ladder. */
import { Q } from '../../../engine/core/rational';
import { evaluate, num } from '../../../engine/core/expr';
import { expect, expectClose } from '../../../engine/core/numeric';
import { fmtNum, fmtSF } from '../../../engine/core/format';
import { esc } from '../../../engine/core/svg';
import { answerTex } from '../../../engine/marking/mark';
import type { ExactSpec, NumericSpec } from '../../../engine/marking/types';
import { A1, ACC3, ACC_G, B1, M1, ans, defineTemplate, dM1, err, md, part } from '../../../engine/templates/helpers';
import type { Instance, Template } from '../../../engine/templates/types';
import { G } from '../shared/mech';

const valOf = (s: ExactSpec | NumericSpec) => (s.type === 'exact' ? evaluate(s.value) : s.value);
const numOf = (i: Instance, k: number) => valOf(i.parts[k].answer as ExactSpec | NumericSpec);
const NG = (v: number) => ans.num(v, ACC_G, { unit: '\\text{N}' });
/** a length, mass, … to 3 s.f.; whole numbers are shown as they are (30, not 30.0) */
const amount = (v: number, unit: string) => (Math.abs(v - Math.round(v)) < 1e-9 ? ans.exact(num(Q.of(Math.round(v))), undefined, { allowDecimal: true, unit }) : ans.num(v, ACC3, { unit, exactAllowed: true }));
const metres = (v: number) => amount(v, '\\text{m}');
const kilos = (v: number) => amount(v, '\\text{kg}');
const f = (v: number) => fmtNum(v, 4);

interface RodPlan {
  supports?: { x: number; label: string }[];
  ropes?: { x: number; label: string }[];
  /** vertical forces: down unless up is set */
  forces?: { x: number; label: string; up?: boolean }[];
  /** lengths marked above the rod */
  dims?: { from: number; to: number; label: string }[];
}

/** A horizontal rod AB of length L with supports, ropes, vertical forces and marked lengths. */
function rodPlan(L: number, p: RodPlan): string {
  const X = (x: number) => Math.round((34 + (x / L) * 292) * 10) / 10;
  const top = 92;
  const o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 190" class="dg" role="img">`];
  o.push(`<rect class="dg-curve" x="34" y="${top}" width="292" height="8" rx="2" fill="none"/>`);
  o.push(`<text class="dg-label" x="24" y="${top + 9}" text-anchor="end">A</text><text class="dg-label" x="336" y="${top + 9}">B</text>`);
  // labels step aside when two arrows, or an arrow and a support, are close together
  const down = (p.forces ?? []).filter((g) => !g.up).map((g) => X(g.x));
  const side = (x: number, others: number[], gap: number) => {
    const near = others.find((v) => v !== x && Math.abs(v - x) < gap);
    return near === undefined ? { x, anchor: 'middle' } : near > x ? { x: x + 3, anchor: 'end' } : { x: x - 3, anchor: 'start' };
  };
  const tag = (x: number, y: number, others: number[], gap: number, label: string) => {
    const t = side(x, others, gap);
    return `<text class="dg-label" x="${t.x}" y="${y}" text-anchor="${t.anchor}">${esc(label)}</text>`;
  };
  for (const s of p.supports ?? []) o.push(`<polygon class="dg-curve" fill="none" points="${X(s.x)},${top + 8} ${X(s.x) - 10},${top + 28} ${X(s.x) + 10},${top + 28}"/>`, tag(X(s.x), top + 45, down, 16, s.label));
  for (const s of p.ropes ?? []) o.push(`<line class="dg-line" x1="${X(s.x)}" y1="${top}" x2="${X(s.x)}" y2="46"/><text class="dg-label" x="${X(s.x)}" y="${top + 26}" text-anchor="middle">${esc(s.label)}</text>`);
  for (const g of p.forces ?? []) {
    if (g.up) o.push(`<line class="dg-line" x1="${X(g.x)}" y1="${top}" x2="${X(g.x)}" y2="50" marker-end="url(#ah)"/><text class="dg-label" x="${X(g.x)}" y="42" text-anchor="middle">${esc(g.label)}</text>`);
    else o.push(`<line class="dg-line" x1="${X(g.x)}" y1="${top + 8}" x2="${X(g.x)}" y2="${top + 62}" marker-end="url(#ah)"/>`, tag(X(g.x), top + 80, down, 40, g.label));
  }
  const dy = p.ropes || p.forces?.some((g) => g.up) ? 24 : 66;
  for (const d of p.dims ?? []) {
    const a = X(d.from),
      b = X(d.to);
    o.push(`<line class="dg-axis" x1="${a}" y1="${dy}" x2="${b}" y2="${dy}"/><line class="dg-axis" x1="${a}" y1="${dy - 4}" x2="${a}" y2="${dy + 4}"/><line class="dg-axis" x1="${b}" y1="${dy - 4}" x2="${b}" y2="${dy + 4}"/><text class="dg-label dg-small" x="${(a + b) / 2}" y="${dy - 7}" text-anchor="middle">${esc(d.label)}</text>`);
  }
  o.push(`<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="dg-arrow"/></marker></defs></svg>`);
  return o.join('');
}

// ---------------------------------------------------------------- 4.1–4.2 resultant moment about a pivot
const resultant = defineTemplate({
  id: 'sm2.4.resultant-moment-about-a-pivot',
  family: 'sm2.4.moments',
  title: 'Resultant moment of several forces about a pivot, and the force that balances the rod',
  spec: ['M9.1'],
  chapter: 'SM2.4',
  sections: ['4.1', '4.2'],
  level: 'A2',
  paper: [3],
  difficulty: 1,
  marks: 6,
  time: 6,
  commands: ['Find', 'State'],
  tags: ['moments', 'resultant moment', 'clockwise', 'equilibrium', 'diagram'],
  generate(r) {
    const L = r.pick([4, 5, 6, 8]);
    const p = r.int(1, L - 1),
      c = r.int(1, L - 1);
    r.require(c !== p);
    const FA = r.int(2, 15),
      FB = r.int(2, 15),
      FC = r.int(2, 15),
      up = r.bool();
    // clockwise positive: a downward force to the right of P turns the rod clockwise
    const cw = FB * (L - p) - FA * p + (up ? -1 : 1) * FC * (c - p);
    r.require(cw !== 0 && Math.abs(cw) < 90);
    const size = Math.abs(cw);
    const M = amount(size, '\\text{N m}');
    const right = r.bool();
    const arm = right ? L - p : p;
    const X = amount(size / arm, '\\text{N}');
    const turn = (clockwise: boolean) => (clockwise ? 'clockwise' : 'anticlockwise');
    const cTurn = turn((c > p) !== up);
    const dir = ans.choice(['Clockwise', 'Anticlockwise'], cw > 0 ? 0 : 1);
    const forceDown = right ? cw < 0 : cw > 0;
    const terms: [number, number, string, boolean][] = [
      [FA, p, 'A', false],
      [FB, L - p, 'B', true],
      [FC, Math.abs(c - p), 'C', cTurn === 'clockwise'],
    ];
    const cwT = terms.filter((t) => t[3]),
      acT = terms.filter((t) => !t[3]);
    const sum = (ts: typeof terms) => ts.map((t) => `${t[0]} \\times ${t[1]}`).join(' + ');
    const tot = (ts: typeof terms) => ts.reduce((s, t) => s + t[0] * t[1], 0);
    const [big, small] = tot(cwT) > tot(acT) ? [tot(cwT), tot(acT)] : [tot(acT), tot(cwT)];
    const svg = rodPlan(L, { supports: [{ x: p, label: 'P' }], forces: [{ x: 0, label: `${FA} N` }, { x: L, label: `${FB} N` }, { x: c, label: `${FC} N`, up }], dims: [p, c].sort((u, v) => u - v).reduce<{ from: number; to: number; label: string }[]>((acc, x, i, arr) => [...acc, { from: i ? arr[i - 1] : 0, to: x, label: `${x - (i ? arr[i - 1] : 0)} m` }, ...(i === arr.length - 1 ? [{ from: x, to: L, label: `${L - x} m` }] : [])], []) });
    return {
      stem: md`A light rod $AB$ of length $${L}$ m is pivoted at the point $P$, where $AP = ${p}$ m. The rod is horizontal. Vertical forces act on the rod: $${FA}$ N downwards at $A$, $${FB}$ N downwards at $B$, and $${FC}$ N ${up ? 'upwards' : 'downwards'} at the point $C$, where $AC = ${c}$ m.`,
      diagram: { svg, alt: `A horizontal rod AB on a pivot P, with downward forces at A and B and ${up ? 'an upward' : 'a downward'} force at C.` },
      parts: [
        part({ label: 'a', marks: 3, prompt: md`Find the magnitude of the resultant moment of the three forces about $P$.`, answer: M, scheme: [M1(md`Finds force $\times$ distance from $P$ for each force`), A1(md`Clockwise total $${tot(cwT)}$ N m and anticlockwise total $${tot(acT)}$ N m`), A1(md`$${size}$ N m`)], hints: [md`Moment $=$ force $\times$ perpendicular distance from $P$.`, md`The distances from $P$ are: $A$, $${p}$ m; $B$, $${L - p}$ m; $C$, $${Math.abs(c - p)}$ m.`, md`The force at $A$ turns the rod anticlockwise, the force at $B$ clockwise and the force at $C$ ${cTurn}.`], errors: [err('all-added', amount(tot(terms), '\\text{N m}'), 'Some of these moments turn the rod the other way, so they must be subtracted.', 1)], solution: [md`Clockwise about $P$: $${sum(cwT)} = ${tot(cwT)}$`, md`Anticlockwise about $P$: $${sum(acT)} = ${tot(acT)}$`, md`Resultant: $${big} - ${small} = ${size}$, so $${answerTex(M)}$`] }),
        part({ label: 'b', marks: 1, prompt: 'State the direction of this resultant moment.', answer: dir, scheme: [B1(cw > 0 ? 'Clockwise' : 'Anticlockwise')], hints: ['Compare the clockwise total with the anticlockwise total.', 'The bigger total decides the direction.', md`The totals are $${tot(cwT)}$ (clockwise) and $${tot(acT)}$ (anticlockwise).`], solution: [md`The ${turn(cw > 0)} total is bigger, so the resultant moment is ${turn(cw > 0)}.`] }),
        part({ label: 'c', marks: 2, prompt: md`An extra vertical force of magnitude $X$ N is applied at $${right ? 'B' : 'A'}$ so that the rod is in equilibrium. Find the value of $X$.`, answer: X, scheme: [M1(md`$X \times ${arm} = ${size}$`), A1(md`$X = ${f(size / arm)}$`)], hints: ['The extra force must cancel the resultant moment exactly.', md`$${right ? 'B' : 'A'}$ is $${arm}$ m from $P$.`, md`$X \times ${arm} = ${size}$`], solution: [md`The extra moment must be $${size}$ N m ${turn(cw < 0)}, so the force acts ${forceDown ? 'downwards' : 'upwards'} at $${right ? 'B' : 'A'}$ and $X \times ${arm} = ${size}$`, md`$X = ${answerTex(X)}$`] }),
      ],
      params: { L, p, c, FA, FB, FC: up ? -FC : FC, right },
    };
  },
  verify(inst) {
    const { L, p, c, FA, FB, FC, right } = inst.params as { L: number; p: number; c: number; FA: number; FB: number; FC: number; right: boolean };
    // r × F with downward forces: clockwise moment = (x − p) × (force down)
    const net = [[0, FA], [L, FB], [c, FC]].reduce((s, [x, F]) => s + (x - p) * F, 0);
    expectClose(numOf(inst, 0), Math.abs(net), 'resultant moment');
    const ch = inst.parts[1].answer as { correct: number[] };
    expect(ch.correct[0] === (net > 0 ? 0 : 1), 'direction');
    const X = numOf(inst, 2),
      at = right ? L : 0;
    expect(Math.min(Math.abs(net + (at - p) * X), Math.abs(net - (at - p) * X)) < 1e-9, 'the extra force balances the rod');
  },
});

// ---------------------------------------------------------------- 4.3 a seesaw that is not pivoted at its centre
const seesaw = defineTemplate({
  id: 'sm2.4.uniform-plank-seesaw',
  family: 'sm2.4.moments',
  title: 'Uniform plank balanced on one support: where the second child sits, and the reaction',
  spec: ['M9.1', 'M8.4'],
  chapter: 'SM2.4',
  sections: ['4.3'],
  level: 'A2',
  paper: [3],
  difficulty: 2,
  marks: 7,
  time: 8,
  commands: ['Find', 'State'],
  tags: ['moments', 'equilibrium', 'uniform rod', 'modelling assumptions', 'diagram'],
  generate(r) {
    const L = r.pick([3, 4, 5, 6]);
    const c = r.pick([0.4, 0.5, 0.6, 0.75]) * (L / 1.5);
    const C = Number(fmtNum(c, 1));
    const M = r.pick([8, 10, 12, 15, 20]),
      m1 = r.pick([25, 28, 30, 32, 35, 40, 45]),
      m2 = r.pick([24, 26, 30, 35, 36, 42, 50]);
    r.require(m1 !== m2 && Math.abs(L / 2 - C) > 0.09);
    // about C: m1 c = M (L/2 − c) + m2 (x − c)
    const x = Q.from(C).add(Q.from(C).mul(m1).sub(Q.from(L / 2 - C).mul(M)).div(m2));
    r.require(x.value > C + 0.4 && x.value < L - 0.15 && Math.abs(x.value - L / 2) > 0.05 * L);
    const X = metres(x.value);
    const R = (M + m1 + m2) * G;
    const Rs = NG(R);
    const opts = ['Each child is treated as a particle, so each weight acts at a single point', 'The plank is light, so its weight can be ignored', 'The support is smooth, so it exerts no force on the plank'];
    const gap = L / 2 - C;
    const side = gap > 0 ? `${m1} \\times ${f(C)} = ${M} \\times ${f(gap)} + ${m2}(x - ${f(C)})` : `${m1} \\times ${f(C)} + ${M} \\times ${f(-gap)} = ${m2}(x - ${f(C)})`;
    const svg = rodPlan(L, { supports: [{ x: C, label: 'C' }], forces: [{ x: 0, label: `${m1}g` }, { x: L / 2, label: `${M}g` }, { x: x.value, label: `${m2}g` }], dims: [{ from: 0, to: C, label: `${f(C)} m` }] });
    const noWeight = C + (m1 * C) / m2;
    return {
      stem: md`A uniform plank $AB$ has length $${L}$ m and mass $${M}$ kg. It is balanced horizontally on a single support at $C$, where $AC = ${f(C)}$ m. A child of mass $${m1}$ kg sits at $A$ and a child of mass $${m2}$ kg sits at the point $E$ between $C$ and $B$. The plank is in equilibrium. Take $g = 9.8$ m s$^{-2}$.`,
      diagram: { svg, alt: 'A horizontal plank AB on one support at C, with a child at A, the weight of the plank at its midpoint and a second child on the other side of C.' },
      parts: [
        part({ label: 'a', marks: 4, prompt: md`Find the distance $AE$.`, answer: X, scheme: [M1(md`Takes moments about $C$ with three terms`), A1('At least two terms correct'), A1(md`$${side}$, where $x$ m is $AE$`), A1(md`$AE = ${fmtSF(x.value, 3)}$ m`)], hints: [md`Take moments about $C$, so the reaction there has no moment.`, md`The plank is uniform: its weight acts $${f(L / 2)}$ m from $A$, which is $${f(Math.abs(gap))}$ m from $C$.`, md`Let $AE = x$ m. Then $E$ is $(x - ${f(C)})$ m from $C$, and $g$ cancels.`], errors: [...(noWeight < L ? [err('no-plank', metres(noWeight), "Include the moment of the plank's own weight.", 1)] : []), err('from-C', metres(x.value - C), md`That is $CE$. Add the distance $AC$.`, 3)], solution: [md`Let $AE = x$ m. About $C$ (dividing by $g$): $${side}$`, md`$AE = ${answerTex(X)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the magnitude of the reaction at $C$.`, answer: Rs, scheme: [M1('Resolves vertically'), A1(md`$${fmtSF(R, 3)}$ N`)], hints: ['Resolve vertically.', 'One support holds up all three weights.', md`$(${M} + ${m1} + ${m2})g$`], solution: [md`$R = (${M} + ${m1} + ${m2}) \times 9.8 = ${answerTex(Rs)}$`] }),
        part({ label: 'c', marks: 1, prompt: 'State how you have modelled the children.', answer: ans.choice(opts, 0), scheme: [B1('Children modelled as particles')], hints: ['Where did you say that each weight acts?', 'A child has size, but the model ignores it.', 'What do we call an object whose mass is at a single point?'], solution: [`${opts[0]}.`] }),
      ],
      params: { L, C, M, m1, m2 },
    };
  },
  verify(inst) {
    const { L, C, M, m1, m2 } = inst.params as Record<string, number>;
    const x = numOf(inst, 0),
      R = numOf(inst, 1);
    expectClose(R, (M + m1 + m2) * G, 'vertical equilibrium');
    expectClose(R * C, (M * (L / 2) + m2 * x) * G, 'moments about A');
    expect(x > C && x < L, 'E is between C and B');
  },
});

// ---------------------------------------------------------------- 4.5 how far past the support can someone walk?
const walkOut = defineTemplate({
  id: 'sm2.4.how-far-before-the-plank-tilts',
  family: 'sm2.4.moments',
  title: 'How far a person can walk past the support before a plank tilts, and the mass that prevents it',
  spec: ['M9.1'],
  chapter: 'SM2.4',
  sections: ['4.3', '4.5'],
  level: 'A2',
  paper: [3],
  difficulty: 3,
  marks: 9,
  time: 11,
  commands: ['Explain', 'Find'],
  tags: ['moments', 'tilting', 'uniform rod', 'reactions', 'diagram'],
  generate(r) {
    const L = r.pick([4, 5, 6, 8, 10]);
    const c = r.pick([0.5, 1]),
      db = r.pick([1, 1.5, 2, 2.5]);
    const d = L - db;
    const M = r.pick([15, 20, 24, 25, 30, 36, 40, 50]),
      m = r.pick([40, 45, 50, 60, 64, 70, 75, 80]);
    r.require(d - L / 2 >= 0.5 && d - c >= 1.5);
    const y = (M * (d - L / 2)) / m;
    r.require(y > 0.15 && y < db - 0.1);
    const q = (m * db - M * (d - L / 2)) / d;
    r.require(q > 0.5);
    const Y = metres(y),
      RD = NG((M + m) * G),
      Qm = kilos(q);
    const opts = [md`The plank is about to turn about $D$ and lift off $C$, so the reaction at $C$ is zero`, md`The plank is about to turn about $C$, so the reaction at $D$ is zero`, md`The reactions at $C$ and $D$ are equal`];
    const svg = rodPlan(L, { supports: [{ x: c, label: 'C' }, { x: d, label: 'D' }], forces: [{ x: L / 2, label: `${M}g` }, { x: d + y, label: `${m}g` }], dims: [{ from: 0, to: c, label: `${f(c)} m` }, { from: d, to: L, label: `${f(db)} m` }] });
    return {
      stem: md`A uniform plank $AB$ has length $${L}$ m and mass $${M}$ kg. It rests horizontally on two supports at $C$ and $D$, where $AC = ${f(c)}$ m and $DB = ${f(db)}$ m. A person of mass $${m}$ kg walks slowly along the plank from $D$ towards $B$. When the person is $y$ m past $D$, the plank is on the point of tilting. Take $g = 9.8$ m s$^{-2}$.`,
      diagram: { svg, alt: 'A plank AB on supports C and D, with its weight at the midpoint and a person standing between D and B.' },
      parts: [
        part({ label: 'a', marks: 1, prompt: 'What does “on the point of tilting” tell you here?', answer: ans.choice(opts, 0), scheme: [B1(md`The reaction at $C$ is zero`)], hints: ['The person is to the right of D.', 'Which support does the plank lift off?', 'A support that the plank is not pressing on exerts no force.'], solution: [`${opts[0]}.`] }),
        part({ label: 'b', marks: 3, prompt: md`Find the value of $y$.`, answer: Y, scheme: [M1(md`Takes moments about $D$ with no reaction at $C$`), A1(md`$${M}g \times ${f(d - L / 2)} = ${m}g \times y$`), A1(md`$y = ${fmtSF(y, 3)}$`)], hints: [md`Take moments about $D$.`, md`The weight of the plank acts $${f(L / 2)}$ m from $A$ and $D$ is $${f(d)}$ m from $A$.`, md`$${M}g \times ${f(d - L / 2)} = ${m}g \times y$`], errors: [err('length-from-A', metres(d + y), md`That is the distance from $A$; $y$ is measured from $D$.`, 2)], solution: [md`About $D$: $${M}g \times ${f(d - L / 2)} = ${m}g \times y$`, md`$y = ${answerTex(Y)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the magnitude of the reaction at $D$ at this instant.`, answer: RD, scheme: [M1(md`Resolves vertically with no reaction at $C$`), A1(md`$${fmtSF((M + m) * G, 3)}$ N`)], hints: [md`The reaction at $C$ is zero.`, md`So $D$ supports the plank and the person.`, md`$(${M} + ${m})g$`], solution: [md`$R_{D} = (${M} + ${m}) \times 9.8 = ${answerTex(RD)}$`] }),
        part({ label: 'd', marks: 3, prompt: md`A box is fixed to the plank at $A$ so that the person can walk all the way to $B$ without the plank tilting. Modelling the box as a particle, find the smallest possible mass of the box.`, answer: Qm, scheme: [M1(md`Takes moments about $D$ with the person at $B$ and the box at $A$`), A1(md`$bg \times ${f(d)} + ${M}g \times ${f(d - L / 2)} = ${m}g \times ${f(db)}$, where the mass of the box is $b$ kg`), A1(md`$${fmtSF(q, 3)}$ kg`)], hints: [md`Use the least mass that puts the plank on the point of tilting with the person at $B$.`, md`The box is $${f(d)}$ m from $D$ and the person is $${f(db)}$ m from $D$.`, md`The box and the plank's weight turn the plank one way about $D$, and the person turns it the other way.`], solution: [md`With the person at $B$ and the box (mass $b$ kg) at $A$, about $D$: $b \times ${f(d)} + ${M} \times ${f(d - L / 2)} = ${m} \times ${f(db)}$`, md`The smallest mass is $${answerTex(Qm)}$`] }),
      ],
      params: { L, d, db, M, m },
    };
  },
  verify(inst) {
    const { L, d, db, M, m } = inst.params as Record<string, number>;
    const y = numOf(inst, 1),
      RD = numOf(inst, 2),
      k = numOf(inst, 3);
    // moments about A instead of D, with no reaction at C
    expectClose(RD * d, M * G * (L / 2) + m * G * (d + y), 'moments about A');
    expect(y < db, 'person is still on the plank');
    expectClose((k + M + m) * d, M * (L / 2) + m * L, 'moments about A with the box');
  },
});

// ---------------------------------------------------------------- 4.3 one reaction is k times the other
const ratio = defineTemplate({
  id: 'sm2.4.one-reaction-a-multiple-of-the-other',
  family: 'sm2.4.moments',
  title: 'Beam on two supports where one reaction is a multiple of the other: find the reactions and where the load is',
  spec: ['M9.1', 'M8.4'],
  chapter: 'SM2.4',
  sections: ['4.3'],
  level: 'A2',
  paper: [3],
  difficulty: 4,
  marks: 8,
  time: 10,
  commands: ['Find', 'State'],
  tags: ['moments', 'equilibrium', 'reactions', 'uniform rod', 'diagram'],
  generate(r) {
    const L = r.pick([4, 5, 6, 8, 10]);
    const c = r.pick([0.5, 1, 1.5]),
      db = r.pick([0.5, 1, 1.5, 2]);
    const d = L - db;
    const M = r.pick([10, 12, 15, 20, 25, 30, 40]),
      m = r.pick([20, 25, 30, 40, 45, 50, 60]);
    const k = r.pick([2, 3, 4, 1.5]);
    const big = r.pick(['C', 'D'] as const);
    r.require(d - c >= 2);
    const W = (M + m) * G;
    const RC = big === 'D' ? W / (k + 1) : (k * W) / (k + 1),
      RD = W - RC;
    const x = ((RC * c + RD * d) / G - M * (L / 2)) / m;
    r.require(x > 0.1 && x < L - 0.1 && Math.abs(x - c) > 0.3 && Math.abs(x - d) > 0.3 && Math.abs(x - L / 2) > 0.4);
    const small = big === 'D' ? 'C' : 'D';
    const Rs = Math.min(RC, RD);
    const RS = NG(Rs),
      X = metres(x);
    const kT = k === 1.5 ? '1.5' : `${k}`;
    const times = k === 2 ? 'twice' : k === 3 ? 'three times' : k === 4 ? 'four times' : 'one and a half times';
    const opts = ['It does not bend: it stays straight and horizontal', 'It has no weight', 'Its weight acts at one end'];
    const svg = rodPlan(L, { supports: [{ x: c, label: 'C' }, { x: d, label: 'D' }], forces: [{ x: L / 2, label: `${M}g` }, { x, label: `${m}g` }], dims: [{ from: 0, to: c, label: `${f(c)} m` }, { from: d, to: L, label: `${f(db)} m` }] });
    return {
      stem: md`A uniform beam $AB$ has length $${L}$ m and mass $${M}$ kg. It rests horizontally in equilibrium on two supports at $C$ and $D$, where $AC = ${f(c)}$ m and $DB = ${f(db)}$ m. A load of mass $${m}$ kg is placed on the beam at the point $E$. The magnitude of the reaction at $${big}$ is ${times} the magnitude of the reaction at $${small}$. The beam is modelled as a rod and the load as a particle. Take $g = 9.8$ m s$^{-2}$.`,
      diagram: { svg, alt: 'A beam AB on supports C and D, with its weight at the midpoint and a load at another point.' },
      parts: [
        part({ label: 'a', marks: 3, prompt: md`Find the magnitude of the reaction at $${small}$.`, answer: RS, scheme: [M1(md`Resolves vertically, writing the reactions as $R$ and $${kT}R$`), A1(md`$R + ${kT}R = ${M + m}g$`), A1(md`$${fmtSF(Rs, 3)}$ N`)], hints: [md`Call the reaction at $${small}$ $R$. What is the reaction at $${big}$?`, 'Resolve vertically: the two reactions add up to the total weight.', md`$${f(k + 1)}R = ${M + m}g$`], errors: [err('larger-one', NG(k * Rs), md`That is the reaction at $${big}$.`, 2)], solution: [md`Let the reaction at $${small}$ be $R$. Then $R + ${kT}R = (${M} + ${m})g$, so $${f(k + 1)}R = ${f(W)}$`, md`$R = ${answerTex(RS)}$`] }),
        part({ label: 'b', marks: 4, prompt: md`Find the distance $AE$.`, answer: X, scheme: [M1(md`Takes moments about a point, with every term needed`), A1('At least two terms correct'), A1(md`Correct equation, e.g. about $A$: $${f(RC)} \times ${f(c)} + ${f(RD)} \times ${f(d)} = ${M}g \times ${f(L / 2)} + ${m}g\,x$`), A1(md`$AE = ${fmtSF(x, 3)}$ m`)], hints: [md`Let $AE = x$ m and take moments about $A$.`, md`The two reactions turn the beam one way about $A$ and the two weights turn it the other way.`, md`Use the unrounded reactions: $${f(RC)}$ N at $C$ and $${f(RD)}$ N at $D$.`], solution: [md`The reactions are $${f(RC)}$ N at $C$ and $${f(RD)}$ N at $D$`, md`About $A$: $${f(RC)} \times ${f(c)} + ${f(RD)} \times ${f(d)} = ${M}g \times ${f(L / 2)} + ${m}g\,x$`, md`$AE = ${answerTex(X)}$`] }),
        part({ label: 'c', marks: 1, prompt: 'What does modelling the beam as a rod allow you to assume?', answer: ans.choice(opts, 0), scheme: [B1('The beam does not bend')], hints: ['A rod is a rigid object.', 'What could a real beam do under a heavy load?', 'Does “rod” tell you anything about its weight?'], solution: [`${opts[0]}.`] }),
      ],
      params: { L, c, d, M, m, k, big },
    };
  },
  verify(inst) {
    const { L, c, d, M, m, k, big } = inst.params as { L: number; c: number; d: number; M: number; m: number; k: number; big: string };
    const R = numOf(inst, 0),
      x = numOf(inst, 1);
    const RC = big === 'C' ? k * R : R,
      RD = big === 'D' ? k * R : R;
    expectClose(RC + RD, (M + m) * G, 'vertical equilibrium');
    // moments about C and about D
    expectClose(RD * (d - c) + 1e4, M * G * (L / 2 - c) + m * G * (x - c) + 1e4, 'moments about C');
    expectClose(RC * (d - c) + 1e4, M * G * (d - L / 2) + m * G * (d - x) + 1e4, 'moments about D');
    expect(x > 0 && x < L, 'on the beam');
  },
});

// ---------------------------------------------------------------- 4.4–4.5 non-uniform rod on two ropes, two tilting conditions
const ropes = defineTemplate({
  id: 'sm2.4.non-uniform-rod-on-two-ropes',
  family: 'sm2.4.moments',
  title: 'Non-uniform rod held by two ropes: use two “about to go slack” conditions to find its mass and centre of mass',
  spec: ['M9.1', 'M8.4'],
  chapter: 'SM2.4',
  sections: ['4.4', '4.5'],
  level: 'A2',
  paper: [3],
  difficulty: 5,
  marks: 11,
  time: 14,
  commands: ['Explain', 'Find'],
  tags: ['moments', 'non-uniform rod', 'centre of mass', 'tension', 'tilting', 'simultaneous equations', 'diagram'],
  generate(r) {
    const L = r.pick([5, 6, 8, 10]);
    const c = r.pick([1, 1.5, 2]),
      db = r.pick([1, 1.5, 2]);
    const d = L - db;
    r.require(d - c >= 2);
    const m1 = r.int(4, 40),
      m2 = r.int(4, 40);
    // D slack, m1 at A:  M (x − c) = m1 c ;  C slack, m2 at B:  M (d − x) = m2 db
    const M = Q.from(c).mul(m1).add(Q.from(db).mul(m2)).div(Q.from(d - c));
    r.require(M.isInt && M.value >= 5 && M.value <= 60);
    const x = Q.from(c).add(Q.from(c).mul(m1).div(M));
    r.require(x.mul(100).isInt && Math.abs(x.value - L / 2) > 0.05 && x.value - c > 0.3 && d - x.value > 0.3);
    const Ms = kilos(M.value),
      Xs = metres(x.value);
    const TC = (M.value * G * (d - x.value)) / (d - c);
    const Ts = NG(TC);
    const opts = [md`The tension in the rope at $D$ is zero`, md`The tension in the rope at $C$ is zero`, 'The tensions in the two ropes are equal'];
    const svg = rodPlan(L, { ropes: [{ x: c, label: 'C' }, { x: d, label: 'D' }], dims: [{ from: 0, to: c, label: `${f(c)} m` }, { from: d, to: L, label: `${f(db)} m` }] });
    return {
      stem: md`A non-uniform rod $AB$ has length $${L}$ m. It hangs horizontally in equilibrium from two light vertical ropes attached at $C$ and $D$, where $AC = ${f(c)}$ m and $DB = ${f(db)}$ m. When a particle of mass $${m1}$ kg is attached at $A$, the rope at $D$ is about to go slack. When this particle is removed and a particle of mass $${m2}$ kg is attached at $B$, the rope at $C$ is about to go slack. Take $g = 9.8$ m s$^{-2}$.`,
      diagram: { svg, alt: 'A horizontal rod AB hanging from two vertical ropes at C and D.' },
      parts: [
        part({ label: 'a', marks: 1, prompt: md`What do you know when the particle of mass $${m1}$ kg is attached at $A$?`, answer: ans.choice(opts, 0), scheme: [B1(md`Tension at $D$ is zero`)], hints: [md`Read which rope is about to go slack.`, 'A slack rope does not pull.', md`So the tension in that rope is zero.`], solution: [md`The rope at $D$ is about to go slack, so its tension is zero.`] }),
        part({ label: 'b', marks: 5, prompt: 'Find the mass of the rod.', answer: Ms, scheme: [M1(md`Takes moments about $C$ for the first situation`), A1(md`$M(x - ${f(c)}) = ${m1} \times ${f(c)}$, where the centre of mass is $x$ m from $A$`), M1(md`Takes moments about $D$ for the second situation`), A1(md`$M(${f(d)} - x) = ${m2} \times ${f(db)}$`), A1(md`$M = ${M.value}$`)], hints: [md`Let the mass be $M$ kg with its centre of mass $x$ m from $A$. You need two equations.`, md`First situation: take moments about $C$. Second situation: take moments about $D$.`, md`Adding the two equations removes $x$.`], solution: [md`Let the rod have mass $M$ kg with its centre of mass $x$ m from $A$.`, md`Particle at $A$, about $C$: $M(x - ${f(c)}) = ${m1} \times ${f(c)}$`, md`Particle at $B$, about $D$: $M(${f(d)} - x) = ${m2} \times ${f(db)}$`, md`Adding: $${f(d - c)}M = ${f(m1 * c)} + ${f(m2 * db)}$`, md`The mass is $${answerTex(Ms)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the distance of the centre of mass of the rod from $A$.`, answer: Xs, scheme: [M1(md`Substitutes the mass into one of the equations`), A1(md`$${f(x.value)}$ m`)], hints: [md`Use either of your equations from part (b).`, md`$x - ${f(c)} = \dfrac{${m1} \times ${f(c)}}{${M.value}}$`, md`Remember that $x$ is measured from $A$.`], errors: [err('from-C', metres(x.value - c), md`That is the distance from $C$.`, 1)], solution: [md`$${M.value}(x - ${f(c)}) = ${f(m1 * c)}$`, md`The centre of mass is $${answerTex(Xs)}$ from $A$`] }),
        part({ label: 'd', marks: 3, prompt: md`Both particles are removed. Find the tension in the rope at $C$.`, answer: Ts, scheme: [M1(md`Takes moments about $D$ (or about another point, and resolves)`), A1(md`$T_{C} \times ${f(d - c)} = ${M.value}g \times ${f(d - x.value)}$`), A1(md`$${fmtSF(TC, 3)}$ N`)], hints: [md`Now the only weight is the rod's own.`, md`Take moments about $D$, so the tension there has no moment.`, md`The centre of mass is $${f(d - x.value)}$ m from $D$.`], solution: [md`About $D$: $T_{C} \times ${f(d - c)} = ${M.value}g \times ${f(d - x.value)}$`, md`$T_{C} = ${answerTex(Ts)}$`] }),
      ],
      params: { L, c, d, m1, m2 },
    };
  },
  verify(inst) {
    const { L, c, d, m1, m2 } = inst.params as Record<string, number>;
    const M = numOf(inst, 1),
      x = numOf(inst, 2),
      TC = numOf(inst, 3);
    // moments about A in each case, with the one taut rope carrying everything
    expectClose((M + m1) * c, M * x, 'particle at A');
    expectClose((M + m2) * d, M * x + m2 * L, 'particle at B');
    const TD = M * G - TC;
    expect(TC > 0 && TD > 0, 'both ropes are taut with no particle');
    expectClose(TC * c + TD * d, M * G * x, 'moments about A with no particle');
  },
});

// ---------------------------------------------------------------- how far up the ladder before it slips
function ladderDiagram(tan: number, k: number): string {
  const th = Math.atan(tan),
    len = 178;
  const ax = 74,
    ay = 204,
    bx = ax + len * Math.cos(th),
    by = ay - len * Math.sin(th);
  const px = ax + k * len * Math.cos(th),
    py = ay - k * len * Math.sin(th);
  const n = (v: number) => Math.round(v * 10) / 10;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 236" class="dg" role="img">`,
    `<line class="dg-curve" x1="20" y1="${ay}" x2="${n(bx + 12)}" y2="${ay}"/><line class="dg-curve" x1="${n(bx)}" y1="${ay}" x2="${n(bx)}" y2="12"/>`,
    `<line class="dg-line" x1="${ax}" y1="${ay}" x2="${n(bx)}" y2="${n(by)}" style="stroke-width:4"/>`,
    `<circle class="dg-point" cx="${n(px)}" cy="${n(py)}" r="4.5"/>`,
    `<text class="dg-label" x="${ax - 6}" y="${ay + 19}">A</text><text class="dg-label" x="${n(bx + 8)}" y="${n(by + 4)}">B</text><text class="dg-label" x="${n(px - 18)}" y="${n(py - 4)}">P</text>`,
    `<text class="dg-label" x="${ax + 30}" y="${ay - 8}">θ</text></svg>`,
  ].join('');
}

const climb = defineTemplate({
  id: 'sm2.4.how-far-up-the-ladder',
  family: 'sm2.4.ladders',
  title: 'How far up a ladder a person can climb before it slips',
  spec: ['M9.1', 'M8.6', 'M8.4'],
  chapter: 'SM2.4',
  sections: ['4.3'],
  level: 'A2',
  paper: [3],
  difficulty: 5,
  marks: 11,
  time: 14,
  commands: ['Find', 'Explain'],
  tags: ['moments', 'ladders', 'friction', 'limiting equilibrium', 'rigid bodies', 'diagram'],
  generate(r) {
    const tan = r.pick([Q.of(4, 3), Q.of(12, 5), Q.of(15, 8), Q.of(3, 2), Q.of(2), Q.of(5, 2), Q.of(7, 4), Q.of(3)]);
    const mu = r.pick([Q.of(1, 4), Q.of(1, 3), Q.of(2, 5), Q.of(3, 10), Q.of(1, 5), Q.of(7, 20)]);
    const L = r.pick([4, 5, 6, 8]),
      M = r.pick([10, 12, 15, 20, 25, 30]),
      m = r.pick([50, 55, 60, 65, 70, 75, 80, 90]);
    // S = μ(M + m)g;  S L sinθ = Mg(L/2)cosθ + mg d cosθ
    const d = ((mu.value * (M + m) * tan.value - M / 2) * L) / m;
    r.require(d > 0.3 * L && d < 0.93 * L);
    const R = (M + m) * G,
      F = mu.value * R;
    const Rs = NG(R),
      Fs = NG(F),
      Ds = metres(d);
    const opts = ['It increases the normal reaction at the ground, so the greatest possible friction increases', 'It decreases the normal reaction at the ground, so there is less friction', 'It makes the wall rough, so the ladder cannot slip'];
    const muT = mu.toLatex();
    return {
      stem: md`A uniform ladder $AB$ has length $${L}$ m and mass $${M}$ kg. It rests with $A$ on rough horizontal ground and $B$ against a smooth vertical wall, at an angle $\theta$ to the ground, where $\tan\theta = ${tan.toLatex()}$. The coefficient of friction between the ladder and the ground is $${muT}$. A person of mass $${m}$ kg climbs the ladder. The ladder is modelled as a rod and the person as a particle. When the person reaches the point $P$ the ladder is about to slip. Take $g = 9.8$ m s$^{-2}$.`,
      diagram: { svg: ladderDiagram(tan.value, d / L), alt: 'A ladder AB leaning against a vertical wall at an angle θ to the ground, with a person at the point P on the ladder.' },
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find the magnitude of the normal reaction of the ground on the ladder.`, answer: Rs, scheme: [M1('Resolves vertically'), A1(md`$${fmtSF(R, 3)}$ N`)], hints: ['Resolve vertically.', 'The wall is smooth, so its reaction is horizontal.', md`$R = (${M} + ${m})g$`], solution: [md`Vertically: $R = (${M} + ${m}) \times 9.8 = ${answerTex(Rs)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`Find the magnitude of the reaction of the wall on the ladder when the person is at $P$.`, answer: Fs, scheme: [M1(md`Resolves horizontally: the reaction at the wall equals the friction at the ground`), M1(md`Uses $F = \mu R$, because the ladder is about to slip`), A1(md`$${fmtSF(F, 3)}$ N`)], hints: ['Resolve horizontally. Which two forces are horizontal?', md`The ladder is about to slip, so $F = \mu R$.`, md`$${muT} \times ${f(R)}$`], solution: [md`Horizontally, the reaction at the wall $S$ equals the friction $F$ at the ground. The ladder is about to slip, so $F = \mu R$`, md`$S = ${muT} \times ${f(R)}$, so $S = ${answerTex(Fs)}$`] }),
        part({ label: 'c', marks: 5, prompt: md`Find the distance $AP$.`, answer: Ds, scheme: [M1(md`Takes moments about $A$, with a term for $S$ and for each weight`), A1(md`$S \times ${L}\sin\theta$`), A1(md`$${M}g \times ${f(L / 2)}\cos\theta + ${m}g \times x\cos\theta$, where $AP = x$ m`), dM1(md`Uses $\tan\theta = ${tan.toLatex()}$ and solves for $x$`), A1(md`$AP = ${fmtSF(d, 3)}$ m`)], hints: [md`Let $AP = x$ m and take moments about $A$, so the friction and normal reaction there have no moment.`, md`$S \times ${L}\sin\theta = ${M}g \times ${f(L / 2)}\cos\theta + ${m}g \times x\cos\theta$`, md`Divide every term by $\cos\theta$ and use $\tan\theta = ${tan.toLatex()}$.`], errors: [err('no-ladder-weight', metres((mu.value * (M + m) * tan.value * L) / m), 'Include the weight of the ladder, which acts at its midpoint.', 2)], solution: [md`Let $AP = x$ m. About $A$: $S \times ${L}\sin\theta = ${M}g \times ${f(L / 2)}\cos\theta + ${m}g \times x\cos\theta$`, md`Divide by $\cos\theta$: $\;${f(F)} \times ${L} \times ${tan.toLatex()} = ${f(M * G * (L / 2))} + ${f(m * G)}x$`, md`$AP = ${answerTex(Ds)}$`] }),
        part({ label: 'd', marks: 1, prompt: md`A friend now stands on the bottom rung, at $A$, so that the person can climb higher. Why does this help?`, answer: ans.choice(opts, 0), scheme: [B1('Greater normal reaction, so greater maximum friction')], hints: ['The weight of the friend acts through A, so it has no moment about A.', 'What happens to the normal reaction at the ground?', md`The greatest friction is $\mu R$.`], solution: [`${opts[0]}.`] }),
      ],
      params: { tan: tan.value, mu: mu.value, L, M, m },
    };
  },
  verify(inst) {
    const { tan, mu, L, M, m } = inst.params as Record<string, number>;
    const th = Math.atan(tan),
      R = numOf(inst, 0),
      S = numOf(inst, 1),
      d = numOf(inst, 2);
    expectClose(R, (M + m) * G, 'vertical');
    expectClose(S, mu * R, 'limiting friction');
    expect(d > 0 && d < L, 'on the ladder');
    // moments about the top of the ladder: the wall reaction has no moment there
    expectClose(R * L * Math.cos(th), S * L * Math.sin(th) + M * G * (L / 2) * Math.cos(th) + m * G * (L - d) * Math.cos(th), 'moments about B');
  },
});

const templates: Template[] = [resultant, seesaw, walkOut, ratio, ropes, climb];
export default templates;
