/**
 * The saved part of "Work through everything" (run-through.ts). Kept apart so syncing doesn't load the
 * question list.
 */
export interface Run {
  /** 1 the first time through; starting again adds one. Its attempts carry it (runSetId), so two devices that both start round 1 are on the same one. */
  round: number;
  /** when it was started over: full marks from before then no longer count, so every skill comes round again. Not set the first time through */
  since?: number;
  /** chapter you chose to carry on from; everything before it comes round again at the end */
  from?: string;
  /** skills you skipped, by the question type that checks them */
  skipped: string[];
  /** the question on screen */
  now?: { templateId: string; seed: number };
  /** with a mock coming up: check only its chapters (the default then), or everything */
  scope?: 'mock' | 'all';
  updatedAt: number;
}
/** by round, so it merges like the other synced settings: the highest round is the one you're on */
export type Runs = Record<string, Run>;
export const RUN_KEY = 'runThrough';

export const currentRun = (runs: Runs): Run | null => Object.values(runs).reduce<Run | null>((best, r) => (best && best.round >= r.round ? best : r), null);
