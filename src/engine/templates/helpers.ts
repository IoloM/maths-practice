/** Authoring helpers so templates stay short and consistent. */
import { type Expr, tidy, toLatex } from '../core/expr';
import { Q } from '../core/rational';
import { fmtNum, texNum } from '../core/format';
import type {
  Accuracy,
  AnswerSpec,
  ChoiceSpec,
  CommonError,
  CoordSpec,
  Domain,
  EquationSpec,
  ExactSpec,
  ExprSpec,
  Form,
  HypothesisSpec,
  IntegralSpec,
  Interval,
  IntervalSpec,
  ListSpec,
  NumericSpec,
  SchemeLine,
  SelfSpec,
  VectorSpec,
} from '../marking/types';
import type { FollowThrough, Part, Template } from './types';
import { compare } from '../marking/compare';
import { canonicalResponse } from '../marking/mark';

/** Tagged template for LaTeX-heavy strings: backslashes are kept literally. */
export const md = String.raw;

/** A number to a power, bracketed when it's negative: (−3)^{2}, not −3^{2} (which is −9). */
export const powTex = (n: number | string, k: number | string = 2) => {
  const s = String(n).trim();
  return s.startsWith('-') ? `(${s})^{${k}}` : `${s}^{${k}}`;
};

/** A number in full: as a decimal if it ends, otherwise as a fraction (8/3, never 2.6666666667). */
export const exactTex = (x: number) => (/\.\d{7,}/.test(fmtNum(x)) ? Q.from(x).toLatex() : fmtNum(x));

/**
 * A table in a question. Each row is [label, ...values], the labels running down the first column
 * as on exam papers (x, Frequency, P(X = x)); on a phone a wide one turns upright. With `head`, the
 * first row goes across the top as column headings (give it an empty first cell for a two-way
 * table). It comes with blank lines round it, so it sits on its own wherever it goes in the text
 * (in md`…` too, where a written `\n` would stay a backslash and an n).
 */
export function table(rows: (string | number)[][], opts: { head?: boolean } = {}): string {
  const line = (r: (string | number)[]) => `| ${r.map((c) => String(c)).join(' | ')} |`;
  const out = rows.map(line);
  if (opts.head) out.splice(1, 0, `|${rows[0].map(() => '---').join('|')}|`);
  return `\n\n${out.join('\n')}\n\n`;
}

export function defineTemplate(t: Template): Template {
  return t;
}

// ---------- mark scheme lines ----------
const line =
  (code: string) =>
  (text: string, final?: boolean): SchemeLine => ({ code, text, ...(final !== undefined ? { final } : {}) });
export const M1 = line('M1');
export const M2 = line('M2');
export const dM1 = line('dM1');
export const A1 = line('A1');
export const A2 = line('A2');
export const A1ft = line('A1ft');
export const A1cso = line('A1*');
export const B1 = line('B1');
export const B2 = line('B2');
export const B1ft = line('B1ft');

// ---------- answer specs ----------
export const ans = {
  num(value: number, acc: Accuracy = { sf: 3 }, extra: Partial<NumericSpec> = {}): NumericSpec {
    return { type: 'numeric', value, acc, ...extra };
  },
  exact(value: Expr, forms?: Form[], extra: Partial<ExactSpec> = {}): ExactSpec {
    return { type: 'exact', value: tidy(value), forms, ...extra };
  },
  expr(value: Expr, vars: string[] = ['x'], extra: Partial<ExprSpec> = {}): ExprSpec {
    return { type: 'expr', value: tidy(value), vars, ...extra };
  },
  integral(value: Expr, v = 'x', domain?: Domain, extra: Partial<IntegralSpec> = {}): IntegralSpec {
    return { type: 'integral', value: tidy(value), v, domain, ...extra };
  },
  eq(lhs: Expr, rhs: Expr, vars: string[] = ['x', 'y'], forms?: Form[], extra: Partial<EquationSpec> = {}): EquationSpec {
    return { type: 'equation', lhs: tidy(lhs), rhs: tidy(rhs), vars, forms, ...extra };
  },
  list(items: (NumericSpec | ExactSpec)[], extra: Partial<ListSpec> = {}): ListSpec {
    return { type: 'list', items, ...extra };
  },
  coord(x: NumericSpec | ExactSpec, y: NumericSpec | ExactSpec, extra: Partial<CoordSpec> = {}): CoordSpec {
    return { type: 'coord', x, y, ...extra };
  },
  vec(comps: (NumericSpec | ExactSpec)[], extra: Partial<VectorSpec> = {}): VectorSpec {
    return { type: 'vector', comps, ...extra };
  },
  interval(set: Interval[], v = 'x', extra: Partial<IntervalSpec> = {}): IntervalSpec {
    return { type: 'interval', v, set, ...extra };
  },
  choice(options: string[], correct: number | number[], extra: Partial<ChoiceSpec> = {}): ChoiceSpec {
    return { type: 'choice', options, correct: Array.isArray(correct) ? correct : [correct], ...extra };
  },
  hyp(h: Omit<HypothesisSpec, 'type'>): HypothesisSpec {
    return { type: 'hypothesis', ...h };
  },
  self(model: string): SelfSpec {
    return { type: 'self', model };
  },
};

export function err(id: string, spec: AnswerSpec, feedback: string, marks = 0): CommonError {
  return { id, spec, feedback, marks };
}

export interface PartInput {
  label?: string;
  marks: number;
  prompt: string;
  answer: AnswerSpec;
  scheme: SchemeLine[];
  hints: [string, string, string];
  errors?: CommonError[];
  solution: string[];
  ft?: FollowThrough;
}

/**
 * Build a part. Common errors whose wrong answer happens to coincide with the correct
 * answer for this instance (e.g. p ↔ 1 − p when x = n/2) are dropped automatically.
 */
export function part(p: PartInput): Part {
  const errors = (p.errors ?? []).filter((e) => {
    try {
      const st = compare(p.answer, canonicalResponse(e.spec)).status;
      return st !== 'correct' && st !== 'accuracy';
    } catch {
      return false;
    }
  });
  return { ...p, label: p.label ?? '', errors } as Part;
}

// ---------- LaTeX snippets ----------
/** Expr → LaTeX (tidied). */
export const L = (e: Expr): string => toLatex(tidy(e));
/** Number → LaTeX. */
export const N = (x: number): string => texNum(x);
/** Rational → LaTeX. */
export const F = (q: Q | number): string => Q.from(q).toLatex();
/** " + 3" / " - 3" for building expressions inline (k ≠ 0). */
export function sgn(k: number | Q, body = ''): string {
  const q = Q.from(k);
  const a = q.abs();
  const coef = body && a.eq(1) ? '' : a.toLatex();
  return `${q.sign < 0 ? ' - ' : ' + '}${coef}${body}`;
}
/** Leading coefficient on a term: 1 → "", −1 → "-". */
export function lead(k: number | Q, body: string): string {
  const q = Q.from(k);
  if (body && q.eq(1)) return body;
  if (body && q.eq(-1)) return `-${body}`;
  return `${q.toLatex()}${body}`;
}
/** Interval helper. */
export function iv(lo: Expr, hi: Expr, loClosed: boolean, hiClosed: boolean): Interval {
  return { lo, hi, loClosed, hiClosed };
}

export const ACC3: Accuracy = { sf: 3 };
export const ACC4DP: Accuracy = { dp: 4 };
export const ACC_G: Accuracy = { sfRange: [2, 3] };
