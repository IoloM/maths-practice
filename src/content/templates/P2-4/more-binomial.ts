/** Pure Year 2, Chapter 4 — more binomial expansions: single coefficients, combined validity, roots, quotients and repeated factors. */
import { Q } from '../../../engine/core/rational';
import { evaluate, num } from '../../../engine/core/expr';
import { expect, expectClose } from '../../../engine/core/numeric';
import { fmtDP, fmtNum } from '../../../engine/core/format';
import { answerTex } from '../../../engine/marking/mark';
import type { ChoiceSpec, ExactSpec, ExprSpec, IntervalSpec, NumericSpec } from '../../../engine/marking/types';
import { A1, B1, M1, ans, defineTemplate, dM1, err, iv, md, part } from '../../../engine/templates/helpers';
import type { Instance, Template } from '../../../engine/templates/types';
import { coefBody, ex, sumTex } from '../shared/calculus';
import { PARTIAL_FRACTIONS } from '../P2-11/methods';
import { gbinom } from './binomial-rational';

const valOf = (s: ExactSpec | NumericSpec) => (s.type === 'exact' ? evaluate(s.value) : s.value);
const numOf = (i: Instance, k: number) => valOf(i.parts[k].answer as ExactSpec | NumericSpec);
const exprOf = (i: Instance, k: number) => (i.parts[k].answer as ExprSpec).value;
const xPow = (i: number) => (i === 0 ? '' : i === 1 ? 'x' : `x^{${i}}`);
const seriesTex = (cs: Q[]) => sumTex(cs.map((c, i) => [c, xPow(i)]));
/** coefficients of (1 + kx)ⁿ up to x² (or further) */
const series = (n: Q, k: Q | number, terms = 3) => Array.from({ length: terms }, (_, r) => gbinom(n, r).mul(Q.from(k).pow(r)));
const addS = (...ss: Q[][]) => ss[0].map((_, i) => ss.reduce((t, s) => t.add(s[i]), Q.ZERO));
const scaleS = (c: Q | number, s: Q[]) => s.map((q) => q.mul(c));
const mulS = (a: Q[], b: Q[]) => a.map((_, i) => a.slice(0, i + 1).reduce((t, q, j) => t.add(q.mul(b[i - j])), Q.ZERO));
const symmetric = (c: Q): IntervalSpec => ans.interval([iv(num(c.neg()), num(c), false, false)]);
/** 1 + kx */
const one = (k: number) => sumTex([[1, ''], [k, 'x']]);
/** kx without a written 1 */
const kx = (k: Q | number) => coefBody(k, 'x');
const half = Q.of(1, 2);

// ---------------------------------------------------------------- one coefficient of (1 + kx)ⁿ
const coefficient = defineTemplate({
  id: 'p2.4.coefficient-of-a-given-power',
  family: 'p2.4.binomial-coefficients',
  title: 'Find the coefficient of one power of x in (1 + kx)ⁿ for negative or fractional n',
  spec: ['P4.1'],
  chapter: 'P2.4',
  sections: ['4.1'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 2,
  marks: 5,
  time: 6,
  commands: ['Find'],
  tags: ['binomial expansion', 'coefficients', 'rational powers'],
  generate(r) {
    const n = r.pick([Q.of(-1), Q.of(-2), Q.of(-3), Q.of(-4), half, Q.of(-1, 2), Q.of(1, 3), Q.of(-1, 3), Q.of(3, 2), Q.of(-3, 2)]);
    const k = r.pick([2, -2, 3, -3, 4, -4, 5, -5, 1, -1]);
    const p = n.isInt ? r.pick([4, 5]) : r.pick([3, 4]);
    r.require(!(n.eq(-1) && Math.abs(k) === 1));
    const c2 = gbinom(n, 2).mul(k * k),
      cp = gbinom(n, p).mul(Q.of(k).pow(p));
    r.require(Math.abs(cp.n) < 20000 && cp.d < 2000);
    const C2 = ans.exact(num(c2), ['exact']),
      CP = ans.exact(num(cp), ['exact']);
    const fact = [1, 1, 2, 6, 24, 120][p];
    const tops = Array.from({ length: p }, (_, i) => n.sub(i));
    const bt = (q: Q) => `\\left(${q.toLatex()}\\right)`;
    const base = `\\left(${one(k)}\\right)`;
    const fT = `${base}^{${n.toLatex()}}`;
    const word = p === 3 ? 'three' : p === 4 ? 'four' : 'five';
    const noK = ans.exact(num(gbinom(n, p).mul(k)), ['exact']);
    return {
      stem: md`The function $\mathrm{f}(x) = ${fT}$ is expanded in ascending powers of $x$, where $|x| < ${Q.of(1, Math.abs(k)).toLatex()}$.`,
      parts: [
        part({ label: 'a', marks: 2, prompt: md`Find the coefficient of $x^{2}$.`, answer: C2, scheme: [M1(md`$\dfrac{${bt(n)}${bt(n.sub(1))}}{2!} \times (${k})^{2}$`), A1(md`$${c2.toLatex()}$`)], hints: [md`The term in $u^{2}$ in the expansion of $(1 + u)^{n}$ is $\dfrac{n(n - 1)}{2!}u^{2}$.`, md`Here $n = ${n.toLatex()}$ and $u = ${kx(k)}$.`, md`Square the whole of $(${kx(k)})$.`], solution: [md`$\dfrac{${bt(n)}${bt(n.sub(1))}}{2!}(${kx(k)})^{2}$, so the coefficient is $${gbinom(n, 2).toLatex()} \times ${k * k} = ${answerTex(C2)}$`] }),
        part({ label: 'b', marks: 3, prompt: md`Find the coefficient of $x^{${p}}$, without writing out the whole expansion.`, answer: CP, scheme: [M1(md`$\dfrac{n(n - 1)\dots}{${p}!}$ with ${word} factors on the top`), A1(md`$\dfrac{${tops.map(bt).join('')}}{${p}!} = ${gbinom(n, p).toLatex()}$`), A1(md`$${cp.toLatex()}$`)], hints: [md`The term in $u^{${p}}$ has ${word} factors on the top: $\dfrac{n(n - 1)${p > 3 ? '\\dots' : '(n - 2)'}}{${p}!}u^{${p}}$.`, md`The factors go down by $1$ each time: $${tops.map((q) => q.toLatex()).join(',\; ')}$.`, md`Multiply by $(${k})^{${p}} = ${k ** p}$.`], errors: Math.abs(k) === 1 ? [] : [err('k-not-raised', noK, md`Raise the whole of $(${kx(k)})$ to the power $${p}$, not just $x$.`, 1)], solution: [md`$\dfrac{${tops.map(bt).join('')}}{${p}!}(${kx(k)})^{${p}}$, where $${p}! = ${fact}$`, md`The coefficient is $${bt(gbinom(n, p))} \times ${bt(Q.of(k ** p))} = ${answerTex(CP)}$`] }),
      ],
      params: { n: n.value, k, p },
    };
  },
  verify(inst) {
    const { n, k, p } = inst.params as Record<string, number>;
    // Taylor: the coefficient of x^m is f⁽ᵐ⁾(0)/m!, built up as a running product
    const taylor = (m: number) => {
      let c = 1;
      for (let i = 0; i < m; i++) c *= ((n - i) * k) / (i + 1);
      return c;
    };
    expectClose(numOf(inst, 0), taylor(2), 'x²');
    expectClose(numOf(inst, 1), taylor(p), 'x^p');
    // and the series with those terms really does follow (1 + kx)ⁿ
    const x = 0.02 / Math.abs(k);
    let s = 0;
    for (let m = 0; m <= p; m++) s += (m === 2 ? numOf(inst, 0) : m === p ? numOf(inst, 1) : taylor(m)) * x ** m;
    const next = Math.abs(taylor(p + 1)) * x ** (p + 1);
    expect(Math.abs(s - (1 + k * x) ** n) < 1.5 * next + 1e-13, 'series follows the function');
  },
});

// ---------------------------------------------------------------- sum of two expansions, combined validity
const combined = defineTemplate({
  id: 'p2.4.sum-of-two-expansions-validity',
  family: 'p2.4.binomial-rational',
  title: 'Add two binomial expansions and find the values of x for which both are valid',
  spec: ['P4.1'],
  chapter: 'P2.4',
  sections: ['4.1'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 3,
  marks: 8,
  time: 9,
  commands: ['Find', 'Explain'],
  tags: ['binomial expansion', 'validity', 'rational powers'],
  generate(r) {
    const a = r.pick([2, -2, 3, -3, 4, -4, 5, -5, 1, -1]),
      b = r.pick([2, -2, 4, -4, 6, -6, 8, -8, 3, -3]);
    r.require(Math.abs(a) !== Math.abs(b));
    const A = r.int(1, 5),
      m = r.pick([1, 1, 2]);
    const root = r.bool(),
      n2 = root ? half : half.neg();
    const s1 = scaleS(A, series(Q.of(-m), a)),
      s2 = series(n2, b);
    const tot = addS(s1, s2);
    r.require(!tot.some((q) => q.isZero) && tot.every((q) => Math.abs(q.n) < 1000));
    const E: ExprSpec = ans.expr(ex(seriesTex(tot)), ['x']);
    const ra = Q.of(1, Math.abs(a)),
      rb = Q.of(1, Math.abs(b));
    const small = ra.lt(rb) ? ra : rb,
      big = ra.lt(rb) ? rb : ra;
    const V = symmetric(small);
    const inside = r.bool();
    const x0 = r.sign() * (inside ? Math.round(small.value * r.pick([40, 60, 80])) / 100 : Math.round((small.value + (big.value - small.value) * 0.5) * 100) / 100);
    r.require(x0 !== 0 && (inside ? Math.abs(x0) < small.value - 0.005 : Math.abs(x0) > small.value + 0.005 && Math.abs(x0) < big.value - 0.005));
    const x0T = fmtNum(x0);
    const f1 = m === 1 ? `\\dfrac{${A}}{${one(a)}}` : `\\dfrac{${A}}{\\left(${one(a)}\\right)^{2}}`,
      f2 = root ? `\\sqrt{${one(b)}}` : `\\dfrac{1}{\\sqrt{${one(b)}}}`;
    const why = [
      md`Yes, because both expansions are valid when $x = ${x0T}$`,
      md`No, because only one of the two expansions is valid when $x = ${x0T}$`,
      md`Yes, because at least one of the expansions is valid when $x = ${x0T}$`,
    ];
    const C: ChoiceSpec = ans.choice(why, inside ? 0 : 1);
    return {
      stem: md`$\mathrm{f}(x) = ${f1} + ${f2}$`,
      parts: [
        part({ label: 'a', marks: 5, prompt: md`Find the first three terms of the series expansion of $\mathrm{f}(x)$, in ascending powers of $x$.`, answer: E, scheme: [M1(md`Expands $\left(${one(a)}\right)^{${-m}}$ up to the term in $x^{2}$`), A1(md`$${seriesTex(s1)}$`), M1(md`Expands $\left(${one(b)}\right)^{${n2.toLatex()}}$ up to the term in $x^{2}$`), A1(md`$${seriesTex(s2)}$`), A1(md`$${answerTex(E)}$`)], hints: [md`Write $\mathrm{f}(x)$ with powers: $${A === 1 ? '' : A}\left(${one(a)}\right)^{${-m}} + \left(${one(b)}\right)^{${n2.toLatex()}}$.`, md`Expand each one separately using $1 + nu + \dfrac{n(n - 1)}{2!}u^{2}$.`, md`Add the coefficients of the same power of $x$.`], errors: A === 1 ? [] : [err('lost-multiple', ans.expr(ex(seriesTex(addS(series(Q.of(-m), a), s2))), ['x']), md`Multiply every term of the first expansion by $${A}$.`, 2)], solution: [md`$${A === 1 ? '' : A}\left(${one(a)}\right)^{${-m}} = ${seriesTex(s1)} + \dots$`, md`$\left(${one(b)}\right)^{${n2.toLatex()}} = ${seriesTex(s2)} + \dots$`, md`Adding: $\mathrm{f}(x) = ${answerTex(E)} + \dots$`] }),
        part({ label: 'b', marks: 2, prompt: md`Find the set of values of $x$ for which your expansion is valid.`, answer: V, scheme: [M1(md`$|x| < ${ra.toLatex()}$ and $|x| < ${rb.toLatex()}$`), A1(md`$${answerTex(V)}$`)], hints: [md`Find the range of validity for each expansion.`, md`The first needs $|${kx(a)}| < 1$ and the second needs $|${kx(b)}| < 1$.`, 'Both must hold, so take the smaller range.'], errors: [err('bigger-range', symmetric(big), 'Both expansions must be valid, so you need the smaller of the two ranges.', 1)], solution: [md`The first is valid for $|x| < ${ra.toLatex()}$ and the second for $|x| < ${rb.toLatex()}$. Both must hold.`, md`$${answerTex(V)}$`] }),
        part({ label: 'c', marks: 1, prompt: md`Could your expansion be used to estimate $\mathrm{f}(${x0T})$?`, answer: C, scheme: [B1(inside ? md`Yes, with a reason: $${fmtNum(Math.abs(x0))} < ${small.toLatex()}$` : md`No, with a reason: $${fmtNum(Math.abs(x0))} > ${small.toLatex()}$`)], hints: ['Use your answer to part (b).', md`Compare $${fmtNum(Math.abs(x0))}$ with $${small.toLatex()}$.`, 'Both expansions must be valid at this value.'], solution: [md`$${fmtNum(Math.abs(x0))} ${inside ? '<' : '>'} ${small.toLatex()}$. ${why[inside ? 0 : 1]}.`] }),
      ],
      params: { A, m, a, b, n2: n2.value, x0 },
    };
  },
  verify(inst) {
    const { A, m, a, b, n2, x0 } = inst.params as Record<string, number>;
    const f = (x: number) => A * (1 + a * x) ** -m + (1 + b * x) ** n2;
    for (const x of [0.0004, -0.0003]) expect(Math.abs(evaluate(exprOf(inst, 0), { x }) - f(x)) < 2e-7, 'series matches f near 0');
    const hi = evaluate((inst.parts[1].answer as IntervalSpec).set[0].hi);
    expectClose(hi, Math.min(1 / Math.abs(a), 1 / Math.abs(b)), 'smaller radius');
    expect((inst.parts[2].answer as ChoiceSpec).correct[0] === (Math.abs(x0) < hi ? 0 : 1), 'usable or not');
  },
});

// ---------------------------------------------------------------- a cube or fourth root, and the percentage error
const rootEstimate = defineTemplate({
  id: 'p2.4.root-estimate-and-percentage-error',
  family: 'p2.4.binomial-approximation',
  title: 'Expand a cube or fourth root, use it to estimate a large root, and find the percentage error',
  spec: ['P4.1'],
  chapter: 'P2.4',
  sections: ['4.2'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 4,
  marks: 10,
  time: 12,
  commands: ['Find', 'State', 'Hence'],
  tags: ['binomial expansion', 'cube root', 'approximation', 'percentage error', 'validity'],
  generate(r) {
    const [q, A] = r.pick([[3, 8], [3, 27], [3, 64], [4, 16]] as [number, number][]);
    const R = Math.round(A ** (1 / q));
    const b = r.pick([1, -1]) * r.int(1, 20);
    const x0 = r.pick([Q.of(1, 10), Q.of(1, 5), half]);
    const n = Q.of(1, q),
      k = Q.of(b, A);
    const u = k.mul(x0).value;
    const cs = scaleS(R, series(n, k));
    const est = cs.reduce((s, c, i) => s + c.value * x0.value ** i, 0);
    const N = Q.of(b).mul(x0).add(A).mul(10 ** q);
    const truth = N.value ** (1 / q),
      e10 = est * 10;
    const pc = (Math.abs(e10 - truth) / truth) * 100;
    r.require(Math.abs(u) > 0.1 && Math.abs(u) < 0.4 && N.isInt && pc > 0.012 && pc < 2 && cs.every((c) => c.d < 20000) && Math.abs(truth - Math.round(truth)) > 0.02);
    const E: ExprSpec = ans.expr(ex(seriesTex(cs)), ['x']);
    const V = symmetric(Q.of(A, Math.abs(b)));
    const EST: NumericSpec = ans.num(e10, { dp: 4 }),
      PC: NumericSpec = ans.num(pc, { sf: 2 }, { unit: '\\%' });
    const root = (t: string) => `\\sqrt[${q}]{${t}}`;
    const base = sumTex([[A, ''], [b, 'x']]);
    const inner = `1 ${b < 0 ? '-' : '+'} ${kx(k.abs())}`;
    const name = q === 3 ? 'cube' : 'fourth';
    const noScale = ans.expr(ex(seriesTex(series(n, k))), ['x']);
    const x0T = fmtNum(x0.value);
    return {
      stem: md`$\mathrm{f}(x) = ${root(base)}$`,
      parts: [
        part({ label: 'a', marks: 4, prompt: md`Find the binomial expansion of $\mathrm{f}(x)$, in ascending powers of $x$, up to and including the term in $x^{2}$.`, answer: E, scheme: [B1(md`$${R}\left(${inner}\right)^{\frac{1}{${q}}}$`), M1(md`Uses $1 + nu + \dfrac{n(n - 1)}{2!}u^{2}$ with $n = \frac{1}{${q}}$ and $u = ${kx(k)}$`), A1(md`$${seriesTex(series(n, k))}$ before multiplying by $${R}$`), A1(md`$${answerTex(E)}$`)], hints: [md`Take out the factor $${A}^{\frac{1}{${q}}} = ${R}$ first.`, md`$${root(base)} = ${R}\left(${inner}\right)^{\frac{1}{${q}}}$`, md`$\dfrac{n(n - 1)}{2!} = ${gbinom(n, 2).toLatex()}$ when $n = \frac{1}{${q}}$.`], errors: [err('no-factor', noScale, md`Multiply the whole expansion by $${A}^{\frac{1}{${q}}} = ${R}$.`, 2)], solution: [md`$${root(base)} = ${A}^{\frac{1}{${q}}}\left(${inner}\right)^{\frac{1}{${q}}} = ${R}\left(${inner}\right)^{\frac{1}{${q}}}$`, md`$\left(${inner}\right)^{\frac{1}{${q}}} = ${seriesTex(series(n, k))} + \dots$`, md`$\mathrm{f}(x) = ${answerTex(E)} + \dots$`] }),
        part({ label: 'b', marks: 1, prompt: md`State the set of values of $x$ for which the expansion is valid.`, answer: V, scheme: [B1(md`$${answerTex(V)}$`)], hints: [md`Look at the bracket $\left(${inner}\right)$.`, md`$\left|${kx(k)}\right| < 1$`, md`Multiply by $${A}$ and divide by $${Math.abs(b)}$.`], solution: [md`$\left|${kx(k)}\right| < 1$, so $${answerTex(V)}$`] }),
        part({ label: 'c', marks: 3, prompt: md`By substituting $x = ${x0T}$ into your expansion, find an estimate for $${root(`${N.n}`)}$. Give your answer to 4 decimal places.`, answer: EST, scheme: [M1(md`Substitutes $x = ${x0T}$ into their expansion, giving $${fmtNum(est, 7)}$`), dM1(md`Uses $${root(`${N.n}`)} = 10\,\mathrm{f}(${x0T})$`), A1(md`$${answerTex(EST)}$`)], hints: [md`What is $${base}$ when $x = ${x0T}$?`, md`$${N.n} = ${10 ** q} \times ${fmtNum(N.value / 10 ** q)}$, and the ${name} root of $${10 ** q}$ is $10$.`, md`Multiply your value of $\mathrm{f}(${x0T})$ by $10$.`], errors: [err('not-scaled', ans.num(est, { dp: 4 }), md`That is an estimate for $${root(fmtNum(N.value / 10 ** q))}$. You need $10$ times this.`, 1)], solution: [md`When $x = ${x0T}$, $\mathrm{f}(x) = ${root(fmtNum(N.value / 10 ** q))}$, and the expansion gives $${fmtNum(est, 7)}$`, md`$${root(`${N.n}`)} = ${root(`${10 ** q}`)} \times ${root(fmtNum(N.value / 10 ** q))} = 10\,\mathrm{f}(${x0T})$, so the estimate is $${answerTex(EST)}$`] }),
        part({ label: 'd', marks: 2, prompt: md`Find the percentage error in your estimate, to 2 significant figures.`, answer: PC, scheme: [M1(md`$\dfrac{\left|\text{estimate} - \text{exact value}\right|}{\text{exact value}} \times 100$`), A1(md`$${answerTex(PC)}$`)], hints: [md`Use your calculator to find $${root(`${N.n}`)}$.`, md`The exact value is $${fmtDP(truth, 5)}$ to 5 decimal places.`, md`Percentage error $= \dfrac{\text{difference}}{\text{exact value}} \times 100$`], solution: [md`By calculator $${root(`${N.n}`)}$ is $${fmtDP(truth, 5)}$`, md`$\dfrac{\left|${fmtDP(e10, 5)} - ${fmtDP(truth, 5)}\right|}{${fmtDP(truth, 5)}} \times 100$, which is $${answerTex(PC)}$`] }),
      ],
      params: { q, A, b, x0: x0.value, N: N.value },
    };
  },
  verify(inst) {
    const { q, A, b, x0, N } = inst.params as Record<string, number>;
    const f = (x: number) => (A + b * x) ** (1 / q);
    const s = (x: number) => evaluate(exprOf(inst, 0), { x });
    for (const u of [0.002, -0.0015]) expect(Math.abs(s((u * A) / b) - f((u * A) / b)) < 1e-8 * f(0), 'series matches the root near 0');
    expectClose(evaluate((inst.parts[1].answer as IntervalSpec).set[0].hi), A / Math.abs(b), 'validity');
    expectClose(N, 10 ** q * (A + b * x0), 'N');
    expectClose(numOf(inst, 2), 10 * s(x0), 'estimate');
    expectClose(numOf(inst, 3), Math.abs((10 * s(x0)) / N ** (1 / q) - 1) * 100, 'percentage error', 1e-6);
  },
});

// ---------------------------------------------------------------- √((1 + ax)/(1 − bx))
const quotient = defineTemplate({
  id: 'p2.4.square-root-of-a-quotient',
  family: 'p2.4.binomial-approximation',
  title: 'Expand √((1 + ax)/(1 − bx)) as a product of two expansions and use it to estimate a surd',
  spec: ['P4.1'],
  chapter: 'P2.4',
  sections: ['4.1', '4.2'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 5,
  marks: 11,
  time: 14,
  commands: ['Find', 'State', 'Hence'],
  tags: ['binomial expansion', 'product of expansions', 'validity', 'approximation', 'surds'],
  generate(r) {
    const a = r.int(1, 8),
      b = r.int(1, 6),
      s = r.int(3, 9);
    const m = s * s + b,
      t = m + a;
    r.require(a !== b && Math.abs(Math.sqrt(t) - Math.round(Math.sqrt(t))) > 1e-9 && m > 2.5 * Math.max(a, b));
    const s1 = series(half, a),
      s2 = series(half.neg(), -b);
    const tot = mulS(s1, s2);
    const x0 = Q.of(1, m);
    const est = tot.reduce((v, c, i) => v.add(c.mul(x0.pow(i))), Q.ZERO);
    const E: ExprSpec = ans.expr(ex(seriesTex(tot)), ['x']);
    const V = symmetric(Q.of(1, Math.max(a, b)));
    r.require(Math.abs(s * est.value - Math.sqrt(t)) < 0.02);
    const EST: NumericSpec = ans.num(s * est.value, { dp: 4 });
    const ax = kx(a),
      bx = kx(b);
    const fT = `\\sqrt{\\dfrac{1 + ${ax}}{1 - ${bx}}}`;
    const plusS = addS(s1, scaleS(-1, [Q.ONE, Q.ZERO, Q.ZERO]), s2);
    const xx = [s1[2], s1[1].mul(s2[1]), s2[2]];
    const signed = (q: Q, first = false) => (first ? q.toLatex() : `${q.sign < 0 ? ' - ' : ' + '}${q.abs().toLatex()}`);
    return {
      stem: md`$\mathrm{f}(x) = ${fT}$`,
      parts: [
        part({ label: 'a', marks: 6, prompt: md`Find the series expansion of $\mathrm{f}(x)$, in ascending powers of $x$, up to and including the term in $x^{2}$.`, answer: E, scheme: [B1(md`$\mathrm{f}(x) = \left(1 + ${ax}\right)^{\frac{1}{2}}\left(1 - ${bx}\right)^{-\frac{1}{2}}$`), M1('Expands one bracket up to the term in x²'), A1(md`$${seriesTex(s1)}$`), A1(md`$${seriesTex(s2)}$`), dM1('Multiplies the two expansions, keeping every term up to x²'), A1(md`$${answerTex(E)}$`)], hints: [md`Write $\mathrm{f}(x)$ as a product: $\left(1 + ${ax}\right)^{\frac{1}{2}}\left(1 - ${bx}\right)^{-\frac{1}{2}}$.`, md`$\left(1 + ${ax}\right)^{\frac{1}{2}} = ${seriesTex(s1)} + \dots$ and $\left(1 - ${bx}\right)^{-\frac{1}{2}} = ${seriesTex(s2)} + \dots$`, md`The $x^{2}$ term of the product comes from three pairs of terms.`], errors: [err('added', ans.expr(ex(seriesTex(plusS)), ['x']), md`The two expansions are multiplied, so there is also an $x^{2}$ term from $x \times x$.`, 4)], solution: [md`$\left(1 + ${ax}\right)^{\frac{1}{2}} = ${seriesTex(s1)} + \dots$`, md`$\left(1 - ${bx}\right)^{-\frac{1}{2}} = ${seriesTex(s2)} + \dots$`, md`In the product, the coefficient of $x$ is $${s1[1].toLatex()}${signed(s2[1])} = ${tot[1].toLatex()}$ and the coefficient of $x^{2}$ is $${signed(xx[0], true)}${signed(xx[1])}${signed(xx[2])} = ${tot[2].toLatex()}$`, md`$\mathrm{f}(x) = ${answerTex(E)} + \dots$`] }),
        part({ label: 'b', marks: 1, prompt: md`State the set of values of $x$ for which the expansion is valid.`, answer: V, scheme: [B1(md`$${answerTex(V)}$`)], hints: [md`You need $|${ax}| < 1$ and $|${bx}| < 1$.`, 'Both expansions must be valid.', 'Take the smaller range.'], solution: [md`$|${ax}| < 1$ and $|${bx}| < 1$ must both hold, so $${answerTex(V)}$`] }),
        part({ label: 'c', marks: 4, prompt: md`By substituting $x = \dfrac{1}{${m}}$ into both sides, find an estimate for $\sqrt{${t}}$, to 4 decimal places.`, answer: EST, scheme: [M1(md`Substitutes $x = \frac{1}{${m}}$ into $\mathrm{f}(x)$`), A1(md`$\mathrm{f}\left(\frac{1}{${m}}\right) = \sqrt{\dfrac{${t}}{${s * s}}} = \dfrac{\sqrt{${t}}}{${s}}$`), dM1(md`Substitutes $x = \frac{1}{${m}}$ into the expansion and multiplies by $${s}$`), A1(md`$${answerTex(EST)}$`)], hints: [md`Simplify $\dfrac{1 + \frac{${a}}{${m}}}{1 - \frac{${b}}{${m}}}$ by multiplying the top and bottom by $${m}$.`, md`$\mathrm{f}\left(\frac{1}{${m}}\right) = \dfrac{\sqrt{${t}}}{${s}}$`, md`Substitute $x = \frac{1}{${m}}$ into the expansion, then multiply by $${s}$.`], errors: [err('not-multiplied', ans.num(est.value, { dp: 4 }), md`That is an estimate for $\dfrac{\sqrt{${t}}}{${s}}$. Multiply by $${s}$.`, 2)], solution: [md`$\mathrm{f}\left(\frac{1}{${m}}\right) = \sqrt{\dfrac{${m} + ${a}}{${m} - ${b}}} = \sqrt{\dfrac{${t}}{${s * s}}} = \dfrac{\sqrt{${t}}}{${s}}$`, md`The expansion gives $${seriesTex(tot).split('x^{2}').join(`\\left(\\tfrac{1}{${m}}\\right)^{2}`).split('x').join(`\\left(\\tfrac{1}{${m}}\\right)`)}$, which is $${fmtNum(est.value, 7)}$`, md`$\sqrt{${t}}$ is about $${s} \times ${fmtNum(est.value, 7)}$, so the estimate is $${answerTex(EST)}$`] }),
      ],
      params: { a, b, s, m, t },
    };
  },
  verify(inst) {
    const { a, b, s, m, t } = inst.params as Record<string, number>;
    const f = (x: number) => Math.sqrt((1 + a * x) / (1 - b * x));
    const g = (x: number) => evaluate(exprOf(inst, 0), { x });
    for (const x of [0.0005, -0.0004]) expect(Math.abs(g(x) - f(x)) < 3e-7, 'series matches f near 0');
    expectClose(evaluate((inst.parts[1].answer as IntervalSpec).set[0].hi), Math.min(1 / a, 1 / b), 'validity');
    expectClose(s * f(1 / m), Math.sqrt(t), 'the substitution gives the surd');
    expectClose(numOf(inst, 2), s * g(1 / m), 'estimate');
    expect(Math.abs(numOf(inst, 2) - Math.sqrt(t)) < 0.03, 'a good estimate');
  },
});

// ---------------------------------------------------------------- partial fractions with a repeated factor, then expand
const repeated = defineTemplate({
  id: 'p2.4.repeated-factor-partial-fractions-expand',
  family: 'p2.4.binomial-partial-fractions',
  title: 'Partial fractions with a repeated factor, then a series expansion and its validity',
  spec: ['P4.1', 'P2.10'],
  chapter: 'P2.4',
  sections: ['4.3'],
  level: 'A2',
  paper: [1, 2],
  difficulty: 5,
  marks: 12,
  time: 15,
  commands: ['Find', 'Hence', 'State'],
  tags: ['partial fractions', 'repeated factor', 'binomial expansion', 'validity'],
  generate(r) {
    const a = r.pick([1, -1, 2, -2, 3, -3]),
      b = r.pick([1, -1, 2, -2, 3, -3]);
    const A = r.intNZ(-5, 5),
      B = r.intNZ(-4, 4),
      C = r.intNZ(-5, 5);
    r.require(Math.abs(a) !== Math.abs(b));
    // numerator A(1 + bx)² + B(1 + ax)(1 + bx) + C(1 + ax)
    const n0 = A + B + C,
      n1 = 2 * A * b + B * (a + b) + C * a,
      n2 = A * b * b + B * a * b;
    r.require(n0 !== 0 && Math.abs(n1) < 40 && (n1 !== 0 || n2 !== 0));
    const numT = sumTex([[n2, 'x^{2}'], [n1, 'x'], [n0, '']]);
    const la = one(a),
      lb = one(b);
    const den = `\\left(${la}\\right)\\left(${lb}\\right)^{2}`;
    const fr = (c: number, d: string, first = false) => `${first ? (c < 0 ? '-' : '') : c < 0 ? ' - ' : ' + '}\\frac{${Math.abs(c)}}{${d}}`;
    const pfT = `${fr(A, la, true)}${fr(B, lb)}${fr(C, `\\left(${lb}\\right)^{2}`)}`;
    const lim = 0.8 / Math.max(Math.abs(a), Math.abs(b));
    const PF: ExprSpec = ans.expr(ex(pfT), ['x'], { domain: { x: [-lim, lim] }, forms: [PARTIAL_FRACTIONS] });
    const sA = scaleS(A, series(Q.of(-1), a)),
      sB = scaleS(B, series(Q.of(-1), b)),
      sC = scaleS(C, series(Q.of(-2), b));
    const tot = addS(sA, sB, sC);
    r.require(!tot.some((q) => q.isZero) && tot.every((q) => Math.abs(q.value) < 200));
    const E: ExprSpec = ans.expr(ex(seriesTex(tot)), ['x']);
    const V = symmetric(Q.of(1, Math.max(Math.abs(a), Math.abs(b))));
    const lost = addS(sA, sB, scaleS(C, series(Q.of(-1), b)));
    const xa = Q.of(-1, a),
      xb = Q.of(-1, b);
    const N = (x: Q) => x.mul(x).mul(n2).add(x.mul(n1)).add(n0);
    const p = (c: number, body: string) => `${coefBody(c, body)}`;
    return {
      stem: md`$\mathrm{f}(x) = \dfrac{${numT}}{${den}}$`,
      parts: [
        part({ label: 'a', marks: 5, prompt: md`Express $\mathrm{f}(x)$ in partial fractions.`, answer: PF, scheme: [B1(md`Correct form $\dfrac{A}{${la}} + \dfrac{B}{${lb}} + \dfrac{C}{\left(${lb}\right)^{2}}$`), M1(md`$${numT} = A\left(${lb}\right)^{2} + B\left(${la}\right)\left(${lb}\right) + C\left(${la}\right)$`), A1(md`One of $A = ${A}$, $B = ${B}$, $C = ${C}$`), A1('A second correct constant'), A1(md`$${pfT}$`)], hints: [md`The factor $\left(${lb}\right)$ is repeated, so you need three fractions.`, md`$${numT} = A\left(${lb}\right)^{2} + B\left(${la}\right)\left(${lb}\right) + C\left(${la}\right)$`, md`Use $x = ${xa.toLatex()}$ to find $A$ and $x = ${xb.toLatex()}$ to find $C$. Then use $x = 0$ to find $B$.`], solution: [md`$${numT} = A\left(${lb}\right)^{2} + B\left(${la}\right)\left(${lb}\right) + C\left(${la}\right)$`, md`$x = ${xa.toLatex()}$: $\;${N(xa).toLatex()} = ${coefBody(Q.of(a - b, a).pow(2), 'A')}$, so $A = ${A}$`, md`$x = ${xb.toLatex()}$: $\;${N(xb).toLatex()} = ${coefBody(Q.of(b - a, b), 'C')}$, so $C = ${C}$`, md`$x = 0$: $\;${n0} = A + B + C$, so $B = ${B}$`, md`$\mathrm{f}(x) = ${answerTex(PF)}$`] }),
        part({ label: 'b', marks: 6, prompt: md`Hence find the series expansion of $\mathrm{f}(x)$, in ascending powers of $x$, up to and including the term in $x^{2}$.`, answer: E, scheme: [M1(md`Writes each fraction with a negative power, e.g. $${p(C, `\\left(${lb}\\right)^{-2}`)}$`), A1(md`$${p(A, `\\left(${la}\\right)^{-1}`)} = ${seriesTex(sA)}$`), A1(md`$${p(B, `\\left(${lb}\\right)^{-1}`)} = ${seriesTex(sB)}$`), A1(md`$${p(C, `\\left(${lb}\\right)^{-2}`)} = ${seriesTex(sC)}$`), dM1('Adds the three expansions'), A1(md`$${answerTex(E)}$`)], hints: [md`Write $\mathrm{f}(x) = ${p(A, `\\left(${la}\\right)^{-1}`)}${B < 0 ? ' - ' : ' + '}${p(Math.abs(B), `\\left(${lb}\\right)^{-1}`)}${C < 0 ? ' - ' : ' + '}${p(Math.abs(C), `\\left(${lb}\\right)^{-2}`)}$.`, md`$(1 + u)^{-1} = 1 - u + u^{2} - \dots$ and $(1 + u)^{-2} = 1 - 2u + 3u^{2} - \dots$`, 'Expand all three, then collect the constants, the x terms and the x² terms.'], errors: [err('square-ignored', ans.expr(ex(seriesTex(lost)), ['x']), md`The last fraction has $\left(${lb}\right)^{2}$ underneath, so its power is $-2$.`, 3)], solution: [md`$${p(A, `\\left(${la}\\right)^{-1}`)} = ${seriesTex(sA)} + \dots$`, md`$${p(B, `\\left(${lb}\\right)^{-1}`)} = ${seriesTex(sB)} + \dots$`, md`$${p(C, `\\left(${lb}\\right)^{-2}`)} = ${seriesTex(sC)} + \dots$`, md`Adding: $\mathrm{f}(x) = ${answerTex(E)} + \dots$`] }),
        part({ label: 'c', marks: 1, prompt: md`State the set of values of $x$ for which this expansion is valid.`, answer: V, scheme: [B1(md`$${answerTex(V)}$`)], hints: [md`You need $|${kx(a)}| < 1$ and $|${kx(b)}| < 1$.`, 'Every expansion you used must be valid.', 'Take the smaller range.'], solution: [md`$|${kx(a)}| < 1$ and $|${kx(b)}| < 1$ must both hold, so $${answerTex(V)}$`] }),
      ],
      params: { a, b, n0, n1, n2 },
    };
  },
  verify(inst) {
    const { a, b, n0, n1, n2 } = inst.params as Record<string, number>;
    const f = (x: number) => (n2 * x * x + n1 * x + n0) / ((1 + a * x) * (1 + b * x) ** 2);
    for (const x of [0.11, -0.17, 0.23]) expectClose(evaluate(exprOf(inst, 0), { x }) + 1000, f(x) + 1000, 'partial fractions', 1e-10);
    for (const x of [0.0002, -0.0002]) expect(Math.abs(evaluate(exprOf(inst, 1), { x }) - f(x)) < 3e-8, 'series matches f near 0');
    expectClose(evaluate((inst.parts[2].answer as IntervalSpec).set[0].hi), Math.min(1 / Math.abs(a), 1 / Math.abs(b)), 'validity');
  },
});

const templates: Template[] = [coefficient, combined, rootEstimate, quotient, repeated];
export default templates;
