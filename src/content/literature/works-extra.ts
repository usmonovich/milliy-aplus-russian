// Works referenced by the lessons on Uzbek, world and modern literature (l-uz-*, l-w-*, l-m-modern)
// that were missing from the catalogue. Only widely documented titles and dates.
import type { SpecCode, Work } from '../types';

const S = ['kle', 'original'];
const mk = (spec: SpecCode) => (id: string, authorId: string, title: string, year: string, genre: string, extra: Partial<Work> = {}): Work => ({
  id, authorId, title, year, genre, spec, sourceIds: S, ...extra,
});
const uz = mk('2.4');
const world = mk('2.5');

export default [
  uz('w-qodiriy-otkan-kunlar', 'au-qodiriy', '«Минувшие дни» («Ўткан кунлар»)', 'главы — 1922–1925, отдельное издание — 1925–1926', 'роман', { themes: ['любовь Отабека и Кумуш', 'семейный уклад', 'Ташкент и Маргилан XIX века'] }),
  uz('w-cholpon-kecha-va-kunduz', 'au-cholpon', '«Ночь и день» («Кеча ва кундуз»)', '1936', 'роман', { themes: ['судьба женщины', 'колониальная эпоха'] }),
  uz('w-gafur-gulyam-shum-bola', 'au-gafur-gulyam', '«Озорник» («Шум бола»)', '1936', 'повесть', { themes: ['детство', 'юмор', 'народный быт'] }),
  uz('w-gafur-gulyam-sen-yetim', 'au-gafur-gulyam', '«Ты не сирота» («Сен етим эмассан»)', '1942', 'стихотворение', { themes: ['эвакуированные дети в годы войны', 'человечность'] }),
  uz('w-aybek-navoi', 'au-aybek', '«Навои»', '1944', 'исторический роман', { themes: ['жизнь Алишера Навои', 'поэт и власть'] }),
  world('w-shakespeare-hamlet', 'au-shakespeare', '«Гамлет»', 'около 1600–1601', 'трагедия', { themes: ['месть', 'сомнение', '«Быть или не быть»'] }),
] satisfies Work[];
