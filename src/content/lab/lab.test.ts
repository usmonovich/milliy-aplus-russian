import { describe, expect, it } from 'vitest';
import { COMMA_ITEMS, METER_ITEMS, NN_ITEMS, STRESS_WORDS } from './data';

const isVowel = (c: string) => 'аеёиоуыэюя'.includes(c.toLowerCase());
const STEP: Record<string, [number, number]> = { ямб: [2, 2], хорей: [2, 1], дактиль: [3, 1], амфибрахий: [3, 2], анапест: [3, 3] };

describe('lab data', () => {
  it('stress words have exactly one capital (stressed) vowel and no other capitals', () => {
    for (const { w } of STRESS_WORDS) {
      const caps = [...w].filter((c) => c !== c.toLowerCase());
      expect(caps, w).toHaveLength(1);
      expect('АЕИОУЫЭЮЯ'.includes(caps[0]), w).toBe(true);
    }
    expect(new Set(STRESS_WORDS.map((x) => x.w.toLowerCase())).size).toBe(STRESS_WORDS.length);
  });
  it('Н/НН items have exactly one gap', () => {
    for (const x of NN_ITEMS) expect(x.text.split('..').length, x.text).toBe(3 - 1);
  });
  it('comma items number places 1..n and answers refer to existing places', () => {
    for (const x of COMMA_ITEMS) {
      const nums = [...x.text.matchAll(/\((\d+)\)/g)].map((m) => Number(m[1]));
      expect(nums, x.text).toEqual(nums.map((_, i) => i + 1));
      for (const c of x.commas) expect(nums).toContain(c);
    }
  });
  it('metre items: syllables = vowels, stresses fall on strong positions of the metre', () => {
    for (const x of METER_ITEMS) {
      const syll = x.syl.split(/[\s-]+/).filter((s) => [...s].some(isVowel));
      const vowels = [...x.line].filter(isVowel).length;
      for (const s of x.syl.split(/[\s-]+/)) expect([...s].filter(isVowel).length, `${x.line}: «${s}»`).toBeLessThanOrEqual(1);
      expect(x.syl.replace(/[\s-]/g, ''), x.line).toBe(x.line.replace(/\s/g, ''));
      expect(syll.length, x.line).toBe(vowels);
      const [len, pos] = STEP[x.meter];
      for (const s of x.stressed) expect((s - pos) % len, `${x.line}: ${s}`).toBe(0);
      expect(Math.max(...x.stressed)).toBeLessThanOrEqual(vowels);
    }
  });
});
