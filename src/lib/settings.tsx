/**
 * Preferences (localStorage, one set per login on the device). Progress lives in IndexedDB.
 * The SYNCED_PREFS follow a signed-in person to their other devices; the rest belong to the device.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Paper } from '../storage/types';
import type { ExamDates } from './exams';
import type { Course } from './course';
import type { Mock } from './mocks';
import { settingsKey } from './logins';

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  input: 'maths' | 'plain';
  paper: Paper;
  pencilOnly: boolean;
  workingMode: 'write' | 'type';
  showWorking: boolean;
  installDismissed: number;
  persistAsked: boolean;
  /** the student's exam dates (YYYY-MM-DD), for the countdown */
  examDates: ExamDates;
  /** questions a day to aim for */
  dailyGoal: number;
  /** text size: 100%, 115% or 130% */
  textSize: 'normal' | 'large' | 'larger';
  /** 'readable': Atkinson Hyperlegible for text (maths keeps its own font) */
  font: 'standard' | 'readable';
  /** A level, or AS only (Year 1 topics, AS mocks and an AS grade) */
  course: Course;
  /** mocks and school tests: a name, a date and the chapters in each (read through cleanMocks) */
  mocks: Mock[];
  /** when a preference that follows the person (SYNCED_PREFS) last changed (ms) */
  prefsAt: number;
  /** the pen on this device: colours, thickness, and how it tidies your writing */
  ink: InkPrefs;
}

export interface InkPrefs {
  colour: string;
  hlColour: string;
  /** pen and highlighter thickness (CSS px, or points on a booklet page) */
  size: number;
  hlSize: number;
  /** a long nearly-straight line becomes straight */
  straighten: boolean;
  /** smooth the wobble out of handwriting as you write */
  neaten: boolean;
  /** pressing harder makes the pen thicker */
  pressure: boolean;
  eraser: 'stroke' | 'part';
  /** shapes dashed */
  dash: boolean;
  /** the pen colours at hand in the toolbar, most recent first */
  recent: string[];
  /** an Apple Pencil has been used on this device (Pencil only was turned on then) */
  pencilSeen: boolean;
}

export const DEFAULT_INK: InkPrefs = {
  colour: 'currentColor',
  hlColour: '#ffd60a',
  size: 2.25,
  hlSize: 12,
  straighten: true,
  neaten: false,
  pressure: false,
  eraser: 'stroke',
  dash: false,
  recent: ['currentColor', '#1a5fd0', '#c62828', '#2e7d32'],
  pencilSeen: false,
};

/** Preferences that follow a person between devices; the rest belong to the device. */
export const SYNCED_PREFS = ['theme', 'input', 'paper', 'pencilOnly', 'workingMode', 'showWorking', 'examDates', 'dailyGoal', 'textSize', 'font', 'course', 'mocks'] as const;
export type SyncedPrefs = Pick<Settings, (typeof SYNCED_PREFS)[number]>;

const DEFAULTS: Settings = {
  theme: 'system',
  input: 'maths',
  paper: 'squared',
  pencilOnly: false,
  workingMode: 'write',
  showWorking: true,
  installDismissed: 0,
  persistAsked: false,
  examDates: {},
  dailyGoal: 5,
  textSize: 'normal',
  font: 'standard',
  course: 'alevel',
  mocks: [],
  prefsAt: 0,
  ink: DEFAULT_INK,
};
/** each login on the device has its own settings */
const KEY = settingsKey();

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
  } catch {
    return { ...DEFAULTS };
  }
}
let current: Settings | null = null;
/** The current settings (also read outside React, e.g. by sync). */
export const readSettings = (): Settings => (current ??= load());
const listeners = new Set<(s: Settings) => void>();
const watchers = new Set<(s: Settings, old: Settings) => void>();
/** Called after any settings change (outside React). */
export function onSettingsChange(f: (s: Settings, old: Settings) => void): () => void {
  watchers.add(f);
  return () => watchers.delete(f);
}

function save(p: Partial<Settings>): Settings {
  const old = readSettings();
  const n: Settings = { ...old, ...p };
  if (p.prefsAt === undefined && SYNCED_PREFS.some((k) => k in p && JSON.stringify(p[k]) !== JSON.stringify(old[k]))) n.prefsAt = Date.now();
  current = n;
  try {
    localStorage.setItem(KEY, JSON.stringify(n));
  } catch {
    /* private mode */
  }
  listeners.forEach((f) => f(n));
  watchers.forEach((f) => f(n, old));
  return n;
}

export const syncedPrefs = (s: Settings = readSettings()): SyncedPrefs => Object.fromEntries(SYNCED_PREFS.map((k) => [k, s[k]])) as SyncedPrefs;

/** Take preferences changed on another device (only known keys of the right kind, only if newer). */
export function applySyncedPrefs(values: Partial<SyncedPrefs>, at: number): boolean {
  if (!(at > readSettings().prefsAt)) return false;
  const p: Partial<Settings> = {};
  for (const k of SYNCED_PREFS) if (k in values && typeof values[k] === typeof DEFAULTS[k]) (p as Record<string, unknown>)[k] = values[k];
  save({ ...p, prefsAt: at });
  return true;
}

const Ctx = createContext<{ settings: Settings; update: (p: Partial<Settings>) => void }>({ settings: DEFAULTS, update: () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(readSettings);
  useEffect(() => {
    listeners.add(setSettings);
    return () => void listeners.delete(setSettings);
  }, []);
  const update = useCallback((p: Partial<Settings>) => void save(p), []);
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textSize = settings.textSize;
    root.dataset.font = settings.font;
    if (settings.font === 'readable') void import('../styles/readable-font');
  }, [settings.textSize, settings.font]);
  const value = useMemo(() => ({ settings, update }), [settings, update]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);
