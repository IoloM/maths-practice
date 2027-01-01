/**
 * The check the app runs straight away when someone reports a marking problem: how the checker read
 * each marked answer, and whether it really equals the answer (with a value where they differ). It
 * tells the person at once whether the checker was right, and goes with the report so it can be
 * fixed quickly when it wasn't.
 */
import type { Instance, Part } from '../engine/templates/types';
import type { MarkResult, Response } from '../engine/marking/types';
import { compare } from '../engine/marking/compare';
import { answerTex } from '../engine/marking/mark';
import { close, samplePoints } from '../engine/marking/equivalence';
import { evaluate, toLatex, type Expr } from '../engine/core/expr';

export type Finding = 'accepted' | 'accuracy' | 'differs' | 'unreadable' | 'unanswered' | 'unknown';

export interface PartCheck {
  /** which part (from 0) */
  index: number;
  /** '' for a single-part question */
  label: string;
  /** what was typed, as plain text */
  typed: string;
  /** how the checker read it (TeX) */
  readTex?: string;
  /** the answer, ready for MathText ($TeX$, or words for a multiple-choice answer) */
  answer: string;
  /** how it was marked at the time */
  verdict?: string;
  score?: number;
  max: number;
  finding: Finding;
  /** a sentence saying why (may hold $TeX$) */
  detail?: string;
}

/** Four significant figures, without trailing zeros. */
export const sig = (x: number) => (Number.isInteger(x) && Math.abs(x) < 1e7 ? String(x) : String(Number(x.toPrecision(4))));

export function typedText(r: Response | undefined): string {
  if (r === undefined || r === null) return '';
  if (typeof r === 'string') return r;
  if (Array.isArray(r)) return r.join(' ; ');
  return Object.entries(r)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' ; ');
}

/** Simple values to try first, so the example reads "when x = 2" rather than "when x = 1.8173". */
const NICE = [2, 3, 1.5, 0.5, 2.5, 4, 1, 5, 10, -1, -2];

function differingPoint(mine: Expr, answer: Expr, vars: string[], domain: Record<string, [number, number]> | undefined): { at: Record<string, number>; mine: number; answer: number } | null {
  const inside = (v: string, x: number) => {
    const d = domain?.[v];
    return d ? x >= d[0] && x <= d[1] : true;
  };
  const candidates: Record<string, number>[] = [];
  for (let i = 0; i < NICE.length; i++) {
    const p: Record<string, number> = {};
    vars.forEach((v, j) => (p[v] = NICE[(i + j) % NICE.length]));
    if (vars.every((v) => inside(v, p[v]))) candidates.push(p);
  }
  candidates.push(...samplePoints(vars, domain, 16, 'report'));
  for (const at of candidates) {
    const a = evaluate(answer, at);
    const m = evaluate(mine, at);
    if (Number.isFinite(a) && Number.isFinite(m) && !close(m, a)) return { at, mine: m, answer: a };
  }
  return null;
}

export function checkPart(part: Part, index: number, response: Response | undefined, result: MarkResult | undefined): PartCheck {
  const tex = part.answer.type === 'self' ? '' : answerTex(part.answer);
  const spec0 = part.answer;
  const typed =
    spec0.type === 'choice' && response !== undefined
      ? (Array.isArray(response) ? response : [String(response)]).map((i) => spec0.options[Number(i)] ?? String(i)).join('; ')
      : typedText(response);
  const base: PartCheck = { index, label: part.label, typed, answer: part.answer.type === 'choice' ? tex : `$${tex}$`, verdict: result?.verdict, score: result?.score, max: part.marks, finding: 'unknown' };
  if (part.answer.type === 'self') return base;
  let c;
  try {
    c = compare(part.answer, response);
  } catch {
    return base;
  }
  const spec = part.answer;
  const v = c.value;
  const readTex = v?.expr ? safeTex(v.expr) : v?.value !== undefined ? sig(v.value) : undefined;
  const out: PartCheck = { ...base, readTex };
  switch (c.status) {
    case 'unanswered':
      return { ...out, finding: 'unanswered' };
    case 'invalid':
      return { ...out, finding: 'unreadable', detail: c.messages[0] };
    case 'correct':
      return { ...out, finding: 'accepted', detail: 'The checker accepts this answer now.' };
    case 'accuracy':
      return { ...out, finding: 'accuracy', detail: c.messages[0] ?? 'The value is right, but not in the form or accuracy the question asks for.' };
    case 'scored':
      return out;
    case 'wrong': {
      let detail: string | undefined;
      try {
        if (spec.type === 'numeric' && v?.value !== undefined) detail = `Yours works out as $${sig(v.value)}$, but the answer is $${sig(spec.value)}$.`;
        else if (spec.type === 'exact' && v?.value !== undefined) detail = `Yours is about $${sig(v.value)}$, but the answer is about $${sig(evaluate(spec.value))}$.`;
        else if (spec.type === 'expr' && v?.expr) {
          const d = differingPoint(v.expr, spec.value, spec.vars, spec.domain);
          if (d) {
            const at = Object.entries(d.at)
              .map(([k, x]) => `${k} = ${sig(x)}`)
              .join(', ');
            detail = `When $${at}$, yours gives $${sig(d.mine)}$ but the answer gives $${sig(d.answer)}$, so they aren’t equal.`;
          }
        }
      } catch {
        /* no example: the verdict stands on its own */
      }
      return { ...out, finding: 'differs', detail: detail ?? c.messages[0] };
    }
  }
  return out;
}

const safeTex = (e: Expr) => {
  try {
    return toLatex(e);
  } catch {
    return undefined;
  }
};

/** Check every part that has been marked (unmarked parts are left alone: that would give answers away). */
export function checkParts(inst: Instance, parts: { response?: Response; result?: MarkResult }[]): PartCheck[] {
  return inst.parts.flatMap((p, i) => {
    const st = parts[i];
    if (!st?.result || st.result.verdict === 'invalid') return [];
    return [checkPart(p, i, st.response, st.result)];
  });
}

/**
 * As checkParts, but an answer the plain reader can't read is read again by the second reader first
 * (unusual LaTeX from the maths box), as marking does.
 */
export async function checkPartsFully(inst: Instance, parts: { response?: Response; result?: MarkResult }[]): Promise<PartCheck[]> {
  const checks = checkParts(inst, parts);
  const odd = checks.filter((c) => c.finding === 'unreadable' && c.typed.includes('\\'));
  if (!odd.length) return checks;
  try {
    const { ceNormalise } = await import('../engine/marking/ce-fallback');
    for (const c of odd) {
      const alt = await ceNormalise(c.typed);
      if (!alt) continue;
      const again = checkPart(inst.parts[c.index], c.index, alt, parts[c.index].result);
      checks[checks.indexOf(c)] = { ...again, typed: c.typed };
    }
  } catch {
    /* the second reader couldn't load: keep what the first made of it */
  }
  return checks;
}

/** One line for the whole check: did the checker get it right? */
export function verdictOf(checks: PartCheck[]): 'checker-right' | 'checker-wrong' | 'unclear' {
  const lost = checks.filter((c) => c.score !== undefined && c.score < c.max && c.finding !== 'unanswered');
  if (!lost.length) return 'unclear';
  if (lost.some((c) => c.finding === 'accepted')) return 'checker-wrong';
  if (lost.every((c) => c.finding === 'differs' || c.finding === 'accuracy')) return 'checker-right';
  return 'unclear';
}
