import { useEffect, useRef, useState } from 'react';
import { useProgress } from '../lib/useProgress';
import { usePaperResults } from '../lib/paper-results';
import { useSettings } from '../lib/settings';
import { getStore } from '../storage';
import type { SetRecord } from '../storage/types';
import { onProgressChange } from '../progress/record';
import { gradedPapers, loadSummaries, requestSummary, summaryList, timeText, whenText, type SummaryRecord } from '../lib/daily-summary';
import { href, shareUrl } from '../router';
import { ErrorBox, Loading, plural } from '../components/bits';
import { Icon } from '../components/Icon';

/** Copy text, falling back to a hidden text box where the clipboard API isn't allowed. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function CopyButton({ text, primary = false }: { text: string; primary?: boolean }) {
  const [state, setState] = useState<'idle' | 'done' | 'fail'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const t = setTimeout(() => setState('idle'), 3000);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <div className="row-wrap" style={{ alignItems: 'center' }}>
      <button className={`btn ${primary ? 'btn-primary' : 'btn-small'}`} onClick={() => void copyText(text).then((ok) => setState(ok ? 'done' : 'fail'))}>
        <Icon name="copy" /> Copy summary
      </button>
      <span role="status" className="small muted">
        {state === 'done' ? 'Copied: paste it into your planner' : state === 'fail' ? 'Couldn’t copy: select the text and copy it' : ''}
      </span>
    </div>
  );
}

const link = (path: string, query: Record<string, string>) => shareUrl(href(path, query).slice(1));

/** What you did since your last summary, to copy into a revision planner, and the summaries before it. */
export function Summary() {
  const { attempts, loading } = useProgress();
  const results = usePaperResults();
  const { settings } = useSettings();
  const [sets, setSets] = useState<SetRecord[] | null>(null);
  const [current, setCurrent] = useState<{ record: SummaryRecord; fresh: boolean } | null>(null);
  const [history, setHistory] = useState<SummaryRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const asked = useRef(false);

  useEffect(() => {
    void getStore().then(async (s) => setSets(await s.allSets()));
  }, []);
  useEffect(() => {
    const load = () => void loadSummaries().then((r) => setHistory(summaryList(r)));
    load();
    return onProgressChange(load);
  }, []);
  // opening the page is asking for a summary: make one (once) when everything has loaded
  useEffect(() => {
    if (loading || !results || !sets || asked.current) return;
    asked.current = true;
    requestSummary({ attempts, graded: gradedPapers(sets, attempts, results, settings.course), papers: results, course: settings.course }, link)
      .then(setCurrent)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Couldn’t make your summary'));
  }, [loading, results, sets, attempts, settings.course]);

  const past = history.filter((r) => r.at !== current?.record.at);
  return (
    <div className="stack">
      <p className="small muted" style={{ margin: 0 }}>
        <a href={href('/progress')}>← Progress</a>
      </p>
      <h1>Daily summary</h1>
      <p className="muted" style={{ margin: 0 }}>
        Each summary covers what you did since your last one. Copy it into your revision planner.
      </p>
      {error ? (
        <ErrorBox>{error}</ErrorBox>
      ) : current ? (
        <section className="card stack" aria-labelledby="summary-now">
          <h2 id="summary-now">{current.fresh ? 'Your summary' : 'Nothing new since your last summary'}</h2>
          <p className="small muted" style={{ margin: 0 }}>
            {current.fresh
              ? `Made ${whenText(current.record.at)}.`
              : `This is the one you made ${whenText(current.record.at)}. Do some questions, then come back here for a new one.`}
          </p>
          <pre className="summary-text" tabIndex={0} aria-label="Summary text">
            {current.record.text}
          </pre>
          <CopyButton text={current.record.text} primary />
        </section>
      ) : (
        <Loading label="Making your summary…" />
      )}
      <section className="card stack" aria-labelledby="summary-past">
        <h2 id="summary-past">
          Past summaries {past.length > 0 && <span className="muted small">{past.length}</span>}
        </h2>
        {past.length ? (
          <div className="summary-history" tabIndex={0}>
            <ul className="list">
              {past.map((r) => (
                <li key={r.at}>
                  <details>
                    <summary>
                      <b>{whenText(r.at)}</b>
                      <span className="muted small">
                        {' '}
                        · {plural(r.questions, 'question')}
                        {r.pct !== null ? ` · ${r.pct}%` : ''}
                        {r.questions ? ` · ${timeText(r.ms)}` : ''}
                      </span>
                    </summary>
                    <div className="stack" style={{ marginTop: 8 }}>
                      <pre className="summary-text">{r.text}</pre>
                      <CopyButton text={r.text} />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            Your earlier summaries will be kept here.
          </p>
        )}
      </section>
    </div>
  );
}
