import { useEffect, useState } from 'react';
import { useProgress } from '../lib/useProgress';
import { usePaperResults } from '../lib/paper-results';
import { useSettings } from '../lib/settings';
import { getStore } from '../storage';
import type { SetRecord } from '../storage/types';
import { notifyProgress, onProgressChange } from '../progress/record';
import { gradedPapers, whenText } from '../lib/daily-summary';
import { plannerPeriod, plannerText } from '../lib/planner-summary';
import { PLANNER_COPY_KEY, type PlannerCopies } from '../lib/planner-copy';
import { copyText } from '../lib/copy';
import { Icon } from './Icon';

/** Copies what you've done since the last copy, in the revision planner's format. */
export function CopySummary({ className = 'btn' }: { className?: string }) {
  const { attempts, loading } = useProgress();
  const results = usePaperResults();
  const { settings } = useSettings();
  const [sets, setSets] = useState<SetRecord[] | null>(null);
  const [copies, setCopies] = useState<PlannerCopies | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      void getStore().then(async (s) => {
        const [all, done] = await Promise.all([s.allSets(), s.getSetting<PlannerCopies>(PLANNER_COPY_KEY, {})]);
        if (!alive) return;
        setSets(all);
        setCopies(done);
      });
    load();
    const off = onProgressChange(load);
    return () => {
      alive = false;
      off();
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const ready = !loading && results && sets && copies;
  const copy = async () => {
    if (!ready) return;
    const input = { attempts, graded: gradedPapers(sets, attempts, results, settings.course), papers: results, course: settings.course };
    const { from, to, fresh } = plannerPeriod(input, copies.last);
    // nothing may be awaited before this: iPhones only allow a copy straight from the tap
    if (!(await copyText(plannerText(input, from, to)))) return setToast('Couldn’t copy: your browser blocked it');
    if (!fresh) return setToast(`Copied again: nothing new since ${whenText(to)}`);
    const next: PlannerCopies = { last: { from, at: to, updatedAt: to } };
    setCopies(next);
    try {
      // recorded before it says so: closing the page straight after must not copy this session twice
      await (await getStore()).putSetting(PLANNER_COPY_KEY, next);
      notifyProgress();
    } finally {
      setToast('Copied: paste it into your planner');
    }
  };
  return (
    <>
      <button className={className} disabled={!ready} onClick={() => void copy()}>
        <Icon name="copy" /> Copy summary
      </button>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
