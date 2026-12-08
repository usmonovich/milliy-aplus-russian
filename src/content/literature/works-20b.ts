// Works of the XX century named in the wave-2 lessons (l-w2-*) that had no catalogue card.
// Only titles, dates and genres given in standard reference works (КЛЭ, school editions).
import type { Work } from '../types';

const S = ['kle', 'original'];
const w = (id: string, authorId: string, title: string, year: string, genre: string, extra: Partial<Work> = {}): Work => ({
  id, authorId, title, year, genre, spec: '2.2', sourceIds: S, ...extra,
});

export default [
  w('w-blok-dvenadtsat', 'au-blok', '«Двенадцать»', '1918', 'поэма', { themes: ['революция', 'стихия', 'старый и новый мир'] }),
  w('w-blok-neznakomka', 'au-blok', '«Незнакомка»', '1906', 'стихотворение', { themes: ['мечта и пошлая действительность'] }),
  w('w-akhmatova-vecher', 'au-akhmatova', '«Вечер»', '1912', 'сборник стихотворений', { themes: ['любовная лирика'] }),
  w('w-tsvetaeva-vecherniy-albom', 'au-tsvetaeva', '«Вечерний альбом»', '1910', 'сборник стихотворений', { themes: ['детство и юность', 'дом'] }),
  w('w-esenin-radunitsa', 'au-esenin', '«Радуница»', '1916', 'сборник стихотворений', { themes: ['деревенская Русь', 'природа'] }),
  w('w-esenin-anna-snegina', 'au-esenin', '«Анна Снегина»', '1925', 'поэма', { themes: ['деревня в годы революции', 'утраченная любовь'] }),
  w('w-sholokhov-donskie-rasskazy', 'au-sholokhov', '«Донские рассказы»', '1926', 'сборник рассказов', { themes: ['Гражданская война на Дону'] }),
  w('w-sholokhov-podnyataya-tselina', 'au-sholokhov', '«Поднятая целина»', 'кн. 1 — 1932, кн. 2 — 1959', 'роман', { themes: ['коллективизация на Дону'] }),
  w('w-tvardovsky-strana-muraviya', 'au-tvardovsky', '«Страна Муравия»', '1934–1936', 'поэма', { themes: ['крестьянин и коллективизация'] }),
  w('w-solzhenitsyn-odin-den', 'au-solzhenitsyn', '«Один день Ивана Денисовича»', 'опубликован в 1962', 'рассказ', { themes: ['лагерь', 'достоинство человека'] }),
  w('w-solzhenitsyn-matrenin-dvor', 'au-solzhenitsyn', '«Матрёнин двор»', 'опубликован в 1963', 'рассказ', { themes: ['праведничество', 'деревня'] }),
  w('w-vasilyev-zori', 'au-vasilyev', '«А зори здесь тихие…»', '1969', 'повесть', { themes: ['женщины на войне', 'подвиг'] }),
  w('w-vasilyev-v-spiskah', 'au-vasilyev', '«В списках не значился»', '1974', 'роман', { themes: ['оборона Брестской крепости'] }),
  w('w-nekrasov-v-v-okopah', 'au-nekrasov-v', '«В окопах Сталинграда»', '1946', 'повесть', { themes: ['Сталинградская битва', 'окопная правда'] }),
  w('w-simonov-zhivye-i-mertvye', 'au-simonov', '«Живые и мёртвые»', '1959 (первая книга)', 'роман', { themes: ['начало войны', 'судьба человека на войне'] }),
  w('w-simonov-zhdi-menya', 'au-simonov', '«Жди меня»', '1941', 'стихотворение', { themes: ['верность', 'ожидание'] }),
  w('w-bondarev-goryachiy-sneg', 'au-bondarev', '«Горячий снег»', '1970', 'роман', { themes: ['Сталинградская битва'] }),
  w('w-astafyev-proklyaty-i-ubity', 'au-astafyev', '«Прокляты и убиты»', '1990–1994', 'роман', { themes: ['жестокая правда о войне'] }),
] satisfies Work[];
