/**
 * "Work through everything": a quick check that you know it all. One question for each skill, in
 * textbook order (chapter, then section, then easiest first). Full marks ticks the skill off; anything
 * less puts it on your list to practise, and either way you move on. Question types that test the same
 * skill are grouped (content/skills.ts), so you only meet one of them.
 *
 * A skill you've already had full marks on, anywhere in the app, is left out: it counts as known from
 * the start. Starting again sets that aside, and checks every skill. Full marks later on, while
 * practising, take a skill off the list.
 *
 * Where you are is worked out from the questions you've answered in the run (attempts carry the
 * run's set id), so it's right on every device. The small record kept in settings holds the rest:
 * which time through it is, where you chose to carry on from, what you skipped, and the question on
 * screen, so leaving half way brings the same one back.
 */
import { BANK, type BankEntry } from '../content/bank-meta';
import { CHAPTERS, CHAPTER_BY_REF } from '../content/chapters';
import { SKILL_GROUPS } from '../content/skills';
import { scoreOf } from '../progress/mastery';
import type { Attempt } from '../storage/types';
import type { Course } from './course';
import type { Run } from './run-record';

export type { Run } from './run-record';

export const newRun = (): Run => ({ round: 1, skipped: [], updatedAt: 0 });
/** From the top, with every skill in it again, whatever you've had full marks on. */
export const startOver = (run: Run, now = Date.now()): Run => ({ round: run.round + 1, since: now, skipped: [], updatedAt: 0 });
/** the set id its attempts carry */
export const runSetId = (run: Run) => `through-${run.round}`;

export interface Skill {
  /** the question type asked to check it */
  id: string;
  name: string;
  check: BankEntry;
  /** every question type that tests it, the check included */
  types: BankEntry[];
}

const section = (t: BankEntry) => Number((t.sections?.[0] ?? '').split('.')[1]) || 0;

const GROUP_OF = new Map(SKILL_GROUPS.flatMap((g) => g.types.map((id) => [id, g] as const)));
const skillCache = new Map<Course, Skill[]>();

/** Every skill in the order you meet them. The explain-and-prove questions only have one version each, so they're left out. */
export function skillsFor(course: Course): Skill[] {
  const cached = skillCache.get(course);
  if (cached) return cached;
  const chapter = new Map(CHAPTERS.map((c, i) => [c.ref as string, i]));
  const types = new Map(BANK.templates.filter((t) => !t.fixed && chapter.has(t.chapter) && (course !== 'as' || t.level === 'AS')).map((t) => [t.id, t]));
  const skills: Skill[] = [];
  for (const g of SKILL_GROUPS) {
    const ts = g.types.map((id) => types.get(id)).filter((t): t is BankEntry => !!t);
    if (ts.length) skills.push({ id: ts[0].id, name: g.name, check: ts[0], types: ts });
  }
  for (const t of types.values()) if (!GROUP_OF.has(t.id)) skills.push({ id: t.id, name: t.title, check: t, types: [t] });
  skills.sort((a, b) => chapter.get(a.check.chapter)! - chapter.get(b.check.chapter)! || section(a.check) - section(b.check) || a.check.difficulty - b.check.difficulty);
  skillCache.set(course, skills);
  return skills;
}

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

/** A skill the run found you didn't have full marks on, and the question that showed it. */
export interface Gap {
  skill: Skill;
  last: Attempt;
}

export interface RunView {
  /** the next skill to check, or null when there's nothing left (skipped ones aside) */
  next: Skill | null;
  total: number;
  /** checked: known, or on the list to practise */
  done: number;
  known: number;
  /** of those, the ones left out because you'd had full marks on them outside the run */
  had: number;
  /** what to practise, in textbook order */
  gaps: Gap[];
  /** skipped and not answered since */
  skipped: string[];
  /** minutes the rest should take, at a mark a minute or so */
  left: number;
  /** per chapter, in order */
  chapters: RunChapter[];
}

export interface RunChapter {
  ref: string;
  total: number;
  done: number;
  known: number;
  gaps: number;
  skipped: number;
  left: number;
}

/**
 * The chapters the check covers: with a mock coming up, just the mock's (unless you chose everything),
 * as long as some skill is in them; otherwise null, meaning every chapter.
 */
export function runChapters(run: Pick<Run, 'scope'> | null | undefined, mock: { chapters: readonly string[] } | null, course: Course): Set<string> | null {
  if (!mock || run?.scope === 'all') return null;
  const only = new Set(mock.chapters);
  return skillsFor(course).some((s) => only.has(s.check.chapter)) ? only : null;
}

export function viewRun(run: Run, attempts: Attempt[], course: Course, only: ReadonlySet<string> | null = null): RunView {
  const skills = only ? skillsFor(course).filter((s) => only.has(s.check.chapter)) : skillsFor(course);
  const goes = runAttempts(run, attempts);
  const full = fullMarks(run, attempts);
  const skips = new Set(run.skipped);
  const missed = (s: Skill) => s.types.flatMap((t) => goes.get(t.id) ?? []).filter((a) => !isFull(a)).sort((a, b) => a.finishedAt - b.finishedAt);
  const state = new Map(skills.map((s) => [s.id, knows(s, full) ? 'known' : missed(s).length ? 'gap' : 'todo'] as const));
  const todo = (s: Skill) => state.get(s.id) === 'todo';
  const at = run.from ? Math.max(0, skills.findIndex((s) => s.check.chapter === run.from)) : 0;
  const next = [...skills.slice(at), ...skills.slice(0, at)].find((s) => todo(s) && !skips.has(s.id)) ?? null;
  const chapters = new Map<string, RunChapter>();
  for (const s of skills) {
    const c = chapters.get(s.check.chapter) ?? { ref: s.check.chapter, total: 0, done: 0, known: 0, gaps: 0, skipped: 0, left: 0 };
    c.total++;
    if (todo(s)) {
      c.left += s.check.time;
      if (skips.has(s.id)) c.skipped++;
    } else {
      c.done++;
      if (state.get(s.id) === 'known') c.known++;
      else c.gaps++;
    }
    chapters.set(s.check.chapter, c);
  }
  const known = skills.filter((s) => state.get(s.id) === 'known');
  return {
    next,
    total: skills.length,
    done: skills.filter((s) => !todo(s)).length,
    known: known.length,
    had: known.filter((s) => !s.types.some((t) => goes.get(t.id)?.some(isFull))).length,
    gaps: skills.filter((s) => state.get(s.id) === 'gap').map((skill) => ({ skill, last: missed(skill).at(-1)! })),
    skipped: skills.filter((s) => skips.has(s.id) && todo(s)).map((s) => s.id),
    left: skills.filter(todo).reduce((n, s) => n + s.check.time, 0),
    chapters: [...chapters.values()],
  };
}

/** "about 40 min", "about 2½ hours" */
export function aboutTime(minutes: number): string {
  if (minutes < 60) return `about ${Math.max(5, Math.round(minutes / 5) * 5)} min`;
  const halves = Math.round(minutes / 30);
  return `about ${Math.floor(halves / 2)}${halves % 2 ? '½' : ''} ${halves === 2 ? 'hour' : 'hours'}`;
}

/** The question left on screen, if it's still the one to do. */
export function resumeSeed(run: Run, view: RunView): number | null {
  const n = run.now;
  return n && view.next && n.templateId === view.next.id ? n.seed : null;
}

/** Where a question type sits: "Pure Year 1 › 1 Algebraic expressions › 1.5 Surds". */
export function whereIs(t: BankEntry): { book: string; chapter: string; section: string } {
  const c = CHAPTER_BY_REF.get(t.chapter)!;
  const n = section(t);
  return { book: `${c.stream} Year ${c.year}`, chapter: `${c.n} ${c.title}`, section: n && c.sections[n - 1] ? `${c.n}.${n} ${c.sections[n - 1]}` : '' };
}

/** The question types of a skill that show you know it: at least as hard as the one that checks it. */
export const provenBy = (skill: Skill) => skill.types.filter((t) => t.difficulty >= skill.check.difficulty);
/** You know it: full marks on one of those. */
export const knows = (skill: Skill, full: Set<string>) => provenBy(skill).some((t) => full.has(t.id));

/** Practice on these skills. Only the types that would take them off the list, so full marks always does. */
export const practiceQuery = (skills: Skill[]) => ({ t: skills.flatMap((s) => provenBy(s).map((t) => t.id)).join(','), from: 'gaps' });
