/**
 * One go at a question, however many copies of it there are. A copy can come from another device, and
 * until 14 Dec 2026 ticking marks after the answer had been saved online changed its finish time, so
 * it came back as a second go. When you opened the question is what tells two goes apart.
 */
import type { Attempt } from './types';

export const goKey = (a: Attempt) => `${a.templateId}:${a.seed}:${a.startedAt}`;

const selfMarked = (a: Attempt) => a.parts.filter((p) => p.self).length;
/** its marks: a copy re-checked after the checker improved (progress/remark.ts) has more */
const scored = (a: Attempt) => a.parts.reduce((t, p) => t + Math.max(p.auto?.score ?? 0, p.self?.score ?? 0), 0);

/** The copy changed last wins; failing that the one with more self-marking, then more marks, then the first finished. */
const order = (a: Attempt, b: Attempt) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || selfMarked(b) - selfMarked(a) || scored(b) - scored(a) || a.finishedAt - b.finishedAt;

/** Two copies of the same go as one: the better copy's marks, and when it was first finished. */
export function mergeGo(a: Attempt, b: Attempt): Attempt {
  const best = order(a, b) <= 0 ? a : b;
  const first = a.finishedAt <= b.finishedAt ? a : b;
  if (best.finishedAt === first.finishedAt) return best;
  return { ...best, finishedAt: first.finishedAt, durationMs: best.updatedAt ? best.durationMs : first.durationMs };
}

/** Each go once, in order of finishing. */
export function oncePerGo(attempts: Attempt[]): Attempt[] {
  const m = new Map<string, Attempt>();
  for (const a of attempts) {
    const k = goKey(a);
    const had = m.get(k);
    m.set(k, had ? mergeGo(had, a) : a);
  }
  return m.size === attempts.length ? attempts : [...m.values()].sort((a, b) => a.finishedAt - b.finishedAt);
}
