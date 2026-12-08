// Question rendering (З-1, З-2, О-1) and a reusable quiz runner with feedback.
import { useRef, useState, type ReactNode } from 'react';
import { BookOpen, Check, X } from 'lucide-react';
import type { ChoiceQ, MatchQ, Question, ReadingText, ShortQ } from '../content/types';
import { grade, isAnswered, isFullyCorrect, type Response } from '../core/engine';
import { recordAnswer } from '../core/store';
import { t, plural } from '../i18n';
import { Badge, Bar, Button, Card, Highlighted, haptic, navigate } from './kit';
import { LESSON_BY_ID } from '../content';

const FORMAT: Record<Question['kind'], string> = { choice: 'З-1', match: 'З-2', short: 'О-1' };

export function QuoteBox({ children }: { children: ReactNode }) {
  return <blockquote className="my-3 rounded-xl border-l-4 border-brand/60 bg-brand-soft/50 px-4 py-3 font-serif-ru text-[1.02rem] leading-relaxed">{children}</blockquote>;
}

/** Interactive input for one question. `locked` shows the result state. */
export function QuestionView({ q, value, onChange, locked, showFeedback, number }: {
  q: Question; value?: Response; onChange: (r: Response) => void; locked?: boolean; showFeedback?: boolean; number?: string;
}) {
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
        {number && <Badge>{number}</Badge>}
        <Badge tone="neutral">{FORMAT[q.kind]}</Badge>
      </div>
      <p className="text-[1.05rem] font-semibold leading-snug">{q.kind === 'match' ? q.stem : <Highlighted text={q.stem} words={q.kind !== 'choice' || !q.text ? q.highlight : undefined} />}</p>
      {q.kind !== 'match' && q.text && <QuoteBox><Highlighted text={q.text} words={q.highlight} /></QuoteBox>}
      <div className="mt-3">
        {q.kind === 'choice' && <ChoiceInput q={q} value={value} onChange={onChange} locked={locked} showFeedback={showFeedback} />}
        {q.kind === 'match' && <MatchInput q={q} value={value} onChange={onChange} locked={locked} showFeedback={showFeedback} />}
        {q.kind === 'short' && <ShortInput q={q} value={value} onChange={onChange} locked={locked} showFeedback={showFeedback} />}
      </div>
    </div>
  );
}

function ChoiceInput({ q, value, onChange, locked, showFeedback }: { q: ChoiceQ; value?: Response; onChange: (r: Response) => void; locked?: boolean; showFeedback?: boolean }) {
  const sel = value?.kind === 'choice' ? value.value : undefined;
  return (
    <div role="radiogroup" aria-label={q.stem} className="grid gap-2">
      {q.options.map((o) => {
        const chosen = sel === o.id;
        const right = showFeedback && o.id === q.answer;
        const wrong = showFeedback && chosen && o.id !== q.answer;
        const cls = right ? 'border-emerald bg-emerald-soft' : wrong ? 'border-danger bg-danger-soft' : chosen ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:border-brand/50';
        return (
          <button key={o.id} type="button" role="radio" aria-checked={chosen} disabled={locked} onClick={() => { haptic(); onChange({ kind: 'choice', value: o.id }); }}
            className={`flex min-h-[3rem] w-full items-start gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition ${cls}`}>
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold ${chosen || right ? 'bg-brand text-white dark:text-surface-2' : 'bg-surface-2'}`}>{o.id}</span>
            <span className="flex-1 pt-0.5">
              {o.text}
              {showFeedback && (chosen || right) && o.why && <span className="mt-1 block text-sm text-ink-soft">{o.why}</span>}
            </span>
            {right && <Check size={20} className="mt-1 shrink-0 text-emerald" />}
            {wrong && <X size={20} className="mt-1 shrink-0 text-danger" />}
          </button>
        );
      })}
    </div>
  );
}

function MatchInput({ q, value, onChange, locked, showFeedback }: { q: MatchQ; value?: Response; onChange: (r: Response) => void; locked?: boolean; showFeedback?: boolean }) {
  const v = value?.kind === 'match' ? value.value : {};
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="grid gap-3">
        {q.items.map((it, i) => {
          const ok = showFeedback && v[it.id] === it.answer;
          return (
            <div key={it.id} className={`rounded-xl border-2 p-3 ${showFeedback ? (ok ? 'border-emerald bg-emerald-soft' : 'border-danger bg-danger-soft') : 'border-line bg-surface'}`}>
              <p className="text-sm"><b>{i + 1}.</b> {it.text}</p>
              <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label={`${t('matchingPick')} ${i + 1}`}>
                {q.options.map((o) => (
                  <button key={o.id} type="button" role="radio" aria-checked={v[it.id] === o.id} disabled={locked}
                    onClick={() => onChange({ kind: 'match', value: { ...v, [it.id]: o.id } })}
                    className={`h-11 w-11 rounded-lg border-2 font-bold ${v[it.id] === o.id ? 'border-brand bg-brand text-white dark:text-surface-2' : 'border-line bg-surface'}`}>{o.id}</button>
                ))}
              </div>
              {showFeedback && <p className="mt-2 text-sm">{ok ? '' : `${t('correctAnswer')}: ${it.answer}. `}{it.explanation}</p>}
            </div>
          );
        })}
      </div>
      <ul className="grid content-start gap-1.5 rounded-xl bg-surface-2 p-3 text-sm">
        {q.options.map((o) => <li key={o.id}><b>{o.id})</b> {o.text}</li>)}
      </ul>
    </div>
  );
}

function ShortInput({ q, value, onChange, locked, showFeedback }: { q: ShortQ; value?: Response; onChange: (r: Response) => void; locked?: boolean; showFeedback?: boolean }) {
  const vals = value?.kind === 'short' ? value.value : q.parts.map(() => '');
  const g = showFeedback ? grade(q, value) : null;
  return (
    <div className="grid gap-3">
      {q.parts.map((p, i) => (
        <div key={i}>
          <label className="block text-sm">
            {p.label && <b className="mr-1">{p.label})</b>}{p.prompt}
            <input type="text" lang="ru" autoComplete="off" autoCapitalize="none" spellCheck={false} disabled={locked} value={vals[i] ?? ''} placeholder={t('typeAnswer')}
              onChange={(e) => { const next = [...vals]; next[i] = e.target.value; onChange({ kind: 'short', value: next }); }}
              className={`mt-1.5 block min-h-[3rem] w-full rounded-xl border-2 bg-surface px-3 ${g ? (g.perPart?.[i] ? 'border-emerald' : 'border-danger') : 'border-line focus:border-brand'}`} />
          </label>
          {g && !g.perPart?.[i] && <p className="mt-1 text-sm"><span className="text-ink-soft">{t('correctAnswer')}:</span> <b>{p.answer}</b></p>}
        </div>
      ))}
    </div>
  );
}

/** Explanation panel shown after checking. */
export function Feedback({ q, value }: { q: Question; value?: Response }) {
  const ok = isFullyCorrect(q, value);
  const lesson = q.lessonId ? LESSON_BY_ID[q.lessonId] : undefined;
  return (
    <Card className="mt-3 pop" tone={ok ? 'emerald' : 'danger'}>
      <p className="flex items-center gap-2 font-semibold">{ok ? <Check size={18} /> : <X size={18} />}{ok ? t('right') : t('wrongWas')}</p>
      <p className="mt-1.5 text-[0.97rem]">{q.explanation}</p>
      {q.rule && <p className="mt-2 text-sm"><b>{t('rule')}:</b> {q.rule}</p>}
      {lesson && (
        <button type="button" onClick={() => navigate(`lesson/${lesson.id}`)} className="mt-2 inline-flex min-h-[2.75rem] items-center gap-1.5 text-sm font-semibold text-brand">
          <BookOpen size={16} />{t('openLesson')}: {lesson.title}
        </button>
      )}
    </Card>
  );
}

export function ReadingPanel({ r }: { r: ReadingText }) {
  return (
    <Card className="font-serif-ru">
      <h3 className="mb-2 font-sans font-semibold">{r.title}</h3>
      <div className={`prose-ru text-[1.02rem] leading-relaxed ${r.kind === 'poetry' ? 'whitespace-pre-line' : ''}`}>
        {r.kind === 'poetry' ? <p>{r.body.join('\n')}</p> : r.body.map((p, i) => <p key={i} className="indent-6">{p}</p>)}
      </div>
      <p className="mt-3 font-sans text-xs text-ink-soft">{r.attribution}</p>
    </Card>
  );
}

/** Runs a list of questions one by one with immediate feedback; records answers. */
export function Quiz({ questions, onFinish, intro, reading }: { questions: Question[]; onFinish: (correct: number, total: number) => void; intro?: ReactNode; reading?: ReadingText }) {
  const [i, setI] = useState(0);
  const [value, setValue] = useState<Response | undefined>();
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState({ c: 0, n: 0 });
  const started = useRef(performance.now());
  const q = questions[i];
  if (!q) return null;
  const check = () => {
    const ok = isFullyCorrect(q, value);
    haptic(ok ? 'success' : 'error');
    recordAnswer({ qid: q.id, spec: q.spec, topic: q.topic, kind: q.kind, correct: ok, ms: Math.round(performance.now() - started.current) });
    setScore((s) => ({ c: s.c + (ok ? 1 : 0), n: s.n + 1 }));
    setChecked(true);
  };
  const next = () => {
    if (i + 1 >= questions.length) {
      onFinish(score.c, questions.length);
      return;
    }
    setI(i + 1);
    setValue(undefined);
    setChecked(false);
    started.current = performance.now();
    window.scrollTo({ top: 0 });
  };
  return (
    <div>
      {intro}
      <div className="mb-4 flex items-center gap-3">
        <Bar value={(i / questions.length) * 100} label={t('of', { a: i + 1, b: questions.length })} />
        <span className="shrink-0 text-sm text-ink-soft">{t('of', { a: i + 1, b: questions.length })}</span>
      </div>
      {reading && <div className="mb-4"><ReadingPanel r={reading} /></div>}
      <Card>
        <QuestionView key={q.id} q={q} value={value} onChange={setValue} locked={checked} showFeedback={checked} />
      </Card>
      {checked && <Feedback q={q} value={value} />}
      <div className="action-bar">
        {!checked
          ? <Button full onClick={check} disabled={!isAnswered(q, value)}>{t('check')}</Button>
          : <Button full onClick={next}>{i + 1 >= questions.length ? t('finish') : t('next')}</Button>}
      </div>
    </div>
  );
}

export function ResultCard({ correct, total, children }: { correct: number; total: number; children?: ReactNode }) {
  const pct = total ? Math.round((correct / total) * 100) : 0;
  return (
    <Card className="pop text-center">
      <p className="text-sm text-ink-soft">{t('resultTitle')}</p>
      <p className="mt-1 text-4xl font-bold">{pct}%</p>
      <p className="mt-1">{t('correctOf', { a: correct, b: total })} {plural(total, ['вопроса', 'вопросов', 'вопросов'])}</p>
      {children}
    </Card>
  );
}
