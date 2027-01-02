/** Mocks and school tests: what's in them, the next one, and how the rest of the app keeps to them. */
import { describe, expect, it } from 'vitest';
import { chapterGroups, cleanMocks, describeChapters, mockPaper, nextMock, parseChapters, yourMock } from '../src/lib/mocks';
import { buildPaper } from '../src/lib/sets';
import { ENTRY_BY_ID } from '../src/content/bank-meta';
import { newRun, runChapters, skillsFor, viewRun } from '../src/lib/run-through';
import { buildPlan, focusTopic } from '../src/lib/plan';
import { SYNCED_PREFS } from '../src/lib/settings';
import type { Attempt, CardRecord } from '../src/storage/types';

const PURE = parseChapters('P1,P2.1-7');
const MOCK = { id: 'pure', name: 'Pure mock', date: '2027-01-13', chapters: PURE };

describe('what a mock covers', () => {
  it('reads a short list of chapters', () => {
    expect(PURE).toHaveLength(21);
    expect(PURE[0]).toBe('P1.1');
    expect(PURE.at(-1)).toBe('P2.7');
    expect(PURE).not.toContain('P2.8');
    expect(parseChapters('sm1.3, P2.9-9, nonsense, P3, ')).toEqual(['P2.9', 'SM1.3']);
    expect(parseChapters('')).toEqual([]);
  });

  it('says it in words, with chapters numbered as in the textbooks', () => {
    expect(describeChapters(PURE)).toBe('Pure Year 1 and Pure Year 2 chapters 1 to 7');
    expect(describeChapters(['P1.3', 'P1.4', 'P1.9'])).toBe('Pure Year 1 chapters 3, 4 and 9');
    expect(describeChapters(['P1.13'])).toBe('Pure Year 1 chapter 13');
    expect(describeChapters(parseChapters('SM1'))).toBe('Statistics Year 1 and Mechanics Year 1');
  });

  it('groups chapters to pick from, for A level and for AS', () => {
    expect(chapterGroups().map((g) => g.name)).toEqual(['Pure Year 1', 'Pure Year 2', 'Statistics Year 1', 'Statistics Year 2', 'Mechanics Year 1', 'Mechanics Year 2']);
    expect(chapterGroups('as').map((g) => g.name)).toEqual(['Pure Year 1', 'Statistics Year 1', 'Mechanics Year 1']);
  });

  it('says whose it is', () => {
    expect(yourMock('Pure mock')).toBe('your Pure mock');
    expect(yourMock('My stats test')).toBe('My stats test');
  });
});

describe('the next mock', () => {
  const ms = cleanMocks([
    { id: 'a', name: ' Pure mock ', date: '2027-01-13', chapters: ['P2.1', 'P1.1', 'P1.1', 'nope'] },
    { id: 'b', name: 'Old test', date: '2026-12-01', chapters: ['P1.2'] },
    { id: 'c', name: 'Stats', date: '2027-01-21', chapters: ['SM1.1'] },
    { id: 'd', name: 'No chapters', date: '2027-01-05', chapters: ['nope'] },
    { id: 'e', name: 'Bad date', date: '13/01/2027', chapters: ['P1.1'] },
    { id: 'f', name: '', date: '2027-02-01', chapters: ['P1.1'] },
    null,
    'x',
  ]);

  it('keeps only well-formed mocks from storage or another device', () => {
    expect(ms.map((m) => m.id)).toEqual(['a', 'b', 'c', 'f']);
    expect(ms[0]).toEqual({ id: 'a', name: 'Pure mock', date: '2027-01-13', chapters: ['P1.1', 'P2.1'] });
    expect(ms[3].name).toBe('Mock');
    expect(cleanMocks(undefined)).toEqual([]);
    expect(cleanMocks(null)).toEqual([]);
  });

  it('is the soonest still to come, today included', () => {
    expect(nextMock(ms, new Date(2027, 0, 2, 12))).toMatchObject({ id: 'a', days: 11 });
    expect(nextMock(ms, new Date(2027, 0, 13, 9))).toMatchObject({ id: 'a', days: 0 });
    expect(nextMock(ms, new Date(2027, 0, 14, 9))).toMatchObject({ id: 'c', days: 7 });
    expect(nextMock(ms, new Date(2027, 1, 2, 9))).toBeNull();
    expect(nextMock('junk')).toBeNull();
  });

  it('follows a signed-in person to their other devices', () => {
    expect(SYNCED_PREFS).toContain('mocks');
  });
});

describe('practice papers for a mock', () => {
  it('use only its chapters, about the marks asked for', () => {
    for (const marks of [100, 50] as const)
      for (const seed of [1, 2, 3]) {
        const { items, marks: got } = buildPaper(mockPaper(MOCK, marks), seed);
        expect(got).toBeGreaterThan(marks - 6);
        expect(got).toBeLessThanOrEqual(marks);
        expect(items.filter((i) => !PURE.includes(ENTRY_BY_ID.get(i.templateId)!.chapter))).toEqual([]);
        expect(new Set(items.map((i) => i.templateId)).size).toBe(items.length);
      }
  });

  it('count for the right course', () => {
    expect(mockPaper(MOCK, 100)).toMatchObject({ id: 'mock-pure', course: 'alevel', title: 'Pure mock: practice paper' });
    const as = mockPaper(MOCK, 50, true);
    expect(as).toMatchObject({ id: 'as-mock-pure', course: 'as' });
    expect(buildPaper(as, 7).items.filter((i) => ENTRY_BY_ID.get(i.templateId)!.level !== 'AS')).toEqual([]);
  });
});

describe('Work through everything with a mock coming up', () => {
  it('checks just the mock’s skills unless you choose everything', () => {
    const only = runChapters(null, MOCK, 'alevel');
    expect(only && [...only]).toEqual(PURE);
    expect(runChapters({ scope: 'mock' }, MOCK, 'alevel')).not.toBeNull();
    expect(runChapters({ scope: 'all' }, MOCK, 'alevel')).toBeNull();
    expect(runChapters(null, null, 'alevel')).toBeNull();
    // nothing in it for this course: check everything
    expect(runChapters(null, { chapters: ['P2.8'] }, 'as')).toBeNull();
  });

  it('starts at the mock’s first chapter and counts only its skills', () => {
    const only = runChapters(null, MOCK, 'alevel')!;
    const all = viewRun(newRun(), [], 'alevel');
    const mine = viewRun(newRun(), [], 'alevel', only);
    const inMock = skillsFor('alevel').filter((s) => only.has(s.check.chapter)).length;
    expect(mine.total).toBe(inMock);
    expect(mine.total).toBeLessThan(all.total);
    expect(mine.next?.check.chapter).toBe('P1.1');
    expect(mine.chapters.map((c) => c.ref)).toEqual(PURE.filter((ch) => skillsFor('alevel').some((s) => s.check.chapter === ch)));
    // carrying on from a skill outside the mock starts at the mock's beginning
    const stats = skillsFor('alevel').find((s) => s.check.chapter === 'SM1.2')!;
    expect(viewRun({ ...newRun(), from: stats.id }, [], 'alevel', only).next?.check.chapter).toBe('P1.1');
  });
});

describe('today’s plan with a mock coming up', () => {
  const now = new Date(2027, 0, 2, 12);
  const t = now.getTime();
  const H = 3_600_000;
  const at = (templateId: string, chapter: string, finishedAt: number, score: number, extra: Partial<Attempt> = {}): Attempt =>
    ({ templateId, seed: 1, family: templateId, spec: [], chapter, difficulty: 2, mode: 'practice', startedAt: 0, finishedAt, durationMs: 120_000, marks: 4, parts: [{ label: '', response: '1', auto: { score, max: 4, verdict: 'partial' }, self: null, hints: 0 }], gaveUp: false, ...extra }) as Attempt;
  const card = (family: string, due: number): CardRecord => ({ family, card: { due: new Date(due).toISOString() }, updatedAt: 0 });
  const base = { attempts: [] as Attempt[], cards: [] as CardRecord[], papers: {}, notes: {}, setWork: [], exams: [], now };
  // weakest overall is statistics, which isn't in the Pure mock
  const attempts = [at('s1', 'SM1.2', t - 50 * H, 0), at('s2', 'SM1.2', t - 49 * H, 0), at('p1', 'P1.5', t - 48 * H, 2), at('p2', 'P1.5', t - 47 * H, 2), at('p3', 'P1.2', t - 46 * H, 4), at('p4', 'P1.2', t - 45 * H, 4)];
  const mock = { name: MOCK.name, chapters: MOCK.chapters, days: 11 };

  it('picks the weakest topic in the mock', () => {
    expect(focusTopic(attempts, {})?.chapter).toBe('SM1.2');
    const f = focusTopic(attempts, {}, new Set(PURE), 'your Pure mock');
    expect(f).toEqual({ chapter: 'P1.5', why: '50% so far — your weakest topic in your Pure mock' });
    const plan = buildPlan({ ...base, attempts, mock });
    expect(plan.find((p) => p.id.startsWith('focus-'))).toMatchObject({ id: 'focus-P1.5', query: { c: 'P1.5' } });
  });

  it('keeps to the mock once every chapter is secure, and ignores a mock a long way off', () => {
    const strong = PURE.flatMap((ch, i) => [at(`a${i}`, ch, t - 40 * H, 4), at(`b${i}`, ch, t - 39 * H, i === 4 ? 3 : 4)]);
    expect(focusTopic(strong, {}, new Set(PURE), 'your Pure mock')).toMatchObject({ chapter: PURE[4], why: expect.stringMatching(/least secure topic in your Pure mock/) });
    const far = buildPlan({ ...base, attempts, mock: { ...mock, days: 60 } });
    expect(far.find((p) => p.id.startsWith('focus-'))?.id).toBe('focus-SM1.2');
  });

  it('asks for a timed paper the week before', () => {
    const plan = buildPlan({ ...base, attempts, mock, exams: [{ label: 'Paper 1: Pure Mathematics 1', days: 152 }] });
    expect(plan.find((p) => p.id === 'paper')).toMatchObject({ detail: 'Your Pure mock is in 11 days', done: false });
  });

  it('asks for a handful of reviews a day, most overdue first, not every one that is due', () => {
    const cards = Array.from({ length: 40 }, (_, i) => card(`f${i}`, t - (i + 1) * H));
    const review = () => buildPlan({ ...base, cards, attempts: done }).find((p) => p.id === 'review');
    let done: Attempt[] = [];
    expect(review()).toMatchObject({ title: 'Review 6 question types', detail: 'The most overdue of the 40 due', minutes: 18, done: false });
    done = [1, 2].map((i) => at(`r${i}`, 'P1.1', t - i * 60_000, 4, { mode: 'review' }));
    expect(review()).toMatchObject({ detail: '2 of 6 done', minutes: 12, done: false });
    done = [1, 2, 3, 4, 5, 6].map((i) => at(`r${i}`, 'P1.1', t - i * 60_000, 4, { mode: 'review' }));
    expect(review()).toMatchObject({ detail: '40 more can wait for another day', done: true });
    // a few due: all of them
    expect(buildPlan({ ...base, cards: cards.slice(0, 3) }).find((p) => p.id === 'review')).toMatchObject({ title: 'Review 3 question types', detail: 'Due now, before you forget them', minutes: 9 });
  });
});
