import { useEffect, useId, useRef, useState } from 'react';
import type { Instance, TemplateMeta } from '../engine/templates/types';
import type { MarkResult, Response } from '../engine/marking/types';
import { MathText } from './MathText';
import { Icon } from './Icon';
import { href } from '../router';
import { cloudMe } from '../lib/cloud';
import { KIND_LABEL, ReportError, canSendReports, deviceContext, sendReport, type ProblemKind } from '../lib/problems';
import { checkParts, checkPartsFully, verdictOf, typedText, type PartCheck } from '../lib/problem-check';

/** A question and where you are with it, for a report about it. */
export interface QuestionReport {
  inst: Instance;
  meta: TemplateMeta;
  parts: { response?: Response; result?: MarkResult; claimed?: boolean; hints: number }[];
  mode: string;
  setId?: string;
}

const QUESTION_KINDS: ProblemKind[] = ['marking', 'question', 'display', 'other'];
const PAGE_KINDS: ProblemKind[] = ['display', 'crash', 'question', 'other'];

const FINDING: Record<PartCheck['finding'], { icon: string; text: string }> = {
  accepted: { icon: 'flag', text: 'Checked again from scratch, this answer is right. The marking looks like a fault: please send it so it can be fixed.' },
  accuracy: { icon: 'info', text: 'The value is right, but it isn’t in the form or accuracy the question asks for.' },
  differs: { icon: 'x', text: 'This isn’t equal to the answer, so the checker looks right.' },
  unreadable: { icon: 'flag', text: 'The checker couldn’t read this. If it’s a sensible way to write it, send it so the checker learns it.' },
  unanswered: { icon: 'info', text: 'No answer was entered.' },
  unknown: { icon: 'info', text: '' },
};

const partName = (c: PartCheck) => (c.label ? `Part (${c.label})` : 'Your answer');

/** The instant check of each marked part: what the checker read, the answer, and whether they're equal. */
function Checks({ checks }: { checks: PartCheck[] }) {
  if (!checks.length) return <p className="small muted">Nothing has been marked yet, so there’s nothing to check. Say what the problem is below.</p>;
  const v = verdictOf(checks);
  return (
    <div className="report-checks">
      <p className={`report-verdict ${v}`} role="status">
        <Icon name={v === 'checker-right' ? 'check' : v === 'checker-wrong' ? 'flag' : 'info'} />
        <span>
          <b>Instant check: </b>
          {v === 'checker-right'
            ? 'the marking looks right. You can still send this if you think the answer itself is wrong.'
            : v === 'checker-wrong'
              ? 'this looks like a fault in the checker. Send it and it will be fixed.'
              : 'it isn’t clear, so it’s worth sending to be looked at.'}
        </span>
      </p>
      {checks
        .filter((c) => c.score === undefined || c.score < c.max)
        .map((c) => (
          <div className={`report-check ${c.finding}`} key={c.index}>
            <div className="report-check-head">
              <b>{partName(c)}</b>
              {c.score !== undefined && (
                <span className="chip">
                  {c.score}/{c.max}
                </span>
              )}
            </div>
            <dl>
              <dt>You typed</dt>
              <dd>
                <code>{c.typed || '(nothing)'}</code>
              </dd>
              {c.readTex && (
                <>
                  <dt>The checker read</dt>
                  <dd>
                    <MathText src={`$${c.readTex}$`} inline />
                  </dd>
                </>
              )}
              <dt>The answer</dt>
              <dd>
                <MathText src={c.answer} inline />
              </dd>
            </dl>
            {(FINDING[c.finding].text || c.detail) && (
              <p className="report-finding">
                <Icon name={FINDING[c.finding].icon} />
                <span>
                  {FINDING[c.finding].text} {c.detail && c.finding !== 'accepted' && <MathText src={c.detail} inline />}
                </span>
              </p>
            )}
          </div>
        ))}
      {checks.every((c) => c.score !== undefined && c.score >= c.max) && <p className="small muted">Every part you’ve checked got full marks.</p>}
    </div>
  );
}

/**
 * Report a problem: with a question (from its toolbar), or about a page or the app (the Problems
 * page). A marking report checks the answers again straight away and says whether the checker looks
 * right, before anything is sent.
 */
export function ReportForm({ q, place, onDone, startKind }: { q?: QuestionReport; place: string; onDone?: () => void; startKind?: ProblemKind }) {
  const id = useId();
  const lost = !!q && q.parts.some((p) => p.result && p.result.verdict !== 'invalid' && p.result.score < p.result.max);
  const [kind, setKind] = useState<ProblemKind>(startKind ?? (q ? (lost ? 'marking' : 'question') : 'display'));
  const [message, setMessage] = useState('');
  const [checks, setChecks] = useState<PartCheck[]>(() => (q ? checkParts(q.inst, q.parts) : []));
  const [state, setState] = useState<{ s: 'idle' | 'sending' | 'sent' | 'waiting' } | { s: 'error'; msg: string }>({ s: 'idle' });
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!q) return;
    let alive = true;
    void checkPartsFully(q.inst, q.parts).then((c) => alive && setChecks(c));
    return () => {
      alive = false;
    };
  }, [q]);

  const needsWords = kind !== 'marking' || !checks.length;
  const ready = !needsWords || message.trim().length >= 3;
  const me = cloudMe();

  const report = () => {
    const context: Record<string, unknown> = { ...deviceContext() };
    if (q) {
      context.question = { id: q.inst.templateId, seed: q.inst.seed, title: q.meta.title, chapter: q.meta.chapter, spec: q.meta.spec, mode: q.mode, set: q.setId };
      context.parts = q.inst.parts.map((p, i) => {
        const st = q.parts[i];
        return { label: p.label, response: st.response, typed: typedText(st.response), verdict: st.result?.verdict, score: st.result?.score, max: p.marks, messages: st.result?.messages, claimed: st.claimed || undefined, hints: st.hints || undefined };
      });
      if (kind === 'marking') {
        context.check = checks;
        context.verdict = verdictOf(checks);
      }
    }
    return {
      kind,
      message,
      place,
      question: q ? `${q.inst.templateId}:${q.inst.seed}` : undefined,
      title: q ? q.meta.title : KIND_LABEL[kind],
      context,
    };
  };

  const send = async () => {
    setState({ s: 'sending' });
    try {
      setState({ s: await sendReport(report()) });
    } catch (e) {
      setState({ s: 'error', msg: e instanceof ReportError ? e.message : 'It couldn’t be sent. Please try again.' });
    }
  };

  if (state.s === 'sent' || state.s === 'waiting')
    return (
      <div className="report-sent" role="status">
        <p className="report-sent-head">
          <Icon name="check" /> {state.s === 'sent' ? 'Sent. Thank you!' : 'Saved. It will send by itself when you’re back online.'}
        </p>
        <p className="small">It will be checked and, if it’s a fault, fixed. The answer will show on the Problems page{q ? '' : ' (this one)'}, and on Practise when it arrives.</p>
        <div className="btn-row">
          {onDone && (
            <button className="btn btn-primary" onClick={onDone} autoFocus>
              Done
            </button>
          )}
          {q && (
            <a className="btn" href={href('/problems')} onClick={onDone}>
              Your reports
            </a>
          )}
          {!q && (
            <button className="btn" onClick={() => (setMessage(''), setState({ s: 'idle' }))}>
              Report something else
            </button>
          )}
        </div>
      </div>
    );

  return (
    <form
      className="stack report-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && canSendReports && state.s !== 'sending') void send();
      }}
    >
      <fieldset className="report-kinds">
        <legend>What’s wrong?</legend>
        {(q ? QUESTION_KINDS : PAGE_KINDS).map((k) => (
          <label key={k} className={`report-kind ${kind === k ? 'on' : ''}`}>
            <input type="radio" name={`${id}-kind`} value={k} checked={kind === k} onChange={() => setKind(k)} />
            <span>{KIND_LABEL[k]}</span>
          </label>
        ))}
      </fieldset>
      {q && kind === 'marking' && <Checks checks={checks} />}
      <label className="field">
        <span>
          {needsWords ? 'Tell us what’s wrong' : 'Anything to add? (optional)'}
          {q && kind === 'question' && <span className="small muted"> For example which part, and what it should say.</span>}
        </span>
        <textarea id={`${id}-msg`} value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={2000} placeholder={kind === 'marking' ? 'e.g. I wrote it as 2(x+3), which is the same' : kind === 'display' ? 'e.g. the graph covers the question on my phone' : 'What happened, and what you expected'} />
      </label>
      <p className="small muted report-privacy">
        Sent with it: {q ? 'this question, your answers and marks, ' : ''}the page you’re on and your device type (browser and screen size).{' '}
        {me ? `Your login (${me.username}) goes with it.` : 'Nothing that says who you are.'} Your working and drawings aren’t sent.
      </p>
      {state.s === 'error' && (
        <p className="report-error" role="alert">
          {state.msg}
        </p>
      )}
      {canSendReports ? (
        <div className="btn-row">
          <button className="btn btn-primary" type="submit" disabled={!ready || state.s === 'sending'}>
            <Icon name="flag" /> {state.s === 'sending' ? 'Sending…' : 'Send report'}
          </button>
          {onDone && (
            <button className="btn btn-ghost" type="button" onClick={onDone}>
              Cancel
            </button>
          )}
        </div>
      ) : (
        <div className="btn-row">
          <p className="small">Reports can’t be sent from this copy of the app. Copy it and send it on instead.</p>
          <button
            className="btn"
            type="button"
            onClick={() =>
              void navigator.clipboard?.writeText(JSON.stringify(report(), null, 2)).then(
                () => setCopied(true),
                () => setCopied(false),
              )
            }
          >
            <Icon name="copy" /> {copied ? 'Copied' : 'Copy the report'}
          </button>
        </div>
      )}
    </form>
  );
}

/** The report form over the question, as a side sheet. */
export default function ReportDialog({ q, onClose }: { q: QuestionReport; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  const close = () => ref.current?.close();
  return (
    <dialog ref={ref} className="sheet report-sheet" aria-labelledby="report-title" onClose={onClose} onClick={(e) => e.target === ref.current && close()}>
      <div className="sheet-head">
        <h2 id="report-title">Report a problem</h2>
        <button className="btn btn-small" onClick={close}>
          Close
        </button>
      </div>
      <div className="sheet-body">
        <p className="small muted report-about">
          <b>{q.meta.title}</b> · question {q.inst.templateId}, version {q.inst.seed}
        </p>
        <ReportForm q={q} place={`#/q/${q.inst.templateId}/${q.inst.seed}${q.mode === 'shared' ? '' : ` (${q.mode})`}`} onDone={close} />
      </div>
    </dialog>
  );
}
