import { describe, expect, it } from 'vitest';
import {
  addDays, buildReport, checkPart, countWords, dailyPlan, daysBetween, essayChecklist, essayStats, examTasks,
  formatClock, grade, internalStage, isAnswered, isDue, normalizeAnswer, readiness, remainingMs, reviewCard, streak, updateStat,
} from './engine';
import type { ChoiceQ, MatchQ, ShortQ } from '../content/types';
import { MOCKS } from '../content/index';

const choice = { id: 'q1', kind: 'choice', spec: '1.1', topic: 't', difficulty: 1, status: 'auto_checked', sourceIds: [], stem: 's', options: [], answer: 'B', explanation: '' } as unknown as ChoiceQ;
const match = { id: 'q2', kind: 'match', spec: '2.1', topic: 't', items: [{ id: '1', text: '', answer: 'A' }, { id: '2', text: '', answer: 'C' }, { id: '3', text: '', answer: 'F' }], options: [] } as unknown as MatchQ;
const short = { id: 'q3', kind: 'short', spec: '1.5', topic: 't', parts: [{ label: 'а', prompt: '', answer: 'причастие', accept: [] }, { label: 'б', prompt: '', answer: 'ёлка', accept: ['ель'] }] } as unknown as ShortQ;

describe('answer normalization', () => {
  it('ignores case, spaces, quotes, final punctuation and stress marks', () => {
    expect(normalizeAnswer('  «Причастие». ')).toBe('причастие');
    expect(normalizeAnswer('зво́нит')).toBe('звонит');
    expect(normalizeAnswer('что  то — там')).toBe('что то-там');
  });
  it('never substitutes letters', () => {
    expect(normalizeAnswer('пречастие')).toBe('пречастие');
  });
  it('accepts е for ё by default, not the reverse, and respects yoStrict', () => {
    expect(checkPart({ prompt: '', answer: 'ёлка', accept: [] }, 'елка')).toBe(true);
    expect(checkPart({ prompt: '', answer: 'елка', accept: [] }, 'ёлка')).toBe(false);
    expect(checkPart({ prompt: '', answer: 'всё', accept: [], yoStrict: true }, 'все')).toBe(false);
    expect(checkPart({ prompt: '', answer: 'всё', accept: [], yoStrict: true }, 'всё')).toBe(true);
  });
  it('rejects empty answers and accepts listed variants', () => {
    expect(checkPart({ prompt: '', answer: 'ёлка', accept: ['ель'] }, '   ')).toBe(false);
    expect(checkPart({ prompt: '', answer: 'ёлка', accept: ['ель'] }, 'Ель')).toBe(true);
  });
});

describe('grading', () => {
  it('grades choice, match (per item) and short (per part)', () => {
    expect(grade(choice, { kind: 'choice', value: 'B' })).toEqual({ correct: 1, total: 1 });
    expect(grade(choice, { kind: 'choice', value: 'A' }).correct).toBe(0);
    expect(grade(match, { kind: 'match', value: { 1: 'A', 2: 'B', 3: 'F' } })).toEqual({ correct: 2, total: 3 });
    expect(grade(short, { kind: 'short', value: ['Причастие', 'елка'] })).toEqual({ correct: 2, total: 2, perPart: [true, true] });
    expect(grade(short, undefined).correct).toBe(0);
  });
  it('detects answered state', () => {
    expect(isAnswered(match, { kind: 'match', value: { 1: 'A', 2: 'B' } })).toBe(false);
    expect(isAnswered(short, { kind: 'short', value: ['', ' x'] })).toBe(true);
    expect(isAnswered(choice, undefined)).toBe(false);
  });
});

describe('mock exam layout and report', () => {
  for (const m of MOCKS) {
    it(`${m.id}: covers tasks 1–44 exactly once`, () => {
      const nums = examTasks(m).flatMap((t) => t.numbers).sort((a, b) => a - b);
      expect(nums).toEqual(Array.from({ length: 44 }, (_, i) => i + 1));
    });
    it(`${m.id}: a perfect answer sheet scores 100 %, an empty one 0 %`, () => {
      const tasks = examTasks(m);
      const perfect: Record<string, never> = {} as never;
      const ans: Record<string, unknown> = perfect;
      for (const t of tasks) {
        const q = t.q;
        if (q.kind === 'choice') ans[q.id] = { kind: 'choice', value: q.answer };
        else if (q.kind === 'match') ans[q.id] = { kind: 'match', value: Object.fromEntries(q.items.map((i) => [i.id, i.answer])) };
        else ans[q.id] = { kind: 'short', value: q.parts.map((p) => p.answer) };
      }
      const full = buildReport(tasks, ans as never);
      expect(full.percent).toBe(100);
      expect(full.unanswered).toBe(0);
      const empty = buildReport(tasks, {});
      expect(empty.correct).toBe(0);
      expect(empty.unanswered).toBe(tasks.length);
      expect(Object.keys(full.byFormat).sort()).toEqual(['З-1', 'З-2', 'О-1']);
    });
  }
});

describe('timer', () => {
  it('counts down from an absolute deadline and never goes negative', () => {
    expect(remainingMs(10_000, 4_000)).toBe(6_000);
    expect(remainingMs(10_000, 20_000)).toBe(0);
    expect(formatClock(3 * 3600 * 1000)).toBe('3:00:00');
    expect(formatClock(61_000)).toBe('01:01');
    expect(formatClock(500)).toBe('00:01');
  });
});

describe('dates and SRS', () => {
  it('does date arithmetic across months', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-02-27', '2026-03-01')).toBe(2);
  });
  it('promotes on correct, resets on wrong, does not promote when crammed', () => {
    let c = reviewCard(undefined, 'k', true, '2026-01-01');
    expect(c.box).toBe(1);
    expect(c.due).toBe('2026-01-02');
    const crammed = reviewCard(c, 'k', true, '2026-01-01');
    expect(crammed.box).toBe(1);
    c = reviewCard(c, 'k', true, '2026-01-02');
    expect(c.box).toBe(2);
    expect(isDue(c, '2026-01-04')).toBe(false);
    expect(isDue(c, '2026-01-05')).toBe(true);
    c = reviewCard(c, 'k', false, '2026-01-05');
    expect(c.box).toBe(0);
    expect(c.lapses).toBe(1);
  });
  it('counts the streak including yesterday', () => {
    expect(streak(['2026-01-01', '2026-01-02', '2026-01-03'], '2026-01-04')).toBe(3);
    expect(streak(['2026-01-01'], '2026-01-04')).toBe(0);
  });
});

describe('readiness (internal)', () => {
  it('is 0 with no data and never reaches a stage below 50 % coverage', () => {
    expect(readiness({})).toEqual({ value: 0, coverage: 0 });
    let s = updateStat(undefined, true, 'd');
    for (let i = 0; i < 5; i++) s = updateStat(s, true, 'd');
    const r = readiness({ '3.1': s });
    expect(r.coverage).toBeLessThan(50);
    expect(internalStage(r.value, r.coverage)).toBe('F');
  });
});

describe('daily plan', () => {
  it('fits the time budget and puts reviews first', () => {
    const p = dailyPlan({ minutes: 45, due: 12, nextLesson: 'l-x', weakest: '1.3', weekday: 1 });
    expect(p[0].kind).toBe('review');
    expect(p.reduce((s, x) => s + x.minutes, 0)).toBeLessThanOrEqual(45);
    expect(p.every((x) => x.minutes >= 5)).toBe(true);
  });
});

describe('essay statistics (deterministic)', () => {
  const para = (n: number) => Array.from({ length: n }, (_, i) => `Это предложение номер ${i + 1} о чтении.`).join(' ');
  it('counts words, paragraphs and sentences', () => {
    const text = [para(2), para(5), para(5), para(2)].join('\n\n');
    const s = essayStats(text);
    expect(s.paragraphs).toBe(4);
    expect(s.perParagraph).toEqual([2, 5, 5, 2]);
    expect(s.words).toBe(14 * 6);
    expect(s.latin).toBe(false);
    const ck = Object.fromEntries(essayChecklist(s).map((c) => [c.id, c.ok]));
    expect(ck.paras && ck.intro && ck.body && ck.concl).toBe(true);
    expect(ck.words).toBe(false);
  });
  it('counts hyphenated words once and ignores dashes', () => {
    expect(countWords('Кто-то пришёл — и ушёл.')).toBe(4);
  });
  it('flags Latin letters and repetitions', () => {
    const s = essayStats('книга книга книга book');
    expect(s.latin).toBe(true);
    expect(s.repeated[0]).toEqual({ word: 'книга', count: 3 });
  });
});
