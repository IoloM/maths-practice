/**
 * Re-check past answers after the checker gets better, so answers it wrongly turned down get the
 * marks they always deserved. Runs once per device for each improvement (a settings key), only
 * looks at the answers the improvement could change, and only ever raises a mark.
 *
 * 7 Dec 2026: "root" is read as a square root, so 1 ± root(6)/3 for 3x² − 6x + 1 = 0 is right.
 */
import { getStore } from '../storage';
import { notifyProgress } from './record';
import type { Attempt } from '../storage/types';
import type { FtValue } from '../engine/marking/types';

const DONE_KEY = 'remarked:root-as-sqrt';
const usedRoot = (r: unknown) => r !== null && r !== undefined && /root/i.test(JSON.stringify(r));
/** an answer that used "root" and wasn't given full marks */
const mightChange = (a: Attempt) => a.parts.some((p) => p.auto && p.auto.score < p.auto.max && usedRoot(p.response));

export async function remarkPastAnswers(): Promise<number> {
  const store = await getStore();
  if (await store.getSetting<boolean>(DONE_KEY, false)) return 0;
  const todo = (await store.allAttempts()).filter(mightChange);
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
          if (!p.auto || r.score <= p.auto.score || !usedRoot(p.response)) return p;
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
  await store.putSetting(DONE_KEY, true);
  if (changed) notifyProgress();
  return changed;
}
