/**
 * Mocks and school tests: a name, a date and the chapters in it. The next one to come drives the
 * countdown on the home page, a check of just its skills in Work through everything, practice papers
 * on only its chapters, a Topics tab with its chapters weakest first, and the topic today's plan
 * picks. They're kept in settings, so they follow a signed-in person to their other devices.
 */
import { CHAPTERS, type Chapter } from '../content/chapters';
import type { PaperSpec } from './sets';
import { daysUntil } from './exams';
import { chapterInCourse, type Course } from './course';

export interface Mock {
  id: string;
  name: string;
  /** YYYY-MM-DD */
  date: string;
  /** chapter refs, e.g. 'P1.13', in textbook order */
  chapters: string[];
}
export interface NextMock extends Mock {
  /** whole days to go: 0 is today */
  days: number;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const ORDER = new Map(CHAPTERS.map((c, i) => [c.ref as string, i]));

/** The chapters in groups a mock is made of: Pure Year 1, Pure Year 2, Statistics Year 1 and so on. */
export interface ChapterGroup {
  name: string;
  chapters: Chapter[];
}
export function chapterGroups(course: Course = 'alevel'): ChapterGroup[] {
  const groups: ChapterGroup[] = [];
  for (const stream of ['Pure', 'Statistics', 'Mechanics'] as const)
    for (const year of [1, 2] as const) {
      const chapters = CHAPTERS.filter((c) => c.stream === stream && c.year === year && chapterInCourse(course, c.ref));
      if (chapters.length) groups.push({ name: `${stream} Year ${year}`, chapters });
    }
  return groups;
}

/** Chapters known to the app, once each, in textbook order. */
export const inOrder = (chapters: Iterable<string>): string[] => [...new Set(chapters)].filter((c) => ORDER.has(c)).sort((a, b) => ORDER.get(a)! - ORDER.get(b)!);

/** Only well-formed mocks: settings come from storage and from other devices. */
export function cleanMocks(x: unknown): Mock[] {
  if (!Array.isArray(x)) return [];
  return x.flatMap((m): Mock[] => {
    if (!m || typeof m !== 'object') return [];
    const { id, name, date, chapters } = m as Partial<Mock>;
    if (typeof id !== 'string' || typeof name !== 'string' || typeof date !== 'string' || !ISO.test(date) || !Array.isArray(chapters)) return [];
    const chs = inOrder(chapters.filter((c): c is string => typeof c === 'string'));
    return chs.length ? [{ id, name: name.trim() || 'Mock', date, chapters: chs }] : [];
  });
}

/** The soonest mock still to come (today counts), or null. */
export function nextMock(mocks: unknown, now = new Date()): NextMock | null {
  let best: NextMock | null = null;
  for (const m of cleanMocks(mocks)) {
    const days = daysUntil(m.date, now);
    if (days === null || days < 0) continue;
    if (!best || days < best.days) best = { ...m, days };
  }
  return best;
}

/** "your Pure mock" (a name that already says whose it is is left alone). */
export const yourMock = (name: string) => (/^(my|the|your|our)\s/i.test(name) ? name : `your ${name}`);

const joinAnd = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** "Pure Year 1 and Pure Year 2 chapters 1 to 7" (chapters are numbered as in the textbooks) */
export function describeChapters(chapters: readonly string[]): string {
  const set = new Set(chapters);
  const parts: string[] = [];
  for (const { name, chapters: all } of chapterGroups()) {
    const mine = all.filter((c) => set.has(c.ref));
    if (!mine.length) continue;
    if (mine.length === all.length) {
      parts.push(name);
      continue;
    }
    const ns = mine.map((c) => c.n);
    const runs: string[] = [];
    for (let i = 0; i < ns.length; ) {
      let j = i;
      while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++;
      runs.push(j === i ? `${ns[i]}` : j === i + 1 ? `${ns[i]}, ${ns[j]}` : `${ns[i]} to ${ns[j]}`);
      i = j + 1;
    }
    parts.push(`${name} chapter${mine.length === 1 ? '' : 's'} ${joinAnd(runs)}`);
  }
  return joinAnd(parts);
}

/**
 * Chapters from a short list: "P1" is every chapter of Pure Year 1, "P2.1-7" chapters 1 to 7 of Pure
 * Year 2, "SM1.3" one chapter. Used by links that fill in a mock for you.
 */
export function parseChapters(spec: string): string[] {
  const out: string[] = [];
  for (const part of spec.split(',').map((s) => s.trim())) {
    const m = /^(P1|P2|SM1|SM2)(?:\.(\d+)(?:-(\d+))?)?$/i.exec(part);
    if (!m) continue;
    const book = m[1].toUpperCase();
    const from = m[2] ? Number(m[2]) : 1;
    const to = m[3] ? Number(m[3]) : m[2] ? from : Infinity;
    for (const c of CHAPTERS) if (c.book === book && c.n >= from && c.n <= to) out.push(c.ref);
  }
  return inOrder(out);
}

export const newMockId = () => `m${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

/** A practice paper on only the mock's chapters: 100 marks in 2 hours, or a half paper. */
export function mockPaper(mock: Mock, marks: 100 | 50, as = false): PaperSpec {
  const chapters = new Set(mock.chapters);
  return {
    id: `${as ? 'as-' : ''}mock-${mock.id}`,
    course: as ? 'as' : 'alevel',
    title: `${mock.name}: practice ${marks === 100 ? 'paper' : 'half paper'}`,
    sections: [{ name: mock.name, marks, filter: (e) => chapters.has(e.chapter) && (!as || e.level === 'AS') }],
  };
}
