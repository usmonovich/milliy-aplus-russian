// Source registry. `level` records what was actually done with a source while
// building the app; nothing is marked 'full' or 'reviewed' unless it was read.
import type { Source } from './types';

const ACC = '2026-12-06';

export const SOURCES: Source[] = [
  /* ---------------- official ---------------- */
  {
    id: 'spec-2025', category: 'official', level: 'full', accessed: ACC, published: '2025-04-28',
    title: 'Спецификация варианта тестовых заданий национальной системы тестирования по русскому языку и литературе',
    org: 'Агентство по оценке знаний и квалификаций (UZBMB)',
    url: 'https://api-portal.gov.uz/uploads/165/2025/04/28/4945ea19-5b07-3ea4-1a6d-1cb2ea8cf79a_media_.pdf',
    sections: 'Разделы I–IX и список произведений для обязательного прочтения (весь документ)',
    supports: 'Структура варианта (45 заданий, 180 минут), виды заданий З-1, З-2, О-1, О-2, элементы содержания 1.1–3.1, списки авторов и произведений, когнитивные уровни, модель Раша',
  },
  {
    id: 'spec-section', category: 'official', level: 'full', accessed: ACC, published: '2026-11-30',
    title: 'Раздел «Milliy test tizimi spetsifikatsiyasi» (перечень спецификаций по предметам)',
    org: 'UZBMB, gov.uz', url: 'https://gov.uz/oz/uzbmb/sections/view/49468',
    sections: 'Таблица документов; строка 4 «Rus tili va adabiyot» ссылается на spec-2025',
    supports: 'Спецификация 2025 года остаётся действующей на 06.12.2026',
  },
  {
    id: 'spec-news-2026', category: 'official', level: 'full', accessed: ACC, published: '2026-11-30',
    title: 'Опубликована спецификация национальной тестовой системы', org: 'UZBMB, gov.uz',
    url: 'https://gov.uz/ru/uzbmb/news/view/254276', supports: 'Дата объявления действующих спецификаций (30.11.2026)',
  },
  {
    id: 'sample-2026', category: 'official', level: 'full', accessed: ACC, published: '2026-11-17',
    title: 'Образцы тестовых заданий: Русский язык и литература (форма T-122, 13 с.)', org: 'UZBMB',
    url: 'https://api-portal.gov.uz/uploads/165/2026/11/17/d24ab443-cb86-4c6b-67da-686d83624155_media_.pdf',
    sections: 'Все 45 заданий',
    supports: 'Порядок и формат заданий 1–45, деление заданий 40–44 на пункты a и b, формат задания 45 (эссе)',
    copyright: 'Официальный документ; задания в приложении не воспроизводятся, используются только как образец формата',
  },
  {
    id: 'sample-news-2026', category: 'official', level: 'full', accessed: ACC, published: '2026-11-30',
    title: 'Опубликованы образцы тестовых заданий национальной тестовой системы', org: 'UZBMB, gov.uz',
    url: 'https://gov.uz/ru/uzbmb/news/view/254277',
  },
  {
    id: 'essay-criteria-2025', category: 'official', level: 'full', accessed: ACC, published: '2025-10-24',
    title: 'Критерии оценивания письменной работы (эссе) по русскому языку и литературе для получения сертификата национальной тестовой системы',
    org: 'UZBMB', url: 'https://api-portal.gov.uz/uploads/165/2025/10/24/84b35ae3-5874-a07c-baf3-1584fa9f9725_media_.pdf',
    sections: 'Весь документ (2 с.)', supports: '12 критериев по 0–2 балла (итого 24), особые случаи (2 балла / 0 баллов), требования к эссе',
  },
  {
    id: 'essay-req-2025', category: 'official', level: 'full', accessed: ACC, published: '2025-10-24',
    title: 'Требования к оцениванию письменной работы по русскому языку и литературе в рамках национальной тестовой системы',
    org: 'UZBMB', url: 'https://api-portal.gov.uz/uploads/165/2025/10/24/e0bed20b-d633-b331-7389-1782466b13d1_media_.pdf',
    sections: 'Пункты 1–33 (весь документ, 4 с.)',
    supports: 'Публицистический стиль, две противоположные точки зрения и личное мнение, правила подсчёта ошибок, заимствованные написания, исправления',
  },
  {
    id: 'res-646', category: 'law', level: 'reviewed', accessed: ACC, published: '2020-10-12',
    title: 'Постановление Кабинета Министров № 646 от 12.10.2020 «О внедрении национальной системы тестирования…» и Положение о порядке определения уровня знаний по общеобразовательным предметам и выдачи сертификатов (ред. от 30.07.2026)',
    org: 'lex.uz', url: 'https://lex.uz/ru/docs/5044726',
    sections: 'Положение: п. 2 (уровни, модель Раша, срок 3 года, оплата 1,5 БРВ), п. 18 (90 % при подаче через ЕПИГУ, скидки), п. 20, п. 22–25 (апелляция), п. 26 (выдача сертификата). Текст прочитан в узбекской редакции.',
    supports: 'Уровни A+…C, срок действия 3 года, плата, апелляция в течение 5 рабочих дней, льготы при поступлении',
  },
  {
    id: 'results-news-2026', category: 'official', level: 'full', accessed: ACC, published: '2026-11-20',
    title: 'Объявлены результаты экзамена на получение национального сертификата', org: 'UZBMB, gov.uz',
    url: 'https://gov.uz/ru/uzbmb/news/view/250678',
    supports: 'Пороговые баллы уровней (A+ свыше 70 … C 46–49,9), модель Раша, апелляция через my.gov.uz в течение 5 дней',
  },
  {
    id: 'tg-rasch-2026', category: 'official', level: 'full', accessed: ACC, published: '2026-12-04',
    title: '«Rasmiy munosabat»: о сложности вариантов и модели Раша (официальный Telegram-канал Агентства)',
    org: 'UZBMB, t.me/BaholashUz', url: 'https://t.me/BaholashUz',
    supports: 'Разные варианты в разных сменах, связывание (linking) вариантов на единой шкале, для A+ не требуется 100 % верных ответов',
  },
  {
    id: 'qualification-spec-2026', category: 'official', level: 'listed', accessed: ACC,
    title: 'Спецификация аттестации педагогов (русский язык и литература), Министерство дошкольного и школьного образования, 2026',
    url: 'https://api-portal.gov.uz/uploads/9/2026/03/10/2ad4ca43-fd11-4ad4-243d-29fd537cbfe5_media_.pdf',
    supports: 'Не используется: это аттестация учителей, а не национальный сертификат',
  },
  {
    id: 'uzbmb-site', category: 'official', level: 'inaccessible', accessed: ACC,
    title: 'uzbmb.uz (архив спецификаций приёмных экзаменов)', url: 'https://uzbmb.uz/',
    supports: 'Сервер разрывал соединение из среды разработки; материалы приёмных экзаменов к национальному сертификату не относятся',
  },

  /* ---------------- linguistic references ---------------- */
  {
    id: 'lopatin-rules', category: 'dictionary', level: 'listed',
    title: 'Правила русской орфографии и пунктуации. Полный академический справочник / под ред. В. В. Лопатина', org: 'ИРЯ РАН',
    url: 'https://gramota.ru/biblioteka/spravochniki/pravila-russkoj-orfografii-i-punktuatsii',
    supports: 'Нормы орфографии и пунктуации (основной справочник для правил)',
  },
  {
    id: 'orfo-dict', category: 'dictionary', level: 'accessed', accessed: ACC,
    title: 'Академический орфографический словарь (ИРЯ РАН)', org: 'Институт русского языка им. В. В. Виноградова РАН',
    url: 'https://orfo.ruslang.ru/', supports: 'Написание отдельных слов',
  },
  {
    id: 'gramota', category: 'dictionary', level: 'accessed', accessed: ACC,
    title: 'Справочно-информационный портал «Грамота.ру» (словари, справочники)', url: 'https://gramota.ru/',
    supports: 'Ударение, значение, написание (словари Лопатина, Зарвы, Кузнецова)',
  },
  {
    id: 'zarva', category: 'dictionary', level: 'listed',
    title: 'Зарва М. В. Русское словесное ударение. Словарь', url: 'https://gramota.ru/', supports: 'Нормативное ударение',
  },
  {
    id: 'rosenthal', category: 'textbook', level: 'listed',
    title: 'Розенталь Д. Э. Справочник по правописанию и литературной правке', supports: 'Правила орфографии, пунктуации, стилистической правки',
  },
  {
    id: 'litnevskaya', category: 'textbook', level: 'listed',
    title: 'Литневская Е. И. Русский язык. Краткий теоретический курс для школьников', url: 'https://gramota.ru/',
    supports: 'Школьная классификация частей речи и членов предложения',
  },
  {
    id: 'ruslang', category: 'academic', level: 'accessed', accessed: ACC,
    title: 'Институт русского языка им. В. В. Виноградова РАН', url: 'https://ruslang.ru/',
  },

  /* ---------------- literature ---------------- */
  {
    id: 'feb', category: 'academic', level: 'accessed', accessed: ACC,
    title: 'Фундаментальная электронная библиотека «Русская литература и фольклор» (ФЭБ)', url: 'https://feb-web.ru/',
    supports: 'Академические издания текстов, Краткая литературная энциклопедия',
  },
  {
    id: 'rvb', category: 'text', level: 'accessed', accessed: ACC,
    title: 'Русская виртуальная библиотека (академические собрания сочинений)', url: 'https://rvb.ru/',
    supports: 'Тексты классиков по академическим изданиям',
  },
  {
    id: 'wikisource', category: 'text', level: 'accessed', accessed: ACC,
    title: 'Викитека — свободная библиотека', url: 'https://ru.wikisource.org/',
    supports: 'Тексты произведений, перешедших в общественное достояние', copyright: 'Общественное достояние / CC BY-SA для оформления',
  },
  {
    id: 'kle', category: 'academic', level: 'listed',
    title: 'Краткая литературная энциклопедия (М., 1962–1978)', url: 'https://feb-web.ru/feb/kle/',
    supports: 'Даты, жанры, литературные направления, термины',
  },
  {
    id: 'lit-encyclopedia-terms', category: 'academic', level: 'listed',
    title: 'Литературная энциклопедия терминов и понятий / под ред. А. Н. Николюкина (М., 2001)',
    supports: 'Определения литературоведческих терминов',
  },
  {
    id: 'original', category: 'textbook', level: 'full',
    title: 'Оригинальные материалы Milliy A+ Russian', supports: 'Авторские тексты, задания и объяснения, созданные для приложения',
  },
];

export const SOURCE_BY_ID: Record<string, Source> = Object.fromEntries(SOURCES.map((s) => [s.id, s]));
