/**
 * Reporting a problem: the instant check of a marked answer (is the checker right?), and reports
 * being sent, kept to send later when offline, refused past the daily limit, and answered.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ALL_TEMPLATES } from '../src/content/templates/all.gen';
import { generateInstance } from '../src/engine/templates/validate';
import { markPart } from '../src/engine/marking/mark';
import type { MarkResult } from '../src/engine/marking/types';
import { checkParts, checkPartsFully, verdictOf } from '../src/lib/problem-check';

const h = vi.hoisted(() => ({
  calls: [] as { fn: string; args: Record<string, unknown> }[],
  fail: null as string | null,
  replies: [] as { token: string; status: string; reply: string; updated_at: string }[],
}));
vi.mock('../src/lib/cloud', () => ({
  cloudConfigured: true,
  supabase: async () => ({
    rpc: async (fn: string, args: Record<string, unknown>) => {
      h.calls.push({ fn, args });
      if (h.fail) return { data: null, error: { message: h.fail } };
      if (fn === 'report_replies') return { data: h.replies.filter((r) => (args.p_tokens as string[]).includes(r.token)), error: null };
      return { data: true, error: null };
    },
  }),
}));
const store = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k) });

const P = await import('../src/lib/problems');

const inst = (id: string, seed = 3) => generateInstance(ALL_TEMPLATES.find((t) => t.id === id)!, seed);

describe('the instant check', () => {
  it('a wrong expression: the checker is right, with a value where they differ', () => {
    const q = inst('p1.1.simplify-index-laws'); // 18x^{3/2}
    const r = markPart(q.parts[0], '18x^2');
    const [c] = checkParts(q, [{ response: '18x^2', result: r }]);
    expect(c).toMatchObject({ finding: 'differs', typed: '18x^2', readTex: '18x^{2}', answer: '$18x^{\\frac{3}{2}}$' });
    expect(c.detail).toMatch(/^When \$x = 2\$, yours gives \$72\$ but the answer gives \$50\.91\$/);
    expect(verdictOf([c])).toBe('checker-right');
  });

  it('a right answer the checker marked wrong at the time: flagged as a checker fault', () => {
    const q = inst('p1.1.simplify-index-laws');
    const missed: MarkResult = { verdict: 'incorrect', score: 0, max: q.parts[0].marks, messages: [], selfMarkable: true };
    const [c] = checkParts(q, [{ response: '18x sqrt(x)', result: missed }]);
    expect(c.finding).toBe('accepted');
    expect(verdictOf([c])).toBe('checker-wrong');
  });

  it('a number: says what yours works out as', () => {
    const q = inst('p1.1.simplify-surds'); // 13√6
    const r = markPart(q.parts[0], '12sqrt6');
    const [c] = checkParts(q, [{ response: '12sqrt6', result: r }]);
    expect(c.finding).toBe('differs');
    expect(c.detail).toBe('Yours is about $29.39$, but the answer is about $31.84$.');
  });

  it('right value in the wrong form counts as the checker being right', () => {
    const q = inst('p1.1.simplify-surds');
    const r = markPart(q.parts[0], '31.843')!;
    expect(r.score).toBeLessThan(r.max);
    const [c] = checkParts(q, [{ response: '31.843', result: r }]);
    expect(c.finding).toBe('accuracy');
    expect(verdictOf([c])).toBe('checker-right');
  });

  it('an answer it can’t read, and multiple choice shown as words', async () => {
    const q = inst('p1.1.simplify-index-laws');
    const bad = '18x^(3/2';
    const [c] = await checkPartsFully(q, [{ response: bad, result: { verdict: 'incorrect', score: 0, max: 2, messages: [], selfMarkable: true } }]);
    expect(c.finding).toBe('unreadable');
    expect(verdictOf([c])).toBe('unclear');
    const mc = inst('sm2.3.choose-distribution');
    const spec = mc.parts[0].answer as { options: string[]; correct: number[] };
    const wrongPick = String(spec.options.findIndex((_, i) => !spec.correct.includes(i)));
    const [m] = checkParts(mc, [{ response: wrongPick, result: markPart(mc.parts[0], wrongPick) }]);
    expect(m.typed).toBe(spec.options[Number(wrongPick)]);
    expect(m.answer).toBe('Binomial');
  });

  it('leaves parts that haven’t been marked alone (that would give the answer away)', () => {
    const q = inst('p1.1.simplify-index-laws');
    expect(checkParts(q, [{ response: '18x^2' }])).toEqual([]);
  });
});

describe('sending reports', () => {
  beforeEach(() => {
    store.clear();
    h.calls.length = 0;
    h.fail = null;
    h.replies = [];
    vi.unstubAllGlobals();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k) });
  });
  const report = { kind: 'marking' as const, message: 'It is the same', place: '#/q/x/1', question: 'x:1', title: 'Index laws', context: { a: 1 } };

  it('sends one with a token and this device’s id, and remembers it', async () => {
    expect(await P.sendReport(report)).toBe('sent');
    expect(h.calls).toHaveLength(1);
    const a = h.calls[0].args;
    expect(a).toMatchObject({ p_kind: 'marking', p_message: 'It is the same', p_place: '#/q/x/1', p_question: 'x:1', p_context: { a: 1 } });
    expect(a.p_device).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
    expect(a.p_device).toBe(P.deviceId());
    const [m] = P.myReports();
    expect(m).toMatchObject({ token: a.p_token, status: 'new', title: 'Index laws' });
    expect(m.waiting).toBeUndefined();
  });

  it('offline: keeps it and sends it (once, same token) when back online', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    expect(await P.sendReport(report)).toBe('waiting');
    expect(h.calls).toHaveLength(0);
    expect(P.myReports()[0].waiting).toBeDefined();
    vi.stubGlobal('navigator', { onLine: true });
    await P.sendWaiting();
    await P.sendWaiting();
    expect(h.calls).toHaveLength(1);
    expect(h.calls[0].args.p_token).toBe(P.myReports()[0].token);
    expect(P.myReports()[0].waiting).toBeUndefined();
  });

  it('the service unreachable: waits; too many today: says so and drops it', async () => {
    h.fail = 'Failed to fetch';
    expect(await P.sendReport(report)).toBe('waiting');
    h.fail = 'too many problem reports today';
    await expect(P.sendReport(report)).rejects.toThrow(/Too many reports/);
    expect(P.myReports()).toHaveLength(1);
  });

  it('fetches answers (at most hourly unless asked) and knows which are unseen', async () => {
    await P.sendReport(report);
    const token = P.myReports()[0].token;
    h.replies = [{ token, status: 'fixed', reply: 'Fixed, thanks.', updated_at: '2027-01-02T10:00:00Z' }];
    await P.refreshReplies(true);
    expect(P.myReports()[0]).toMatchObject({ status: 'fixed', reply: 'Fixed, thanks.' });
    expect(P.unseenReplies()).toHaveLength(1);
    P.markRepliesSeen();
    expect(P.unseenReplies()).toHaveLength(0);
    const n = h.calls.length;
    await P.refreshReplies();
    expect(h.calls.length).toBe(n); // checked less than an hour ago
  });

  it('a crash is sent by itself, once per error and page a day', async () => {
    expect(await P.reportCrash(new Error('x is undefined'), '#/progress')).toBe('sent');
    expect(await P.reportCrash(new Error('x is undefined'), '#/progress')).toBe('skipped');
    expect(await P.reportCrash(new Error('x is undefined'), '#/exams')).toBe('sent');
    expect(h.calls.map((c) => c.args.p_kind)).toEqual(['crash', 'crash']);
    expect(h.calls[0].args.p_context).toMatchObject({ error: 'x is undefined', name: 'Error' });
  });
});
