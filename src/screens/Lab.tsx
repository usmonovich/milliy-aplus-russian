// Lab: honest trainers on predefined, hand-checked data (no free-text "analysis").
import { useMemo, useState } from 'react';
import { AudioLines, FlaskConical, Music, PenTool, Type, Check, X, RotateCcw } from 'lucide-react';
import { mulberry32, shuffle } from '../core/engine';
import { t } from '../i18n';
import { Badge, Button, Card, Screen, navigate, haptic } from '../ui/kit';
import { COMMA_ITEMS, METERS, METER_INFO, METER_ITEMS, NN_ITEMS, STRESS_WORDS, type Meter } from '../content/lab/data';
import { StressText } from './Knowledge';

const TOOLS = [
  { id: 'stress', icon: AudioLines, title: t('labStress'), hint: t('labStressHint') },
  { id: 'nn', icon: Type, title: t('labNn'), hint: t('labNnHint') },
  { id: 'commas', icon: PenTool, title: t('labCommas'), hint: t('labCommasHint') },
  { id: 'meter', icon: Music, title: t('labMeter'), hint: t('labMeterHint') },
];

const VOWELS = 'аеёиоуыэюя';

function useDeck<T>(items: T[]) {
  const [seed, setSeed] = useState(() => Date.now() % 100000);
  const order = useMemo(() => shuffle(items, mulberry32(seed)), [items, seed]);
  const [i, setI] = useState(0);
  const [score, setScore] = useState({ ok: 0, all: 0 });
  return {
    item: order[i % order.length],
    pos: (i % order.length) + 1,
    total: order.length,
    score,
    record: (ok: boolean) => { setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), all: s.all + 1 })); haptic(ok ? 'success' : 'error'); },
    next: () => { if (i + 1 >= order.length) { setSeed((x) => x + 1); setI(0); } else setI(i + 1); },
    restart: () => { setSeed((x) => x + 1); setI(0); setScore({ ok: 0, all: 0 }); },
  };
}

function Header({ pos, total, score, onRestart }: { pos: number; total: number; score: { ok: number; all: number }; onRestart: () => void }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2 text-sm text-ink-soft">
      <span>{t('labScore', { pos, total, ok: score.ok, all: score.all })}</span>
      <button type="button" onClick={onRestart} className="inline-flex min-h-[2.5rem] items-center gap-1 rounded-lg px-2 hover:bg-brand-soft" aria-label={t('labRestartLabel')}><RotateCcw size={16} />{t('labRestart')}</button>
    </div>
  );
}

function Verdict({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <Card className="mt-3" tone={ok ? 'emerald' : 'danger'}>
      <p className="flex items-center gap-1.5 font-semibold" role="status">{ok ? <Check size={18} /> : <X size={18} />}{ok ? t('labRight') : t('labWrong')}</p>
      <div className="mt-1 text-sm leading-relaxed">{children}</div>
    </Card>
  );
}

function StressTool() {
  const d = useDeck(STRESS_WORDS);
  const [pick, setPick] = useState<number | null>(null);
  const word = d.item.w;
  const target = [...word].findIndex((ch) => ch !== ch.toLowerCase());
  const letters = [...word.toLowerCase()];
  const choose = (i: number) => { if (pick != null) return; setPick(i); d.record(i === target); };
  return (
    <>
      <Header pos={d.pos} total={d.total} score={d.score} onRestart={() => { d.restart(); setPick(null); }} />
      <Card>
        <p className="text-sm text-ink-soft">{t('labStressQ')}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-1" role="group" aria-label={t('labWord', { w: word.toLowerCase() })}>
          {letters.map((ch, i) => VOWELS.includes(ch) ? (
            <button key={i} type="button" onClick={() => choose(i)} aria-label={t('labStressOn', { ch, n: i + 1 })}
              className={`min-h-[3.2rem] min-w-[2.6rem] rounded-xl border text-2xl font-semibold transition ${pick == null ? 'border-line hover:bg-brand-soft' : i === target ? 'border-emerald bg-emerald-soft' : i === pick ? 'border-danger bg-danger-soft' : 'border-line opacity-60'}`}>{ch}</button>
          ) : <span key={i} className="grid min-h-[3.2rem] place-items-center px-0.5 text-2xl">{ch}</span>)}
        </div>
      </Card>
      {pick != null && (
        <>
          <Verdict ok={pick === target}><p className="text-lg"><StressText text={word} /></p>{d.item.note && <p className="mt-1"><StressText text={d.item.note} /></p>}</Verdict>
          <Button full className="mt-3" onClick={() => { setPick(null); d.next(); }}>{t('next')}</Button>
        </>
      )}
    </>
  );
}

function NnTool() {
  const d = useDeck(NN_ITEMS);
  const [pick, setPick] = useState<'н' | 'нн' | null>(null);
  const [a, b] = d.item.text.split('..');
  return (
    <>
      <Header pos={d.pos} total={d.total} score={d.score} onRestart={() => { d.restart(); setPick(null); }} />
      <Card>
        <p className="text-center text-2xl font-semibold leading-snug">{a}<span className={`mx-0.5 rounded px-1 ${pick ? (pick === d.item.answer ? 'bg-emerald-soft' : 'bg-danger-soft') : 'bg-brand-soft'}`}>{pick ? d.item.answer : '…'}</span>{b}</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          {(['н', 'нн'] as const).map((o) => (
            <Button key={o} variant="secondary" disabled={pick != null} onClick={() => { setPick(o); d.record(o === d.item.answer); }}>{o.toUpperCase()}</Button>
          ))}
        </div>
      </Card>
      {pick && (
        <>
          <Verdict ok={pick === d.item.answer}>{d.item.rule}</Verdict>
          <Button full className="mt-3" onClick={() => { setPick(null); d.next(); }}>{t('next')}</Button>
        </>
      )}
    </>
  );
}

function CommaTool() {
  const d = useDeck(COMMA_ITEMS);
  const [marks, setMarks] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const parts = d.item.text.split(/\((\d+)\)/);
  const ok = done && marks.length === d.item.commas.length && marks.every((m) => d.item.commas.includes(m));
  const toggle = (n: number) => { if (!done) setMarks((m) => (m.includes(n) ? m.filter((x) => x !== n) : [...m, n])); };
  return (
    <>
      <Header pos={d.pos} total={d.total} score={d.score} onRestart={() => { d.restart(); setMarks([]); setDone(false); }} />
      <Card>
        <p className="text-sm text-ink-soft">{t('labCommasHelp')}</p>
        <p className="mt-4 text-xl leading-loose">
          {parts.map((p, i) => {
            if (i % 2 === 0) return <span key={i}>{p}</span>;
            const n = Number(p);
            const on = marks.includes(n);
            const need = d.item.commas.includes(n);
            const cls = !done ? (on ? 'border-brand bg-brand text-white dark:text-surface-2' : 'border-line') : need ? 'border-emerald bg-emerald-soft' : on ? 'border-danger bg-danger-soft' : 'border-line opacity-60';
            return (
              <button key={i} type="button" onClick={() => toggle(n)} aria-pressed={on} aria-label={t('labPlace', { n })}
                className={`mx-0.5 inline-grid h-9 min-w-[2.2rem] place-items-center rounded-lg border align-middle text-base font-semibold ${cls}`}>
                {done ? (need ? ',' : '—') : on ? ',' : n}
              </button>
            );
          })}
        </p>
      </Card>
      {!done ? (
        <Button full className="mt-3" onClick={() => { setDone(true); d.record(marks.length === d.item.commas.length && marks.every((m) => d.item.commas.includes(m))); }}>{t('check')}</Button>
      ) : (
        <>
          <Verdict ok={ok}>
            <p>{t('labCommasNeeded', { list: d.item.commas.length ? d.item.commas.join(', ') : t('labNowhere') })}</p>
            <p className="mt-1">{d.item.rule}</p>
          </Verdict>
          <Button full className="mt-3" onClick={() => { setMarks([]); setDone(false); d.next(); }}>{t('next')}</Button>
        </>
      )}
    </>
  );
}

function MeterTool() {
  const d = useDeck(METER_ITEMS);
  const [pick, setPick] = useState<Meter | null>(null);
  let k = 0;
  return (
    <>
      <Header pos={d.pos} total={d.total} score={d.score} onRestart={() => { d.restart(); setPick(null); }} />
      <Card>
        <p className="font-serif-ru text-xl leading-relaxed">{d.item.line}</p>
        <p className="mt-1 text-sm text-ink-soft">{d.item.author}</p>
        {pick && (
          <p className="mt-3 text-lg" aria-label={t('labSyllables')}>
            {d.item.syl.split(' ').map((w, wi) => (
              <span key={wi} className="mr-2 inline-block">
                {w.split('-').map((sy, si) => { k += 1; const st = d.item.stressed.includes(k); return <span key={si} className={st ? 'font-bold text-brand underline decoration-2 underline-offset-4' : ''}>{si ? '-' : ''}{sy}<sup className="ml-px text-[10px] text-ink-soft">{k}</sup></span>; })}
              </span>
            ))}
          </p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {METERS.map((m) => (
            <Button key={m} variant="secondary" disabled={pick != null} onClick={() => { setPick(m); d.record(m === d.item.meter); }}
              className={pick && m === d.item.meter ? '!border-emerald !bg-emerald-soft !opacity-100' : ''}>{m}</Button>
          ))}
        </div>
      </Card>
      {pick && (
        <>
          <Verdict ok={pick === d.item.meter}>
            <p><b>{d.item.meter}</b> — {METER_INFO[d.item.meter]}. {t('labStressed', { list: d.item.stressed.join(', ') })}</p>
            <p className="mt-1">{t('labPyrrhic')}</p>
          </Verdict>
          <Button full className="mt-3" onClick={() => { setPick(null); d.next(); }}>{t('next')}</Button>
        </>
      )}
    </>
  );
}

export default function Lab({ tool }: { tool?: string }) {
  const cur = TOOLS.find((x) => x.id === tool);
  if (!cur) {
    return (
      <Screen title={t('labTitle')} back="practice">
        <p className="mt-2 flex gap-2 text-sm text-ink-soft"><FlaskConical size={18} className="shrink-0" aria-hidden="true" />{t('labNote')}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {TOOLS.map((x) => (
            <Card key={x.id} onClick={() => navigate(`lab/${x.id}`)}>
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><x.icon size={22} aria-hidden="true" /></span>
                <div className="min-w-0">
                  <p className="font-semibold">{x.title}</p>
                  <p className="text-sm text-ink-soft">{x.hint}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
        <p className="mt-4 text-xs text-ink-soft"><Badge tone="neutral">auto_checked</Badge> {t('labChecked')}</p>
      </Screen>
    );
  }
  return (
    <Screen title={cur.title} back="lab">
      {cur.id === 'stress' ? <StressTool /> : cur.id === 'nn' ? <NnTool /> : cur.id === 'commas' ? <CommaTool /> : <MeterTool />}
    </Screen>
  );
}
