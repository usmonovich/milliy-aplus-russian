import { useState } from 'react';
import { setState } from '../core/store';
import { t } from '../i18n';
import { Button, Card, Chip, Logo, Wordmark, navigate } from '../ui/kit';
import type { Profile } from '../core/store';

const GOALS: Profile['goal'][] = ['A+', 'A', 'B+', 'B', 'C+', 'C'];

export function Onboarding() {
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<Profile['goal']>('A+');
  const [date, setDate] = useState('');
  const [minutes, setMinutes] = useState(45);

  const finish = (diagnostic: boolean) => {
    setState((s) => ({ ...s, profile: { ...s.profile, onboarded: true, goal, minutes, examDate: date || undefined } }), true);
    navigate(diagnostic ? 'diagnostic' : 'academy');
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-xl flex-col px-5 pt-safe pb-safe fade-in">
      <div className="flex items-center gap-2.5 pt-6"><Logo size={40} /><Wordmark /></div>
      {step === 0 && (
        <div className="flex flex-1 flex-col justify-center py-8">
          <h1 className="text-3xl font-bold leading-tight">{t('obTitle')}</h1>
          <p className="mt-4 text-lg text-ink-soft">{t('obText')}</p>
          <Card className="mt-6 text-sm" tone="gold">{t('obNotOfficial')}</Card>
          <div className="mt-8 grid gap-3">
            <Button full onClick={() => setStep(1)}>{t('start')}</Button>
            <Button full variant="ghost" onClick={() => finish(false)}>{t('obSkip')}</Button>
          </div>
        </div>
      )}
      {step === 1 && (
        <div className="flex flex-1 flex-col py-8">
          <h2 className="text-xl font-semibold">{t('obGoal')}</h2>
          <div className="mt-3 flex flex-wrap gap-2">{GOALS.map((g) => <Chip key={g} active={goal === g} onClick={() => setGoal(g)}>{g}</Chip>)}</div>
          <label className="mt-8 block">
            <span className="text-xl font-semibold">{t('obDate')}</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-3 block min-h-[3rem] w-full rounded-xl border-2 border-line bg-surface px-3" />
          </label>
          <h2 className="mt-8 text-xl font-semibold">{t('obMinutes')}</h2>
          <div className="mt-3 flex flex-wrap gap-2">{[20, 30, 45, 60, 90, 120].map((m) => <Chip key={m} active={minutes === m} onClick={() => setMinutes(m)}>{t('minutes', { n: m })}</Chip>)}</div>
          <div className="mt-auto grid gap-3 pt-10">
            <Button full onClick={() => finish(true)}>{t('obDiagnostic')}</Button>
            <Button full variant="secondary" onClick={() => finish(false)}>{t('obSkip')}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
