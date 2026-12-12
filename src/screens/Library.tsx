// Literature library: author and work catalogue, and a reader for public-domain
// texts that are loaded on demand (not part of the initial bundle).
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bookmark, Maximize2, Minimize2, Search, Settings2 } from 'lucide-react';
import { AUTHORS, AUTHOR_BY_ID, LESSONS, LIBRARY, WORKS, WORK_BY_ID } from '../content';
import { SPEC_CODES } from '../content/spec';
import { SOURCE_BY_ID } from '../content/sources';
import type { LibraryText } from '../content/library/types';
import { setState, useStore, type ReadingState } from '../core/store';
import { t } from '../i18n';
import { Badge, Button, Card, Chip, Empty, Screen, SectionTitle, navigate } from '../ui/kit';
import { fold } from '../ui/logic';

const loaders = import.meta.glob<{ default: LibraryText }>('../content/library/texts/*.ts');
function loadText(id: string): Promise<LibraryText | null> {
  const key = Object.keys(loaders).find((k) => k.endsWith(`/${id}.ts`));
  return key ? loaders[key]().then((m) => m.default) : Promise.resolve(null);
}

export default function Library({ route }: { route: string[] }) {
  const [a, b] = route;
  if (a === 'author' && b) return <AuthorView id={b} />;
  if (a === 'work' && b) return <WorkView id={b} />;
  if (a === 'read' && b) return <Reader key={b} id={b} />;
  return <Catalogue />;
}

function Catalogue() {
  const [tab, setTab] = useState<'authors' | 'works' | 'texts'>('authors');
  const [q, setQ] = useState('');
  const reading = useStore((s) => s.reading);
  const f = fold(q);
  const authors = AUTHORS.filter((x) => !f || fold(`${x.name} ${x.short}`).includes(f));
  const works = WORKS.filter((x) => !f || fold(`${x.title} ${AUTHOR_BY_ID[x.authorId]?.short ?? ''}`).includes(f));
  const texts = LIBRARY.filter((x) => !f || fold(`${x.title} ${AUTHOR_BY_ID[x.authorId]?.short ?? ''}`).includes(f));
  const groups = ['2.1', '2.2', '2.3', '2.4', '2.5'] as const;
  return (
    <Screen title={t('libraryTitle')} back="academy">
      <label className="relative block">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <input type="search" lang="ru" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} aria-label={t('search')} className="min-h-[3rem] w-full rounded-xl border-2 border-line bg-surface pl-10 pr-3 focus:border-brand" />
      </label>
      <div className="my-3 flex gap-2 overflow-x-auto no-scrollbar">
        <Chip active={tab === 'authors'} onClick={() => setTab('authors')}>{t('authors')} ({AUTHORS.length})</Chip>
        <Chip active={tab === 'works'} onClick={() => setTab('works')}>{t('works')} ({WORKS.length})</Chip>
        <Chip active={tab === 'texts'} onClick={() => setTab('texts')}>{t('libTexts', { n: LIBRARY.length })}</Chip>
      </div>
      {tab === 'authors' && (authors.length ? groups.map((g) => {
        const list = authors.filter((x) => x.spec === g);
        if (!list.length) return null;
        return (
          <div key={g}>
            <SectionTitle>{SPEC_CODES[g]}</SectionTitle>
            <div className="grid gap-2">
              {list.map((x) => (
                <Card key={x.id} onClick={() => navigate(`author/${x.id}`)}>
                  <div className="flex items-center justify-between gap-2"><div><p className="font-semibold">{x.short}</p><p className="text-sm text-ink-soft">{x.years}</p></div>{x.overview && <Badge tone="neutral">{t('overview')}</Badge>}</div>
                </Card>
              ))}
            </div>
          </div>
        );
      }) : <Empty>{t('nothingFound')}</Empty>)}
      {tab === 'works' && (works.length ? (
        <div className="grid gap-2">
          {works.map((w) => (
            <Card key={w.id} onClick={() => navigate(`work/${w.id}`)}>
              <p className="font-semibold">«{w.title}»</p>
              <p className="text-sm text-ink-soft">{AUTHOR_BY_ID[w.authorId]?.short} · {w.genre}{w.year ? ` · ${w.year}` : ''}</p>
              {w.mustRead && <div className="mt-1.5"><Badge tone="gold">{t('mustRead')}</Badge></div>}
            </Card>
          ))}
        </div>
      ) : <Empty>{t('nothingFound')}</Empty>)}
      {tab === 'texts' && (texts.length ? (
        <div className="grid gap-2">
          {texts.map((x) => (
            <Card key={x.id} onClick={() => navigate(`read/${x.id}`)}>
              <p className="font-semibold">«{x.title}»</p>
              <p className="text-sm text-ink-soft">{AUTHOR_BY_ID[x.authorId]?.short}{x.year ? ` · ${x.year}` : ''}{reading[x.id]?.done ? ' · ' + t('libDone') : reading[x.id] ? ' · ' + t('libStarted') : ''}</p>
            </Card>
          ))}
        </div>
      ) : <Empty>{t('nothingFound')}</Empty>)}
    </Screen>
  );
}

function AuthorView({ id }: { id: string }) {
  const a = AUTHOR_BY_ID[id];
  if (!a) return <Screen title="" back="library"><Empty>—</Empty></Screen>;
  return (
    <Screen title={a.short} back="library">
      <p className="text-xl font-semibold">{a.name}</p>
      <p className="text-ink-soft">{a.years}{a.movement ? ` · ${a.movement}` : ''}</p>
      <div className="mt-2 flex flex-wrap gap-2"><Badge>{SPEC_CODES[a.spec]}</Badge>{a.overview && <Badge tone="neutral">{t('overview')}</Badge>}</div>
      <SectionTitle>{t('libFacts')}</SectionTitle>
      <ul className="list-disc space-y-1.5 pl-5">{a.facts.map((f, i) => <li key={i}>{f}</li>)}</ul>
      {a.themes.length > 0 && <><SectionTitle>{t('libAuthorThemes')}</SectionTitle><div className="flex flex-wrap gap-2">{a.themes.map((x) => <Badge key={x} tone="neutral">{x}</Badge>)}</div></>}
      <SectionTitle>{t('works')}</SectionTitle>
      <div className="grid gap-2">
        {a.works.map((wid) => { const w = WORK_BY_ID[wid]; return w ? <Card key={wid} onClick={() => navigate(`work/${wid}`)}><p className="font-medium">«{w.title}»</p><p className="text-sm text-ink-soft">{w.genre}{w.year ? ` · ${w.year}` : ''}</p></Card> : null; })}
      </div>
      <Sources ids={a.sourceIds} />
    </Screen>
  );
}

function WorkView({ id }: { id: string }) {
  const w = WORK_BY_ID[id];
  if (!w) return <Screen title="" back="library"><Empty>—</Empty></Screen>;
  const a = AUTHOR_BY_ID[w.authorId];
  const lessons = LESSONS.filter((l) => l.academy === 'lit' && (l.title.includes(w.title) || l.intro.includes(`«${w.title}»`)));
  const lib = LIBRARY.find((x) => x.workId === w.id || x.id === w.libraryId);
  return (
    <Screen title={`«${w.title}»`} back={a ? `author/${a.id}` : 'library'}>
      <p className="text-ink-soft">{a?.name} · {w.genre}{w.year ? ` · ${w.year}` : ''}</p>
      <div className="mt-2 flex flex-wrap gap-2">{w.mustRead && <Badge tone="gold">{t('mustRead')}</Badge>}<Badge>{SPEC_CODES[w.spec]}</Badge></div>
      {lib && <Button className="mt-3" full onClick={() => navigate(`read/${lib.id}`)}>{t('readNow')}</Button>}
      {w.readUrl && <a href={w.readUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-[2.75rem] items-center font-semibold text-brand underline">{t('externalRead')}</a>}
      {w.summary && <><SectionTitle>{t('libSummary')}</SectionTitle><p className="leading-relaxed">{w.summary}</p><p className="mt-1 text-xs text-ink-soft">{t('libSummaryNote')}</p></>}
      {w.characters?.length ? (
        <><SectionTitle>{t('libCharacters')}</SectionTitle>
          <div tabIndex={0} role="region" aria-label={t('libCharacters')} className="overflow-x-auto rounded-xl border border-line"><table className="w-full text-sm"><tbody>{w.characters.map((c) => <tr key={c.name} className="border-b border-line bg-surface last:border-0"><th scope="row" className="px-3 py-2 text-left align-top font-semibold">{c.name}</th><td className="px-3 py-2">{c.role}</td></tr>)}</tbody></table></div></>
      ) : null}
      {w.themes?.length ? <><SectionTitle>{t('libThemes')}</SectionTitle><ul className="list-disc space-y-1 pl-5">{w.themes.map((x) => <li key={x}>{x}</li>)}</ul></> : null}
      {w.problems?.length ? <><SectionTitle>{t('libProblems')}</SectionTitle><ul className="list-disc space-y-1 pl-5">{w.problems.map((x) => <li key={x}>{x}</li>)}</ul></> : null}
      {lessons.length > 0 && <><SectionTitle>{t('libLessons')}</SectionTitle><div className="grid gap-2">{lessons.map((l) => <Card key={l.id} onClick={() => navigate(`lesson/${l.id}`)}><p className="font-medium">{l.title}</p></Card>)}</div></>}
      <Sources ids={w.sourceIds} />
    </Screen>
  );
}

function Sources({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return (
    <>
      <SectionTitle>{t('sources')}</SectionTitle>
      <ul className="space-y-1 text-sm text-ink-soft">{ids.map((s) => <li key={s}>{SOURCE_BY_ID[s]?.title}</li>)}</ul>
    </>
  );
}

const READER_BG = { auto: 'bg-surface text-ink', light: 'reader-light', sepia: 'reader-sepia', dark: 'reader-dark' };

function Reader({ id }: { id: string }) {
  const [text, setText] = useState<LibraryText | null | undefined>(undefined);
  const rs = useStore((s) => s.reading[id]);
  const cfg = useStore((s) => s.settings.reader);
  const [panel, setPanel] = useState<'none' | 'settings' | 'search' | 'notes'>('none');
  const [focus, setFocus] = useState(false);
  const [q, setQ] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const section = rs?.section ?? 0;

  useEffect(() => { void loadText(id).then(setText); }, [id]);
  const patch = (p: Partial<ReadingState>) => setState((s) => {
    const base: ReadingState = s.reading[id] ?? { section: 0, scroll: 0, bookmarks: [], notes: '', updatedAt: 0 };
    return { ...s, reading: { ...s.reading, [id]: { ...base, ...p, updatedAt: Date.now() } } };
  });
  // restore the reading position once the text is rendered
  useEffect(() => {
    if (text && rs?.scroll) requestAnimationFrame(() => window.scrollTo(0, rs.scroll));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, section]);
  useEffect(() => {
    let tm: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => { clearTimeout(tm); tm = setTimeout(() => patch({ scroll: Math.round(window.scrollY) }), 400); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { clearTimeout(tm); window.removeEventListener('scroll', onScroll); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const setCfg = (p: Partial<typeof cfg>) => setState((s) => ({ ...s, settings: { ...s.settings, reader: { ...s.settings.reader, ...p } } }));

  const hits = useMemo(() => {
    if (!text || fold(q).length < 2) return [];
    const f = fold(q);
    return text.body.flatMap((sec, i) => sec.text.split('\n').filter((line) => fold(line).includes(f)).map((line) => ({ i, line }))).slice(0, 30);
  }, [text, q]);

  if (text === undefined) return <div className="p-8 text-center text-ink-soft">…</div>;
  if (text === null) return <Screen title="" back="library"><Empty>{t('libNotFound')}</Empty></Screen>;
  const sec = text.body[Math.min(section, text.body.length - 1)];
  const author = AUTHOR_BY_ID[text.authorId];
  const words = text.body.reduce((n, s) => n + s.text.split(/\s+/).length, 0);

  return (
    <div className={`min-h-[100dvh] ${READER_BG[cfg.theme]}`}>
      {!focus && (
        <header className="sticky top-0 z-20 border-b border-line/60 bg-inherit pt-safe">
          <div className="mx-auto flex min-h-[3.5rem] max-w-2xl items-center gap-1 px-2">
            <button type="button" aria-label={t('back')} onClick={() => history.back()} className="grid h-11 w-11 place-items-center rounded-full"><ArrowLeft size={22} /></button>
            <p className="min-w-0 flex-1 truncate font-semibold">«{text.title}»</p>
            <button type="button" aria-label={t('search')} onClick={() => setPanel(panel === 'search' ? 'none' : 'search')} className="grid h-11 w-11 place-items-center rounded-full"><Search size={20} /></button>
            <button type="button" aria-label={t('bookmark')} onClick={() => patch({ bookmarks: [...(rs?.bookmarks ?? []), { section, scroll: Math.round(window.scrollY), label: sec.title ?? text.title, at: Date.now() }] })} className="grid h-11 w-11 place-items-center rounded-full"><Bookmark size={20} /></button>
            <button type="button" aria-label={t('readerSettings')} onClick={() => setPanel(panel === 'settings' ? 'none' : 'settings')} className="grid h-11 w-11 place-items-center rounded-full"><Settings2 size={20} /></button>
            <button type="button" aria-label={t('focusMode')} onClick={() => setFocus(true)} className="grid h-11 w-11 place-items-center rounded-full"><Maximize2 size={20} /></button>
          </div>
          {panel === 'settings' && (
            <div className="mx-auto grid max-w-2xl gap-3 px-4 pb-4 text-sm">
              <label className="flex items-center gap-3">{t('fontSize')}<input type="range" min={15} max={28} value={cfg.size} onChange={(e) => setCfg({ size: Number(e.target.value) })} className="flex-1" /></label>
              <label className="flex items-center gap-3">{t('lineHeight')}<input type="range" min={1.3} max={2.2} step={0.1} value={cfg.leading} onChange={(e) => setCfg({ leading: Number(e.target.value) })} className="flex-1" /></label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.serif} onChange={(e) => setCfg({ serif: e.target.checked })} className="h-5 w-5" />{t('serif')}</label>
              <div className="flex flex-wrap gap-2">{(['auto', 'light', 'sepia', 'dark'] as const).map((th) => <Chip key={th} active={cfg.theme === th} onClick={() => setCfg({ theme: th })}>{t(`readerTheme_${th}` as const)}</Chip>)}</div>
              <Button variant="secondary" onClick={() => setPanel('notes')}>{t('notesAndBookmarks')}</Button>
            </div>
          )}
          {panel === 'search' && (
            <div className="mx-auto max-w-2xl px-4 pb-4">
              <input type="search" lang="ru" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('readerSearchPh')} aria-label={t('readerSearch')} className="min-h-[3rem] w-full rounded-xl border-2 border-line bg-surface px-3 text-ink" />
              <ul className="mt-2 max-h-60 overflow-y-auto text-sm">
                {hits.map((h, k) => <li key={k}><button type="button" className="w-full py-2 text-left" onClick={() => { patch({ section: h.i, scroll: 0 }); setPanel('none'); }}>{text.body[h.i].title ? `${text.body[h.i].title}: ` : ''}{h.line}</button></li>)}
                {q.length >= 2 && hits.length === 0 && <li className="py-2 opacity-70">{t('nothingFound')}</li>}
              </ul>
            </div>
          )}
          {panel === 'notes' && (
            <div className="mx-auto grid max-w-2xl gap-2 px-4 pb-4 text-sm">
              <p className="font-semibold">{t('bookmarks')}</p>
              {(rs?.bookmarks ?? []).length === 0 && <p className="opacity-70">{t('bookmarksEmpty')}</p>}
              {(rs?.bookmarks ?? []).map((b, k) => (
                <div key={b.at} className="flex items-center gap-2">
                  <button type="button" className="min-h-[2.75rem] flex-1 text-left underline" onClick={() => { patch({ section: b.section, scroll: b.scroll }); setPanel('none'); setTimeout(() => window.scrollTo(0, b.scroll), 50); }}>{b.label} · {new Date(b.at).toLocaleDateString('ru-RU')}</button>
                  <button type="button" aria-label={t('delete')} className="px-2" onClick={() => patch({ bookmarks: (rs?.bookmarks ?? []).filter((_, j) => j !== k) })}>✕</button>
                </div>
              ))}
              <label className="mt-2 font-semibold">{t('notes')}<textarea lang="ru" value={rs?.notes ?? ''} onChange={(e) => patch({ notes: e.target.value })} className="mt-1 min-h-[6rem] w-full rounded-xl border-2 border-line bg-surface p-2 font-normal text-ink" /></label>
            </div>
          )}
        </header>
      )}
      {focus && <button type="button" aria-label={t('exitFocus')} onClick={() => setFocus(false)} className="fixed right-3 top-3 z-30 grid h-11 w-11 place-items-center rounded-full bg-black/10 pt-safe"><Minimize2 size={20} /></button>}
      <div ref={box} className="mx-auto max-w-2xl px-5 py-6 pb-24">
        <p className="text-sm opacity-70">{author?.name}{text.year ? ` · ${text.year}` : ''} · {t('readMinutes', { n: Math.max(1, Math.round(words / 180)) })}</p>
        {text.body.length > 1 && (
          <select aria-label={t('chapter')} value={section} onChange={(e) => { patch({ section: Number(e.target.value), scroll: 0 }); window.scrollTo(0, 0); }} className="mt-3 min-h-[3rem] w-full rounded-xl border-2 border-line bg-surface px-3 text-ink">
            {text.body.map((s, i) => <option key={i} value={i}>{s.title ?? t('partN', { n: i + 1 })}</option>)}
          </select>
        )}
        {sec.title && <h2 className="mt-6 text-xl font-semibold">{sec.title}</h2>}
        <div className={`mt-4 whitespace-pre-wrap ${cfg.serif ? 'font-serif-ru' : ''}`} style={{ fontSize: cfg.size, lineHeight: cfg.leading }} lang="ru">{sec.text}</div>
        <div className="mt-8 flex gap-2">
          {section > 0 && <Button variant="secondary" onClick={() => { patch({ section: section - 1, scroll: 0 }); window.scrollTo(0, 0); }}>{t('prev')}</Button>}
          {section < text.body.length - 1
            ? <Button full onClick={() => { patch({ section: section + 1, scroll: 0 }); window.scrollTo(0, 0); }}>{t('next')}</Button>
            : <Button full variant="emerald" onClick={() => { patch({ done: true }); navigate('library'); }}>{t('markRead')}</Button>}
        </div>
        <p className="mt-8 text-xs opacity-70">{t('textSource')}: <a className="underline" href={text.source} target="_blank" rel="noopener noreferrer">{text.source}</a>. {text.rights}</p>
      </div>
    </div>
  );
}
