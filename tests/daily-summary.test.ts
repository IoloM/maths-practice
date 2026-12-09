import { describe, expect, it } from 'vitest';
import { buildSummary, requestSummary, summaryText, timeText, whenText, type SummaryInput } from '../src/lib/daily-summary';
import { keepNewest, SUMMARIES_KEPT, type SummaryRecords } from '../src/lib/summary-records';
import type { Attempt } from '../src/storage/types';

// Wednesday 9 December 2026, 19:05 local time
const NOW = new Date(2026, 11, 9, 19, 5).getTime();
const t = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).getTime();

let seed = 0;
const at = (finishedAt: number, chapter: string, got: number, of = 4, min = 3, spec = ['P2.1']): Attempt => ({
  templateId: `t-${chapter}`,
  seed: ++seed,
  family: 'f',
  spec,
  chapter,
  difficulty: 2,
  mode: 'practice',
  startedAt: finishedAt - min * 60_000,
  finishedAt,
  durationMs: min * 60_000,
  marks: of,
  parts: [{ label: '', response: null, auto: { score: got, max: of, verdict: got === of ? 'correct' : 'partial' }, self: null, hints: 0 }],
  gaveUp: false,
});

const input = (attempts: Attempt[], graded: SummaryInput['graded'] = []): SummaryInput => ({ attempts, graded, papers: {}, course: 'alevel' });

describe('summary of what you did', () => {
  const attempts = [
    at(t(9, 17), 'P1.5', 4, 4, 10),
    at(t(9, 17, 30), 'P1.5', 2, 4, 10),
    at(t(9, 18), 'SM1.5', 1, 4, 5, ['S2.2']),
    at(t(8, 10), 'P1.5', 4, 4, 20), // Tuesday: this week, not today
    at(t(1, 10), 'P1.11', 0, 4, 6), // last week
  ];

  it('the first one covers today, with this week and overall alongside', () => {
    const s = buildSummary(input(attempts), null, NOW);
    expect(s.first).toBe(true);
    expect(s.period).toMatchObject({ questions: 3, got: 7, of: 12, ms: 25 * 60_000 });
    expect(s.week).toMatchObject({ questions: 4, got: 11, of: 16, ms: 45 * 60_000 });
    expect(s.overall).toMatchObject({ questions: 5, got: 11, of: 20 });
    expect(s.chapters.map((c) => [c.label, c.questions, c.pct])).toEqual([
      ['P1 ch5 Straight line graphs', 2, 75],
      ['SM1 ch5 Probability', 1, 25],
    ]);
    const text = summaryText(s, (p, q) => `https://iolomaths.co.uk/#${p}?c=${q.c}`);
    expect(text.split('\n').slice(0, 8)).toEqual([
      'Maths practice: Wed 9 Dec 2026, 19:05',
      'Today so far:',
      'Time practised: 25 min (45 min this week)',
      'Questions: 3 (4 this week)',
      'Topics:',
      '- P1 ch5 Straight line graphs: 2 questions, 75%',
      '- SM1 ch5 Probability: 1 question, 25%',
      'Accuracy: 58% (69% this week, 55% overall)',
    ]);
    expect(text).toContain('Predicted grade: none yet');
    expect(text).toMatch(/^Next session: .+\nhttps:\/\/iolomaths\.co\.uk\/#\/practice\?c=/m);
  });

  it('after that, covers only what was done since the last summary', () => {
    const s = buildSummary(input(attempts), t(9, 17, 15), NOW);
    expect(s.first).toBe(false);
    expect(s.period.questions).toBe(2);
    const text = summaryText(s);
    expect(text).toContain('Since my last summary (Wed 9 Dec, 17:15):');
    expect(text).toContain('Questions: 2 (4 this week)');
    expect(text).not.toContain('https://');
  });

  it('says so when nothing was done', () => {
    const text = summaryText(buildSummary(input(attempts), t(9, 18, 30), NOW));
    expect(text).toContain('Time practised: none (45 min this week)');
    expect(text).toContain('Questions: none (4 this week)');
    expect(text).toContain('Accuracy: no questions (69% this week, 55% overall)');
    expect(text).not.toContain('Topics:');
  });

  it('lists the three weakest chapters (two questions or more), with the weakest spec point', () => {
    const as = [
      at(t(9, 9), 'P1.2', 1, 4, 3, ['P2.3']),
      at(t(9, 9, 5), 'P1.2', 0, 4, 3, ['P2.1']),
      at(t(9, 9, 10), 'P1.3', 2, 4),
      at(t(9, 9, 15), 'P1.3', 2, 4),
      at(t(9, 9, 20), 'P1.4', 3, 4),
      at(t(9, 9, 25), 'P1.4', 4, 4),
      at(t(9, 9, 30), 'P1.6', 4, 4),
      at(t(9, 9, 35), 'P1.6', 4, 4),
      at(t(9, 9, 40), 'P1.7', 0, 4), // one question: not counted yet
    ];
    const s = buildSummary(input(as), null, NOW);
    expect(s.weakest.map((w) => w.chapter)).toEqual(['P1.2', 'P1.3', 'P1.4']);
    expect(s.weakest[0].spec?.ref).toBe('P2.1');
    expect(s.weakest[1].spec).toBeUndefined();
    const text = summaryText(s);
    expect(text).toMatch(/Weakest right now:\n1\. P1 ch2 Quadratics: \d+% \(weakest on P2\.1 Laws of indices/);
    expect(text).toMatch(/Next session: P1 ch2 Quadratics \(\d+% so far — your weakest topic\)/);
  });

  it('says there is not enough yet for weakest chapters', () => {
    expect(summaryText(buildSummary(input([at(t(9, 9), 'P1.2', 1)]), null, NOW))).toContain('Weakest right now: not enough yet');
  });

  it('gives the predicted grade and its trend since the latest paper', () => {
    const graded = [
      { got: 150, of: 300, finishedAt: t(1, 12), kind: 'mock' as const },
      { got: 180, of: 300, finishedAt: t(5, 12), kind: 'mock' as const },
    ];
    expect(summaryText(buildSummary(input(attempts, graded), t(9, 8), NOW))).toContain(
      'Predicted grade: B (60% of the marks on your last paper), trending up from 50% (C) before your latest paper (Sat 5 Dec)',
    );
    // a paper finished since the last summary: compared with then
    expect(summaryText(buildSummary(input(attempts, graded), t(3, 8), NOW))).toContain('trending up from 50% (C) at your last summary');
    expect(summaryText(buildSummary(input(attempts, graded.slice(0, 1)), t(9, 8), NOW))).toContain('no trend yet (only one paper so far)');
    expect(summaryText(buildSummary(input(attempts, [graded[1], { ...graded[0], got: 210, finishedAt: t(7, 12) }]), t(9, 8), NOW))).toContain('trending up from 60% (B) before your latest paper (Mon 7 Dec)');
  });

  it('counts a question left open for hours as at most 10 minutes a mark', () => {
    expect(buildSummary(input([at(t(9, 18), 'P1.5', 4, 2, 600)]), null, NOW).period.ms).toBe(20 * 60_000);
  });
});

describe('summary times', () => {
  it('reads naturally', () => {
    expect(timeText(0)).toBe('0 min');
    expect(timeText(20_000)).toBe('under 1 min');
    expect(timeText(42 * 60_000)).toBe('42 min');
    expect(timeText(65 * 60_000)).toBe('1 h 5 min');
    expect(timeText(120 * 60_000)).toBe('2 h');
    expect(whenText(t(8, 18, 40), NOW)).toBe('Tue 8 Dec, 18:40');
    expect(whenText(new Date(2025, 11, 31, 9, 0).getTime(), NOW)).toBe('Wed 31 Dec 2025, 09:00');
  });
});

describe('asking for a summary', () => {
  it('saves one, gives it back while nothing is new, then starts the next from it', async () => {
    const as = [at(t(9, 10), 'P1.5', 3)];
    const a = await requestSummary(input(as), undefined, t(9, 12));
    expect(a.fresh).toBe(true);
    expect(a.record).toMatchObject({ at: t(9, 12), from: t(9, 0), questions: 1, pct: 75 });
    const b = await requestSummary(input(as), undefined, t(9, 13));
    expect(b).toEqual({ record: a.record, fresh: false });
    const more = [...as, at(t(9, 14), 'P1.5', 4)];
    const c = await requestSummary(input(more), undefined, t(9, 15));
    expect(c.fresh).toBe(true);
    expect(c.record).toMatchObject({ from: t(9, 12), questions: 1, pct: 100 });
    expect(c.record.text).toContain('Since my last summary (Wed 9 Dec, 12:00):');
  });

  it('makes only one when asked twice at once', async () => {
    const as = [at(t(9, 16), 'P1.5', 2)];
    const [x, y] = await Promise.all([requestSummary(input(as), undefined, t(9, 17)), requestSummary(input(as), undefined, t(9, 17, 1))]);
    expect(x.fresh).toBe(true);
    expect(y).toEqual({ record: x.record, fresh: false });
  });

  it(`keeps the newest ${SUMMARIES_KEPT}`, () => {
    const rs: SummaryRecords = {};
    for (let i = 0; i < SUMMARIES_KEPT + 5; i++) rs[String(i)] = { from: i - 1, at: i, questions: 0, pct: null, ms: 0, text: '', updatedAt: i };
    const kept = keepNewest(rs);
    expect(Object.keys(kept)).toHaveLength(SUMMARIES_KEPT);
    expect(kept['0']).toBeUndefined();
    expect(kept[String(SUMMARIES_KEPT + 4)]).toBeDefined();
  });
});
