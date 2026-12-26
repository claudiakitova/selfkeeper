// "When do I turn 10,000 days old?", "How many weeks old am I?", "When do I turn 40?", «Когда мне исполнится 10000 дней?»: counted
// from the day I was born. That day is my birthday, from my notes or calendar, and the year I was born, which I typed. When one
// of them isn't here, that is said, and how to add it, and not the day somebody else turned 90. The same for a person of mine whose
// year is known.
//
// Phone-only.

import { tidy } from './again.ts';
import type { Marks } from './ask.ts';
import { addDays, dayNumber, thousands } from './dates.ts';
import { myBirthYear } from './known.ts';
import type { LeadLife, Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { full, howLong, later } from './since.ts';
import * as ru from './words.ts';

type Unit = 'day' | 'week' | 'month' | 'year';
const re = (text: string) => new RegExp(`^${text}$`, 'u');
const UNIT = '(?<unit>days?|weeks?|months?|years?)';
const N = '(?<n>\\d[\\d,. ]*\\d|\\d|\\d+ ?k|ten thousand|a thousand|one thousand|a hundred|five thousand|twenty thousand)';
const WHO = "(?<who>i|(?:my )?\\p{L}[\\p{L}'-]*(?: \\p{L}[\\p{L}'-]*)?)";
const TURN = '(?:turn|turned|be|hit|reach|reached|become|became|get|get to|be turning|celebrate|have lived|have been alive(?: for)?|live)';
const WHEN = [
  re(`(?:when|what day|on what day|which day|what date|on what date) (?:will|do|does|did|am|is|would) ${WHO} (?:(?:going to|gonna) )?${TURN} (?:exactly )?${N}(?:[ -]${UNIT}(?:[ -](?:old|alive|of age))?)?`),
  re(`(?:when|what day|what date)(?:'s| is| was| will be)? my ${N}(?:th|st|nd|rd)?[ -]${UNIT}(?: old)?(?: (?:birthday|anniversary|of life|on earth|alive))?`),
  re(`(?:when|what day) (?:will|am) i (?:be )?(?:turning )?${N}(?: ${UNIT}(?: old)?)?`),
];
const WHEN_RU = [
  re('когда (?<who>мне|\\p{L}+) (?:будет|исполнится|исполняется|исполнилось|стукнет|стукнуло|было) (?:ровно )?(?<n>\\d[\\d,. ]*\\d|\\d)(?: (?<unit>дн\\p{L}+|день|недел\\p{L}*|месяц\\p{L}*|лет|год|года))?'),
];
const HOW_MANY = [
  re(`how many ${UNIT} (?:old )?(?:am i|have i (?:lived|been alive|been on earth|been living|been in this world|existed)|did i live)(?: (?:old|today|now|so far|already|for))*`),
  re(`how old am i(?: (?:today|now))? in ${UNIT}`), re(`(?:what(?:'s| is) )?my age in ${UNIT}`),
];
const HOW_MANY_RU = [
  re('сколько (?<unit>дней|недель|месяцев) (?:(?:уже|я|мне|на свете|прожила|прожил|живу|сегодня|сейчас|всего|исполнилось|от роду) ?)+'),
  re('сколько мне (?:сейчас |уже )?(?:лет )?(?:в )?(?<unit>дн\\p{L}+|недел\\p{L}+|месяц\\p{L}+)'),
];
const unitOf = (word: string | undefined): Unit => (!word || /^(?:year|лет|год)/u.test(word) ? 'year' : /^(?:day|дн|ден)/u.test(word) ? 'day' : /^(?:week|недел)/u.test(word) ? 'week' : 'month');
const WORDS: Record<string, number> = { 'ten thousand': 10000, 'a thousand': 1000, 'one thousand': 1000, 'a hundred': 100, 'five thousand': 5000, 'twenty thousand': 20000 };
const number = (text: string) => WORDS[text] ?? (/k$/u.test(text) ? Number.parseInt(text, 10) * 1000 : Number(text.replace(/[ ,.]/gu, '')));

export function daysOld(question: string, life: LeadLife, marks: Marks, named: () => string | null): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const when = (russian ? WHEN_RU : WHEN).map((one) => one.exec(q)?.groups).find(Boolean);
  const many = when ? null : (russian ? HOW_MANY_RU : HOW_MANY).map((one) => one.exec(q)?.groups).find(Boolean);
  if (!when && !many) return null;
  const unit = unitOf((when ?? many)?.unit);
  const n = when ? number(when.n) : 0;
  if (when && (n < 1 || n > 50000 || (unit === 'year' && n > 120))) return null;
  const me = !when?.who || /^(?:i|мне)$/u.test(when.who);
  if (!me) {
    if (unit === 'year' || /^(?:he|she|it|we|you|they|it all|ему|ей|им|нам|вам|тебе)$/u.test(when!.who)) return null; // "When does Mom turn 60?" has its own answer (ages.ts)
    const name = named();
    if (!name || marks.gone.has(name) || marks.quiet.has(name)) return null;
    const next = life.coming?.(life.today, addDays(life.today, 366)).find((one) => one.birthday && one.person === name && !!one.born && !!one.day);
    if (!next?.born || !next.day) return { kind: 'unknown', why: russian ? 'День и год рождения этого человека здесь не записаны.' : `The day and the year ${firstOf(name)} was born aren’t both here.`, rest: [], sure: true };
    return turns(`${next.born}${next.day.slice(4)}`, n, unit, life.today, russian, russian ? ru.personRu(firstOf(name)) : firstOf(name));
  }
  const [year, day] = [myBirthYear(life), life.birthday?.('me') ?? null];
  if (unit === 'year' && year && !day) {
    const then = Number(year) + n;
    const over = String(then) < life.today.slice(0, 4);
    return { kind: 'answer', say: russian ? `В ${then} году мне ${over ? 'исполнилось' : 'исполнится'} ${n} ${ru.plural(n, 'год', 'года', 'лет')}.` : `I ${over ? 'turned' : 'turn'} ${n} in ${then}.`, from: 'mine', lines: [], rest: [], sure: true };
  }
  if (!day && !(unit === 'year' && !year)) return { kind: 'unknown', why: russian ? 'Моего дня рождения нет в моих данных.' : "My own birthday isn't in my data.", rest: [], sure: true, birthdayOf: 'me' };
  if (!year) {
    const on = day ? `2000-${day}` : null;
    const known = on ? (russian ? `Мой день рождения ${full(on, true).replace(/ 2000$/u, '')}, а год` : `My birthday is on ${full(on, false).replace(/, 2000$/u, '')}, and`) : null;
    return { kind: 'unknown', why: russian ? (known ? `${known} здесь не записан.` : 'Год моего рождения здесь не записан.') : known ? `${known} I haven’t said what year I was born.` : 'I haven’t said what year I was born.', rest: [], tell: 'born', sure: true };
  }
  const born = `${year}-${day}`;
  if (born >= life.today) return null;
  if (when) return turns(born, n, unit, life.today, russian, null);
  const long = howLong(born, life.today, unit, russian);
  const since = unit === 'day' || unit === 'week' || unit === 'month';
  return since ? { kind: 'answer', say: russian ? `${long}, с ${full(born, true)}.` : `${long}, since ${full(born, false)}.`, from: 'counted', lines: [], rest: [], sure: true } : null;
}

/** "I turn 10,000 days old on July 25, 2019": the day somebody is so many days old. */
function turns(born: string, n: number, unit: Unit, today: string, russian: boolean, who: string | null): Reply | null {
  const on = later(born, n, unit);
  if (on.length !== 10 || Number(on.slice(0, 4)) - Number(born.slice(0, 4)) > 110) return null;
  const off = dayNumber(on) - dayNumber(today);
  const many = russian
    ? `${ru.thousandsRu(n)} ${unit === 'day' ? ru.plural(n, 'день', 'дня', 'дней') : unit === 'week' ? ru.plural(n, 'неделя', 'недели', 'недель') : unit === 'month' ? ru.plural(n, 'месяц', 'месяца', 'месяцев') : ru.plural(n, 'год', 'года', 'лет')}`
    : unit === 'year' ? String(n) : `${thousands(n)} ${unit}${n === 1 ? '' : 's'} old`;
  const far = off === 0 ? '' : howLong(off > 0 ? today : on, off > 0 ? on : today, Math.abs(off) < 60 ? 'day' : null, russian);
  const say = russian
    ? `${who ? `${who}: ` : ''}${many}${who ? '' : ' мне'} ${off === 0 ? 'исполняется сегодня' : `${off > 0 ? 'исполнится' : 'исполнилось'} ${full(on, true)}, ${off > 0 ? `через ${far}` : `${far} назад`}`}.`
    : `${who ?? 'I'} ${off === 0 ? `${who ? 'turns' : 'turn'} ${many} today` : off > 0 ? `${who ? 'turns' : 'turn'} ${many} on ${full(on, false)}, in ${far}` : `turned ${many} on ${full(on, false)}, ${far} ago`}.`;
  return { kind: 'answer', say, from: 'counted', lines: [], rest: [], sure: true, day: off <= 0 ? on : undefined, ...(off > 0 ? { plan: on } : {}) };
}
