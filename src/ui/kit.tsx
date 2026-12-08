// Shared design-system components and the hash router.
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { t } from '../i18n';

/* ---------------- router ---------------- */

export function navigate(path: string) {
  if (location.hash !== '#/' + path) location.hash = '/' + path;
  window.scrollTo(0, 0);
}
const parse = () => (location.hash.replace(/^#\/?/, '') || 'home').split('/').map(decodeURIComponent);
export function useRoute(): string[] {
  const [r, setR] = useState(parse);
  useEffect(() => {
    const f = () => setR(parse());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return r;
}

export function toast(message: string) {
  window.dispatchEvent(new CustomEvent('toast', { detail: message }));
}

export function haptic(kind: 'tap' | 'success' | 'error' = 'tap') {
  try {
    navigator.vibrate?.(kind === 'tap' ? 8 : kind === 'success' ? [10, 40, 10] : 30);
  } catch {
    /* unsupported */
  }
}

/* ---------------- layout ---------------- */

export function Screen({ title, back, right, children, wide }: { title?: string; back?: string | true; right?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`mx-auto w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} px-4 pb-nav fade-in`}>
      {title || back ? (
        <header className="sticky top-0 z-20 -mx-4 mb-3 bg-surface-2/90 px-4 pt-safe backdrop-blur">
          <div className="flex min-h-[3.5rem] items-center gap-2">
            {back && (
              <button type="button" aria-label={t('back')} onClick={() => (back === true ? history.back() : navigate(back))}
                className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-surface"><ArrowLeft size={22} /></button>
            )}
            <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{title}</h1>
            {right}
          </div>
        </header>
      ) : <div className="pt-safe" />}
      {children}
    </div>
  );
}

type Tone = 'brand' | 'emerald' | 'gold' | 'danger';

export function Card({ children, className = '', onClick, tone, label }: { children: ReactNode; className?: string; onClick?: () => void; tone?: Tone; label?: string }) {
  const toneCls = tone === 'brand' ? 'bg-brand text-white border-transparent dark:text-surface-2' : tone === 'emerald' ? 'bg-emerald-soft border-emerald/30' : tone === 'gold' ? 'border-gold/40 bg-gold/10' : tone === 'danger' ? 'bg-danger-soft border-danger/30' : 'bg-surface border-line';
  const cls = `rounded-2xl border p-4 ${toneCls} ${className}`;
  return onClick ? (
    <button type="button" aria-label={label} onClick={onClick} className={`${cls} block w-full text-left transition hover:shadow-md active:scale-[.99]`}>{children}</button>
  ) : <div className={cls}>{children}</div>;
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'emerald';
export function Button({ children, onClick, variant = 'primary', disabled, full, icon, className = '', label }: { children?: ReactNode; onClick?: () => void; variant?: BtnVariant; disabled?: boolean; full?: boolean; icon?: ReactNode; className?: string; label?: string }) {
  const v = {
    primary: 'bg-brand text-white hover:brightness-110 dark:text-surface-2',
    emerald: 'bg-emerald text-white hover:brightness-110 dark:text-surface-2',
    secondary: 'bg-surface border border-line hover:bg-brand-soft',
    ghost: 'hover:bg-brand-soft text-brand',
    danger: 'bg-danger text-white',
  }[variant];
  return (
    <button type="button" aria-label={label} onClick={onClick} disabled={disabled}
      className={`inline-flex min-h-[3rem] items-center justify-center gap-2 rounded-xl px-5 font-semibold transition active:scale-[.98] disabled:opacity-40 ${v} ${full ? 'w-full' : ''} ${className}`}>
      {icon}{children}
    </button>
  );
}

export function Chip({ children, active, onClick }: { children: ReactNode; active?: boolean; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`min-h-[2.6rem] shrink-0 rounded-full border px-4 text-sm font-medium transition ${active ? 'border-brand bg-brand text-white dark:text-surface-2' : 'border-line bg-surface hover:bg-brand-soft'}`}>
      {children}
    </button>
  );
}

export function Bar({ value, tone = 'brand', label }: { value: number; tone?: Tone; label?: string }) {
  const c = { brand: 'bg-brand', emerald: 'bg-emerald', gold: 'bg-gold', danger: 'bg-danger' }[tone];
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`h-full rounded-full ${c} transition-all`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Ring({ value, size = 92, label, children }: { value: number; size?: number; label: string; children?: ReactNode }) {
  const r = (size - 10) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${value}%`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="9" className="stroke-line" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-emerald transition-all"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, Math.max(0, value)) / 100)} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children ?? <span className="text-xl font-bold">{value}%</span>}</div>
    </div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-end justify-between gap-2">
      <h2 className="text-[13px] font-semibold uppercase tracking-wide text-ink-soft">{children}</h2>
      {right}
    </div>
  );
}

export function Badge({ children, tone = 'brand' }: { children: ReactNode; tone?: Tone | 'neutral' }) {
  const c = { brand: 'bg-brand-soft text-brand', emerald: 'bg-emerald-soft text-emerald', gold: 'bg-gold/15 text-gold', danger: 'bg-danger-soft text-danger', neutral: 'bg-surface-2 text-ink-soft border border-line' }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${c}`}>{children}</span>;
}

export function Collapse({ title, children, open: initial = false }: { title: ReactNode; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <div className="rounded-2xl border border-line bg-surface">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[3rem] w-full items-center justify-between gap-2 px-4 py-3 text-left font-semibold">
        <span>{title}</span><ChevronDown size={20} className={`shrink-0 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="border-t border-line px-4 py-3">{children}</div>}
    </div>
  );
}

/** Renders text, putting the given words in bold highlight (for «выделенное слово»). */
export function Highlighted({ text, words }: { text: string; words?: string[] }) {
  if (!words?.length) return <>{text}</>;
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  return <>{text.split(re).map((part, i) => (words.includes(part) ? <strong key={i} className="rounded bg-gold/25 px-0.5 underline decoration-2 underline-offset-2">{part}</strong> : part))}</>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-line p-6 text-center text-ink-soft">{children}</div>;
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <defs><linearGradient id="lg-ru" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a3243f" /><stop offset="1" stopColor="#5e1224" /></linearGradient></defs>
      <rect width="64" height="64" rx="15" fill="url(#lg-ru)" />
      <circle cx="32" cy="32" r="17.5" fill="none" stroke="#10b981" strokeWidth="5.5" strokeLinecap="round" />
      <text x="32" y="40.5" textAnchor="middle" fontFamily="Georgia, 'PT Serif', serif" fontSize="23" fontWeight="700" fill="#fff">Я</text>
      <circle cx="46.5" cy="17.5" r="4.6" fill="#eab308" />
    </svg>
  );
}

export function Wordmark() {
  return <span className="font-semibold tracking-tight">Milliy <b className="text-emerald">A+</b> Russian</span>;
}
