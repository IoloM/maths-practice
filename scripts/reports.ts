/**
 * Problem reports sent from the app (supabase/migrations/20270101000000_problem_reports.sql): list
 * them, look at one with its question re-marked by the checker as it is now, and answer them. Run it
 * through supabase/reports.sh, which gets the secret key without showing it:
 *
 *   supabase/reports.sh list [--all]                 the open reports (new or being checked), or all
 *   supabase/reports.sh show <id>                    one report in full, re-marked with the current code
 *   supabase/reports.sh recheck                      re-mark every open marking report with the current code
 *   supabase/reports.sh reply <id> <status> "<text>" answer one; status: checking | fixed | not-a-fault | need-more
 *   supabase/reports.sh json [--all]                 the open reports as JSON
 *
 * The person who sent a report sees the status and the reply in the app (Settings → Report a problem).
 * When a fix for a report goes live, also add a short plain line about it to src/content/whats-new.ts
 * (shown on Settings), under today's date.
 */
import { getInstance } from '../src/content/bank';
import { markPart } from '../src/engine/marking/mark';
import type { FtValue, MarkResult, Response } from '../src/engine/marking/types';
import { checkPart, verdictOf, type PartCheck } from '../src/lib/problem-check';
import type { ReportRow } from '../src/lib/problems';

const { SUPABASE_URL, SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SECRET_KEY) {
  console.error('Missing SUPABASE_URL or SECRET_KEY: run this through supabase/reports.sh');
  process.exit(1);
}
const headers: Record<string, string> = { apikey: SECRET_KEY, 'content-type': 'application/json', ...(SECRET_KEY.startsWith('eyJ') ? { authorization: `Bearer ${SECRET_KEY}` } : {}) };

async function rest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { ...headers, ...(init.headers as Record<string, string> | undefined) } });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return (res.status === 204 ? null : await res.json()) as T;
}

const OPEN = 'status=in.(new,checking)';
const reports = (all: boolean) => rest<ReportRow[]>(`problem_reports?select=*&order=created_at.asc${all ? '' : `&${OPEN}`}`);
const one = async (id: number) => (await rest<ReportRow[]>(`problem_reports?select=*&id=eq.${id}`))[0];

const when = (t: string) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

interface CtxPart {
  label: string;
  response?: Response;
  typed: string;
  verdict?: string;
  score?: number;
  max: number;
  messages?: string[];
  claimed?: boolean;
}
interface Ctx {
  question?: { id: string; seed: number; title: string; mode?: string };
  parts?: CtxPart[];
  check?: PartCheck[];
  verdict?: string;
  browser?: string;
  screen?: string;
  touch?: boolean;
  dark?: boolean;
  error?: string;
  stack?: string;
}

/** Mark the reported answers again, in order (follow-through from earlier parts), as the app does now. */
async function remark(r: ReportRow): Promise<{ title: string; checks: (PartCheck & { then?: string; now?: string })[] } | { error: string } | null> {
  const ctx = r.context as Ctx;
  const m = r.question ? /^(.+):(\d+)$/.exec(r.question) : null;
  if (!m || !ctx.parts) return null;
  let inst;
  try {
    inst = await getInstance(m[1], Number(m[2]));
  } catch (e) {
    return { error: `couldn't make the question: ${(e as Error).message}` };
  }
  const prev: Record<string, FtValue | undefined> = {};
  const checks: (PartCheck & { then?: string; now?: string })[] = [];
  for (let i = 0; i < inst.parts.length; i++) {
    const part = inst.parts[i];
    const sent = ctx.parts[i];
    // older reports have only the typed text
    const response = sent?.response ?? (sent?.typed ? sent.typed : undefined);
    let res: MarkResult | undefined = response === undefined ? undefined : markPart(part, response, prev);
    if (res?.verdict === 'invalid' && typeof response === 'string' && response.includes('\\')) {
      try {
        const { ceNormalise } = await import('../src/engine/marking/ce-fallback');
        const alt = await ceNormalise(response);
        if (alt) res = markPart(part, alt, prev);
      } catch {
        /* the second reader isn't available here */
      }
    }
    prev[part.label] = res?.value ? { ...res.value, correct: res.verdict === 'correct' && !res.ft } : res ? { correct: res.verdict === 'correct' } : undefined;
    if (!sent?.verdict) continue;
    const c = checkPart(part, i, response, res);
    checks.push({ ...c, then: `${sent.verdict} ${sent.score ?? '?'}/${sent.max}`, now: res ? `${res.verdict} ${res.score}/${res.max}` : 'not marked' });
  }
  return { title: inst.templateId, checks };
}

function line(r: ReportRow) {
  const ctx = r.context as Ctx;
  const what = r.question ?? (r.kind === 'crash' ? clip(ctx.error ?? r.message, 50) : r.place);
  return `#${String(r.id).padEnd(4)} ${when(r.created_at).padEnd(16)} ${r.kind.padEnd(8)} ${r.status.padEnd(11)} ${clip(what, 46).padEnd(46)} ${ctx.verdict ?? ''} ${r.message ? `“${clip(r.message, 60)}”` : ''}`;
}

async function show(id: number) {
  const r = await one(id);
  if (!r) return console.log(`No report #${id}`);
  const ctx = r.context as Ctx;
  console.log(`#${r.id}  ${r.kind}  ${r.status}  ${when(r.created_at)}  ${r.user_id ? `signed in (${r.user_id})` : 'not signed in'}  app ${r.app}`);
  console.log(`Place:    ${r.place}`);
  if (ctx.question) console.log(`Question: ${r.question}  ${ctx.question.title}  (${ctx.question.mode ?? ''})`);
  if (r.message) console.log(`Message:  “${r.message}”`);
  console.log(`Device:   ${ctx.browser ?? '?'}  ${ctx.screen ?? ''}${ctx.touch ? ' touch' : ''}${ctx.dark ? ' dark' : ''}`);
  if (r.reply) console.log(`Replied:  ${r.reply}`);
  if (ctx.error) console.log(`\nError: ${ctx.error}\n${ctx.stack ?? ''}`);
  if (ctx.verdict) console.log(`\nInstant check on the device: ${ctx.verdict}`);
  const again = await remark(r);
  if (again && 'error' in again) console.log(`\nRe-marking: ${again.error}`);
  else if (again) {
    for (const c of again.checks) {
      console.log(`\n${c.label ? `Part (${c.label})` : 'Answer'}  [${c.max} marks]`);
      console.log(`  typed:    ${c.typed}`);
      console.log(`  then:     ${c.then}`);
      console.log(`  now:      ${c.now}`);
      if (c.readTex) console.log(`  read as:  ${c.readTex}`);
      console.log(`  answer:   ${c.answer}`);
      console.log(`  finding:  ${c.finding}${c.detail ? ` — ${c.detail}` : ''}`);
    }
    console.log(`\nIs the checker right now? ${verdictOf(again.checks)}`);
  }
  console.log('\nEverything sent:');
  console.log(JSON.stringify(r.context, null, 1));
}

async function recheck() {
  const open = (await reports(false)).filter((r) => r.kind === 'marking' && r.question);
  if (!open.length) return console.log('No open marking reports.');
  for (const r of open) {
    const again = await remark(r);
    if (!again || 'error' in again) {
      console.log(`#${r.id}  ${r.question}  ${again ? again.error : 'nothing to re-mark'}`);
      continue;
    }
    const lostThen = again.checks.filter((c) => c.then && !/ (\d+)\/\1$/.test(c.then));
    const fixedNow = lostThen.filter((c) => c.now && / (\d+)\/\1$/.test(c.now));
    console.log(`#${r.id}  ${r.question}  ${fixedNow.length ? `now accepted: ${fixedNow.map((c) => c.label || 'answer').join(', ')}` : 'same marks as before'}  (${verdictOf(again.checks)})`);
  }
}

const STATUSES = ['new', 'checking', 'fixed', 'not-a-fault', 'need-more'];

async function reply(id: number, status: string, text: string) {
  if (!STATUSES.includes(status)) throw new Error(`status must be one of ${STATUSES.join(', ')}`);
  if (text.length > 1000) throw new Error('the reply can be at most 1000 characters');
  await rest(`problem_reports?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status, reply: text }), headers: { prefer: 'return=minimal' } });
  const r = await one(id);
  console.log(`#${id} is now ${r.status}: ${r.reply}`);
}

const [cmd, ...args] = process.argv.slice(2);
const all = args.includes('--all');
try {
  switch (cmd) {
    case 'list': {
      const rows = await reports(all);
      console.log(rows.length ? rows.map(line).join('\n') : all ? 'No reports yet.' : 'No open reports.');
      break;
    }
    case 'json':
      console.log(JSON.stringify(await reports(all), null, 1));
      break;
    case 'show':
      await show(Number(args[0]));
      break;
    case 'recheck':
      await recheck();
      break;
    case 'reply':
      await reply(Number(args[0]), args[1], args.slice(2).join(' '));
      break;
    default:
      console.log('Commands: list [--all] · show <id> · recheck · reply <id> <status> "<text>" · json [--all]');
  }
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
