import type { MarkResult, SchemeLine } from '../engine/marking/types';
import { selfScore } from './self-mark';
import type { PartAttempt } from '../storage/types';

export { selfScore };
export { effectiveScore } from './score';

/**
 * wholePart: the app can't check this part's answer (a proof or explanation), so every line can be
 * self-awarded. claimed: you said your final answer is right though the checker didn't accept it,
 * so the final answer mark is yours to give too.
 */
export function partAttemptFrom(label: string, result: MarkResult | undefined, response: PartAttempt['response'], ticks: boolean[] | undefined, scheme: SchemeLine[], hints: number, wholePart = false, claimed = false): PartAttempt {
  const self = ticks && ticks.some(Boolean) ? { score: selfScore(scheme, ticks, wholePart || claimed), ticks: ticks.map((t, i) => (t ? i : -1)).filter((i) => i >= 0), ...(claimed ? { claimed: true } : {}) } : null;
  return {
    label,
    response: response ?? null,
    auto: result ? { score: result.score, max: result.max, verdict: result.verdict, errorId: result.errorId, ft: result.ft } : null,
    self,
    hints,
  };
}

export function formatDuration(ms: number): string {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  return m ? `${m} min ${s % 60} s` : `${s} s`;
}
