// "What is my favorite movie?", «Кто мой любимый писатель?»: my own line that says so, in either of my languages. Without one, self.ts says that
// I haven't told, and what I watched or read most.
//
// In English and Russian. Phone-only.

import type { Entry } from './ask.ts';
import { careOf } from './chapters.ts';
import { fromOf, OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { headOf } from './nearest.ts';
import { HEAVY, mayMention } from './thisday.ts';
import * as ru from './words.ts';

/** The same thing in both languages. */
const THINGS = `
movie|film|фильм|кино
show|series|sitcom|сериал
book|novel|книг|роман
writer|author|novelist|писател|автор
poet|поэт
poem|стих
song|песн|трек
singer|певец|певц|певиц
band|music group|групп
artist|musician|исполнител|музыкант|артист
painter|художни
painting|картин
composer|композитор
actor|actress|акт[её]р|актрис
director|режисс
color|colour|цвет$|цвета$
food|dish|meal|еда$|блюд
fruit|фрукт
dessert|десерт
drink|напит
city|town|город
country|стран
place|spot|мест[оа]$
season|время года
month|месяц
holiday|праздник
animal|животн
bird|птиц
flower|цветок|цветы
game|игра$|игру$
sport|спорт
hobby|хобби
subject|предмет
teacher|учител|преподавател
word|слово$
quote|цитат
cartoon|мульт
play|спектакл
smell|запах
physicist|scientist|физик|уч[её]н
`.trim().split('\n').map((line) => { const all = line.split('|'); const end = (one: string) => (one.endsWith('$') ? `${one.slice(0, -1)}(?!\\p{L})` : /[а-я]/u.test(one) ? `${one}\\p{L}*` : `${one}s?(?!\\p{L})`); return { en: all.filter((one) => !/[а-я]/u.test(one)).map(end).join('|'), ru: all.filter((one) => /[а-я]/u.test(one)).map(end).join('|') }; });

const ASKED = /^(?:(?:so|and) )?(?:(?:what|which|who)(?:'s|s| is| are| was| were)? )?my (?:most |all[ -]time |very )*favou?rite (.+?)(?: of all(?: time)?| ever)?$/iu;
const ASKED_RU = /^(?:(?:а|и|ну) )?(?:(?:какой|какая|какое|какие|кто|что за) (?:(?:у меня|мо[йяеи]|был[аио]?) )*|мо[йяеи] )(?:сам\p{L}+ )?любим\p{L}+ (.+)$/iu;
/** Said, and not only mentioned: "is", a dash or a title behind it. */
const SAYS = /^[^.!?\n]{0,60}?(?:(?<!\p{L})(?:is|was|are|это|был\p{L}*)(?!\p{L})|\s[–—-]\s|:|["“«])/iu;

/** What is asked for, or null. */
export function favoriteAsked(question: string): (typeof THINGS)[number] | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/\s+/gu, ' ').trim();
  const [en, russian] = [ASKED.exec(q)?.[1], ASKED_RU.exec(q)?.[1]];
  if (!en && !russian) return null;
  return THINGS.find((one) => new RegExp(`^(?:${en ? one.en : one.ru})$`, 'iu').test((en ?? russian)!)) ?? null;
}
export function byFavorite(question: string, life: LeadLife): Reply | null {
  const what = favoriteAsked(question);
  if (!what) return null;
  const mine = new RegExp(`(?<!\\p{L})(?<!(?:your|his|her|their|our|s) )favou?rite (?:${what.en})|(?<!\\p{L})(?<!(?:тво[йяею]|его|е[её]|их|ваш\\p{L}{0,2}|один из|одна из|одно из) (?:сам\\p{L}+ )?)любим\\p{L}+ (?:${what.ru})`, 'giu');
  const told: { entry: Entry; how: number; own: string }[] = [];
  for (const entry of life.found) {
    if (!OWN.has(entry.kind) || entry.day > life.today) continue;
    const text = entry.text.length > 300 ? headOf(entry.text) : entry.text;
    if (!/favou?rite|любим/iu.test(text) || HEAVY.test(text) || careOf(life.mine, entry.day) || !mayMention(life.mine, text)) continue;
    for (const at of text.matchAll(mine)) {
      const [before, after] = [text.slice(0, at.index), text.slice(at.index + at[0].length)];
      // "Astrid was my favorite writer" says it before, "my favorite writer is Astrid" and «любимый фильм - "Сталкер"» behind
      const says = SAYS.test(after) || /(?<!\p{L})(?:is|was|это|был\p{L}*|–|—|-)(?:\s(?:always|still|всегда))?\s(?:my |мо[йяеи] )?(?:сам\p{L}+ )?$/iu.test(before);
      if (says) { told.push({ entry, own: `${/[^.!?\n]*$/u.exec(before)![0]}${at[0]}${/^(?:[^.!?\n]|[.!?](?=\p{L}))*[.!?]?/u.exec(after)![0]}`.trim(), how: /["“«]/u.test(after.slice(0, 60)) || /^\p{Lu}/u.test(before) ? 2 : 1 }); break; }
    }
  }
  // what I watched or read most, and where I went back to, stands beside it for these (self.ts)
  if (!told.length && /^(?:movie|show|book|city|country|place|song|singer|band|artist|composer)/u.test(what.en)) return null;
  if (!told.length) return { kind: 'unknown', why: ru.isCyrillic(question) ? 'Любимое здесь не названо.' : 'I haven’t said which is my favorite.', rest: [], sure: true, settled: true };
  told.sort((a, b) => b.how - a.how || (a.entry.day < b.entry.day ? 1 : -1));
  const [first, ...more] = told.map(({ entry }) => entry);
  // of a comment or a long post only the sentence that says it
  const { own } = told[0];
  const shown = first.kind === 'my note' || first.text.split(' ').length < 18 || own.split(' ').length > 40 ? first : { ...first, text: own };
  // the title may stand at the end of it, so it is told whole
  const russian = ru.isCyrillic(question);
  const say = shown === first && first.kind === 'my note' ? phrase(shown, russian) : phrase({ ...shown, text: '#' }, russian).replace('#', () => shown.text.trim());
  return { kind: 'answer', from: fromOf(first), say, lines: [first, ...more.slice(0, 2)], rest: [], sure: true, ruled: true };
}
