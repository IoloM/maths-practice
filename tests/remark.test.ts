/**
 * After the checker learnt that "root" is a square root, past answers it had turned down are
 * re-checked once: right ones get their marks (keeping any self-marks), wrong ones stay wrong, and
 * the improved copy is the one that syncs to other devices.
 */
import { describe, expect, it } from 'vitest';
import { remarkPastAnswers } from '../src/progress/remark';
import { getStore } from '../src/storage';
import { incoming, type Snapshot } from '../src/lib/sync-merge';
import type { Attempt } from '../src/storage/types';

const attempt = (response: string[], finishedAt: number): Attempt => ({
  templateId: 'p1.2.quadratic-formula-surds',
  seed: 22, // Solve 3x² − 6x + 1 = 0, giving your answers in simplest surd form
  family: 'p1.2.formula',
  spec: [],
  chapter: 'P1.2',
  difficulty: 2,
  mode: 'practice',
  startedAt: finishedAt - 60_000,
  finishedAt,
  durationMs: 60_000,
  marks: 3,
  parts: [{ label: '', response, auto: { score: 0, max: 3, verdict: 'incorrect' }, self: { score: 2, ticks: [0, 1] }, hints: 0 }],
  gaveUp: false,
});

describe('re-checking past answers', () => {
  it('gives 1 ± root(6)/3 its marks, leaves a wrong answer alone, and runs once', async () => {
    const store = await getStore();
    await store.addAttempt(attempt(['1+\\frac{root\\left(6\\right)}{3}', '1-\\frac{root\\left(6\\right)}{3}'], 1000));
    await store.addAttempt(attempt(['1+root(5)/3', '1-root(5)/3'], 2000));
    expect(await remarkPastAnswers()).toBe(1);
    const [right, wrong] = (await store.allAttempts()).sort((a, b) => a.finishedAt - b.finishedAt);
    expect(right.parts[0].auto).toMatchObject({ score: 3, max: 3, verdict: 'correct' });
    expect(right.parts[0].self).toEqual({ score: 2, ticks: [0, 1] });
    expect(wrong.parts[0].auto).toMatchObject({ score: 0, verdict: 'incorrect' });
    // once only
    expect(await remarkPastAnswers()).toBe(0);
  });

  it('gives {x < 3} U {x > 8} its marks, and leaves a wrong set alone', async () => {
    const store = await getStore();
    await store.putSetting('remarked:set-notation', false);
    // seed 2: f(x) decreasing for x < 3 or x > 8
    const set = (response: string, finishedAt: number): Attempt => ({ ...attempt([], finishedAt), templateId: 'p1.12.increasing-decreasing', seed: 2, parts: [{ label: '', response, auto: { score: 0, max: 5, verdict: 'invalid' }, self: null, hints: 0 }] });
    await store.addAttempt(set('\\left\\lbrace x<3\\right\\rbrace U\\left\\lbrace x>8\\right\\rbrace', 8000));
    await store.addAttempt(set('\\left\\lbrace x<4\\right\\rbrace U\\left\\lbrace x>8\\right\\rbrace', 9000));
    expect(await remarkPastAnswers()).toBe(1);
    const scores = (await store.allAttempts()).filter((a) => a.finishedAt >= 8000).map((a) => [a.finishedAt, a.parts[0].auto?.score]);
    expect(scores).toEqual([[8000, 5], [9000, 0]]);
  });

  it('gives a log typed in the maths box its marks', async () => {
    const store = await getStore();
    await store.putSetting('remarked:log-base', false);
    // seed 2: log_a(x^4 y^2 / z)
    const log = (response: string, finishedAt: number): Attempt => ({ ...attempt([], finishedAt), templateId: 'p1.14.write-as-single-log', seed: 2, parts: [{ label: '', response, auto: { score: 0, max: 3, verdict: 'invalid' }, self: null, hints: 0 }] });
    await store.addAttempt(log('\\log_{_{a}}\\left(\\frac{x^4y^2}{z}\\right)', 10000));
    await store.addAttempt(log('\\log_{_{a}}\\left(\\frac{x^4y^3}{z}\\right)', 11000));
    expect(await remarkPastAnswers()).toBe(1);
    const scores = (await store.allAttempts()).filter((a) => a.finishedAt >= 10000).map((a) => [a.finishedAt, a.parts[0].auto?.score]);
    expect(scores).toEqual([[10000, 3], [11000, 0]]);
  });

  it('gives a number with its unit its marks', async () => {
    const store = await getStore();
    await store.putSetting('remarked:units', false);
    // seed 1: (a) maximum height 61.4 m, (b) 9.36 s
    const units = (a: string, b: string, finishedAt: number): Attempt => ({
      ...attempt([], finishedAt),
      templateId: 'p1.2.quadratic-model',
      seed: 1,
      parts: [
        { label: 'a', response: a, auto: { score: 0, max: 3, verdict: 'invalid' }, self: null, hints: 0 },
        { label: 'b', response: b, auto: { score: 0, max: 3, verdict: 'invalid' }, self: null, hints: 0 },
      ],
    });
    await store.addAttempt(units('61.4 m', '9.36\\operatorname{\\mathrm{s}}', 12000));
    await store.addAttempt(units('£61.5', '9.46 s', 13000));
    expect(await remarkPastAnswers()).toBe(1);
    const scores = (await store.allAttempts()).filter((a) => a.finishedAt >= 12000).map((a) => [a.finishedAt, a.parts.map((p) => p.auto?.score)]);
    expect(scores[0][0]).toBe(12000);
    expect((scores[0][1] as number[]).every((x) => x > 0)).toBe(true);
    expect(scores[1]).toEqual([13000, [0, 0]]);
  });

  it('the re-checked copy wins when devices merge', () => {
    const empty: Snapshot = { attempts: [], drafts: [], cards: [], sets: [] };
    const old = { ...attempt(['1+root(6)/3', '1-root(6)/3'], 5000), id: 7 };
    const fixed = { ...old, parts: [{ ...old.parts[0], auto: { score: 3, max: 3, verdict: 'correct' as const } }] };
    expect(incoming({ ...empty, attempts: [old] }, { ...empty, attempts: [fixed] }).updateAttempts).toHaveLength(1);
    // and an old copy never replaces it
    expect(incoming({ ...empty, attempts: [fixed] }, { ...empty, attempts: [old] }).updateAttempts).toHaveLength(0);
  });
});
