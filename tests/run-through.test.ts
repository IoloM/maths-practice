import { describe, expect, it } from 'vitest';
import { aboutTime, newRun, practiceQuery, provenBy, resumeSeed, runSetId, skillsFor, startOver, viewRun, whereIs, type Run } from '../src/lib/run-through';
import { SKILL_GROUPS } from '../src/content/skills';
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

describe('which question types test the same skill', () => {
  const runnable = [...ENTRY_BY_ID.values()].filter((t) => !t.fixed);

  it('every grouped type exists, and is in one group only', () => {
    const ids = SKILL_GROUPS.flatMap((g) => g.types);
    expect(ids.filter((id) => !ENTRY_BY_ID.has(id) || ENTRY_BY_ID.get(id)!.fixed)).toEqual([]);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    expect(new Set(SKILL_GROUPS.map((g) => g.name)).size).toBe(SKILL_GROUPS.length);
    expect(SKILL_GROUPS.filter((g) => g.types.length < 2)).toEqual([]);
  });

  it('never asks a long exam-style or A* stretch question', () => {
    for (const course of ['alevel', 'as'] as const) expect(skillsFor(course).filter((s) => /\.(long|stretch)-/.test(s.id)).map((s) => s.id)).toEqual([]);
  });

  it('covers every question type once, in textbook order', () => {
    const skills = skillsFor('alevel');
    expect(skills.flatMap((s) => s.types.map((t) => t.id)).sort()).toEqual(runnable.map((t) => t.id).sort());
    expect(new Set(skills.map((s) => s.id)).size).toBe(skills.length);
    const ch = skills.map((s) => CHAPTERS.findIndex((c) => c.ref === s.check.chapter));
    expect(ch).toEqual([...ch].sort((a, b) => a - b));
    expect(new Set(ch).size).toBe(CHAPTERS.length);
    const secs = skills.filter((s) => s.check.chapter === 'P1.1').map((s) => Number(s.check.sections![0].split('.')[1]));
    expect(secs).toEqual([...secs].sort((a, b) => a - b));
  });

  it('is under half as long as asking every type', () => {
    const time = (ts: { time: number }[]) => ts.reduce((n, t) => n + t.time, 0);
    expect(time(skillsFor('alevel').map((s) => s.check))).toBeLessThan(time(runnable) / 2);
  });

  it('keeps to Year 1 for AS', () => {
    const as = skillsFor('as');
    expect(as.length).toBeGreaterThan(50);
    expect(as.every((s) => s.types.every((t) => t.level === 'AS'))).toBe(true);
  });
});

describe('work through everything', () => {
  const order = skillsFor('alevel');
  const run = newRun();
  /** a skill with an easier type in it, and one with another type as hard */
  const mixed = order.find((s) => s.types.some((t) => t.difficulty < s.check.difficulty))!;
  const twin = order.find((s) => provenBy(s).length > 1)!;
  const only = (id: string) => ({ ...run, skipped: order.filter((s) => s.id !== id).map((s) => s.id) });

  it('full marks: that skill is known, and on to the next one', () => {
    const v = viewRun(run, [go(run, order[0].id, 'full')], 'alevel');
    expect([v.next?.id, v.done, v.known, v.gaps]).toEqual([order[1].id, 1, 1, []]);
  });

  it('a dropped mark: onto the list to practise, and still on to the next one', () => {
    const miss = go(run, order[0].id, 'less');
    const v = viewRun(run, [miss], 'alevel');
    expect([v.next?.id, v.done, v.known]).toEqual([order[1].id, 1, 0]);
    expect(v.gaps.map((g) => [g.skill.id, g.last])).toEqual([[order[0].id, miss]]);
  });

  it('full marks while practising takes it off the list, with any type as hard as the check', () => {
    const miss = go(run, twin.id, 'less');
    const other = provenBy(twin)[1].id;
    expect(viewRun(run, [miss, go(run, other, 'less', { setId: undefined })], 'alevel').gaps).toHaveLength(1);
    const v = viewRun(run, [miss, go(run, other, 'full', { setId: undefined })], 'alevel');
    expect([v.gaps, v.known, v.done]).toEqual([[], 1, 1]);
  });

  it('an easier question of the same skill is not enough', () => {
    const easy = mixed.types.find((t) => t.difficulty < mixed.check.difficulty)!.id;
    expect(viewRun(only(mixed.id), [go(run, easy, 'full', { setId: undefined })], 'alevel').next?.id).toBe(mixed.id);
    expect(viewRun(run, [go(run, mixed.id, 'less'), go(run, easy, 'full', { setId: undefined })], 'alevel').gaps).toHaveLength(1);
    expect(practiceQuery([mixed]).t.split(',')).not.toContain(easy);
  });

  it('marks you gave yourself count, but giving up never counts as full marks', () => {
    const claimed = go(run, order[0].id, 'less');
    claimed.parts[0].self = { score: claimed.marks, ticks: [], claimed: true };
    expect(viewRun(run, [claimed], 'alevel').known).toBe(1);
    expect(viewRun(run, [go(run, order[0].id, 'full', { gaveUp: true })], 'alevel').gaps).toHaveLength(1);
  });

  it('leaves out a skill you already had full marks on, whichever of its questions that was', () => {
    const had = [go(run, provenBy(twin)[1].id, 'full', { setId: undefined }), go(run, order.find((s) => s !== twin)!.id, 'full', { setId: 'paper-7' })];
    const v = viewRun(run, had, 'alevel');
    expect([v.done, v.known, v.had]).toEqual([2, 2, 2]);
    expect(viewRun(only(twin.id), had, 'alevel').next).toBeNull();
    // the best go counts, whether the mistakes came before it or after
    expect(viewRun(run, [...had, go(run, twin.id, 'less', { setId: undefined })], 'alevel').known).toBe(2);
  });

  it('marks dropped outside the check are not on the list: the check still asks', () => {
    const v = viewRun(run, [go(run, order[0].id, 'less', { setId: undefined })], 'alevel');
    expect([v.next?.id, v.done, v.gaps]).toEqual([order[0].id, 0, []]);
  });

  it('starting again checks every skill, and then counts what you do from there', () => {
    const before = [go(run, order[0].id, 'full'), go(run, order[1].id, 'full', { setId: undefined }), go(run, order[2].id, 'less')];
    const over = startOver(run, clock + 1);
    expect(over.round).toBe(2);
    const v = viewRun(over, before, 'alevel');
    expect([v.next?.id, v.done, v.gaps]).toEqual([order[0].id, 0, []]);
    const after = [...before, go(over, order[0].id, 'full'), go(over, order[1].id, 'full', { setId: undefined })];
    expect([viewRun(over, after, 'alevel').next?.id, viewRun(over, after, 'alevel').had]).toEqual([order[2].id, 1]);
  });

  it('skipping moves on, and the skipped ones are still there at the end', () => {
    const v = viewRun({ ...run, skipped: [order[0].id] }, [], 'alevel');
    expect([v.next?.id, v.skipped]).toEqual([order[1].id, [order[0].id]]);
    const rest = order.slice(1).map((s) => go(run, s.id, 'full'));
    const end = viewRun({ ...run, skipped: [order[0].id] }, rest, 'alevel');
    expect([end.next, end.done, end.skipped]).toEqual([null, order.length - 1, [order[0].id]]);
    expect(viewRun(run, rest, 'alevel').next?.id).toBe(order[0].id);
  });

  it('at the end, lists what to practise in textbook order', () => {
    const end = viewRun(run, order.map((s, i) => go(run, s.id, i === 8 || i === 3 ? 'less' : 'full')), 'alevel');
    expect([end.next, end.done, end.known]).toEqual([null, order.length, order.length - 2]);
    expect(end.gaps.map((g) => g.skill.id)).toEqual([order[3].id, order[8].id]);
  });

  it('says how long is left in a chapter, and what was skipped in it', () => {
    const v = viewRun({ ...run, skipped: [order[1].id] }, [go(run, order[0].id, 'full'), go(run, order[2].id, 'less')], 'alevel');
    const ch = order.filter((s) => s.check.chapter === 'P1.1');
    const left = ch.filter((s) => s !== order[0] && s !== order[2]).reduce((n, s) => n + s.check.time, 0);
    expect(v.chapters[0]).toEqual({ ref: 'P1.1', total: ch.length, done: 2, known: 1, gaps: 1, skipped: 1, left });
    expect(v.left).toBe(order.filter((s) => s !== order[0] && s !== order[2]).reduce((n, s) => n + s.check.time, 0));
    expect([2, 33, 58, 70, 95, 130].map(aboutTime)).toEqual(['about 5 min', 'about 35 min', 'about 60 min', 'about 1 hour', 'about 1½ hours', 'about 2 hours']);
  });

  it('carries on from a chosen chapter, then comes back for what was missed before it', () => {
    const from = { ...run, from: 'P2.6' };
    expect(viewRun(from, [], 'alevel').next?.check.chapter).toBe('P2.6');
    const i = order.findIndex((s) => s.check.chapter === 'P2.6');
    const after = order.slice(i).map((s) => go(run, s.id, 'full'));
    expect(viewRun(from, after, 'alevel').next?.id).toBe(order[0].id);
  });

  it('brings back the question left on screen until it has been answered', () => {
    const left = { ...run, now: { templateId: order[0].id, seed: 7 } };
    expect(resumeSeed(left, viewRun(left, [], 'alevel'))).toBe(7);
    expect(resumeSeed(left, viewRun(left, [go(run, order[0].id, 'less', { seed: 7 })], 'alevel'))).toBeNull();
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
    const t = order.find((s) => s.check.chapter === 'P1.1' && s.check.sections?.[0] === '1.5')!.check;
    expect(whereIs(t)).toEqual({ book: 'Pure Year 1', chapter: '1 Algebraic expressions', section: '1.5 Surds' });
  });
});
