import { describe, expect, it } from 'vitest';
import { newRun, resumeSeed, runOrder, runSetId, typeState, viewRun, whereIs, type Run } from '../src/lib/run-through';
import { currentRun } from '../src/lib/run-record';
import { mergeNewest } from '../src/lib/sync';
import { ENTRY_BY_ID } from '../src/content/bank-meta';
import { CHAPTERS } from '../src/content/chapters';
import type { Attempt } from '../src/storage/types';

let clock = 1000;
function go(run: Run, templateId: string, score: 'full' | 'less', over: Partial<Attempt> = {}): Attempt {
  const e = ENTRY_BY_ID.get(templateId)!;
  const got = score === 'full' ? e.marks : e.marks - 1;
  clock += 1000;
  return { templateId, seed: clock, family: e.family, spec: e.spec, chapter: e.chapter, difficulty: e.difficulty, mode: 'practice', setId: runSetId(run), startedAt: clock - 500, finishedAt: clock, durationMs: 500, marks: e.marks, parts: [{ label: '', response: null, auto: { score: got, max: e.marks, verdict: 'correct' }, self: null, hints: 0 }], gaveUp: false, ...over };
}

describe('work through everything', () => {
  const order = runOrder('alevel');
  const run = newRun();

  it('covers every question type once, in textbook order', () => {
    expect(order.length).toBe([...ENTRY_BY_ID.values()].filter((t) => !t.fixed).length);
    expect(new Set(order.map((t) => t.id)).size).toBe(order.length);
    const ch = order.map((t) => CHAPTERS.findIndex((c) => c.ref === t.chapter));
    expect(ch).toEqual([...ch].sort((a, b) => a - b));
    expect(new Set(ch).size).toBe(CHAPTERS.length);
    const secs = order.filter((t) => t.chapter === 'P1.1').map((t) => Number(t.sections![0].split('.')[1]));
    expect(secs).toEqual([...secs].sort((a, b) => a - b));
  });

  it('keeps to Year 1 for AS', () => {
    const as = runOrder('as');
    expect(as.length).toBeGreaterThan(50);
    expect(as.every((t) => t.level === 'AS')).toBe(true);
  });

  it('full marks: straight on to the next type', () => {
    const v = viewRun(run, [go(run, order[0].id, 'full')], 'alevel');
    expect([v.next?.id, v.again, v.done, v.full]).toEqual([order[1].id, false, 1, 1]);
  });

  it('a dropped mark: one more of the same type, then on whatever the mark', () => {
    const first = go(run, order[0].id, 'less');
    const v = viewRun(run, [first], 'alevel');
    expect([v.next?.id, v.again, v.done]).toEqual([order[0].id, true, 0]);
    const v2 = viewRun(run, [first, go(run, order[0].id, 'less')], 'alevel');
    expect([v2.next?.id, v2.again, v2.done, v2.full]).toEqual([order[1].id, false, 1, 0]);
    const v3 = viewRun(run, [first, go(run, order[0].id, 'full')], 'alevel');
    expect([v3.next?.id, v3.done, v3.full]).toEqual([order[1].id, 1, 1]);
  });

  it('marks you gave yourself count, but giving up never counts as full marks', () => {
    const m = order[0].marks;
    const claimed = go(run, order[0].id, 'less');
    claimed.parts[0].self = { score: m, ticks: [], claimed: true };
    expect(typeState([claimed])).toBe('full');
    expect(typeState([go(run, order[0].id, 'full', { gaveUp: true })])).toBe('again');
  });

  it('only questions answered in this run count', () => {
    const v = viewRun(run, [go(run, order[0].id, 'full', { setId: undefined }), go(newRun(2), order[0].id, 'full')], 'alevel');
    expect(v.next?.id).toBe(order[0].id);
  });

  it('skipping moves on, and the skipped ones are still there at the end', () => {
    const v = viewRun({ ...run, skipped: [order[0].id] }, [], 'alevel');
    expect([v.next?.id, v.skipped]).toEqual([order[1].id, [order[0].id]]);
    const rest = order.slice(1).map((t) => go(run, t.id, 'full'));
    const end = viewRun({ ...run, skipped: [order[0].id] }, rest, 'alevel');
    expect([end.next, end.done, end.skipped]).toEqual([null, order.length - 1, [order[0].id]]);
    expect(viewRun(run, rest, 'alevel').next?.id).toBe(order[0].id);
  });

  it('carries on from a chosen chapter, then comes back for what was missed before it', () => {
    const from = { ...run, from: 'P2.6' };
    expect(viewRun(from, [], 'alevel').next?.chapter).toBe('P2.6');
    const i = order.findIndex((t) => t.chapter === 'P2.6');
    const after = order.slice(i).map((t) => go(run, t.id, 'full'));
    expect(viewRun(from, after, 'alevel').next?.id).toBe(order[0].id);
  });

  it('brings back the question left on screen until it has been answered', () => {
    const left = { ...run, now: { templateId: order[0].id, seed: 7 } };
    expect(resumeSeed(left, viewRun(left, [], 'alevel'))).toBe(7);
    const answered = go(run, order[0].id, 'less', { seed: 7 });
    expect(resumeSeed(left, viewRun(left, [answered], 'alevel'))).toBeNull();
    expect(resumeSeed({ ...left, now: { templateId: order[5].id, seed: 7 } }, viewRun(left, [], 'alevel'))).toBeNull();
  });

  it('two devices: both starting is the same run, and starting again beats carrying on', () => {
    expect(runSetId(newRun())).toBe(runSetId(newRun()));
    const mac = { '1': { ...newRun(), updatedAt: 5 }, '2': { ...newRun(2), updatedAt: 6 } };
    const phone = { '1': { ...newRun(), updatedAt: 99 } };
    expect(currentRun(mergeNewest(mac, phone))?.round).toBe(2);
    expect(currentRun(mergeNewest(phone, mac))?.round).toBe(2);
    expect(currentRun({})).toBeNull();
  });

  it('says where a question type sits', () => {
    const t = order.find((x) => x.chapter === 'P1.1' && x.sections?.[0] === '1.5')!;
    expect(whereIs(t)).toEqual({ book: 'Pure Year 1', chapter: '1 Algebraic expressions', section: '1.5 Surds' });
  });
});
