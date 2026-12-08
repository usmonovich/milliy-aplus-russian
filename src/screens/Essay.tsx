// Essay Studio (task 45): prompts, plan, draft with autosave, counters, timer,
// revision history, deterministic form checks, official-rubric self-assessment,
// annotated model essays. No AI feedback: automatic checks are labelled as such.
import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Copy, History, Timer, XCircle } from 'lucide-react';
import { MODEL_ESSAYS, MOCKS, PROMPTS, PROMPT_BY_ID } from '../content';
import { BAND_POINTS, ESSAY_REQUIREMENTS, ESSAY_RUBRIC } from '../content/spec';
import type { EssayPrompt, ModelEssay } from '../content/types';
import { essayChecklist, essayStats, formatClock } from '../core/engine';
import { setState, useStore, type EssayDraft } from '../core/store';
import { t } from '../i18n';
import { Badge, Button, Card, Chip, Collapse, Empty, Screen, SectionTitle, navigate, toast } from '../ui/kit';
import { RubricSelf } from './EssayParts';

const allPrompts = (): EssayPrompt[] => [...PROMPTS];
const promptOf = (id: string) => PROMPT_BY_ID[id] ?? MOCKS.find((m) => m.essay.id === id)?.essay;

export default function EssayStudio({ args }: { args: string[] }) {
  const [a, b] = args;
  if (a === 'write' && b) return <Editor key={b} draftId={b} />;
  if (a === 'model' && b) return <ModelView id={b} />;
  return <EssayHome />;
}

function EssayHome() {
  const essays = useStore((s) => s.essays);
  const [tab, setTab] = useState<'prompts' | 'mine' | 'models'>('prompts');
  const start = (p: EssayPrompt) => {
    const id = `es-${Date.now()}`;
    const d: EssayDraft = { id, promptId: p.id, plan: '', text: '', createdAt: Date.now(), updatedAt: Date.now(), history: [] };
    setState((s) => ({ ...s, essays: [...s.essays, d] }), true);
    navigate(`essay/write/${id}`);
  };
  return (
    <Screen title={t('essayStudio')} back="practice">
      <Card tone="gold" className="text-sm">Задание 45 — эссе в публицистическом стиле, 200–250 слов, оценивается экспертами по 12 критериям (максимум 24 балла по рубрике). Приложение проверяет только форму (объём, абзацы, предложения, повторы); содержание и грамотность оцените сами по официальным критериям.</Card>
      <div className="my-3 flex gap-2 overflow-x-auto no-scrollbar">
        <Chip active={tab === 'prompts'} onClick={() => setTab('prompts')}>{t('essayPrompts')}</Chip>
        <Chip active={tab === 'mine'} onClick={() => setTab('mine')}>{t('essayArchive')} ({essays.length})</Chip>
        <Chip active={tab === 'models'} onClick={() => setTab('models')}>{t('essayModels')}</Chip>
      </div>
      {tab === 'prompts' && (allPrompts().length ? (
        <div className="grid gap-2">
          {allPrompts().map((p) => (
            <Card key={p.id}>
              <p className="font-semibold">«{p.title}»</p>
              <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{p.intro}</p>
              <div className="mt-2 flex items-center justify-between gap-2"><Badge tone="neutral">{p.theme}</Badge><Button onClick={() => start(p)}>{t('essayNew')}</Button></div>
            </Card>
          ))}
        </div>
      ) : <Empty>Темы готовятся.</Empty>)}
      {tab === 'mine' && (essays.length ? (
        <div className="grid gap-2">
          {[...essays].reverse().map((e) => (
            <Card key={e.id} onClick={() => navigate(`essay/write/${e.id}`)}>
              <p className="font-medium">«{promptOf(e.promptId)?.title ?? '—'}»</p>
              <p className="text-sm text-ink-soft">{new Date(e.updatedAt).toLocaleString('ru-RU')} · {t('essayWords', { n: essayStats(e.text).words })}</p>
            </Card>
          ))}
        </div>
      ) : <Empty>Пока нет черновиков.</Empty>)}
      {tab === 'models' && (MODEL_ESSAYS.length ? (
        <div className="grid gap-2">
          {MODEL_ESSAYS.map((m) => (
            <Card key={m.id} onClick={() => navigate(`essay/model/${m.id}`)}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">«{promptOf(m.promptId)?.title}»</p>
                <Badge tone={m.quality === 'strong' ? 'emerald' : m.quality === 'average' ? 'gold' : 'danger'}>{m.quality === 'strong' ? 'сильное' : m.quality === 'average' ? 'среднее' : 'слабое'}</Badge>
              </div>
              <p className="text-sm text-ink-soft">Разбор по 12 критериям: {m.annotations.reduce((s, a) => s + a.score, 0)} из 24 (оценка приложения)</p>
            </Card>
          ))}
        </div>
      ) : <Empty>Образцы готовятся.</Empty>)}
    </Screen>
  );
}

function Editor({ draftId }: { draftId: string }) {
  const draft = useStore((s) => s.essays.find((e) => e.id === draftId));
  const [now, setNow] = useState(Date.now());
  const [showHistory, setShowHistory] = useState(false);
  const p = draft ? promptOf(draft.promptId) : undefined;
  const stats = useMemo(() => essayStats(draft?.text ?? ''), [draft?.text]);
  useEffect(() => {
    if (!draft?.timerStart) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [draft?.timerStart]);
  // snapshot for revision history every 2 minutes of editing (or on leave)
  useEffect(() => {
    const snap = () => setState((s) => ({
      ...s,
      essays: s.essays.map((e) => {
        if (e.id !== draftId || !e.text.trim()) return e;
        const last = e.history[e.history.length - 1];
        if (last?.text === e.text) return e;
        return { ...e, history: [...e.history.slice(-19), { at: Date.now(), text: e.text }] };
      }),
    }), true);
    const id = setInterval(snap, 120_000);
    return () => { clearInterval(id); snap(); };
  }, [draftId]);
  if (!draft || !p) return <Screen title={t('essayStudio')} back="essay"><Empty>—</Empty></Screen>;
  const upd = (patch: Partial<EssayDraft>) => setState((s) => ({ ...s, essays: s.essays.map((e) => (e.id === draftId ? { ...e, ...patch, updatedAt: Date.now() } : e)) }));
  const elapsed = draft.timerStart ? now - draft.timerStart : 0;
  const copy = async () => {
    try { await navigator.clipboard.writeText(draft.text); toast(t('essayCopied')); } catch { /* clipboard unavailable */ }
  };
  return (
    <Screen title={`«${p.title}»`} back="essay" wide>
      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div>
          <Card>
            <p className="leading-relaxed">{p.intro}</p>
            <p className="mt-2 text-sm">Что думаете Вы по этому поводу? Выразите свою точку зрения, обратив внимание на следующие вопросы:</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{p.questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
            <p className="mt-1 text-sm">Приведите обоснованные ответы.</p>
          </Card>
          <label className="mt-3 block">
            <span className="text-sm font-semibold">{t('essayPlan')}</span>
            <textarea lang="ru" value={draft.plan} onChange={(e) => upd({ plan: e.target.value })} className="mt-1 min-h-[6rem] w-full rounded-xl border-2 border-line bg-surface p-3 text-sm focus:border-brand"
              placeholder={'Введение: …\nПервая точка зрения: … пример: …\nВторая точка зрения: … пример: …\nМоя позиция: …'} />
          </label>
          <label className="mt-3 block">
            <span className="text-sm font-semibold">{t('essayDraft')}</span>
            <textarea lang="ru" spellCheck={false} value={draft.text} onChange={(e) => upd({ text: e.target.value })}
              className="essay mt-1 min-h-[24rem] w-full rounded-xl border-2 border-line bg-surface p-3 font-serif-ru text-[1.05rem] focus:border-brand" placeholder="Каждый абзац начинайте с новой строки." />
          </label>
          <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-ink-soft" aria-live="polite">
            <span className={stats.words >= 200 && stats.words <= 250 ? 'font-semibold text-emerald' : ''}>{t('essayWords', { n: stats.words })}</span>
            <span>{t('essayChars', { n: stats.chars })}</span><span>{t('essayParas', { n: stats.paragraphs })}</span><span>Автосохранение</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" icon={<Timer size={18} />} onClick={() => upd({ timerStart: draft.timerStart ? undefined : Date.now() })}>{draft.timerStart ? formatClock(elapsed) : t('essayTimer')}</Button>
            <Button variant="secondary" icon={<Copy size={18} />} onClick={copy}>{t('essayCopy')}</Button>
            <Button variant="secondary" icon={<History size={18} />} onClick={() => setShowHistory(!showHistory)}>{t('essayHistory')} ({draft.history.length})</Button>
          </div>
          {showHistory && (
            <div className="mt-3 grid gap-2">
              {draft.history.length === 0 && <Empty>Версии сохраняются каждые 2 минуты работы.</Empty>}
              {[...draft.history].reverse().map((h) => (
                <Card key={h.at}>
                  <div className="flex items-center justify-between gap-2"><span className="text-sm">{new Date(h.at).toLocaleString('ru-RU')} · {t('essayWords', { n: essayStats(h.text).words })}</span>
                    <Button variant="ghost" onClick={() => { if (confirm('Восстановить эту версию? Текущий текст сохранится в истории.')) upd({ text: h.text, history: [...draft.history, { at: Date.now(), text: draft.text }] }); }}>Восстановить</Button></div>
                </Card>
              ))}
            </div>
          )}
        </div>
        <aside className="grid content-start gap-3">
          <Card>
            <p className="font-semibold">{t('essayChecklist')}</p>
            <ul className="mt-2 grid gap-1.5 text-sm">
              {essayChecklist(stats).map((c) => (
                <li key={c.id} className="flex gap-2">{c.ok ? <CheckCircle2 size={18} className="shrink-0 text-emerald" aria-label="выполнено" /> : <XCircle size={18} className="shrink-0 text-danger" aria-label="не выполнено" />}<span>{c.text}</span></li>
              ))}
            </ul>
            {stats.repeated.length > 0 && <p className="mt-3 text-sm"><b>{t('essayRepeats')}:</b> {stats.repeated.map((r) => `${r.word} (${r.count})`).join(', ')}</p>}
            <p className="mt-3 text-xs text-ink-soft">{t('essayChecksNote')}</p>
          </Card>
          <Collapse title={t('essayRequirements')}><ul className="list-disc space-y-1 pl-5 text-sm">{ESSAY_REQUIREMENTS.map((r, i) => <li key={i}>{r}</li>)}</ul></Collapse>
          <Card><RubricSelf value={draft.self} onChange={(v) => upd({ self: v })} /></Card>
          <Button variant="danger" onClick={() => { if (confirm('Удалить черновик?')) { setState((s) => ({ ...s, essays: s.essays.filter((e) => e.id !== draftId) }), true); navigate('essay'); } }}>{t('delete')}</Button>
        </aside>
      </div>
    </Screen>
  );
}

function ModelView({ id }: { id: string }) {
  const m: ModelEssay | undefined = MODEL_ESSAYS.find((x) => x.id === id);
  const p = m ? promptOf(m.promptId) : undefined;
  if (!m || !p) return <Screen title="" back="essay"><Empty>—</Empty></Screen>;
  const total = m.annotations.reduce((s, a) => s + a.score, 0);
  return (
    <Screen title={`«${p.title}»`} back="essay">
      <Badge tone={m.quality === 'strong' ? 'emerald' : m.quality === 'average' ? 'gold' : 'danger'}>{m.quality === 'strong' ? 'Сильное эссе' : m.quality === 'average' ? 'Среднее эссе' : 'Слабое эссе'}</Badge>
      <Card className="mt-3 font-serif-ru text-[1.05rem] leading-relaxed">{m.paragraphs.map((x, i) => <p key={i} className="mb-3 indent-6 last:mb-0">{x}</p>)}</Card>
      <p className="mt-2 text-sm text-ink-soft">{t('essayWords', { n: essayStats(m.paragraphs.join('\n')).words })}</p>
      <SectionTitle>Разбор по критериям · {total} из 24</SectionTitle>
      <p className="mb-2 text-xs text-ink-soft">Учебный разбор приложения по официальной рубрике. Это не официальная оценка эксперта.</p>
      <div className="grid gap-2">
        {m.annotations.slice().sort((a, b) => a.criterion - b.criterion).map((a) => {
          const c = ESSAY_RUBRIC[a.criterion - 1];
          return (
            <Card key={a.criterion}>
              <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">{a.criterion}. {c.group}</p><Badge tone={a.score >= 1.5 ? 'emerald' : a.score >= 1 ? 'gold' : 'danger'}>{a.score}</Badge></div>
              <p className="mt-1 text-xs text-ink-soft">{c.bands[BAND_POINTS.indexOf(a.score as (typeof BAND_POINTS)[number])]}</p>
              <p className="mt-1.5 text-sm">{a.comment}</p>
            </Card>
          );
        })}
      </div>
      <SectionTitle>Как улучшить</SectionTitle>
      <ul className="list-disc space-y-1.5 pl-5">{m.improve.map((x, i) => <li key={i}>{x}</li>)}</ul>
    </Screen>
  );
}
