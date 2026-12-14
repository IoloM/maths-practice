import { spentMs } from '../lib/question-clock';
import { ENTRY_BY_ID } from '../content/bank-meta';
import { scoreOf } from '../progress/mastery';
import type { Attempt } from '../storage/types';
import { href } from '../router';
import { CopySummary } from './CopySummary';
import { Icon } from './Icon';

export const sessionTotals = (as: Attempt[]) => {
  const got = as.reduce((t, a) => t + scoreOf(a), 0),
    of = as.reduce((t, a) => t + a.marks, 0);
  return { got, of, pct: of ? Math.round((100 * got) / of) : 0, minutes: Math.max(1, Math.round(as.reduce((t, a) => t + spentMs(a), 0) / 60_000)) };
};

/** This session's questions with any marks or times you've changed since finishing them. */
export const upToDate = (session: Attempt[], attempts: Attempt[]) => session.map((a) => attempts.find((x) => x.id === a.id) ?? a);

/** What you did this session: marks, time, and the questions to look at again. */
export function SessionSummary({ session, onMore }: { session: Attempt[]; onMore: () => void }) {
  const t = sessionTotals(session);
  const again = session.filter((a) => scoreOf(a) < a.marks);
  return (
    <section className="card stack session-summary" aria-labelledby="session-h">
      <h2 id="session-h">Session summary</h2>
      <div className="week-kpis">
        <div>
          <b>{session.length}</b>
          <span className="muted small">{session.length === 1 ? 'question' : 'questions'}</span>
        </div>
        <div>
          <b>
            {t.got}/{t.of}
          </b>
          <span className="muted small">marks ({t.pct}%)</span>
        </div>
        <div>
          <b>{t.minutes}</b>
          <span className="muted small">{t.minutes === 1 ? 'minute' : 'minutes'}</span>
        </div>
      </div>
      {again.length ? (
        <>
          <h3>Worth another go</h3>
          <ul className="list">
            {again.map((a) => (
              <li key={`${a.templateId}:${a.seed}`}>
                <a className="list-link" href={href(`/q/${a.templateId}/${a.seed}`)}>
                  <span className="grow">{ENTRY_BY_ID.get(a.templateId)?.title ?? a.templateId}</span>
                  <span className="chip">
                    {scoreOf(a)}/{a.marks}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p style={{ margin: 0 }}>Full marks on every question. Try something harder, or a timed set.</p>
      )}
      <div className="btn-row">
        <button className="btn btn-primary" onClick={onMore}>
          <Icon name="play" /> Keep practising
        </button>
        <CopySummary />
        <a className="btn" href={href('/summary')}>
          <Icon name="list" /> Daily summary
        </a>
        <a className="btn" href={href('/progress')}>
          See your progress
        </a>
      </div>
    </section>
  );
}
