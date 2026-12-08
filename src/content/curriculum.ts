// Academy structure: five academies → modules. Questions use a module id as their `topic`.
import type { AcademyId, SpecCode } from './types';

export interface Academy {
  id: AcademyId;
  title: string;
  short: string;
  description: string;
}

export interface Module {
  id: string;
  academy: AcademyId;
  title: string;
  spec: SpecCode[];
  /** Exam task numbers this module prepares for. */
  tasks: string;
}

export const ACADEMIES: Academy[] = [
  { id: 'lang', title: 'Русский язык', short: 'Язык', description: 'Фонетика, лексика, орфография, морфология, синтаксис, пунктуация и культура речи' },
  { id: 'lit', title: 'Русская литература', short: 'Литература', description: 'Авторы и произведения из официальной спецификации' },
  { id: 'theory', title: 'Теория литературы', short: 'Теория', description: 'Роды и жанры, тропы, стихосложение, литературные направления' },
  { id: 'read', title: 'Анализ текста', short: 'Чтение', description: 'Читательская грамотность: информационные, художественные и поэтические тексты' },
  { id: 'essay', title: 'Эссе и письменная речь', short: 'Эссе', description: 'Публицистическое эссе по официальным критериям' },
];

export const MODULES: Module[] = [
  // Academy A — Russian language
  { id: 'lang.found', academy: 'lang', title: 'Основы: с чего начать', spec: ['1.1', '1.5', '1.6'], tasks: 'база для всех заданий' },
  { id: 'lang.phon', academy: 'lang', title: 'Фонетика, графика, орфоэпия', spec: ['1.1'], tasks: 'задание 1' },
  { id: 'lang.lex', academy: 'lang', title: 'Лексика и фразеология', spec: ['1.2'], tasks: 'задания 2, 40' },
  { id: 'lang.orth', academy: 'lang', title: 'Орфография', spec: ['1.3'], tasks: 'задания 3–4' },
  { id: 'lang.morphemics', academy: 'lang', title: 'Морфемика и словообразование', spec: ['1.4'], tasks: 'задания 5, 18' },
  { id: 'lang.morph', academy: 'lang', title: 'Морфология', spec: ['1.5'], tasks: 'задания 6–7, 36–41' },
  { id: 'lang.syntax', academy: 'lang', title: 'Синтаксис', spec: ['1.6'], tasks: 'задания 8–9, 38' },
  { id: 'lang.punct', academy: 'lang', title: 'Пунктуация', spec: ['1.6'], tasks: 'задание 10' },
  { id: 'lang.style', academy: 'lang', title: 'Стилистика и культура речи', spec: ['1.7'], tasks: 'задания 11–12' },
  // Academy B — literature
  { id: 'lit.18', academy: 'lit', title: 'Литература XVIII века', spec: ['2.1'], tasks: 'задания 13–17, 33–35, 42–44' },
  { id: 'lit.19a', academy: 'lit', title: 'Литература первой половины XIX века', spec: ['2.1'], tasks: 'задания 13–17, 33–35, 42–44' },
  { id: 'lit.19b', academy: 'lit', title: 'Литература второй половины XIX века', spec: ['2.1'], tasks: 'задания 13–17, 33–35, 42–44' },
  { id: 'lit.20', academy: 'lit', title: 'Литература XX века', spec: ['2.2'], tasks: 'задания 13–17, 33–35, 42–44' },
  { id: 'lit.modern', academy: 'lit', title: 'Современная литература', spec: ['2.3'], tasks: 'задания 13–17' },
  { id: 'lit.uz', academy: 'lit', title: 'Узбекская литература', spec: ['2.4'], tasks: 'задания 13–17, 28–32' },
  { id: 'lit.world', academy: 'lit', title: 'Зарубежная литература', spec: ['2.5'], tasks: 'задания 13–17' },
  // Academy C — literary theory
  { id: 'theory.kinds', academy: 'theory', title: 'Роды и жанры литературы', spec: ['2.1'], tasks: 'задания 13–17, 28, 42, 44' },
  { id: 'theory.devices', academy: 'theory', title: 'Художественные средства языка', spec: ['2.1'], tasks: 'задания 29–31' },
  { id: 'theory.verse', academy: 'theory', title: 'Стихосложение', spec: ['2.1'], tasks: 'задания 28–32' },
  { id: 'theory.movements', academy: 'theory', title: 'Литературные направления', spec: ['2.1', '2.3'], tasks: 'задания 17, 43' },
  { id: 'theory.structure', academy: 'theory', title: 'Сюжет, композиция, образ', spec: ['2.1'], tasks: 'задания 23–27' },
  // Academy D — reading
  { id: 'read.info', academy: 'read', title: 'Информационные тексты', spec: ['3.1'], tasks: 'задания 18–22' },
  { id: 'read.prose', academy: 'read', title: 'Художественная проза', spec: ['3.1'], tasks: 'задания 23–27' },
  { id: 'read.poetry', academy: 'read', title: 'Поэтический текст', spec: ['3.1'], tasks: 'задания 28–32' },
  // Academy E — essay
  { id: 'essay.format', academy: 'essay', title: 'Формат и критерии', spec: [], tasks: 'задание 45' },
  { id: 'essay.write', academy: 'essay', title: 'Пишем эссе по частям', spec: [], tasks: 'задание 45' },
  { id: 'essay.lang', academy: 'essay', title: 'Грамотность и язык эссе', spec: ['1.7'], tasks: 'задание 45' },
];

export const MODULE_BY_ID: Record<string, Module> = Object.fromEntries(MODULES.map((m) => [m.id, m]));
