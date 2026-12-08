import { useMemo, useState } from 'react';
import { RotateCcw, Search, Star } from 'lucide-react';
import { FLASHCARDS } from '../content';
import { SOURCES } from '../content/sources';
import type { Flashcard } from '../content/types';
import { isDue } from '../core/engine';
import { reviewFlashcard, today, toggleFavorite, useStore, getState } from '../core/store';
import { t } from '../i18n';
import { Badge, Button, Card, Chip, Empty, Screen, SectionTitle, navigate } from '../ui/kit';
import { search } from '../ui/logic';

const KIND_LABEL = { lesson: 'урок', term: 'термин', card: 'карточка', author: 'автор', work: 'произведение' };

export function KnowledgeHome() {
  const [q, setQ] = useState('');
  const hits = useMemo(() => search(q), [q]);
  return (
    <Screen title={t('knowledgeTitle')} back="profile">
      <label className="relative block">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <input type="search" lang="ru" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('search')} className="min-h-[3rem] w-full rounded-xl border-2 border-line bg-surface pl-10 pr-3 focus:border-brand" />
      </label>
      <p className="mt-1.5 text-xs text-ink-soft">Поиск не различает «е» и «ё» и регистр букв.</p>
      <div className="mt-3 grid gap-2">
        {q.trim().length >= 2 && hits.length === 0 && <Empty>{t('nothingFound')}</Empty>}
        {hits.map((h, i) => (
          <Card key={i} onClick={() => navigate(h.href)}>
            <div className="flex items-start justify-between gap-2"><p className="font-semibold">{h.title}</p><Badge tone="neutral">{KIND_LABEL[h.kind]}</Badge></div>
            <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">{h.snippet}</p>
          </Card>
        ))}
      </div>
      {q.trim().length < 2 && (
        <div className="grid gap-2">
          <Card onClick={() => navigate('cards')}><p className="font-semibold">{t('flashcards')}</p><p className="text-sm text-ink-soft">{FLASHCARDS.length} карточек</p></Card>
          <Card onClick={() => navigate('library')}><p className="font-semibold">{t('libraryTitle')}</p><p className="text-sm text-ink-soft">{t('authors')} и {t('works').toLowerCase()}</p></Card>
          <Card onClick={() => navigate('examinfo')}><p className="font-semibold">{t('examInfo')}</p><p className="text-sm text-ink-soft">Структура, критерии эссе, уровни</p></Card>
          <Card onClick={() => navigate('sources')}><p className="font-semibold">{t('sources')}</p><p className="text-sm text-ink-soft">Официальные документы и справочники</p></Card>
        </div>
      )}
    </Screen>
  );
}

const DECKS: { id: Flashcard['deck'] | 'all' | 'fav'; label: string }[] = [
  { id: 'all', label: 'Все' }, { id: 'fav', label: 'Избранные' }, { id: 'stress', label: 'Ударение' }, { id: 'spelling', label: 'Орфография' },
  { id: 'grammar', label: 'Грамматика' }, { id: 'paronyms', label: 'Паронимы' }, { id: 'phrases', label: 'Фразеологизмы' }, { id: 'vocab', label: 'Лексика' },
  { id: 'authors', label: 'Авторы' }, { id: 'works', label: 'Произведения' }, { id: 'characters', label: 'Персонажи' }, { id: 'terms', label: 'Термины' },
  { id: 'meters', label: 'Стихосложение' }, { id: 'movements', label: 'Направления' }, { id: 'essay', label: 'Эссе' },
];

/**
 * Renders stress notation: inside a lowercase word one capital vowel marks the stress
 * (e.g. «звонИт» → звон<u>и</u>т). Words written fully in capitals are left as they are.
 */
export function StressText({ text }: { text: string }) {
  const parts = text.split(/([а-яёА-ЯЁ]+)/);
  return (
    <>
      {parts.map((p, i) => {
        const m = p.match(/^([а-яё]*)([АЕЁИОУЫЭЮЯ])([а-яё]*)$/);
        if (!m || (!m[1] && !m[3]) || p.length < 2) return <span key={i}>{p}</span>;
        return <span key={i}>{m[1]}<span className="stress">{m[2].toLowerCase()}</span>{m[3]}</span>;
      })}
    </>
  );
}

export function FlashcardsScreen({ deck: initial }: { deck?: string }) {
  const s = useStore((x) => x);
  const [deck, setDeck] = useState<string>(initial ?? 'all');
  const [flip, setFlip] = useState(false);
  const [round, setRound] = useState(0);
  const d = today();
  const queue = useMemo(() => {
    const st = getState();
    const cards = FLASHCARDS.filter((c) => (deck === 'all' ? true : deck === 'fav' ? st.favorites.includes(c.id) : c.deck === deck));
    const due = cards.filter((c) => { const k = st.srs[`f:${c.id}`]; return !k || isDue(k, d); });
    return due.sort((a, b) => (st.srs[`f:${a.id}`]?.box ?? -1) - (st.srs[`f:${b.id}`]?.box ?? -1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck, round, d]);
  const card = queue[0];
  const answer = (known: boolean) => { reviewFlashcard(card.id, known); setFlip(false); setRound(round + 1); };
  const known = FLASHCARDS.filter((c) => (s.srs[`f:${c.id}`]?.box ?? 0) >= 3).length;
  return (
    <Screen title={t('flashcards')} back="practice">
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 no-scrollbar">
        {DECKS.filter((x) => x.id === 'all' || x.id === 'fav' || FLASHCARDS.some((c) => c.deck === x.id)).map((x) => <Chip key={x.id} active={deck === x.id} onClick={() => { setDeck(x.id); setFlip(false); }}>{x.label}</Chip>)}
      </div>
      <p className="mb-3 text-sm text-ink-soft">Выучено: {known} из {FLASHCARDS.length} · сегодня в очереди: {queue.length}</p>
      {!card ? <Empty>{t('nothingDue')}</Empty> : (
        <>
          <button type="button" onClick={() => setFlip(!flip)} aria-label="Перевернуть карточку" className="block min-h-[16rem] w-full rounded-3xl border-2 border-line bg-surface p-6 text-center shadow-sm transition active:scale-[.99]">
            <Badge tone="neutral">{DECKS.find((x) => x.id === card.deck)?.label}</Badge>
            <p className="mt-6 text-2xl font-semibold">{card.deck === 'stress' ? (flip ? <StressText text={card.front} /> : card.front.toLowerCase()) : card.front}</p>
            {flip ? <p className="mt-5 whitespace-pre-line text-lg leading-relaxed">{card.deck === 'stress' ? <StressText text={card.back} /> : card.back}</p> : <p className="mt-6 text-sm text-ink-soft">Нажмите, чтобы увидеть ответ</p>}
          </button>
          <div className="mt-3 flex justify-center">
            <button type="button" onClick={() => toggleFavorite(card.id)} aria-pressed={s.favorites.includes(card.id)} className="inline-flex min-h-[2.75rem] items-center gap-1.5 text-sm text-ink-soft"><Star size={16} className={s.favorites.includes(card.id) ? 'fill-gold text-gold' : ''} aria-hidden="true" />{s.favorites.includes(card.id) ? t('unfavorite') : t('favorite')}</button>
          </div>
          {flip && (
            <div className="action-bar grid grid-cols-2 gap-2">
              <Button variant="secondary" icon={<RotateCcw size={18} />} onClick={() => answer(false)}>Не знаю</Button>
              <Button variant="emerald" onClick={() => answer(true)}>Знаю</Button>
            </div>
          )}
        </>
      )}
    </Screen>
  );
}

const LEVEL = { listed: 'в каталоге', accessed: 'открыт', reviewed: 'нужные разделы прочитаны', full: 'прочитан полностью', inaccessible: 'недоступен' };

export function SourcesScreen() {
  return (
    <Screen title={t('sources')} back="know">
      <p className="mb-3 text-sm text-ink-soft">Для каждого источника указано, что с ним было сделано при подготовке материалов.</p>
      {(['official', 'law', 'dictionary', 'academic', 'textbook', 'text'] as const).map((cat) => {
        const list = SOURCES.filter((x) => x.category === cat);
        if (!list.length) return null;
        return (
          <div key={cat}>
            <SectionTitle>{{ official: 'Официальные документы', law: 'Законодательство', dictionary: 'Словари и справочники', academic: 'Академические ресурсы', textbook: 'Учебная литература', text: 'Тексты произведений' }[cat]}</SectionTitle>
            <div className="grid gap-2">
              {list.map((x) => (
                <Card key={x.id}>
                  <p className="font-medium">{x.title}</p>
                  <p className="mt-0.5 text-sm text-ink-soft">{x.org ? `${x.org} · ` : ''}{x.published ?? ''}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2"><Badge tone={x.level === 'full' || x.level === 'reviewed' ? 'emerald' : x.level === 'inaccessible' ? 'danger' : 'neutral'}>{LEVEL[x.level]}</Badge>
                    {x.url && <a href={x.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand underline">ссылка</a>}</div>
                  {x.supports && <p className="mt-1.5 text-sm">{x.supports}</p>}
                </Card>
              ))}
            </div>
          </div>
        );
      })}
    </Screen>
  );
}
