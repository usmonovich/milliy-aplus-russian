// Content inventory. Runs as a normal test (asserting nothing beyond sanity);
// with REPORT=1 it also writes docs/content-stats.json for the documentation.
import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { AUTHORS, BANK, FLASHCARDS, LESSONS, LIBRARY, MOCKS, MODEL_ESSAYS, PROMPTS, READING, WORKS } from './index';
import { MUST_READ, POSITIONS, SPEC_CODES } from './spec';
import { ACADEMIES, MODULES } from './curriculum';
import { allQuestions } from './index';
import { AUTHOR_BY_ID } from './index';

export function inventory() {
  const lessonQs = LESSONS.reduce((n, l) => n + l.check.length, 0);
  const examples = LESSONS.reduce((n, l) => n + l.examples.length, 0);
  const readingQs = READING.reduce((n, r) => n + r.questions.length, 0);
  const mockQs = MOCKS.reduce((n, m) => n + m.closed.length + m.reading.reduce((a, r) => a + r.questions.length, 0) + 1 + m.open.length, 0);
  const all = [...BANK, ...LESSONS.flatMap((l) => l.check), ...READING.flatMap((r) => r.questions), ...MOCKS.flatMap((m) => [...m.closed, ...m.reading.flatMap((r) => r.questions), m.match, ...m.open])];
  const bySpec: Record<string, number> = Object.fromEntries(Object.keys(SPEC_CODES).map((c) => [c, 0]));
  const byKind: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  for (const q of all) { bySpec[q.spec] = (bySpec[q.spec] ?? 0) + 1; byKind[q.kind] = (byKind[q.kind] ?? 0) + 1; byStatus[q.status] = (byStatus[q.status] ?? 0) + 1; }
  const byAcademy: Record<string, number> = {};
  for (const l of LESSONS) byAcademy[l.academy] = (byAcademy[l.academy] ?? 0) + 1;
  const decks: Record<string, number> = {};
  for (const f of FLASHCARDS) decks[f.deck] = (decks[f.deck] ?? 0) + 1;
  return {
    lessons: LESSONS.length, byAcademy, examples, lessonQuestions: lessonQs,
    bankQuestions: BANK.length, readingSets: READING.length, readingQuestions: readingQs,
    mocks: MOCKS.length, mockQuestions: mockQs, totalQuestions: all.length, bySpec, byKind, byStatus,
    flashcards: FLASHCARDS.length, decks, essayPrompts: PROMPTS.length + MOCKS.length, modelEssays: MODEL_ESSAYS.length,
    authors: AUTHORS.length, works: WORKS.length, libraryTexts: LIBRARY.length,
  };
}

describe('content inventory', () => {
  it('builds and is non-empty', () => {
    const inv = inventory();
    expect(inv.lessons).toBeGreaterThan(0);
    if (process.env.REPORT) {
      writeFileSync('docs/content-stats.json', JSON.stringify(inv, null, 2) + '\n');
      writeFileSync('docs/CURRICULUM.md', curriculumMd());
      writeFileSync('docs/SYLLABUS_COVERAGE.md', coverageMd());
      writeFileSync('docs/LITERATURE_CATALOGUE.md', catalogueMd());
    }
  });
});

const GEN = '<!-- Сгенерировано из src/content командой `REPORT=1 npx vitest run src/content/report.test.ts`. Не редактировать вручную. -->\n\n';

function curriculumMd(): string {
  let md = '# Учебный план\n\n' + GEN;
  md += 'Пять академий → модули → уроки. Каждый урок построен по стандарту из 17 частей (`Lesson` в `src/content/types.ts`); стандарт проверяет валидатор.\n\n';
  for (const a of ACADEMIES) {
    const ls = LESSONS.filter((l) => l.academy === a.id);
    md += `## ${a.title} — ${ls.length} ${ls.length === 1 ? 'урок' : 'уроков'}\n\n${a.description}.\n\n`;
    for (const m of MODULES.filter((x) => x.academy === a.id)) {
      const ml = ls.filter((l) => l.module === m.id);
      md += `### ${m.title} (\`${m.id}\`; коды: ${m.spec.join(', ') || '—'})\n\n`;
      md += ml.length ? ml.map((l) => `- \`${l.id}\` — ${l.title} · этап ${l.stage} · ${l.minutes} мин · проверка: ${l.check.length}`).join('\n') + '\n\n' : '- _уроков пока нет (запланировано)_\n\n';
    }
  }
  return md;
}

function coverageMd(): string {
  const qs = allQuestions();
  let md = '# Покрытие спецификации\n\n' + GEN;
  md += '| Код | Раздел спецификации | Позиции в варианте | Уроков | Заданий всего | из них З-1 / З-2 / О-1 |\n|---|---|---|---|---|---|\n';
  for (const [code, name] of Object.entries(SPEC_CODES)) {
    const pos = POSITIONS.filter((p) => p.spec.includes(code as never)).map((p) => p.n);
    const ls = LESSONS.filter((l) => l.spec.includes(code as never)).length;
    const q = qs.filter((x) => x.spec === code);
    const k = (kind: string) => q.filter((x) => x.kind === kind).length;
    md += `| ${code} | ${name} | ${pos.length ? `${pos[0]}–${pos[pos.length - 1]} (${pos.length})` : '—'} | ${ls} | ${q.length} | ${k('choice')} / ${k('match')} / ${k('short')} |\n`;
  }
  md += `\nЗадание 45 (эссе, О-2): уроков ${LESSONS.filter((l) => l.academy === 'essay').length}, тем эссе ${PROMPTS.length} (+${MOCKS.length} в пробниках), образцов ${MODEL_ESSAYS.length}.\n`;
  md += '\n## Обязательные к прочтению (спецификация)\n\n';
  for (const t of MUST_READ) {
    const titles = [...t.matchAll(/«([^»]+)»/g)].map((m) => m[1]);
    const cover = titles.map((ti) => {
      const w = WORKS.find((x) => x.title.replace(/[«»]/g, '') === ti);
      const l = LESSONS.filter((x) => x.title.includes(ti) || (w && x.id.includes(w.id.replace(/^w-/, ''))));
      return `«${ti}»: ${w ? 'в каталоге' : 'нет в каталоге'}, уроков ${l.length}`;
    });
    md += `- ${t} — ${cover.join('; ')}\n`;
  }
  return md;
}

function catalogueMd(): string {
  let md = '# Литературный каталог\n\n' + GEN;
  md += `Авторов: ${AUTHORS.length}, произведений: ${WORKS.length}, полных текстов в библиотеке: ${LIBRARY.length} (только общественное достояние).\n\n`;
  const bySpec = new Map<string, typeof WORKS>();
  for (const w of WORKS) bySpec.set(w.spec, [...(bySpec.get(w.spec) ?? []), w]);
  for (const [code, ws] of [...bySpec.entries()].sort()) {
    md += `## ${code} ${SPEC_CODES[code as keyof typeof SPEC_CODES]} — ${ws.length}\n\n`;
    for (const w of ws) md += `- ${AUTHOR_BY_ID[w.authorId]?.short ?? w.authorId} — «${w.title.replace(/[«»]/g, '')}» (${w.year}), ${w.genre}${w.mustRead ? ' · **обязательно к прочтению**' : ''}\n`;
    md += '\n';
  }
  md += '## Тексты библиотеки\n\n' + LIBRARY.map((t) => `- «${t.title}» — ${AUTHOR_BY_ID[t.authorId]?.short ?? t.authorId}; ${t.rights}`).join('\n') + '\n';
  return md;
}
