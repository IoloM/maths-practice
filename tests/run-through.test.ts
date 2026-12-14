import { describe, expect, it } from 'vitest';
import { aboutTime, newRun, resumeSeed, runOrder, runSetId, startOver, typeState, viewRun, whereIs, type Run } from '../src/lib/run-through';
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

  it('leaves out a type you already had full marks on, wherever that was', () => {
    const had = [go(run, order[0].id, 'full', { setId: undefined }), go(run, order[1].id, 'full', { setId: 'paper-7' })];
    const v = viewRun(run, had, 'alevel');
    expect([v.next?.id, v.done, v.full, v.had]).toEqual([order[2].id, 2, 2, 2]);
    // the best go counts, whether the mistakes came before it or after
    const less = (id: string) => go(run, id, 'less', { setId: undefined });
    expect(viewRun(run, [less(order[0].id), ...had, less(order[0].id)], 'alevel').next?.id).toBe(order[2].id);
    // and one you get right somewhere else while you're part way through
    const part = [go(run, order[0].id, 'less'), go(run, order[0].id, 'full', { setId: undefined })];
    expect([viewRun(run, part, 'alevel').next?.id, viewRun(run, part, 'alevel').had]).toEqual([order[1].id, 1]);
  });

  it('still gives you a type you dropped marks on before, or gave up on, with both goes to come', () => {
    const v = viewRun(run, [go(run, order[0].id, 'less', { setId: undefined }), go(run, order[0].id, 'full', { setId: undefined, gaveUp: true })], 'alevel');
    expect([v.next?.id, v.again, v.done, v.had]).toEqual([order[0].id, false, 0, 0]);
  });

  it('starting again gives you every type, and then counts what you do from there', () => {
    const before = [go(run, order[0].id, 'full'), go(run, order[1].id, 'full', { setId: undefined })];
    const over = startOver(run, clock + 1);
    expect(over.round).toBe(2);
    expect([viewRun(over, before, 'alevel').next?.id, viewRun(over, before, 'alevel').done]).toEqual([order[0].id, 0]);
    const after = [...before, go(over, order[0].id, 'full'), go(over, order[1].id, 'full', { setId: undefined })];
    expect([viewRun(over, after, 'alevel').next?.id, viewRun(over, after, 'alevel').had]).toEqual([order[2].id, 1]);
  });

  it('skipping moves on, and the skipped ones are still there at the end', () => {
    const v = viewRun({ ...run, skipped: [order[0].id] }, [], 'alevel');
    expect([v.next?.id, v.skipped]).toEqual([order[1].id, [order[0].id]]);
    const rest = order.slice(1).map((t) => go(run, t.id, 'full'));
    const end = viewRun({ ...run, skipped: [order[0].id] }, rest, 'alevel');
    expect([end.next, end.done, end.skipped]).toEqual([null, order.length - 1, [order[0].id]]);
    expect(viewRun(run, rest, 'alevel').next?.id).toBe(order[0].id);
  });

  it('at the end, one more go at each type without full marks, as many times as you ask', () => {
    const all = order.flatMap((t, i) => (i === 3 || i === 8 ? [go(run, t.id, 'less'), go(run, t.id, 'less')] : [go(run, t.id, 'full')]));
    const end = viewRun(run, all, 'alevel');
    expect([end.next, end.done, end.missed]).toEqual([null, order.length, [order[3].id, order[8].id]]);
    const back = { ...run, extra: 1 };
    const v = viewRun(back, all, 'alevel');
    expect([v.next?.id, v.again, v.goes.length, v.done]).toEqual([order[3].id, true, 2, order.length]);
    const v2 = viewRun(back, [...all, go(run, order[3].id, 'full')], 'alevel');
    expect([v2.next?.id, v2.missed]).toEqual([order[8].id, [order[8].id]]);
    const still = [...all, go(run, order[3].id, 'full'), go(run, order[8].id, 'less')];
    expect(viewRun(back, still, 'alevel').next).toBeNull();
    expect(viewRun({ ...back, extra: 2 }, still, 'alevel').next?.id).toBe(order[8].id);
  });

  it('says how long is left in a chapter, and what was skipped in it', () => {
    const c = viewRun({ ...run, skipped: [order[1].id] }, [go(run, order[0].id, 'full')], 'alevel').chapters[0];
    const rest = order.filter((t) => t.chapter === 'P1.1').slice(1);
    expect(c).toEqual({ ref: 'P1.1', total: rest.length + 1, done: 1, full: 1, skipped: 1, left: rest.reduce((s, t) => s + t.time, 0) });
    expect([2, 33, 58, 70, 95, 130].map(aboutTime)).toEqual(['about 5 min', 'about 35 min', 'about 60 min', 'about 1 hour', 'about 1½ hours', 'about 2 hours']);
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
    const mac = { '1': { ...newRun(), updatedAt: 5 }, '2': { ...startOver(newRun()), updatedAt: 6 } };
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
