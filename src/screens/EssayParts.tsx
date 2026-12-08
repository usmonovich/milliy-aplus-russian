import { BAND_POINTS, ESSAY_RUBRIC } from '../content/spec';
import { t } from '../i18n';

/** Self-assessment against the 12 official criteria (0–2 each). */
export function RubricSelf({ value, onChange }: { value?: number[]; onChange: (v: number[]) => void }) {
  const v = value ?? ESSAY_RUBRIC.map(() => -1);
  const total = v.filter((x) => x >= 0).reduce((a, b) => a + b, 0);
  return (
    <div>
      <p className="font-semibold">{t('essayRubric')}</p>
      <p className="text-sm text-ink-soft">Выберите для каждого критерия описание, которое точнее всего подходит к вашей работе. Это самооценка, а не официальная оценка.</p>
      <ol className="mt-3 grid gap-3">
        {ESSAY_RUBRIC.map((c, i) => (
          <li key={c.n} className="rounded-xl border border-line p-3">
            <p className="text-sm font-semibold">{c.n}. {c.group}</p>
            <div className="mt-2 grid gap-1.5" role="radiogroup" aria-label={`Критерий ${c.n}`}>
              {c.bands.map((b, j) => (
                <button key={j} type="button" role="radio" aria-checked={v[i] === BAND_POINTS[j]}
                  onClick={() => { const next = [...v]; next[i] = BAND_POINTS[j]; onChange(next); }}
                  className={`flex min-h-[2.75rem] gap-2 rounded-lg border-2 px-2.5 py-1.5 text-left text-sm ${v[i] === BAND_POINTS[j] ? 'border-brand bg-brand-soft' : 'border-line'}`}>
                  <b className="w-7 shrink-0">{BAND_POINTS[j]}</b><span>{b}</span>
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 font-semibold">{t('essayRubricTotal', { n: total })}</p>
    </div>
  );
}
