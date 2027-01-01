/**
 * Problem reports: someone says a question or the app has a fault, or a page crashes. The report goes
 * to the app's Supabase project (see supabase/migrations/20270101000000_problem_reports.sql) through
 * `report_problem`, which anyone may call, signed in or not. Reports are checked and answered (see
 * tools/reports.ts); this device keeps a random token for each one and reads back the status and
 * reply with `report_replies`, so the person sees what happened.
 *
 * Reports made offline wait on this device and go when it's back online. Nothing here can break the
 * app: every call is wrapped.
 */
import { cloudConfigured, supabase } from './cloud';

export type ProblemKind = 'marking' | 'question' | 'display' | 'crash' | 'other';
export type ProblemStatus = 'new' | 'checking' | 'fixed' | 'not-a-fault' | 'need-more';

export const KIND_LABEL: Record<ProblemKind, string> = {
  marking: 'Marked wrong but I think it’s right',
  question: 'A mistake in the question, hints or solution',
  display: 'Something doesn’t look right',
  crash: 'A page stopped working',
  other: 'Something else',
};
export const STATUS_LABEL: Record<ProblemStatus | 'waiting', string> = {
  waiting: 'Waiting to send',
  new: 'Sent',
  checking: 'Being checked',
  fixed: 'Fixed',
  'not-a-fault': 'Checked: not a fault',
  'need-more': 'Needs more detail',
};

/** What a report says about where it came from (kept small: the database takes up to 32 KB). */
export type ProblemContext = Record<string, unknown>;

export interface NewReport {
  kind: ProblemKind;
  message: string;
  /** the page, e.g. "#/q/p1.2.quadratic-model/3" */
  place: string;
  /** "templateId:seed" for a question */
  question?: string;
  /** a short name for the list, e.g. the question's title */
  title: string;
  context: ProblemContext;
}

/** A report made on this device. */
export interface MyReport {
  token: string;
  at: number;
  kind: ProblemKind;
  title: string;
  message: string;
  place: string;
  /** still here to send (offline, or the service was unreachable) */
  waiting?: { question?: string; context: ProblemContext };
  status?: ProblemStatus;
  reply?: string;
  updatedAt?: string;
  /** the updatedAt the person has seen */
  seen?: string;
}

const KEY = 'mp.problems.v1';
const DEVICE = 'mp.device';
const CHECKED = 'mp.problems.checked';
// set by the build (vite.config.ts); not there in unit tests
declare const __APP_VERSION__: string | undefined;
export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'test';
/** reports can be sent from this copy of the app */
export const canSendReports = cloudConfigured;

const listeners = new Set<() => void>();
export function onReports(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

function read(): MyReport[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function write(list: MyReport[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    /* private mode or full: reports still send, they just aren't remembered */
  }
  listeners.forEach((f) => f());
}

export const myReports = (): MyReport[] => read().sort((a, b) => b.at - a.at);

let sessionDevice = '';
/** A random name for this device (not tied to the person), so the daily limit is per device. */
export function deviceId(): string {
  try {
    let d = localStorage.getItem(DEVICE);
    if (!d || !/^[A-Za-z0-9_-]{8,64}$/.test(d)) {
      d = randomId();
      localStorage.setItem(DEVICE, d);
    }
    return d;
  } catch {
    return (sessionDevice ||= randomId());
  }
}
function randomId(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const uuid = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));

/** Cut long text so the report fits the database's limits. */
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
function fit(context: ProblemContext): ProblemContext {
  const s = JSON.stringify(context);
  if (s.length <= 24_000) return context;
  return { ...Object.fromEntries(Object.entries(context).filter(([k]) => k !== 'parts' && k !== 'stack')), cut: true };
}

export class ReportError extends Error {}

/**
 * Send a report (or keep it to send later). Resolves 'sent' once it's stored, 'waiting' if it will go
 * when the device is back online. Throws ReportError when it can't be sent at all (too many today).
 */
export async function sendReport(r: NewReport): Promise<'sent' | 'waiting'> {
  const mine: MyReport = {
    token: uuid(),
    at: Date.now(),
    kind: r.kind,
    title: cut(r.title, 120),
    message: cut(r.message.trim(), 2000),
    place: cut(r.place, 300),
    waiting: { question: r.question, context: fit(r.context) },
  };
  write([mine, ...read()]);
  const res = await sendOne(mine);
  if (res === 'refused') {
    write(read().filter((m) => m.token !== mine.token));
    throw new ReportError('Too many reports have been sent from here today. Please try again tomorrow.');
  }
  return res;
}

let sending: Promise<void> | null = null;
/** Send anything still waiting on this device. */
export function sendWaiting(): Promise<void> {
  if (!canSendReports) return Promise.resolve();
  sending ??= (async () => {
    for (const m of read().filter((x) => x.waiting)) {
      const r = await sendOne(m);
      if (r === 'refused') write(read().filter((x) => x.token !== m.token));
      if (r === 'waiting') break; // still offline: try the rest later
    }
  })().finally(() => (sending = null));
  return sending;
}

async function sendOne(m: MyReport): Promise<'sent' | 'waiting' | 'refused'> {
  if (!canSendReports || !m.waiting) return m.waiting ? 'waiting' : 'sent';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'waiting';
  try {
    const sb = await supabase();
    const { error } = await sb.rpc('report_problem', {
      p_token: m.token,
      p_device: deviceId(),
      p_kind: m.kind,
      p_message: m.message,
      p_place: m.place,
      p_question: m.waiting.question ?? '',
      p_context: m.waiting.context,
      p_app: APP_VERSION,
    });
    if (error) return /too many/i.test(error.message) ? 'refused' : 'waiting';
    write(read().map((x) => (x.token === m.token ? { ...x, waiting: undefined, status: x.status ?? 'new' } : x)));
    return 'sent';
  } catch {
    return 'waiting';
  }
}

/** Fetch the status and reply of this device's reports. At most once an hour unless `now` is set. */
export async function refreshReplies(force = false): Promise<void> {
  if (!canSendReports) return;
  const sent = read().filter((m) => !m.waiting);
  if (!sent.length) return;
  try {
    const last = Number(localStorage.getItem(CHECKED) ?? 0);
    if (!force && Date.now() - last < 3_600_000) return;
    localStorage.setItem(CHECKED, String(Date.now()));
  } catch {
    /* private mode: check anyway */
  }
  try {
    const sb = await supabase();
    const { data, error } = await sb.rpc('report_replies', { p_tokens: sent.slice(0, 100).map((m) => m.token) });
    if (error || !Array.isArray(data)) return;
    const by = new Map((data as { token: string; status: ProblemStatus; reply: string; updated_at: string }[]).map((r) => [r.token, r]));
    write(read().map((m) => {
      const r = by.get(m.token);
      return r ? { ...m, status: r.status, reply: r.reply, updatedAt: r.updated_at } : m;
    }));
  } catch {
    /* offline: next time */
  }
}

/** Reports with an answer the person hasn't seen yet. */
export const unseenReplies = (list = read()): MyReport[] => list.filter((m) => m.status && m.status !== 'new' && m.updatedAt && m.updatedAt !== m.seen);

export function markRepliesSeen() {
  const list = read();
  if (!unseenReplies(list).length) return;
  write(list.map((m) => (m.updatedAt ? { ...m, seen: m.updatedAt } : m)));
}

export function forgetReport(token: string) {
  write(read().filter((m) => m.token !== token));
}

// ---------------------------------------------------------------- crashes
const CRASHES = 'mp.problems.crashes';
/**
 * A page crashed: send its error once (per error and page, per day), so it gets looked at even if
 * nobody reports it. Only the error, the page and the app's version go: nothing about the person.
 */
export async function reportCrash(error: unknown, place: string): Promise<'sent' | 'waiting' | 'skipped'> {
  if (!canSendReports) return 'skipped';
  const e = error instanceof Error ? error : new Error(String(error));
  const key = `${new Date().toISOString().slice(0, 10)}|${place}|${e.message.slice(0, 80)}`;
  try {
    const done: string[] = JSON.parse(localStorage.getItem(CRASHES) ?? '[]');
    if (done.includes(key)) return 'skipped';
    localStorage.setItem(CRASHES, JSON.stringify([key, ...done].slice(0, 20)));
  } catch {
    /* private mode: send it anyway */
  }
  try {
    return await sendReport({
      kind: 'crash',
      message: cut(e.message, 500),
      place,
      title: `Error on ${place || 'a page'}`,
      context: { error: cut(e.message, 500), name: e.name, stack: cut(e.stack ?? '', 4000), ...deviceContext() },
    });
  } catch {
    return 'skipped';
  }
}

/** The device, screen and settings a fault may depend on (no personal details). */
export function deviceContext(): ProblemContext {
  try {
    return {
      browser: cut(navigator.userAgent, 300),
      screen: `${window.innerWidth}×${window.innerHeight}`,
      touch: navigator.maxTouchPoints > 0,
      dark: window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
      online: navigator.onLine,
      app: APP_VERSION,
    };
  } catch {
    return { app: APP_VERSION };
  }
}

// ---------------------------------------------------------------- admins: every report
export interface ReportRow {
  id: number;
  token: string;
  created_at: string;
  updated_at: string;
  user_id: string | null;
  kind: ProblemKind;
  message: string;
  place: string;
  question: string | null;
  context: ProblemContext;
  app: string;
  status: ProblemStatus;
  reply: string;
}

export async function allReports(): Promise<ReportRow[]> {
  const sb = await supabase();
  const { data, error } = await sb.from('problem_reports').select('*').order('created_at', { ascending: false }).limit(300);
  if (error) throw new ReportError(error.message);
  return (data ?? []) as ReportRow[];
}

export async function answerReport(id: number, status: ProblemStatus, reply: string): Promise<void> {
  const sb = await supabase();
  const { error } = await sb.from('problem_reports').update({ status, reply: cut(reply.trim(), 1000) }).eq('id', id);
  if (error) throw new ReportError(error.message);
}
