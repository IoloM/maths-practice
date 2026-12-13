/**
 * "Work through everything": every question type in textbook order (chapter, then section, then
 * easiest first), one of each. Less than full marks on the first go brings up one more question of
 * the same type; after that second go you move on whatever the mark.
 *
 * Where you are is worked out from the questions you've answered in the run (attempts carry the
 * run's set id), so it's right on every device. The small record kept in settings holds the rest:
 * which time through it is, where you chose to carry on from, what you skipped, and the question on
 * screen, so leaving half way brings the same one back.
 */
import { BANK, type BankEntry } from '../content/bank-meta';
import { CHAPTERS, CHAPTER_BY_REF } from '../content/chapters';
import { scoreOf } from '../progress/mastery';
import type { Attempt } from '../storage/types';
import type { Course } from './course';
import type { Run } from './run-record';

export type { Run } from './run-record';

export const newRun = (round = 1): Run => ({ round, skipped: [], updatedAt: 0 });
/** the set id its attempts carry */
export const runSetId = (run: Run) => `through-${run.round}`;

const section = (t: BankEntry) => Number((t.sections?.[0] ?? '').split('.')[1]) || 0;

/** Every question type in the order you meet them. The explain-and-prove questions only have one version each, so they're left out. */
export function runOrder(course: Course): BankEntry[] {
  const chapter = new Map(CHAPTERS.map((c, i) => [c.ref as string, i]));
  return BANK.templates
    .filter((t) => !t.fixed && chapter.has(t.chapter) && (course !== 'as' || t.level === 'AS'))
    .sort((a, b) => chapter.get(a.chapter)! - chapter.get(b.chapter)! || section(a) - section(b) || a.difficulty - b.difficulty);
}

/** full: full marks, first or second go. moved: two goes without. again: one go without, so one more to come. */
export type TypeState = 'todo' | 'again' | 'full' | 'moved';

export const isFull = (a: Attempt) => !a.gaveUp && scoreOf(a) >= a.marks;

/** This run's attempts by question type, oldest first. */
export function runAttempts(run: Run, attempts: Attempt[]): Map<string, Attempt[]> {
  const id = runSetId(run);
  const m = new Map<string, Attempt[]>();
  for (const a of attempts) if (a.setId === id) m.set(a.templateId, [...(m.get(a.templateId) ?? []), a]);
  for (const as of m.values()) as.sort((a, b) => a.finishedAt - b.finishedAt);
  return m;
}

export function typeState(goes: Attempt[] | undefined): TypeState {
  if (!goes?.length) return 'todo';
  if (goes.some(isFull)) return 'full';
  return goes.length > 1 ? 'moved' : 'again';
}

export interface RunView {
  /** the next question type, or null when there's nothing left (skipped ones aside) */
  next: BankEntry | null;
  /** it's the second go at that type */
  again: boolean;
  /** this run's goes at the next type so far */
  goes: Attempt[];
  total: number;
  /** finished with: full marks, or two goes */
  done: number;
  full: number;
  /** skipped and not answered since */
  skipped: string[];
  /** per chapter, in order */
  chapters: { ref: string; total: number; done: number; full: number }[];
}

export function viewRun(run: Run, attempts: Attempt[], course: Course): RunView {
  const order = runOrder(course);
  const goes = runAttempts(run, attempts);
  const states = new Map(order.map((t) => [t.id, typeState(goes.get(t.id))]));
  const over = (t: BankEntry) => states.get(t.id) === 'full' || states.get(t.id) === 'moved';
  const skips = new Set(run.skipped);
  const at = run.from ? Math.max(0, order.findIndex((t) => t.chapter === run.from)) : 0;
  const next = [...order.slice(at), ...order.slice(0, at)].find((t) => !over(t) && !skips.has(t.id)) ?? null;
  const chapters = new Map<string, { ref: string; total: number; done: number; full: number }>();
  for (const t of order) {
    const c = chapters.get(t.chapter) ?? { ref: t.chapter, total: 0, done: 0, full: 0 };
    c.total++;
    if (over(t)) c.done++;
    if (states.get(t.id) === 'full') c.full++;
    chapters.set(t.chapter, c);
  }
  return {
    next,
    again: !!next && states.get(next.id) === 'again',
    goes: next ? (goes.get(next.id) ?? []) : [],
    total: order.length,
    done: order.filter(over).length,
    full: order.filter((t) => states.get(t.id) === 'full').length,
    skipped: order.filter((t) => skips.has(t.id) && !over(t)).map((t) => t.id),
    chapters: [...chapters.values()],
  };
}

/** The question left on screen, if it's still the one to do (same type, and not answered in this run). */
export function resumeSeed(run: Run, view: RunView): number | null {
  const n = run.now;
  return n && view.next && n.templateId === view.next.id && !view.goes.some((a) => a.seed === n.seed) ? n.seed : null;
}

/** Where a question type sits: "Pure Year 1 › 1 Algebraic expressions › 1.5 Surds". */
export function whereIs(t: BankEntry): { book: string; chapter: string; section: string } {
  const c = CHAPTER_BY_REF.get(t.chapter)!;
  const n = section(t);
  return { book: `${c.stream} Year ${c.year}`, chapter: `${c.n} ${c.title}`, section: n && c.sections[n - 1] ? `${c.n}.${n} ${c.sections[n - 1]}` : '' };
}
