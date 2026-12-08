// Persistent local state: IndexedDB with a localStorage mirror. No server, no
// account: export/import moves progress between devices.
//
// IMPORTANT: Milliy A+ Primary is served from the same origin (usmonovich.github.io).
// Every storage name here is unique to this app so the two never touch each other's data:
//   IndexedDB database "mar-russian", localStorage key "mar-russian/state".
import { useSyncExternalStore } from 'react';
import { isoDay, reviewCard, updateStat, type Report, type Response, type SrsCard, type Stat } from './engine';

export const APP_ID = 'milliy-aplus-russian';
export const SCHEMA = 1;

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  fontScale: number;
  reduceMotion: boolean;
  reader: { size: number; leading: number; serif: boolean; theme: 'auto' | 'light' | 'sepia' | 'dark' };
}

export interface Profile {
  onboarded: boolean;
  goal: 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C';
  examDate?: string;
  minutes: number;
  diagnosticDone: boolean;
}

export interface ExamAttempt {
  id: string;
  mockId: string;
  startedAt: number;
  /** Absolute deadline (ms) — the timer survives reloads. */
  endAt: number;
  answers: Record<string, Response>;
  flags: string[];
  current: number;
  essay: string;
  /** Milliseconds spent on each task (by question id). */
  time: Record<string, number>;
  finishedAt?: number;
  timedOut?: boolean;
  report?: Report;
  /** Self-assessed essay criteria (12 values) — optional. */
  essaySelf?: number[];
}

export interface EssayDraft {
  id: string;
  promptId: string;
  plan: string;
  text: string;
  createdAt: number;
  updatedAt: number;
  /** Snapshots for revision history (newest last, capped). */
  history: { at: number; text: string }[];
  self?: number[];
  /** Timer start (ms), if the timed mode is on. */
  timerStart?: number;
}

export interface ReadingState {
  section: number;
  scroll: number;
  bookmarks: { section: number; scroll: number; label: string; at: number }[];
  notes: string;
  done?: boolean;
  updatedAt: number;
}

export interface MistakeRec { qid: string; count: number; last: string; resolved: boolean }

export interface State {
  v: number;
  settings: Settings;
  profile: Profile;
  /** Accuracy by spec code. */
  stats: Record<string, Stat>;
  /** Accuracy by module (topic). */
  topics: Record<string, Stat>;
  srs: Record<string, SrsCard>;
  mistakes: Record<string, MistakeRec>;
  log: { day: string; qid: string; spec: string; kind: string; ok: boolean; ms: number }[];
  activeDays: string[];
  xp: number;
  achievements: string[];
  lessons: Record<string, { best: number; done?: string; opened?: string }>;
  favorites: string[];
  attempts: ExamAttempt[];
  activeExam?: ExamAttempt;
  essays: EssayDraft[];
  reading: Record<string, ReadingState>;
  diagnostic?: { at: string; bySpec: Record<string, { correct: number; total: number }> };
  lastBackup?: string;
}

export const initialState = (): State => ({
  v: SCHEMA,
  settings: { theme: 'system', fontScale: 1, reduceMotion: false, reader: { size: 19, leading: 1.7, serif: true, theme: 'auto' } },
  profile: { onboarded: false, goal: 'A+', minutes: 45, diagnosticDone: false },
  stats: {}, topics: {}, srs: {}, mistakes: {}, log: [], activeDays: [], xp: 0, achievements: [],
  lessons: {}, favorites: [], attempts: [], essays: [], reading: {},
});

/**
 * Migrates any older saved state to the current schema. Unknown fields are kept,
 * missing fields get defaults. Each future schema bump adds a step here and a test.
 */
export function migrate(raw: unknown): State {
  const base = initialState();
  if (!raw || typeof raw !== 'object') return base;
  const s = raw as Partial<State> & { v?: number };
  // v0 → v1: (pre-release) nothing to transform; defaults fill the gaps.
  return {
    ...base,
    ...s,
    settings: { ...base.settings, ...(s.settings ?? {}), reader: { ...base.settings.reader, ...(s.settings?.reader ?? {}) } },
    profile: { ...base.profile, ...(s.profile ?? {}) },
    v: SCHEMA,
  };
}

/* ---------------- persistence ---------------- */

const KEY = 'mar-russian/state';
const DB = 'mar-russian';

function idb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/** Of two saved copies, the one with more recorded work wins (a crash can leave them apart). */
export function newer(a: State | null, b: State | null): State | null {
  if (!a) return b;
  if (!b) return a;
  const w = (x: State) => (x.log?.length ?? 0) + (x.attempts?.length ?? 0) * 10 + (x.essays?.reduce((n, e) => n + e.updatedAt, 0) ?? 0) / 1e15 + (x.xp ?? 0) / 1e4;
  return w(b) > w(a) ? b : a;
}

async function load(): Promise<State | null> {
  let mirror: State | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    mirror = raw ? (JSON.parse(raw) as State) : null;
  } catch {
    mirror = null;
  }
  let fromDb: State | null = null;
  const db = await idb();
  if (db) {
    fromDb = await new Promise<State | null>((res) => {
      try {
        const r = db.transaction('kv').objectStore('kv').get(KEY);
        r.onsuccess = () => res((r.result as State) ?? null);
        r.onerror = () => res(null);
      } catch {
        res(null);
      }
    });
  }
  return newer(fromDb, mirror);
}

async function persist(s: State) {
  const db = await idb();
  if (db) {
    try {
      db.transaction('kv', 'readwrite').objectStore('kv').put(s, KEY);
    } catch {
      /* the mirror still has it */
    }
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* quota / private mode */
  }
}

let state: State = initialState();
let ready = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();

export async function flush() {
  clearTimeout(timer);
  await persist(state);
}

export async function initStore() {
  const loaded = await load();
  if (loaded) state = migrate(loaded);
  ready = true;
  subs.forEach((f) => f());
  try {
    void navigator.storage?.persist?.();
  } catch {
    /* unsupported */
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flush();
  });
  window.addEventListener('pagehide', () => void flush());
}

export const getState = () => state;
export const isReady = () => ready;

export function setState(fn: (s: State) => State, immediate = false) {
  state = fn(state);
  subs.forEach((f) => f());
  clearTimeout(timer);
  if (immediate) void persist(state);
  else timer = setTimeout(() => void persist(state), 250);
}

/** For tests: replace the in-memory state without persistence. */
export function _setForTest(s: State) {
  state = s;
}

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => sel(state),
  );
}

export const today = () => isoDay(new Date());

/* ---------------- actions ---------------- */

export function recordAnswer(a: { qid: string; spec: string; topic: string; kind: string; correct: boolean; ms: number; fromExam?: boolean }) {
  const d = today();
  setState((s) => applyAnswer(s, a, d));
}

/** Pure version of recordAnswer (unit-tested). */
export function applyAnswer(s: State, a: { qid: string; spec: string; topic: string; kind: string; correct: boolean; ms: number; fromExam?: boolean }, d: string): State {
  const mistakes = { ...s.mistakes };
  const key = `q:${a.qid}`;
  const srs = { ...s.srs };
  if (!a.correct) {
    const prev = mistakes[a.qid];
    mistakes[a.qid] = { qid: a.qid, count: (prev?.count ?? 0) + 1, last: d, resolved: false };
  }
  // an item enters review only after a mistake; then it stays until mastered
  if (!a.correct || srs[key]) srs[key] = reviewCard(srs[key], key, a.correct, d);
  if (mistakes[a.qid] && srs[key]?.box >= 3) mistakes[a.qid] = { ...mistakes[a.qid], resolved: true };
  return {
    ...s,
    stats: { ...s.stats, [a.spec]: updateStat(s.stats[a.spec], a.correct, d) },
    topics: { ...s.topics, [a.topic]: updateStat(s.topics[a.topic], a.correct, d) },
    srs,
    mistakes,
    log: [...s.log.slice(-4999), { day: d, qid: a.qid, spec: a.spec, kind: a.kind, ok: a.correct, ms: a.ms }],
    activeDays: s.activeDays.includes(d) ? s.activeDays : [...s.activeDays, d],
    xp: s.xp + (a.fromExam ? 0 : a.correct ? 10 : 2),
  };
}

export function reviewFlashcard(id: string, known: boolean) {
  const d = today();
  setState((s) => ({
    ...s,
    srs: { ...s.srs, [`f:${id}`]: reviewCard(s.srs[`f:${id}`], `f:${id}`, known, d) },
    activeDays: s.activeDays.includes(d) ? s.activeDays : [...s.activeDays, d],
    xp: s.xp + (known ? 3 : 1),
  }));
}

export function toggleFavorite(id: string) {
  setState((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id] }));
}

export function finishLesson(id: string, score: number) {
  const d = today();
  setState((s) => {
    const prev = s.lessons[id];
    const best = Math.max(prev?.best ?? 0, score);
    return {
      ...s,
      lessons: { ...s.lessons, [id]: { ...prev, best, done: best >= 0.8 ? prev?.done ?? d : prev?.done } },
      activeDays: s.activeDays.includes(d) ? s.activeDays : [...s.activeDays, d],
      xp: s.xp + Math.round(score * 50),
    };
  }, true);
}

export function exportJSON(): string {
  setState((s) => ({ ...s, lastBackup: today() }), true);
  return JSON.stringify({ app: APP_ID, schema: SCHEMA, exportedAt: new Date().toISOString(), state }, null, 1);
}

/** Validates and imports a backup. Keeps a safety copy of the current data. */
export function parseBackup(text: string): State | null {
  try {
    const data = JSON.parse(text);
    if (data?.app !== APP_ID || typeof data.state !== 'object' || (data.schema ?? 1) > SCHEMA) return null;
    return migrate(data.state);
  } catch {
    return null;
  }
}

export function importJSON(text: string): boolean {
  const next = parseBackup(text);
  if (!next) return false;
  try {
    localStorage.setItem(KEY + '/before-import', JSON.stringify(state));
  } catch {
    /* ignore */
  }
  setState(() => next, true);
  return true;
}

export function resetAll() {
  setState(() => ({ ...initialState(), settings: state.settings }), true);
}
