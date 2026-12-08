// UI localization. The interface is Russian-only for now; the dictionary shape
// lets another locale be added later as a parallel file without touching screens.
import { ru } from './ru';

export type Key = keyof typeof ru;
export type Dict = Record<Key, string>;

const DICTS: Record<string, Dict> = { ru };
let current: Dict = ru;

export function setLocale(code: string) {
  current = DICTS[code] ?? ru;
}

/** Translates a UI key; `{name}` placeholders are replaced from vars. */
export function t(key: Key, vars?: Record<string, string | number>): string {
  let s = current[key] ?? ru[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** Russian plural: plural(5, ['вопрос', 'вопроса', 'вопросов']) → «вопросов». */
export function plural(n: number, forms: [string, string, string]): string {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}
