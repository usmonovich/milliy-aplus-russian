// App-level derived data: next lesson, weak areas, diagnostic set, search.
import { ACADEMIES, MODULES } from '../content/curriculum';
import { AUTHORS, BANK, FLASHCARDS, LESSONS, WORKS, practicePool } from '../content';
import { SPEC_CODES } from '../content/spec';
import type { Lesson, Question, SpecCode } from '../content/types';
import { isDue, mulberry32, shuffle, MASTERY } from '../core/engine';
import type { State } from '../core/store';

/** Lessons in curriculum order (academy order, then module order, then file order). */
export function orderedLessons(): Lesson[] {
  const mi = new Map(MODULES.map((m, i) => [m.id, i]));
  const ai = new Map(ACADEMIES.map((a, i) => [a.id, i]));
  return [...LESSONS].sort((a, b) => (ai.get(a.academy)! - ai.get(b.academy)!) || (mi.get(a.module)! - mi.get(b.module)!));
}

export const lessonMastered = (s: State, id: string) => (s.lessons[id]?.best ?? 0) >= MASTERY;

/** The first lesson not yet mastered whose prerequisites are mastered (soft sequencing). */
export function nextLesson(s: State): Lesson | undefined {
  const list = orderedLessons();
  return list.find((l) => !lessonMastered(s, l.id) && (l.requires ?? []).every((r) => lessonMastered(s, r))) ?? list.find((l) => !lessonMastered(s, l.id));
}

/** Spec code with the lowest recent accuracy (unpractised codes count as 0.5). */
export function weakestSpec(s: State): SpecCode {
  const codes = Object.keys(SPEC_CODES) as SpecCode[];
  return codes.map((c) => ({ c, v: s.stats[c]?.attempts ? s.stats[c].ewma : 0.5 })).sort((a, b) => a.v - b.v)[0].c;
}

export function dueKeys(s: State, day: string): string[] {
  return Object.values(s.srs).filter((c) => isDue(c, day)).map((c) => c.key);
}

/**
 * Diagnostic: up to 30 questions spread over the spec codes in proportion to the
 * exam, drawn deterministically from the practice pool (bank first, then lesson checks).
 */
export const DIAGNOSTIC_PLAN: [SpecCode, number][] = [
  ['1.1', 2], ['1.2', 3], ['1.3', 4], ['1.4', 2], ['1.5', 4], ['1.6', 5], ['1.7', 2], ['2.1', 4], ['2.2', 2], ['3.1', 2],
];

export function diagnosticSet(seed = 7): Question[] {
  const pool = [...BANK, ...practicePool().filter((q) => !BANK.includes(q))];
  const rnd = mulberry32(seed);
  const out: Question[] = [];
  for (const [code, n] of DIAGNOSTIC_PLAN) {
    const cands = shuffle(pool.filter((q) => q.spec === code && q.kind === 'choice'), rnd);
    out.push(...cands.slice(0, n));
  }
  return out;
}

/** Practice questions for a spec code or topic, unseen/wrong first. */
export function practiceFor(s: State, filter: (q: Question) => boolean, n = 10, seed = Date.now()): Question[] {
  const pool = practicePool().filter(filter);
  const seen = new Set(s.log.map((l) => l.qid));
  const rnd = mulberry32(seed);
  const wrong = pool.filter((q) => s.mistakes[q.id] && !s.mistakes[q.id].resolved);
  const unseen = pool.filter((q) => !seen.has(q.id));
  const rest = pool.filter((q) => seen.has(q.id) && !wrong.includes(q));
  const uniq = [...new Map([...shuffle(wrong, rnd), ...shuffle(unseen, rnd), ...shuffle(rest, rnd)].map((q) => [q.id, q])).values()];
  return uniq.slice(0, n);
}

/* ---------------- search ---------------- */

/** Folds case and ё→е for search (search only; answers keep the distinction). */
export const fold = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/́/g, '');

export interface Hit { kind: 'lesson' | 'term' | 'card' | 'author' | 'work'; title: string; snippet: string; href: string }

let index: { hay: string; hit: Hit }[] | null = null;
function buildIndex() {
  const out: { hay: string; hit: Hit }[] = [];
  for (const l of LESSONS) {
    out.push({ hay: fold([l.title, l.intro, ...l.summary].join(' ')), hit: { kind: 'lesson', title: l.title, snippet: l.summary[0] ?? '', href: `lesson/${l.id}` } });
    for (const term of l.terms) out.push({ hay: fold(`${term.term} ${term.def}`), hit: { kind: 'term', title: term.term, snippet: term.def, href: `lesson/${l.id}` } });
  }
  for (const f of FLASHCARDS) out.push({ hay: fold(`${f.front} ${f.back}`), hit: { kind: 'card', title: f.front, snippet: f.back, href: f.lessonId ? `lesson/${f.lessonId}` : 'cards' } });
  for (const a of AUTHORS) out.push({ hay: fold(`${a.name} ${a.short} ${a.facts.join(' ')}`), hit: { kind: 'author', title: a.short, snippet: a.years, href: `author/${a.id}` } });
  for (const w of WORKS) out.push({ hay: fold(`${w.title} ${w.genre} ${(w.characters ?? []).map((c) => c.name).join(' ')}`), hit: { kind: 'work', title: `«${w.title}»`, snippet: w.genre, href: `work/${w.id}` } });
  return out;
}

export function search(q: string): Hit[] {
  const needle = fold(q.trim());
  if (needle.length < 2) return [];
  index ??= buildIndex();
  const words = needle.split(/\s+/);
  const scored = index
    .filter((x) => words.every((w) => x.hay.includes(w)))
    .map((x) => ({ x, s: (fold(x.hit.title).includes(needle) ? 0 : 1) + ({ term: 0, author: 0, work: 0, lesson: 1, card: 2 }[x.hit.kind]) }));
  scored.sort((a, b) => a.s - b.s);
  const seen = new Set<string>();
  return scored.map((s) => s.x.hit).filter((h) => {
    const k = h.kind + h.title;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 40);
}
