/**
 * When the planner summary (planner-summary.ts) was last copied, and what it covered. Synced with
 * your account, so a session copied on one device isn't copied again on another. Kept apart so
 * syncing doesn't load the summary maths.
 */
export interface PlannerCopy {
  /** it covered what was finished after `from`, up to `at` (when it was copied) */
  from: number;
  at: number;
  updatedAt: number;
}
/** just the one entry, 'last' (a record so it merges like the other synced settings) */
export type PlannerCopies = Record<string, PlannerCopy>;
export const PLANNER_COPY_KEY = 'plannerCopy';
