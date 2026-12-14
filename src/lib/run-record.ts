/**
 * The saved part of "Work through everything" (run-through.ts). Kept apart so syncing doesn't load the
 * question list.
 */
export interface Run {
  /** 1 the first time through; starting again adds one. Its attempts carry it (runSetId), so two devices that both start round 1 are on the same one. */
  round: number;
  /** when it was started over: full marks from before then no longer count, so every type comes round again. Not set the first time through */
  since?: number;
  /** chapter you chose to carry on from; everything before it comes round again at the end */
  from?: string;
  /** question types you skipped */
  skipped: string[];
  /** how many times you've gone back, at the end, to the types without full marks: each allows one more go at them */
  extra?: number;
  /** the question on screen */
  now?: { templateId: string; seed: number };
  updatedAt: number;
}
/** by round, so it merges like the other synced settings: the highest round is the one you're on */
export type Runs = Record<string, Run>;
export const RUN_KEY = 'runThrough';

export const currentRun = (runs: Runs): Run | null => Object.values(runs).reduce<Run | null>((best, r) => (best && best.round >= r.round ? best : r), null);
