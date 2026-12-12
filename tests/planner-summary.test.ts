import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../src/content/chapters';
import type { SummaryInput } from '../src/lib/daily-summary';
import { plannerName, plannerPeriod, plannerText } from '../src/lib/planner-summary';
import type { Attempt } from '../src/storage/types';

// Wednesday 9 December 2026, 19:05 local time
const t = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).getTime();
const NOW = t(9, 19, 5);

let seed = 0;
const at = (finishedAt: number, chapter: string, got: number, of: number, min: number): Attempt => ({
  templateId: `t-${chapter}`,
  seed: ++seed,
  family: 'f',
  spec: ['P2.1'],
  chapter,
  difficulty: 2,
  mode: 'practice',
  startedAt: finishedAt - min * 60_000,
  finishedAt,
  durationMs: min * 60_000,
  marks: of,
  parts: [{ label: '', response: null, auto: { score: got, max: of, verdict: 'partial' }, self: null, hints: 0 }],
  gaveUp: false,
});
const input = (attempts: Attempt[], graded: SummaryInput['graded'] = []): SummaryInput => ({ attempts, graded, papers: {}, course: 'alevel' });

const attempts = [
  at(t(9, 17), 'P2.2', 2, 4, 10),
  at(t(9, 17, 30), 'P2.2', 1, 4, 8.4),
  at(t(9, 18), 'SM1.2', 3, 3, 5),
  at(t(8, 10), 'P1.11', 1, 4, 20), // Tuesday: this week, not this session
  at(t(8, 11), 'P1.11', 0, 4, 10),
  at(t(1, 10), 'P1.5', 4, 4, 30), // last week
];
const graded = [
  { got: 150, of: 300, finishedAt: t(1, 12), kind: 'mock' as const },
  { got: 180, of: 300, finishedAt: t(5, 12), kind: 'paper' as const },
];

describe('the planner format', () => {
  it('is exactly this', () => {
    expect(plannerText(input(attempts, graded), t(9, 0), NOW)).toBe(
      `IOLO MATHS SUMMARY v1
date: 2026-12-09
session_minutes: 23
week_minutes: 53
predicted_grade: B (up)
topics:
- Functions & graphs (Y2) | mins:18 | qs:2 | acc:38
- Measures of location & spread (Y1) | mins:5 | qs:1 | acc:100
weakest: Vectors (Y1), Functions & graphs (Y2)
END`,
    );
  });

  it('keeps every line when there is nothing to put in it', () => {
    expect(plannerText(input([]), t(9, 0), NOW)).toBe(
      ['IOLO MATHS SUMMARY v1', 'date: 2026-12-09', 'session_minutes: 0', 'week_minutes: 0', 'predicted_grade: none (flat)', 'topics:', 'weakest: none', 'END'].join('\n'),
    );
  });

  it('says whether the predicted grade is going up, down or neither', () => {
    const grade = (g: SummaryInput['graded']) => plannerText(input(attempts, g), t(9, 0), NOW).match(/predicted_grade: (.+)/)![1];
    expect(grade([graded[1], { ...graded[0], finishedAt: t(7, 12) }])).toBe('C (down)');
    expect(grade([graded[1]])).toBe('B (flat)'); // one paper: nothing to compare with
    expect(grade([graded[1], { ...graded[1], finishedAt: t(7, 12) }])).toBe('B (flat)');
    expect(grade([{ ...graded[1], got: 280 }])).toBe('A* (flat)');
  });

  it("uses the planner's chapter names, in its order", () => {
    const names = (book: string, from: number, to: number) => CHAPTERS.filter((c) => c.book === book && c.n >= from && c.n <= to).map((c) => plannerName(c.ref));
    const list = (year: 1 | 2, s: string) => s.split(', ').map((n) => `${n} (Y${year})`);
    expect(names('P1', 1, 14)).toEqual(
      list(1, 'Algebraic expressions, Quadratics, Equations & inequalities, Graphs & transformations, Straight line graphs, Circles, Algebraic methods, The binomial expansion, Trigonometric ratios, Trig identities & equations, Vectors, Differentiation, Integration, Exponentials & logarithms'),
    );
    expect(names('P2', 1, 8)).toEqual(list(2, 'Algebraic methods & partial fractions, Functions & graphs, Sequences & series, Binomial expansion, Radians, Trigonometric functions, Trigonometry & modelling, Parametric equations'));
    expect(names('P2', 9, 12)).toEqual(list(2, 'Differentiation, Numerical methods, Integration, Vectors'));
    expect(names('SM1', 1, 7)).toEqual(list(1, 'Data collection, Measures of location & spread, Representations of data, Correlation, Probability, Statistical distributions, Hypothesis testing'));
    expect(names('SM2', 1, 3)).toEqual(list(2, 'Regression & correlation, Conditional probability, The normal distribution'));
    expect(names('SM1', 8, 11)).toEqual(list(1, 'Modelling in mechanics, Constant acceleration, Forces & motion, Variable acceleration'));
    expect(names('SM2', 4, 8)).toEqual(list(2, 'Moments, Forces & friction, Projectiles, Applications of forces, Further kinematics'));
    expect(new Set(CHAPTERS.map((c) => plannerName(c.ref))).size).toBe(CHAPTERS.length);
  });
});

describe('what a copy covers', () => {
  it('today the first time, then since the last copy, and the same again when nothing is new', () => {
    expect(plannerPeriod(input(attempts), undefined, NOW)).toEqual({ from: t(9, 0), to: NOW, fresh: true });
    const last = { from: t(9, 0), at: t(9, 17, 15), updatedAt: t(9, 17, 15) };
    expect(plannerPeriod(input(attempts), last, NOW)).toEqual({ from: t(9, 17, 15), to: NOW, fresh: true });
    const all = { from: t(9, 17, 15), at: t(9, 18, 30), updatedAt: t(9, 18, 30) };
    expect(plannerPeriod(input(attempts), all, NOW)).toEqual({ from: t(9, 17, 15), to: t(9, 18, 30), fresh: false });
  });
});
