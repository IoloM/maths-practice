/**
 * Time on a question. It counts everything from opening the question to finishing it, whether or not
 * the page is in front: most working is done on paper with the tab idle or the phone locked.
 *
 * The one thing it can't tell is work on paper from having gone away, so any single stretch in which
 * the page isn't touched counts for at most awayLimit. The time can be corrected afterwards.
 *
 * It is kept in localStorage as it runs, because phones throw away a page that's in the background:
 * coming back to the question carries on from there. Going to another page of the app stops it.
 */
import { useEffect, useRef } from 'react';
import type { Attempt } from '../storage/types';

const MINUTE = 60_000;

/** The longest one untouched stretch can count for: 4 minutes a mark, and at least 15 minutes. */
export const awayLimit = (marks: number) => Math.max(15, 4 * marks) * MINUTE;

export interface Clock {
  /** counted up to `at` */
  ms: number;
  /** when the page was last touched */
  at: number;
  /** some time away was longer than awayLimit, so not all of it was counted */
  cut?: boolean;
  /** stopped by going to another page of the app (otherwise the page was closed or thrown away) */
  left?: boolean;
}

/** The clock with the stretch since it was last touched added on. */
export function touch(c: Clock, now: number, limit: number): Clock {
  const gap = Math.max(0, now - c.at);
  return { ms: c.ms + Math.min(gap, limit), at: now, ...(c.cut || gap > limit ? { cut: true } : {}) };
}

/** Back on the question: carry on from the saved clock, if there is one. */
export function carryOn(saved: Clock | undefined, now: number, limit: number): Clock {
  if (!saved) return { ms: 0, at: now };
  // the page went while you were on the question: time away counts, unless it was so long you must have stopped
  if (!saved.left && now - saved.at <= limit) return touch(saved, now, limit);
  return { ms: saved.ms, at: now, ...(saved.cut || !saved.left ? { cut: true } : {}) };
}

/**
 * Time spent on a saved answer. Answers from before the clock counted work on paper
 * (no `wholeTime`) only have the time the page was in front, but they also have when the question was opened and
 * finished: the time between counts too, by the same rule.
 */
export function spentMs(a: Attempt): number {
  if (a.wholeTime || a.mode === 'mock' || a.mode === 'timed' || a.mode === 'booklet') return a.durationMs;
  const all = a.finishedAt - a.startedAt;
  return all > a.durationMs && all - a.durationMs <= awayLimit(a.marks) ? all : a.durationMs;
}

const KEY = 'mp.clocks.v1';
const KEEP = 14 * 24 * 60 * MINUTE;

function readClocks(): Record<string, Clock> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, Clock>;
  } catch {
    return {};
  }
}
function saveClock(key: string, c: Clock | null): void {
  const all = Object.fromEntries(Object.entries(readClocks()).filter(([k, x]) => k !== key && Date.now() - x.at < KEEP));
  try {
    localStorage.setItem(KEY, JSON.stringify(c ? { ...all, [key]: c } : all));
  } catch {
    /* private mode: the clock still runs, it just can't survive a reload */
  }
}

export interface QuestionClock {
  time: () => number;
  /** finished: the time taken, and whether some time away was left out */
  stop: () => { ms: number; cut: boolean };
}

/** The clock for the question on screen, started when it appears. The returned object is stable. */
export function useQuestionClock(key: string, marks: number): QuestionClock {
  const limit = awayLimit(marks);
  const clock = useRef<Clock | null>(null);
  if (!clock.current) clock.current = carryOn(readClocks()[key], Date.now(), limit);
  const stopped = useRef(false);
  useEffect(() => {
    let savedAt = 0;
    const onTouch = (e?: Event) => {
      if (stopped.current) return;
      clock.current = touch(clock.current!, Date.now(), limit);
      // every few seconds while you write, and always when the page may be about to go
      if (e?.type === 'pointerdown' || e?.type === 'keydown') if (Date.now() - savedAt < 5000) return;
      savedAt = Date.now();
      saveClock(key, clock.current);
    };
    onTouch();
    document.addEventListener('pointerdown', onTouch, true);
    document.addEventListener('keydown', onTouch, true);
    document.addEventListener('visibilitychange', onTouch);
    window.addEventListener('pagehide', onTouch);
    return () => {
      document.removeEventListener('pointerdown', onTouch, true);
      document.removeEventListener('keydown', onTouch, true);
      document.removeEventListener('visibilitychange', onTouch);
      window.removeEventListener('pagehide', onTouch);
      if (stopped.current) return;
      clock.current = touch(clock.current!, Date.now(), limit);
      saveClock(key, { ...clock.current, left: true });
    };
  }, [key, limit]);
  const api = useRef<QuestionClock | null>(null);
  if (!api.current)
    api.current = {
      time: () => (stopped.current ? clock.current!.ms : touch(clock.current!, Date.now(), limit).ms),
      stop: () => {
        if (!stopped.current) {
          clock.current = touch(clock.current!, Date.now(), limit);
          stopped.current = true;
          saveClock(key, null);
        }
        return { ms: clock.current!.ms, cut: !!clock.current!.cut };
      },
    };
  return api.current;
}
