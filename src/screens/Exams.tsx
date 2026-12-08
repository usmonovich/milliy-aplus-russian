import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Flag, Grid3x3, Info, ListChecks } from 'lucide-react';
import { MOCKS } from '../content';
import { BAND_POINTS, ESSAY_REQUIREMENTS, ESSAY_RUBRIC, ESSAY_SPECIAL, FORMAT_LABEL, POSITIONS, SECTION_TOTALS, SPEC, SPEC_CODES } from '../content/spec';
import type { MockExam, SpecCode } from '../content/types';
import { buildReport, countWords, examTasks, formatClock, grade, isAnswered, remainingMs, type Response } from '../core/engine';
import { getState, recordAnswer, setState, useStore, type ExamAttempt } from '../core/store';
import { t, plural } from '../i18n';
import { Badge, Bar, Button, Card, Collapse, Empty, Screen, SectionTitle, navigate, toast } from '../ui/kit';
import { Feedback, QuestionView, ReadingPanel } from '../ui/question';
import { RubricSelf } from './EssayParts';

export function ExamsHome() {
  const s = useStore((x) => x);
  const active = s.activeExam;
  return (
    <Screen title={t('examsTitle')}>
      <Card onClick={() => navigate('examinfo')}>
        <div className="flex items-start gap-3"><Info className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
          <div><p className="font-semibold">{t('examStructure')}</p><p className="text-sm text-ink-soft">45 заданий · 180 минут · эссе 200–250 слов · уровни A+ … C</p></div></div>
      </Card>
      {active && (
        <Card className="mt-3" tone="gold" onClick={() => navigate('exam/run')}>
          <p className="font-semibold">{t('mockResume')}</p>
          <p className="text-sm">{MOCKS.find((m) => m.id === active.mockId)?.title} · {formatClock(remainingMs(active.endAt, Date.now()))}</p>
        </Card>
      )}
      <SectionTitle>{t('mockList')}</SectionTitle>
      {MOCKS.length === 0 ? <Empty>Пробные варианты готовятся.</Empty> : (
        <div className="grid gap-2">
          {MOCKS.map((m) => {
            const tries = s.attempts.filter((a) => a.mockId === m.id && a.report);
            const best = tries.reduce((b, a) => Math.max(b, a.report!.percent), 0);
            return (
              <Card key={m.id}>
                <div className="flex items-start justify-between gap-3">
                  <div><p className="font-semibold">{m.title}</p><p className="text-sm text-ink-soft">{tries.length ? `Попыток: ${tries.length} · лучший результат ${best}%` : 'Ещё не решали'}</p></div>
                  <Button disabled={!!active} onClick={() => startExam(m)}>{t('mockStart')}</Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <p className="mt-3 text-sm text-ink-soft">{t('examRules')}</p>
      {s.attempts.some((a) => a.report) && (
        <>
          <SectionTitle>{t('examHistory')}</SectionTitle>
          <div className="grid gap-2">
            {[...s.attempts].filter((a) => a.report).reverse().map((a) => (
              <Card key={a.id} onClick={() => navigate(`exam/report/${a.id}`)}>
                <div className="flex justify-between gap-2"><span>{MOCKS.find((m) => m.id === a.mockId)?.title}</span><b>{a.report!.percent}%</b></div>
                <p className="text-sm text-ink-soft">{new Date(a.startedAt).toLocaleString('ru-RU')}{a.timedOut ? ' · время вышло' : ''}</p>
              </Card>
            ))}
          </div>
        </>
      )}
    </Screen>
  );
}

function startExam(m: MockExam) {
  const now = Date.now();
  const a: ExamAttempt = { id: `att-${now}`, mockId: m.id, startedAt: now, endAt: now + SPEC.durationMin * 60_000, answers: {}, flags: [], current: 0, essay: '', time: {} };
  setState((s) => ({ ...s, activeExam: a }), true);
  navigate('exam/run');
}

function submitExam(timedOut = false) {
  const s = getState();
  const a = s.activeExam;
  if (!a) return;
  const m = MOCKS.find((x) => x.id === a.mockId);
  if (!m) return;
  const tasks = examTasks(m);
  const report = buildReport(tasks, a.answers);
  for (const task of tasks) {
    const g = grade(task.q, a.answers[task.q.id]);
    recordAnswer({ qid: task.q.id, spec: task.q.spec, topic: task.q.topic, kind: task.q.kind, correct: g.correct === g.total, ms: a.time[task.q.id] ?? 0, fromExam: true });
  }
  const done: ExamAttempt = { ...a, finishedAt: Date.now(), timedOut, report };
  setState((st) => ({ ...st, activeExam: undefined, attempts: [...st.attempts, done], xp: st.xp + 100 }), true);
  if (timedOut) toast(t('examTimeUp'));
  navigate(`exam/report/${done.id}`);
}

export function ExamRunner() {
  const a = useStore((s) => s.activeExam);
  const [now, setNow] = useState(Date.now());
  const [grid, setGrid] = useState(false);
  const [showText, setShowText] = useState(true);
  const entered = useRef(Date.now());
  const m = a ? MOCKS.find((x) => x.id === a.mockId) : undefined;
  const tasks = useMemo(() => (m ? examTasks(m) : []), [m]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (a && remainingMs(a.endAt, now) === 0) submitExam(true);
  }, [a, now]);

  if (!a || !m) return <Screen title={t('examsTitle')} back="exams"><Empty>Нет активного варианта.</Empty></Screen>;
  const essayIndex = tasks.length;
  const cur = Math.min(a.current, essayIndex);
  const task = tasks[cur];
  const left = remainingMs(a.endAt, now);

  const go = (i: number) => {
    const spent = Date.now() - entered.current;
    entered.current = Date.now();
    setState((s) => {
      if (!s.activeExam) return s;
      const qid = tasks[s.activeExam.current]?.q.id;
      const time = qid ? { ...s.activeExam.time, [qid]: (s.activeExam.time[qid] ?? 0) + spent } : s.activeExam.time;
      return { ...s, activeExam: { ...s.activeExam, current: Math.max(0, Math.min(essayIndex, i)), time } };
    }, true);
    setGrid(false);
    window.scrollTo(0, 0);
  };
  const answer = (r: Response) => setState((s) => (s.activeExam ? { ...s, activeExam: { ...s.activeExam, answers: { ...s.activeExam.answers, [task.q.id]: r } } } : s));
  const flag = () => setState((s) => (s.activeExam ? { ...s, activeExam: { ...s.activeExam, flags: s.activeExam.flags.includes(task.q.id) ? s.activeExam.flags.filter((f) => f !== task.q.id) : [...s.activeExam.flags, task.q.id] } } : s), true);
  const unanswered = tasks.filter((x) => !isAnswered(x.q, a.answers[x.q.id])).length + (a.essay.trim() ? 0 : 1);
  const submit = () => { if (confirm(t('examSubmitConfirm', { n: unanswered }))) submitExam(false); };
  const reading = task?.readingId ? m.reading.find((r) => r.id === task.readingId) : undefined;
  const label = task ? (task.numbers.length > 1 ? `${task.numbers[0]}–${task.numbers[task.numbers.length - 1]}` : String(task.numbers[0])) : '45';

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-28">
      <header className="sticky top-0 z-20 -mx-4 border-b border-line bg-surface-2/95 px-4 pt-safe backdrop-blur">
        <div className="flex min-h-[3.5rem] items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-lg font-semibold ${left < 10 * 60_000 ? 'bg-danger-soft text-danger' : 'bg-surface'}`} role="timer" aria-label="Осталось времени"><Clock size={18} aria-hidden="true" />{formatClock(left)}</span>
          <span className="flex-1 truncate text-sm text-ink-soft">{t('of', { a: label, b: 45 })}</span>
          <Button variant="secondary" className="!min-h-[2.75rem] !px-3" onClick={() => setGrid(!grid)} icon={<Grid3x3 size={18} />} label={t('examNav')} />
          <Button className="!min-h-[2.75rem] !px-3" onClick={submit} label={t('examSubmit')} icon={<ListChecks size={18} />}><span className="hidden sm:inline">{t('examSubmit')}</span></Button>
        </div>
      </header>

      {grid && (
        <Card className="my-3">
          <p className="mb-2 font-semibold">{t('examNav')}</p>
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-12">
            {tasks.map((x, i) => {
              const ans = isAnswered(x.q, a.answers[x.q.id]);
              const fl = a.flags.includes(x.q.id);
              const lbl = x.numbers.length > 1 ? `${x.numbers[0]}–${x.numbers[2]}` : String(x.numbers[0]);
              return (
                <button key={x.q.id} type="button" onClick={() => go(i)} aria-label={`Задание ${lbl}${ans ? ', ' + t('answered') : ''}${fl ? ', ' + t('flagged') : ''}`}
                  className={`relative h-11 rounded-lg border-2 text-sm font-semibold ${x.numbers.length > 1 ? 'col-span-2' : ''} ${i === cur ? 'border-brand' : 'border-transparent'} ${ans ? 'bg-emerald-soft' : 'bg-surface'}`}>
                  {lbl}{fl && <Flag size={11} className="absolute right-1 top-1 fill-gold text-gold" aria-hidden="true" />}
                </button>
              );
            })}
            <button type="button" onClick={() => go(essayIndex)} className={`h-11 rounded-lg border-2 text-sm font-semibold ${cur === essayIndex ? 'border-brand' : 'border-transparent'} ${a.essay.trim() ? 'bg-emerald-soft' : 'bg-surface'}`}>45</button>
          </div>
          <p className="mt-2 text-xs text-ink-soft">{t('unanswered')}: {unanswered}</p>
        </Card>
      )}

      <div className="mt-3">
        {task && <p className="mb-2 text-sm text-ink-soft">{task.section}</p>}
        {cur < essayIndex ? (
          <div className={reading ? 'grid gap-4 lg:grid-cols-2' : ''}>
            {reading && (
              <div className="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
                <button type="button" className="mb-2 text-sm font-semibold text-brand lg:hidden" onClick={() => setShowText(!showText)} aria-expanded={showText}>{t('readText')}: {showText ? 'скрыть' : 'показать'}</button>
                <div className={showText ? '' : 'hidden lg:block'}><ReadingPanel r={reading} /></div>
              </div>
            )}
            <Card>
              <QuestionView key={task.q.id} q={task.q} number={`№ ${label}`} value={a.answers[task.q.id]} onChange={answer} />
              <button type="button" onClick={flag} aria-pressed={a.flags.includes(task.q.id)} className="mt-4 inline-flex min-h-[2.75rem] items-center gap-1.5 text-sm font-semibold text-ink-soft">
                <Flag size={16} className={a.flags.includes(task.q.id) ? 'fill-gold text-gold' : ''} aria-hidden="true" />{a.flags.includes(task.q.id) ? t('examUnflag') : t('examFlag')}
              </button>
            </Card>
          </div>
        ) : (
          <EssayTask m={m} value={a.essay} onChange={(v) => setState((s) => (s.activeExam ? { ...s, activeExam: { ...s.activeExam, essay: v } } : s))} />
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-safe backdrop-blur">
        <div className="mx-auto flex max-w-5xl gap-2 px-4 py-2.5">
          <Button variant="secondary" disabled={cur === 0} onClick={() => go(cur - 1)} icon={<ChevronLeft size={18} />} label={t('prev')} />
          <Button full onClick={() => (cur === essayIndex ? submit() : go(cur + 1))} icon={cur === essayIndex ? undefined : <ChevronRight size={18} />}>{cur === essayIndex ? t('examSubmit') : t('next')}</Button>
        </div>
      </div>
    </div>
  );
}

function EssayTask({ m, value, onChange }: { m: MockExam; value: string; onChange: (v: string) => void }) {
  const words = countWords(value);
  return (
    <Card>
      <Badge>№ 45 · О-2</Badge>
      <h2 className="mt-2 text-lg font-semibold">Напишите эссе «{m.essay.title}»</h2>
      <p className="mt-2 leading-relaxed">{m.essay.intro}</p>
      <p className="mt-2">Что думаете Вы по этому поводу? Выразите свою точку зрения, обратив внимание на следующие вопросы:</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">{m.essay.questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
            <p className="mt-1 text-sm">Приведите обоснованные ответы.</p>
      <Collapse title={t('essayRequirements')}><ul className="list-disc space-y-1 pl-5 text-sm">{ESSAY_REQUIREMENTS.map((r, i) => <li key={i}>{r}</li>)}</ul></Collapse>
      <textarea lang="ru" spellCheck={false} value={value} onChange={(e) => onChange(e.target.value)} aria-label={t('essayDraft')}
        className="essay mt-3 min-h-[22rem] w-full rounded-xl border-2 border-line bg-surface p-3 focus:border-brand" placeholder="Введение…" />
      <p className={`mt-1 text-sm ${words >= 200 && words <= 250 ? 'text-emerald' : 'text-ink-soft'}`}>{t('essayWords', { n: words })} · требуется 200–250</p>
      <p className="mt-1 text-xs text-ink-soft">Проверка орфографии браузера отключена, как и на бумажном экзамене.</p>
    </Card>
  );
}

export function ExamReportScreen({ id }: { id: string }) {
  const a = useStore((s) => s.attempts.find((x) => x.id === id));
  const m = a ? MOCKS.find((x) => x.id === a.mockId) : undefined;
  const [showAll, setShowAll] = useState(false);
  if (!a || !m || !a.report) return <Screen title={t('examReport')} back="exams"><Empty>—</Empty></Screen>;
  const r = a.report;
  const tasks = examTasks(m);
  const spent = Object.values(a.time).reduce((x, y) => x + y, 0);
  const slow = tasks.map((x) => ({ x, ms: a.time[x.q.id] ?? 0 })).sort((p, q) => q.ms - p.ms).slice(0, 5);
  const setSelf = (v: number[]) => setState((s) => ({ ...s, attempts: s.attempts.map((x) => (x.id === a.id ? { ...x, essaySelf: v } : x)) }), true);
  return (
    <Screen title={t('examReport')} back="exams">
      <Card className="text-center">
        <p className="text-sm text-ink-soft">{m.title}</p>
        <p className="mt-1 text-4xl font-bold">{r.percent}%</p>
        <p>{r.correct} из {r.total} {plural(r.total, ['балла', 'баллов', 'баллов'])} внутренней шкалы · {t('unanswered').toLowerCase()}: {r.unanswered}</p>
        <p className="mt-3 text-left text-xs text-ink-soft">{t('examPercentNote')}</p>
      </Card>

      <SectionTitle>По разделам</SectionTitle>
      <div className="grid gap-2">
        {Object.entries(r.bySection).map(([k, v]) => (
          <div key={k}><div className="mb-1 flex justify-between text-sm"><span>{k}</span><span>{v.correct}/{v.total}</span></div><Bar value={(v.correct / v.total) * 100} tone="emerald" label={k} /></div>
        ))}
      </div>
      <SectionTitle>По видам заданий</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        {Object.entries(r.byFormat).map(([k, v]) => <Card key={k} className="text-center"><p className="text-sm text-ink-soft">{k}</p><p className="text-xl font-bold">{Math.round((v.correct / v.total) * 100)}%</p></Card>)}
      </div>
      <SectionTitle>По темам спецификации</SectionTitle>
      <div className="grid gap-1.5 text-sm">
        {Object.entries(r.bySpec).sort().map(([k, v]) => (
          <button key={k} type="button" onClick={() => navigate(`train/spec/${k}`)} className="flex min-h-[2.75rem] items-center justify-between rounded-xl border border-line bg-surface px-3 text-left">
            <span>{SPEC_CODES[k as SpecCode]}</span><Badge tone={v.correct / v.total >= 0.8 ? 'emerald' : v.correct / v.total >= 0.5 ? 'gold' : 'danger'}>{v.correct}/{v.total}</Badge>
          </button>
        ))}
      </div>
      <SectionTitle>{t('timeSpent')}</SectionTitle>
      <Card>
        <p>Всего на задания 1–44: {formatClock(spent)}{a.finishedAt ? ` · вся работа: ${formatClock(a.finishedAt - a.startedAt)}` : ''}</p>
        <p className="mt-1 text-sm text-ink-soft">Дольше всего: {slow.filter((x) => x.ms > 0).map((x) => `№ ${x.x.numbers[0]} (${formatClock(x.ms)})`).join(', ') || '—'}</p>
      </Card>
      <SectionTitle>{t('examEssay')}</SectionTitle>
      <Card>
        <p className="text-sm text-ink-soft">{t('examEssayNote')}</p>
        <p className="mt-2">{t('essayWords', { n: countWords(a.essay) })}</p>
        {a.essay.trim() && <Collapse title="Ваш текст"><p className="whitespace-pre-wrap font-serif-ru">{a.essay}</p></Collapse>}
        <div className="mt-3"><RubricSelf value={a.essaySelf} onChange={setSelf} /></div>
      </Card>
      <SectionTitle>Разбор заданий</SectionTitle>
      <Button variant="secondary" full onClick={() => setShowAll(!showAll)}>{showAll ? 'Свернуть' : 'Показать все задания с объяснениями'}</Button>
      {showAll && (
        <div className="mt-3 grid gap-3">
          {tasks.map((x) => (
            <Card key={x.q.id}>
              <QuestionView q={x.q} number={`№ ${x.numbers.join(', ')}`} value={a.answers[x.q.id]} onChange={() => undefined} locked showFeedback />
              <Feedback q={x.q} value={a.answers[x.q.id]} />
            </Card>
          ))}
        </div>
      )}
    </Screen>
  );
}

export function ExamInfo() {
  return (
    <Screen title={t('examInfo')} back="exams">
      <Card tone="gold" className="text-sm">Сведения взяты из официальных документов Агентства по оценке знаний и квалификаций (спецификация 2025 г., подтверждённая в перечне 30.11.2026; образцы заданий от 17.11.2026; критерии эссе от 24.10.2025) и Положения, утверждённого постановлением КМ № 646 (ред. от 30.07.2026). Перед экзаменом сверяйтесь с сайтом Агентства.</Card>
      <SectionTitle>Формат</SectionTitle>
      <Card>
        <p>{SPEC.totalTasks} заданий, {SPEC.durationMin} минут.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {(Object.keys(FORMAT_LABEL) as (keyof typeof FORMAT_LABEL)[]).map((k) => <li key={k}><b>{k}</b> — {FORMAT_LABEL[k]}{k === 'О-1' ? ' (задания 40–44 — из двух пунктов: a и b)' : ''}</li>)}
        </ul>
      </Card>
      <div className="mt-3 overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[22rem] text-sm">
          <thead className="bg-brand-soft"><tr><th scope="col" className="px-3 py-2 text-left">Раздел</th><th scope="col" className="px-3 py-2">Кол-во</th><th scope="col" className="px-3 py-2">№</th></tr></thead>
          <tbody>
            {SECTION_TOTALS.map((sec) => {
              const ns = POSITIONS.filter((p) => p.section === sec.section).map((p) => p.n);
              return <tr key={sec.section} className="border-t border-line bg-surface"><td className="px-3 py-2">{sec.section}</td><td className="px-3 py-2 text-center">{sec.count}</td><td className="px-3 py-2 text-center">{ns.length > 1 ? `${ns[0]}–${ns[ns.length - 1]}` : ns[0]}</td></tr>;
            })}
          </tbody>
        </table>
      </div>
      <SectionTitle>{t('levels')}</SectionTitle>
      <Card>
        <ul className="grid grid-cols-2 gap-2 text-sm">{SPEC.levels.map((l) => <li key={l.level}><b>{l.level}</b> — {l.label}</li>)}</ul>
        <p className="mt-3 text-sm text-ink-soft">Баллы рассчитываются по модели Раша: после экзамена трудность каждого задания определяется по ответам всех участников, а варианты разных смен приводятся к единой шкале. Поэтому процент верных ответов нельзя пересчитать в официальный балл. Для уровня A+ не требуется ответить верно на все вопросы (официальное разъяснение Агентства, 04.12.2026).</p>
      </Card>
      <SectionTitle>Эссе (задание 45)</SectionTitle>
      <Card>
        <ul className="list-disc space-y-1 pl-5 text-sm">{ESSAY_REQUIREMENTS.map((r, i) => <li key={i}>{r}</li>)}</ul>
        <p className="mt-3 text-sm"><b>2 балла без проверки</b>, если: {ESSAY_SPECIAL.two.join(' ')}</p>
        <p className="mt-1 text-sm"><b>0 баллов</b>, если: {ESSAY_SPECIAL.zero.join(' ')}</p>
      </Card>
      <div className="mt-3"><Collapse title={`Критерии оценивания эссе (12 × 0–2 = ${SPEC.essay.maxRaw})`}>
        <ol className="space-y-3 text-sm">
          {ESSAY_RUBRIC.map((c) => (
            <li key={c.n}><p className="font-semibold">{c.n}. {c.group}</p><ul className="mt-1 space-y-0.5">{c.bands.map((b, i) => <li key={i}><b>{BAND_POINTS[i]}</b> — {b}</li>)}</ul></li>
          ))}
        </ol>
      </Collapse></div>
      <SectionTitle>Сертификат и правила</SectionTitle>
      <Card className="text-sm">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Сертификат выдаётся на 3 года в электронном виде; скачать его можно в личном кабинете на my.gov.uz.</li>
          <li>Плата — 1,5 базовой расчётной величины (БРВ) на день подачи заявления; при регистрации через Единый портал интерактивных государственных услуг взимается 90 % установленной суммы (п. 18). Скидка 50 % — членам семей, включённых в категорию «камбағал оила» (малообеспеченная семья) Социального реестра, лицам с инвалидностью I и II групп и детям с инвалидностью; 75 % — членам семей категории «давлат таъминотидаги оила» (семья на государственном обеспечении). Педагоги, работающие по трудовому договору в образовательной организации, платят 50 % (п. 18¹).</li>
          <li>Сертификаты уровней A+ и A дают максимальный балл по предмету на вступительных испытаниях в бакалавриат; уровни B+ … C — пропорциональный балл.</li>
          <li>Апелляцию можно подать через my.gov.uz в течение 5 рабочих дней после объявления результатов; повторная апелляция не допускается.</li>
        </ul>
        <p className="mt-2 text-xs text-ink-soft">Источник: Положение о порядке определения уровня знаний по общеобразовательным предметам и выдачи сертификатов (приложение к постановлению КМ № 646), пп. 2, 18, 18¹, 22–26, ред. от 30.07.2026; текст прочитан в узбекской редакции на lex.uz.</p>
      </Card>
    </Screen>
  );
}
