// "What time was dinner with Anna?", "What time is my yoga?", «Во сколько был стоматолог?»: the hour my calendar has for it, on the last
// day it came, or on the next one when it is asked about ahead. And "What was on my calendar on May 3, 2024?", «Что в моём календаре в мае?».
//
// Phone-only.

import { tidy } from './again.ts';
import { askedThen, careHidden, type Entry, type Marks } from './ask.ts';
import { when } from './dates.ts';
import { everyTime, hourWords } from './events.ts';
import { eventsNamed } from './howmany.ts';
import type { LeadLife, Reply } from './lead.ts';
import { dayAsked } from './theday.ts';
import * as ru from './words.ts';

const WHAT_TIME = /^(?:and )?(?:at )?what (?:time|hour) (was|were|did|is|are|does|do|will) (?:(?:i|we|my|our|the|a|an|have|had|be|go|to) )*(.+?)(?: (?:start(?:ed|s)?|beg[iau]ns?|be|at|on))?$/u;
const WHAT_TIME_RU = /^(?:а )?(?:во сколько|в котором часу|в какое время) (?:(?:у меня|у нас|я|мы|мой|моя|мо[её]|наш|наша|был[аои]?|будет|начал(?:ся|ась|ось|ись)|начинается) )*(.+)$/u;
const AHEAD = /^(?:is|are|does|do|will)$/;
const AHEAD_RU = /(?<!\p{L})(?:будет|начинается)(?!\p{L})/u;

/** Whether a line is of the day, or of the month or year, that the question names. Null when it names none. */
function timeAsked(question: string, today: string): ((entry: Entry) => boolean) | null {
  const day = dayAsked(question, today);
  if (day && !day.every && day.groups.length) return (entry) => day.groups.some((days) => days.includes(entry.day));
  return askedThen(question, today)?.has ?? null;
}

const WAS = /(?<!\p{L})(?:was|were|did|had|был[аои]?|стоял[аои]?)(?!\p{L})/iu;
const ON_IT = /^(?:and )?(?:what(?:'s| is| was| were| do i have| did i have| have i got)?|anything|show me what's) (?:there |scheduled )?(?:on|in) (?:my|the) calendar(?: .+)$/u;
const ON_IT_RU = /^(?:а )?(?:что|что-нибудь|какие (?:события|встречи|планы)) (?:(?:у меня|было|были|будет|есть|там|стоит|стояло|записано) )*(?:в (?:мо[её]м )?календаре)(?: .+)$/u;

/** What my calendar has on the day, or in the month, that is asked about, by the hour. When it has nothing
 * and the question isn't of the past, what I wrote down for it is the answer: a flight, a reminder (plan.ts, theday.ts). */
export function onCalendar(question: string, life: LeadLife, marks: Marks): Reply | null {
  const russian = ru.isCyrillic(question);
  if (!(russian ? ON_IT_RU : ON_IT).test(tidy(question))) return null;
  const then = timeAsked(question, life.today);
  if (!then) return null;
  const hide = careHidden(marks, question, life.today);
  const all = life.found.filter(({ kind, day }) => kind === 'calendar' && day.length === 10).flatMap(everyTime).filter((entry) => then(entry) && !hide?.(entry))
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : (a.time ?? '') < (b.time ?? '') ? -1 : 1));
  const days = new Map<string, Set<string>>(); // what repeats is told once, with how many days it has
  for (const { text, day } of all) days.set(text, (days.get(text) ?? new Set()).add(day));
  const events = all.filter(({ text, day }) => [...days.get(text)!][0] === day);
  if (!events.length && !WAS.test(question)) return null;
  if (!events.length) return { kind: 'unknown', why: russian ? 'В моём календаре на это время ничего нет.' : 'My calendar has nothing then.', rest: [], sure: true, settled: true };
  const oneDay = all.every(({ day }) => day === events[0].day);
  const told = events.slice(0, 4).map(({ text, day, time }) => `${russian ? `«${text}»` : `“${text}”`}${time ? (russian ? ` в ${hourWords(time, true)}` : ` at ${hourWords(time)}`) : ''}${oneDay ? '' : days.get(text)!.size > 1 ? (russian ? ` (${days.get(text)!.size} ${ru.plural(days.get(text)!.size, 'день', 'дня', 'дней')})` : ` on ${days.get(text)!.size} days`) : russian ? ` (${ru.date(when(day))})` : ` on ${when(day)}`}`);
  const more = events.length - told.length;
  const date = when(events[0].day);
  const say = russian
    ? `В моём календаре${oneDay ? ` ${ru.date(date)}` : ''}: ${told.join(', ')}${more ? ` и ещё ${more}` : ''}.`
    : `My calendar has ${told.length > 1 && !more ? `${told.slice(0, -1).join(', ')} and ${told[told.length - 1]}` : told.join(', ')}${more ? ` and ${more} more` : ''}${oneDay ? ` on ${date}` : ''}.`;
  return { kind: 'answer', say, from: 'calendar', lines: more ? events.slice(4, 10) : [], rest: [], sure: true, ...(oneDay && { day: events[0].day }) };
}

export function eventHour(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply | null {
  if (reply.kind === 'unknown' ? reply.settled : reply.kind !== 'answer' || reply.sure) return null;
  const russian = ru.isCyrillic(question);
  const q = tidy(question);
  const read = (russian ? WHAT_TIME_RU : WHAT_TIME).exec(q);
  if (!read) return null;
  const then = timeAsked(question, life.today);
  const events = eventsNamed(read[russian ? 1 : 2], question, life, marks, true).filter((entry) => !then || then(entry));
  if (!events.length) return null;
  const by = (list: Entry[], later: boolean) => list.sort((a, b) => (a.day === b.day ? 0 : a.day < b.day === later ? -1 : 1));
  const next = (russian ? AHEAD_RU.test(q) : AHEAD.test(read[1])) || (then && !events.some(({ day }) => day <= life.today)) ? by(events.filter(({ day }) => day >= life.today), true) : [];
  const [its, ...others] = next.length ? next : by(events.filter(({ day }) => day <= life.today), false);
  if (!its) return null;
  const [title, date] = [its.text, when(its.day)];
  const say = its.time
    ? russian ? `В моём календаре «${title}» в ${hourWords(its.time, true)}, ${ru.date(date)}.` : `My calendar has “${title}” at ${hourWords(its.time)} on ${date}.`
    : russian ? `В моём календаре «${title}» ${ru.date(date)}, без часа.` : `My calendar has “${title}” on ${date}, without an hour.`;
  return { kind: 'answer', say, from: 'calendar', lines: others.slice(0, 3), rest: [], sure: true, day: its.day };
}
