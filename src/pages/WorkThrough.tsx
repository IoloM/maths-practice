import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getInstance, ENTRY_BY_ID } from '../content/bank';
import { CHAPTER_BY_REF, BOOK_NAMES } from '../content/chapters';
import type { Instance } from '../engine/templates/types';
import { QuestionView } from '../components/QuestionView';
import { PastPaperRefs } from '../components/PastPaperRefs';
import { SessionSummary, sessionTotals } from '../components/SessionSummary';
import { Loading, ErrorBox, plural } from '../components/bits';
import { Icon } from '../components/Icon';
import { pickNext } from '../lib/session';
import { isFull, newRun, resumeSeed, runSetId, viewRun, whereIs, type Run } from '../lib/run-through';
import { loadRun, saveRun, useRun } from '../lib/useRun';
import { useProgress } from '../lib/useProgress';
import { useSettings } from '../lib/settings';
import { scoreOf } from '../progress/mastery';
import { getStore } from '../storage';
import { href } from '../router';
import type { Attempt } from '../storage/types';

/** self-marks are saved half a second after the last tick (QuestionView); wait for them before choosing what's next */
const SETTLE_MS = 650;

interface Shown {
  inst: Instance;
  setId: string;
  /** the first go at this type, when this is the second */
  before: Attempt | null;
}

/** Every question type, in textbook order: one of each, and one more when you drop a mark. */
export function WorkThrough() {
  const { settings } = useSettings();
  const course = settings.course;
  const { attempts } = useProgress();
  const saved = useRun();
  const run = useMemo(() => saved ?? newRun(), [saved]);
  const view = useMemo(() => viewRun(run, attempts, course), [run, attempts, course]);
  const [shown, setShown] = useState<Shown | null>(null);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<Attempt[]>([]);
  const [summary, setSummary] = useState(false);
  const [n, setN] = useState(1);
  const busy = useRef(false);

  /** Work out what's next from what's saved, and put it on screen. `change` edits the run first. */
  const advance = useCallback(
    async (change: (r: Run) => Run = (r) => r) => {
      if (busy.current) return;
      busy.current = true;
      setError(null);
      try {
        const all = await (await getStore()).allAttempts();
        const r = change((await loadRun()) ?? newRun());
        const v = viewRun(r, all, course);
        if (!v.next) {
          await saveRun({ ...r, now: undefined });
          setShown(null);
          setFinished(true);
          return;
        }
        const id = v.next.id;
        const kept = resumeSeed(r, v);
        // a question kept from before an update may no longer pass its checks: then take another
        let inst = kept === null ? null : await getInstance(id, kept).catch(() => null);
        if (!inst) {
          const pick = await pickNext({ templates: [id], dmin: 1, dmax: 5 }, all, []);
          if (!pick) throw new Error('No question of this type is ready. Skip it and carry on.');
          inst = await getInstance(id, pick.seed);
        }
        await saveRun({ ...r, now: { templateId: id, seed: inst.seed } });
        setFinished(false);
        setShown({ inst, setId: runSetId(r), before: v.goes[v.goes.length - 1] ?? null });
        window.scrollTo({ top: 0 });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        busy.current = false;
      }
    },
    [course],
  );

  useEffect(() => {
    void advance();
  }, [advance]);

  // this question's attempt, with any marks you've given yourself since
  const mine = shown && attempts.find((a) => a.setId === shown.setId && a.templateId === shown.inst.templateId && a.seed === shown.inst.seed);
  const oneMore = !!mine && !isFull(mine) && !shown?.before;

  const next = async () => {
    if (!shown) return;
    const id = shown.inst.templateId;
    if (mine && !isFull(mine)) await new Promise((r) => setTimeout(r, SETTLE_MS));
    setN((x) => x + 1);
    await advance(mine ? undefined : (r) => ({ ...r, skipped: [...r.skipped.filter((s) => s !== id), id] }));
  };

  const goTo = (ref: string) => {
    setSummary(false);
    void advance((r) => ({ ...r, from: ref, skipped: r.skipped.filter((id) => ENTRY_BY_ID.get(id)?.chapter !== ref) }));
  };
  const restart = () => {
    if (!window.confirm('Start again from the first chapter? Your marks and progress are kept.')) return;
    void advance((r) => newRun(r.round + 1));
  };

  const meta = shown ? ENTRY_BY_ID.get(shown.inst.templateId) : undefined;
  const at = meta ? whereIs(meta) : null;
  const totals = sessionTotals(session);
  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <p className="small muted" style={{ margin: 0 }}>
            {at ? [at.book, at.chapter, at.section].filter(Boolean).join(' › ') : <a href={href('/topics')}>← Topics</a>}
          </p>
          <h1>Work through everything</h1>
        </div>
      </div>
      <div className="run-progress">
        <div className="goal-bar" role="progressbar" aria-label="Question types finished" aria-valuemin={0} aria-valuemax={view.total} aria-valuenow={view.done}>
          <span style={{ width: `${(100 * view.done) / view.total}%` }} />
        </div>
        <span className="small">
          <b>
            {view.done} of {view.total}
          </b>{' '}
          question types done · {view.full} with full marks{view.skipped.length ? ` · ${view.skipped.length} skipped` : ''}
        </span>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      {session.length > 0 && !summary && (
        <div className="session-bar small" role="status">
          <span>
            This session: <b>{plural(session.length, 'question')}</b> · {totals.got}/{totals.of} marks ({totals.pct}%) · {plural(totals.minutes, 'min', 'min')}
          </span>
          <button className="btn btn-small" onClick={() => setSummary(true)}>
            Finish and see summary
          </button>
        </div>
      )}
      {summary && <SessionSummary session={session} onMore={() => setSummary(false)} />}
      {!shown && !finished && !error && <Loading label="Finding your next question…" />}
      {finished && !summary && (
        <section className="card stack" aria-labelledby="run-done-h">
          <h2 id="run-done-h">{view.skipped.length ? 'That’s every question type except the ones you skipped' : 'That’s every question type'}</h2>
          <p style={{ margin: 0 }}>
            Full marks on {view.full} of {view.total}.
          </p>
          <div className="btn-row">
            {view.skipped.length > 0 && (
              <button className="btn btn-primary" onClick={() => void advance((r) => ({ ...r, skipped: [] }))}>
                <Icon name="play" /> Do the {plural(view.skipped.length, 'skipped one')}
              </button>
            )}
            <button className="btn" onClick={restart}>
              <Icon name="refresh" /> Start again
            </button>
          </div>
        </section>
      )}
      {!summary && shown?.before && (
        <div className="session-bar" role="status">
          <span>
            <b>Second go.</b> You got {scoreOf(shown.before)}/{shown.before.marks} on the first, so here’s another of the same type. After this one you move on.
          </span>
        </div>
      )}
      {!summary && shown && meta && (
        <div className="stack" data-question={`${shown.inst.templateId}:${shown.inst.seed}`}>
          <h2 className="run-type">{meta.title}</h2>
          <QuestionView
            key={`${shown.inst.templateId}:${shown.inst.seed}`}
            inst={shown.inst}
            meta={meta}
            number={n}
            mode="practice"
            setId={shown.setId}
            clock
            onFinished={(a) => setSession((xs) => [...xs, a])}
            onNext={() => void next()}
            nextLabel={oneMore ? 'Try another like this' : 'Next question type'}
          />
          <PastPaperRefs family={meta.family} />
        </div>
      )}
      <details className="card run-chapters">
        <summary>All chapters</summary>
        <p className="small muted">Pick a chapter to carry on from there. Anything you haven’t done before it comes round again at the end.</p>
        <ul className="list">
          {view.chapters.map((c) => {
            const ch = CHAPTER_BY_REF.get(c.ref as never)!;
            const here = meta?.chapter === c.ref;
            return (
              <li key={c.ref} className="run-chapter" aria-current={here ? 'step' : undefined}>
                <span className="run-chapter-name">
                  {ch.title} <span className="muted small">{BOOK_NAMES[ch.book]}</span>
                </span>
                <span className="chip">
                  {c.done}/{c.total}
                </span>
                {c.done === c.total ? (
                  <span className="small run-chapter-end">
                    <Icon name="check" /> Done
                  </span>
                ) : here ? (
                  <span className="small run-chapter-end">You’re here</span>
                ) : (
                  <button className="btn btn-small run-chapter-end" onClick={() => goTo(c.ref)} aria-label={`Go to ${ch.title}, ${BOOK_NAMES[ch.book]}`}>
                    Go here
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {view.done > 0 && (
          <button className="btn btn-small btn-ghost" onClick={restart}>
            <Icon name="refresh" /> Start again from the beginning
          </button>
        )}
      </details>
    </div>
  );
}
