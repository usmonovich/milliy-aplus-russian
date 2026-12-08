// Content model of Milliy A+ Russian.
// All learner-facing strings are Russian. UI strings live in src/i18n; content
// strings live here as plain strings (the content package is per-language, so a
// future locale adds a parallel content package rather than translating in place).

/* ------------------------------------------------------------------ */
/* Official specification                                              */
/* ------------------------------------------------------------------ */

/**
 * Official task formats (spec section IV):
 *  З-1 closed, one correct answer of four (A–D);
 *  З-2 matching (three stems, six options A–F, three extra);
 *  О-1 open short answer, sometimes split into parts a and b;
 *  О-2 open extended answer (the essay).
 */
export type TaskFormat = 'З-1' | 'З-2' | 'О-1' | 'О-2';

/** Content element codes of spec section VI. */
export type SpecCode =
  | '1.1' // Фонетика. Графика. Орфоэпия
  | '1.2' // Лексика. Фразеология
  | '1.3' // Орфография
  | '1.4' // Морфемика. Словообразование
  | '1.5' // Морфология
  | '1.6' // Синтаксис. Пунктуация
  | '1.7' // Стилистика. Культура речи
  | '2.1' // Русская литература XVIII–XIX веков (+ роды, жанры, тропы, стихосложение, направления)
  | '2.2' // Русская литература XX века
  | '2.3' // Современная литература
  | '2.4' // Узбекская литература
  | '2.5' // Зарубежная литература
  | '3.1'; // Читательская грамотность

/* ------------------------------------------------------------------ */
/* Questions                                                           */
/* ------------------------------------------------------------------ */

export type Difficulty = 1 | 2 | 3;

/**
 * Verification status of an item. Nothing in this app is 'expert_reviewed'
 * until a qualified teacher has actually reviewed it.
 */
export type ReviewStatus = 'draft' | 'auto_checked' | 'expert_reviewed';

interface QBase {
  /** Stable id, never reused: e.g. "q-orth-nn-001". */
  id: string;
  spec: SpecCode;
  /** Topic id from src/content/topics.ts (e.g. "orth.nn"). */
  topic: string;
  difficulty: Difficulty;
  /** Full explanation of the correct answer (why it is right). */
  explanation: string;
  /** Rule to remember, one or two sentences. */
  rule?: string;
  /** Lesson that teaches this (lesson id). */
  lessonId?: string;
  sourceIds: string[];
  status: ReviewStatus;
}

export interface Option {
  id: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  text: string;
  /** Why this option is right or wrong (required for every option of a З-1 item). */
  why?: string;
}

/** З-1: one correct answer of four. */
export interface ChoiceQ extends QBase {
  kind: 'choice';
  stem: string;
  /** Optional sentence/quotation the stem refers to (shown in a quote box). */
  text?: string;
  /** Words to show in bold inside `text` (the "выделенное слово"). */
  highlight?: string[];
  options: Option[];
  answer: Option['id'];
}

/** З-2: three stems matched to six options (three extra). Each stem is one task. */
export interface MatchQ extends QBase {
  kind: 'match';
  stem: string;
  items: { id: string; text: string; answer: Option['id']; explanation: string }[];
  options: Option[];
}

/** One part of an О-1 task. */
export interface ShortPart {
  /** 'a' | 'b' for split tasks; omitted for single-answer tasks. */
  label?: 'a' | 'b';
  prompt: string;
  /** Canonical answer shown after checking. */
  answer: string;
  /**
   * Other acceptable spellings of the SAME correct answer (e.g. "самый талантливый" and
   * "талантливейший" only if both are correct for the task), never alternative wrong forms. Compared after normalization
   * (case, spaces, final punctuation, quotes). ё/е are NOT merged by default.
   */
  accept: string[];
  /**
   * By the academic rules (Лопатин 2006, § 5) «ё» is optional in ordinary texts, so writing «е»
   * for «ё» is accepted by default. Set true when «ё» must be written (e.g. it distinguishes
   * meaning, as в «всё» / «все»).
   */
  yoStrict?: boolean;
  /** @deprecated accepted by default now; kept for compatibility. */
  yoOptional?: boolean;
}

/** О-1: open short answer (single, or parts a and b). */
export interface ShortQ extends QBase {
  kind: 'short';
  stem: string;
  text?: string;
  highlight?: string[];
  parts: ShortPart[];
}

export type Question = ChoiceQ | MatchQ | ShortQ;

/* ------------------------------------------------------------------ */
/* Reading literacy (tasks 18–32: three texts × five З-1 tasks)        */
/* ------------------------------------------------------------------ */

export interface ReadingText {
  id: string;
  /** info = informational/journalistic; prose = literary prose; poetry = verse. */
  kind: 'info' | 'prose' | 'poetry';
  title: string;
  /** Paragraphs (prose/info) or lines (poetry; empty string = stanza break). */
  body: string[];
  /** Attribution: "Оригинальный текст Milliy A+" or author, work and public-domain note. */
  attribution: string;
  sourceIds: string[];
  /** Exactly five З-1 questions. */
  questions: ChoiceQ[];
}

/* ------------------------------------------------------------------ */
/* Essay (task 45, О-2)                                                */
/* ------------------------------------------------------------------ */

export interface EssayPrompt {
  id: string;
  title: string;
  /** Introductory situation paragraph(s), as in the official format. */
  intro: string;
  /** Guiding questions ("обратив внимание на следующие вопросы"). */
  questions: string[];
  theme: string;
}

export interface EssayAnnotation {
  /** Criterion number 1..12 of the official rubric. */
  criterion: number;
  score: 0 | 0.5 | 1 | 1.5 | 2;
  comment: string;
}

export interface ModelEssay {
  id: string;
  promptId: string;
  quality: 'weak' | 'average' | 'strong';
  /** Paragraphs of the essay. */
  paragraphs: string[];
  /** Expert-style annotation per criterion (all 12). Labelled as the app's own analysis, not an official score. */
  annotations: EssayAnnotation[];
  /** How to improve this essay. */
  improve: string[];
}

/* ------------------------------------------------------------------ */
/* Lessons                                                             */
/* ------------------------------------------------------------------ */

export type AcademyId = 'lang' | 'lit' | 'theory' | 'read' | 'essay';

/** Internal learning stage (NOT an official certificate level). */
export type Stage = 'F' | 'C' | 'C+' | 'B' | 'B+' | 'A' | 'A+';

export interface Example {
  /** The task or sentence being analysed. */
  task: string;
  /** Step-by-step reasoning. */
  steps: string[];
  answer: string;
}

export interface Lesson {
  /** Stable id, e.g. "l-orth-nn-1". */
  id: string;
  academy: AcademyId;
  /** Module id from src/content/curriculum.ts. */
  module: string;
  title: string;
  minutes: number;
  stage: Stage;
  spec: SpecCode[];
  /** Soft prerequisites (lesson ids). */
  requires?: string[];
  /** 1. Beginner-friendly introduction (2+ sentences, plain words). */
  intro: string;
  /** 2. Learning objectives. */
  objectives: string[];
  /** 3. Prerequisite concepts in plain words. */
  prerequisites: string[];
  /** 4. New terms with simple definitions. */
  terms: { term: string; def: string }[];
  /** 5–6. Theory sections, rules and exceptions. Each section: heading + paragraphs (+ optional table / rule list). */
  theory: TheorySection[];
  /** 7–8. At least three fully worked examples. */
  examples: Example[];
  /** 9. Typical mistakes: what learners do and how to avoid it. */
  mistakes: { wrong: string; right: string; why: string }[];
  /** 10. Practical application. */
  apply: string;
  /** 11. Examination relevance (which tasks, how it is tested). */
  exam: string;
  /** 12. Independent exercise with a model answer. */
  exercise: { task: string; answer: string };
  /** 13–14. At least five assessment questions with explanations. */
  check: Question[];
  /** 15. Concise summary (bullet points). */
  summary: string[];
  /** 16. Memory aid (optional). */
  memory?: string;
  /** 17. Verified sources (ids from src/content/sources.ts). */
  sourceIds: string[];
  /** Interactive trainer ids from src/ui/lab (optional). */
  widgets?: string[];
}

export interface TheorySection {
  heading: string;
  paragraphs: string[];
  /** Rules as a list (shown as a highlighted rule box). */
  rules?: string[];
  /** Exceptions (shown in a separate box). */
  exceptions?: string[];
  table?: { head: string[]; rows: string[][] };
}

/* ------------------------------------------------------------------ */
/* Flashcards, literature, sources                                     */
/* ------------------------------------------------------------------ */

export interface Flashcard {
  id: string;
  deck: 'grammar' | 'spelling' | 'stress' | 'vocab' | 'paronyms' | 'phrases' | 'authors' | 'works' | 'characters' | 'movements' | 'terms' | 'meters' | 'essay';
  front: string;
  back: string;
  lessonId?: string;
  sourceIds: string[];
}

export interface Author {
  id: string;
  name: string; // "Пушкин Александр Сергеевич"
  short: string; // "А. С. Пушкин"
  years: string; // "1799–1837"
  spec: SpecCode;
  /** Only well-established facts. */
  facts: string[];
  movement?: string;
  themes: string[];
  /** Works by id (src/content/literature). */
  works: string[];
  /** true if the spec says "(обзор)" — overview only. */
  overview?: boolean;
  sourceIds: string[];
}

export interface Work {
  id: string;
  authorId: string;
  title: string;
  /** Year(s) of writing/publication as commonly given in reference works. */
  year: string;
  genre: string;
  spec: SpecCode;
  /** In the official "рекомендуемые к обязательному прочтению" list. */
  mustRead?: boolean;
  /** Original short summary (no copied text). */
  summary?: string;
  characters?: { name: string; role: string }[];
  themes?: string[];
  problems?: string[];
  /** Public-domain full text available in the app library (id in src/content/library). */
  libraryId?: string;
  /** Legal external reading link (e.g. ru.wikisource.org) — optional. */
  readUrl?: string;
  sourceIds: string[];
}

export interface Source {
  id: string;
  title: string;
  org?: string;
  url?: string;
  published?: string;
  accessed?: string;
  category: 'official' | 'law' | 'dictionary' | 'academic' | 'textbook' | 'text' | 'community';
  /**
   * listed — catalogued only; accessed — opened; reviewed — the relevant part was read;
   * full — read in full; inaccessible — could not be opened.
   */
  level: 'listed' | 'accessed' | 'reviewed' | 'full' | 'inaccessible';
  sections?: string;
  supports?: string;
  copyright?: string;
}

/* ------------------------------------------------------------------ */
/* Mock examinations                                                   */
/* ------------------------------------------------------------------ */

/** One complete, independently authored mock examination (45 tasks). */
export interface MockExam {
  id: string;
  n: number;
  title: string;
  /** Tasks 1–17 in order (positions fixed by spec.ts POSITIONS). */
  closed: ChoiceQ[];
  /** Tasks 18–32: exactly three texts (info, prose, poetry) with five questions each. */
  reading: ReadingText[];
  /** Tasks 33–35. */
  match: MatchQ;
  /** Tasks 36–44 (36–39 single answer, 40–44 parts a and b, as in the official sample). */
  open: ShortQ[];
  /** Task 45. */
  essay: EssayPrompt;
}
