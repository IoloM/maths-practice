import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getInstance, ENTRY_BY_ID } from '../content/bank';
import { pickNext, type SessionConfig, candidates } from '../lib/session';
import type { Instance } from '../engine/templates/types';
import { QuestionView } from '../components/QuestionView';
import { Loading, ErrorBox, plural } from '../components/bits';
import { useProgress } from '../lib/useProgress';
import { CHAPTER_BY_REF } from '../content/chapters';
import { SPEC_BY_REF } from '../content/spec';
import { href } from '../router';
import { PastPaperRefs } from '../components/PastPaperRefs';
import { Icon } from '../components/Icon';
import { PAST_QUESTIONS } from '../content/past-papers';
import { useSettings } from '../lib/settings';
import { SessionSummary, sessionTotals, upToDate } from '../components/SessionSummary';
import { fullMarks, knows, newRun, skillsFor } from '../lib/run-through';
import { loadRun, useRun } from '../lib/useRun';
import { getStore } from '../storage';
import type { Attempt, Mode } from '../storage/types';
import { nextMock, yourMock } from '../lib/mocks';

/** self-marks are saved half a second after the last tick (QuestionView): wait for them before deciding what's left */
const SETTLE_MS = 650;

const PPQ_FAMILIES = [...new Set(PAST_QUESTIONS.flatMap((q) => q.families))];

export function Practice({ query }: { query: URLSearchParams }) {
  const { settings } = useSettings();
  const cfg: SessionConfig = useMemo(() => {
    const chapters = query.get('c')?.split(',').filter(Boolean);
    const templates = query.get('t')?.split(',').filter(Boolean);
    return {
      chapters,
      templates,
      specs: query.get('s')?.split(',').filter(Boolean),
      streams: query.get('st')?.split(',').filter(Boolean),
      minMarks: Number(query.get('mm') ?? 0),
      families: query.get('pp') ? PPQ_FAMILIES : undefined,
      // AS: mixed practice stays in Year 1 (a chapter or question chosen by name is still honoured)
      level: settings.course === 'as' && !chapters?.length && !templates?.length ? 'AS' : undefined,
      dmin: Number(query.get('dmin') ?? 1),
      dmax: Number(query.get('dmax') ?? 5),
    };
  }, [query, settings.course]);
  const mode: Mode = (cfg.chapters?.length ?? 0) > 1 || query.get('mixed') ? 'mixed' : 'practice';
  const { attempts, loading } = useProgress();
  const [inst, setInst] = useState<Instance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [n, setN] = useState(1);
  // this visit's finished questions, for the running total and the summary
  const [finishedNow, setSession] = useState<Attempt[]>([]);
  const session = useMemo(() => upToDate(finishedNow, attempts), [finishedNow, attempts]);
  const [summary, setSummary] = useState(false);
  useEffect(() => {
    setSession([]);
    setSummary(false);
  }, [cfg]);
  const recent = useRef<string[]>([]);
  /** "Try another like this": the next question is this type again (a different one of it) */
  const retry = useRef<{ templateId: string; seed: number } | null>(null);
  const attemptsRef = useRef(attempts);
  attemptsRef.current = attempts;

  // practising the list from Work through everything: a skill drops out once you've had full marks on it
  const run = useRun();
  const gaps = useMemo(() => {
    if (query.get('from') !== 'gaps') return null;
    const ids = new Set(query.get('t')?.split(','));
    return skillsFor(settings.course).filter((s) => s.types.some((t) => ids.has(t.id)));
  }, [query, settings.course]);
  const [cleared, setCleared] = useState(false);
  const keepGoing = useRef(false);
  useEffect(() => {
    setCleared(false);
    keepGoing.current = false;
  }, [gaps]);
  const full = useMemo(() => (gaps ? fullMarks(run ?? newRun(), attempts) : null), [gaps, run, attempts]);
  const here = gaps && inst ? gaps.find((s) => s.types.some((t) => t.id === inst.templateId)) : undefined;

  const next = useCallback(async () => {
    setError(null);
    try {
      let from = cfg;
      const again = retry.current;
      retry.current = null;
      if (again) {
        // the same type again; never the very question you've just done
        let pick = await pickNext({ templates: [again.templateId], dmin: 1, dmax: 5 }, attemptsRef.current, []);
        for (let k = 0; pick && pick.seed === again.seed && k < 3; k++) pick = await pickNext({ templates: [again.templateId], dmin: 1, dmax: 5 }, attemptsRef.current, []);
        if (pick && pick.seed !== again.seed) {
          setInst(await getInstance(pick.templateId, pick.seed));
          window.scrollTo({ top: 0 });
          return;
        }
      }
      if (gaps && !keepGoing.current) {
        const full = fullMarks((await loadRun()) ?? newRun(), await (await getStore()).allAttempts());
        const left = gaps.filter((s) => !knows(s, full));
        if (!left.length) {
          setInst(null);
          setCleared(true);
          return;
        }
        const ids = new Set(left.flatMap((s) => s.types.map((t) => t.id)));
        from = { ...cfg, templates: cfg.templates?.filter((id) => ids.has(id)) };
      }
      const pick = await pickNext(from, attemptsRef.current, recent.current);
      if (!pick) {
        setError('No questions match this selection yet.');
        return;
      }
      recent.current = [...recent.current.slice(-4), pick.templateId];
      const i = await getInstance(pick.templateId, pick.seed);
      setInst(i);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message);
    }
  }, [cfg, gaps]);

  useEffect(() => {
    if (!loading && !inst && !cleared) void next();
  }, [loading, inst, next, cleared]);

  const mock = query.get('from') === 'mock' ? nextMock(settings.mocks) : null;
  const title = gaps?.length ? (gaps.length === 1 ? gaps[0].name : 'What to practise') : mock ? `Mixed practice: ${yourMock(mock.name)}` : query.get('from') === 'mistakes' ? 'Putting mistakes right' : query.get('from') === 'saved' ? 'Questions like the ones you saved' : query.get('from') === 'stretch' && (cfg.templates?.length ?? 0) > 1 ? 'A* stretch problems' : cfg.templates?.length === 1 ? ENTRY_BY_ID.get(cfg.templates[0])?.title : cfg.chapters?.length === 1 ? CHAPTER_BY_REF.get(cfg.chapters[0] as never)?.title : cfg.specs?.length === 1 ? `${cfg.specs[0]} ${SPEC_BY_REF.get(cfg.specs[0] as never)?.title ?? ''}` : cfg.families ? 'Topics that have come up on past papers' : cfg.minMarks ? 'Long exam-style questions' : cfg.streams?.length === 1 ? `Mixed practice — ${cfg.streams[0]}` : 'Mixed practice';
  const pool = candidates(cfg).length;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <p className="small muted" style={{ margin: 0 }}>
            {gaps ? <a href={href('/all', { list: 1 })}>← Work through everything</a> : cfg.chapters?.length === 1 ? <a href={href(`/chapter/${cfg.chapters[0]}`)}>← Chapter</a> : <a href={href('/topics')}>← Topics</a>} · {plural(pool, 'question type')}
          </p>
          <h1>{title}</h1>
        </div>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      {session.length > 0 && !summary && (
        <div className="session-bar small" role="status">
          <span>
            This session: <b>{plural(session.length, 'question')}</b> · {sessionTotals(session).got}/{sessionTotals(session).of} marks ({sessionTotals(session).pct}%) · {plural(sessionTotals(session).minutes, 'min', 'min')}
          </span>
          <button className="btn btn-small" onClick={() => setSummary(true)}>
            Finish and see summary
          </button>
        </div>
      )}
      {summary && <SessionSummary session={session} onMore={() => setSummary(false)} />}
      {cleared && !summary && (
        <section className="card stack" aria-labelledby="cleared-h">
          <h2 id="cleared-h">{gaps?.length === 1 ? `${gaps[0].name} is off your list` : 'That’s all of these off your list'}</h2>
          <div className="btn-row">
            <a className="btn btn-primary" href={href('/all', { list: 1 })}>
              Back to Work through everything
            </a>
            <button
              className="btn"
              onClick={() => {
                keepGoing.current = true;
                setCleared(false);
              }}
            >
              Keep practising
            </button>
          </div>
        </section>
      )}
      {!inst && !error && !cleared && <Loading label="Preparing a question…" />}
      {!summary && inst && ENTRY_BY_ID.get(inst.templateId) && (
        <QuestionView
          key={`${inst.templateId}:${inst.seed}`}
          inst={inst}
          meta={ENTRY_BY_ID.get(inst.templateId)!}
          number={n}
          mode={mode}
          onFinished={(a) => setSession((xs) => [...xs, a])}
          onNext={async () => {
            if (gaps) await new Promise((ok) => setTimeout(ok, SETTLE_MS));
            setN((x) => x + 1);
            void next();
          }}
          onRetry={() => {
            retry.current = { templateId: inst.templateId, seed: inst.seed };
            setN((x) => x + 1);
            void next();
          }}
        />
      )}
      {!summary && here && full && !keepGoing.current && knows(here, full) && (
        <div className="session-bar run-note" role="status">
          <span>
            <Icon name="check" /> Full marks: <b>{here.name}</b> is off your list.
          </span>
        </div>
      )}
      {!summary && inst && ENTRY_BY_ID.get(inst.templateId) && <PastPaperRefs family={ENTRY_BY_ID.get(inst.templateId)!.family} />}
    </div>
  );
}
