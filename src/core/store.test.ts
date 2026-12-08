import { describe, expect, it } from 'vitest';
import { APP_ID, SCHEMA, applyAnswer, initialState, migrate, newer, parseBackup } from './store';

const ans = (correct: boolean) => ({ qid: 'q-x', spec: '1.3', topic: 'lang.orth', kind: 'choice', correct, ms: 1000 });

describe('migration', () => {
  it('fills defaults for empty or partial data and keeps known fields', () => {
    expect(migrate(null)).toEqual(initialState());
    const m = migrate({ xp: 42, settings: { theme: 'dark', reader: { size: 22 } }, profile: { goal: 'A' } });
    expect(m.v).toBe(SCHEMA);
    expect(m.xp).toBe(42);
    expect(m.settings.theme).toBe('dark');
    expect(m.settings.reader.size).toBe(22);
    expect(m.settings.reader.leading).toBe(initialState().settings.reader.leading);
    expect(m.profile.goal).toBe('A');
    expect(m.profile.minutes).toBe(initialState().profile.minutes);
    expect(m.attempts).toEqual([]);
  });
});

describe('recording answers', () => {
  it('updates stats, log and activity; a mistake enters review', () => {
    let s = applyAnswer(initialState(), ans(false), '2026-01-01');
    expect(s.stats['1.3'].attempts).toBe(1);
    expect(s.mistakes['q-x'].count).toBe(1);
    expect(s.srs['q:q-x'].box).toBe(0);
    expect(s.activeDays).toEqual(['2026-01-01']);
    s = applyAnswer(s, ans(true), '2026-01-02');
    expect(s.stats['1.3'].correct).toBe(1);
    expect(s.srs['q:q-x'].box).toBe(1);
    expect(s.log).toHaveLength(2);
  });
  it('does not put correctly answered new items into review', () => {
    const s = applyAnswer(initialState(), ans(true), '2026-01-01');
    expect(s.srs['q:q-x']).toBeUndefined();
  });
  it('resolves a mistake once the card is mastered', () => {
    let s = applyAnswer(initialState(), ans(false), '2026-01-01');
    for (const d of ['2026-01-02', '2026-01-03', '2026-01-06']) s = applyAnswer(s, ans(true), d);
    expect(s.srs['q:q-x'].box).toBe(3);
    expect(s.mistakes['q-x'].resolved).toBe(true);
  });
  it('gives no XP for exam answers', () => {
    expect(applyAnswer(initialState(), { ...ans(true), fromExam: true }, 'd').xp).toBe(0);
  });
});

describe('backups', () => {
  it('accepts only own backups of a known schema', () => {
    const st = { ...initialState(), xp: 7 };
    expect(parseBackup(JSON.stringify({ app: APP_ID, schema: SCHEMA, state: st }))?.xp).toBe(7);
    expect(parseBackup(JSON.stringify({ app: 'milliy-aplus-primary', schema: 1, state: st }))).toBeNull();
    expect(parseBackup(JSON.stringify({ app: APP_ID, schema: SCHEMA + 1, state: st }))).toBeNull();
    expect(parseBackup('not json')).toBeNull();
  });
  it('picks the copy with more recorded work', () => {
    const a = initialState();
    const b = applyAnswer(initialState(), ans(true), 'd');
    expect(newer(a, b)).toBe(b);
    expect(newer(null, a)).toBe(a);
    expect(newer(b, null)).toBe(b);
  });
});
