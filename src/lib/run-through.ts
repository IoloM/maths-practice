/**
 * "Work through everything": every question type in textbook order (chapter, then section, then
 * easiest first), one of each. Less than full marks on the first go brings up one more question of
 * the same type; after that second go you move on whatever the mark. At the end you can go back to
 * the ones without full marks, one more go at each.
 *
 * A type you've already had full marks on, anywhere in the app, is left out: it counts as done from
 * the start. Starting again sets that aside, and gives you all of them.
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

export const newRun = (): Run => ({ round: 1, skipped: [], updatedAt: 0 });
/** From the top, with every question type in it again, whatever you've had full marks on. */
export const startOver = (run: Run, now = Date.now()): Run => ({ round: run.round + 1, since: now, skipped: [], updatedAt: 0 });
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

/** The types you've had full marks on, in any part of the app (since starting over, if you have). */
export function fullMarks(run: Run, attempts: Attempt[]): Set<string> {
  return new Set(attempts.filter((a) => a.finishedAt >= (run.since ?? 0) && isFull(a)).map((a) => a.templateId));
}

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
  /** it's not the first go at that type */
  again: boolean;
  /** this run's goes at the next type so far */
  goes: Attempt[];
  total: number;
  /** finished with: full marks, or two goes */
  done: number;
  full: number;
  /** of those, the ones left out because you'd had full marks on them outside the run */
  had: number;
  /** skipped and not answered since */
  skipped: string[];
  /** finished with, without full marks */
  missed: string[];
  /** per chapter, in order */
  chapters: RunChapter[];
}

export interface RunChapter {
  ref: string;
  total: number;
  done: number;
  full: number;
  skipped: number;
  /** minutes the rest should take, at a mark a minute or so */
  left: number;
}

export function viewRun(run: Run, attempts: Attempt[], course: Course): RunView {
  const order = runOrder(course);
  const goes = runAttempts(run, attempts);
  const best = fullMarks(run, attempts);
  const states = new Map<string, TypeState>(order.map((t) => [t.id, best.has(t.id) ? 'full' : typeState(goes.get(t.id))]));
  const over = (t: BankEntry) => states.get(t.id) === 'full' || states.get(t.id) === 'moved';
  const skips = new Set(run.skipped);
  const at = run.from ? Math.max(0, order.findIndex((t) => t.chapter === run.from)) : 0;
  const rest = [...order.slice(at), ...order.slice(0, at)].filter((t) => !skips.has(t.id));
  const oneMore = (t: BankEntry) => states.get(t.id) === 'moved' && goes.get(t.id)!.length < 2 + (run.extra ?? 0);
  const next = rest.find((t) => !over(t)) ?? rest.find(oneMore) ?? null;
  const chapters = new Map<string, RunChapter>();
  for (const t of order) {
    const c = chapters.get(t.chapter) ?? { ref: t.chapter, total: 0, done: 0, full: 0, skipped: 0, left: 0 };
    c.total++;
    if (over(t)) c.done++;
    else {
      c.left += t.time;
      if (skips.has(t.id)) c.skipped++;
    }
    if (states.get(t.id) === 'full') c.full++;
    chapters.set(t.chapter, c);
  }
  return {
    next,
    again: !!next && states.get(next.id) !== 'todo',
    goes: next ? (goes.get(next.id) ?? []) : [],
    total: order.length,
    done: order.filter(over).length,
    full: order.filter((t) => states.get(t.id) === 'full').length,
    had: order.filter((t) => best.has(t.id) && !goes.get(t.id)?.some(isFull)).length,
    skipped: order.filter((t) => skips.has(t.id) && !over(t)).map((t) => t.id),
    missed: order.filter((t) => states.get(t.id) === 'moved').map((t) => t.id),
    chapters: [...chapters.values()],
  };
}

/** "about 40 min", "about 2½ hours" */
export function aboutTime(minutes: number): string {
  if (minutes < 60) return `about ${Math.max(5, Math.round(minutes / 5) * 5)} min`;
  const halves = Math.round(minutes / 30);
  return `about ${Math.floor(halves / 2)}${halves % 2 ? '½' : ''} ${halves === 2 ? 'hour' : 'hours'}`;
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
