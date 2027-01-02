import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getInstance, ENTRY_BY_ID } from '../content/bank';
import { CHAPTER_BY_REF, BOOK_NAMES } from '../content/chapters';
import type { Instance } from '../engine/templates/types';
import { QuestionView } from '../components/QuestionView';
import { PastPaperRefs } from '../components/PastPaperRefs';
import { SessionSummary, sessionTotals, upToDate } from '../components/SessionSummary';
import { Loading, ErrorBox, plural } from '../components/bits';
import { Icon } from '../components/Icon';
import { pickNext } from '../lib/session';
import { aboutTime, fullMarks, isFull, knows, newRun, practiceQuery, resumeSeed, runChapters, runSetId, skillsFor, startOver, viewRun, whereIs, type Gap, type Run, type RunChapter, type RunView, type Skill } from '../lib/run-through';
import { nextMock, yourMock } from '../lib/mocks';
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
  skill: Skill;
}

/** What to practise: each skill the check found, what you got, and a button to practise it. */
function GapList({ gaps }: { gaps: Gap[] }) {
  return (
    <ul className="list">
      {gaps.map(({ skill, last }) => {
        const at = whereIs(skill.check);
        const title = ENTRY_BY_ID.get(last.templateId)?.title;
        return (
          <li key={skill.id} className="run-chapter">
            <span className="run-chapter-name">
              {skill.name}
              <span className="muted small run-here">
                {at.section || at.chapter} · {scoreOf(last)}/{last.marks}
                {title && title !== skill.name ? ` on “${title}”` : ''}
              </span>
            </span>
            <a className="btn btn-small run-chapter-end" href={href('/practice', practiceQuery([skill]))} aria-label={`Practise ${skill.name}`}>
              Practise
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** A quick check that you know it all: one question for each skill, and a list of what to practise. */
export function WorkThrough({ query }: { query: URLSearchParams }) {
  const { settings } = useSettings();
  const course = settings.course;
  const { attempts } = useProgress();
  const saved = useRun();
  const run = useMemo(() => saved ?? newRun(), [saved]);
  // with a mock coming up, the check covers just its chapters unless you chose everything
  const mock = useMemo(() => nextMock(settings.mocks), [settings.mocks]);
  const canScope = !!mock && !!runChapters(null, mock, course);
  const only = useMemo(() => runChapters(run, mock, course), [run, mock, course]);
  const view = useMemo(() => viewRun(run, attempts, course, only), [run, attempts, course, only]);
  const [shown, setShown] = useState<Shown | null>(null);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finishedNow, setSession] = useState<Attempt[]>([]);
  const session = useMemo(() => upToDate(finishedNow, attempts), [finishedNow, attempts]);
  const [summary, setSummary] = useState(false);
  const [n, setN] = useState(1);
  /** said once, above the next question: you've just finished a chapter, or skipped a skill */
  const [ended, setEnded] = useState<RunChapter | null>(null);
  const [skipped, setSkipped] = useState<{ skill: Skill; seed: number } | null>(null);
  const busy = useRef(false);

  /** Work out what's next from what's saved, and put it on screen. `change` edits the run first. */
  const advance = useCallback(
    async (change: (r: Run) => Run = (r) => r): Promise<RunView | undefined> => {
      if (busy.current) return undefined;
      busy.current = true;
      setError(null);
      setEnded(null);
      setSkipped(null);
      try {
        const all = await (await getStore()).allAttempts();
        const r = change((await loadRun()) ?? newRun());
        const v = viewRun(r, all, course, runChapters(r, mock, course));
        if (!v.next) {
          await saveRun({ ...r, now: undefined });
          setShown(null);
          setFinished(true);
          return v;
        }
        const id = v.next.id;
        const kept = resumeSeed(r, v);
        // a question kept from before an update may no longer pass its checks: then take another
        let inst = kept === null ? null : await getInstance(id, kept).catch(() => null);
        if (!inst) {
          const pick = await pickNext({ templates: [id], dmin: 1, dmax: 5 }, all, []);
          if (!pick) throw new Error('No question for this skill is ready. Skip it and carry on.');
          inst = await getInstance(id, pick.seed);
        }
        await saveRun({ ...r, now: { templateId: id, seed: inst.seed } });
        setFinished(false);
        setShown({ inst, setId: runSetId(r), skill: v.next });
        window.scrollTo({ top: 0 });
        return v;
      } catch (e) {
        setError((e as Error).message);
        return undefined;
      } finally {
        busy.current = false;
      }
    },
    [course, mock],
  );

  useEffect(() => {
    void advance();
  }, [advance]);
  const setScope = (scope: 'mock' | 'all') => {
    setSummary(false);
    void advance((r) => ({ ...r, scope }));
  };

  // this question's attempt, with any marks you've given yourself since
  const mine = shown && attempts.find((a) => a.setId === shown.setId && a.templateId === shown.inst.templateId && a.seed === shown.inst.seed);
  const full = useMemo(() => fullMarks(run, attempts), [run, attempts]);
  const missed = !!mine && !isFull(mine) && !!shown && !knows(shown.skill, full);

  const next = async () => {
    if (!shown) return;
    const { skill } = shown;
    const { seed } = shown.inst;
    const { id } = skill;
    const chapter = skill.check.chapter;
    if (mine && !isFull(mine)) await new Promise((r) => setTimeout(r, SETTLE_MS));
    setN((x) => x + 1);
    const v = await advance(mine ? undefined : (r) => ({ ...r, skipped: [...r.skipped.filter((s) => s !== id), id] }));
    if (!mine) return setSkipped({ skill, seed });
    const c = v?.chapters.find((x) => x.ref === chapter);
    if (c && c.done === c.total && v?.next && v.next.check.chapter !== chapter) setEnded(c);
  };
  const unskip = (q: { skill: Skill; seed: number }) =>
    void advance((r) => ({ ...r, from: q.skill.check.chapter, skipped: r.skipped.filter((s) => s !== q.skill.id), now: { templateId: q.skill.id, seed: q.seed } }));

  const goTo = (ref: string) => {
    setSummary(false);
    const inChapter = new Set(skillsFor(course).filter((s) => s.check.chapter === ref).map((s) => s.id));
    void advance((r) => ({ ...r, from: ref, skipped: r.skipped.filter((id) => !inChapter.has(id)) }));
  };
  const restart = () => {
    if (!window.confirm('Start again from the first chapter? It’ll check every skill this time, including the ones you’ve had full marks on. Your marks and progress are kept.')) return;
    void advance((r) => startOver(r));
  };

  const meta = shown?.skill.check;
  const at = meta ? whereIs(meta) : null;
  const totals = sessionTotals(session);
  const here = view.chapters.find((c) => c.ref === meta?.chapter);
  // sent here for the list: it comes before the question
  const listFirst = !!query.get('list');
  const gapCard = !finished && view.gaps.length > 0 && (
    <details className="card run-chapters" open={listFirst || undefined}>
      <summary>What to practise ({view.gaps.length})</summary>
      <p className="small muted">You didn’t get full marks on these. Do some more of any of them: full marks on a question takes it off the list.</p>
      <GapList gaps={view.gaps} />
      {view.gaps.length > 1 && (
        <a className="btn btn-small" href={href('/practice', practiceQuery(view.gaps.map((g) => g.skill)))}>
          <Icon name="play" /> Practise all {view.gaps.length}
        </a>
      )}
    </details>
  );
  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <p className="small muted" style={{ margin: 0 }}>
            {at ? [at.book, at.chapter, at.section].filter(Boolean).join(' › ') : <a href={href('/topics')}>← Topics</a>}
          </p>
          <h1>{only && mock ? `Work through ${yourMock(mock.name)}` : 'Work through everything'}</h1>
          {canScope && mock && (
            <div className="scope-switch" role="group" aria-label="What to check">
              <button type="button" className={`btn btn-small ${only ? 'on' : ''}`} aria-pressed={!!only} onClick={() => setScope('mock')}>
                Only {yourMock(mock.name)} <span className="scope-n">· {mock.chapters.length} chapter{mock.chapters.length === 1 ? '' : 's'}</span>
              </button>
              <button type="button" className={`btn btn-small ${only ? '' : 'on'}`} aria-pressed={!only} onClick={() => setScope('all')}>
                Everything
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="run-progress">
        <div className="goal-bar" role="progressbar" aria-label="Skills checked" aria-valuemin={0} aria-valuemax={view.total} aria-valuenow={view.done}>
          <span style={{ width: `${(100 * view.done) / view.total}%` }} />
        </div>
        <span className="small">
          <b>
            {view.done} of {view.total}
          </b>{' '}
          skills checked · {view.known} known · {view.gaps.length} to practise{view.skipped.length ? ` · ${view.skipped.length}\u00a0skipped` : ''}
        </span>
        {view.had > 0 && (
          <span className="small muted run-here">
            {view.had === 1 ? '1 is left out because you’d already got full marks on it.' : `${view.had} are left out because you’d already got full marks on them.`}
          </span>
        )}
        {here && here.done < here.total && (
          <span className="small muted run-here">
            This chapter: {here.done} of {here.total} · {aboutTime(here.left)} left · the whole check: {aboutTime(view.left)} left
          </span>
        )}
      </div>
      {listFirst && gapCard}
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
          <h2 id="run-done-h">
            {view.skipped.length ? 'That’s every skill except the ones you skipped' : only && mock ? `That’s every skill in ${yourMock(mock.name)} checked` : 'That’s every skill checked'}
          </h2>
          <p style={{ margin: 0 }}>
            You know {view.known} of {view.total}. {view.gaps.length ? `Here ${view.gaps.length === 1 ? 'is the one' : `are the ${view.gaps.length}`} to practise: full marks on a question takes it off the list.` : view.skipped.length ? '' : 'Nothing left to practise.'}
          </p>
          {view.gaps.length > 0 && <GapList gaps={view.gaps} />}
          <div className="btn-row">
            {view.skipped.length > 0 && (
              <button className="btn btn-primary" onClick={() => void advance((r) => ({ ...r, skipped: [] }))}>
                <Icon name="play" /> {view.skipped.length === 1 ? 'Do the skipped one' : `Do the ${view.skipped.length} skipped ones`}
              </button>
            )}
            {view.gaps.length > 1 && (
              <a className={`btn ${view.skipped.length ? '' : 'btn-primary'}`} href={href('/practice', practiceQuery(view.gaps.map((g) => g.skill)))}>
                <Icon name="play" /> Practise all {view.gaps.length}
              </a>
            )}
            {only && (
              <button className="btn" onClick={() => setScope('all')}>
                <Icon name="play" /> Check everything else
              </button>
            )}
            <button className="btn" onClick={restart}>
              <Icon name="refresh" /> Start again
            </button>
          </div>
        </section>
      )}
      {!summary && ended && (
        <div className="session-bar run-note" role="status">
          <span>
            <Icon name="check" /> <b>{CHAPTER_BY_REF.get(ended.ref as never)?.title} done.</b>{' '}
            {ended.gaps ? `You know ${ended.known} of ${ended.total}; ${ended.gaps} to practise.` : `You know all ${ended.total}.`}
          </span>
        </div>
      )}
      {!summary && skipped && (
        <div className="session-bar run-note" role="status">
          <span>
            Skipped <b>{skipped.skill.name}</b>. It comes back at the end.
          </span>
          <button className="btn btn-small" onClick={() => unskip(skipped)}>
            Bring it back now
          </button>
        </div>
      )}
      {!summary && shown && meta && (
        <div className="stack" data-question={`${shown.inst.templateId}:${shown.inst.seed}`}>
          <h2 className="run-type">{shown.skill.name}</h2>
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
            nextLabel="Next skill"
          />
          {missed && (
            <div className="session-bar run-note" role="status">
              <span>
                Without full marks, <b>{shown.skill.name}</b> goes on your list to practise.
              </span>
              <a className="btn btn-small" href={href('/practice', practiceQuery([shown.skill]))}>
                Practise it now
              </a>
            </div>
          )}
          <PastPaperRefs family={meta.family} />
        </div>
      )}
      {!listFirst && gapCard}
      <details className="card run-chapters">
        <summary>{only && mock ? `All chapters in ${yourMock(mock.name)}` : 'All chapters'}</summary>
        <p className="small muted">Pick a chapter to carry on from there. Anything you haven’t checked before it comes round again at the end.</p>
        <ul className="list">
          {view.chapters.map((c) => {
            const ch = CHAPTER_BY_REF.get(c.ref as never)!;
            const isHere = meta?.chapter === c.ref;
            return (
              <li key={c.ref} className="run-chapter" aria-current={isHere ? 'step' : undefined}>
                <span className="run-chapter-name">
                  {ch.title}{' '}
                  <span className="muted small">
                    {BOOK_NAMES[ch.book]}
                    {c.known > 0 ? ` · ${c.known} known` : ''}
                    {c.gaps > 0 ? ` · ${c.gaps} to practise` : ''}
                    {c.skipped > 0 ? ` · ${c.skipped} skipped` : ''}
                  </span>
                </span>
                <span className="chip">
                  {c.done}/{c.total}
                </span>
                {c.done === c.total ? (
                  <span className="small run-chapter-end">
                    <Icon name="check" /> Done
                  </span>
                ) : isHere ? (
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
