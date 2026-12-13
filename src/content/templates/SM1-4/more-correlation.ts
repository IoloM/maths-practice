/** Statistics Year 1, Chapter 4 — more correlation: reading scatter diagrams, calculating the PMCC, outliers and coding. */
import { Q } from '../../../engine/core/rational';
import { evaluate, num } from '../../../engine/core/expr';
import { pmcc } from '../../../engine/stats/distributions';
import { expect, expectClose } from '../../../engine/core/numeric';
import { fmtDP, fmtNum, fmtSF } from '../../../engine/core/format';
import { answerTex } from '../../../engine/marking/mark';
import type { ChoiceSpec, EquationSpec, ExactSpec, NumericSpec } from '../../../engine/marking/types';
import { A1, B1, M1, ans, defineTemplate, dM1, err, md, part, table } from '../../../engine/templates/helpers';
import type { Instance, Template } from '../../../engine/templates/types';
import { ex } from '../shared/calculus';
import { noise, pairs, rFromSums, scatterSvg, type Pt } from '../shared/scatter';

const numAt = (i: Instance, k: number) => {
  const a = i.parts[k].answer as ExactSpec | NumericSpec;
  return a.type === 'exact' ? evaluate(a.value) : a.value;
};
const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
const r3 = (v: number) => ans.num(v, { dp: 3 });
const xsOf = (p: readonly Pt[]) => p.map((q) => q[0]),
  ysOf = (p: readonly Pt[]) => p.map((q) => q[1]);

interface Ctx {
  who: string;
  x: string;
  y: string;
  xUnit: string;
  yUnit: string;
  xr: [number, number];
  yr: [number, number];
  dp: [number, number];
  item: string;
}
const POS: Ctx[] = [
  { who: 'A café owner', x: 'the midday temperature', y: 'the number of cold drinks sold', xUnit: '°C', yUnit: '', xr: [9, 29], yr: [35, 150], dp: [0, 0], item: 'days' },
  { who: 'A teacher', x: 'the time spent revising', y: 'the test mark', xUnit: 'hours', yUnit: '%', xr: [1, 14], yr: [38, 86], dp: [1, 0], item: 'students' },
  { who: 'A biologist', x: 'the length of a fish', y: 'its mass', xUnit: 'cm', yUnit: 'g', xr: [18, 42], yr: [90, 520], dp: [0, 0], item: 'fish' },
  { who: 'A cyclist', x: 'the length of a ride', y: 'the time it takes', xUnit: 'km', yUnit: 'minutes', xr: [8, 60], yr: [25, 170], dp: [0, 0], item: 'rides' },
  { who: 'A farmer', x: 'the summer rainfall', y: 'the yield of a crop', xUnit: 'mm', yUnit: 'tonnes per hectare', xr: [90, 260], yr: [3, 8], dp: [0, 1], item: 'years' },
];
const NEG: Ctx[] = [
  { who: 'A car dealer', x: 'the age of a car', y: 'its value', xUnit: 'years', yUnit: '£ thousand', xr: [1, 11], yr: [24, 4], dp: [0, 1], item: 'cars' },
  { who: 'A geographer', x: 'the height of a town above sea level', y: 'its mean January temperature', xUnit: 'm', yUnit: '°C', xr: [10, 620], yr: [7, 1.5], dp: [0, 1], item: 'towns' },
  { who: 'A motoring journalist', x: 'the mass of a car', y: 'the distance it travels on one litre of fuel', xUnit: 'kg', yUnit: 'km', xr: [850, 2100], yr: [21, 9], dp: [0, 1], item: 'cars' },
  { who: 'A shop manager', x: 'the midday temperature', y: 'the number of hot drinks sold', xUnit: '°C', yUnit: '', xr: [2, 27], yr: [140, 30], dp: [0, 0], item: 'days' },
];
const unit = (u: string) => (u ? ` (${u})` : '');
const axis = (s: string, u: string) => cap(s.replace(/^(the|its) /, '')) + unit(u);

// ---------------------------------------------------------------- 4.1 match a scatter diagram to its PMCC
const match = defineTemplate({
  id: 'sm1.4.scatter-diagram-match-the-pmcc',
  family: 'sm1.4.correlation',
  title: 'Describe a scatter diagram, choose its correlation coefficient and interpret it in context',
  spec: ['S2.2'],
  chapter: 'SM1.4',
  sections: ['4.1'],
  level: 'AS',
  paper: [3],
  difficulty: 1,
  marks: 4,
  time: 4,
  commands: ['Describe', 'Interpret', 'Explain'],
  tags: ['correlation', 'scatter diagram', 'PMCC', 'bivariate data', 'diagram'],
  generate(r) {
    const pos = r.bool(),
      strong = r.bool();
    const c = r.pick(pos ? POS : NEG);
    const n = r.int(11, 16);
    const pts = pairs(r, n, c.xr, c.yr, strong ? r.real(0.07, 0.13, 3) : r.real(0.36, 0.5, 3), c.dp);
    const rv = Number(pmcc(xsOf(pts), ysOf(pts)).toFixed(2));
    const a = Math.abs(rv);
    r.require(Math.sign(rv) === (pos ? 1 : -1) && (strong ? a >= 0.88 && a <= 0.98 : a >= 0.45 && a <= 0.65) && ysOf(pts).every((y) => y > 0.5));
    const other = strong ? r.pick([0.48, 0.52, 0.55, 0.58]) : r.pick([0.91, 0.93, 0.95, 0.96]);
    const sign = pos ? 'positive' : 'negative',
      size = strong ? 'strong' : 'moderate';
    const kinds = ['Strong positive correlation', 'Moderate positive correlation', 'Moderate negative correlation', 'Strong negative correlation'];
    const K = ans.choice(kinds, kinds.indexOf(`${cap(size)} ${sign} correlation`));
    const vals = r.shuffle([rv, -rv, other, -other]);
    const V = ans.choice(vals.map((v) => md`$${fmtNum(v)}$`), vals.indexOf(rv));
    const more = pos ? 'more' : 'less';
    const said = r.shuffle([
      md`In general, as ${c.x} increases, ${c.y} ${pos ? 'increases' : 'decreases'}`,
      md`In general, as ${c.x} increases, ${c.y} ${pos ? 'decreases' : 'increases'}`,
      md`An increase in ${c.x} is proved to cause ${more === 'more' ? 'an increase' : 'a decrease'} in ${c.y}`,
    ]);
    const right = said.findIndex((s) => s.endsWith(pos ? 'increases' : 'decreases') && s.startsWith('In general'));
    const bad = (pos ? 1 : -1) * r.pick([1.04, 1.08, 1.12, 1.2, 1.3]);
    const whys = ['A correlation coefficient is always between −1 and 1', 'A correlation coefficient is always positive', 'A correlation coefficient must be a whole number'];
    return {
      stem: md`${c.who} records ${c.x}${c.xUnit ? `, in ${c.xUnit}` : ''}, and ${c.y}${c.yUnit ? `, in ${c.yUnit}` : ''}, for $${n}$ ${c.item}. The scatter diagram shows the results.`,
      diagram: { svg: scatterSvg(pts, { x: axis(c.x, c.xUnit), y: axis(c.y, c.yUnit) }), alt: `Scatter diagram with ${n} points showing ${size} ${sign} correlation.` },
      parts: [
        part({ label: 'a', marks: 1, prompt: 'Describe the correlation shown.', answer: K, scheme: [B1(`${cap(size)} ${sign}`)], hints: ['Do the points go up or down from left to right?', 'Are they close to a straight line, or widely spread about one?', `The points go ${pos ? 'up' : 'down'}, and they are ${strong ? 'close to a line' : 'quite widely spread'}.`], solution: [`The points go ${pos ? 'up' : 'down'} from left to right and are ${strong ? 'close to a straight line' : 'quite widely spread about a line'}: ${size} ${sign} correlation.`] }),
        part({ label: 'b', marks: 1, prompt: 'Which of these is the product moment correlation coefficient for the data?', answer: V, scheme: [B1(md`$${fmtNum(rv)}$`)], hints: ['The sign tells you the direction.', 'Values near 1 or −1 mean the points are close to a straight line.', `You need a ${sign} value that is ${strong ? 'close to' : 'well away from'} ${pos ? '1' : '−1'}.`], solution: [md`${cap(size)} ${sign} correlation means the value is ${sign} and ${strong ? 'close to' : 'not close to'} $${pos ? '1' : '-1'}$, so it is $${fmtNum(rv)}$.`] }),
        part({ label: 'c', marks: 1, prompt: 'Interpret the correlation in context.', answer: ans.choice(said, right), scheme: [B1('Direction of the relationship stated in context, with no claim of cause')], hints: ['Say what happens to one variable as the other increases.', 'Use the context, not x and y.', 'Correlation does not prove that one thing causes the other.'], solution: [`${said[right]}.`] }),
        part({ label: 'd', marks: 1, prompt: md`Another person says that the correlation coefficient is $${fmtNum(bad)}$. How can you tell that this is wrong?`, answer: ans.choice(whys, 0), scheme: [B1(md`$-1 \leqslant r \leqslant 1$`)], hints: ['What is the strongest correlation possible?', 'Points exactly on a straight line give 1 or −1.', 'No value can be bigger than 1 or less than −1.'], solution: [`${whys[0]}.`] }),
      ],
      params: { pts, pos, strong, rv, vals },
    };
  },
  verify(inst) {
    const { pts, pos, strong, vals } = inst.params as { pts: Pt[]; pos: boolean; strong: boolean; vals: number[] };
    const r = rFromSums(pts);
    expect(r > 0 === pos && (strong ? Math.abs(r) > 0.85 : Math.abs(r) < 0.7), 'diagram matches the description');
    const pick = vals[(inst.parts[1].answer as ChoiceSpec).correct[0]];
    expect(vals.every((v) => v === pick || Math.abs(v - r) > 4 * Math.abs(pick - r) + 0.1), 'the chosen value is clearly the closest');
  },
});

// ---------------------------------------------------------------- 4.1 two groups in one scatter diagram
interface Groups {
  stem: string;
  x: string;
  y: string;
  ax: string;
  ay: string;
  a: string;
  b: string;
  item: string;
  ca: Pt;
  cb: Pt;
  sd: Pt;
  dp: [number, number];
}
const GROUPS: Groups[] = [
  { stem: 'A scientist measures the flipper length and the body mass of some penguins. Some are from a small species and the rest are from a large species.', x: 'flipper length', y: 'body mass', ax: 'Flipper length (mm)', ay: 'Body mass (kg)', a: 'the small-species penguins', b: 'the large-species penguins', item: 'penguins', ca: [188, 3.7], cb: [217, 5.2], sd: [4.5, 0.26], dp: [0, 2] },
  { stem: 'An estate agent records the floor area and the price of some homes. Some are flats and the rest are houses.', x: 'floor area', y: 'price', ax: 'Floor area (m²)', ay: 'Price (£ thousand)', a: 'the flats', b: 'the houses', item: 'homes', ca: [56, 165], cb: [128, 345], sd: [7, 17], dp: [0, 0] },
  { stem: 'A researcher records the mass and the resting heart rate of some dogs. Some are from small breeds and the rest are from large breeds.', x: 'mass', y: 'resting heart rate', ax: 'Mass (kg)', ay: 'Heart rate (beats per minute)', a: 'the small-breed dogs', b: 'the large-breed dogs', item: 'dogs', ca: [7, 122], cb: [36, 84], sd: [1.6, 5], dp: [1, 0] },
  { stem: 'A student records the height and the arm span of some people at a swimming club. Some are young children and the rest are adults.', x: 'height', y: 'arm span', ax: 'Height (cm)', ay: 'Arm span (cm)', a: 'the children', b: 'the adults', item: 'people', ca: [118, 115], cb: [176, 177], sd: [4, 4.2], dp: [0, 0] },
];

const twoGroups = defineTemplate({
  id: 'sm1.4.scatter-diagram-two-groups',
  family: 'sm1.4.correlation',
  title: 'A scatter diagram with two separate groups: why the overall correlation can mislead',
  spec: ['S2.2'],
  chapter: 'SM1.4',
  sections: ['4.1'],
  level: 'AS',
  paper: [3],
  difficulty: 2,
  marks: 4,
  time: 5,
  commands: ['State', 'Explain', 'Comment'],
  tags: ['correlation', 'scatter diagram', 'sections of a population', 'interpretation', 'diagram'],
  generate(r) {
    const g = r.pick(GROUPS);
    const na = r.int(6, 10),
      nb = r.int(6, 10);
    r.require(na !== nb);
    const cluster = (c: Pt, n: number): Pt[] => Array.from({ length: n }, () => [Number((c[0] + g.sd[0] * noise(r)).toFixed(g.dp[0])), Number((c[1] + g.sd[1] * noise(r)).toFixed(g.dp[1]))] as Pt);
    const A = cluster(g.ca, na),
      B = cluster(g.cb, nb);
    const all = r.shuffle([...A, ...B]);
    const keys = new Set(all.map((p) => p.join()));
    const up = g.cb[1] > g.ca[1];
    const rAll = pmcc(xsOf(all), ysOf(all)),
      rA = pmcc(xsOf(A), ysOf(A)),
      rB = pmcc(xsOf(B), ysOf(B));
    // points far enough apart to be counted by eye
    const apart = (p: Pt, q: Pt) => Math.hypot((p[0] - q[0]) / (g.cb[0] - g.ca[0]), (p[1] - q[1]) / Math.abs(g.cb[1] - g.ca[1])) > 0.05;
    r.require(keys.size === all.length && Math.abs(rAll) > 0.86 && Math.abs(rA) < 0.3 && Math.abs(rB) < 0.3 && all.every((p, i) => all.every((q, j) => i >= j || apart(p, q))));
    const rv = Number(rAll.toFixed(2));
    const sgnW = up ? 'positive' : 'negative';
    const left = r.bool();
    const N = ans.exact(num(Q.of(left ? na : nb)));
    const why = r.shuffle([
      md`The two groups are far apart on the diagram, and that gap produces most of the correlation`,
      md`Every point lies very close to one straight line`,
      md`There is strong ${sgnW} correlation within each of the two groups`,
    ]);
    const claim = r.shuffle([
      md`No: the points for ${g.b} show little or no correlation`,
      md`Yes: $r = ${fmtNum(rv)}$ is close to $${up ? '1' : '-1'}$, so it must be true within each group`,
      md`Yes: correlation in the whole sample always applies to every part of it`,
    ]);
    const next = r.shuffle([md`Look at the two groups separately`, md`Remove the points that do not fit the overall pattern`, md`Draw one regression line and use it for both groups`]);
    const at = (o: string[], s: string) => o.findIndex((t) => t.startsWith(s));
    return {
      stem: md`${g.stem} The scatter diagram shows the results for all $${na + nb}$ ${g.item}. The product moment correlation coefficient for all of the points is $r = ${fmtNum(rv)}$.`,
      diagram: { svg: scatterSvg(all, { x: g.ax, y: g.ay }), alt: `Scatter diagram of ${g.y} against ${g.x} with the points in two separate clusters, one at the left and one at the right.` },
      parts: [
        part({ label: 'a', marks: 1, prompt: md`${cap(left ? g.a : g.b)} have the ${left ? 'lower' : 'higher'} values of ${g.x}. How many ${g.item} are in this group?`, answer: N, scheme: [B1(md`$${left ? na : nb}$`)], hints: ['The points form two separate clusters.', `The horizontal axis is ${g.x}.`, `Count the points in the cluster on the ${left ? 'left' : 'right'}.`], solution: [md`There are $${left ? na : nb}$ points in the cluster on the ${left ? 'left' : 'right'}.`] }),
        part({ label: 'b', marks: 1, prompt: md`Which of these best explains why $r$ is close to $${up ? '1' : '-1'}$?`, answer: ans.choice(why, at(why, 'The two')), scheme: [B1('The gap between the two groups')], hints: ['Cover one cluster with your hand. Is there a pattern in the other one?', 'Think about what makes the overall shape go ' + (up ? 'up' : 'down') + ' from left to right.', 'One group is at one end of the diagram and the other group is at the other end.'], solution: [`${why[at(why, 'The two')]}.`] }),
        part({ label: 'c', marks: 1, prompt: md`Someone says: “Among ${g.b}, those with a greater ${g.x} tend to have a ${up ? 'greater' : 'lower'} ${g.y}.” Do the data support this?`, answer: ans.choice(claim, at(claim, 'No')), scheme: [B1('No, with a reason about the correlation within that group')], hints: [`Look only at the cluster for ${g.b}.`, 'Is there a clear pattern inside that cluster?', 'The value of r describes all of the points together, not each group.'], solution: [`${claim[at(claim, 'No')]}.`] }),
        part({ label: 'd', marks: 1, prompt: md`What would be a better way to investigate the relationship between ${g.x} and ${g.y}?`, answer: ans.choice(next, at(next, 'Look')), scheme: [B1('Treat the two groups separately')], hints: ['The sample is made of two different sections of the population.', 'One line or one value of r cannot describe both groups well.', 'Could you split the data?'], solution: ['Look at the two groups separately, because they are distinct sections of the population.'] }),
      ],
      params: { A, B, all, left },
    };
  },
  verify(inst) {
    const { A, B, all, left } = inst.params as { A: Pt[]; B: Pt[]; all: Pt[]; left: boolean };
    // the two clusters do not overlap along the x-axis, so they can be counted
    const gap = Math.min(...xsOf(B)) - Math.max(...xsOf(A));
    expect(gap > 0, 'clear gap between the groups');
    const cut = Math.max(...xsOf(A)) + gap / 2;
    expect(numAt(inst, 0) === all.filter((p) => (left ? p[0] < cut : p[0] > cut)).length, 'count');
    expect(Math.abs(rFromSums(all)) > 0.85 && Math.abs(rFromSums(A)) < 0.35 && Math.abs(rFromSums(B)) < 0.35, 'strong overall, weak within');
  },
});

// ---------------------------------------------------------------- PMCC with and without an unusual point
const outlier = defineTemplate({
  id: 'sm1.4.pmcc-with-and-without-an-outlier',
  family: 'sm1.4.pmcc',
  title: 'Calculate a correlation coefficient with and without an unusual point',
  spec: ['S2.2', 'S5.1'],
  chapter: 'SM1.4',
  sections: ['4.1'],
  level: 'A2',
  paper: [3],
  difficulty: 3,
  marks: 6,
  time: 7,
  commands: ['Calculate', 'Describe', 'Explain'],
  tags: ['correlation', 'PMCC', 'outlier', 'calculator', 'bivariate data', 'diagram'],
  generate(r) {
    const pos = r.bool(0.6);
    const c = r.pick(pos ? POS : NEG);
    const n = r.int(7, 9);
    const pts = pairs(r, n, c.xr, c.yr, r.real(0.06, 0.12, 3), c.dp);
    const i = r.int(0, n - 1);
    // an unusual point: near one end of the x-values with a y-value from the other end
    const span = c.yr[1] - c.yr[0];
    const u = i < n / 2 ? r.real(0.8, 0.98, 2) : r.real(0.02, 0.2, 2);
    r.require(i <= 2 || i >= n - 3);
    const bad: Pt = [pts[i][0], Number((c.yr[0] + u * span).toFixed(c.dp[1]))];
    const all = pts.map((p, k) => (k === i ? bad : p)),
      rest = all.filter((_, k) => k !== i);
    const r1 = pmcc(xsOf(all), ysOf(all)),
      r2 = pmcc(xsOf(rest), ysOf(rest));
    r.require(new Set(xsOf(all)).size === n && ysOf(all).every((y) => y > 0) && Math.abs(r2) > 0.88 && Math.abs(r2) < 0.995 && Math.abs(r1) < 0.7 && Math.abs(r1) > 0.1 && Math.sign(r1) === Math.sign(r2));
    const R1 = r3(r1),
      R2 = r3(r2);
    const effect = r.shuffle([
      md`It makes the correlation look weaker than it is for the other points`,
      md`It makes the correlation look stronger than it is for the other points`,
      md`It has no effect on the correlation coefficient`,
    ]);
    const keep = r.shuffle([
      md`Check whether the values were recorded correctly, and remove the point only if there is a good reason`,
      md`Remove the point, because it lowers the value of $r$`,
      md`Keep the point but change its value so that it fits the pattern`,
    ]);
    const at = (o: string[], s: string) => o.findIndex((t) => t.startsWith(s));
    const tbl = table([['$x$', ...xsOf(all).map((v) => fmtNum(v))], ['$y$', ...ysOf(all).map((v) => fmtNum(v))]]);
    return {
      stem: md`${c.who} records ${c.x}, $x$${c.xUnit ? ` ${c.xUnit}` : ''}, and ${c.y}, $y$${c.yUnit ? ` ${c.yUnit}` : ''}, for $${n}$ ${c.item}:${tbl}The point $\left(${fmtNum(bad[0])}, ${fmtNum(bad[1])}\right)$ is ringed on the scatter diagram because it does not fit the pattern of the others.`,
      diagram: { svg: scatterSvg(all, { x: axis(c.x, c.xUnit), y: axis(c.y, c.yUnit), rings: [i] }), alt: `Scatter diagram of ${n} points. All but one lie close to a line sloping ${pos ? 'up' : 'down'}; the other is ringed and lies well away from it.` },
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find the product moment correlation coefficient for all $${n}$ pairs, to 3 decimal places.`, answer: R1, scheme: [M1('Enters all of the pairs in a calculator'), A1(md`$r = ${answerTex(R1)}$`)], hints: ['Use the two-variable statistics mode on your calculator.', 'Enter each x with its own y, then read off r.', 'Check that you entered every pair, including the ringed one.'], errors: [err('left-out', R2, 'That is the value without the ringed point. Part (a) asks for all of the pairs.', 1)], solution: [md`Entering all $${n}$ pairs in a calculator gives $r = ${answerTex(R1)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the product moment correlation coefficient when the ringed point is left out, to 3 decimal places.`, answer: R2, scheme: [M1(md`Uses the other $${n - 1}$ pairs`), A1(md`$r = ${answerTex(R2)}$`)], hints: ['Delete one row from your calculator data.', md`Leave out $x = ${fmtNum(bad[0])}$ and its $y$-value.`, 'The answer should be much closer to ' + (pos ? '1.' : '−1.')], solution: [md`The other $${n - 1}$ pairs give $r = ${answerTex(R2)}$`] }),
        part({ label: 'c', marks: 1, prompt: 'What effect does the ringed point have?', answer: ans.choice(effect, at(effect, 'It makes the correlation look weaker')), scheme: [B1('Makes the correlation weaker')], hints: ['Compare your two values.', 'Which one is closer to ' + (pos ? '1?' : '−1?'), 'Closer to 1 or −1 means stronger correlation.'], solution: [md`$${fmtDP(r1, 3)}$ is further from $${pos ? '1' : '-1'}$ than $${fmtDP(r2, 3)}$, so the ringed point makes the correlation look weaker.`] }),
        part({ label: 'd', marks: 1, prompt: 'What should be done about the ringed point before the data are used?', answer: ans.choice(keep, at(keep, 'Check')), scheme: [B1('Checks whether it is an error; removes it only with a reason')], hints: ['An unusual value might be a mistake, or it might be genuine.', 'Wanting a better value of r is not a good reason to remove data.', 'What could you check first?'], solution: ['Check whether the values were recorded correctly. Remove the point only if there is a good reason, such as a recording error.'] }),
      ],
      params: { all, i },
    };
  },
  verify(inst) {
    const { all, i } = inst.params as { all: Pt[]; i: number };
    expectClose(numAt(inst, 0), rFromSums(all), 'r for all of the data', 1e-9);
    expectClose(numAt(inst, 1), rFromSums(all.filter((_, k) => k !== i)), 'r without the ringed point', 1e-9);
    expect(Math.abs(numAt(inst, 0)) < Math.abs(numAt(inst, 1)), 'the point weakens the correlation');
  },
});

// ---------------------------------------------------------------- PMCC from summary statistics
const summary = defineTemplate({
  id: 'sm1.4.pmcc-from-summary-statistics',
  family: 'sm1.4.pmcc',
  title: 'Find a correlation coefficient from totals, and what happens when the units change',
  spec: ['S2.2', 'S2.3', 'S5.1'],
  chapter: 'SM1.4',
  sections: ['4.1'],
  level: 'A2',
  paper: [3],
  difficulty: 3,
  marks: 8,
  time: 9,
  commands: ['Find', 'Interpret', 'State'],
  tags: ['correlation', 'PMCC', 'summary statistics', 'coding', 'units'],
  generate(r) {
    const pos = r.bool(0.6);
    const c = r.pick((pos ? POS : NEG).filter((q) => q.dp[0] === 0));
    const n = r.int(8, 12);
    const pts = pairs(r, n, c.xr, c.yr, r.real(0.1, 0.45, 3), c.dp);
    const S = { x: 0, y: 0, xx: 0, xy: 0 };
    for (const [x, y] of pts) {
      S.x += x;
      S.y += y;
      S.xx += x * x;
      S.xy += x * y;
    }
    const round = (v: number, dp: number) => Number(v.toFixed(dp));
    S.y = round(S.y, c.dp[1]);
    S.xy = round(S.xy, c.dp[1]);
    const Sxx = S.xx - (S.x * S.x) / n,
      Sxy = S.xy - (S.x * S.y) / n;
    const my = S.y / n;
    const Syy = round(
      pts.reduce((s, p) => s + (p[1] - my) ** 2, 0),
      c.dp[1] + 2,
    );
    const rv = Sxy / Math.sqrt(Sxx * Syy);
    const a = Math.abs(rv);
    r.require(Math.sign(rv) === (pos ? 1 : -1) && a < 0.985 && (a > 0.78 || (a > 0.45 && a < 0.62)) && pts.every((p) => p[1] > 0));
    const XX = ans.num(Sxx, { sf: 3 }, { exactAllowed: true }),
      XY = ans.num(Sxy, { sf: 3 }, { exactAllowed: true }),
      R = ans.num(rv, { sf: 3 });
    const size = a > 0.7 ? 'strong' : 'moderate',
      sign = pos ? 'positive' : 'negative';
    const says = [`Strong positive correlation`, `Moderate positive correlation`, `Moderate negative correlation`, `Strong negative correlation`];
    const conv: Record<string, [string, string]> = { '°C': ['degrees Fahrenheit', 'F = 1.8C + 32'], cm: ['millimetres', 'multiply by 10'], km: ['miles', 'divide by 1.609'], mm: ['centimetres', 'divide by 10'], years: ['months', 'multiply by 12'], m: ['kilometres', 'divide by 1000'], kg: ['grams', 'multiply by 1000'] };
    const [to, how] = conv[c.xUnit];
    const change = r.shuffle([
      md`It stays the same, because $r$ does not depend on the units used`,
      md`It changes, because the values of $x$ are different`,
      md`It changes sign, because the line has a different gradient`,
    ]);
    const keep = change.findIndex((t) => t.startsWith('It stays'));
    const mul = (v: number) => fmtNum(v, 10);
    return {
      stem: md`${c.who} records ${c.x}, $x$ ${c.xUnit}, and ${c.y}, $y$${c.yUnit ? ` ${c.yUnit}` : ''}, for $${n}$ ${c.item}. The results are summarised by $\sum x = ${mul(S.x)}$, $\;\sum y = ${mul(S.y)}$, $\;\sum x^{2} = ${mul(S.xx)}$, $\;\sum xy = ${mul(S.xy)}$ and $\mathrm{S}_{yy} = ${mul(Syy)}$. You may use $\mathrm{S}_{xx} = \sum x^{2} - \dfrac{\left(\sum x\right)^{2}}{n}$, $\;\mathrm{S}_{xy} = \sum xy - \dfrac{\sum x\sum y}{n}$ and $r = \dfrac{\mathrm{S}_{xy}}{\sqrt{\mathrm{S}_{xx}\mathrm{S}_{yy}}}$.`,
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find $\mathrm{S}_{xx}$.`, answer: XX, scheme: [M1(md`$${mul(S.xx)} - \dfrac{${mul(S.x)}^{2}}{${n}}$`), A1(md`$${answerTex(XX)}$`)], hints: [md`Use the formula for $\mathrm{S}_{xx}$ with $n = ${n}$.`, md`$\left(\sum x\right)^{2}$ means add first, then square: $${mul(S.x)}^{2}$.`, md`$${mul(S.xx)} - \dfrac{${mul(S.x)}^{2}}{${n}}$`], solution: [md`$\mathrm{S}_{xx} = ${mul(S.xx)} - \dfrac{${mul(S.x)}^{2}}{${n}}$, which is $${fmtSF(Sxx, 6)}$`, md`$\mathrm{S}_{xx} = ${answerTex(XX)}$ (3 s.f.)`] }),
        part({ label: 'b', marks: 2, prompt: md`Find $\mathrm{S}_{xy}$.`, answer: XY, scheme: [M1(md`$${mul(S.xy)} - \dfrac{${mul(S.x)} \times ${mul(S.y)}}{${n}}$`), A1(md`$${answerTex(XY)}$`)], hints: [md`Use the formula for $\mathrm{S}_{xy}$.`, md`$${mul(S.xy)} - \dfrac{${mul(S.x)} \times ${mul(S.y)}}{${n}}$`, pos ? 'It should be positive here.' : 'It can be negative.'], solution: [md`$\mathrm{S}_{xy} = ${mul(S.xy)} - \dfrac{${mul(S.x)} \times ${mul(S.y)}}{${n}}$, which is $${fmtSF(Sxy, 6)}$`, md`$\mathrm{S}_{xy} = ${answerTex(XY)}$ (3 s.f.)`] }),
        part({ label: 'c', marks: 2, prompt: md`Find the product moment correlation coefficient between $x$ and $y$.`, answer: R, scheme: [M1(md`$r = \dfrac{\mathrm{S}_{xy}}{\sqrt{\mathrm{S}_{xx}\mathrm{S}_{yy}}}$ with their values`), A1(md`$r = ${answerTex(R)}$`)], hints: [md`Put your values into the formula for $r$. Use the unrounded ones.`, md`$\sqrt{\mathrm{S}_{xx}\mathrm{S}_{yy}}$ is $${fmtSF(Math.sqrt(Sxx * Syy), 5)}$`, 'Your answer must be between −1 and 1.'], solution: [md`$r = \dfrac{${fmtSF(Sxy, 6)}}{\sqrt{${fmtSF(Sxx, 6)} \times ${mul(Syy)}}}$`, md`$r = ${answerTex(R)}$`] }),
        part({ label: 'd', marks: 1, prompt: 'Describe the correlation.', answer: ans.choice(says, says.indexOf(`${cap(size)} ${sign} correlation`)), scheme: [B1(`${cap(size)} ${sign}`)], hints: ['The sign of r gives the direction.', 'The closer r is to 1 or −1, the stronger the correlation.', md`$r = ${fmtSF(rv, 3)}$`], solution: [md`$r = ${fmtSF(rv, 3)}$ shows ${size} ${sign} correlation.`] }),
        part({ label: 'e', marks: 1, prompt: md`The values of $x$ are changed to ${to} (${how}). What happens to the correlation coefficient?`, answer: ans.choice(change, keep), scheme: [B1('No change')], hints: ['Think about the pattern of points on a scatter diagram.', 'Changing the units only changes the numbers along the axis.', 'A linear change of scale with a positive multiplier does not change r.'], solution: ['It stays the same: changing the units is a linear coding, which does not change how close the points are to a straight line.'] }),
      ],
      params: { pts, Syy },
    };
  },
  verify(inst) {
    const { pts, Syy } = inst.params as { pts: Pt[]; Syy: number };
    const mx = xsOf(pts).reduce((s, v) => s + v, 0) / pts.length,
      my = ysOf(pts).reduce((s, v) => s + v, 0) / pts.length;
    expectClose(numAt(inst, 0), pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0), 'Sxx from deviations', 1e-9);
    expectClose(numAt(inst, 1), pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0), 'Sxy from deviations', 1e-9);
    expect(Math.abs(Syy - pts.reduce((s, p) => s + (p[1] - my) ** 2, 0)) < 0.0051, 'Syy');
    expect(Math.abs(numAt(inst, 2) - pmcc(xsOf(pts), ysOf(pts))) < 1e-4, 'r from the raw data');
  },
});

// ---------------------------------------------------------------- PMCC and coding
const coding = defineTemplate({
  id: 'sm1.4.pmcc-and-coding',
  family: 'sm1.4.pmcc',
  title: 'Code a set of bivariate data, find r for the coded data and write down r for the original data',
  spec: ['S2.2', 'S2.3', 'S5.1'],
  chapter: 'SM1.4',
  sections: ['4.1'],
  level: 'A2',
  paper: [3],
  difficulty: 3,
  marks: 6,
  time: 7,
  commands: ['Find', 'Write down', 'Explain'],
  tags: ['correlation', 'PMCC', 'coding', 'bivariate data', 'calculator'],
  generate(r) {
    const n = r.int(6, 8);
    const CODE = [
      { x: 'the pressure, $x$ hPa,', y: 'the rainfall, $y$ mm,', who: 'A weather station records', a: r.pick([980, 990, 1000]), b: r.pick([2, 5]), c: 0, d: r.pick([0.1, 0.2]), u: [2, 12] as [number, number], v: [70, 4] as [number, number] },
      { x: 'the income, $x$ pounds per year,', y: 'the spending on holidays, $y$ pounds per year,', who: 'A survey records', a: r.pick([20000, 25000]), b: r.pick([500, 1000]), c: r.pick([200, 400]), d: r.pick([20, 50]), u: [2, 30] as [number, number], v: [3, 40] as [number, number] },
      { x: 'the year, $x$,', y: 'the population, $y$, of a village', who: 'A historian records', a: r.pick([1950, 1960, 1980]), b: r.pick([5, 2]), c: r.pick([1200, 2000]), d: r.pick([10, 20]), u: [0, 9] as [number, number], v: [4, 60] as [number, number] },
      { x: 'the depth below the surface, $x$ m,', y: 'the temperature of the sea, $y$ °C,', who: 'A diver records', a: 0, b: r.pick([2, 5]), c: 5, d: r.pick([0.1, 0.2]), u: [1, 12] as [number, number], v: [49, 10] as [number, number] },
    ];
    const c = r.pick(CODE);
    const pts = pairs(r, n, c.u, c.v, r.real(0.06, 0.28, 3));
    const us = xsOf(pts),
      vs = ysOf(pts);
    r.require(new Set(us).size === n && vs.every((v) => v >= 1));
    const rv = pmcc(us, vs);
    r.require(Math.abs(rv) > 0.6 && Math.abs(rv) < 0.99);
    const tidy = (v: number) => Number(v.toFixed(4));
    const X = us.map((u) => tidy(c.a + c.b * u)),
      Y = vs.map((v) => tidy(c.c + c.d * v));
    const k = r.int(1, n - 1);
    const minus = (v: string, t: number) => (t === 0 ? v : `${v} - ${t}`);
    const uT = `\\dfrac{${minus('x', c.a)}}{${c.b}}`,
      vT = `\\dfrac{${minus('y', c.c)}}{${fmtNum(c.d)}}`;
    const V = ans.exact(num(Q.of(vs[k])));
    const R = r3(rv),
      R2 = r3(rv),
      R3 = r3(-rv);
    const K = r.pick([50, 100, 200]);
    const tbl = table([['$x$', ...X.map((v) => fmtNum(v, 8))], ['$y$', ...Y.map((v) => fmtNum(v, 8))], ['$u$', ...us.map((v) => fmtNum(v))], ['$v$', ...vs.map((v, i) => (i === k ? '$p$' : fmtNum(v)))]]);
    return {
      stem: md`${c.who} ${c.x} and ${c.y} on $${n}$ occasions. The data are coded using $u = ${uT}$ and $v = ${vT}$:${tbl}`,
      parts: [
        part({ label: 'a', marks: 1, prompt: md`Find the missing value, $p$.`, answer: V, scheme: [B1(md`$p = ${vs[k]}$`)], hints: [md`Use the coding for $v$.`, md`The value of $y$ in that column is $${fmtNum(Y[k], 8)}$.`, c.c === 0 ? md`$${fmtNum(Y[k], 8)} \div ${fmtNum(c.d)}$` : md`Subtract $${c.c}$ first, then divide by $${fmtNum(c.d)}$.`], solution: [md`$p = \dfrac{${minus(fmtNum(Y[k], 8), c.c)}}{${fmtNum(c.d)}} = ${answerTex(V)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the product moment correlation coefficient between $u$ and $v$, to 3 decimal places.`, answer: R, scheme: [M1('Enters the coded pairs in a calculator'), A1(md`$${answerTex(R)}$`)], hints: ['Use the two-variable statistics mode on your calculator.', md`Enter the $u$ values with their $v$ values, including $p = ${vs[k]}$.`, 'Read off r.'], solution: [md`Entering the $${n}$ coded pairs in a calculator gives $${answerTex(R)}$`] }),
        part({ label: 'c', marks: 1, prompt: md`Write down the product moment correlation coefficient between $x$ and $y$.`, answer: R2, scheme: [B1(md`$${answerTex(R2)}$ (the same value)`)], hints: ['Does a linear coding change how close the points are to a straight line?', md`Both codings divide by a positive number.`, 'You do not need to calculate anything.'], solution: [md`A linear coding that divides by a positive number does not change $r$, so it is also $${answerTex(R2)}$`] }),
        part({ label: 'd', marks: 2, prompt: md`A student uses the variable $w = ${K} - v$ instead of $v$. Find the product moment correlation coefficient between $u$ and $w$, to 3 decimal places.`, answer: R3, scheme: [M1('Recognises that multiplying by −1 reverses the direction'), A1(md`$${answerTex(R3)}$`)], hints: [md`When $v$ goes up, what happens to $w$?`, 'The points are just as close to a line, but the slope is reversed.', md`The size of $r$ stays the same and its sign changes.`], errors: [err('no-sign-change', R, md`$w = ${K} - v$ goes down when $v$ goes up, so the correlation changes direction.`, 1)], solution: [md`$w$ decreases when $v$ increases, so the correlation is equally strong but in the other direction`, md`The coefficient is $${answerTex(R3)}$`] }),
      ],
      params: { X, Y, us, vs, k, K, a: c.a, b: c.b, c: c.c, d: c.d },
    };
  },
  verify(inst) {
    const { X, Y, us, vs, k, K, a, b, c, d } = inst.params as { X: number[]; Y: number[]; us: number[]; vs: number[]; k: number; K: number; a: number; b: number; c: number; d: number };
    X.forEach((x, i) => expectClose((x - a) / b + 10, us[i] + 10, 'u'));
    Y.forEach((y, i) => expectClose((y - c) / d + 10, vs[i] + 10, 'v', 1e-6));
    expectClose(numAt(inst, 0), (Y[k] - c) / d, 'p', 1e-6);
    const zip = (p: number[], q: number[]) => p.map((v, i) => [v, q[i]] as Pt);
    expectClose(numAt(inst, 1), rFromSums(zip(us, vs)), 'r for u and v', 1e-9);
    expectClose(numAt(inst, 2), pmcc(X, Y), 'r for x and y', 1e-6);
    expectClose(numAt(inst, 3), pmcc(us, vs.map((v) => K - v)), 'r for u and w', 1e-9);
  },
});

// ---------------------------------------------------------------- 4.2 regression line in coded variables
const decode = defineTemplate({
  id: 'sm1.4.decode-a-regression-line',
  family: 'sm1.4.regression',
  title: 'Change a regression line in coded variables back to the original variables and interpret it',
  spec: ['S2.2', 'S2.3'],
  chapter: 'SM1.4',
  sections: ['4.2'],
  level: 'AS',
  paper: [3],
  difficulty: 4,
  marks: 8,
  time: 10,
  commands: ['Estimate', 'Find', 'Interpret'],
  tags: ['regression', 'coding', 'prediction', 'interpretation'],
  generate(r) {
    const C = r.pick([
      { x: 'the engine size, $x$ cm³,', y: 'the price, $y$ pounds,', of: 'cars', a: 1000, b: 100, d: 1000, p: [5, 14], q: [0.4, 1.6], u: [2, 16], per: 'For each extra cm³ of engine size, the price increases by about', un: 'pounds', wrong: 'For each extra pound of price, the engine size increases by about', wu: 'cm³' },
      { x: 'the floor area, $x$ m²,', y: 'the monthly rent, $y$ pounds,', of: 'flats', a: 30, b: 5, d: 50, p: [8, 14], q: [0.5, 1.8], u: [1, 14], per: 'For each extra square metre of floor area, the monthly rent increases by about', un: 'pounds', wrong: 'For each extra pound of rent, the floor area increases by about', wu: 'square metres' },
      { x: 'the height, $x$ m, above sea level', y: 'the number of plant species, $y$,', of: 'sites', a: 200, b: 50, d: 10, p: [18, 30], q: [-1.4, -0.5], u: [1, 11], per: 'For each extra metre above sea level, the number of plant species decreases by about', un: '', wrong: 'For each extra plant species, the height above sea level decreases by about', wu: 'metres' },
      { x: 'the mass, $x$ g,', y: 'the cost of postage, $y$ pence,', of: 'parcels', a: 500, b: 100, d: 10, p: [28, 45], q: [1.2, 4.5], u: [1, 15], per: 'For each extra gram of mass, the cost of postage increases by about', un: 'pence', wrong: 'For each extra penny of postage, the mass increases by about', wu: 'grams' },
    ]);
    const p = r.real(C.p[0], C.p[1], 1),
      q = r.real(Math.min(...C.q), Math.max(...C.q), 2);
    const u0 = r.int(C.u[0] + 1, C.u[1] - 1) + r.pick([0, 0.5]);
    const X0 = C.a + C.b * u0;
    r.require(Math.abs(q) >= 0.4 && q * 100 % 10 !== 0);
    const Pq = Q.from(p),
      Qq = Q.from(q);
    // v = y/d, u = (x − a)/b, v = p + qu  ⇒  y = d(p − qa/b) + (dq/b)x
    const grad = Qq.mul(C.d).div(C.b),
      icpt = Pq.mul(C.d).sub(grad.mul(C.a));
    r.require(!icpt.isZero && Math.abs(icpt.value) > 1);
    const y0 = icpt.add(grad.mul(Q.from(X0)));
    const op = q < 0 ? '-' : '+',
      aq = fmtNum(Math.abs(q));
    const Y0 = ans.num(y0.value, { sf: 3 }, { exactAllowed: true });
    const n = (v: number) => fmtNum(v, 8);
    const E: EquationSpec = ans.eq(ex('y'), ex(`${n(icpt.value)} ${grad.sign < 0 ? '-' : '+'} ${n(Math.abs(grad.value))}x`), ['x', 'y']);
    const g = n(Math.abs(grad.value));
    const mean = r.shuffle([md`${C.per} $${g}$${C.un ? ` ${C.un}` : ''}`, md`${C.wrong} $${g}$ ${C.wu}`, md`The value of $y$ is $${g}$ when $x = 0$`]);
    const right = mean.findIndex((t) => t.startsWith(C.per));
    const codeT = `\\dfrac{x - ${C.a}}{${C.b}}`,
      vT = `\\dfrac{y}{${C.d}}`;
    return {
      stem: md`Data are collected on ${C.x} and ${C.y} of some ${C.of}. The data are coded using $u = ${codeT}$ and $v = ${vT}$. The values of $u$ range from $${C.u[0]}$ to $${C.u[1]}$, and the regression line of $v$ on $u$ is $v = ${fmtNum(p)} ${op} ${aq}u$.`,
      parts: [
        part({ label: 'a', marks: 4, prompt: md`Estimate the value of $y$ when $x = ${fmtNum(X0)}$, giving your answer to 3 significant figures.`, answer: Y0, scheme: [M1(md`Uses the coding: $u = \dfrac{${fmtNum(X0)} - ${C.a}}{${C.b}}$`), A1(md`$u = ${fmtNum(u0)}$`), dM1(md`Substitutes into the line to find $v$, then multiplies by $${C.d}$`), A1(md`$y = ${answerTex(Y0)}$`)], hints: [md`Change $x = ${fmtNum(X0)}$ into a value of $u$ first.`, md`$u = ${fmtNum(u0)}$. Use the regression line to find $v$.`, md`Then undo the coding: $y = ${C.d}v$.`], errors: [err('not-decoded', ans.num(y0.value / C.d, { sf: 3 }), md`That is $v$. Undo the coding to find $y$.`, 2)], solution: [md`$u = \dfrac{${fmtNum(X0)} - ${C.a}}{${C.b}} = ${fmtNum(u0)}$`, md`$v = ${fmtNum(p)} ${op} ${aq} \times ${fmtNum(u0)} = ${n(p + q * u0)}$`, md`$y = ${C.d}v$, so $y = ${answerTex(Y0)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`Find the equation of the regression line of $y$ on $x$ in the form $y = a + bx$.`, answer: E, scheme: [M1(md`Substitutes both codings into the line: $\dfrac{y}{${C.d}} = ${fmtNum(p)} ${op} ${aq}\left(${codeT}\right)$`), M1(md`Multiplies by $${C.d}$ and expands`), A1(md`$${answerTex(E)}$`)], hints: [md`Replace $v$ with $${vT}$ and $u$ with $${codeT}$.`, md`Multiply every term by $${C.d}$.`, md`Expand the bracket and collect the constant terms.`], solution: [md`$\dfrac{y}{${C.d}} = ${fmtNum(p)} ${op} ${aq}\left(${codeT}\right)$`, md`$y = ${n(p * C.d)} ${op} ${g}(x - ${C.a})$`, md`$${answerTex(E)}$`] }),
        part({ label: 'c', marks: 1, prompt: md`Interpret the gradient of your line in context.`, answer: ans.choice(mean, right), scheme: [B1('Change in the response variable for each extra unit of the explanatory variable, in context')], hints: [md`The gradient is the change in $y$ for each increase of $1$ in $x$.`, md`Say what $x$ and $y$ stand for.`, md`$y$ changes by $${n(grad.value)}$ when $x$ goes up by $1$.`], solution: [md`${mean[right]}.`] }),
      ],
      params: { p, q, a: C.a, b: C.b, d: C.d, X0 },
    };
  },
  verify(inst) {
    const { p, q, a, b, d, X0 } = inst.params as Record<string, number>;
    const line = (x: number) => d * (p + (q * (x - a)) / b);
    expectClose(numAt(inst, 0), line(X0), 'estimate through the coding');
    const E = inst.parts[1].answer as EquationSpec;
    for (const x of [0, a, X0, 3 * a]) expectClose(evaluate(E.rhs, { x }) + 1e5, line(x) + 1e5, 'decoded line', 1e-9);
  },
});

const templates: Template[] = [match, twoGroups, outlier, summary, coding, decode];
export default templates;
