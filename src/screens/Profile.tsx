// Profile, settings, statistics and "about" screens.
import { useRef } from 'react';
import { BarChart3, BookOpenCheck, ChevronRight, Database, Info, Library, Search, Settings as SettingsIcon, ShieldCheck, Download, Upload, Trash2 } from 'lucide-react';
import { addDays, internalStage, readiness, streak } from '../core/engine';
import { exportJSON, importJSON, resetAll, setState, today, useStore, type Settings } from '../core/store';
import { t } from '../i18n';
import { Bar, Button, Card, Chip, Empty, Ring, Screen, SectionTitle, navigate, toast } from '../ui/kit';
import { SPEC_CODES, SPEC } from '../content/spec';
import { LESSONS, MOCKS } from '../content/index';
import { lessonMastered } from '../ui/logic';

function Row({ icon: Icon, label, to, hint }: { icon: typeof Info; label: string; to: string; hint?: string }) {
  return (
    <Card onClick={() => navigate(to)}>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Icon size={20} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{label}</p>
          {hint && <p className="truncate text-sm text-ink-soft">{hint}</p>}
        </div>
        <ChevronRight size={18} className="text-ink-soft" aria-hidden="true" />
      </div>
    </Card>
  );
}

export function ProfileHome() {
  const s = useStore((x) => x);
  const rd = readiness(s.stats);
  const answered = Object.values(s.stats).reduce((a, x) => a + x.attempts, 0);
  const mastered = LESSONS.filter((l) => lessonMastered(s, l.id)).length;
  const stage = internalStage(rd.value, rd.coverage);
  return (
    <Screen title={t('profileTitle')}>
      <Card className="mt-2">
        <div className="flex items-center gap-4">
          <Ring value={rd.value} label={t('readiness')} />
          <div className="min-w-0 text-sm">
            <p className="text-base font-semibold">Цель: {s.profile.goal}</p>
            <p className="text-ink-soft">Внутренний этап: {stage === 'F' ? 'Основа' : stage}</p>
            <p className="text-ink-soft">{t('streakDays', { n: streak(s.activeDays, today()) })}</p>
            <p className="text-ink-soft">Ответов: {answered} · уроков освоено: {mastered}/{LESSONS.length}</p>
          </div>
        </div>
        <p className="mt-3 flex gap-1.5 text-xs text-ink-soft"><Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />{t('readinessNote')}</p>
      </Card>
      <div className="mt-4 grid gap-2">
        <Row icon={BarChart3} label={t('stats')} to="stats" hint="Точность, активность, история экзаменов" />
        <Row icon={Search} label={t('knowledge')} to="know" hint="Поиск по урокам, терминам, авторам" />
        <Row icon={Library} label="Источники" to="sources" hint="Официальные документы и словари" />
        <Row icon={SettingsIcon} label={t('settings')} to="settings" hint="Тема, размер текста, резервная копия" />
        <Row icon={ShieldCheck} label={t('about')} to="about" hint="Что умеет приложение и чего не умеет" />
      </div>
    </Screen>
  );
}

export function SettingsScreen() {
  const st = useStore((x) => x.settings);
  const lastBackup = useStore((x) => x.lastBackup);
  const profile = useStore((x) => x.profile);
  const file = useRef<HTMLInputElement>(null);
  const set = (p: Partial<Settings>) => setState((s) => ({ ...s, settings: { ...s.settings, ...p } }));

  const download = () => {
    const blob = new Blob([exportJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `milliy-aplus-russian-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const onFile = async (f?: File) => {
    if (!f) return;
    const ok = importJSON(await f.text());
    toast(ok ? t('importOk') : t('importFail'));
    if (file.current) file.current.value = '';
  };

  return (
    <Screen title={t('settings')} back="profile">
      <SectionTitle>{t('theme')}</SectionTitle>
      <div className="flex flex-wrap gap-2">
        {(['system', 'light', 'dark'] as const).map((th) => (
          <Chip key={th} active={st.theme === th} onClick={() => set({ theme: th })}>{t(th === 'system' ? 'themeSystem' : th === 'light' ? 'themeLight' : 'themeDark')}</Chip>
        ))}
      </div>

      <SectionTitle>{t('textScale')}</SectionTitle>
      <div className="flex flex-wrap gap-2">
        {[0.9, 1, 1.1, 1.2, 1.35].map((v) => (
          <Chip key={v} active={Math.abs(st.fontScale - v) < 0.01} onClick={() => set({ fontScale: v })}>{Math.round(v * 100)}%</Chip>
        ))}
      </div>

      <label className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
        <span className="font-medium">{t('reduceMotion')}</span>
        <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--brand))]" checked={st.reduceMotion} onChange={(e) => set({ reduceMotion: e.target.checked })} />
      </label>

      <SectionTitle>Подготовка</SectionTitle>
      <Card>
        <label className="block text-sm font-medium" htmlFor="exam-date">Дата экзамена</label>
        <input id="exam-date" type="date" className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" value={profile.examDate ?? ''}
          onChange={(e) => setState((s) => ({ ...s, profile: { ...s.profile, examDate: e.target.value || undefined } }))} />
        <p className="mt-3 text-sm font-medium">Минут в день</p>
        <div className="mt-1 flex flex-wrap gap-2">
          {[20, 30, 45, 60, 90].map((m) => (
            <Chip key={m} active={profile.minutes === m} onClick={() => setState((s) => ({ ...s, profile: { ...s.profile, minutes: m } }))}>{m}</Chip>
          ))}
        </div>
        <p className="mt-3 text-sm font-medium">Цель</p>
        <div className="mt-1 flex flex-wrap gap-2">
          {(['A+', 'A', 'B+', 'B', 'C+', 'C'] as const).map((g) => (
            <Chip key={g} active={profile.goal === g} onClick={() => setState((s) => ({ ...s, profile: { ...s.profile, goal: g } }))}>{g}</Chip>
          ))}
        </div>
      </Card>

      <SectionTitle>{t('data')}</SectionTitle>
      <Card>
        <p className="flex items-center gap-2 text-sm text-ink-soft"><Database size={16} aria-hidden="true" />{lastBackup ? t('lastBackup', { d: lastBackup }) : t('noBackup')}</p>
        <p className="mt-1 text-sm text-ink-soft">Прогресс хранится только на этом устройстве (IndexedDB). На сервер ничего не отправляется.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Button icon={<Download size={18} />} onClick={download}>{t('exportData')}</Button>
          <Button variant="secondary" icon={<Upload size={18} />} onClick={() => file.current?.click()}>{t('importData')}</Button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} aria-label={t('importData')} />
      </Card>
      <div className="mt-3">
        <Button variant="ghost" icon={<Trash2 size={18} />} onClick={() => { if (confirm(t('resetConfirm'))) { resetAll(); toast('Прогресс сброшен'); } }}>{t('resetData')}</Button>
      </div>
    </Screen>
  );
}

export function StatsScreen() {
  const s = useStore((x) => x);
  const d = today();
  const days = Array.from({ length: 84 }, (_, i) => addDays(d, i - 83));
  const active = new Set(s.activeDays);
  const perDay: Record<string, number> = {};
  for (const l of s.log) perDay[l.day] = (perDay[l.day] ?? 0) + 1;
  const specs = Object.keys(SPEC_CODES) as (keyof typeof SPEC_CODES)[];
  const finished = s.attempts.filter((a) => a.report).slice().reverse();

  return (
    <Screen title={t('stats')} back="profile">
      <SectionTitle>{t('bySpec')}</SectionTitle>
      <Card>
        <div className="grid gap-3">
          {specs.map((code) => {
            const st = s.stats[code];
            const pct = st && st.attempts ? Math.round((st.correct / st.attempts) * 100) : null;
            return (
              <div key={code}>
                <div className="flex justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate"><span className="font-mono text-xs text-ink-soft">{code}</span> {SPEC_CODES[code]}</span>
                  <span className="shrink-0 text-ink-soft">{pct == null ? '—' : `${pct}% · ${st!.attempts}`}</span>
                </div>
                <Bar value={pct ?? 0} tone={pct == null ? 'brand' : pct >= 80 ? 'emerald' : pct >= 55 ? 'gold' : 'danger'} label={`${code}: ${pct ?? 0}%`} />
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-ink-soft">Это доля верных ответов в приложении, а не балл сертификата: итог экзамена рассчитывается по модели Раша.</p>
      </Card>

      <SectionTitle>{t('activity')}</SectionTitle>
      <Card>
        <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto" role="img" aria-label={`Активных дней за 12 недель: ${days.filter((x) => active.has(x)).length}`}>
          {days.map((x) => {
            const n = perDay[x] ?? 0;
            const cls = n >= 30 ? 'bg-brand' : n >= 10 ? 'bg-brand/70' : n > 0 || active.has(x) ? 'bg-brand/35' : 'bg-line';
            return <span key={x} title={`${x}: ${n}`} className={`h-3.5 w-3.5 rounded-[4px] ${cls}`} />;
          })}
        </div>
        <p className="mt-2 text-sm text-ink-soft">{t('streakDays', { n: streak(s.activeDays, d) })} · всего активных дней: {s.activeDays.length}</p>
      </Card>

      <SectionTitle>Пробные экзамены</SectionTitle>
      {finished.length === 0 ? <Empty>Пока нет завершённых пробных экзаменов.</Empty> : (
        <div className="grid gap-2">
          {finished.map((a) => (
            <Card key={a.id} onClick={() => navigate(`exam/report/${a.id}`)}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{MOCKS.find((m) => m.id === a.mockId)?.title ?? a.mockId}</p>
                  <p className="text-sm text-ink-soft">{new Date(a.finishedAt ?? a.startedAt).toLocaleString('ru-RU')}{a.timedOut ? ' · время вышло' : ''}</p>
                </div>
                <span className="shrink-0 font-semibold">{a.report!.correct}/{a.report!.total}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
      <p className="mt-2 text-xs text-ink-soft">Задание 45 (эссе) в автоматический подсчёт не входит: его оценивают эксперты по 12 критериям ({SPEC.essay.maxRaw} баллов).</p>
    </Screen>
  );
}

export function AboutScreen() {
  return (
    <Screen title={t('about')} back="profile">
      <Card className="mt-2">
        <p className="flex items-center gap-2 font-semibold"><BookOpenCheck size={18} aria-hidden="true" />Milliy A+ Russian · v{__APP_VERSION__}</p>
        <p className="mt-2 text-sm leading-relaxed">Бесплатная офлайн-академия для подготовки к национальному сертификационному экзамену Республики Узбекистан по предмету «Русский язык и литература». Приложение не является официальным ресурсом и не связано с Агентством по оценке знаний.</p>
      </Card>
      <SectionTitle>{t('limitations')}</SectionTitle>
      <Card>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>Задания написаны авторами приложения по официальной спецификации и образцу заданий; это не настоящие экзаменационные задания.</li>
          <li>Материалы проверены автоматически (структура, ответы, дубликаты) и сверены со справочниками, но экспертная проверка преподавателями ещё не проводилась.</li>
          <li>Процент верных ответов нельзя перевести в уровень сертификата: итоговый балл рассчитывается по модели Раша, которая зависит от всех участников экзамена.</li>
          <li>Эссе не оценивается искусственным интеллектом. Приложение даёт только объективные проверки (объём, абзацы, повторы) и помогает оценить работу самостоятельно по официальным критериям.</li>
          <li>Тренажёры лаборатории работают на заранее подготовленных примерах, а не анализируют любой текст.</li>
          <li>Данные хранятся только на этом устройстве. Сохраняйте резервную копию в настройках.</li>
          <li>Актуальные правила экзамена всегда проверяйте на официальных ресурсах (uzbmb.uz, my.gov.uz).</li>
        </ul>
      </Card>
      <div className="mt-4 grid gap-2">
        <Row icon={Library} label="Источники и правовой статус" to="sources" />
        <Row icon={Info} label={t('examInfo')} to="examinfo" />
      </div>
    </Screen>
  );
}
