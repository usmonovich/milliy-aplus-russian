# Content authoring guide (for every content batch)

Project: **Milliy A+ Russian** — a Russian-only PWA that prepares learners for the Uzbekistan national certificate
in «Русский язык и литература». Repository root: `/home/user/milliy-aplus-russian`.

## Read first
- `src/content/types.ts` — the content schema (Lesson, ChoiceQ, MatchQ, ShortQ, ReadingText, MockExam, EssayPrompt, ModelEssay, Flashcard, Author, Work).
- `src/content/spec.ts` — the VERIFIED official specification (45 tasks, 180 min, task positions, essay rubric, must-read list).
- `src/content/curriculum.ts` — module ids (use them as `module` / `topic`).
- `src/content/sources.ts` — source ids. Use only existing ids. If you truly need a new source, add it to a NEW file is not possible — instead list it in your final report; do not edit sources.ts (the lead merges sources).
- `src/content/lessons/lang/phon-voice.ts` — the reference lesson. Match its depth and structure.
- Official spec text: `/tmp/claude-0/s/170725618845/scratchpad/src/spec2025.txt`. Official sample tasks: `/tmp/claude-0/s/170725618845/scratchpad/src/sample2026.txt`. Essay criteria: `/tmp/claude-0/s/170725618845/scratchpad/src/ec_raw.txt`, `wr_raw.txt`.

## Hard rules
1. **All learner-facing text in natural, correct Russian.** Use «ё» where it is required by meaning or norm in educational examples (берёза, ещё, всё when it means "everything"). Use «» quotes and the dash —.
2. **Never mix Latin and Cyrillic letters in one word** (the test fails on it). Option ids are Latin A–F; that is fine.
3. **No invented facts.** No fabricated quotations, dates, character names, plot events or biography details. If unsure of a fact, leave it out. Quote literary text only if it is public domain and you are certain of the exact wording (verify against rvb.ru, feb-web.ru or ru.wikisource.org — these hosts are reachable with `curl`; Wikisource rate-limits, so be gentle and send a User-Agent).
4. **Never reproduce the official sample tasks** (sample2026.txt) or copy textbooks. Use them only to understand formats. Write original items.
5. **Do not present interpretations as the only truth.** Phrase debatable literary interpretations as «принято считать», «многие исследователи видят…».
6. **Each З-1 question:** exactly four options A–D, one unambiguous correct answer, a `why` for EVERY option (why right / why wrong), an `explanation` (≥ 40 chars). Avoid "all of the above". Distractors must be plausible and clearly wrong for a stated reason.
7. **З-2 matching:** three items, six options A–F, three extra, distinct answers, an explanation per item.
8. **О-1 short answer:** `accept` lists only other correct spellings of the same answer. «е» written for «ё» is accepted automatically (ё is optional by the academic rules); set `yoStrict: true` only where «ё» changes the meaning (всё/все). Do not accept wrong forms.
9. `status: 'auto_checked'` for everything you write. Never `expert_reviewed`.
10. Stable ids with your assigned prefix (below). Lesson ids `l-<prefix>-…`, question ids `q-<prefix>-…`, lowercase latin, digits, hyphens.
11. Every lesson must satisfy the validator (src/content/content.test.ts): intro ≥ 120 chars, ≥ 2 objectives, ≥ 1 prerequisite, ≥ 1 term, theory ≥ 250 words, ≥ 3 worked examples with ≥ 2 steps each, ≥ 1 typical mistake, apply, exam relevance, exercise with answer, ≥ 5 check questions, ≥ 3 summary points, sources. Each check question sets `lessonId` to its lesson.
12. Linguistic norms follow the academic standard (Лопатин, «Правила русской орфографии и пунктуации», 2006; орфографический словарь ИРЯ РАН). Where school traditions differ (e.g. classifications), say so briefly and follow the common school convention used in Uzbekistan's Russian-language curriculum (Russian-medium schools use standard Russian school terminology).
13. Each file default-exports an array: `export default [ … ] satisfies Lesson[];` (or `Question[]`, `Flashcard[]`, etc.). Import types with `import type { … } from '../../types';` (adjust the relative path).

## Check your work
Run from the repo root:
```
npx vitest run src/content
npx tsc -p tsconfig.app.json --noEmit
```
Both must pass before you finish. Do not edit `content.test.ts`, `types.ts`, `spec.ts`, `curriculum.ts`, `sources.ts`, `index.ts` or files of other agents. If you think the schema or the validator is wrong, say so in your report instead.

## Final report
List: files created; lesson ids and titles; counts (lessons, questions, flashcards, other); facts you were unsure about and left out; any source you would like added; anything you could not verify.
