/**
 * Saved summaries (made in daily-summary.ts): kept as written, by when they were made, and synced
 * with your account. Kept apart so syncing doesn't load the summary maths.
 */
export interface SummaryRecord {
  /** the period it covers: after `from`, up to `at` (when it was made) */
  from: number;
  at: number;
  questions: number;
  pct: number | null;
  ms: number;
  /** the text as it was made */
  text: string;
  /** for syncing (records never change, so this is `at`) */
  updatedAt: number;
}
/** id (`at`) → summary */
export type SummaryRecords = Record<string, SummaryRecord>;
export const SUMMARIES_KEY = 'summaries';
/** summaries kept (oldest dropped first) */
export const SUMMARIES_KEPT = 300;

/** Only the newest {@link SUMMARIES_KEPT} (also applied after merging another device's copy). */
export function keepNewest(rs: SummaryRecords): SummaryRecords {
  const list = Object.values(rs).sort((a, b) => b.at - a.at);
  if (list.length <= SUMMARIES_KEPT) return rs;
  return Object.fromEntries(list.slice(0, SUMMARIES_KEPT).map((r) => [String(r.at), r]));
}

/** Newest first. */
export const summaryList = (rs: SummaryRecords) => Object.values(rs).sort((a, b) => b.at - a.at);
