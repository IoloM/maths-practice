/**
 * "Copy summary": a fixed plain-text format (IOLO MATHS SUMMARY v1) that the revision planner reads.
 * The layout and the chapter names are a contract with the planner: don't reword them.
 *
 * A session is everything since the last copy (the first one covers today), so nothing is counted
 * twice or missed. Copying again with nothing new gives the same session again. This is separate
 * from the daily summary (daily-summary.ts), which keeps its own place.
 */
import type { ChapterRef } from '../engine/templates/types';
import { CHAPTER_BY_REF } from '../content/chapters';
import { buildSummary, somethingNew, type SummaryInput } from './daily-summary';
import { todayKey } from './dates';
import type { PlannerCopy } from './planner-copy';

/** The planner's names. Its list stops at Pure Year 2 chapter 8; chapters 9 to 12 follow the same style. */
export const PLANNER_NAMES: Record<ChapterRef, string> = {
  'P1.1': 'Algebraic expressions',
  'P1.2': 'Quadratics',
  'P1.3': 'Equations & inequalities',
  'P1.4': 'Graphs & transformations',
  'P1.5': 'Straight line graphs',
  'P1.6': 'Circles',
  'P1.7': 'Algebraic methods',
  'P1.8': 'The binomial expansion',
  'P1.9': 'Trigonometric ratios',
  'P1.10': 'Trig identities & equations',
  'P1.11': 'Vectors',
  'P1.12': 'Differentiation',
  'P1.13': 'Integration',
  'P1.14': 'Exponentials & logarithms',
  'P2.1': 'Algebraic methods & partial fractions',
  'P2.2': 'Functions & graphs',
  'P2.3': 'Sequences & series',
  'P2.4': 'Binomial expansion',
  'P2.5': 'Radians',
  'P2.6': 'Trigonometric functions',
  'P2.7': 'Trigonometry & modelling',
  'P2.8': 'Parametric equations',
  'P2.9': 'Differentiation',
  'P2.10': 'Numerical methods',
  'P2.11': 'Integration',
  'P2.12': 'Vectors',
  'SM1.1': 'Data collection',
  'SM1.2': 'Measures of location & spread',
  'SM1.3': 'Representations of data',
  'SM1.4': 'Correlation',
  'SM1.5': 'Probability',
  'SM1.6': 'Statistical distributions',
  'SM1.7': 'Hypothesis testing',
  'SM1.8': 'Modelling in mechanics',
  'SM1.9': 'Constant acceleration',
  'SM1.10': 'Forces & motion',
  'SM1.11': 'Variable acceleration',
  'SM2.1': 'Regression & correlation',
  'SM2.2': 'Conditional probability',
  'SM2.3': 'The normal distribution',
  'SM2.4': 'Moments',
  'SM2.5': 'Forces & friction',
  'SM2.6': 'Projectiles',
  'SM2.7': 'Applications of forces',
  'SM2.8': 'Further kinematics',
};

/** "Vectors (Y1)". */
export const plannerName = (ref: string) => `${PLANNER_NAMES[ref as ChapterRef] ?? ref} (Y${CHAPTER_BY_REF.get(ref as ChapterRef)?.year ?? 1})`;

const mins = (ms: number) => Math.round(ms / 60_000);

/** What the next copy covers: since the last one, or that same session again if nothing is new. */
export function plannerPeriod(input: SummaryInput, last: PlannerCopy | undefined, now = Date.now()): { from: number; to: number; fresh: boolean } {
  if (last && !somethingNew(input, last.at)) return { from: last.from, to: last.at, fresh: false };
  return { from: last?.at ?? new Date(now).setHours(0, 0, 0, 0), to: now, fresh: true };
}

export function plannerText(input: SummaryInput, from: number, to: number): string {
  const s = buildSummary(input, from, to);
  const g = s.grade;
  const change = g?.before ? Math.round(100 * g.now.frac) - Math.round(100 * g.before.frac) : 0;
  return [
    'IOLO MATHS SUMMARY v1',
    `date: ${todayKey(new Date(to))}`,
    `session_minutes: ${mins(s.period.ms)}`,
    `week_minutes: ${mins(s.week.ms)}`,
    `predicted_grade: ${g?.now.grade ?? 'none'} (${change > 0 ? 'up' : change < 0 ? 'down' : 'flat'})`,
    'topics:',
    ...s.chapters.map((c) => `- ${plannerName(c.chapter)} | mins:${mins(c.ms)} | qs:${c.questions} | acc:${c.pct ?? 0}`),
    `weakest: ${s.weakest.slice(0, 2).map((w) => plannerName(w.chapter)).join(', ') || 'none'}`,
    'END',
  ].join('\n');
}
