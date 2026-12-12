import { useEffect, useState } from 'react';
import { BookMarked, CheckCircle2, Circle, Lightbulb, Star, Target, TriangleAlert } from 'lucide-react';
import { ACADEMIES, MODULES, MODULE_BY_ID } from '../content/curriculum';
import { LESSONS, LESSON_BY_ID } from '../content';
import { SOURCE_BY_ID } from '../content/sources';
import { finishLesson, setState, today, toggleFavorite, useStore } from '../core/store';
import { t, plural } from '../i18n';
import { Badge, Bar, Button, Card, Collapse, Empty, Screen, SectionTitle, navigate } from '../ui/kit';
import { Quiz, ResultCard } from '../ui/question';
import { lessonMastered, orderedLessons } from '../ui/logic';
import type { Lesson } from '../content/types';
import { MASTERY } from '../core/engine';

function progressOf(ids: string[], done: (id: string) => boolean) {
  return ids.length ? Math.round((ids.filter(done).length / ids.length) * 100) : 0;
}

export function AcademyHome() {
  const s = useStore((x) => x);
  return (
    <Screen title={t('navAcademy')}>
      <div className="grid gap-3">
        {ACADEMIES.map((a) => {
          const ls = LESSONS.filter((l) => l.academy === a.id);
          return (
            <Card key={a.id} onClick={() => navigate(`academy/${a.id}`)}>
              <p className="text-lg font-semibold">{a.title}</p>
              <p className="mt-0.5 text-sm text-ink-soft">{a.description}</p>
              <div className="mt-3 flex items-center gap-3">
                <Bar value={progressOf(ls.map((l) => l.id), (id) => lessonMastered(s, id))} tone="emerald" label={a.title} />
                <span className="shrink-0 text-sm text-ink-soft">{ls.length} {plural(ls.length, [t('lesson1'), t('lesson2'), t('lesson5')])}</span>
              </div>
            </Card>
          );
        })}
      </div>
      <SectionTitle>{t('library')}</SectionTitle>
      <Card onClick={() => navigate('library')}>
        <div className="flex items-center gap-3"><BookMarked className="text-brand" aria-hidden="true" /><div><p className="font-semibold">{t('libraryTitle')}</p><p className="text-sm text-ink-soft">{t('authors')}, {t('works').toLowerCase()}, {t('readingTexts')}</p></div></div>
      </Card>
    </Screen>
  );
}

export function AcademyScreen({ id }: { id: string }) {
  const s = useStore((x) => x);
  const a = ACADEMIES.find((x) => x.id === id);
  if (!a) return <Screen title="" back="academy"><Empty>—</Empty></Screen>;
  const mods = MODULES.filter((m) => m.academy === id);
  return (
    <Screen title={a.title} back="academy">
      <p className="mb-3 text-ink-soft">{a.description}</p>
      <div className="grid gap-2">
        {mods.map((m) => {
          const ls = LESSONS.filter((l) => l.module === m.id);
          return (
            <Card key={m.id} onClick={() => navigate(`module/${m.id}`)}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{m.title}</p>
                  <p className="text-sm text-ink-soft">{m.tasks}</p>
                </div>
                <Badge tone={ls.length ? 'brand' : 'neutral'}>{ls.length} {plural(ls.length, [t('lesson1'), t('lesson2'), t('lesson5')])}</Badge>
              </div>
              {ls.length > 0 && <div className="mt-3"><Bar value={progressOf(ls.map((l) => l.id), (x) => lessonMastered(s, x))} tone="emerald" label={m.title} /></div>}
            </Card>
          );
        })}
      </div>
    </Screen>
  );
}

export function ModuleScreen({ id }: { id: string }) {
  const s = useStore((x) => x);
  const m = MODULE_BY_ID[id];
  const ls = orderedLessons().filter((l) => l.module === id);
  return (
    <Screen title={m?.title ?? ''} back={m ? `academy/${m.academy}` : 'academy'}>
      {ls.length === 0 ? <Empty>{t('moduleEmpty')}</Empty> : (
        <ol className="grid gap-2">
          {ls.map((l, i) => {
            const best = s.lessons[l.id]?.best;
            const done = (best ?? 0) >= MASTERY;
            return (
              <li key={l.id}>
                <Card onClick={() => navigate(`lesson/${l.id}`)}>
                  <div className="flex items-center gap-3">
                    {done ? <CheckCircle2 className="shrink-0 text-emerald" aria-label={t('mastered')} /> : <Circle className="shrink-0 text-line" aria-hidden="true" />}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{i + 1}. {l.title}</p>
                      <p className="text-sm text-ink-soft">{t('minutes', { n: l.minutes })}{best != null ? ` · ${Math.round(best * 100)}%` : ''}</p>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </Screen>
  );
}

function Para({ children }: { children: string }) {
  return <p className="mb-3 leading-relaxed">{children}</p>;
}

function LessonBody({ l }: { l: Lesson }) {
  const [shown, setShown] = useState(false);
  return (
    <article className="text-[1.02rem]">
      <Para>{l.intro}</Para>
      <Card className="mb-3">
        <p className="mb-1.5 flex items-center gap-2 font-semibold"><Target size={18} className="text-brand" aria-hidden="true" />{t('objectives')}</p>
        <ul className="list-disc space-y-1 pl-5">{l.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
        <p className="mb-1.5 mt-3 font-semibold">{t('prerequisites')}</p>
        <ul className="list-disc space-y-1 pl-5 text-ink-soft">{l.prerequisites.map((o, i) => <li key={i}>{o}</li>)}</ul>
      </Card>

      <SectionTitle>{t('terms')}</SectionTitle>
      <dl className="grid gap-2">
        {l.terms.map((x, i) => (
          <div key={i} className="rounded-xl border border-line bg-surface px-4 py-3"><dt className="font-semibold text-brand">{x.term}</dt><dd className="mt-0.5">{x.def}</dd></div>
        ))}
      </dl>

      <SectionTitle>{t('theory')}</SectionTitle>
      {l.theory.map((sec, i) => (
        <section key={i} className="mb-5">
          <h3 className="mb-2 text-lg font-semibold">{sec.heading}</h3>
          {sec.paragraphs.map((p, j) => <Para key={j}>{p}</Para>)}
          {sec.table && (
            <div tabIndex={0} role="region" aria-label={sec.heading} className="mb-3 overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[28rem] border-collapse text-sm">
                <thead className="bg-brand-soft"><tr>{sec.table.head.map((h, k) => <th key={k} scope="col" className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
                <tbody>{sec.table.rows.map((row, k) => <tr key={k} className="border-t border-line bg-surface">{row.map((c, m) => <td key={m} className="px-3 py-2 align-top">{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
          {sec.rules && (
            <div className="mb-3 rounded-xl border-l-4 border-emerald bg-emerald-soft px-4 py-3">
              <p className="mb-1 font-semibold">{t('rules')}</p>
              <ul className="list-disc space-y-1.5 pl-5">{sec.rules.map((r, k) => <li key={k}>{r}</li>)}</ul>
            </div>
          )}
          {sec.exceptions && (
            <div className="mb-3 rounded-xl border-l-4 border-gold bg-gold/10 px-4 py-3">
              <p className="mb-1 font-semibold">{t('exceptions')}</p>
              <ul className="list-disc space-y-1.5 pl-5">{sec.exceptions.map((r, k) => <li key={k}>{r}</li>)}</ul>
            </div>
          )}
        </section>
      ))}

      <SectionTitle>{t('examples')}</SectionTitle>
      <div className="grid gap-3">
        {l.examples.map((e, i) => (
          <Card key={i}>
            <p className="text-sm font-semibold text-brand">{t('example', { n: i + 1 })}</p>
            <p className="mt-1 font-medium">{e.task}</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">{e.steps.map((st, k) => <li key={k}>{st}</li>)}</ol>
            <p className="mt-2 rounded-lg bg-emerald-soft px-3 py-2"><b>{t('answer')}:</b> {e.answer}</p>
          </Card>
        ))}
      </div>

      <SectionTitle>{t('mistakes')}</SectionTitle>
      <div className="grid gap-2">
        {l.mistakes.map((m, i) => (
          <Card key={i}>
            <p className="flex gap-2"><TriangleAlert size={18} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" /><span><s className="text-ink-soft">{m.wrong}</s></span></p>
            <p className="mt-1.5 pl-6"><b className="text-emerald">→</b> {m.right}</p>
            <p className="mt-1 pl-6 text-sm text-ink-soft">{m.why}</p>
          </Card>
        ))}
      </div>

      <SectionTitle>{t('apply')}</SectionTitle>
      <Para>{l.apply}</Para>
      <SectionTitle>{t('examRelevance')}</SectionTitle>
      <Card tone="gold"><p>{l.exam}</p></Card>

      <SectionTitle>{t('exercise')}</SectionTitle>
      <Card>
        <p>{l.exercise.task}</p>
        <Button variant="ghost" className="mt-2 -ml-3" onClick={() => setShown(!shown)}>{shown ? t('hideAnswer') : t('showAnswer')}</Button>
        {shown && <p className="mt-1 rounded-lg bg-emerald-soft px-3 py-2">{l.exercise.answer}</p>}
      </Card>

      <SectionTitle>{t('summary')}</SectionTitle>
      <ul className="list-disc space-y-1.5 pl-5">{l.summary.map((x, i) => <li key={i}>{x}</li>)}</ul>
      {l.memory && <Card className="mt-3" tone="emerald"><p className="flex gap-2"><Lightbulb size={18} className="mt-0.5 shrink-0" aria-hidden="true" /><span><b>{t('memory')}:</b> {l.memory}</span></p></Card>}

      <div className="mt-6">
        <Collapse title={t('sources')}>
          <ul className="space-y-1 text-sm">
            {l.sourceIds.map((id) => { const src = SOURCE_BY_ID[id]; return <li key={id}>{src?.title}{src?.org ? ` — ${src.org}` : ''}</li>; })}
          </ul>
        </Collapse>
      </div>
    </article>
  );
}

export function LessonScreen({ id }: { id: string }) {
  const l = LESSON_BY_ID[id];
  const fav = useStore((s) => s.favorites.includes(id));
  const [mode, setMode] = useState<'read' | 'check' | 'done'>('read');
  const [res, setRes] = useState({ c: 0, n: 0 });
  useEffect(() => {
    // remember that the lesson was opened (for "continue" and statistics)
    setState((s) => (s.lessons[id]?.opened ? s : { ...s, lessons: { ...s.lessons, [id]: { ...s.lessons[id], best: s.lessons[id]?.best ?? 0, opened: today() } } }));
  }, [id]);
  if (!l) return <Screen title="" back="academy"><Empty>{t('lessonNotFound')}</Empty></Screen>;
  const mod = MODULE_BY_ID[l.module];
  const list = orderedLessons();
  const next = list[list.findIndex((x) => x.id === id) + 1];
  return (
    <Screen title={l.title} back={`module/${l.module}`}
      right={<button type="button" onClick={() => toggleFavorite(id)} aria-pressed={fav} aria-label={fav ? t('unfavorite') : t('favorite')} className="grid h-11 w-11 place-items-center rounded-full hover:bg-surface"><Star size={20} className={fav ? 'fill-gold text-gold' : ''} /></button>}>
      <div className="mb-3 flex flex-wrap gap-2 text-sm">
        <Badge>{mod?.title}</Badge><Badge tone="neutral">{t('minutes', { n: l.minutes })}</Badge><Badge tone="neutral">{t('stageShort', { s: l.stage === 'F' ? t('profStageBase') : l.stage })}</Badge>
      </div>
      {mode === 'read' && (
        <>
          <LessonBody l={l} />
          <div className="action-bar"><Button full onClick={() => { setMode('check'); window.scrollTo(0, 0); }}>{t('checkStart', { n: l.check.length })}</Button></div>
        </>
      )}
      {mode === 'check' && (
        <Quiz questions={l.check} intro={<h2 className="mb-3 text-lg font-semibold">{t('checkTitle')}</h2>}
          onFinish={(c, n) => { finishLesson(id, c / n); setRes({ c, n }); setMode('done'); window.scrollTo(0, 0); }} />
      )}
      {mode === 'done' && (
        <div className="pt-4">
          <ResultCard correct={res.c} total={res.n}>
            <p className="mt-3 font-semibold">{res.c / res.n >= MASTERY ? `🎉 ${t('lessonDone')}` : t('lessonRetry')}</p>
          </ResultCard>
          <div className="mt-4 grid gap-2">
            {next && res.c / res.n >= MASTERY && <Button full onClick={() => navigate(`lesson/${next.id}`)}>{t('next')}: {next.title}</Button>}
            <Button full variant="secondary" onClick={() => { setMode('read'); window.scrollTo(0, 0); }}>{t('again')}</Button>
          </div>
        </div>
      )}
    </Screen>
  );
}
