import { useMemo, useState } from 'react';
import { AlertCircle, BookMarked, FlaskConical, Layers, PenLine, Repeat, Stethoscope, Zap } from 'lucide-react';
import { READING, questionById, practicePool } from '../content';
import { SPEC_CODES } from '../content/spec';
import type { Question, SpecCode } from '../content/types';
import { getState, setState, today, useStore } from '../core/store';
import { t, plural } from '../i18n';
import { Badge, Bar, Button, Card, Empty, Screen, SectionTitle, navigate } from '../ui/kit';
import { Quiz, ResultCard } from '../ui/question';
import { DIAGNOSTIC_PLAN, diagnosticSet, dueKeys, practiceFor } from '../ui/logic';

export function PracticeHome() {
  const s = useStore((x) => x);
  const d = today();
  const due = dueKeys(s, d).filter((k) => k.startsWith('q:')).length;
  const open = Object.values(s.mistakes).filter((m) => !m.resolved).length;
  const pool = practicePool();
  return (
    <Screen title={t('practiceTitle')}>
      <div className="grid grid-cols-2 gap-2">
        <Card onClick={() => navigate('train/quick')}><Zap className="text-brand" aria-hidden="true" /><p className="mt-2 font-semibold">{t('quickQuiz')}</p></Card>
        <Card onClick={() => navigate('review')}><Repeat className="text-brand" aria-hidden="true" /><p className="mt-2 font-semibold">{t('dueReview')}</p><p className="text-sm text-ink-soft">{due}</p></Card>
        <Card onClick={() => navigate('mistakes')}><AlertCircle className="text-danger" aria-hidden="true" /><p className="mt-2 font-semibold">{t('mistakesReview')}</p><p className="text-sm text-ink-soft">{open}</p></Card>
        <Card onClick={() => navigate('diagnostic')}><Stethoscope className="text-brand" aria-hidden="true" /><p className="mt-2 font-semibold">{t('diagnostic')}</p></Card>
        <Card onClick={() => navigate('cards')}><Layers className="text-brand" aria-hidden="true" /><p className="mt-2 font-semibold">{t('flashcards')}</p></Card>
        <Card onClick={() => navigate('lab')}><FlaskConical className="text-brand" aria-hidden="true" /><p className="mt-2 font-semibold">{t('lab')}</p></Card>
        <Card onClick={() => navigate('essay')} className="col-span-2"><PenLine className="text-brand" aria-hidden="true" /><p className="mt-2 font-semibold">{t('essayStudio')}</p><p className="text-sm text-ink-soft">Задание 45: темы, черновики, критерии, образцы</p></Card>
      </div>

      <SectionTitle>{t('bySection')}</SectionTitle>
      <div className="grid gap-2">
        {(Object.keys(SPEC_CODES) as SpecCode[]).map((code) => {
          const n = pool.filter((q) => q.spec === code).length;
          const st = s.stats[code];
          return (
            <Card key={code} onClick={n ? () => navigate(`train/spec/${code}`) : undefined}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0"><p className="font-medium">{SPEC_CODES[code]}</p><p className="text-sm text-ink-soft">{n} {plural(n, ['вопрос', 'вопроса', 'вопросов'])}</p></div>
                {st?.attempts ? <Badge tone={st.ewma >= 0.8 ? 'emerald' : st.ewma >= 0.5 ? 'gold' : 'danger'}>{Math.round(st.ewma * 100)}%</Badge> : <Badge tone="neutral">—</Badge>}
              </div>
            </Card>
          );
        })}
      </div>

      <SectionTitle>{t('readingSets')}</SectionTitle>
      {READING.length === 0 ? <Empty>—</Empty> : (
        <div className="grid gap-2">
          {READING.map((r) => (
            <Card key={r.id} onClick={() => navigate(`reading/${r.id}`)}>
              <div className="flex items-center gap-3"><BookMarked className="shrink-0 text-brand" aria-hidden="true" /><div className="min-w-0"><p className="font-medium">{r.title}</p><p className="text-sm text-ink-soft">{r.kind === 'info' ? 'Информационный текст' : r.kind === 'prose' ? 'Художественная проза' : 'Стихотворение'} · 5 вопросов</p></div></div>
            </Card>
          ))}
        </div>
      )}
    </Screen>
  );
}

function RunShell({ title, back, questions, empty }: { title: string; back: string; questions: Question[]; empty?: string }) {
  const [done, setDone] = useState<{ c: number; n: number } | null>(null);
  const [round, setRound] = useState(0);
  if (!questions.length) return <Screen title={title} back={back}><Empty>{empty ?? '—'}</Empty></Screen>;
  return (
    <Screen title={title} back={back}>
      {done ? (
        <div className="pt-2">
          <ResultCard correct={done.c} total={done.n} />
          <div className="mt-4 grid gap-2">
            <Button full onClick={() => { setDone(null); setRound(round + 1); }}>{t('again')}</Button>
            <Button full variant="secondary" onClick={() => navigate('practice')}>{t('finish')}</Button>
          </div>
        </div>
      ) : <Quiz key={round} questions={questions} onFinish={(c, n) => setDone({ c, n })} />}
    </Screen>
  );
}

export function PracticeRun({ kind, arg }: { kind?: string; arg?: string }) {
  const qs = useMemo(() => {
    const s = getState();
    if (kind === 'spec' && arg) return practiceFor(s, (q) => q.spec === arg, 10);
    if (kind === 'topic' && arg) return practiceFor(s, (q) => q.topic === arg, 10);
    return practiceFor(s, () => true, 10);
  }, [kind, arg]);
  const title = kind === 'spec' && arg ? SPEC_CODES[arg as SpecCode] ?? '' : t('quickQuiz');
  return <RunShell title={title} back="practice" questions={qs} />;
}

export function ReviewRun() {
  const qs = useMemo(() => dueKeys(getState(), today()).filter((k) => k.startsWith('q:')).map((k) => questionById(k.slice(2))).filter((q): q is Question => !!q).slice(0, 15), []);
  return <RunShell title={t('dueReview')} back="practice" questions={qs} empty={t('nothingDue')} />;
}

export function MistakesScreen() {
  const s = useStore((x) => x);
  const [run, setRun] = useState(false);
  const list = Object.values(s.mistakes).filter((m) => !m.resolved).sort((a, b) => b.count - a.count);
  const qs = list.map((m) => questionById(m.qid)).filter((q): q is Question => !!q);
  if (run) return <RunShell title={t('mistakesReview')} back="practice" questions={qs.slice(0, 15)} />;
  return (
    <Screen title={t('mistakesReview')} back="practice">
      {qs.length === 0 ? <Empty>{t('noMistakes')}</Empty> : (
        <>
          <p className="mb-3 text-ink-soft">Ошибка считается исправленной после нескольких верных ответов с интервалами (повторение по расписанию).</p>
          <div className="grid gap-2">
            {qs.slice(0, 50).map((q) => (
              <Card key={q.id}>
                <p className="line-clamp-2 font-medium">{q.stem}</p>
                <p className="mt-1 text-sm text-ink-soft">{SPEC_CODES[q.spec]} · ошибок: {s.mistakes[q.id]?.count}</p>
              </Card>
            ))}
          </div>
          <div className="action-bar"><Button full onClick={() => setRun(true)}>{t('start')}</Button></div>
        </>
      )}
    </Screen>
  );
}

export function ReadingRun({ id }: { id: string }) {
  const r = READING.find((x) => x.id === id);
  const [done, setDone] = useState<{ c: number; n: number } | null>(null);
  if (!r) return <Screen title="" back="practice"><Empty>—</Empty></Screen>;
  return (
    <Screen title={r.title} back="practice">
      {done ? <><ResultCard correct={done.c} total={done.n} /><div className="mt-4"><Button full onClick={() => navigate('practice')}>{t('finish')}</Button></div></>
        : <Quiz questions={r.questions} reading={r} onFinish={(c, n) => setDone({ c, n })} />}
    </Screen>
  );
}

export function Diagnostic() {
  const qs = useMemo(() => diagnosticSet(), []);
  const [phase, setPhase] = useState<'intro' | 'run' | 'done'>(getState().diagnostic ? 'done' : 'intro');
  const diag = useStore((s) => s.diagnostic);
  const finish = () => {
    // results by spec code from this run's log entries
    const s = getState();
    const ids = new Set(qs.map((q) => q.id));
    const recent = s.log.slice(-qs.length).filter((l) => ids.has(l.qid));
    const bySpec: Record<string, { correct: number; total: number }> = {};
    for (const l of recent) {
      bySpec[l.spec] ??= { correct: 0, total: 0 };
      bySpec[l.spec].total += 1;
      bySpec[l.spec].correct += l.ok ? 1 : 0;
    }
    setState((st) => ({ ...st, diagnostic: { at: today(), bySpec }, profile: { ...st.profile, diagnosticDone: true, onboarded: true } }), true);
    setPhase('done');
  };
  if (phase === 'intro') {
    return (
      <Screen title={t('diagnostic')} back="home">
        <Card><p>{t('diagnosticIntro')}</p><p className="mt-2 text-sm text-ink-soft">Вопросов сейчас: {qs.length}. Разделы: {DIAGNOSTIC_PLAN.map(([c]) => SPEC_CODES[c]).join(', ')}.</p></Card>
        <p className="mt-3 text-sm text-ink-soft">Эссе в диагностику не входит: потренироваться можно в «Эссе-студии».</p>
        <div className="action-bar"><Button full onClick={() => setPhase('run')} disabled={!qs.length}>{t('start')}</Button></div>
      </Screen>
    );
  }
  if (phase === 'run') return <Screen title={t('diagnostic')} back="home"><Quiz questions={qs} onFinish={finish} /></Screen>;
  const rows = Object.entries(diag?.bySpec ?? {}).map(([code, v]) => ({ code, pct: v.total ? v.correct / v.total : 0, ...v })).sort((a, b) => b.pct - a.pct);
  return (
    <Screen title={t('diagnosticResult')} back="home">
      <p className="mb-3 text-sm text-ink-soft">{t('readinessNote')}</p>
      <div className="grid gap-2">
        {rows.map((r) => (
          <Card key={r.code}>
            <div className="flex justify-between gap-2"><span className="font-medium">{SPEC_CODES[r.code as SpecCode]}</span><span>{r.correct}/{r.total}</span></div>
            <div className="mt-2"><Bar value={r.pct * 100} tone={r.pct >= 0.8 ? 'emerald' : r.pct >= 0.5 ? 'gold' : 'danger'} label={SPEC_CODES[r.code as SpecCode]} /></div>
          </Card>
        ))}
      </div>
      {rows.length > 0 && (
        <>
          <SectionTitle>{t('weak')}</SectionTitle>
          <div className="grid gap-2">
            {rows.filter((r) => r.pct < 0.8).reverse().slice(0, 4).map((r) => (
              <Button key={r.code} variant="secondary" full onClick={() => navigate(`train/spec/${r.code}`)}>{SPEC_CODES[r.code as SpecCode]}</Button>
            ))}
          </div>
        </>
      )}
      <div className="mt-6 grid gap-2">
        <Button full onClick={() => navigate('home')}>{t('todayPlan')}</Button>
        <Button full variant="ghost" onClick={() => setPhase('run')}>{t('again')}</Button>
      </div>
    </Screen>
  );
}
