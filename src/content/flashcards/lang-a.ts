// Flashcards, grammar part A (author prefix "a").
import type { Flashcard } from '../types';

const D = ['orfo-dict', 'gramota'];
const R = ['lopatin-rules', 'original'];

export default [
  /* stress */
  { id: 'f-a-001', deck: 'stress', front: 'звонит', back: 'звонИт (звонЯт, позвонИшь)', lessonId: 'l-a-stress', sourceIds: D },
  { id: 'f-a-002', deck: 'stress', front: 'каталог', back: 'каталОг', lessonId: 'l-a-stress', sourceIds: D },
  { id: 'f-a-003', deck: 'stress', front: 'щавель', back: 'щавЕль', lessonId: 'l-a-stress', sourceIds: D },
  { id: 'f-a-004', deck: 'stress', front: 'торты', back: 'тОрты (торт — тОрты)', lessonId: 'l-a-stress', sourceIds: D },
  { id: 'f-a-005', deck: 'stress', front: 'кухонный', back: 'кУхонный', lessonId: 'l-a-stress', sourceIds: D },
  { id: 'f-a-006', deck: 'stress', front: 'красивее', back: 'красИвее', lessonId: 'l-a-stress', sourceIds: D },
  { id: 'f-a-007', deck: 'stress', front: 'жалюзи', back: 'жалюзИ', lessonId: 'l-a-stress', sourceIds: D },
  { id: 'f-a-008', deck: 'stress', front: 'ходатайство', back: 'ходАтайство', lessonId: 'l-a-stress', sourceIds: D },
  { id: 'f-a-009', deck: 'stress', front: 'поняла, понял', back: 'понялА, пОнял', lessonId: 'l-a-stress', sourceIds: D },
  { id: 'f-a-010', deck: 'stress', front: 'баловать', back: 'баловАть (балУю, балУет)', lessonId: 'l-a-stress', sourceIds: D },

  /* spelling */
  { id: 'f-a-011', deck: 'spelling', front: 'Корень -лаг-/-лож-', back: 'Перед г — а (предлагать), перед ж — о (предложить). Исключение: полог.', lessonId: 'l-a-root-vowels', sourceIds: R },
  { id: 'f-a-012', deck: 'spelling', front: 'Корень -раст-/-ращ-/-рос-: исключения', back: 'отрасль (с а); росток, ростовщик, вырост (с о).', lessonId: 'l-a-root-vowels', sourceIds: R },
  { id: 'f-a-013', deck: 'spelling', front: 'Корень -гар-/-гор- без ударения', back: 'Пишется о: загорелый. Исключения с а: выгарки, изгарь, пригарь.', lessonId: 'l-a-root-vowels', sourceIds: R },
  { id: 'f-a-014', deck: 'spelling', front: 'Ы или И после приставки: сыграть, но сверхинтересный', back: 'После русских приставок на согласный — ы; после меж-, сверх- и иноязычных приставок — и. Исключение: взимать.', lessonId: 'l-a-prefixes', sourceIds: R },
  { id: 'f-a-015', deck: 'spelling', front: 'стеклянный, оловянный, деревянный', back: 'Исключения: суффикс -ян-, но пишется НН.', lessonId: 'l-a-n-nn', sourceIds: R },
  { id: 'f-a-016', deck: 'spelling', front: 'Четыре признака причастия (НН)', back: 'Приставка (кроме не-), зависимое слово, совершенный вид, суффикс -ова-/-ева-.', lessonId: 'l-a-n-nn', sourceIds: R },
  { id: 'f-a-017', deck: 'spelling', front: 'Что бы н.. случилось', back: 'Что бы ни случилось — в обобщающих придаточных пишется НИ.', lessonId: 'l-a-ne-ni', sourceIds: R },
  { id: 'f-a-018', deck: 'spelling', front: 'пол-яблока или полъяблока? полчаса или пол-часа?', back: 'пол-яблока (перед гласной), пол-лимона (перед л), пол-Москвы (перед прописной), но полчаса.', lessonId: 'l-a-ne-ni', sourceIds: R },

  /* paronyms */
  { id: 'f-a-019', deck: 'paronyms', front: 'одеть / надеть', back: 'Одеть кого (ребёнка). Надеть что (пальто). «Одеть Надежду, надеть одежду».', lessonId: 'l-a-lex-relations', sourceIds: R },
  { id: 'f-a-020', deck: 'paronyms', front: 'представить / предоставить', back: 'Представить — показать, познакомить, вообразить. Предоставить — дать в распоряжение (слово, отпуск).', lessonId: 'l-a-lex-relations', sourceIds: R },
  { id: 'f-a-021', deck: 'paronyms', front: 'абонент / абонемент', back: 'Абонент — человек, пользующийся услугой. Абонемент — право пользования и документ.', lessonId: 'l-a-lex-relations', sourceIds: R },
  { id: 'f-a-022', deck: 'paronyms', front: 'эффектный / эффективный', back: 'Эффектный — производящий впечатление. Эффективный — дающий результат.', lessonId: 'l-a-lex-relations', sourceIds: R },
  { id: 'f-a-023', deck: 'paronyms', front: 'невежа / невежда', back: 'Невежа — грубый, невоспитанный. Невежда — необразованный, несведущий.', lessonId: 'l-a-lex-relations', sourceIds: R },

  /* phrases */
  { id: 'f-a-024', deck: 'phrases', front: 'бить баклуши', back: 'Бездельничать. Синоним: сидеть сложа руки.', lessonId: 'l-a-phraseology', sourceIds: R },
  { id: 'f-a-025', deck: 'phrases', front: 'кот наплакал', back: 'Очень мало. Антоним: хоть пруд пруди.', lessonId: 'l-a-phraseology', sourceIds: R },
  { id: 'f-a-026', deck: 'phrases', front: 'сизифов труд', back: 'Тяжёлая бесполезная работа (из древнегреческого мифа о Сизифе).', lessonId: 'l-a-phraseology', sourceIds: R },
  { id: 'f-a-027', deck: 'phrases', front: 'медвежья услуга', back: 'Неумелая помощь, приносящая вред (из басни И. А. Крылова «Пустынник и Медведь»).', lessonId: 'l-a-phraseology', sourceIds: R },

  /* vocab */
  { id: 'f-a-028', deck: 'vocab', front: 'Историзм и архаизм', back: 'Историзм — название исчезнувшего предмета (кольчуга). Архаизм — устаревшее название существующего предмета (око — глаз).', lessonId: 'l-a-phraseology', sourceIds: R },

  /* grammar */
  { id: 'f-a-029', deck: 'grammar', front: 'Когда е, ё, ю, я обозначают два звука?', back: 'В начале слова, после гласной, после ъ и ь: ель, маяк, подъезд, вьюга.', lessonId: 'l-a-hard-soft', sourceIds: R },
  { id: 'f-a-030', deck: 'grammar', front: 'Каким способом образовано слово «переход»?', back: 'Бессуффиксным (переходить → переход), а не «переходом из одной части речи в другую».', lessonId: 'l-a-word-formation', sourceIds: R },
] satisfies Flashcard[];
