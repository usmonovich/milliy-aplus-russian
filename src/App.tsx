// App shell: routing, navigation, theme, toasts, update banner.
import { lazy, Suspense, useEffect, useState } from 'react';
import { BookOpen, ClipboardCheck, Dumbbell, Home as HomeIcon, Info, User } from 'lucide-react';
import { useStore } from './core/store';
import { t } from './i18n';
import { Logo, Wordmark, haptic, navigate, useRoute } from './ui/kit';
import { Home } from './screens/Home';
import { Onboarding } from './screens/Onboarding';
import { AcademyHome, AcademyScreen, LessonScreen, ModuleScreen } from './screens/Academy';
import { Diagnostic, MistakesScreen, PracticeHome, PracticeRun, ReadingRun, ReviewRun } from './screens/Practice';
import { ExamInfo, ExamReportScreen, ExamRunner, ExamsHome } from './screens/Exams';
import { ProfileHome, SettingsScreen, StatsScreen, AboutScreen } from './screens/Profile';
import { KnowledgeHome, FlashcardsScreen, SourcesScreen } from './screens/Knowledge';

const EssayStudio = lazy(() => import('./screens/Essay'));
const Library = lazy(() => import('./screens/Library'));
const Lab = lazy(() => import('./screens/Lab'));

const TABS = [
  { id: 'home', icon: HomeIcon, label: t('navHome'), match: ['home'] },
  { id: 'academy', icon: BookOpen, label: t('navAcademy'), match: ['academy', 'module', 'lesson', 'library', 'author', 'work', 'read'] },
  { id: 'practice', icon: Dumbbell, label: t('navPractice'), match: ['practice', 'train', 'review', 'mistakes', 'reading', 'diagnostic', 'cards', 'lab', 'essay'] },
  { id: 'exams', icon: ClipboardCheck, label: t('navExams'), match: ['exams', 'exam', 'examinfo'] },
  { id: 'profile', icon: User, label: t('navProfile'), match: ['profile', 'settings', 'stats', 'about', 'know', 'sources'] },
];

function Routes({ r }: { r: string[] }) {
  const [a, b, c] = r;
  switch (a) {
    case 'academy': return b ? <AcademyScreen key={b} id={b} /> : <AcademyHome />;
    case 'module': return <ModuleScreen key={b} id={b} />;
    case 'lesson': return <LessonScreen key={b} id={b} />;
    case 'practice': return <PracticeHome />;
    case 'train': return <PracticeRun key={r.join('/')} kind={b} arg={c} />;
    case 'review': return <ReviewRun />;
    case 'mistakes': return <MistakesScreen />;
    case 'reading': return <ReadingRun key={b} id={b} />;
    case 'diagnostic': return <Diagnostic />;
    case 'cards': return <FlashcardsScreen deck={b} />;
    case 'exams': return <ExamsHome />;
    case 'examinfo': return <ExamInfo />;
    case 'exam': return b === 'run' ? <ExamRunner /> : <ExamReportScreen id={c ?? b} />;
    case 'essay': case 'library': case 'author': case 'work': case 'read': case 'lab':
      return (
        <Suspense fallback={<div className="p-8 text-center text-ink-soft">…</div>}>
          {a === 'essay' ? <EssayStudio args={r.slice(1)} /> : a === 'lab' ? <Lab tool={b} /> : <Library route={r} />}
        </Suspense>
      );
    case 'know': return <KnowledgeHome />;
    case 'sources': return <SourcesScreen />;
    case 'profile': return <ProfileHome />;
    case 'settings': return <SettingsScreen />;
    case 'stats': return <StatsScreen />;
    case 'about': return <AboutScreen />;
    default: return <Home />;
  }
}

function useAppearance() {
  const st = useStore((s) => s.settings);
  useEffect(() => {
    const root = document.documentElement;
    if (st.theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', st.theme);
    const dark = st.theme === 'dark' || (st.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', dark);
    root.style.fontSize = `${17 * st.fontScale}px`;
    root.classList.toggle('reduce-motion', st.reduceMotion);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0d111c' : '#8a1e34');
  }, [st]);
}

export default function App() {
  const r = useRoute();
  const onboarded = useStore((s) => s.profile.onboarded);
  const [toastMsg, setToast] = useState<string | null>(null);
  const [update, setUpdate] = useState(false);
  useAppearance();

  useEffect(() => {
    const onToast = (e: Event) => setToast((e as CustomEvent<string>).detail);
    const onUpd = () => setUpdate(true);
    window.addEventListener('toast', onToast);
    window.addEventListener('sw-update', onUpd);
    return () => {
      window.removeEventListener('toast', onToast);
      window.removeEventListener('sw-update', onUpd);
    };
  }, []);
  useEffect(() => {
    if (!toastMsg) return;
    const id = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(id);
  }, [toastMsg]);

  if (!onboarded && r[0] !== 'diagnostic') return <Onboarding />;
  const fullscreen = (r[0] === 'exam' && r[1] === 'run') || r[0] === 'read';
  const activeTab = TABS.find((x) => x.match.includes(r[0]))?.id ?? 'home';

  return (
    <div className="md:flex">
      {!fullscreen && (
        <nav aria-label="Основная навигация" className="hide-on-kb fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-safe backdrop-blur md:sticky md:top-0 md:h-[100dvh] md:w-60 md:shrink-0 md:border-r md:border-t-0 md:pt-6">
          <div className="hidden items-center gap-2.5 px-5 pb-6 text-[15px] md:flex"><Logo size={34} /><Wordmark /></div>
          <ul className="mx-auto grid max-w-2xl grid-cols-5 md:max-w-none md:grid-cols-1 md:gap-1 md:px-3">
            {TABS.map((tab) => {
              const active = tab.id === activeTab;
              const Icon = tab.icon;
              return (
                <li key={tab.id}>
                  <button type="button" onClick={() => { if (!active) haptic(); navigate(tab.id); }} aria-current={active ? 'page' : undefined}
                    className={`flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium md:h-12 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-sm ${active ? 'text-brand md:bg-brand-soft' : 'text-ink-soft hover:text-ink'}`}>
                    <Icon size={24} strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
                    <span className="max-w-full truncate px-0.5">{tab.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      <main className="min-w-0 flex-1"><Routes r={r} /></main>
      {toastMsg && (
        <div className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-safe" role="status" aria-live="polite">
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-surface shadow-lg pop"><Info size={18} className="text-gold" aria-hidden="true" />{toastMsg}</div>
        </div>
      )}
      {update && (
        <div className="fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-6">
          <button type="button" onClick={() => window.dispatchEvent(new Event('apply-update'))} className="rounded-2xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-lg dark:text-surface-2">{t('updateReady')}</button>
        </div>
      )}
    </div>
  );
}
