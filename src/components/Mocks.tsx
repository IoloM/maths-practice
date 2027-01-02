/** Settings › Mocks and tests: add a mock with its date and chapters, change it, or take it off. */
import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { useSettings } from '../lib/settings';
import { chapterGroups, cleanMocks, describeChapters, inOrder, newMockId, parseChapters, type Mock } from '../lib/mocks';
import { daysUntil, formatExamDate } from '../lib/exams';
import { navigate } from '../router';

type Draft = Omit<Mock, 'id'> & { id: string | null };

const blank = (): Draft => ({ id: null, name: '', date: '', chapters: [] });
const toGo = (iso: string) => {
  const d = daysUntil(iso);
  return d === null ? '' : d > 1 ? `${d} days to go` : d === 1 ? 'tomorrow' : d === 0 ? 'today' : 'done';
};

function Editor({ draft, onSave, onCancel }: { draft: Draft; onSave: (d: Draft) => void; onCancel: () => void }) {
  const { settings } = useSettings();
  const [d, setD] = useState(draft);
  const id = useId();
  const groups = useMemo(() => chapterGroups(settings.course), [settings.course]);
  const picked = new Set(d.chapters);
  const set = (refs: string[], on: boolean) => setD((x) => ({ ...x, chapters: inOrder(on ? [...x.chapters, ...refs] : x.chapters.filter((c) => !refs.includes(c))) }));
  const ok = d.name.trim() && /^\d{4}-\d{2}-\d{2}$/.test(d.date) && d.chapters.length > 0;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (ok) onSave({ ...d, name: d.name.trim() });
  };
  return (
    <form className="mock-editor stack" onSubmit={submit} aria-labelledby={`${id}-h`}>
      <h3 id={`${id}-h`}>{d.id ? `Change ${draft.name}` : 'Add a mock or test'}</h3>
      <div className="mock-fields">
        <label className="stack-s">
          <span>Name</span>
          <input type="text" value={d.name} maxLength={40} placeholder="Pure mock" onChange={(e) => setD({ ...d, name: e.target.value })} />
        </label>
        <label className="stack-s">
          <span>Date</span>
          <input type="date" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} />
        </label>
      </div>
      <fieldset className="plain-fieldset stack-s">
        <legend>Chapters in it</legend>
        {groups.map((g) => {
          const refs = g.chapters.map((c) => c.ref as string);
          const n = refs.filter((r) => picked.has(r)).length;
          return (
            <div key={g.name} className="mock-group">
              <div className="mock-group-head">
                <b>{g.name}</b>
                <span className="muted small">
                  {n} of {refs.length}
                </span>
                <span className="spacer" />
                <button type="button" className="btn btn-small" onClick={() => set(refs, true)} disabled={n === refs.length} aria-label={`All of ${g.name}`}>
                  All
                </button>
                <button type="button" className="btn btn-small" onClick={() => set(refs, false)} disabled={n === 0} aria-label={`None of ${g.name}`}>
                  None
                </button>
              </div>
              <div className="mock-chapters">
                {g.chapters.map((c) => (
                  <label key={c.ref} className="check">
                    <input type="checkbox" checked={picked.has(c.ref)} onChange={(e) => set([c.ref], e.target.checked)} />
                    <span>
                      <span className="muted">{c.n}</span> {c.title}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </fieldset>
      <p className="small" aria-live="polite" style={{ margin: 0 }}>
        {d.chapters.length ? (
          <>
            <b>{d.chapters.length}</b> chapter{d.chapters.length === 1 ? '' : 's'}: {describeChapters(d.chapters)}
          </>
        ) : (
          <span className="muted">Tick the chapters that could come up.</span>
        )}
      </p>
      <div className="btn-row">
        <button type="submit" className="btn btn-primary" disabled={!ok}>
          Save
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/**
 * The list of mocks, and the editor. A link can fill the editor in for you (`mock`, `date` and `ch`,
 * e.g. `ch=P1,P2.1-7`), but nothing is saved until you press Save.
 */
export function MocksSection({ query }: { query?: URLSearchParams }) {
  const { settings, update } = useSettings();
  const mocks = useMemo(() => cleanMocks(settings.mocks), [settings.mocks]);
  const fromLink = query?.get('mock');
  const [draft, setDraft] = useState<Draft | null>(() => {
    if (!fromLink) return null;
    // a link for a mock you already have changes that one, rather than adding it twice
    const name = fromLink.trim().slice(0, 40);
    const same = mocks.find((m) => m.name.toLowerCase() === name.toLowerCase());
    const date = query?.get('date') ?? '';
    const chapters = parseChapters(query?.get('ch') ?? '');
    return { id: same?.id ?? null, name, date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : (same?.date ?? ''), chapters: chapters.length ? chapters : (same?.chapters ?? []) };
  });
  useEffect(() => {
    if (fromLink || query?.get('at') === 'mocks') document.getElementById('mocks')?.scrollIntoView({ block: 'start' });
  }, [fromLink, query]);
  const done = () => {
    setDraft(null);
    if (fromLink) navigate('/settings', undefined, true);
  };
  const save = (d: Draft) => {
    const m: Mock = { id: d.id ?? newMockId(), name: d.name, date: d.date, chapters: d.chapters };
    update({ mocks: d.id ? mocks.map((x) => (x.id === d.id ? m : x)) : [...mocks, m] });
    done();
  };
  const remove = (m: Mock) => {
    if (confirm(`Take ${m.name} off? Your answers and progress stay as they are.`)) update({ mocks: mocks.filter((x) => x.id !== m.id) });
  };
  const sorted = [...mocks].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <section className="card stack" id="mocks" aria-labelledby="mocks-h">
      <div>
        <h2 id="mocks-h">Mocks and tests</h2>
        <p className="muted small" style={{ margin: 0 }}>
          Add a mock or school test and the chapters in it. Until it’s done, the home page counts down to it, Work through everything checks just its skills, Topics puts its weakest chapters first, and Exams has practice papers on only its chapters.
        </p>
      </div>
      {sorted.length > 0 && (
        <ul className="mock-list">
          {sorted.map((m) => {
            const past = (daysUntil(m.date) ?? 0) < 0;
            return (
              <li key={m.id} className={past ? 'past' : ''}>
                <div className="grow">
                  <b>{m.name}</b>
                  <span className="muted small">
                    {' '}
                    · {formatExamDate(m.date)} · {toGo(m.date)}
                  </span>
                  <span className="small mock-covers">{describeChapters(m.chapters)}</span>
                </div>
                <div className="btn-row">
                  <button type="button" className="btn btn-small" onClick={() => setDraft({ ...m })} aria-label={`Change ${m.name}`}>
                    Change
                  </button>
                  <button type="button" className="btn btn-small btn-ghost" onClick={() => remove(m)} aria-label={`Take ${m.name} off`}>
                    Take off
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {draft ? (
        <Editor key={draft.id ?? 'new'} draft={draft} onSave={save} onCancel={done} />
      ) : (
        <div>
          <button type="button" className="btn" onClick={() => setDraft(blank())}>
            Add a mock or test
          </button>
        </div>
      )}
    </section>
  );
}
