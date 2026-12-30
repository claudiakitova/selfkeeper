// The time a question names, "last year", "in 2025", «прошлым летом», and whether a line is of that time or speaks of it: "made 38,500 last year",
// written in January. Read from the same place as the search does (nearest.ts: timeAskedOf).
//
// A question that asks for something else by a time (how old, how long ago, since, before) isn't held to it, and neither is what lasts: where I
// lived in 2021 may well be told by the day I moved there.
//
// In English and Russian. Phone-only.

import { timesIn, type Entry } from './ask.ts';
import { addDays } from './dates.ts';
import { timeAskedOf } from './nearest.ts';
import { dayAsked } from './theday.ts';
import { plainly } from './whowhat.ts';

const word = (source: string) => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, 'iu');
const MONTH_RU = '(?:январ|феврал|март|апрел|ма[йяюе]|июн|июл|август|сентябр|октябр|ноябр|декабр)\\p{L}*';
/** Asked for something else by that time, for two times side by side, for the day itself, or for no time in particular. */
const BY_IT = word(String.raw`how old|how long|ago|since|before|until|till|than|compared?|comparison|versus|vs|still|anymore|recently|lately|these days|(?:what|which) (?:day|date)|or (?:\p{L}+ ){0,2}(?:this|last|next|\d{4})|или (?:\p{L}+ ){0,2}(?:эт|прошл|следующ|позапрошл)\p{L}+|или (?:\p{L}+ ){0,2}\d{4}|(?:after|by) (?:the |last |this )?(?:end|start|beginning|new year|spring|summer|autumn|fall|winter|year|month|week|january|february|march|april|may|june|july|august|september|october|november|december|\d)\p{L}*|(?:какой|в каком|мой) возраст\p{L}*|сколько (?:\p{L}+ ){0,2}лет|как (?:давно|долго)|назад|до|перед|раньше|прежде|недавно|последнее время|как\p{L}+ (?:был\p{L}? )?(?:день|дата|дату|числ\p{L}+)|начиная|с тех пор|чем в|по сравнению|сравн\p{L}+|вс[её] ещ[её]|(?:после|к|ко|с|со) (?:прошл\p{L}+ |эт\p{L}+ |конц\p{L} |начал\p{L} )?(?:\d+|год\p{L}*|лет\p{L}|весн\p{L}|осен\p{L}|зим\p{L}|${MONTH_RU})`);
/** "What does Vera bring in January", «когда Паша к нам на выходные»: a month or a day still to come, and what was written before it speaks of it. */
const WENT = word(String.raw`did|was|were|had|have|has|went|\p{L}{3,}ed|(?!если|или|дела|стол|стул|школ)\p{L}{1,}(?:л|ла|ло|ли|лся|лась|лось|лись)`);
/** "When did June break her wrist": a month only with a word before it that makes it a time. */
const IN_IT = word(String.raw`(?:in|during|last|past|this|that|on|of|early|late|mid|every|each) (?:the )?(?:spring|summer|autumn|fall|winter|january|february|march|april|may|june|july|august|september|october|november|december)|\p{Script=Cyrillic}+`);
/** "In May", "for Christmas", "on February 2" is of any year; "yesterday", "last Christmas" and "on Tuesday" are one day. */
const ONE_TIME = word(String.raw`(?:19|20)\d\d|last|this|past|ago|yesterday|today|tonight|weekend|week|(?:mon|tues|wednes|thurs|fri|satur|sun)day|прошл\p{L}+|эт\p{L}+|вчера|позавчера|сегодня|выходн\p{L}+|недел\p{L}+|понедельник\p{L}*|вторник\p{L}*|сред[ауые]|четверг\p{L}*|пятниц\p{L}*|суббот\p{L}*|воскресень\p{L}*`);
const SUM = /^(?:how much|сколько)(?!\p{L})/u;
/** What I was paid in those days, and not all that came in. */
const A_PAY = word('how much (?:was|were) (?:i|we) (?:making|earning|paid|getting|paying)|сколько (?:я |мы |мне )?(?:тогда )?(?:получал|зарабатывал|платил)\\p{L}*');
/** What lasts from the day it began: a home, a job, whom I was with, what I had. */
const LASTS = word(String.raw`(?:where|who|what|which) .*(?:liv(?:e|ed|ing)|work(?:ed|ing)?|stud(?:y|ied|ying)|dat(?:e|ed|ing)|(?:was|were) (?:my|our)|did (?:i|we) (?:have|own|drive|belong))|(?:did|do|was|were|had) (?:i|we) (?:have|own|live|living|work|working|married|dating|single|together|with)|где .*(?:жил|работал|учил)\p{L}*|(?:с кем|кем|кто) .*(?:жил|встречал|работал|был)\p{L}*|(?:был[аои]?|есть) (?:ли )?у (?:меня|нас)`);
/** Whether a question asks for what lasts. */
export const asksLasting = (question: string): boolean => { const q = plainly(question); return A_PAY.test(q) || (LASTS.test(q) && !SUM.test(q)); };
/** Whose day is only where they begin, or none at all. */
const NO_DAY = new Set(['home', 'LinkedIn', 'contact', 'person', 'messages', 'my words', 'my answer']);

export type TimeAsked = { has: (entry: Entry) => boolean; /** whether words written on a day speak of it */ told: (text: string, day: string) => boolean; /** how many months it has, 0 where it is a day or two, or no one time */ months: number };
/** The time a question is about, or null when it names none, or asks for something else by it. */
export function timeOfIt(question: string, today: string): TimeAsked | null {
  if (BY_IT.test(plainly(question))) return null;
  const { times, vague } = timesIn(question, today);
  const groups = dayAsked(question, today)?.groups ?? [];
  const days = groups.flat();
  const few = days.length > 0 && groups.every((one) => one.length < 11); // a day is written down in the evening, or the next morning
  // "my winter tires" and "the summer house" name a season, and no time
  if (!times.length && !vague && !days.length) return null;
  const q = plainly(question);
  if (!times.length && (!WENT.test(q) || (vague && !few && !IN_IT.test(q)))) return null;
  const asked = timeAskedOf(question, today);
  if (!asked) return null;
  const yearly = !times.length && days.length > 0 && !ONE_TIME.test(q) ? new Set(days.map((one) => one.slice(5))) : null;
  const is = yearly ? (day: string): boolean => asked(day) || yearly.has(day.slice(5)) : asked;
  const has = (day: string): boolean => (day.length === 10 ? is(day) || (few && is(addDays(day, -1))) : day.length === 7 ? days.some((one) => one.startsWith(day)) || is(`${day}-15`) : Array.from({ length: 12 }, (_, i) => `${day}-${String(i + 1).padStart(2, '0')}-15`).some(is));
  const monthOf = (n: number): string => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
  return {
    has: (entry) => {
      if (NO_DAY.has(entry.kind) || has(entry.day)) return true;
      const long = entry.kind === 'trip' && entry.day.length === 10 ? Number(/, (\d+) days\b/u.exec(entry.text)?.[1] ?? 1) : 1; // a trip counts until its last day
      return long > 1 && Array.from({ length: Math.min(long, 60) }, (_, i) => addDays(entry.day, i)).some(has);
    },
    told: (text, day) => {
      const from = day.padEnd(10, '-15');
      if (few) return (dayAsked(text, from)?.groups.flat() ?? []).some((one) => is(one));
      const said = timesIn(text, from);
      if (said.times.some(([, first, last]) => last - first < 120 && Array.from({ length: last - first + 1 }, (_, i) => monthOf(first + i)).some(has))) return true;
      // "in March we were in Oslo", written in April
      const spoken = said.vague ? timeAskedOf(text, from) : null;
      const month = Number(from.slice(0, 4)) * 12 + Number(from.slice(5, 7)) - 1;
      return !!spoken && Array.from({ length: 12 }, (_, i) => monthOf(month - i)).some((one) => spoken(`${one}-15`) && has(one));
    },
    months: times.length === 1 && !few ? times[0][2] - times[0][1] + 1 : 0,
  };
}
/** Whether what a line tells began in the years before that time, and may have gone on in it. */
export const mayLast = (question: string, entry: Entry, time: TimeAsked): boolean =>
  asksLasting(question) && Array.from({ length: 20 }, (_, i) => addDays(entry.day.padEnd(10, '-15'), 180 * (i + 1))).some((day) => time.has({ ...entry, kind: 'my note', day }));
/** Of lines that are shown, those of the time a question names; all of them where none is, or where it names no time. */
export function thoseOfThen(question: string, lines: Entry[], today: string): Entry[] {
  const time = asksLasting(question) ? null : timeOfIt(question, today);
  const then = time ? lines.filter((line) => time.has(line) || time.told(line.text, line.day)) : [];
  return then.length ? then : lines;
}
/** Whether a line is of another time than the question asks for, and doesn't speak of that time either. */
export function ofAnotherTime(question: string, entry: Entry, today: string): boolean {
  const time = timeOfIt(question, today);
  return !!time && !time.has(entry) && !time.told(entry.text, entry.day) && !mayLast(question, entry, time);
}
