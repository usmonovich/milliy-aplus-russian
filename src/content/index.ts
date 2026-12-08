// Content registry. Each content file default-exports an array; files are
// discovered by folder so that content batches never edit a shared file.
import type { Author, ChoiceQ, EssayPrompt, Flashcard, Lesson, MockExam, ModelEssay, Question, ReadingText, Work } from './types';
import type { LibraryText } from './library/types';

type Mod<T> = { default: T[] };
const flat = <T,>(mods: Record<string, unknown>): T[] =>
  Object.keys(mods).sort().flatMap((k) => (mods[k] as Mod<T>).default ?? []);

export const LESSONS: Lesson[] = flat<Lesson>(import.meta.glob('./lessons/**/*.ts', { eager: true }));
/** Standalone practice questions (never used in mock exams). */
export const BANK: Question[] = flat<Question>(import.meta.glob('./bank/**/*.ts', { eager: true }));
/** Standalone reading sets for practice (tasks 18–32 format). */
export const READING: ReadingText[] = flat<ReadingText>(import.meta.glob('./reading/**/*.ts', { eager: true }));
export const FLASHCARDS: Flashcard[] = flat<Flashcard>(import.meta.glob('./flashcards/**/*.ts', { eager: true }));
export const MOCKS: MockExam[] = flat<MockExam>(import.meta.glob('./mocks/**/*.ts', { eager: true })).sort((a, b) => a.n - b.n);
export const PROMPTS: EssayPrompt[] = flat<EssayPrompt>(import.meta.glob('./essays/prompts*.ts', { eager: true }));
export const MODEL_ESSAYS: ModelEssay[] = flat<ModelEssay>(import.meta.glob('./essays/models*.ts', { eager: true }));
export const AUTHORS: Author[] = flat<Author>(import.meta.glob('./literature/authors*.ts', { eager: true }));
export const WORKS: Work[] = flat<Work>(import.meta.glob('./literature/works*.ts', { eager: true }));
/** Library metadata only; full texts are loaded on demand (see library/load.ts). */
export const LIBRARY: Omit<LibraryText, 'body'>[] = flat<Omit<LibraryText, 'body'>>(import.meta.glob('./library/meta*.ts', { eager: true }));

export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
export const AUTHOR_BY_ID: Record<string, Author> = Object.fromEntries(AUTHORS.map((a) => [a.id, a]));
export const WORK_BY_ID: Record<string, Work> = Object.fromEntries(WORKS.map((w) => [w.id, w]));
export const PROMPT_BY_ID: Record<string, EssayPrompt> = Object.fromEntries(PROMPTS.map((p) => [p.id, p]));

/** Every question in the app, by id (lesson checks, bank, reading sets, mocks). */
export function allQuestions(): Question[] {
  const out: Question[] = [...BANK];
  for (const l of LESSONS) out.push(...l.check);
  for (const r of READING) out.push(...r.questions);
  for (const m of MOCKS) {
    out.push(...m.closed, m.match, ...m.open);
    for (const r of m.reading) out.push(...r.questions);
  }
  return out;
}

let qIndex: Record<string, Question> | null = null;
export function questionById(id: string): Question | undefined {
  qIndex ??= Object.fromEntries(allQuestions().map((q) => [q.id, q]));
  return qIndex[id];
}

/** Practice pool for a topic or spec code: bank items plus lesson check items. */
export function practicePool(): Question[] {
  return [...BANK, ...LESSONS.flatMap((l) => l.check)];
}

export const isChoice = (q: Question): q is ChoiceQ => q.kind === 'choice';
