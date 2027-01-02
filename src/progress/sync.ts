/**
 * REVISION AUTO-SYNC — reports Iolo's finished attempts to the planner tracker.
 * A TypeScript copy of ../../../iolo-plan-web/sync/report-work.js, plus the
 * chapter -> planner-key map and the Iolo-only gate. Feeds the nightly server
 * fold (apps -> work_events inbox -> fold -> planner). See
 * iolo-plan-web/sync/README.md.
 *
 * KEEP when editing: the recordAttempt() hook in record.ts calls
 * reportMathsAttempt(). If chapter refs change, update CHAPTER_KEY. The planner
 * keys must stay in step with the planner's mathsProg (Mathematics:: ...).
 *
 * GATE: only reports when the signed-in user is Iolo — his admin account, whose
 * username is "iolo" (verified against the login service; NOT "iolom"). This app
 * has other students (study group); without the gate their work would land in
 * Iolo's tracker. If another admin is ever added, tighten this.
 */
import type { Attempt } from '../storage/types';
import { cloudMe } from '../lib/cloud';

const PLAN_URL = 'https://qlqafyxwqjegabeccfpw.supabase.co';
const PLAN_KEY = 'sb_publishable_UJxuRtA88jduAqR23nJD2A_iSAXzeQT'; // planner publishable key (already public)
const UID = '6ff4f81f-46cf-4466-912c-06a227677fd8'; // planner user id
const QKEY = '__workReportQueue_v1';
/** Only report work finished on/after this; earlier work was logged by hand. */
const CUTOVER = new Date(2026, 11, 31).getTime(); // 31 Dec 2026, local

/** Attempt.chapter (ChapterRef e.g. "P1.14") -> exact planner mathsProg key. */
const CHAPTER_KEY: Record<string, string> = {
  'P1.1': 'Mathematics::Algebraic expressions (Y1)',
  'P1.2': 'Mathematics::Quadratics (Y1)',
  'P1.3': 'Mathematics::Equations & inequalities (Y1)',
  'P1.4': 'Mathematics::Graphs & transformations (Y1)',
  'P1.5': 'Mathematics::Straight line graphs (Y1)',
  'P1.6': 'Mathematics::Circles (Y1)',
  'P1.7': 'Mathematics::Algebraic methods (Y1)',
  'P1.8': 'Mathematics::The binomial expansion (Y1)',
  'P1.9': 'Mathematics::Trigonometric ratios (Y1)',
  'P1.10': 'Mathematics::Trig identities & equations (Y1)',
  'P1.11': 'Mathematics::Vectors (Y1)',
  'P1.12': 'Mathematics::Differentiation (Y1)',
  'P1.13': 'Mathematics::Integration (Y1)',
  'P1.14': 'Mathematics::Exponentials & logarithms (Y1)',
  'SM1.1': 'Mathematics::Data collection (Y1)',
  'SM1.2': 'Mathematics::Measures of location & spread (Y1)',
  'SM1.3': 'Mathematics::Representations of data (Y1)',
  'SM1.4': 'Mathematics::Correlation (Y1)',
  'SM1.5': 'Mathematics::Probability (Y1)',
  'SM1.6': 'Mathematics::Statistical distributions (Y1)',
  'SM1.7': 'Mathematics::Hypothesis testing (Y1)',
  'SM1.8': 'Mathematics::Modelling in mechanics (Y1)',
  'SM1.9': 'Mathematics::Constant acceleration (Y1)',
  'SM1.10': 'Mathematics::Forces & motion (Y1)',
  'SM1.11': 'Mathematics::Variable acceleration (Y1)',
  'P2.1': 'Mathematics::Algebraic methods & partial fractions (Y2)',
  'P2.2': 'Mathematics::Functions & graphs (Y2)',
  'P2.3': 'Mathematics::Sequences & series (Y2)',
  'P2.4': 'Mathematics::Binomial expansion (Y2)',
  'P2.5': 'Mathematics::Radians (Y2)',
  'P2.6': 'Mathematics::Trigonometric functions (Y2)',
  'P2.7': 'Mathematics::Trigonometry & modelling (Y2)',
  'P2.8': 'Mathematics::Parametric equations (Y2)',
  'P2.9': 'Mathematics::Differentiation (Y2)',
  'P2.10': 'Mathematics::Numerical methods (Y2)',
  'P2.11': 'Mathematics::Integration (Y2)',
  'P2.12': 'Mathematics::3D vectors (Y2)',
  'SM2.1': 'Mathematics::Regression & correlation (Y2)',
  'SM2.2': 'Mathematics::Conditional probability (Y2)',
  'SM2.3': 'Mathematics::The normal distribution (Y2)',
  'SM2.4': 'Mathematics::Moments (Y2)',
  'SM2.5': 'Mathematics::Forces & friction (Y2)',
  'SM2.6': 'Mathematics::Projectiles (Y2)',
  'SM2.7': 'Mathematics::Applications of forces (Y2)',
  'SM2.8': 'Mathematics::Further kinematics (Y2)',
};

interface Ev {
  uid: string; subject: string; topic_key: string; label: string;
  minutes: number; done: boolean; local_date: string; dedupe_key: string; source: string;
}

function localDate(ms: number): string {
  const d = new Date(ms); const z = (n: number) => (n < 10 ? '0' : '') + n;
  return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
}
function loadQ(): Ev[] { try { return JSON.parse(localStorage.getItem(QKEY) || '[]'); } catch { return []; } }
function saveQ(q: Ev[]) { try { localStorage.setItem(QKEY, JSON.stringify(q.slice(-500))); } catch { /* private mode */ } }
function send(ev: Ev): Promise<boolean> {
  return fetch(PLAN_URL + '/rest/v1/work_events', {
    method: 'POST',
    headers: { apikey: PLAN_KEY, Authorization: 'Bearer ' + PLAN_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify([ev]),
  }).then((r) => { if (!r.ok && r.status !== 409) throw new Error('report ' + r.status); return true; });
}
let flushing = false;
export function flushReports(): Promise<void> {
  if (flushing) return Promise.resolve();
  const q = loadQ(); if (!q.length) return Promise.resolve();
  flushing = true; const done: Record<string, 1> = {};
  let p: Promise<void> = Promise.resolve();
  for (const ev of q) {
    // record what actually lands; a failed send is simply left in the queue to retry
    p = p.then(() => send(ev).then(() => { if (ev && ev.dedupe_key) done[ev.dedupe_key] = 1; }, () => { /* keep */ }));
  }
  return p.then(() => {
    const cur = loadQ();                              // re-read: an attempt may have been queued during the flush
    const rest = cur.filter((ev) => !(ev && done[ev.dedupe_key]));
    saveQ(rest);                                      // drop only what landed, never overwrite new work
    flushing = false;
    if (rest.length && Object.keys(done).length) { try { setTimeout(() => void flushReports(), 0); } catch { /* ignore */ } }  // progress made, more waiting: drain now
  }).catch(() => { flushing = false; });
}

function isIolo(): boolean {
  try { const me = cloudMe(); return !!me && (me.admin || me.username.toLowerCase() === 'iolo'); } catch { return false; }
}
/** Only report from the real sites — never localhost, dev or e2e/preview builds. */
function onLiveSite(): boolean {
  try { const h = location.hostname; return h === 'iolomaths.co.uk' || h === 'www.iolomaths.co.uk' || h === 'iolom.github.io'; } catch { return false; }
}

/** Report one finished attempt — called from recordAttempt. No-op unless it's Iolo on the live site. */
export function reportMathsAttempt(a: Attempt, estimatedMin: number): void {
  try {
    if (!onLiveSite() || !isIolo()) return;
    if (!a || !a.chapter || !(a.finishedAt >= CUTOVER)) return;
    const key = CHAPTER_KEY[a.chapter];
    if (!key) return; // unmapped chapter: skip rather than create a junk planner key
    const mins = Math.round(Number(estimatedMin) || 0);
    if (mins <= 0) return;
    const ev: Ev = {
      uid: UID, subject: 'Mathematics', topic_key: key, label: a.chapter,
      minutes: mins, done: false, local_date: localDate(a.finishedAt),
      dedupe_key: 'maths:' + a.family + ':' + a.startedAt, source: 'maths practice',
    };
    const q = loadQ(); q.push(ev); saveQ(q); void flushReports();
  } catch { /* never break the app */ }
}

try {
  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => void flushReports());
    setInterval(() => void flushReports(), 60000);
  }
} catch { /* ignore */ }
