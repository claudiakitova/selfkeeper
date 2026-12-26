// "Which birthdays were this year?", "Is it Anna's birthday today?", «Сегодня день рождения Ани?»: birthdays that are over, and whether
// it is one. The dates come from the same place as those ahead (coming.ts). Phone-only.

import { tidy } from './again.ts';
import { saidDates, type Sure } from './coming.ts';
import { addDays, joined, MONTH_NAMES } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { firstOf } from './names.ts';
import * as ru from './words.ts';

const BDAY = '(?:birthday|b-?day)';
const YEAR = '(?:19|20)\\d\\d';
/** The year is the only thing said beside the birthdays, and that they were. */
const WERE = [
  new RegExp(`^(?=.*(?<!\\p{L})(?:were|was|had|been|passed|over|celebrated)(?!\\p{L}))(?:(?:what|which|whose) ${BDAY}s?|who)(?: (?:have|has|did|were|was|had|there|already|been|passed|over|celebrated|we|i|a|an|their|${BDAY}s?))* (?:(?:already|so far|in|during) )*(?<time>this year|last year|${YEAR})(?: (?:already|so far))*$`, 'u'),
  new RegExp(`^(?=.*(?<!\\p{L})(?:был|были|прошли|прошел)(?!\\p{L}))(?:чьи|чей|какие|у кого|кто)(?: (?:уже|был|были|прошли|прошел|день|дни|рождения|справлял[аи]?))+ (?:в|за) (?<time>этом году|прошлом году|этот год|прошлый год|${YEAR}(?: год[ау]?)?)(?: уже)?$`, 'u'),
];
const DAY = '(?<day>today|tomorrow|yesterday)';
const DAY_RU = '(?<day>сегодня|завтра|вчера)';
const IS_IT = [
  [new RegExp(`^(?:is|was) (?:it|this)(?: really)? (?<who>\\p{L}[\\p{L}' -]*?)(?:'s|')? ${BDAY}(?: ${DAY})?$`, 'u'), new RegExp(`^(?:is|was) ${DAY} (?<who>\\p{L}[\\p{L}' -]*?)(?:'s|')? ${BDAY}$`, 'u'), new RegExp(`^(?:is|was) (?<who>\\p{L}[\\p{L}' -]*?)(?:'s|')? ${BDAY} ${DAY}$`, 'u')],
  [new RegExp(`^${DAY_RU} (?:ли )?(?:был |будет )?день рождения (?:у )?(?<who>\\p{L}[\\p{L} -]*?)$`, 'u'), new RegExp(`^(?:у )?(?<who>\\p{L}[\\p{L} -]*?) ${DAY_RU} (?:был |будет )?день рождения$`, 'u'), new RegExp(`^день рождения (?:у )?(?<who>\\p{L}[\\p{L} -]*?) ${DAY_RU}$`, 'u'), new RegExp(`^${DAY_RU} у (?<who>\\p{L}[\\p{L} -]*?) (?:был |будет )?день рождения$`, 'u')],
];
const NOBODY = /^(?:there|a|an|the|any\p{L}*|some\p{L}*|whose|your|his|her|their|our|not|next|last|кого|кого-то|чей|чье-то|чей-то|его|ее|их|твой|ваш|наш|не)(?:\s|$)|(?:^|\s)(?:and|и|or|или)\s/u;
const ME = /^(?:my|мой|меня)$/u;

const monthDay = (day: string, russian: boolean) => (russian ? `${Number(day.slice(-2))} ${ru.OF_MONTHS[Number(day.slice(-5, -3)) - 1]}` : `${MONTH_NAMES[Number(day.slice(-5, -3)) - 1]} ${Number(day.slice(-2))}`);

/** "Anna’s (March 13), Mom’s (May 9) and 2 more" */
export function birthdaysSaid(dates: Sure[], russian: boolean, most = 6): string {
  const named = dates.slice(0, most).map(({ person, who, day, text }) => {
    const name = person ? firstOf(person) : (who ?? '');
    return russian ? `${who === 'me' ? 'мой' : ru.personRu(name || text)} (${monthDay(day!, true)})` : `${who === 'me' ? 'mine' : name ? `${name}’s` : text} (${monthDay(day!, false)})`;
  });
  const more = dates.length - named.length;
  const all = more > 0 ? [...named, russian ? `ещё ${more}` : `${more} more`] : named;
  return russian ? ru.inWords(all) : joined(all);
}

/** The birthdays of a year that are over: they come every year, so next year's say which. `null` when the question is another one. */
function thoseThatWere(q: string, life: LeadLife, russian: boolean): Reply | null {
  const time = WERE[+russian].exec(q)?.groups?.time;
  if (!time || !life.coming) return null;
  const now = Number(life.today.slice(0, 4));
  const year = Number(/\d{4}/u.exec(time)?.[0] ?? (/^(?:last|прошл)/u.test(time) ? now - 1 : now));
  if (year > now) return null;
  const every = life.coming(`${now + 1}-01-01`, `${now + 1}-12-31`).filter(({ kind, day }) => kind === 'birthday' && !!day);
  const over = every.filter(({ day, born }) => (year < now || day!.slice(5) < life.today.slice(5)) && (!born || born <= year));
  const reply = (say: string): Reply => ({ kind: 'answer', say, from: 'data', lines: [], rest: [], sure: true, apart: true });
  if (!every.length) return null;
  if (year === now && over.length === every.length) return reply(russian ? `Все дни рождения ${year} года уже прошли: ${birthdaysSaid(over, true)}.` : `All birthdays of ${year} are over: ${birthdaysSaid(over, false)}.`);
  if (over.length) return reply(russian ? `Дни рождения ${year === now ? `в ${year} году, которые уже прошли` : `в ${year} году`}: ${birthdaysSaid(over, true)}.` : `Birthdays ${year === now ? 'so far ' : ''}in ${year}: ${birthdaysSaid(over, false)}.`);
  if (year < now) return null;
  const near = saidDates(life.coming(life.today, addDays(life.today, 365)).filter(({ kind }) => kind === 'birthday'), russian, { most: 1, next: true, more: false });
  return reply(`${russian ? `В ${year} году дней рождения ещё не было.` : `No birthday of ${year} is over yet.`} ${near}`.trim());
}

/** Whether today, tomorrow or yesterday is somebody's birthday, and when it is if not. */
function isItTheirs(q: string, life: LeadLife, named: () => string | null, isGone: (name: string) => boolean, russian: boolean): Reply | null {
  const asked = IS_IT[+russian].map((one) => one.exec(q)?.groups).find(Boolean);
  if (!asked || NOBODY.test(asked.who)) return null;
  const me = ME.test(asked.who);
  const person = me ? null : named();
  if (person && isGone(person)) return null;
  const typed = asked.who.replace(/^(?:my|мо\p{L}+) /u, '').replace(/^\p{L}/u, (letter) => letter.toUpperCase());
  if (!me && !person && typed.split(' ').length > 2) return null;
  const date = life.birthday?.(me ? 'me' : (person ?? typed));
  const name = person ? firstOf(person) : typed;
  if (!date) return { kind: 'unknown', why: me ? (russian ? 'Моего дня рождения нет в моих данных.' : 'My own birthday isn’t in my data.') : russian ? ru.noBirthday(name) : `${name}'s birthday isn't in my data.`, rest: [], sure: true, birthdayOf: me ? 'me' : (person ?? typed) };
  const which = /^(?:tomorrow|завтра)$/u.test(asked.day ?? '') ? 1 : /^(?:yesterday|вчера)$/u.test(asked.day ?? '') ? -1 : 0;
  const day = addDays(life.today, which);
  const [is, on] = [day.slice(5) === date.slice(-5), monthDay(date, russian)];
  const shown = ru.personRu(name).replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
  const whose = me ? 'my' : `${name}’s`;
  const at = (russian ? ['вчера', 'сегодня', 'завтра'] : ['yesterday', 'today', 'tomorrow'])[which + 1];
  const say = russian
    ? `${is ? 'Да' : 'Нет'}. ${me ? 'Мой день рождения' : `${shown}: день рождения`} ${is ? `${at}, ${on}` : on}.`
    : `${is ? 'Yes' : 'No'}, ${whose} birthday ${is && which < 0 ? 'was' : 'is'} ${is ? `${at}, ${on}` : `on ${on}`}.`;
  return { kind: 'answer', say, from: 'data', lines: [], rest: [], sure: true, apart: true };
}

/** "Today is Anna’s birthday." */
export function birthdaysOn(its: Sure[], russian: boolean, later = false): string {
  const names = its.map(({ person, who, text }) => (who === 'me' ? (russian ? 'мой' : 'my') : russian ? ru.personRu(person ? firstOf(person) : (who ?? text)) : person || who ? `${person ? firstOf(person) : who}’s` : ''));
  if (names.some((name) => !name)) return saidDates(its, russian);
  return russian ? `${later ? 'Завтра' : 'Сегодня'} день рождения: ${ru.inWords(names)}.` : `${later ? 'Tomorrow' : 'Today'} is ${joined(names)} birthday.`;
}
/** "Is it someone's birthday today?", "whose birthday is it tomorrow", «кого сегодня поздравить»: every word is one of these. */
const ANYBODY = [
  new Set("is are it there who whose who's anyone anybody someone somebody anyone's anybody's someone's somebody's has have having got celebrates celebrating any a some birthday birthdays b-day b-days bday bdays do does should can must i we to wish congratulate happy today tomorrow".split(' ')),
  new Set('чей чья чьи чье то нибудь кто кого кому у есть ли какие какой день дни дня днем рождения рождение др именинник именинники мне нам я надо нужно можно с поздравить поздравлять поздравляю поздравляем сегодня завтра'.split(' ')),
];
function anybodys(q: string, life: LeadLife, isGone: (name: string) => boolean, russian: boolean): Reply | null {
  const words = q.replace(russian ? /-/gu : /,/gu, ' ').split(/\s+/u);
  if (!life.coming || !words.every((word) => ANYBODY[+russian].has(word)) || !words.some((word) => /^(?:b-?days?|birthdays?|congratulate|рождени[ея]|др|именинник\p{L}?|поздрав\p{L}+)$/u.test(word))) return null;
  const which = words.filter((word) => /^(?:today|tomorrow|сегодня|завтра)$/u.test(word));
  if (which.length !== 1) return null;
  const later = /^(?:tomorrow|завтра)$/u.test(which[0]);
  const day = addDays(life.today, +later);
  const birthdays = (from: string, until: string) => life.coming!(from, until).filter(({ kind, person }) => kind === 'birthday' && !(person && isGone(person)));
  const its = birthdays(day, day);
  const reply = (say: string): Reply => ({ kind: 'answer', say, from: 'data', lines: [], rest: [], sure: true, apart: true });
  if (its.length) return reply(birthdaysOn(its, russian, later));
  const near = saidDates(birthdays(addDays(day, 1), addDays(day, 365)), russian, { most: 2, next: true, more: false });
  const none = russian ? `На ${later ? 'завтра' : 'сегодня'} дней рождения здесь не записано.` : `No birthday is written down here for ${later ? 'tomorrow' : 'today'}.`;
  return near ? reply(`${none} ${near}`) : null;
}

export function hadBirthday(question: string, life: LeadLife, named: () => string | null, isGone: (name: string) => boolean): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  if (q.length > 90) return null;
  return thoseThatWere(q, life, russian) ?? anybodys(q, life, isGone, russian) ?? isItTheirs(q, life, named, isGone, russian);
}
