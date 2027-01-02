import { useEffect, useMemo, useState } from 'react';
import { BANK, type BankEntry } from '../content/bank-meta';
import { CHAPTERS, CHAPTER_BY_REF } from '../content/chapters';
import { getStore } from '../storage';
import type { SetRecord } from '../storage/types';
import { PAPERS, MINUTES_PER_MARK, buildDaily, buildPaper, buildTimed, newSetId, paperMinutes, setMarks, todayKey, type PaperSpec } from '../lib/sets';
import { useSettings } from '../lib/settings';
import { chapterInCourse } from '../lib/course';
import { useProgress } from '../lib/useProgress';
import { scoreOf } from '../progress/mastery';
import { href, navigate } from '../router';
import { Icon } from '../components/Icon';
import { Loading } from '../components/bits';
import { describeChapters, mockPaper, nextMock, yourMock, type NextMock } from '../lib/mocks';
import { formatExamDate } from '../lib/exams';

const AREAS: { id: string; label: string; test: (e: BankEntry) => boolean }[] = [
  { id: 'pure1', label: 'Pure Year 1', test: (e) => e.chapter.startsWith('P1.') },
  { id: 'pure2', label: 'Pure Year 2', test: (e) => e.chapter.startsWith('P2.') },
  { id: 'pure', label: 'All Pure', test: (e) => e.chapter.startsWith('P') },
  { id: 'stats', label: 'All Statistics', test: (e) => CHAPTER_BY_REF.get(e.chapter)?.stream === 'Statistics' },
  { id: 'mech', label: 'All Mechanics', test: (e) => CHAPTER_BY_REF.get(e.chapter)?.stream === 'Mechanics' },
  { id: 'long', label: 'Long exam-style questions (10+ marks)', test: (e) => e.marks >= 10 },
  { id: 'all', label: 'Everything', test: () => true },
];

export async function startSet(rec: Omit<SetRecord, 'id' | 'createdAt' | 'status'> & { id?: string }): Promise<void> {
  const store = await getStore();
  const set: SetRecord = { ...rec, id: rec.id ?? newSetId(rec.kind), createdAt: Date.now(), status: 'new' };
  await store.putSet(set);
  navigate(`/set/${set.id}`);
}

/** One mock paper: its marks and time, and a Start button. */
function PaperRow({ p }: { p: PaperSpec }) {
  const m = p.sections.reduce((s, x) => s + x.marks, 0);
  return (
    <li>
      <div className="list-link">
        <span className="grow">
          {p.title}
          <span className="muted small">
            {' '}
            · {m} marks · {paperMinutes(p, m)} min
          </span>
        </span>
        <button
          className="btn btn-small btn-primary"
          aria-label={`Start ${p.title}`}
          onClick={async () => {
            const { items, sections, marks: got } = buildPaper(p, Date.now() % 2 ** 31);
            await startSet({ kind: 'mock', title: p.title, items, sections, durationMin: paperMinutes(p, got), paper: p.id });
          }}
        >
          Start
        </button>
      </div>
    </li>
  );
}

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** Practice papers on only the chapters in your next mock, with its date and what's in it. */
function MockCard({ mock, as }: { mock: NextMock; as: boolean }) {
  const full = mockPaper(mock, 100, as);
  const half = mockPaper(mock, 50, as);
  // enough questions in its chapters for a paper that isn't the same every time
  const pool = BANK.templates.filter(full.sections[0].filter).reduce((t, e) => t + e.marks, 0);
  const papers = [pool >= 150 && full, pool >= 75 && half].filter((x): x is PaperSpec => !!x);
  const name = yourMock(mock.name);
  return (
    <section className="card stack mock-card" aria-labelledby="mock-h">
      <div>
        <h2 id="mock-h">
          <Icon name="clock" /> {cap(name)}
        </h2>
        <p className="muted small" style={{ margin: 0 }}>
          {formatExamDate(mock.date)} · {mock.days === 0 ? 'today' : mock.days === 1 ? 'tomorrow' : `${mock.days} days to go`} · {describeChapters(mock.chapters)}
        </p>
      </div>
      {papers.length ? (
        <>
          <p className="small" style={{ margin: 0 }}>
            Practice papers with questions from only the chapters in {name}, marked when you finish, like the real thing.
          </p>
          <ul className="list">
            {papers.map((p) => (
              <PaperRow key={p.id + p.title} p={p} />
            ))}
          </ul>
        </>
      ) : (
        <p className="small" style={{ margin: 0 }}>
          There aren’t enough questions in its chapters for a whole paper. Use a timed set below instead.
        </p>
      )}
      <p className="small" style={{ margin: 0 }}>
        Or <a href={href('/all')}>check every skill in it</a>, or <a href={href('/practice', { c: mock.chapters.join(','), from: 'mock' })}>mix questions from it</a> with marks as you go.
      </p>
    </section>
  );
}

export function Exams() {
  const { settings } = useSettings();
  const as = settings.course === 'as';
  const { attempts, cards, loading } = useProgress();
  const [sets, setSets] = useState<SetRecord[] | null>(null);
  const mock = useMemo(() => nextMock(settings.mocks), [settings.mocks]);
  const [area, setArea] = useState(() => (mock ? 'mock' : 'pure1'));
  const [marks, setMarksTarget] = useState(20);
  useEffect(() => {
    void (async () => setSets((await (await getStore()).allSets()).sort((a, b) => b.createdAt - a.createdAt)))();
  }, []);
  if (loading || !sets) return <Loading />;

  const day = todayKey();
  const dailyId = `daily-${day}`;
  const daily = sets.find((s) => s.id === dailyId);
  const dailyDone = daily ? new Set(attempts.filter((a) => a.setId === dailyId).map((a) => `${a.templateId}:${a.seed}`)).size : 0;

  const openDaily = async () => {
    if (daily) return navigate(`/set/${dailyId}`);
    const items = buildDaily(day, attempts, cards, 5, as);
    await startSet({ id: dailyId, kind: 'daily', title: `Daily set — ${new Date().toLocaleDateString()}`, items, durationMin: 0 });
  };
  const chapterOptions = CHAPTERS.filter((c) => chapterInCourse(settings.course, c.ref) && BANK.templates.some((t) => t.chapter === c.ref));
  const mockArea = mock ? [{ id: 'mock', label: cap(yourMock(mock.name)), test: (e: BankEntry) => mock.chapters.includes(e.chapter) }] : [];
  const areas = [...mockArea, ...(as ? AREAS.filter((a) => a.id !== 'pure2').map((a) => (a.id === 'pure' ? { ...a, label: 'All Pure (Year 1)' } : a)) : AREAS)];
  const mine = PAPERS.filter((p) => p.course === settings.course);
  const others = PAPERS.filter((p) => p.course !== settings.course);

  const startTimed = async () => {
    const areaDef = areas.find((a) => a.id === area);
    const pool = BANK.templates.filter((e) => (areaDef ? areaDef.test(e) : e.chapter === area) && (!as || e.level === 'AS'));
    const items = buildTimed(pool, marks, Date.now() % 2 ** 31);
    const got = setMarks(items);
    const label = areaDef?.label ?? CHAPTER_BY_REF.get(area as never)?.title ?? area;
    await startSet({ kind: 'timed', title: `${label} — ${got} marks`, items, durationMin: Math.round(got * MINUTES_PER_MARK) });
  };

  return (
    <div className="stack">
      <div>
        <h1>Exams and sets</h1>
        <p className="muted">Exam-style practice: answers are marked only when you finish. Allow 1.2 minutes per mark, as in the real papers.</p>
      </div>

      {mock && <MockCard mock={mock} as={as} />}

      <section className="card stack">
        <h2>
          <Icon name="refresh" /> Today's set
        </h2>
        <p className="muted small">Five questions chosen for you: topics due for review, your weakest chapters, and something new. Instant feedback on each.</p>
        <div className="btn-row">
          <button className="btn btn-primary" onClick={openDaily}>
            <Icon name="play" /> {daily ? (dailyDone >= daily.items.length ? 'Review today’s set' : `Continue (${dailyDone}/${daily.items.length} done)`) : 'Start today’s set'}
          </button>
        </div>
      </section>

      <section className="card stack">
        <h2>
          <Icon name="bolt" /> Quick and hard
        </h2>
        <ul className="list">
          <li>
            <a className="list-link" href={href('/speed')}>
              <span className="grow">
                <b>Speed round</b> <span className="small muted">· 10 quick questions in 5 minutes, marked as you go</span>
              </span>
              <Icon name="next" />
            </a>
          </li>
          <li>
            <a className="list-link" href={href('/stretch')}>
              <span className="grow">
                <b>A* stretch problems</b> <span className="small muted">· harder questions that mix several topics</span>
              </span>
              <Icon name="next" />
            </a>
          </li>
        </ul>
      </section>

      <section className="card stack">
        <h2>
          <Icon name="clock" /> Mock papers
        </h2>
        <p className="muted small">
          {as ? 'AS Paper 1 is 100 marks in 2 hours; AS Paper 2 is 60 marks in 1 hour 15 minutes.' : 'A full paper is 100 marks in 2 hours.'} Questions are drawn at random from the bank for that paper, about 40% of the marks on long questions as in the real papers, easier first.
        </p>
        <p className="small">
          Want the real thing? <a href={href('/past-papers')}>Past papers 2018–2025</a> links every official Edexcel A level and AS paper and mark scheme, question by question.
        </p>
        <ul className="list">
          {mine.map((p) => (
            <PaperRow key={p.id} p={p} />
          ))}
        </ul>
        <details>
          <summary className="small">{as ? 'A level mock papers (Year 1 and Year 2)' : 'AS mock papers (Year 1 only)'}</summary>
          <ul className="list">
            {others.map((p) => (
              <PaperRow key={p.id} p={p} />
            ))}
          </ul>
        </details>
      </section>

      <section className="card stack">
        <h2>
          <Icon name="grid" /> Timed set
        </h2>
        <div className="row-wrap">
          <label className="row">
            Topics{' '}
            <select value={area} onChange={(e) => setArea(e.target.value)}>
              <optgroup label="Areas">
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Chapters">
                {chapterOptions.map((c) => (
                  <option key={c.ref} value={c.ref}>
                    {c.book} ch {c.n}: {c.title}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <label className="row">
            Marks{' '}
            <select value={marks} onChange={(e) => setMarksTarget(Number(e.target.value))}>
              {[10, 15, 20, 25, 30, 40, 50].map((m) => (
                <option key={m} value={m}>
                  {m} marks · {Math.round(m * MINUTES_PER_MARK)} min
                </option>
              ))}
            </select>
          </label>
          <button className="btn btn-primary" onClick={startTimed}>
            <Icon name="play" /> Start timed set
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Your sets</h2>
        <ul className="list">
          {sets
            .filter((s) => s.kind !== 'daily' || s.id === dailyId || s.status === 'finished')
            .map((s) => {
              const as = attempts.filter((a) => a.setId === s.id);
              const got = as.reduce((t, a) => t + scoreOf(a), 0),
                of = setMarks(s.items);
              return (
                <li key={s.id}>
                  <a className="list-link" href={href(`/set/${s.id}`)}>
                    <span className="chip">{s.kind}</span>
                    <span className="grow">
                      {s.title}
                      <span className="muted small"> · {new Date(s.createdAt).toLocaleDateString()}</span>
                    </span>
                    <span className="muted small">{s.status === 'finished' ? 'finished' : s.status === 'running' ? 'in progress' : 'not started'}</span>
                    {as.length > 0 && (
                      <span className="score-pill">
                        {got}/{of}
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          {!sets.length && <li className="muted">No sets yet.</li>}
        </ul>
      </section>
    </div>
  );
}
