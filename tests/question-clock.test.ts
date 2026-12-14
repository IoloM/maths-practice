/** Time on a question (lib/question-clock.ts), and one go being counted once (storage/goes.ts). */
import { describe, expect, it } from 'vitest';
import { awayLimit, carryOn, spentMs, touch } from '../src/lib/question-clock';
import { goKey, mergeGo, oncePerGo } from '../src/storage/goes';
import { incoming, isEmpty, outgoing, type Snapshot } from '../src/lib/sync-merge';
import { MemoryStore } from '../src/storage/memory';
import type { Attempt } from '../src/storage/types';

const MIN = 60_000;
const T = 1_800_000_000_000;
const go = (over: Partial<Attempt> = {}): Attempt => ({ templateId: 'p1.1.a', seed: 4, family: 'f', spec: [], chapter: 'P1.1', difficulty: 2, mode: 'practice', startedAt: T, finishedAt: T + 9 * MIN, durationMs: 30_000, marks: 3, parts: [{ label: '', response: '2', auto: { score: 1, max: 3, verdict: 'partial' }, self: null, hints: 0 }], gaveUp: false, ...over });
const ticked = (score: number) => [{ label: '', response: '2', auto: { score: 1, max: 3, verdict: 'partial' as const }, self: { score, ticks: [0] }, hints: 0 }];
const snap = (attempts: Attempt[]): Snapshot => ({ attempts, drafts: [], cards: [], sets: [] });

describe('the clock on a question', () => {
  const limit = awayLimit(3);
  it('counts working on paper with the page untouched, up to a limit that grows with the marks', () => {
    expect([limit, awayLimit(11)]).toEqual([15 * MIN, 44 * MIN]);
    expect(touch({ ms: 20_000, at: T }, T + 12 * MIN, limit)).toEqual({ ms: 20_000 + 12 * MIN, at: T + 12 * MIN });
    // gone to dinner: counts as the limit, and says so; and what comes after still counts
    const back = touch({ ms: 20_000, at: T }, T + 180 * MIN, limit);
    expect(back).toEqual({ ms: 20_000 + 15 * MIN, at: T + 180 * MIN, cut: true });
    expect(touch(back, T + 182 * MIN, limit)).toEqual({ ms: 20_000 + 17 * MIN, at: T + 182 * MIN, cut: true });
    // a device clock that goes backwards never takes time off
    expect(touch({ ms: 5000, at: T }, T - MIN, limit).ms).toBe(5000);
  });
  it('carries on when the phone has thrown the page away, or after looking at another page of the app', () => {
    expect(carryOn(undefined, T, limit)).toEqual({ ms: 0, at: T });
    expect(carryOn({ ms: MIN, at: T }, T + 8 * MIN, limit).ms).toBe(9 * MIN);
    expect(carryOn({ ms: MIN, at: T }, T + 600 * MIN, limit)).toEqual({ ms: MIN, at: T + 600 * MIN, cut: true });
    expect(carryOn({ ms: MIN, at: T, left: true }, T + 8 * MIN, limit)).toEqual({ ms: MIN, at: T + 8 * MIN });
  });
  it('puts right answers from before: opened to finished, unless it was left', () => {
    expect(spentMs(go())).toBe(9 * MIN);
    expect(spentMs(go({ finishedAt: T + 300 * MIN }))).toBe(30_000);
    expect(spentMs(go({ wholeTime: true }))).toBe(30_000);
    // a mock's time is shared out by marks, so when it started says nothing about one question
    expect(spentMs(go({ mode: 'mock' }))).toBe(30_000);
  });
});

describe('one go is counted once', () => {
  const first = go();
  const later = go({ finishedAt: T + 20 * MIN, durationMs: 8 * MIN, parts: ticked(2) });
  it('two copies make one: the marks from the better copy, the time from when it was finished', () => {
    const one = oncePerGo([first, later]);
    expect(one).toHaveLength(1);
    expect(one[0]).toMatchObject({ finishedAt: first.finishedAt, durationMs: first.durationMs, parts: later.parts });
    expect(mergeGo(later, first)).toEqual(mergeGo(first, later));
    // another go at the same question is another go
    expect(oncePerGo([first, go({ startedAt: T + 1, finishedAt: T + 2 })])).toHaveLength(2);
    expect(goKey(first)).not.toBe(goKey(go({ seed: 5 })));
  });
  it('the last change wins, so unticking a mark or correcting the time isn’t undone by the other device', () => {
    const marked = go({ parts: ticked(3), updatedAt: T + 10 * MIN });
    const unticked = go({ updatedAt: T + 11 * MIN, durationMs: 14 * MIN });
    expect(mergeGo(marked, unticked)).toEqual(unticked);
    expect(incoming(snap([{ ...unticked, id: 3 }]), snap([marked])).updateAttempts).toEqual([]);
    expect(incoming(snap([{ ...marked, id: 3 }]), snap([unticked])).updateAttempts).toEqual([{ ...unticked, id: 3, working: undefined }]);
  });
  it('both devices end up with the same one, and then there is nothing left to do', () => {
    const mac = snap([{ ...later, id: 1 }]);
    const online = snap([first]);
    const c = incoming(mac, online);
    expect([c.addAttempts, c.updateAttempts.length]).toEqual([[], 1]);
    const mac2 = snap([{ ...c.updateAttempts[0] }]);
    expect(mac2.attempts[0]).toMatchObject({ id: 1, finishedAt: first.finishedAt, parts: later.parts });
    const phone = snap([{ ...first, id: 8 }, { ...later, id: 9 }]);
    expect(JSON.stringify(outgoing(phone))).toBe(JSON.stringify(outgoing(mac2)));
    expect(isEmpty(incoming(mac2, outgoing(phone)))).toBe(true);
    expect(isEmpty(incoming(phone, outgoing(mac2)))).toBe(true);
  });
  it('copies already saved on a device are read as one', async () => {
    const store = new MemoryStore();
    await store.addAttempt(first);
    await store.addAttempt(later);
    await store.addAttempt(go({ templateId: 'p1.1.b' }));
    expect((await store.allAttempts()).map((a) => a.templateId)).toEqual(['p1.1.a', 'p1.1.b']);
    expect(await store.attemptsFor('p1.1.a')).toHaveLength(1);
  });
});
