// Core engine: pure, framework-free logic. Adapted from the Milliy A+ Primary
// engine (normalization, Leitner spaced repetition, timer, readiness, planning)
// for the Russian Language and Literature specification. Unit-tested in engine.test.ts.
import type { ChoiceQ, MatchQ, MockExam, Question, ShortPart, ShortQ } from '../content/types';

/* ------------------------------------------------------------------ */
/* Answers                                                             */
/* ------------------------------------------------------------------ */

export type Response =
  | { kind: 'choice'; value: string }
  | { kind: 'match'; value: Record<string, string> }
  | { kind: 'short'; value: string[] };

/**
 * Normalizes a typed Russian answer: case, surrounding spaces, repeated spaces,
 * quotes, dash variants, final punctuation and the stress mark (U+0301).
 * It never removes or substitutes letters, so a misspelled form stays wrong.
 */
export function normalizeAnswer(s: string): string {
  return s
    .normalize('NFD')
    .replace(/́/g, '') // combining acute accent (stress mark)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[«»"“”„]/g, '')
    .replace(/[‐‑‒–—―]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.,;:!?]+|[\s.,;:!?]+$/g, '')
    .trim();
}

/** True when `typed` matches `expected` treating a typed «е» in place of «ё» as acceptable. */
function yoMatch(typed: string, expected: string): boolean {
  if (typed.length !== expected.length) return false;
  for (let i = 0; i < typed.length; i++) {
    const t = typed[i], e = expected[i];
    if (t === e) continue;
    if (e === 'ё' && t === 'е') continue;
    return false;
  }
  return true;
}

export function checkPart(part: ShortPart, typed: string): boolean {
  const v = normalizeAnswer(typed);
  if (!v) return false;
  const accepted = [part.answer, ...part.accept].map(normalizeAnswer);
  if (accepted.includes(v)) return true;
  return !part.yoStrict && accepted.some((a) => yoMatch(v, a));
}

/** Number of tasks a question represents in an exam (each matching item is a task). */
export function taskCount(q: Question): number {
  return q.kind === 'match' ? q.items.length : 1;
}

/**
 * Internal grade of a question: correct units / units.
 * Choice: 1 unit. Matching: one unit per item. Short answer: one unit per part
 * (the official weighting of parts a/b is not published, so the app reports
 * parts separately and never claims an official score).
 */
export function grade(q: Question, r: Response | undefined): { correct: number; total: number; perPart?: boolean[] } {
  if (q.kind === 'choice') return { correct: r?.kind === 'choice' && r.value === (q as ChoiceQ).answer ? 1 : 0, total: 1 };
  if (q.kind === 'match') {
    const m = q as MatchQ;
    const v = r?.kind === 'match' ? r.value : {};
    return { correct: m.items.filter((i) => v[i.id] === i.answer).length, total: m.items.length };
  }
  const s = q as ShortQ;
  const vals = r?.kind === 'short' ? r.value : [];
  const perPart = s.parts.map((p, i) => checkPart(p, vals[i] ?? ''));
  return { correct: perPart.filter(Boolean).length, total: s.parts.length, perPart };
}

export const isFullyCorrect = (q: Question, r: Response | undefined) => {
  const g = grade(q, r);
  return g.total > 0 && g.correct === g.total;
};

export function isAnswered(q: Question, r: Response | undefined): boolean {
  if (!r) return false;
  if (r.kind === 'choice') return !!r.value;
  if (r.kind === 'match') return q.kind === 'match' && q.items.every((i) => !!r.value[i.id]);
  return r.value.some((v) => v.trim().length > 0);
}

/* ------------------------------------------------------------------ */
/* Mock exam layout                                                    */
/* ------------------------------------------------------------------ */

export interface ExamTask {
  /** Official task number(s) covered (a matching block covers 33–35). */
  numbers: number[];
  q: Question;
  section: string;
  /** Reading text id for tasks 18–32. */
  readingId?: string;
}

/** Flattens a mock exam into navigable tasks in official order (1–44; the essay is separate). */
export function examTasks(m: MockExam): ExamTask[] {
  const out: ExamTask[] = [];
  m.closed.forEach((q, i) => out.push({ numbers: [i + 1], q, section: i < 12 ? 'Русский язык' : 'Литература' }));
  let n = 18;
  for (const r of m.reading) for (const q of r.questions) out.push({ numbers: [n++], q, section: 'Читательская грамотность', readingId: r.id });
  out.push({ numbers: [33, 34, 35], q: m.match, section: 'Соответствие' });
  m.open.forEach((q, i) => out.push({ numbers: [36 + i], q, section: 'Лингвистический и литературоведческий анализ' }));
  return out;
}

export interface Report {
  correct: number;
  total: number;
  percent: number;
  bySection: Record<string, { correct: number; total: number }>;
  byFormat: Record<string, { correct: number; total: number }>;
  bySpec: Record<string, { correct: number; total: number }>;
  unanswered: number;
}

const FORMAT_OF: Record<Question['kind'], string> = { choice: 'З-1', match: 'З-2', short: 'О-1' };

export function buildReport(tasks: ExamTask[], answers: Record<string, Response>): Report {
  const rep: Report = { correct: 0, total: 0, percent: 0, bySection: {}, byFormat: {}, bySpec: {}, unanswered: 0 };
  const add = (b: Record<string, { correct: number; total: number }>, k: string, c: number, t: number) => {
    b[k] ??= { correct: 0, total: 0 };
    b[k].correct += c;
    b[k].total += t;
  };
  for (const t of tasks) {
    const g = grade(t.q, answers[t.q.id]);
    if (!isAnswered(t.q, answers[t.q.id])) rep.unanswered += 1;
    rep.correct += g.correct;
    rep.total += g.total;
    add(rep.bySection, t.section, g.correct, g.total);
    add(rep.byFormat, FORMAT_OF[t.q.kind], g.correct, g.total);
    add(rep.bySpec, t.q.spec, g.correct, g.total);
  }
  rep.percent = rep.total ? Math.round((rep.correct / rep.total) * 1000) / 10 : 0;
  return rep;
}

/* ------------------------------------------------------------------ */
/* Timer                                                               */
/* ------------------------------------------------------------------ */

/** Remaining time from an absolute deadline (survives reloads and sleep). */
export const remainingMs = (endAt: number, now: number) => Math.max(0, endAt - now);

export function formatClock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (x: number) => String(x).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}

/* ------------------------------------------------------------------ */
/* Days and randomness                                                 */
/* ------------------------------------------------------------------ */

export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return isoDay(new Date(y, m - 1, d + n));
}
export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ------------------------------------------------------------------ */
/* Spaced repetition (Leitner boxes)                                   */
/* ------------------------------------------------------------------ */

export interface SrsCard { key: string; box: number; due: string; streak: number; lapses: number; lastSeen: string }
export const BOX_DAYS = [0, 1, 3, 7, 16, 35];

export function reviewCard(card: SrsCard | undefined, key: string, correct: boolean, today: string): SrsCard {
  const c: SrsCard = card ? { ...card } : { key, box: 0, due: today, streak: 0, lapses: 0, lastSeen: today };
  if (correct) {
    // promote only when due: cramming does not count
    if (!card || daysBetween(card.due, today) >= 0) c.box = Math.min(5, c.box + 1);
    c.streak += 1;
  } else {
    c.box = 0;
    c.streak = 0;
    c.lapses += 1;
  }
  c.due = addDays(today, correct ? BOX_DAYS[c.box] : 1);
  c.lastSeen = today;
  return c;
}

export const isDue = (c: SrsCard, today: string) => daysBetween(c.due, today) >= 0;
export const isMastered = (c: SrsCard | undefined) => !!c && c.box >= 3;

/* ------------------------------------------------------------------ */
/* Mastery and readiness (internal indicators, NOT official scores)    */
/* ------------------------------------------------------------------ */

export interface Stat { attempts: number; correct: number; ewma: number; lastDay: string }

export function updateStat(s: Stat | undefined, correct: boolean, today: string): Stat {
  const p = s ?? { attempts: 0, correct: 0, ewma: 0.5, lastDay: today };
  return {
    attempts: p.attempts + 1,
    correct: p.correct + (correct ? 1 : 0),
    ewma: p.attempts === 0 ? (correct ? 1 : 0) : p.ewma * 0.7 + (correct ? 0.3 : 0),
    lastDay: today,
  };
}

/** Internal mastery threshold for a topic or lesson check (≈ 80 %). */
export const MASTERY = 0.8;

/**
 * Readiness: mean recent accuracy (EWMA) over spec codes, weighted by how many
 * of the 44 auto-scored tasks draw on each code; unpractised codes count as 0.
 * The formula is shown to the learner; it is not a forecast of the official Rasch score.
 */
export const SPEC_WEIGHTS: Record<string, number> = {
  '1.1': 1.5, '1.2': 2.5, '1.3': 2.5, '1.4': 1.5, '1.5': 4, '1.6': 3.5, '1.7': 2.5,
  '2.1': 5, '2.2': 3, '2.3': 1, '2.4': 1, '2.5': 1, '3.1': 15,
};

export function readiness(stats: Record<string, Stat>): { value: number; coverage: number } {
  let w = 0, sum = 0, covered = 0;
  for (const [code, weight] of Object.entries(SPEC_WEIGHTS)) {
    w += weight;
    const s = stats[code];
    if (s?.attempts) {
      covered += weight;
      sum += weight * s.ewma;
    }
  }
  return { value: w ? Math.round((sum / w) * 100) : 0, coverage: w ? Math.round((covered / w) * 100) : 0 };
}

/** Internal learning stage from readiness (labelled in the UI as internal). */
export function internalStage(readinessValue: number, coverage: number): 'F' | 'C' | 'C+' | 'B' | 'B+' | 'A' | 'A+' {
  if (coverage < 50) return 'F';
  const v = readinessValue;
  return v >= 90 ? 'A+' : v >= 82 ? 'A' : v >= 74 ? 'B+' : v >= 66 ? 'B' : v >= 58 ? 'C+' : v >= 50 ? 'C' : 'F';
}

export function streak(activeDays: string[], today: string): number {
  const set = new Set(activeDays);
  let d = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/* ------------------------------------------------------------------ */
/* Study plan                                                          */
/* ------------------------------------------------------------------ */

export interface PlanItem { kind: 'review' | 'lesson' | 'practice' | 'reading' | 'essay' | 'exam'; minutes: number; ref?: string }

/**
 * Daily plan from the time budget: due reviews first, then the next lesson,
 * then practice of the weakest spec code; reading and essay practice rotate by weekday.
 */
export function dailyPlan(opts: { minutes: number; due: number; nextLesson?: string; weakest?: string; weekday: number; daysToExam?: number | null }): PlanItem[] {
  const out: PlanItem[] = [];
  let left = opts.minutes;
  const take = (kind: PlanItem['kind'], m: number, ref?: string) => {
    const mm = Math.min(m, left);
    if (mm >= 5) {
      out.push({ kind, minutes: mm, ref });
      left -= mm;
    }
  };
  if (opts.due > 0) take('review', Math.min(15, Math.max(5, Math.ceil(opts.due / 2))));
  if (opts.daysToExam != null && opts.daysToExam <= 14 && opts.weekday % 2 === 0 && opts.minutes >= 60) take('exam', Math.min(left, 180));
  if (opts.nextLesson) take('lesson', 20, opts.nextLesson);
  if (opts.weakest) take('practice', 15, opts.weakest);
  take(opts.weekday % 2 === 0 ? 'reading' : 'essay', opts.weekday % 2 === 0 ? 15 : 30);
  if (left >= 5) take('practice', left, opts.weakest);
  return out;
}

/* ------------------------------------------------------------------ */
/* Essay: deterministic checks only                                    */
/* ------------------------------------------------------------------ */

export interface EssayStats {
  words: number;
  chars: number;
  paragraphs: number;
  sentences: number;
  /** Sentences per paragraph. */
  perParagraph: number[];
  /** Content words used 3+ times (possible repetition, for self-check only). */
  repeated: { word: string; count: number }[];
  /** Latin letters found (the work must be in Russian). */
  latin: boolean;
}

const STOP = new Set('и в во не на с со что как а но да то же бы ли или к ко по о об от до из у за для это так его её их он она они мы вы я ты при этом который которая которые чтобы если когда также только уже ещё все всё был была были быть есть может нет'.split(' '));

/** Counts words as whitespace-separated tokens that contain a letter or digit. */
export function countWords(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
}

export function essayStats(text: string): EssayStats {
  const paras = text.split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);
  const sentenceCount = (p: string) => (p.match(/[^.!?…]+[.!?…]+/g) ?? (p ? [p] : [])).length;
  const freq = new Map<string, number>();
  for (const w of text.toLowerCase().match(/[а-яё]+(?:-[а-яё]+)?/g) ?? []) {
    if (w.length < 4 || STOP.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  return {
    words: countWords(text),
    chars: text.length,
    paragraphs: paras.length,
    sentences: paras.reduce((s, p) => s + sentenceCount(p), 0),
    perParagraph: paras.map(sentenceCount),
    repeated: [...freq.entries()].filter(([, c]) => c >= 3).map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count).slice(0, 8),
    latin: /[a-z]/i.test(text),
  };
}

/** Structural self-check against the official requirements (not a score). */
export function essayChecklist(s: EssayStats): { id: string; ok: boolean; text: string }[] {
  return [
    { id: 'words', ok: s.words >= 200 && s.words <= 250, text: `Объём 200–250 слов (сейчас ${s.words})` },
    { id: 'min', ok: s.words >= 100, text: 'Не меньше 100 слов (иначе работа не проверяется и получает 2 балла)' },
    { id: 'paras', ok: s.paragraphs === 4, text: `Четыре абзаца: введение, два абзаца основной части, заключение (сейчас ${s.paragraphs})` },
    { id: 'intro', ok: s.perParagraph.length > 0 && s.perParagraph[0] >= 2 && s.perParagraph[0] <= 3, text: 'Во введении 2–3 предложения' },
    { id: 'body', ok: s.perParagraph.length >= 3 && s.perParagraph[1] >= 5 && s.perParagraph[2] >= 5, text: 'В каждом абзаце основной части не менее 5–6 предложений' },
    { id: 'concl', ok: s.perParagraph.length >= 4 && s.perParagraph[s.perParagraph.length - 1] >= 2 && s.perParagraph[s.perParagraph.length - 1] <= 3, text: 'В заключении 2–3 предложения' },
    { id: 'latin', ok: !s.latin, text: 'Латиница только в названиях вроде Word или Power Point (работа, полностью или частично написанная на другом языке, оценивается в 0 баллов)' },
  ];
}
