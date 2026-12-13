/** Statistics Year 2, Chapter 1 — more regression and correlation: limits of a regression line, critical regions, sample size, and choosing a model. */
import { Q } from '../../../engine/core/rational';
import { dec, evaluate, neg, num, sym } from '../../../engine/core/expr';
import { lgamma, pmcc, pmccCritical } from '../../../engine/stats/distributions';
import { expect, expectClose, integrate } from '../../../engine/core/numeric';
import { fmtDP, fmtNum, fmtSF } from '../../../engine/core/format';
import { answerTex } from '../../../engine/marking/mark';
import type { ChoiceSpec, ExactSpec, HypothesisSpec, IntervalSpec, NumericSpec } from '../../../engine/marking/types';
import { A1, B1, M1, ans, defineTemplate, dM1, err, iv, md, part, table } from '../../../engine/templates/helpers';
import type { Instance, Template } from '../../../engine/templates/types';
import { noise, pairs, rFromSums, scatterSvg, type Pt } from '../shared/scatter';
import { pct } from '../shared/stats';

const numAt = (i: Instance, k: number) => {
  const a = i.parts[k].answer as ExactSpec | NumericSpec;
  return a.type === 'exact' ? evaluate(a.value) : a.value;
};
const xsOf = (p: readonly Pt[]) => p.map((q) => q[0]),
  ysOf = (p: readonly Pt[]) => p.map((q) => q[1]);
/** P(R > c) for a sample of n pairs when ρ = 0, from the density of r (a check on the critical values, which come from Student's t) */
function tailOfR(n: number, c: number): number {
  const b = (n - 2) / 2;
  const lB = lgamma(0.5) + lgamma(b) - lgamma(0.5 + b);
  return integrate((r) => Math.exp(((n - 4) / 2) * Math.log(1 - r * r) - lB), c, 1 - 1e-12, 1e-12);
}
const startsWith = (o: string[], s: string) => o.findIndex((t) => t.startsWith(s));

interface Ctx {
  who: string;
  x: string;
  y: string;
  xu: string;
  yu: string;
  xr: [number, number];
  yr: [number, number];
  dp: [number, number];
  item: string;
  /** short axis labels */
  ax: string;
  ay: string;
}
const CTX: Ctx[] = [
  { who: 'A researcher', x: 'the time spent outdoors each day', y: 'the hours of sleep that night', xu: 'hours', yu: 'hours', xr: [0.5, 5], yr: [6.2, 8.8], dp: [1, 1], item: 'adults', ax: 'Time outdoors (hours)', ay: 'Sleep (hours)' },
  { who: 'A coach', x: 'the distance run in training each week', y: 'the time taken to run 5 km', xu: 'km', yu: 'minutes', xr: [8, 60], yr: [29, 19], dp: [0, 1], item: 'runners', ax: 'Distance each week (km)', ay: 'Time for 5 km (minutes)' },
  { who: 'An engineer', x: 'the age of a battery', y: 'its running time when full', xu: 'months', yu: 'hours', xr: [2, 48], yr: [12, 5], dp: [0, 1], item: 'batteries', ax: 'Age (months)', ay: 'Running time (hours)' },
  { who: 'A gardener', x: 'the amount of plant food used', y: 'the height of a plant', xu: 'g', yu: 'cm', xr: [5, 40], yr: [22, 58], dp: [0, 0], item: 'plants', ax: 'Plant food (g)', ay: 'Height (cm)' },
  { who: 'A librarian', x: 'the number of pages in a book', y: 'the number of days it is borrowed for', xu: '', yu: '', xr: [120, 640], yr: [6, 21], dp: [0, 0], item: 'books', ax: 'Number of pages', ay: 'Days borrowed' },
  { who: 'A shop manager', x: 'the number of staff working', y: 'the mean time that customers wait', xu: '', yu: 'minutes', xr: [2, 14], yr: [9, 2], dp: [0, 1], item: 'days', ax: 'Number of staff', ay: 'Mean wait (minutes)' },
];

// ---------------------------------------------------------------- what a regression line can and cannot be used for
const useLine = defineTemplate({
  id: 'sm2.1.regression-line-use-and-misuse',
  family: 'sm2.1.regression',
  title: 'Use a regression line, and spot when it should not be used (extrapolation, and predicting x from y)',
  spec: ['S2.2'],
  chapter: 'SM2.1',
  sections: ['1.1'],
  level: 'A2',
  paper: [3],
  difficulty: 2,
  marks: 6,
  time: 7,
  commands: ['Estimate', 'Explain', 'Comment'],
  tags: ['regression', 'interpolation', 'extrapolation', 'explanatory variable'],
  generate(r) {
    // falling lines, so that the line eventually gives an impossible value
    const C = r.pick([
      { who: 'A car dealer', x: 'the age, $x$ years,', y: 'the value, $y$ pounds,', of: 'cars of one model', xs: 'age', ys: 'value', lo: 1, hi: 9, a: [14500, 19000], b: [1300, 1750], ra: 100, rb: 10, yU: ' pounds', bad: 'a value below zero', step: 1 },
      { who: 'A scientist', x: 'the time, $x$ hours,', y: 'the amount of a drug in the blood, $y$ mg,', of: 'patients', xs: 'time', ys: 'amount', lo: 1, hi: 8, a: [78, 105], b: [8.2, 11], ra: 1, rb: 0.1, yU: ' mg', bad: 'a negative amount', step: 0.5 },
      { who: 'An engineer', x: 'the age, $x$ months,', y: 'the running time, $y$ minutes,', of: 'phone batteries', xs: 'age', ys: 'running time', lo: 3, hi: 36, a: [620, 800], b: [13, 18], ra: 10, rb: 0.1, yU: ' minutes', bad: 'a negative running time', step: 1 },
      { who: 'A geographer', x: 'the distance from the city centre, $x$ km,', y: 'the population density, $y$ people per km²,', of: 'areas', xs: 'distance', ys: 'population density', lo: 1, hi: 15, a: [6800, 9000], b: [420, 560], ra: 100, rb: 10, yU: ' people per km²', bad: 'a negative number of people', step: 0.5 },
    ]);
    const round = (v: number, s: number) => Number((Math.round(v / s) * s).toFixed(4));
    const a = round(r.real(C.a[0], C.a[1], 2), C.ra),
      b = round(r.real(C.b[0], C.b[1], 2), C.rb);
    const xIn = round(r.real(C.lo + 1, C.hi - 1, 2), C.step);
    const zero = a / b;
    const xOut = Math.ceil(zero) + r.int(1, Math.max(2, Math.round(zero / 4)));
    r.require(a - b * C.hi > 0.05 * a && xOut > C.hi + 1 && a - b * xOut < 0);
    const rv = -Number(r.real(0.86, 0.97, 2).toFixed(2));
    const y1 = a - b * xIn,
      y2 = a - b * xOut;
    const Y1 = ans.num(y1, { sf: 3 }, { exactAllowed: true }),
      Y2 = ans.num(y2, { sf: 3 }, { exactAllowed: true });
    const ok = r.shuffle([
      md`Yes: $${fmtNum(xIn)}$ is inside the range of the data, and the correlation is strong`,
      md`No: $${fmtNum(xIn)}$ is not one of the values in the data`,
      md`Yes: a regression line is reliable for every value of $x$`,
    ]);
    const bad = r.shuffle([
      md`The line gives ${C.bad}, which is impossible: $${xOut}$ is far outside the range of the data, where the pattern may not continue`,
      md`The line was used the wrong way round: it should have been solved to find $x$`,
      md`The correlation is negative, so the line cannot be used for any prediction`,
    ]);
    const back = r.shuffle([
      md`The line of $y$ on $x$ is for estimating $y$ from a value of $x$, not for estimating $x$ from a value of $y$`,
      md`The value of $y$ must be substituted for $x$ instead`,
      md`Nothing is wrong: the line can be used in either direction`,
    ]);
    const c1 = ok.findIndex((t) => t.includes('inside the range')),
      c2 = startsWith(bad, 'The line gives'),
      c3 = startsWith(back, 'The line of');
    const line = `y = ${fmtNum(a)} - ${fmtNum(b)}x`;
    return {
      stem: md`${C.who} records ${C.x} and ${C.y} for some ${C.of}. The values of $x$ are between $${C.lo}$ and $${C.hi}$. The regression line of $y$ on $x$ is $${line}$, and the product moment correlation coefficient is $${fmtNum(rv)}$.`,
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Use the regression line to estimate the value of $y$ when $x = ${fmtNum(xIn)}$.`, answer: Y1, scheme: [M1(md`Substitutes $x = ${fmtNum(xIn)}$`), A1(md`$${answerTex(Y1)}$`)], hints: [md`Substitute the value of $x$ into the line.`, md`$y = ${fmtNum(a)} - ${fmtNum(b)} \times ${fmtNum(xIn)}$`, 'Multiply before you subtract.'], solution: [md`$y = ${fmtNum(a)} - ${fmtNum(b)} \times ${fmtNum(xIn)} = ${answerTex(Y1)}$`] }),
        part({ label: 'b', marks: 1, prompt: md`Is your estimate in part (a) likely to be reliable?`, answer: ans.choice(ok, c1), scheme: [B1('Reliable, because it is interpolation')], hints: [md`The values of $x$ in the data run from $${C.lo}$ to $${C.hi}$.`, 'Estimating inside this range is interpolation.', md`The value of $r$ tells you how close the points are to the line.`], solution: [`${ok[c1]}.`] }),
        part({ label: 'c', marks: 1, prompt: md`Find the value of $y$ that the line gives when $x = ${xOut}$.`, answer: Y2, scheme: [B1(md`$${answerTex(Y2)}$`)], hints: [md`Substitute $x = ${xOut}$.`, md`$y = ${fmtNum(a)} - ${fmtNum(b)} \times ${xOut}$`, 'The answer may look strange. Part (d) asks about that.'], solution: [md`$y = ${fmtNum(a)} - ${fmtNum(b)} \times ${xOut} = ${answerTex(Y2)}$`] }),
        part({ label: 'd', marks: 1, prompt: 'Comment on your answer to part (c).', answer: ans.choice(bad, c2), scheme: [B1('Extrapolation, with the impossible value noted')], hints: [`Is the answer possible for ${C.ys === 'amount' ? 'an amount' : `a ${C.ys}`}?`, md`Compare $${xOut}$ with the values of $x$ in the data.`, 'Estimating outside the range of the data is extrapolation.'], solution: [`${bad[c2]}.`] }),
        part({ label: 'e', marks: 1, prompt: md`Someone puts a value of $y$ into the line and solves to estimate $x$. What is wrong with this?`, answer: ans.choice(back, c3), scheme: [B1(md`The line of $y$ on $x$ should not be used to predict $x$`)], hints: ['Which variable is the explanatory variable here?', md`The line was found by making the errors in $y$ as small as possible.`, md`It is called the regression line of $y$ on $x$.`], solution: [`${back[c3]}.`] }),
      ],
      params: { a, b, xIn, xOut, lo: C.lo, hi: C.hi },
    };
  },
  verify(inst) {
    const { a, b, xIn, xOut, lo, hi } = inst.params as Record<string, number>;
    expectClose(numAt(inst, 0) + b * xIn, a, 'estimate');
    expectClose(numAt(inst, 2) + b * xOut, a, 'extrapolated value');
    expect(xIn > lo && xIn < hi && numAt(inst, 0) > 0, 'sensible inside the data');
    expect(xOut > hi && numAt(inst, 2) < 0, 'impossible outside the data');
  },
});

// ---------------------------------------------------------------- calculate r, then test
const calcTest = defineTemplate({
  id: 'sm2.1.pmcc-from-data-then-test',
  family: 'sm2.1.pmcc-test',
  title: 'Find r from a table of data, then test for positive or negative correlation',
  spec: ['S5.1', 'S2.2'],
  chapter: 'SM2.1',
  sections: ['1.2', '1.3'],
  level: 'A2',
  paper: [3],
  difficulty: 4,
  marks: 7,
  time: 9,
  commands: ['Calculate', 'Test', 'Explain'],
  tags: ['hypothesis test', 'correlation', 'PMCC', 'calculator', 'critical value', 'diagram'],
  generate(r) {
    const c = r.pick(CTX);
    const n = r.int(7, 10);
    const pts = pairs(r, n, c.xr, c.yr, r.real(0.12, 0.6, 3), c.dp);
    const rv = pmcc(xsOf(pts), ysOf(pts));
    const pos = c.yr[1] > c.yr[0];
    const alpha = r.pick([0.01, 0.025, 0.05]);
    const cv = pmccCritical(n, alpha);
    r.require(new Set(xsOf(pts)).size === n && ysOf(pts).every((y) => y > 0.4 * Math.min(...c.yr)) && Math.sign(rv) === (pos ? 1 : -1) && Math.abs(rv) > 0.3 && Math.abs(rv) < 0.985 && Math.abs(Math.abs(rv) - cv) > 0.015);
    const reject = Math.abs(rv) > cv;
    const R = ans.num(rv, { sf: 3 });
    const lvl = pct(alpha),
      word = pos ? 'positive' : 'negative',
      s = pos ? '' : '-';
    const yes = md`There is evidence at the $${lvl}$ level of ${word} correlation between ${c.x} and ${c.y}.`,
      no = md`There is not enough evidence at the $${lvl}$ level of ${word} correlation between ${c.x} and ${c.y}.`,
      cause = md`This proves that ${c.x} is what causes ${c.y} to ${pos ? 'increase' : 'decrease'}.`;
    const opts = r.shuffle([yes, no, cause]);
    const H: HypothesisSpec = ans.hyp({ param: 'rho', h0: 0, h1: pos ? '>' : '<', stat: { label: 'Critical value', spec: ans.num(cv, { dp: 4 }, { alts: [-cv] }) }, reject, conclusions: opts, correctConclusion: opts.indexOf(reject ? yes : no), marks: { hyp: 1, stat: 1, decision: 1, conclusion: 1 } });
    const why = r.shuffle([
      md`It uses a small sample of only $${n}$, so a larger sample would give more reliable evidence`,
      md`A test at the $${lvl}$ level is always right`,
      md`The value of $r$ is not between $-1$ and $1$`,
    ]);
    const w = startsWith(why, 'It uses a small');
    const tbl = table([['$x$', ...xsOf(pts).map((v) => fmtNum(v))], ['$y$', ...ysOf(pts).map((v) => fmtNum(v))]]);
    return {
      stem: md`${c.who} records ${c.x}, $x$${c.xu ? ` ${c.xu}` : ''}, and ${c.y}, $y$${c.yu ? ` ${c.yu}` : ''}, for a random sample of $${n}$ ${c.item}:${tbl}`,
      diagram: { svg: scatterSvg(pts, { x: c.ax, y: c.ay }), alt: `Scatter diagram of the ${n} pairs of values, sloping ${pos ? 'up' : 'down'} from left to right.` },
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find the product moment correlation coefficient, $r$, for these data.`, answer: R, scheme: [M1('Enters the pairs in a calculator'), A1(md`$r = ${answerTex(R)}$`)], hints: ['Use the two-variable statistics mode on your calculator.', 'Enter each x with its own y, then read off r.', `The points slope ${pos ? 'up, so r is positive' : 'down, so r is negative'}.`], solution: [md`From the calculator, $r = ${answerTex(R)}$ (3 s.f.)`] }),
        part({
          label: 'b',
          marks: 4,
          prompt: md`Test, at the $${lvl}$ level of significance, whether there is evidence of ${word} correlation between ${c.x} and ${c.y}. State your hypotheses clearly.`,
          answer: H,
          scheme: [B1(md`$\mathrm{H_0} : \rho = 0$, $\;\mathrm{H_1} : \rho ${pos ? '>' : '<'} 0$`), B1(md`Critical value $${s}${fmtDP(cv, 4)}$`), dM1(md`Compares $r$ with the critical value: ${reject ? 'reject' : 'do not reject'} $\mathrm{H_0}$`), A1('Conclusion in context, with no claim of cause')],
          hints: [md`The hypotheses are about $\rho$, the correlation coefficient of the whole population.`, md`It is a one-tailed test. Find the critical value for $n = ${n}$ at $${lvl}$ in the PMCC table (Reference → Tables).`, md`The critical value is $${s}${fmtDP(cv, 4)}$. Is $${fmtSF(rv, 3)}$ further from $0$ than this?`],
          errors: [err('two-tailed', ans.num(pmccCritical(n, alpha / 2), { dp: 4 }), 'That is the two-tailed critical value. This test is one-tailed.')],
          solution: [md`$\mathrm{H_0} : \rho = 0$, $\;\mathrm{H_1} : \rho ${pos ? '>' : '<'} 0$`, md`For $n = ${n}$ and a one-tailed test at $${lvl}$, the critical value is $${s}${fmtDP(cv, 4)}$`, md`$${fmtSF(rv, 3)} ${pos === reject ? '>' : '<'} ${s}${fmtDP(cv, 4)}$, so ${reject ? 'reject' : 'do not reject'} $\mathrm{H_0}$.`, reject ? yes : no],
        }),
        part({ label: 'c', marks: 1, prompt: 'Give a reason to be careful about this conclusion.', answer: ans.choice(why, w), scheme: [B1('Small sample')], hints: ['Think about how the data were collected.', md`How big is $n$?`, 'Would another sample of the same size give the same value of r?'], solution: [`${why[w]}.`] }),
      ],
      params: { pts, n, alpha, pos },
    };
  },
  verify(inst) {
    const { pts, n, alpha, pos } = inst.params as { pts: Pt[]; n: number; alpha: number; pos: boolean };
    const rv = numAt(inst, 0),
      H = inst.parts[1].answer as HypothesisSpec;
    expectClose(rv, rFromSums(pts), 'r', 1e-9);
    expectClose(tailOfR(n, H.stat!.spec.value), alpha, 'critical value', 1e-6);
    // the same decision from the p-value
    expect(H.reject === tailOfR(n, Math.abs(rv)) < alpha && rv > 0 === pos, 'decision');
  },
});

// ---------------------------------------------------------------- critical region, two-tailed
const region = defineTemplate({
  id: 'sm2.1.pmcc-critical-region',
  family: 'sm2.1.pmcc-test',
  title: 'Critical region for r in a two-tailed test for zero correlation, and using it',
  spec: ['S5.1', 'S5.2'],
  chapter: 'SM2.1',
  sections: ['1.3'],
  level: 'A2',
  paper: [3],
  difficulty: 4,
  marks: 7,
  time: 8,
  commands: ['State', 'Find', 'Explain'],
  tags: ['hypothesis test', 'correlation', 'critical region', 'two-tailed test', 'significance level'],
  generate(r) {
    const c = r.pick(CTX);
    const n = r.int(8, 40);
    const alpha = r.pick([0.02, 0.05, 0.1]);
    const cv = pmccCritical(n, alpha / 2),
      c4 = Number(fmtDP(cv, 4));
    const inside = r.bool();
    const sgn = r.sign();
    const rv = Number((sgn * (inside ? cv + r.real(0.03, Math.min(0.25, 0.97 - cv), 3) : cv - r.real(0.03, Math.min(0.2, cv - 0.05), 3))).toFixed(3));
    const one = pmccCritical(n, alpha);
    r.require(Math.abs(rv) < 0.98 && Math.abs(Math.abs(rv) - cv) > 0.02 && Math.abs(rv) > 0.05);
    const reg = (v: number): IntervalSpec => ans.interval([iv(neg(sym('infty')), dec(-v, `-${fmtDP(v, 4)}`), false, false), iv(dec(v, fmtDP(v, 4)), sym('infty'), false, false)], 'r', { endsEither: true });
    const withEnds = ans.interval([iv(num(Q.of(-1)), dec(-c4, `-${fmtDP(c4, 4)}`), true, true), iv(dec(c4, fmtDP(c4, 4)), num(Q.of(1)), true, true)], 'r', { endsEither: true });
    const REG = reg(c4);
    const lvl = pct(alpha);
    const hyps = [md`$\mathrm{H_0} : \rho = 0$, $\;\mathrm{H_1} : \rho \neq 0$`, md`$\mathrm{H_0} : \rho = 0$, $\;\mathrm{H_1} : \rho > 0$`, md`$\mathrm{H_0} : r = 0$, $\;\mathrm{H_1} : r \neq 0$`, md`$\mathrm{H_0} : \rho \neq 0$, $\;\mathrm{H_1} : \rho = 0$`];
    const ends = [
      md`$${fmtNum(rv)}$ is in the critical region, so there is evidence of correlation between ${c.x} and ${c.y}`,
      md`$${fmtNum(rv)}$ is not in the critical region, so there is not enough evidence of correlation between ${c.x} and ${c.y}`,
      md`$${fmtNum(rv)}$ is not in the critical region, so this proves that there is no correlation between ${c.x} and ${c.y}`,
    ];
    const C: ChoiceSpec = ans.choice(ends, inside ? 0 : 1);
    const P = ans.exact(dec(alpha, fmtNum(alpha)), undefined, { allowDecimal: true });
    return {
      stem: md`${c.who} wants to test whether there is any correlation between ${c.x} and ${c.y}. A random sample of $${n}$ ${c.item} is chosen and a test is carried out at the $${lvl}$ level of significance, using the product moment correlation coefficient $r$ of the sample.`,
      parts: [
        part({ label: 'a', marks: 1, prompt: 'Which are the correct hypotheses for this test?', answer: ans.choice(hyps, 0), scheme: [B1(md`$\mathrm{H_0} : \rho = 0$, $\mathrm{H_1} : \rho \neq 0$`)], hints: ['The question does not say positive or negative.', md`Hypotheses are about the population, so use $\rho$ and not $r$.`, md`$\mathrm{H_0}$ says that there is no correlation.`], solution: [md`“Any correlation” means a two-tailed test: ${hyps[0]}.`] }),
        part({ label: 'b', marks: 3, prompt: md`Find the critical region for $r$. Write it in the form $r < -c$ or $r > c$, with $c$ to 4 decimal places.`, answer: REG, scheme: [M1(md`Uses $${pct(alpha / 2)}$ in each tail with $n = ${n}$`), A1(md`Critical values $\pm ${fmtDP(cv, 4)}$`), A1(md`$${answerTex(REG)}$`)], hints: [md`The test is two-tailed, so put $${pct(alpha / 2)}$ in each tail.`, md`Find the critical value for $n = ${n}$ at $${pct(alpha / 2)}$ in the PMCC table (Reference → Tables).`, md`The region has two parts, one for strong negative and one for strong positive correlation. Join them with “or”.`], errors: [err('with-ends', withEnds, md`Those are the right values. Write the region in the form asked for, $r < -c$ or $r > c$: the ends $-1$ and $1$ are not needed.`, 2), err('one-tail-value', reg(Number(fmtDP(one, 4))), md`That uses $${lvl}$ in each tail. Halve the significance level for a two-tailed test.`, 1)], solution: [md`Two-tailed test, so $${pct(alpha / 2)}$ in each tail. For $n = ${n}$ the critical values are $\pm ${fmtDP(cv, 4)}$`, md`The critical region is $${answerTex(REG)}$`] }),
        part({ label: 'c', marks: 2, prompt: md`The sample gives $r = ${fmtNum(rv)}$. Which conclusion is correct?`, answer: C, scheme: [M1('Compares the value with the critical region'), A1('Correct conclusion in context')], hints: [md`Is $${fmtNum(rv)}$ in either part of your critical region?`, md`Compare $${fmtNum(Math.abs(rv))}$ with $${fmtDP(cv, 4)}$.`, 'Not enough evidence of correlation is not the same as proof that there is none.'], solution: [md`$${fmtNum(Math.abs(rv))} ${inside ? '>' : '<'} ${fmtDP(cv, 4)}$. ${ends[inside ? 0 : 1]}.`] }),
        part({ label: 'd', marks: 1, prompt: md`In fact there is no correlation between these two variables in the population. Write down the probability that the test gives the wrong conclusion.`, answer: P, scheme: [B1(md`$${fmtNum(alpha)}$`)], hints: [md`The wrong conclusion here is to reject $\mathrm{H_0}$ when it is true.`, md`That happens when $r$ falls in the critical region by chance.`, 'This probability has a name: the significance level.'], solution: [md`The test is wrong if $r$ falls in the critical region when $\rho = 0$. That probability is the significance level, $${answerTex(P)}$`] }),
      ],
      params: { n, alpha, rv },
    };
  },
  verify(inst) {
    const { n, alpha, rv } = inst.params as Record<string, number>;
    const S = (inst.parts[1].answer as IntervalSpec).set;
    const hi = evaluate(S[1].lo);
    expectClose(evaluate(S[0].hi), -hi, 'symmetric');
    expect(Math.abs(2 * tailOfR(n, hi) - alpha) < 2e-4, 'both tails together make the significance level');
    const p = 2 * tailOfR(n, Math.abs(rv));
    expect((inst.parts[2].answer as ChoiceSpec).correct[0] === (p < alpha ? 0 : 1), 'same decision from the p-value');
  },
});

// ---------------------------------------------------------------- how large a sample is needed?
const sampleSize = defineTemplate({
  id: 'sm2.1.pmcc-smallest-sample-size',
  family: 'sm2.1.pmcc-test',
  title: 'The same value of r with different sample sizes: find the smallest sample that gives evidence',
  spec: ['S5.1'],
  chapter: 'SM2.1',
  sections: ['1.3'],
  level: 'A2',
  paper: [3],
  difficulty: 5,
  marks: 8,
  time: 10,
  commands: ['Test', 'Find', 'Explain'],
  tags: ['hypothesis test', 'correlation', 'sample size', 'critical value', 'tables'],
  generate(r) {
    const c = r.pick(CTX);
    const pos = c.yr[1] > c.yr[0];
    const alpha = r.pick([0.05, 0.025, 0.01]);
    const n0 = r.int(6, 18);
    const size = Number(r.real(0.4, 0.75, 2).toFixed(2));
    const cvAt = (n: number) => pmccCritical(n, alpha);
    let n1 = n0;
    while (cvAt(n1) >= size) n1++;
    r.require(n1 - n0 >= 3 && n1 <= 40 && cvAt(n0) - size > 0.02 && Math.abs(cvAt(n1) - size) > 0.0015 && Math.abs(cvAt(n1 - 1) - size) > 0.0015);
    const rv = pos ? size : -size,
      s = pos ? '' : '-',
      word = pos ? 'positive' : 'negative',
      lvl = pct(alpha);
    const first = n1 - r.int(2, 4);
    const list = Array.from({ length: 6 }, (_, i) => first + i);
    const yes = md`There is evidence at the $${lvl}$ level of ${word} correlation between ${c.x} and ${c.y}.`,
      no = md`There is not enough evidence at the $${lvl}$ level of ${word} correlation between ${c.x} and ${c.y}.`,
      none = md`There is proof that ${c.x} and ${c.y} are not connected.`;
    const opts = r.shuffle([yes, no, none]);
    const cv = cvAt(n0);
    const H: HypothesisSpec = ans.hyp({ param: 'rho', h0: 0, h1: pos ? '>' : '<', stat: { label: 'Critical value', spec: ans.num(cv, { dp: 4 }, { alts: [-cv] }) }, reject: false, conclusions: opts, correctConclusion: opts.indexOf(no), marks: { hyp: 1, stat: 1, decision: 1, conclusion: 1 } });
    const N = ans.exact(num(Q.of(n1)));
    const why = r.shuffle([
      md`With a larger sample, a value of $r$ this far from $0$ is less likely to happen by chance when $\rho = 0$`,
      md`A larger sample always gives a larger value of $r$`,
      md`A larger sample changes the significance level of the test`,
    ]);
    const w = startsWith(why, 'With a larger');
    const tbl = table([['$n$', ...list], ['Critical value', ...list.map((n) => fmtDP(cvAt(n), 4))]]);
    return {
      stem: md`${c.who} believes that there is ${word} correlation between ${c.x} and ${c.y}. For a random sample of $${n0}$ ${c.item}, the product moment correlation coefficient is $r = ${fmtNum(rv)}$.`,
      parts: [
        part({
          label: 'a',
          marks: 4,
          prompt: md`Test this belief at the $${lvl}$ level of significance. State your hypotheses clearly.`,
          answer: H,
          scheme: [B1(md`$\mathrm{H_0} : \rho = 0$, $\;\mathrm{H_1} : \rho ${pos ? '>' : '<'} 0$`), B1(md`Critical value $${s}${fmtDP(cv, 4)}$`), dM1(md`Compares and does not reject $\mathrm{H_0}$`), A1('Conclusion in context')],
          hints: [md`Use $\rho$ in the hypotheses. The belief is about ${word} correlation, so it is a one-tailed test.`, md`Find the critical value for $n = ${n0}$ at $${lvl}$ in the PMCC table (Reference → Tables).`, md`The critical value is $${s}${fmtDP(cv, 4)}$. Is $${fmtNum(rv)}$ further from $0$ than this?`],
          errors: [err('two-tailed', ans.num(pmccCritical(n0, alpha / 2), { dp: 4 }), 'That is the two-tailed critical value. This test is one-tailed.')],
          solution: [md`$\mathrm{H_0} : \rho = 0$, $\;\mathrm{H_1} : \rho ${pos ? '>' : '<'} 0$`, md`For $n = ${n0}$ the critical value is $${s}${fmtDP(cv, 4)}$`, md`$${fmtNum(rv)}$ is closer to $0$ than $${s}${fmtDP(cv, 4)}$, so do not reject $\mathrm{H_0}$.`, no],
        }),
        part({ label: 'b', marks: 3, prompt: md`The table gives critical values for a one-tailed test at the $${lvl}$ level.${tbl}A larger random sample also gives $r = ${fmtNum(rv)}$. Find the smallest sample size for which this would be evidence of ${word} correlation.`, answer: N, scheme: [M1(md`Looks for the first critical value below $${fmtNum(size)}$`), A1(md`Compares $${fmtNum(size)}$ with $${fmtDP(cvAt(n1 - 1), 4)}$ and $${fmtDP(cvAt(n1), 4)}$`), A1(md`$n = ${n1}$`)], hints: [md`You need the size of $r$, which is $${fmtNum(size)}$, to be greater than the critical value.`, md`The critical values get smaller as $n$ gets bigger. Read along the table until one is below $${fmtNum(size)}$.`, md`$${fmtDP(cvAt(n1 - 1), 4)}$ is still above $${fmtNum(size)}$.`], errors: [err('one-too-small', ans.exact(num(Q.of(n1 - 1))), md`For $n = ${n1 - 1}$ the critical value is $${fmtDP(cvAt(n1 - 1), 4)}$, which is still greater than $${fmtNum(size)}$.`, 1)], solution: [md`For $n = ${n1 - 1}$: $\;${fmtNum(size)} < ${fmtDP(cvAt(n1 - 1), 4)}$, so this is not enough evidence`, md`For $n = ${n1}$: $\;${fmtNum(size)} > ${fmtDP(cvAt(n1), 4)}$, so $\mathrm{H_0}$ is rejected`, md`The smallest sample size is $${answerTex(N)}$`] }),
        part({ label: 'c', marks: 1, prompt: 'Why does the critical value get smaller when the sample gets larger?', answer: ans.choice(why, w), scheme: [B1('Large values of r are less likely by chance in a larger sample')], hints: ['With only 3 or 4 points, it is easy to get a value of r near 1 or −1 by luck.', 'With 100 points, that would be very unlikely if there were no correlation.', 'The critical value marks where “by chance” becomes unlikely.'], solution: [`${why[w]}.`] }),
      ],
      params: { n0, n1, alpha, size, list },
    };
  },
  verify(inst) {
    const { n0, n1, alpha, size, list } = inst.params as { n0: number; n1: number; alpha: number; size: number; list: number[] };
    expectClose(tailOfR(n0, (inst.parts[0].answer as HypothesisSpec).stat!.spec.value), alpha, 'critical value', 1e-6);
    expect(tailOfR(n0, size) > alpha, 'not significant with the first sample');
    expect(tailOfR(n1, size) < alpha && tailOfR(n1 - 1, size) > alpha && numAt(inst, 1) === n1, 'smallest sample size');
    expect(list.includes(n1) && list.includes(n1 - 1), 'both values are in the table');
  },
});

// ---------------------------------------------------------------- straight line or exponential? compare r for y and for log y
const model = defineTemplate({
  id: 'sm2.1.linear-or-exponential-model',
  family: 'sm2.1.log-models',
  title: 'Compare r for (x, y) with r for (x, log y), choose a model and use it',
  spec: ['S2.2', 'P6.6'],
  chapter: 'SM2.1',
  sections: ['1.1', '1.2'],
  level: 'A2',
  paper: [3],
  difficulty: 5,
  marks: 11,
  time: 14,
  commands: ['Find', 'Explain', 'Show that', 'Estimate'],
  tags: ['correlation', 'PMCC', 'exponential model', 'logarithms', 'regression', 'diagram'],
  generate(r) {
    const C = r.pick([
      { who: 'A biologist', y: 'the number of bacteria, $y$ thousand, in a dish', x: 'the time, $x$ hours, after the start', ax: 'Time (hours)', ay: 'Bacteria (thousand)', a: [2, 9], b: [1.5, 2.1], dp: 1, step: 1 },
      { who: 'A website owner', y: 'the number of visitors, $y$ hundred, each week', x: 'the time, $x$ weeks, since the site opened', ax: 'Time (weeks)', ay: 'Visitors (hundred)', a: [1.5, 6], b: [1.45, 1.9], dp: 1, step: 1 },
      { who: 'A chemist', y: 'the mass, $y$ g, of a substance that is left', x: 'the time, $x$ minutes, after a reaction starts', ax: 'Time (minutes)', ay: 'Mass (g)', a: [150, 320], b: [0.5, 0.68], dp: 1, step: 1 },
      { who: 'An ecologist', y: 'the number of fish, $y$, in a lake', x: 'the time, $x$ years, after they were introduced', ax: 'Time (years)', ay: 'Number of fish', a: [14, 45], b: [1.5, 1.95], dp: 0, step: 1 },
    ]);
    const a0 = r.real(C.a[0], C.a[1], 1),
      b0 = r.real(C.b[0], C.b[1], 2);
    const n = r.pick([7, 8]);
    const pts: Pt[] = Array.from({ length: n }, (_, i) => [i + 1, Number((a0 * b0 ** (i + 1) * 10 ** (0.018 * noise(r))).toFixed(C.dp))] as Pt);
    r.require(pts.every((p) => p[1] >= 2));
    const logs = pts.map((p) => [p[0], Number(Math.log10(p[1]).toFixed(3))] as Pt);
    const r1 = pmcc(xsOf(pts), ysOf(pts)),
      r2 = pmcc(xsOf(logs), ysOf(logs));
    const grow = b0 > 1;
    r.require(Math.abs(r2) > 0.993 && Math.abs(r2) < 0.9994 && Math.abs(r1) < 0.965 && Math.abs(r1) > 0.75);
    // least squares line of log y on x, rounded as it is printed in the question
    const mx = xsOf(logs).reduce((s, v) => s + v, 0) / n,
      my = ysOf(logs).reduce((s, v) => s + v, 0) / n;
    const m = Number((logs.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / logs.reduce((s, p) => s + (p[0] - mx) ** 2, 0)).toFixed(3));
    const c = Number((my - m * mx).toFixed(3));
    r.require(c > 0.05 && Math.abs(m) > 0.1);
    const A = 10 ** c,
      B = 10 ** m;
    const xp = r.int(2, n - 2) + 0.5;
    const R1 = ans.num(r1, { dp: 3 }),
      R2 = ans.num(r2, { dp: 3 }),
      As = ans.num(A, { sf: 3 }),
      Bs = ans.num(B, { sf: 3 }),
      yp = A * B ** xp,
      Yp = ans.num(yp, { sf: 2 });
    const rowLog = logs.map((p) => fmtDP(p[1], 3));
    const tbl = table([['$x$', ...xsOf(pts)], ['$y$', ...ysOf(pts).map((v) => fmtNum(v))], ['$\\log_{10} y$', ...rowLog]]);
    const pick = r.shuffle([
      md`The exponential model $y = ab^{x}$, because $r$ is closer to $${grow ? '1' : '-1'}$ for $x$ and $\log_{10} y$`,
      md`The linear model $y = a + bx$, because $r$ is closer to $0$ for $x$ and $y$`,
      md`Either model, because both correlation coefficients are ${grow ? 'positive' : 'negative'}`,
    ]);
    const w = startsWith(pick, 'The exponential');
    const op = m < 0 ? '-' : '+',
      am = fmtNum(Math.abs(m));
    const lineT = `\\log_{10} y = ${fmtNum(c)} ${op} ${am}x`;
    return {
      stem: md`${C.who} records ${C.y}, and ${C.x}:${tbl}`,
      diagram: { svg: scatterSvg(pts, { x: C.ax, y: C.ay }), alt: `Scatter diagram of y against x: the points ${grow ? 'rise more and more steeply' : 'fall steeply at first and then level off'}, following a curve.` },
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find the product moment correlation coefficient between $x$ and $y$, to 3 decimal places.`, answer: R1, scheme: [M1('Enters the x and y values in a calculator'), A1(md`$${answerTex(R1)}$`)], hints: ['Use the two-variable statistics mode on your calculator.', 'Use the first two rows of the table.', 'Read off r.'], solution: [md`From the calculator, using $x$ and $y$: $\;${answerTex(R1)}$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the product moment correlation coefficient between $x$ and $\log_{10} y$, to 3 decimal places.`, answer: R2, scheme: [M1(md`Enters the $x$ and $\log_{10} y$ values in a calculator`), A1(md`$${answerTex(R2)}$`)], hints: ['Keep the x values and change the second list.', md`Use the row for $\log_{10} y$.`, 'Read off r.'], solution: [md`From the calculator, using $x$ and $\log_{10} y$: $\;${answerTex(R2)}$`] }),
        part({ label: 'c', marks: 1, prompt: 'Which model fits the data better?', answer: ans.choice(pick, w), scheme: [B1('Exponential, with a reason from the two values of r')], hints: ['r measures how close points are to a straight line.', md`If $y = ab^{x}$, then $\log_{10} y = \log_{10} a + x\log_{10} b$, which is a straight line.`, 'Which of your two values is further from 0?'], solution: [`${pick[w]}.`] }),
        part({ label: 'd', marks: 2, prompt: md`The regression line of $\log_{10} y$ on $x$ is $${lineT}$. The model is $y = ab^{x}$. Find the value of $a$, to 3 significant figures.`, answer: As, scheme: [M1(md`$\log_{10} a = ${fmtNum(c)}$`), A1(md`$a = ${answerTex(As)}$`)], hints: [md`Take logs of $y = ab^{x}$: $\;\log_{10} y = \log_{10} a + x\log_{10} b$.`, md`Compare the constant terms: $\log_{10} a = ${fmtNum(c)}$.`, md`$a = 10^{${fmtNum(c)}}$`], solution: [md`$\log_{10} y = \log_{10} a + x\log_{10} b$, so $\log_{10} a = ${fmtNum(c)}$`, md`$a = 10^{${fmtNum(c)}}$, so $a = ${answerTex(As)}$`] }),
        part({ label: 'e', marks: 2, prompt: md`Find the value of $b$, to 3 significant figures.`, answer: Bs, scheme: [M1(md`$\log_{10} b = ${fmtNum(m)}$`), A1(md`$b = ${answerTex(Bs)}$`)], hints: [md`Compare the coefficients of $x$.`, md`$\log_{10} b = ${fmtNum(m)}$`, md`$b = 10^{${fmtNum(m)}}$`], solution: [md`Comparing the coefficients of $x$: $\;\log_{10} b = ${fmtNum(m)}$`, md`$b = 10^{${fmtNum(m)}}$, so $b = ${answerTex(Bs)}$`] }),
        part({ label: 'f', marks: 2, prompt: md`Use the model to estimate $y$ when $x = ${fmtNum(xp)}$, to 2 significant figures.`, answer: Yp, scheme: [M1(md`Substitutes $x = ${fmtNum(xp)}$ into the line or into $y = ab^{x}$`), A1(md`$${answerTex(Yp)}$`)], hints: [md`You can use $y = ab^{x}$ or the regression line.`, md`$\log_{10} y = ${fmtNum(c)} ${op} ${am} \times ${fmtNum(xp)}$`, 'If you use the line, undo the log at the end.'], solution: [md`$\log_{10} y = ${fmtNum(c)} ${op} ${am} \times ${fmtNum(xp)} = ${fmtNum(c + m * xp, 6)}$`, md`$y = 10^{${fmtNum(c + m * xp, 6)}}$, so the estimate is $${answerTex(Yp)}$`] }),
      ],
      params: { pts, logs, c, m, xp },
    };
  },
  verify(inst) {
    const { pts, logs, c, m, xp } = inst.params as { pts: Pt[]; logs: Pt[]; c: number; m: number; xp: number };
    expectClose(numAt(inst, 0), rFromSums(pts), 'r for y', 1e-9);
    expectClose(numAt(inst, 1), rFromSums(logs), 'r for log y', 1e-9);
    expect(Math.abs(numAt(inst, 1)) > Math.abs(numAt(inst, 0)), 'log model fits better');
    const a = numAt(inst, 3),
      b = numAt(inst, 4);
    expectClose(Math.log10(a), c, 'a');
    expectClose(Math.log10(b), m, 'b');
    expectClose(numAt(inst, 5), a * b ** xp, 'estimate');
    // the model follows the data it came from
    for (const [x, y] of pts) expect(Math.abs(Math.log10(a * b ** x) - Math.log10(y)) < 0.09, 'model is close to the data');
  },
});

const templates: Template[] = [useLine, calcTest, region, sampleSize, model];
export default templates;
