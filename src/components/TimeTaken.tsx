import { useState } from 'react';
import { Icon } from './Icon';

/** m:ss for the question timer. */
export const mmss = (ms: number) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

/** How long a finished question took. Tap it to put it right: the app can't see what you do on paper. */
export function TimeTaken({ ms, cut, aim, onChange }: { ms: number; cut: boolean; aim: number; onChange: (ms: number) => void }) {
  const [mins, setMins] = useState<string | null>(null);
  if (mins === null)
    return (
      <>
        <button className="chip q-timer q-timer-set" title="Not right? Change the time" onClick={() => setMins(String(Math.max(1, Math.round(ms / 60_000))))}>
          <Icon name="clock" /> took {mmss(ms)} · aim ~{aim} min <span className="q-timer-change">change</span>
        </button>
        {cut && <span className="small muted">You were away a long time, so this may not be right.</span>}
      </>
    );
  const n = Number(mins.replace(',', '.'));
  const ok = mins.trim() !== '' && n > 0 && n <= 600;
  return (
    <form
      className="q-time-edit small"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        onChange(n * 60_000);
        setMins(null);
      }}
      onKeyDown={(e) => e.key === 'Escape' && setMins(null)}
    >
      <label>
        Minutes taken <input type="text" inputMode="decimal" autoFocus onFocus={(e) => e.target.select()} value={mins} onChange={(e) => setMins(e.target.value)} />
      </label>
      <button className="btn btn-small btn-primary" disabled={!ok}>
        Save
      </button>
      <button type="button" className="btn btn-small btn-ghost" onClick={() => setMins(null)}>
        Cancel
      </button>
    </form>
  );
}
