/**
 * Summaries: a short plain-text note of what you did since your last summary, to paste into a
 * revision planner. It covers time, topics and questions, accuracy, the predicted grade and its
 * trend, your weakest chapters, and one thing to focus on next.
 *
 * Asking for a summary saves it, and the next one starts from there. The first one covers today.
 * Saved summaries are kept as written (a history you can copy from again) and synced with your
 * account, so "since your last summary" means the same on every device.
 */
import { spentMs } from './question-clock';
import type { Attempt, SetRecord } from '../storage/types';
import { getStore } from '../storage';
import { notifyProgress } from '../progress/record';
import { CHAPTER_BY_REF } from '../content/chapters';
import { SPEC_BY_REF } from '../content/spec';
import { isASPaper } from '../content/past-papers';
import { groupBy, mastery, scoreOf } from '../progress/mastery';
import { predict, type MockResult, type Prediction } from './grades';
import { isASMock, type Course } from './course';
import { focusTopic } from './plan';
import { finishedPapers, type PaperResults } from './paper-results';
import { setMarks } from './sets';
import { SUMMARIES_KEY, keepNewest, summaryList, type SummaryRecord, type SummaryRecords } from './summary-records';

export { summaryList, type SummaryRecord, type SummaryRecords } from './summary-records';

const MINUTE = 60_000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Local midnight at the start of t's day, `add` days on. */
const midnight = (t: number, add = 0) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + add).getTime();
};

/** "Wed 9 Dec 2026" (or without the year). */
export function dateText(t: number, year = true): string {
  const d = new Date(t);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${year ? ` ${d.getFullYear()}` : ''}`;
}

/** "18:40". */
const clock = (t: number) => {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** "Tue 8 Dec, 18:40" (with the year if it isn't this year's). */
export function whenText(t: number, now = Date.now()): string {
  return `${dateText(t, new Date(t).getFullYear() !== new Date(now).getFullYear())}, ${clock(t)}`;
}

/** "P1 ch5 Straight line graphs". */
export function chapterLabel(ref: string): string {
  const c = CHAPTER_BY_REF.get(ref as never);
  return c ? `${c.book} ch${c.n} ${c.title}` : ref;
}

/** Time actually spent on a question: one left open for hours counts as at most 10 minutes a mark. */
const practisedMs = (a: Attempt) => Math.max(0, Math.min(spentMs(a), Math.max(1, a.marks) * 10 * MINUTE));

export interface Tally {
  questions: number;
  got: number;
  of: number;
  ms: number;
}

const tally = (as: Attempt[]): Tally => ({
  questions: as.length,
  got: as.reduce((t, a) => t + scoreOf(a), 0),
  of: as.reduce((t, a) => t + a.marks, 0),
  ms: as.reduce((t, a) => t + practisedMs(a), 0),
});

export const pctOf = (t: { got: number; of: number }) => (t.of ? Math.round((100 * t.got) / t.of) : null);

/** "42 min", "1 h 5 min", "2 h". */
export function timeText(ms: number): string {
  const m = Math.round(ms / MINUTE);
  if (!m) return ms > 0 ? 'under 1 min' : '0 min';
  const h = Math.floor(m / 60);
  return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
}

/** Finished mock papers (from sets) and real past papers for your course, for the predicted grade. */
export function gradedPapers(sets: SetRecord[], attempts: Attempt[], results: PaperResults | null, course: Course): MockResult[] {
  const as = course === 'as';
  const mocks = sets
    .filter((s) => s.kind === 'mock' && s.status === 'finished' && isASMock(s.paper) === as)
    .map((s) => ({ got: attempts.filter((a) => a.setId === s.id).reduce((t, a) => t + scoreOf(a), 0), of: setMarks(s.items), finishedAt: s.finishedAt ?? s.createdAt, kind: 'mock' as const }));
  const papers = results
    ? finishedPapers(results)
        .filter((p) => isASPaper(p.id) === as)
        .map((p) => ({ got: p.got, of: p.of, finishedAt: p.finishedAt, kind: 'paper' as const }))
    : [];
  return [...mocks, ...papers];
}

export interface SummaryInput {
  attempts: Attempt[];
  /** finished mocks and real past papers ({@link gradedPapers}) */
  graded: MockResult[];
  /** real past paper marks (where they lose you marks feeds the suggested focus) */
  papers: PaperResults;
  course: Course;
}

export interface WeakChapter {
  chapter: string;
  label: string;
  mastery: number;
  /** its weakest spec point, when the chapter's questions cover more than one */
  spec?: { ref: string; title: string };
}

export interface Summary {
  /** the period: after `from` (the last summary, or the start of the first one's day), up to `to` */
  from: number;
  to: number;
  /** there was no summary before this one */
  first: boolean;
  period: Tally;
  /** Monday to `to` */
  week: Tally;
  /** everything up to `to` */
  overall: Tally;
  /** chapters practised in the period, most questions first */
  chapters: { chapter: string; label: string; questions: number; pct: number | null; ms: number }[];
  /**
   * the predicted grade, and what it was to compare with: at the last summary when a paper was
   * finished since, otherwise before the latest paper
   */
  grade: { now: Prediction; before: Prediction | null; since: 'summary' | 'paper'; latestAt: number } | null;
  weakest: WeakChapter[];
  focus: { chapter: string; label: string; why: string } | null;
}

/** The summary of what was done after `from` (null: the first one, which covers `to`'s day) up to `to`. */
export function buildSummary(input: SummaryInput, from: number | null, to: number): Summary {
  const start = from ?? midnight(to);
  const d = new Date(to);
  const monday = midnight(to, -((d.getDay() + 6) % 7));
  const upTo = input.attempts.filter((a) => a.finishedAt <= to);
  const inPeriod = upTo.filter((a) => a.finishedAt > start);

  const chapters = [...groupBy(inPeriod, (a) => a.chapter).entries()]
    .map(([chapter, as]) => ({ chapter, label: chapterLabel(chapter), questions: as.length, pct: pctOf(tally(as)), ms: tally(as).ms }))
    .sort((a, b) => b.questions - a.questions || a.label.localeCompare(b.label));

  const graded = input.graded.filter((g) => g.finishedAt <= to).sort((a, b) => b.finishedAt - a.finishedAt);
  const now = predict(graded, undefined, input.course);
  // compare with the grade at the last summary if a paper was finished since, else before the latest paper
  const atSummary = from !== null && graded.some((g) => g.finishedAt > from) ? predict(graded.filter((g) => g.finishedAt <= from), undefined, input.course) : null;
  const grade = now
    ? { now, before: atSummary ?? predict(graded.slice(1), undefined, input.course), since: atSummary ? ('summary' as const) : ('paper' as const), latestAt: graded[0].finishedAt }
    : null;

  const weakest = [...groupBy(upTo, (a) => a.chapter).entries()]
    .filter(([, as]) => as.length >= 2)
    .map(([chapter, as]): WeakChapter => {
      const specs = [...groupBy(as, (a) => a.spec).entries()].map(([ref, sa]) => ({ ref, m: mastery(sa) ?? 1 })).sort((a, b) => a.m - b.m || a.ref.localeCompare(b.ref));
      const spec = specs.length > 1 ? SPEC_BY_REF.get(specs[0].ref as never) : undefined;
      return { chapter, label: chapterLabel(chapter), mastery: mastery(as) ?? 0, ...(spec ? { spec: { ref: spec.ref, title: spec.title } } : {}) };
    })
    .sort((a, b) => a.mastery - b.mastery || a.label.localeCompare(b.label))
    .slice(0, 3);

  const papersThen = Object.fromEntries(Object.entries(input.papers).filter(([, r]) => r.updatedAt <= to));
  const f = focusTopic(upTo, papersThen);

  return {
    from: start,
    to,
    first: from === null,
    period: tally(inPeriod),
    week: tally(upTo.filter((a) => a.finishedAt >= monday)),
    overall: tally(upTo),
    chapters,
    grade,
    weakest,
    focus: f ? { chapter: f.chapter, label: chapterLabel(f.chapter), why: f.why } : null,
  };
}

const pctText = (p: number | null) => (p === null ? '–' : `${p}%`);

function gradeText(g: Summary['grade'], to: number): string {
  if (!g) return "Predicted grade: none yet (finish a mock paper or enter a real past paper's marks)";
  const { now, before } = g;
  const on = now.papers === 1 ? 'your last paper' : `your last ${now.papers} papers`;
  const head = `Predicted grade: ${now.grade} (${Math.round(100 * now.frac)}% of the marks on ${on})`;
  if (!before) return `${head}, no trend yet (only one paper so far)`;
  const was = Math.round(100 * before.frac),
    is = Math.round(100 * now.frac);
  const vs = g.since === 'summary' ? 'at your last summary' : `before your latest paper (${dateText(g.latestAt, new Date(g.latestAt).getFullYear() !== new Date(to).getFullYear())})`;
  if (is === was) return `${head}, steady: the same as ${vs}`;
  return `${head}, trending ${is > was ? 'up' : 'down'} from ${was}% (${before.grade}) ${vs}`;
}

/**
 * The plain text to copy. `link` turns an app path into a full address (for the suggested focus);
 * leave it out for no link.
 */
export function summaryText(s: Summary, link?: (path: string, query: Record<string, string>) => string): string {
  const p = s.period,
    w = s.week;
  const lines = [`Maths practice: ${dateText(s.to)}, ${clock(s.to)}`];
  lines.push(s.first ? 'Today so far:' : `Since my last summary (${whenText(s.from, s.to)}):`);
  lines.push(`Time practised: ${p.questions ? timeText(p.ms) : 'none'} (${timeText(w.ms)} this week)`);
  lines.push(`Questions: ${p.questions || 'none'} (${w.questions} this week)`);
  if (s.chapters.length) {
    lines.push('Topics:');
    for (const c of s.chapters) lines.push(`- ${c.label}: ${c.questions} ${c.questions === 1 ? 'question' : 'questions'}, ${pctText(c.pct)}`);
  }
  lines.push(`Accuracy: ${p.questions ? pctText(pctOf(p)) : 'no questions'} (${pctText(pctOf(w))} this week, ${pctText(pctOf(s.overall))} overall)`);
  lines.push(gradeText(s.grade, s.to));
  if (s.weakest.length) {
    lines.push('Weakest right now:');
    s.weakest.forEach((c, i) => lines.push(`${i + 1}. ${c.label}: ${Math.round(100 * c.mastery)}%${c.spec ? ` (weakest on ${c.spec.ref} ${c.spec.title})` : ''}`));
  } else lines.push('Weakest right now: not enough yet (do at least 2 questions in a chapter)');
  if (s.focus) {
    lines.push(`Next session: ${s.focus.label} (${s.focus.why})`);
    if (link) lines.push(link('/practice', { c: s.focus.chapter }));
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------- saved summaries

export async function loadSummaries(): Promise<SummaryRecords> {
  return (await getStore()).getSetting<SummaryRecords>(SUMMARIES_KEY, {});
}

/** Anything to report since `from`: a question finished, or a mock or past paper marked. */
export const somethingNew = (input: SummaryInput, from: number) => input.attempts.some((a) => a.finishedAt > from) || input.graded.some((g) => g.finishedAt > from);

let making: Promise<unknown> = Promise.resolve();

/**
 * Ask for a summary: makes and saves one covering what you did since your last summary, unless
 * there's nothing new since then (it gives back the last one instead, with `fresh` false).
 */
export function requestSummary(input: SummaryInput, link?: Parameters<typeof summaryText>[1], now = Date.now()): Promise<{ record: SummaryRecord; fresh: boolean }> {
  // one at a time, so two quick asks can't both save a summary of the same work
  const run = making.then(async () => {
    const store = await getStore();
    const all = await store.getSetting<SummaryRecords>(SUMMARIES_KEY, {});
    const last = summaryList(all)[0];
    if (last && !somethingNew(input, last.at)) return { record: last, fresh: false };
    const s = buildSummary(input, last?.at ?? null, now);
    const record: SummaryRecord = { from: s.from, at: now, questions: s.period.questions, pct: pctOf(s.period), ms: s.period.ms, text: summaryText(s, link), updatedAt: now };
    await store.putSetting(SUMMARIES_KEY, keepNewest({ ...all, [String(now)]: record }));
    notifyProgress();
    return { record, fresh: true };
  });
  making = run.catch(() => {});
  return run;
}
