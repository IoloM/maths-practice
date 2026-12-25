/**
 * Re-check past answers after the checker gets better, so answers it wrongly turned down get the
 * marks they always deserved. Runs once per device for each improvement (a settings key), only
 * looks at the answers the improvement could change, and only ever raises a mark.
 *
 * 7 Dec 2026: "root" is read as a square root, so 1 ± root(6)/3 for 3x² − 6x + 1 = 0 is right.
 * 16 Dec 2026: sets of values are read however they're written, so {x < 3} U {x > 8} is right.
 */
import { getStore } from '../storage';
import { notifyProgress } from './record';
import type { AnswerSpec, FtValue } from '../engine/marking/types';

interface Improvement {
  key: string;
  /** could this answer be read better now? */
  touches: (response: unknown) => boolean;
  type?: AnswerSpec['type'];
}
const IMPROVEMENTS: Improvement[] = [
  { key: 'remarked:root-as-sqrt', touches: (r) => r !== null && r !== undefined && /root/i.test(JSON.stringify(r)) },
  // 12.35 for 12.3457 to 3 s.f.: more figures than asked, rounded right, was marked wrong
  { key: 'remarked:more-figures', touches: (r) => r !== null && r !== undefined && /\d\.\d{2,}/.test(JSON.stringify(r)) },
  // log_2(8) typed in the maths box comes out as \log_{_2}, which couldn't be read
  { key: 'remarked:log-base', touches: (r) => r !== null && r !== undefined && /log_\{\s*_/.test(JSON.stringify(r)) },
  // 61.4 m, £61.40, 21,000, 25%, ≈ 3.2: the dressing round a number made it "invalid"
  { key: 'remarked:units', touches: (r) => r !== null && r !== undefined && /[£€%≈~]|\\\\(?:pounds|approx|operatorname|text|mathrm|degree|frac)|\d,\d{3}|\d\s*[a-zA-Z]/.test(JSON.stringify(r)) },
  // x = 3 in a coordinate box, the whole point in one box, -15i in the i box
  { key: 'remarked:points', touches: (r) => Array.isArray(r) && r.some((x) => typeof x === 'string' && /[=,ijk]/.test(x)) },
  // f(x) = …, dy/dx = …, f'(x) = … before an expression
  { key: 'remarked:lhs', touches: (r) => typeof r === 'string' && /=/.test(r) },
  // the maths box's \placeholder{}, \mleft/\mright, \mid and an upright π are read (25 Dec 2026)
  { key: 'remarked:leftovers', touches: (r) => /placeholder|\\\\m(?:left|right|id)|\\\\(?:mathrm|text|operatorname)\{\\\\pi/.test(JSON.stringify(r ?? '')) },
  { key: 'remarked:set-notation', touches: (r) => typeof r === 'string' && /[<>≤≥≠∈∪{(\[]|\\(le|ge|lt|gt|ne|in|cup|lbrace|lbrack)/.test(r), type: 'interval' },
];

export async function remarkPastAnswers(): Promise<number> {
  const store = await getStore();
  const due: Improvement[] = [];
  for (const i of IMPROVEMENTS) if (!(await store.getSetting<boolean>(i.key, false))) due.push(i);
  if (!due.length) return 0;
  const touched = (r: unknown, type?: AnswerSpec['type']) => due.some((i) => (!type || !i.type || i.type === type) && i.touches(r));
  const todo = (await store.allAttempts()).filter((a) => a.parts.some((p) => p.auto && p.auto.score < p.auto.max && touched(p.response)));
  let changed = 0;
  if (todo.length) {
    const [{ loadTemplate }, { generateInstance }, { markPart }] = await Promise.all([import('../content/bank'), import('../engine/templates/validate'), import('../engine/marking/mark')]);
    for (const a of todo) {
      try {
        const inst = generateInstance(await loadTemplate(a.templateId), a.seed);
        // earlier parts' answers, for follow-through marks (as on the question page)
        const prev: Record<string, FtValue | undefined> = {};
        let better = false;
        const parts = a.parts.map((p, j) => {
          const part = inst.parts[j];
          if (!part || part.label !== p.label || p.response === null) return p;
          const r = markPart(part, p.response, prev);
          prev[part.label] = r.value ? { ...r.value, correct: r.verdict === 'correct' && !r.ft } : { correct: r.verdict === 'correct' };
          if (!p.auto || r.score <= p.auto.score || !touched(p.response, part.answer.type)) return p;
          better = true;
          return { ...p, auto: { ...p.auto, score: r.score, verdict: r.verdict, ft: r.ft, errorId: r.errorId } };
        });
        if (better) {
          await store.updateAttempt({ ...a, parts });
          changed++;
        }
      } catch {
        /* a question that no longer exists: leave it as it was */
      }
    }
  }
  for (const i of due) await store.putSetting(i.key, true);
  if (changed) notifyProgress();
  return changed;
}
