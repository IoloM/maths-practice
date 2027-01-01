import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { ErrorBox, Loading } from '../components/bits';
import { ReportForm } from '../components/ReportDialog';
import { cloudMe, onCloudMe } from '../lib/cloud';
import {
  KIND_LABEL,
  STATUS_LABEL,
  allReports,
  answerReport,
  canSendReports,
  forgetReport,
  markRepliesSeen,
  myReports,
  onReports,
  refreshReplies,
  sendWaiting,
  type MyReport,
  type ProblemKind,
  type ProblemStatus,
  type ReportRow,
} from '../lib/problems';
import { href } from '../router';

const when = (t: number | string) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** For admins a new report is "New"; the person who sent it sees "Sent". */
const adminLabel = (s: ProblemStatus) => (s === 'new' ? 'New' : STATUS_LABEL[s]);

function Status({ s, admin }: { s: ProblemStatus | 'waiting'; admin?: boolean }) {
  return (
    <span className={`report-status ${s}`}>
      {s === 'fixed' && <Icon name="check" size={14} />}
      {admin && s !== 'waiting' ? adminLabel(s) : STATUS_LABEL[s]}
    </span>
  );
}

/** A link to the question a report is about, from its "templateId:seed". */
const questionHref = (q: string | null | undefined) => {
  const m = q ? /^(.+):(\d+)$/.exec(q) : null;
  return m ? href(`/q/${m[1]}/${m[2]}`) : null;
};

function Mine() {
  const [list, setList] = useState<MyReport[]>(myReports);
  useEffect(() => {
    const off = onReports(() => setList(myReports()));
    void sendWaiting().then(() => refreshReplies(true));
    return off;
  }, []);
  // seeing the list counts as seeing the replies (after it has drawn, so the new ones still stand out)
  useEffect(() => {
    const t = setTimeout(markRepliesSeen, 1500);
    return () => clearTimeout(t);
  }, [list]);
  if (!list.length) return <p className="small muted">You haven’t reported anything from this device.</p>;
  return (
    <ul className="report-list">
      {list.map((m) => {
        const s = m.waiting ? 'waiting' : (m.status ?? 'new');
        const fresh = m.updatedAt && m.updatedAt !== m.seen && m.status !== 'new';
        const q = m.place.startsWith('#/q/') ? m.place.split(' ')[0] : null;
        return (
          <li className="report-item" key={m.token}>
            <div className="report-item-head">
              <b>{m.title}</b>
              {fresh && <span className="chip chip-accent">New reply</span>}
              <Status s={s} />
            </div>
            <p className="small muted">
              {KIND_LABEL[m.kind]} · {when(m.at)}
              {q && (
                <>
                  {' · '}
                  <a href={q}>Open the question</a>
                </>
              )}
            </p>
            {m.message && <p className="small">“{m.message}”</p>}
            {m.reply && <p className="report-reply">{m.reply}</p>}
            {!m.reply && s === 'new' && <p className="small muted">Sent. It hasn’t been looked at yet.</p>}
            {(s === 'fixed' || s === 'not-a-fault') && (
              <button className="btn btn-small btn-ghost" onClick={() => forgetReport(m.token)}>
                Remove from this list
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const STATUSES: ProblemStatus[] = ['new', 'checking', 'fixed', 'not-a-fault', 'need-more'];

function AdminReport({ r, onSaved }: { r: ReportRow; onSaved: (r: ReportRow) => void }) {
  const [status, setStatus] = useState<ProblemStatus>(r.status);
  const [reply, setReply] = useState(r.reply);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | string>('idle');
  const q = questionHref(r.question);
  const verdict = (r.context as { verdict?: string }).verdict;
  const changed = status !== r.status || reply !== r.reply;
  return (
    <li className="report-item report-admin">
      <div className="report-item-head">
        <b>{r.kind === 'crash' ? r.message || 'A page crashed' : ((r.context.question as { title?: string } | undefined)?.title ?? KIND_LABEL[r.kind as ProblemKind])}</b>
        <Status s={r.status} admin />
      </div>
      <p className="small muted">
        #{r.id} · {KIND_LABEL[r.kind as ProblemKind] ?? r.kind} · {when(r.created_at)} · {r.user_id ? 'signed in' : 'not signed in'} · {r.app}
        {verdict && ` · instant check: ${verdict.replace('checker-', 'checker ')}`}
      </p>
      <p className="small">
        {r.place}
        {q && (
          <>
            {' · '}
            <a href={q}>Open the question</a>
          </>
        )}
      </p>
      {r.message && <p className="small">“{r.message}”</p>}
      <details>
        <summary className="small">Everything sent</summary>
        <pre>{JSON.stringify(r.context, null, 2)}</pre>
      </details>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          setState('saving');
          answerReport(r.id, status, reply)
            .then(() => {
              setState('saved');
              onSaved({ ...r, status, reply, updated_at: new Date().toISOString() });
            })
            .catch((err: Error) => setState(err.message || 'Couldn’t save'));
        }}
      >
        <label>
          <span className="small">Status </span>
          <select value={status} onChange={(e) => setStatus(e.target.value as ProblemStatus)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {adminLabel(s)}
              </option>
            ))}
          </select>
        </label>
        <textarea value={reply} onChange={(e) => setReply(e.target.value)} maxLength={1000} placeholder="Reply (the person who sent it sees this)" aria-label={`Reply to report ${r.id}`} />
        <div className="btn-row">
          <button className="btn btn-small btn-primary" type="submit" disabled={!changed || state === 'saving'}>
            Save answer
          </button>
          {state === 'saved' && !changed && <span className="small">Saved</span>}
          {state !== 'idle' && state !== 'saving' && state !== 'saved' && <span className="small report-error">{state}</span>}
        </div>
      </form>
    </li>
  );
}

function Everyone() {
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(true);
  // answered just now: stays in the open list (with "Saved") until the page is left
  const [kept, setKept] = useState<Set<number>>(() => new Set());
  useEffect(() => {
    allReports().then(setRows, (e: Error) => setErr(e.message));
  }, []);
  if (err) return <ErrorBox>Couldn’t load the reports: {err}</ErrorBox>;
  if (!rows) return <Loading />;
  const shown = open ? rows.filter((r) => r.status === 'new' || r.status === 'checking' || kept.has(r.id)) : rows;
  return (
    <>
      <div className="btn-row">
        <button className={`btn btn-small ${open ? 'btn-primary' : ''}`} onClick={() => setOpen(true)} aria-pressed={open}>
          Open ({rows.filter((r) => r.status === 'new' || r.status === 'checking').length})
        </button>
        <button className={`btn btn-small ${!open ? 'btn-primary' : ''}`} onClick={() => setOpen(false)} aria-pressed={!open}>
          All ({rows.length})
        </button>
      </div>
      {shown.length ? (
        <ul className="report-list">
          {shown.map((r) => (
            <AdminReport
              key={r.id}
              r={r}
              onSaved={(n) => {
                setKept((k) => new Set(k).add(n.id));
                setRows((xs) => xs!.map((x) => (x.id === n.id ? n : x)));
              }}
            />
          ))}
        </ul>
      ) : (
        <p className="small muted">{open ? 'Nothing waiting. Every report has been answered.' : 'No reports yet.'}</p>
      )}
    </>
  );
}

/** Report a problem with the app, see the answers to yours and, for admins, answer everyone's. */
export function Problems({ query }: { query: URLSearchParams }) {
  const [me, setMe] = useState(cloudMe);
  useEffect(() => onCloudMe(() => setMe(cloudMe())), []);
  const from = query.get('from') ?? '';
  const kind = query.get('kind') as ProblemKind | null;
  return (
    <div className="stack">
      <h1>Report a problem</h1>
      <section className="card stack">
        <p>
          Something wrong with a question, its marking or the app? Say what happened here and it will be checked, fixed if it’s a fault, and answered below.
        </p>
        <p className="small muted">
          <Icon name="flag" size={14} /> For a question, use <b>Report</b> at the top of the question instead: it sends the question and your answers with it, and checks the marking again
          straight away.
        </p>
        <ReportForm place={from || '#/problems'} startKind={kind && KIND_LABEL[kind] ? kind : undefined} />
      </section>
      <section className="card stack">
        <h2>Your reports</h2>
        <Mine />
        {!canSendReports && <p className="small muted">This copy of the app can’t send reports.</p>}
      </section>
      {me?.admin && (
        <section className="card stack">
          <h2>Everyone’s reports</h2>
          <p className="small muted">Only admins see this. A reply shows to the person who sent the report, on the device they sent it from.</p>
          <Everyone />
        </section>
      )}
    </div>
  );
}
