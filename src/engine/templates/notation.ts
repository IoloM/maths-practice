/**
 * Writing maths the way an exam paper does, whatever numbers a question came out with: x, not 1x;
 * 2 − t, not 2 + −1t; y − (−5), not y − −5; −4 with a minus sign, not a hyphen. Every question goes
 * through tidyInstance as it's made (validate.ts), and the question checks run notationIssues on what's left.
 */
import type { Generated } from './types';

/** what a coefficient of 1 can be dropped in front of. Not g or a: "1g" and "1a" show a mass of 1 kg. */
const VAR = String.raw`[b-fh-z](?![a-zA-Z])|\\(?:sqrt|sin|cos|tan|sec|cosec|cot|ln|log|theta|lambda|mu|alpha|beta|pi|mathbf)(?![a-zA-Z])`;
const COEF_1 = new RegExp(String.raw`(^|[\s({\[=+\-<>|&])1(?=${VAR})`, 'g');
const ZERO_TERM = new RegExp(String.raw`\s*[+-]\s*0(?:${VAR})(?:\^(?:\{[^{}]*\}|\d))?`, 'g');

/** One piece of LaTeX, tidied. */
export function tidyMath(tex: string): string {
  return (
    tex
      // x = 1√2 says what a coefficient is: leave a line that is about the 1 itself
      .replace(COEF_1, '$1')
      .replace(ZERO_TERM, '')
      // x² + 4x + 0 = 0
      .replace(/(?<=[a-z)}])\s*\+\s*0(?=\s*(?:$|[=<>+-]))/g, '')
      .replace(/\+\s*-\s*(?=[\d.a-zA-Z\\(])/g, '- ')
      // − −5 is a number being put in: − (−5). − −5x is a term: + 5x
      .replace(/-\s*-(\d+(?:\.\d+)?)(?![\d.]*\s*(?:[a-zA-Z^_{]|\\(?!right|\)|[a-z]*(?:times|div|cdot|Rightarrow|leq|geq|leqslant|geqslant|approx|quad|qquad))))/g, '- (-$1)')
      .replace(/-\s*-(?=[\d.a-zA-Z\\])/g, '+ ')
      .replace(/(?<![\w\\{])e\^\{1\}/g, 'e')
  );
}

/** Text with $maths$ in it, tidied. */
export function tidyText(src: string): string {
  return src
    .split(/(\$\$[\s\S]+?\$\$|(?<!\\)\$[^$]+?(?<!\\)\$)/)
    .map((piece, i) => {
      if (i % 2 === 0) return piece.replace(/(^|[\s(|])-(?=\d)/g, '$1−');
      const d = piece.startsWith('$$') ? 2 : 1;
      return piece.slice(0, d) + tidyMath(piece.slice(d, -d)) + piece.slice(-d);
    })
    .join('');
}

export function tidyInstance<T extends Generated>(g: T): T {
  return {
    ...g,
    stem: g.stem && tidyText(g.stem),
    parts: g.parts.map((p) => {
      const a = p.answer;
      return {
        ...p,
        prompt: tidyText(p.prompt),
        hints: p.hints.map(tidyText) as [string, string, string],
        solution: p.solution.map(tidyText),
        scheme: p.scheme.map((l) => ({ ...l, text: tidyText(l.text) })),
        errors: p.errors.map((e) => ({ ...e, feedback: tidyText(e.feedback) })),
        answer:
          a.type === 'self'
            ? { ...a, model: tidyText(a.model) }
            : a.type === 'choice'
              ? { ...a, options: a.options.map(tidyText) }
              : a.type === 'hypothesis'
                ? { ...a, conclusions: a.conclusions.map(tidyText) }
                : a,
      };
    }),
  };
}

/** Notation no exam paper would print. */
export function notationIssues(tex: string): string[] {
  const out: string[] = [];
  if (new RegExp(COEF_1.source).test(tex)) out.push('a coefficient of 1 is written');
  if (/[+-]\s*-\s*[\d.a-zA-Z\\]/.test(tex)) out.push('two signs in a row');
  if (/\d\.0*[1-9]\d{7,}/.test(tex)) out.push('an unrounded decimal');
  return out.map((m) => `${m}: ${tex.slice(0, 80)}`);
}
