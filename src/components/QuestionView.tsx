import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { diagramHtml } from './diagram';
import type { Instance } from '../engine/templates/types';
import type { TemplateMeta } from '../engine/templates/types';
import type { FtValue, MarkResult, Response } from '../engine/marking/types';
import { answerTex, markPart } from '../engine/marking/mark';
import { getStore } from '../storage';
import type { Attempt, Mode, Working } from '../storage/types';
import { useSettings } from '../lib/settings';
import { partAttemptFrom, selfScore } from '../lib/attempt';
import { useQuestionClock } from '../lib/question-clock';
import { TimeTaken, mmss } from './TimeTaken';
import { allowedTicks } from '../lib/self-mark';
import { recordAttempt, updateAttempt } from '../progress/record';
import { href, shareUrl } from '../router';
import { CHAPTER_BY_REF } from '../content/chapters';
import { MathText } from './MathText';
import { LoneNumber, QuestionStem } from './QuestionStem';
import { AnswerInput, hasResponse } from './answers/AnswerInput';
import { WorkingArea, emptyWorking } from '../working/WorkingArea';
import { Icon } from './Icon';
import { Difficulty } from './bits';
import { SchemePanel } from './SchemePanel';
import { BookletButton } from './BookletButton';
import { ReadAloud } from './ReadAloud';
import { SaveButton } from './SaveButton';
import { questionSpeech } from '../lib/speech';
import { setFlag } from '../lib/topics';
import { openMistakeOn } from '../lib/mistakes';
import type { QuestionReport } from './ReportDialog';

const DrawingCanvas = lazy(() => import('../working/Canvas'));
const ReportDialog = lazy(() => import('./ReportDialog'));

interface PartState {
  response?: Response;
  result?: MarkResult;
  hints: number;
  /** worked-solution steps shown in step-by-step mode */
  steps: number;
  ticks: boolean[];
  /** you said your final answer is right though the checker didn't accept it */
  claimed?: boolean;
  showScheme: boolean;
  showSolution: boolean;
  revealed: boolean; // self parts: model answer shown
}

interface Props {
  inst: Instance;
  meta: TemplateMeta;
  number?: number;
  mode: Mode;
  setId?: string;
  /** show the question's own clock although it belongs to a set (sets normally have one of their own) */
  clock?: boolean;
  onFinished?: (a: Attempt) => void;
  onNext?: () => void;
  nextLabel?: string;
  /** after dropping marks: another question of the same type, straight away */
  onRetry?: () => void;
}

/** Typing in a field (or the maths keyboard): keyboard shortcuts stay out of the way. */
const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest('input:not([type="radio"]):not([type="checkbox"]):not([type="button"]):not([type="submit"]), textarea, select, [contenteditable="true"], math-field');

/** Help counted like hints: one step of the worked solution is a lot of help, two or more the most. */
const helpUsed = (p: PartState) => Math.max(p.hints, p.steps ? Math.min(3, p.steps + 1) : 0);

const verdictText: Record<string, string> = {
  correct: 'Correct',
  partial: 'Partly correct',
  incorrect: 'Incorrect',
  invalid: 'Check your input',
  unanswered: 'Not answered',
  self: 'Self-marked',
};

/**
 * Keyed on the instance itself so every new question gets fresh per-part state, whatever key the
 * caller uses (a route change and a data load can arrive in the same render).
 */
export function QuestionView(props: Props) {
  return <QuestionViewInner key={`${props.inst.templateId}:${props.inst.seed}`} {...props} />;
}

/** The checker's own words when it has nothing more to say: the right answer says more. */
const GENERIC_MISS = 'Not correct.';

function QuestionViewInner({ inst, meta, number = 1, mode, setId, clock, onFinished, onNext, nextLabel = 'Next question', onRetry }: Props) {
  const { settings } = useSettings();
  const key = `${inst.templateId}:${inst.seed}`;
  const total = inst.parts.reduce((s, p) => s + p.marks, 0);
  const [parts, setParts] = useState<PartState[]>(() => inst.parts.map((p) => ({ hints: 0, steps: 0, ticks: p.scheme.map(() => false), showScheme: false, showSolution: false, revealed: false })));
  const [working, setWorking] = useState<Working>(() => emptyWorking(settings.paper, settings.workingMode));
  const [gaveUp, setGaveUp] = useState(false);
  const [annotating, setAnnotating] = useState(false);
  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  /** the report form, with the question as it was when it was opened */
  const [reporting, setReporting] = useState<QuestionReport | null>(null);
  const startedAt = useRef(Date.now());
  const timer = useQuestionClock(key, total);
  const loaded = useRef(false);
  const paperRef = useRef<HTMLElement>(null);
  const [paperH, setPaperH] = useState(400);
  const year = CHAPTER_BY_REF.get(meta.chapter)?.year ?? 1;
  const chapter = CHAPTER_BY_REF.get(meta.chapter);
  // this kind of question is in the mistake notebook: full marks now puts it right, and we say so
  const [onMistakeList, setOnMistakeList] = useState(false);
  useEffect(() => {
    let alive = true;
    const before = Date.now();
    openMistakeOn(inst.templateId, before)
      .then((x) => alive && setOnMistakeList(x))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [inst.templateId]);
  const solutionRefs = useRef<(HTMLDivElement | null)[]>([]);
  /** open a part's worked solution and bring it into view */
  const seeSolution = (i: number) => {
    setPart(i, { showSolution: true });
    setTimeout(() => solutionRefs.current[i]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
  };

  // restore draft
  useEffect(() => {
    let alive = true;
    (async () => {
      const store = await getStore();
      const d = await store.getDraft(key);
      if (!alive) return;
      if (d) {
        startedAt.current = d.startedAt;
        setParts((ps) => ps.map((p, i) => ({ ...p, response: d.responses[inst.parts[i].label] ?? p.response, hints: d.hints[inst.parts[i].label] ?? p.hints })));
        if (d.working) setWorking(d.working);
      }
      loaded.current = true;
    })();
    return () => {
      alive = false;
    };
  }, [key, inst.parts]);

  // autosave draft
  const done = attemptId !== null;
  // the clock on the question (practice only; sets have their own)
  const [, setTick] = useState(0);
  // set once, when you finish: ticking marks afterwards doesn't move either
  const [took, setTook] = useState<{ ms: number; cut: boolean; at: number } | null>(null);
  useEffect(() => {
    if (done || (setId && !clock)) return;
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [done, setId, clock]);
  useEffect(() => {
    if (!loaded.current || done) return;
    const t = setTimeout(async () => {
      const store = await getStore();
      await store.putDraft({
        key,
        responses: Object.fromEntries(parts.map((p, i) => [inst.parts[i].label, p.response]).filter(([, r]) => r !== undefined)),
        hints: Object.fromEntries(parts.map((p, i) => [inst.parts[i].label, p.hints])),
        working,
        startedAt: startedAt.current,
        updatedAt: Date.now(),
      });
    }, 600);
    return () => clearTimeout(t);
  }, [parts, working, key, inst.parts, done]);

  // paper height for annotation layer
  useEffect(() => {
    const el = paperRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPaperH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const setPart = (i: number, p: Partial<PartState>) => setParts((ps) => ps.map((x, j) => (j === i ? { ...x, ...p } : x)));

  const prevValues = useCallback(
    (i: number, ps: PartState[]): Record<string, FtValue | undefined> => {
      const out: Record<string, FtValue | undefined> = {};
      for (let j = 0; j < i; j++) {
        const r = ps[j].result ?? (ps[j].response !== undefined ? markPart(inst.parts[j], ps[j].response, out) : undefined);
        out[inst.parts[j].label] = r?.value ? { ...r.value, correct: r.verdict === 'correct' && !r.ft } : r ? { correct: r.verdict === 'correct' } : undefined;
      }
      return out;
    },
    [inst.parts],
  );

  const check = (i: number) => {
    const part = inst.parts[i];
    if (part.answer.type === 'self') {
      setPart(i, { revealed: true, showScheme: true, result: markPart(part, undefined) });
      return;
    }
    const response = parts[i].response;
    const r = markPart(part, response, prevValues(i, parts));
    if (r.verdict === 'invalid' && typeof response === 'string' && response.includes('\\')) {
      // unusual LaTeX: let Compute Engine (lazy) re-express it, then mark again
      void import('../engine/marking/ce-fallback')
        .then(async ({ ceNormalise }) => {
          const alt = await ceNormalise(response);
          const r2 = alt ? markPart(part, alt, prevValues(i, parts)) : r;
          setPart(i, { result: r2, showScheme: r2.verdict !== 'invalid' && r2.score < r2.max });
        })
        // the extra reader couldn't load (a bad connection): say what the plain reader made of it, rather than nothing
        .catch(() => setPart(i, { result: r }));
      return;
    }
    if (r.verdict === 'invalid' || r.verdict === 'unanswered') {
      setPart(i, { result: r });
      return;
    }
    setPart(i, { result: r, showScheme: r.score < r.max });
  };

  const allDone = parts.every((p, i) => {
    const r = p.result;
    if (!r) return false;
    if (inst.parts[i].answer.type === 'self') return p.revealed;
    return r.verdict !== 'invalid';
  });

  const buildAttempt = useCallback(
    (ps: PartState[], gu: boolean): Attempt => ({
      templateId: inst.templateId,
      seed: inst.seed,
      family: meta.family,
      spec: meta.spec,
      chapter: meta.chapter,
      difficulty: meta.difficulty,
      mode,
      setId,
      startedAt: startedAt.current,
      finishedAt: took?.at ?? Date.now(),
      durationMs: Math.round(took?.ms ?? timer.time()),
      wholeTime: true,
      marks: total,
      parts: ps.map((p, i) => partAttemptFrom(inst.parts[i].label, p.result, p.response ?? null, p.ticks, inst.parts[i].scheme, helpUsed(p), inst.parts[i].answer.type === 'self', !!p.claimed)),
      gaveUp: gu,
      working,
    }),
    [inst, meta, mode, setId, total, working, timer, took],
  );

  // save once all parts are marked
  const saving = useRef(false);
  useEffect(() => {
    if (!allDone || attemptId !== null || saving.current) return;
    saving.current = true;
    const end = { ...timer.stop(), at: Date.now() };
    setTook(end);
    const a = { ...buildAttempt(parts, gaveUp), finishedAt: end.at, durationMs: Math.round(end.ms) };
    recordAttempt(a, meta.time).then(async (id) => {
      setAttemptId(id);
      const store = await getStore();
      await store.deleteDraft(key);
      onFinished?.({ ...a, id });
    });
  }, [allDone, attemptId, buildAttempt, parts, gaveUp, key, meta.time, onFinished, timer]);

  // keep self-marks and working in sync after saving
  useEffect(() => {
    if (attemptId === null) return;
    const t = setTimeout(() => {
      void updateAttempt({ ...buildAttempt(parts, gaveUp), id: attemptId });
    }, 500);
    return () => clearTimeout(t);
  }, [parts, working, attemptId, buildAttempt, gaveUp]);

  const giveUp = () => {
    setGaveUp(true);
    setParts((ps) =>
      ps.map((p, i) => {
        if (p.result && p.result.verdict !== 'invalid') return { ...p, showSolution: true, revealed: true };
        const r: MarkResult = { verdict: 'unanswered', score: 0, max: inst.parts[i].marks, messages: ['You gave up on this part.'], selfMarkable: true };
        return { ...p, result: r, showSolution: true, showScheme: true, revealed: true };
      }),
    );
  };

  const share = async () => {
    const url = shareUrl(`/q/${inst.templateId}/${inst.seed}`);
    try {
      if (navigator.share) await navigator.share({ title: meta.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setToast('Link copied');
        setTimeout(() => setToast(null), 2000);
      }
    } catch {
      /* cancelled */
    }
  };

  const report = () => setReporting({ inst, meta, parts: parts.map((p) => ({ response: p.response, result: p.result, claimed: p.claimed, hints: p.hints })), mode, setId });

  const autoScore = parts.reduce((s, p) => s + (p.result?.score ?? 0), 0);
  // keyboard: H for a hint on the first part not yet checked, N for the next question once it's done, ? for help
  const [keysHelp, setKeysHelp] = useState(false);
  const live = useRef({ parts, allDone, onNext });
  live.current = { parts, allDone, onNext };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      const { parts: ps, allDone: fin, onNext: next } = live.current;
      if ((e.key === 'n' || e.key === 'N') && next && fin) {
        e.preventDefault();
        next();
      } else if (e.key === 'h' || e.key === 'H') {
        const i = ps.findIndex((p) => !p.result && p.hints < 3);
        if (i >= 0) {
          e.preventDefault();
          setParts((xs) => xs.map((x, j) => (j === i ? { ...x, hints: x.hints + 1 } : x)));
        }
      } else if (e.key === '?') {
        e.preventDefault();
        setKeysHelp((v) => !v);
      } else if (e.key === 'Escape') setKeysHelp(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const selfTotal = parts.reduce((s, p, i) => s + Math.max(p.result?.score ?? 0, selfScore(inst.parts[i].scheme, p.ticks, inst.parts[i].answer.type === 'self' || !!p.claimed)), 0);

  const singleLabel = inst.parts.length === 1 && inst.parts[0].label === '';

  const workingCol = settings.showWorking ? (
    <div className="working-col">
      <WorkingArea working={working} onChange={setWorking} exportName={`working-${inst.templateId}-${inst.seed}`} />
    </div>
  ) : null;

  return (
    <div className={`q-wrap year-${year}`}>
      <div className="q-meta">
        {chapter && <span className="chip chip-accent">{`${chapter.book === 'P1' || chapter.book === 'P2' ? 'Pure' : chapter.stream} Y${chapter.year} · Ch ${chapter.n} ${chapter.title}`}</span>}
        <span className="chip">{meta.spec.join(', ')}</span>
        <span className="chip" title={`Difficulty ${meta.difficulty} of 5`}>
          <Difficulty d={meta.difficulty} /> <span className="sr-only">Difficulty {meta.difficulty} of 5</span>
        </span>
        <span className="chip">{total} marks</span>
        {setId && !clock ? (
          <span className="chip">~{meta.time} min</span>
        ) : took ? (
          <TimeTaken ms={took.ms} cut={took.cut} aim={meta.time} onChange={(ms) => setTook({ ...took, ms, cut: false })} />
        ) : (
          <span className={`chip q-timer ${timer.time() > meta.time * 60_000 ? 'over' : ''}`} title="Time on this question. It keeps going while you work on paper.">
            <Icon name="clock" /> {mmss(timer.time())} · aim ~{meta.time} min
          </span>
        )}
        <div className="q-tools">
          <button className="btn btn-small btn-ghost" onClick={() => setAnnotating((a) => !a)} aria-pressed={annotating} title="Write on the question">
            <Icon name="annotate" /> <span className="btn-label">{annotating ? 'Stop annotating' : 'Annotate'}</span>
          </button>
          <SaveButton templateId={inst.templateId} seed={inst.seed} />
          <ReadAloud text={() => questionSpeech(inst, number)} />
          <button className="btn btn-small btn-ghost" onClick={share} title="Share this question">
            <Icon name="share" /> <span className="btn-label">Share</span>
          </button>
          <BookletButton />
          <button className="btn btn-small btn-ghost" onClick={() => report()} aria-haspopup="dialog" title="Report a problem with this question">
            <Icon name="flag" /> <span className="btn-label">Report</span>
          </button>
        </div>
      </div>
      <div className={`q-layout ${workingCol ? 'with-working' : ''}`}>
        <div className="q-col">
          <article className="paper" ref={paperRef} aria-label={`Question ${number}`}>
            {annotating && (
              <div className={`annotate-layer ${settings.pencilOnly ? 'pencil-only' : ''}`}>
                <Suspense fallback={null}>
                  <DrawingCanvas
                    strokes={working.annotate}
                    onChange={(annotate) => setWorking((w) => ({ ...w, annotate }))}
                    tool="pen"
                    color="#c62828"
                    size={3}
                    paper="plain"
                    transparent
                    fixedHeight
                    pencilOnly={settings.pencilOnly}
                    height={paperH}
                    label="Annotation layer over the question"
                  />
                </Suspense>
              </div>
            )}
            {!annotating && working.annotate.length > 0 && (
              <div className="annotate-layer" style={{ pointerEvents: 'none' }} aria-hidden="true">
                <Suspense fallback={null}>
                  <DrawingCanvas strokes={working.annotate} onChange={() => {}} tool="pen" color="#c62828" size={3} paper="plain" transparent fixedHeight pencilOnly={false} height={paperH} label="" />
                </Suspense>
              </div>
            )}
            <QuestionStem n={number} stem={inst.stem} diagram={inst.diagram} />
            {inst.diagram && (
              <figure className="diagram">
                <div role="img" aria-label={inst.diagram.alt} dangerouslySetInnerHTML={{ __html: diagramHtml(inst.diagram.svg) }} />
                <figcaption>Figure {number}</figcaption>
              </figure>
            )}
            {inst.parts.map((p, i) => {
              const st = parts[i];
              const r = st.result;
              const marked = !!r && r.verdict !== 'invalid' && r.verdict !== 'unanswered';
              const locked = marked || gaveUp || done;
              const mine = selfScore(p.scheme, st.ticks, p.answer.type === 'self' || !!st.claimed);
              const showSelf = r && r.score < r.max && (r.selfMarkable || p.answer.type === 'self' || r.verdict === 'unanswered');
              // dropped marks: the right answer goes in the feedback, with the way to it one tap away
              const missed = marked && r.score < r.max && p.answer.type !== 'self';
              const rightAnswer = missed ? answerTex(p.answer) : '';
              const messages = r ? (missed && r.messages.length === 1 && r.messages[0] === GENERIC_MISS ? [] : r.messages) : [];
              return (
                <section className="q-part" key={p.label || i} aria-label={p.label ? `Part ${p.label}` : 'Question'}>
                  <div className="q-part-head">
                    <LoneNumber n={number} stem={inst.stem} diagram={inst.diagram} part={i} />
                    {!singleLabel && <span className="q-part-label">({p.label})</span>}
                    <MathText className="q-part-prompt" src={p.prompt} />
                    <span className="q-marks" aria-label={`${p.marks} marks`}>
                      ({p.marks})
                    </span>
                  </div>
                  {p.answer.type !== 'self' ? (
                    <div className="answer">
                      <div className="answer-row">
                        <AnswerInput spec={p.answer} value={st.response} onChange={(response) => setPart(i, { response, result: st.result?.verdict === 'invalid' || st.result?.verdict === 'unanswered' ? undefined : st.result })} onSubmit={() => !locked && check(i)} disabled={locked} partLabel={p.label} />
                        {!locked && (
                          <button className="btn btn-primary" onClick={() => check(i)} disabled={!hasResponse(st.response)}>
                            Check
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    !st.revealed && (
                      <div className="part-actions">
                        <button className="btn btn-primary" onClick={() => check(i)}>
                          I've written my answer — show the model answer
                        </button>
                      </div>
                    )
                  )}
                  {r && (
                    <div className={`feedback ${r.verdict}`} role="status" aria-live="polite">
                      <div className="feedback-head">
                        <Icon name={r.verdict === 'correct' ? 'check' : r.verdict === 'partial' || r.verdict === 'self' ? 'info' : 'x'} />
                        <span>{verdictText[r.verdict]}</span>
                        {marked || r.verdict === 'self' || r.verdict === 'unanswered' ? (
                          <span className="score-pill">
                            {' '}
                            · {r.score}/{r.max}
                            {mine > r.score ? ` (self-marked ${mine}/${r.max})` : ''}
                          </span>
                        ) : null}
                        {r.ft && <span className="chip">ft</span>}
                      </div>
                      {messages.length > 0 && (
                        <ul>
                          {messages.map((m, k) => (
                            <li key={k}>
                              <MathText src={m} inline />
                            </li>
                          ))}
                        </ul>
                      )}
                      {rightAnswer && (
                        <div className="feedback-answer">
                          <span>
                            Answer: <MathText src={p.answer.type === 'choice' ? rightAnswer : `$${rightAnswer}$`} inline />
                          </span>
                          {!st.showSolution && (
                            <button type="button" className="btn btn-small" onClick={() => seeSolution(i)}>
                              <Icon name="book" /> See how to do it
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  {p.answer.type === 'self' && st.revealed && (
                    <div className="panel">
                      <div className="panel-title">Model answer</div>
                      <div className="panel-body">
                        <MathText src={p.answer.model} />
                      </div>
                    </div>
                  )}
                  <div className="part-actions">
                    {!locked && st.hints < 3 && st.steps === 0 && (
                      <button className="btn btn-small" onClick={() => setPart(i, { hints: st.hints + 1 })}>
                        <Icon name="bulb" /> {st.hints === 0 ? 'Hint' : `Next hint (${st.hints + 1}/3)`}
                      </button>
                    )}
                    {!locked && st.steps === 0 && p.solution.length > 1 && (
                      <button className="btn btn-small" onClick={() => setPart(i, { steps: 1 })}>
                        <Icon name="list" /> Step by step
                      </button>
                    )}
                    {(r || gaveUp) && (
                      <button className="btn btn-small" onClick={() => setPart(i, { showScheme: !st.showScheme })} aria-expanded={st.showScheme}>
                        <Icon name="scheme" /> Mark scheme
                      </button>
                    )}
                    {/* after a miss, "See how to do it" by the answer does this until the solution is open */}
                    {(marked || gaveUp || r?.verdict === 'self') && !(rightAnswer && !st.showSolution) && (
                      <button className="btn btn-small" onClick={() => setPart(i, { showSolution: !st.showSolution })} aria-expanded={st.showSolution}>
                        <Icon name="book" /> {st.showSolution ? 'Hide' : 'Show'} worked solution
                      </button>
                    )}
                  </div>
                  {st.hints > 0 && (
                    <div aria-live="polite">
                      {p.hints.slice(0, st.hints).map((h, k) => (
                        <div className="hint" key={k}>
                          <strong>{['Nudge', 'Method', 'First step'][k]}: </strong>
                          <MathText src={h} inline />
                        </div>
                      ))}
                    </div>
                  )}
                  {st.steps > 0 && (
                    <div className="panel steps-panel" role="region" aria-label={`Step by step${singleLabel ? '' : `, part ${p.label}`}`}>
                      <div className="panel-title">Step by step</div>
                      <div className="panel-body">
                        <ol className="steps">
                          {p.solution.slice(0, locked ? p.solution.length : st.steps).map((step, k) => (
                            <li key={k}>
                              <MathText className="solution-step" src={step} />
                            </li>
                          ))}
                        </ol>
                        {!locked &&
                          (st.steps < p.solution.length - 1 ? (
                            <>
                              <p className="small muted">Try the next step on paper first, then check it.</p>
                              <button className="btn btn-small" onClick={() => setPart(i, { steps: st.steps + 1 })}>
                                Show step {st.steps + 1} of {p.solution.length}
                              </button>
                            </>
                          ) : (
                            <p className="small">
                              <b>The last step is yours:</b> finish it and {p.answer.type === 'self' ? 'compare with the model answer' : 'check your answer'}.
                            </p>
                          ))}
                      </div>
                    </div>
                  )}
                  {st.showSolution && (
                    <div
                      className="panel solution-panel"
                      ref={(el) => {
                        solutionRefs.current[i] = el;
                      }}
                    >
                      <div className="panel-title">Worked solution</div>
                      <div className="panel-body">
                        {p.solution.map((s, k) => (
                          <MathText className="solution-step" key={k} src={s} />
                        ))}
                      </div>
                    </div>
                  )}
                  {st.showScheme && (
                    <SchemePanel
                      part={p}
                      ticks={st.ticks}
                      onTicks={showSelf ? (ticks) => setPart(i, { ticks }) : null}
                      auto={r?.score ?? 0}
                      where={singleLabel ? '' : `part ${p.label}`}
                      noAnswer={gaveUp || r?.verdict === 'unanswered'}
                      claimed={!!st.claimed}
                      // saying your answer is right ticks every mark (untick what your working doesn't show); taking it back drops the answer mark
                      onClaim={showSelf ? (on) => setPart(i, { claimed: on, ticks: on ? p.scheme.map(() => true) : allowedTicks(p.scheme, st.ticks) }) : null}
                      onReport={report}
                    />
                  )}
                </section>
              );
            })}
          </article>
          <div className="q-footer">
            {!allDone && !gaveUp && (
              <button className="btn" onClick={giveUp}>
                Give up &amp; show solutions
              </button>
            )}
            {allDone && (
              <span className="score-pill" aria-live="polite">
                Total: {autoScore}/{total}
                {selfTotal > autoScore ? ` · with self-marking ${selfTotal}/${total}` : ''}
              </span>
            )}
            {allDone && !gaveUp && total > 0 && selfTotal === total && (
              <span className="full-marks" role="status">
                <Icon name="star" /> Full marks{parts.every((p) => helpUsed(p) === 0) ? ', no hints' : ''}!
              </span>
            )}
            {allDone && !gaveUp && total > 0 && selfTotal === total && onMistakeList && (
              <span className="put-right small">
                <Icon name="check" /> Put right: off your mistake list
              </span>
            )}
            {(gaveUp || (allDone && selfTotal < total)) && chapter && (
              <a className="btn btn-small btn-ghost" href={href(`/learn/${chapter.ref}`)} onClick={() => void setFlag(chapter.ref, 'help')}>
                <Icon name="info" /> Need help with {chapter.title}?
              </a>
            )}
            <span className="spacer" />
            <button className="btn btn-small btn-ghost keys-hint" onClick={() => setKeysHelp((v) => !v)} aria-expanded={keysHelp}>
              Keyboard shortcuts
            </button>
            {onRetry && (gaveUp || (allDone && selfTotal < total)) && (
              <button className="btn" onClick={onRetry}>
                <Icon name="refresh" /> Try another like this
              </button>
            )}
            {onNext && (
              <button className={`btn ${allDone ? 'btn-primary' : ''}`} onClick={onNext}>
                {allDone ? nextLabel : 'Skip'} <Icon name="next" />
              </button>
            )}
          </div>
          {keysHelp && (
            <div className="card keys-help" role="region" aria-label="Keyboard shortcuts">
              <ul className="small">
                <li>
                  <kbd>Enter</kbd> in an answer box: check it
                </li>
                <li>
                  <kbd>H</kbd>: a hint on the first part you haven’t checked
                </li>
                <li>
                  <kbd>N</kbd>: next question, once this one is marked
                </li>
                <li>
                  <kbd>/</kbd>: search · <kbd>?</kbd>: show or hide this list
                </li>
              </ul>
            </div>
          )}
        </div>
        {workingCol}
      </div>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {reporting && (
        <Suspense fallback={null}>
          <ReportDialog q={reporting} onClose={() => setReporting(null)} />
        </Suspense>
      )}
    </div>
  );
}

export function useInstanceKey(inst: Instance | null): string {
  return useMemo(() => (inst ? `${inst.templateId}:${inst.seed}` : ''), [inst]);
}
