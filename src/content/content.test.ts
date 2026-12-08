// Strict structural validation of all educational content.
// These rules implement the lesson standard and question-bank requirements; do not
// weaken them to make content pass — fix the content instead.
import { describe, expect, it } from 'vitest';
import { AUTHORS, BANK, FLASHCARDS, LESSONS, LIBRARY, MOCKS, MODEL_ESSAYS, PROMPTS, READING, WORKS, allQuestions, AUTHOR_BY_ID, PROMPT_BY_ID, WORK_BY_ID } from './index';
import { MODULE_BY_ID } from './curriculum';
import { SOURCE_BY_ID } from './sources';
import { POSITIONS, SPEC } from './spec';
import type { ChoiceQ, MatchQ, Question, ReadingText, ShortQ } from './types';

const LETTERS = ['A', 'B', 'C', 'D'];

/** Words that mix Cyrillic and Latin letters (e.g. a Latin "o" inside a Russian word). */
export function mixedScriptWords(s: string): string[] {
  return (s.match(/[\p{L}́]+/gu) ?? []).filter((w) => /[а-яё]/i.test(w) && /[a-z]/i.test(w));
}

function texts(q: Question): string[] {
  const out = [q.explanation, q.rule ?? ''];
  if (q.kind === 'choice') out.push(q.stem, q.text ?? '', ...q.options.flatMap((o) => [o.text, o.why ?? '']));
  if (q.kind === 'match') out.push(q.stem, ...q.items.flatMap((i) => [i.text, i.explanation]), ...q.options.map((o) => o.text));
  if (q.kind === 'short') out.push(q.stem, q.text ?? '', ...q.parts.flatMap((p) => [p.prompt, p.answer, ...p.accept]));
  return out;
}

function checkQuestion(q: Question): string[] {
  const p: string[] = [];
  if (!/^q-[a-z0-9-]+$/.test(q.id)) p.push(`${q.id}: id must match q-[a-z0-9-]+`);
  if (!MODULE_BY_ID[q.topic]) p.push(`${q.id}: unknown topic ${q.topic}`);
  if (q.explanation.trim().length < 40) p.push(`${q.id}: explanation too short`);
  if (!q.sourceIds.length) p.push(`${q.id}: no sources`);
  for (const s of q.sourceIds) if (!SOURCE_BY_ID[s]) p.push(`${q.id}: unknown source ${s}`);
  if (q.status === 'expert_reviewed') p.push(`${q.id}: no expert review has taken place`);
  if (q.kind === 'choice') p.push(...checkChoice(q));
  if (q.kind === 'match') p.push(...checkMatch(q));
  if (q.kind === 'short') p.push(...checkShort(q));
  const mixed = texts(q).flatMap(mixedScriptWords);
  if (mixed.length) p.push(`${q.id}: mixed Cyrillic/Latin words: ${mixed.join(', ')}`);
  return p;
}

function checkChoice(q: ChoiceQ): string[] {
  const p: string[] = [];
  if (q.options.map((o) => o.id).join('') !== 'ABCD') p.push(`${q.id}: options must be exactly A, B, C, D`);
  if (!LETTERS.includes(q.answer)) p.push(`${q.id}: answer ${q.answer} not in A–D`);
  if (new Set(q.options.map((o) => o.text.trim().toLowerCase())).size !== q.options.length) p.push(`${q.id}: duplicate option texts`);
  for (const o of q.options) {
    if (!o.text.trim()) p.push(`${q.id}: empty option ${o.id}`);
    if (!o.why || o.why.trim().length < 10) p.push(`${q.id}: option ${o.id} lacks an explanation (why)`);
  }
  if (q.highlight) for (const h of q.highlight) if (!(q.text ?? q.stem).includes(h)) p.push(`${q.id}: highlight "${h}" not found in text`);
  return p;
}

function checkMatch(q: MatchQ): string[] {
  const p: string[] = [];
  if (q.items.length !== 3) p.push(`${q.id}: matching must have 3 items`);
  if (q.options.map((o) => o.id).join('') !== 'ABCDEF') p.push(`${q.id}: matching options must be A–F`);
  const ans = q.items.map((i) => i.answer);
  if (new Set(ans).size !== ans.length) p.push(`${q.id}: matching answers must be distinct`);
  for (const i of q.items) {
    if (!q.options.some((o) => o.id === i.answer)) p.push(`${q.id}: item ${i.id} answer not in options`);
    if (i.explanation.trim().length < 20) p.push(`${q.id}: item ${i.id} explanation too short`);
  }
  return p;
}

function checkShort(q: ShortQ): string[] {
  const p: string[] = [];
  if (q.parts.length < 1 || q.parts.length > 2) p.push(`${q.id}: 1 or 2 parts`);
  if (q.parts.length === 2 && (q.parts[0].label !== 'a' || q.parts[1].label !== 'b')) p.push(`${q.id}: parts must be labelled a and b`);
  for (const part of q.parts) if (!part.answer.trim()) p.push(`${q.id}: empty answer`);
  if (q.highlight) for (const h of q.highlight) if (!(q.text ?? q.stem).includes(h)) p.push(`${q.id}: highlight "${h}" not found`);
  return p;
}

function checkReading(r: ReadingText): string[] {
  const p: string[] = [];
  if (r.questions.length !== 5) p.push(`${r.id}: reading set must have exactly 5 questions`);
  if (r.body.join(' ').split(/\s+/).length < 80) p.push(`${r.id}: text too short`);
  if (!r.attribution.trim()) p.push(`${r.id}: missing attribution`);
  for (const s of r.sourceIds) if (!SOURCE_BY_ID[s]) p.push(`${r.id}: unknown source ${s}`);
  for (const q of r.questions) {
    p.push(...checkQuestion(q));
    if (q.spec !== '3.1') p.push(`${q.id}: reading questions use spec 3.1`);
  }
  const mixed = r.body.flatMap(mixedScriptWords);
  if (mixed.length) p.push(`${r.id}: mixed-script words: ${mixed.join(', ')}`);
  return p;
}

/** Character trigrams for near-duplicate detection. */
function grams(s: string): Set<string> {
  const t = s.toLowerCase().replace(/[^а-яёa-z0-9]+/g, ' ').trim();
  const g = new Set<string>();
  for (let i = 0; i < t.length - 2; i++) g.add(t.slice(i, i + 3));
  return g;
}
function jaccard(a: Set<string>, b: Set<string>) {
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n / (a.size + b.size - n || 1);
}
function signature(q: Question): string {
  if (q.kind === 'choice') return `${q.stem} ${q.text ?? ''} ${q.options.map((o) => o.text).sort().join(' ')}`;
  if (q.kind === 'match') return `${q.stem} ${q.items.map((i) => i.text).join(' ')}`;
  return `${q.stem} ${q.text ?? ''} ${q.parts.map((p) => p.prompt).join(' ')}`;
}

describe('ids', () => {
  it('every question id is unique across the whole app', () => {
    const ids = allQuestions().map((q) => q.id);
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    expect(dup).toEqual([]);
  });
  it('every content id is unique within its collection', () => {
    for (const list of [LESSONS, READING, FLASHCARDS, MOCKS, PROMPTS, MODEL_ESSAYS, AUTHORS, WORKS, LIBRARY] as { id: string }[][]) {
      const ids = list.map((x) => x.id);
      expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
    }
  });
});

describe('lessons meet the lesson standard', () => {
  it('there is content', () => expect(LESSONS.length).toBeGreaterThan(0));
  for (const l of LESSONS) {
    it(l.id, () => {
      const p: string[] = [];
      if (!/^l-[a-z0-9-]+$/.test(l.id)) p.push('id must match l-[a-z0-9-]+');
      const m = MODULE_BY_ID[l.module];
      if (!m) p.push(`unknown module ${l.module}`);
      else if (m.academy !== l.academy) p.push('module/academy mismatch');
      if (l.intro.trim().length < 120) p.push('intro too short');
      if (l.objectives.length < 2) p.push('objectives < 2');
      if (l.prerequisites.length < 1) p.push('no prerequisites');
      if (l.terms.length < 1) p.push('no terms');
      if (l.theory.length < 1) p.push('no theory');
      const theoryWords = l.theory.flatMap((t) => [...t.paragraphs, ...(t.rules ?? []), ...(t.exceptions ?? [])]).join(' ').split(/\s+/).length;
      if (theoryWords < 250) p.push(`theory too thin (${theoryWords} words)`);
      if (l.examples.length < 3) p.push('examples < 3');
      for (const e of l.examples) if (e.steps.length < 2 || !e.answer.trim()) p.push('example lacks steps/answer');
      if (l.mistakes.length < 1) p.push('no typical mistakes');
      if (l.apply.trim().length < 40) p.push('apply too short');
      if (l.exam.trim().length < 40) p.push('exam relevance too short');
      if (!l.exercise.task.trim() || !l.exercise.answer.trim()) p.push('exercise incomplete');
      if (l.check.length < 5) p.push('check questions < 5');
      if (l.summary.length < 3) p.push('summary < 3 points');
      if (!l.sourceIds.length) p.push('no sources');
      for (const s of l.sourceIds) if (!SOURCE_BY_ID[s]) p.push(`unknown source ${s}`);
      for (const r of l.requires ?? []) if (!LESSONS.some((x) => x.id === r)) p.push(`unknown prerequisite ${r}`);
      for (const q of l.check) {
        p.push(...checkQuestion(q));
        if (q.lessonId && q.lessonId !== l.id) p.push(`${q.id}: lessonId points elsewhere`);
      }
      const all = [l.intro, ...l.objectives, ...l.prerequisites, ...l.terms.flatMap((t) => [t.term, t.def]), ...l.theory.flatMap((t) => [t.heading, ...t.paragraphs, ...(t.rules ?? []), ...(t.exceptions ?? []), ...(t.table ? [...t.table.head, ...t.table.rows.flat()] : [])]), ...l.examples.flatMap((e) => [e.task, ...e.steps, e.answer]), ...l.mistakes.flatMap((m) => [m.wrong, m.right, m.why]), l.apply, l.exam, l.exercise.task, l.exercise.answer, ...l.summary, l.memory ?? ''];
      const mixed = all.flatMap(mixedScriptWords);
      if (mixed.length) p.push(`mixed-script words: ${mixed.join(', ')}`);
      for (const t of l.theory) if (t.table) for (const row of t.table.rows) if (row.length !== t.table.head.length) p.push(`table row width mismatch in "${t.heading}"`);
      expect(p).toEqual([]);
    });
  }
});

describe('question bank', () => {
  it('every standalone question is valid', () => {
    expect(BANK.flatMap(checkQuestion)).toEqual([]);
  });
  it('no exact duplicates anywhere', () => {
    const sig = allQuestions().map((q) => signature(q).toLowerCase().replace(/\s+/g, ' ').trim());
    const dup = sig.filter((x, i) => sig.indexOf(x) !== i);
    expect(dup).toEqual([]);
  });
  it('no near-duplicates (trigram Jaccard ≥ 0.92) among standalone and mock items', () => {
    const qs = [...BANK, ...MOCKS.flatMap((m) => [...m.closed, m.match, ...m.open])];
    const g = qs.map((q) => grams(signature(q)));
    const pairs: string[] = [];
    for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) if (jaccard(g[i], g[j]) >= 0.92) pairs.push(`${qs[i].id} ~ ${qs[j].id}`);
    expect(pairs).toEqual([]);
  });
  it('lesson references exist', () => {
    const bad = allQuestions().filter((q) => q.lessonId && !LESSONS.some((l) => l.id === q.lessonId)).map((q) => q.id);
    expect(bad).toEqual([]);
  });
});

describe('reading sets', () => {
  it('are valid', () => expect(READING.flatMap(checkReading)).toEqual([]));
});

describe('mock exams follow the official variant structure', () => {
  for (const m of MOCKS) {
    it(m.id, () => {
      const p: string[] = [];
      if (m.closed.length !== 17) p.push('tasks 1–17: need 17');
      m.closed.forEach((q, i) => {
        const pos = POSITIONS[i];
        if (!pos.spec.includes(q.spec)) p.push(`task ${i + 1}: spec ${q.spec} not allowed (${pos.spec.join(',')})`);
        p.push(...checkQuestion(q));
      });
      if (m.reading.length !== 3) p.push('need 3 reading texts');
      if (m.reading.map((r) => r.kind).join(',') !== 'info,prose,poetry') p.push('reading texts must be info, prose, poetry');
      m.reading.forEach((r) => p.push(...checkReading(r)));
      p.push(...checkQuestion(m.match));
      if (m.open.length !== 9) p.push('tasks 36–44: need 9');
      m.open.forEach((q, i) => {
        const pos = POSITIONS[35 + i];
        if (q.parts.length !== pos.parts) p.push(`task ${36 + i}: expected ${pos.parts} part(s)`);
        p.push(...checkQuestion(q));
      });
      if (!m.essay.questions.length) p.push('essay prompt without guiding questions');
      const total = m.closed.length + m.reading.reduce((s, r) => s + r.questions.length, 0) + m.match.items.length + m.open.length + 1;
      if (total !== SPEC.totalTasks) p.push(`total ${total} != ${SPEC.totalTasks}`);
      expect(p).toEqual([]);
    });
  }
  it('mock exams share no reading text and no essay prompt', () => {
    const r = MOCKS.flatMap((m) => m.reading.map((x) => x.id));
    expect(r.filter((x, i) => r.indexOf(x) !== i)).toEqual([]);
    const e = MOCKS.map((m) => m.essay.id);
    expect(e.filter((x, i) => e.indexOf(x) !== i)).toEqual([]);
  });
  it('mock texts and prompts are not reused in practice sets or the prompt list (a mock must be unseen)', () => {
    const key = (t: ReadingText) => t.body.join(' ').replace(/[^а-яё]/gi, '').toLowerCase().slice(0, 120);
    const practice = new Map(READING.map((t) => [key(t), t.id]));
    const clash: string[] = [];
    for (const m of MOCKS) for (const t of m.reading) if (practice.has(key(t))) clash.push(`${t.id} = ${practice.get(key(t))}`);
    const titles = new Set(PROMPTS.map((p) => p.title.toLowerCase()));
    for (const m of MOCKS) if (titles.has(m.essay.title.toLowerCase())) clash.push(`${m.essay.id}: prompt title reused`);
    expect(clash).toEqual([]);
  });
});

describe('essays', () => {
  it('prompts have guiding questions', () => {
    for (const p of PROMPTS) expect(p.questions.length, p.id).toBeGreaterThanOrEqual(2);
  });
  for (const e of MODEL_ESSAYS) {
    it(e.id, () => {
      const p: string[] = [];
      if (!PROMPT_BY_ID[e.promptId] && !MOCKS.some((m) => m.essay.id === e.promptId)) p.push('unknown prompt');
      const crit = e.annotations.map((a) => a.criterion).sort((a, b) => a - b).join(',');
      if (crit !== '1,2,3,4,5,6,7,8,9,10,11,12') p.push('annotations must cover criteria 1–12 once each');
      const words = e.paragraphs.join(' ').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
      if (e.quality === 'strong' && (words < SPEC.essay.words[0] || words > SPEC.essay.words[1])) p.push(`strong essay must have 200–250 words (has ${words})`);
      if (e.quality === 'strong' && e.paragraphs.length !== 4) p.push('strong essay: introduction, two body paragraphs, conclusion');
      if (!e.improve.length) p.push('no improvement advice');
      const mixed = e.paragraphs.flatMap(mixedScriptWords);
      if (mixed.length) p.push(`mixed-script: ${mixed.join(', ')}`);
      expect(p).toEqual([]);
    });
  }
});

describe('flashcards, literature, library', () => {
  it('flashcards are complete', () => {
    const bad = FLASHCARDS.filter((f) => !f.front.trim() || !f.back.trim() || !f.sourceIds.length || f.sourceIds.some((s) => !SOURCE_BY_ID[s]) || [f.front, f.back].flatMap(mixedScriptWords).length > 0).map((f) => f.id);
    expect(bad).toEqual([]);
  });
  it('authors and works reference each other', () => {
    const p: string[] = [];
    for (const a of AUTHORS) for (const w of a.works) if (!WORK_BY_ID[w]) p.push(`${a.id}: unknown work ${w}`);
    for (const w of WORKS) {
      if (!AUTHOR_BY_ID[w.authorId]) p.push(`${w.id}: unknown author`);
      for (const s of w.sourceIds) if (!SOURCE_BY_ID[s]) p.push(`${w.id}: unknown source ${s}`);
    }
    for (const a of AUTHORS) for (const s of a.sourceIds) if (!SOURCE_BY_ID[s]) p.push(`${a.id}: unknown source ${s}`);
    expect(p).toEqual([]);
  });
  it('library entries name their source and rights', () => {
    for (const t of LIBRARY) {
      expect(t.source, t.id).toMatch(/^https:\/\//);
      expect(t.rights.length, t.id).toBeGreaterThan(10);
      expect(AUTHOR_BY_ID[t.authorId], t.id).toBeTruthy();
    }
  });
});
