import { BookOpen, BookMarked, ClipboardCheck, FlaskConical, Layers, PenLine, Repeat, Search, Sparkles, Flame, Info } from 'lucide-react';
import { dailyPlan, daysBetween, internalStage, readiness, streak } from '../core/engine';
import { today, useStore } from '../core/store';
import { t } from '../i18n';
import { Card, Logo, Ring, Screen, SectionTitle, Wordmark, navigate } from '../ui/kit';
import { dueKeys, nextLesson, weakestSpec } from '../ui/logic';
import { SPEC_CODES } from '../content/spec';

const PLAN_LABEL = { review: t('planReview'), lesson: t('planLesson'), practice: t('planPractice'), reading: t('planReading'), essay: t('planEssay'), exam: t('planExam') };
const PLAN_ICON = { review: Repeat, lesson: BookOpen, practice: Sparkles, reading: BookMarked, essay: PenLine, exam: ClipboardCheck };

export function Home() {
  const s = useStore((x) => x);
  const d = today();
  const rd = readiness(s.stats);
  const due = dueKeys(s, d).length;
  const next = nextLesson(s);
  const weak = weakestSpec(s);
  const toExam = s.profile.examDate ? daysBetween(d, s.profile.examDate) : null;
  const plan = dailyPlan({ minutes: s.profile.minutes, due, nextLesson: next?.id, weakest: weak, weekday: new Date().getDay(), daysToExam: toExam });
  const href = (k: string, ref?: string) => (k === 'review' ? 'review' : k === 'lesson' ? `lesson/${ref}` : k === 'practice' ? `train/spec/${ref}` : k === 'reading' ? 'practice' : k === 'essay' ? 'essay' : 'exams');

  return (
    <Screen>
      <div className="flex items-center gap-2.5 pt-4 md:hidden"><Logo size={34} /><Wordmark /></div>
      <h1 className="mt-5 text-2xl font-bold">{t('greeting')}</h1>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
        {toExam != null && toExam >= 0 && <span>{t('daysToExam', { n: toExam })}</span>}
        <span className="inline-flex items-center gap-1"><Flame size={15} className="text-gold" aria-hidden="true" />{t('streakDays', { n: streak(s.activeDays, d) })}</span>
      </div>

      <Card className="mt-4">
        <div className="flex items-center gap-4">
          <Ring value={rd.value} label={t('readiness')} />
          <div className="min-w-0">
            <p className="font-semibold">{t('readiness')}</p>
            <p className="text-sm text-ink-soft">{t('coverage', { n: rd.coverage })} · {t('stage', { s: internalStage(rd.value, rd.coverage) === 'F' ? t('profStageBase') : internalStage(rd.value, rd.coverage) })}</p>
            <p className="mt-1.5 flex gap-1.5 text-xs text-ink-soft"><Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />{t('readinessNote')}</p>
          </div>
        </div>
      </Card>

      {next && (
        <Card className="mt-3" tone="brand" onClick={() => navigate(`lesson/${next.id}`)}>
          <p className="text-sm opacity-80">{t('continueLesson')}</p>
          <p className="mt-0.5 text-lg font-semibold">{next.title}</p>
          <p className="mt-1 text-sm opacity-80">{t('minutes', { n: next.minutes })}</p>
        </Card>
      )}

      <SectionTitle>{t('todayPlan')}</SectionTitle>
      <div className="grid gap-2">
        {plan.map((p, i) => {
          const Icon = PLAN_ICON[p.kind];
          return (
            <Card key={i} onClick={() => navigate(href(p.kind, p.ref))}>
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Icon size={20} aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{PLAN_LABEL[p.kind]}</p>
                  {p.kind === 'practice' && p.ref && <p className="truncate text-sm text-ink-soft">{SPEC_CODES[p.ref as keyof typeof SPEC_CODES]}</p>}
                  {p.kind === 'review' && <p className="text-sm text-ink-soft">{due}</p>}
                </div>
                <span className="text-sm text-ink-soft">{t('minutes', { n: p.minutes })}</span>
              </div>
            </Card>
          );
        })}
      </div>

      <SectionTitle>{t('tools')}</SectionTitle>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {[
          { icon: BookMarked, label: t('library'), to: 'library' },
          { icon: PenLine, label: t('essayStudio'), to: 'essay' },
          { icon: FlaskConical, label: t('lab'), to: 'lab' },
          { icon: Layers, label: t('flashcards'), to: 'cards' },
          { icon: Search, label: t('knowledge'), to: 'know' },
          { icon: ClipboardCheck, label: t('examInfo'), to: 'examinfo' },
        ].map((x) => (
          <Card key={x.to} onClick={() => navigate(x.to)} className="flex min-h-[5.5rem] flex-col justify-between">
            <x.icon size={22} className="text-brand" aria-hidden="true" />
            <span className="mt-2 font-medium">{x.label}</span>
          </Card>
        ))}
      </div>
    </Screen>
  );
}
