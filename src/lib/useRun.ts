import { useEffect, useState } from 'react';
import { getStore } from '../storage';
import { notifyProgress, onProgressChange } from '../progress/record';
import { RUN_KEY, currentRun, type Run, type Runs } from './run-record';

export async function loadRun(): Promise<Run | null> {
  return currentRun(await (await getStore()).getSetting<Runs>(RUN_KEY, {}));
}

/** Save the run (and let the account sync pick it up). */
export async function saveRun(run: Run): Promise<Run> {
  const next = { ...run, updatedAt: Date.now() };
  const store = await getStore();
  const all = await store.getSetting<Runs>(RUN_KEY, {});
  await store.putSetting(RUN_KEY, { ...all, [String(run.round)]: next } satisfies Runs);
  notifyProgress();
  return next;
}

/** The run so far: undefined while loading, null if it was never started. */
export function useRun(): Run | null | undefined {
  const [run, setRun] = useState<Run | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    const load = () => void loadRun().then((r) => alive && setRun(r));
    load();
    const off = onProgressChange(load);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return run;
}
