import { useMemo, useState } from 'react';
import { BANK } from '../content/bank-meta';
import { CHAPTERS, BOOK_NAMES, CHAPTER_BY_REF } from '../content/chapters';
import { SPEC } from '../content/spec';
import { href } from '../router';
import { useProgress } from '../lib/useProgress';
import { groupBy, mastery } from '../progress/mastery';
import { MasteryRing, RagBadge, plural } from '../components/bits';
import { FlagChip } from '../components/TopicFlag';
import { useTopicMarks } from '../lib/topics';
import { useSettings } from '../lib/settings';
import { bookInCourse } from '../lib/course';
import { CourseNote } from '../components/CourseNote';
import { describeChapters, nextMock, yourMock, type NextMock } from '../lib/mocks';
import { formatExamDate } from '../lib/exams';
import { runChapters } from '../lib/run-through';
import { useRun } from '../lib/useRun';
import type { Attempt } from '../storage/types';

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** The chapters in your next mock, weakest first, then the ones you haven't started. */
function MockTopics({ mock, byCh, count }: { mock: NextMock; byCh: Map<string, Attempt[]>; count: (ch: string) => number }) {
  const rows = mock.chapters
    .filter((ref) => count(ref) > 0 && CHAPTER_BY_REF.has(ref as never))
    .map((ref) => ({ c: CHAPTER_BY_REF.get(ref as never)!, m: mastery(byCh.get(ref) ?? []) }))
    .sort((a, b) => (a.m === null ? 2 : a.m) - (b.m === null ? 2 : b.m));
  const name = yourMock(mock.name);
  return (
    <section className="card stack" aria-labelledby="mock-topics-h">
      <div>
        <h2 id="mock-topics-h">{cap(name)}: weakest first</h2>
        <p className="muted small" style={{ margin: 0 }}>
          {formatExamDate(mock.date)} · {mock.days === 0 ? 'today' : mock.days === 1 ? 'tomorrow' : `${mock.days} days to go`} · {describeChapters(mock.chapters)}
        </p>
      </div>
      <div className="btn-row">
        <a className="btn btn-primary" href={href('/practice', { c: mock.chapters.join(','), from: 'mock' })}>
          Mix questions from all of it
        </a>
        <a className="btn" href={href('/exams')}>
          Practice papers
        </a>
      </div>
      <ul className="list">
        {rows.map(({ c, m }) => (
          <li key={c.ref}>
            <a className="list-link" href={href(`/chapter/${c.ref}`)}>
              <span className="grow">
                <b>{c.title}</b>{' '}
                <span className="muted small">
                  · {c.stream} Year {c.year}
                </span>
              </span>
              <RagBadge mastery={m} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Topics({ initial }: { initial?: string | null }) {
  const { settings } = useSettings();
  const mock = useMemo(() => nextMock(settings.mocks), [settings.mocks]);
  const [view, setView] = useState<'chapters' | 'spec' | 'mock'>(() => (initial === 'spec' ? 'spec' : initial === 'mock' && mock ? 'mock' : 'chapters'));
  const { attempts } = useProgress();
  const marks = useTopicMarks();
  const byCh = groupBy(attempts, (a) => a.chapter);
  const bySpec = groupBy(attempts, (a) => a.spec);
  const count = (ch: string) => BANK.templates.filter((t) => t.chapter === ch).length;
  const books = (['P1', 'P2', 'SM1', 'SM2'] as const).filter((b) => bookInCourse(settings.course, b));
  const run = useRun();
  const inMock = !!mock && !!runChapters(run, mock, settings.course);
  const shown = view === 'mock' && !mock ? 'chapters' : view;
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Topics</h1>
        <a className="btn btn-small btn-primary" href={href('/all')}>
          {inMock ? `Work through ${yourMock(mock.name)}` : 'Work through everything'}
        </a>
        <a className="btn btn-small" href={href('/learn')}>
          Learn: notes and videos
        </a>
        <a className="btn btn-small" href={href('/booklet')}>
          Mr Astbury’s booklet
        </a>
        <span className="spacer" />
        <div className="working-tabs" role="tablist" aria-label="Browse by" style={{ border: 'none' }}>
          {mock && (
            <button role="tab" aria-selected={shown === 'mock'} onClick={() => setView('mock')}>
              {cap(mock.name)}
            </button>
          )}
          <button role="tab" aria-selected={shown === 'chapters'} onClick={() => setView('chapters')}>
            {mock ? 'Chapters' : 'Textbook chapters'}
          </button>
          <button role="tab" aria-selected={shown === 'spec'} onClick={() => setView('spec')}>
            Spec points
          </button>
        </div>
      </div>
      {shown === 'chapters' && settings.course === 'as' && <CourseNote />}
      {shown === 'mock' && mock ? (
        <MockTopics mock={mock} byCh={byCh} count={count} />
      ) : shown === 'chapters' ? (
        books.map((b) => (
          <section key={b} className={b === 'P2' || b === 'SM2' ? 'year-2' : ''}>
            <h2>{BOOK_NAMES[b]}</h2>
            <div className="grid">
              {CHAPTERS.filter((c) => c.book === b).map((c) => {
                const n = count(c.ref);
                return n ? (
                  <a key={c.ref} className="card tile" href={href(`/chapter/${c.ref}`)}>
                    <span className="small muted">
                      {c.stream} · Chapter {c.n}
                    </span>
                    <h3>{c.title}</h3>
                    <span className="row small">
                      <span className="muted">{plural(n, 'question type')}</span>
                      <FlagChip flag={marks?.[c.ref]?.flag} />
                      <span className="spacer" />
                      <MasteryRing mastery={mastery(byCh.get(c.ref) ?? [])} />
                    </span>
                  </a>
                ) : (
                  <div key={c.ref} className="card tile" style={{ opacity: 0.6 }} aria-disabled="true">
                    <span className="small muted">
                      {c.stream} · Chapter {c.n}
                    </span>
                    <h3>{c.title}</h3>
                    <span className="small muted">Coming soon</span>
                  </div>
                );
              })}
            </div>
          </section>
        ))
      ) : (
        <section className="card">
          <ul className="list">
            {SPEC.map((s) => {
              const n = BANK.templates.filter((t) => t.spec.includes(s.ref)).length;
              return (
                <li key={s.ref}>
                  {n ? (
                    <a className="list-link" href={href('/practice', { s: s.ref })}>
                      <b style={{ minWidth: 56 }}>{s.ref}</b>
                      <span className="grow">{s.title}</span>
                      <span className="chip">{n}</span>
                      <RagBadge mastery={mastery(bySpec.get(s.ref) ?? [])} />
                    </a>
                  ) : (
                    <div className="list-link muted">
                      <b style={{ minWidth: 56 }}>{s.ref}</b>
                      <span className="grow">{s.title}</span>
                      <span className="chip">soon</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
