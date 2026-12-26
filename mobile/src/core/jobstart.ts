// "When did I start my job?", "When did I start at Studio Kran?", "When did I get my first job?", «Когда я начала работать?»: the
// day or the month it began, and where. It comes from my own first day there and from LinkedIn (again.ts: jobs), and not from a
// line about something else I started. With no job here, that is said.
//
// Phone-only.

import { jobs, tellable, tidy } from './again.ts';
import { careHidden, words, type Entry, type Marks } from './ask.ts';
import { namesIt } from './jobday.ts';
import type { LeadLife, Reply } from './lead.ts';
import { full, howLong } from './since.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^${text}$`, 'u');
const WHICH = '(?:(?:my|the|this|that|a|our) )?(?:(?<which>first|very first|new|newest|latest|current|present|previous|old|second) )?(?:(?:ever|real|full[- ]time|part[- ]time) )*';
const JOB = '(?:job|work|position|role|career)';
const AT = '(?: (?:at|for|with|in) (?<at>.+?))?(?: (?:now|again|here|there))?';
const START = '(?:first |last |actually |ever )*(?:start|started|begin|began|get|got|land|landed|take|join|joined|start on|find|found)';
const ASKED = [
  re(`(?:when|what day|what date|on what day|in what year|what year|which year|how long ago) did i ${START} ${WHICH}${JOB}${AT}`),
  re(`(?:when|what day|what date|on what day|in what year|what year|which year|how long ago) did i (?:first )?(?:start|started|begin|began) (?:to work|working)${AT}(?: as an? .+)?`),
  re(`(?:when|what day|what date|on what day|in what year|what year|which year|how long ago) did i (?:start|join|joined|begin)(?: (?:at|with))? (?<at>.+?)`),
  re(`(?:when|what day|what date) (?:was|is) my first (?:work )?day(?: (?:of|at) (?:(?:my|the|this) )?(?:(?<which>new|current|first|old) )?(?:work|${JOB}|(?<at>.+?)))?`),
];
const WHERE_RU = '(?: (?:в|на) (?<at>.+?))?';
const ASKED_RU = [
  re(`(?:когда|в каком году|какого числа) я (?:начал[аи]?|стал[аи]?|пош(?:ла|ел)|вы(?:шла|шел)|устроил(?:ась|ся)) (?:работать|на работу|на (?:(?:свою|мою|эту|ту) )?(?:(?<which>перв|нов|нынешн|текущ|прошл|предыдущ)\\p{L}+ )?работу)${WHERE_RU}`),
  re(`(?:когда|в каком году|какого числа) (?:я )?(?:начал[аи]?|стал[аи]?) работать${WHERE_RU}`),
  re(`(?:когда|в каком году) (?:я )?(?:устроил(?:ась|ся)|приш(?:ла|ел)|вы(?:шла|шел)) (?:работать )?(?:в|на) (?<at>.+?)`),
  re('когда (?:у меня )?(?:был )?(?:мой )?первый (?:рабочий )?день на (?:(?:моей|этой) )?(?:(?<which>нов|перв|нынешн)\\p{L}+ )?работе'),
];
const NOT_A_JOB = /^(?:my |the |a |an |this |that |our )?(?:day|week|year|gym|school|college|university|diet|therapy|course|class|classes|yoga|training|again|over|new|first|it|this|that|here|there|home|night|weekends?|морю|доме|дома|ночам|выходным|школу|школе|универ\p{L}*|институт\p{L}*|курс\p{L}*|зал\p{L}*|спорт\p{L}*|йог\p{L}+)(?!\p{L})/u;
const PLAIN = new Set(words('the a an my at in for on job work company office studio place shop store'));

export function aboutJobStart(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const found = (russian ? ASKED_RU : ASKED).map((one) => one.exec(q)?.groups as { which?: string; at?: string } | undefined).find(Boolean);
  if (!found || (found.at && NOT_A_JOB.test(found.at))) return null;
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const open = (entry: Entry) => !hide?.(entry) && tellable(life, entry.text);
  const work = jobs(life).flatMap((job) => { const all = job.lines.filter(open); return all.length ? [{ ...job, lines: all }] : []; });
  const itself = !found.at;
  if (!work.length) return itself ? { kind: 'unknown', why: russian ? 'Когда началась моя работа, здесь не записано.' : 'When I started my job isn’t here.', rest: [], sure: true, more: true } : null;
  const place = found.at ?? '';
  const its = words(place).filter((stem) => !PLAIN.has(stem));
  const which = found.which ?? '';
  // "When did I start working?" asks for the first of them
  const first = /first|перв/u.test(which) || /\bfirst (?:start|get|land|begin|find|join)|(?:start|begin) (?:to work|working)$|(?:начал\p{L}?|стал\p{L}?) работать$/u.test(q);
  const one = !itself
    ? work.filter(({ at, lines }) => (at !== undefined && namesIt(place, at)) || (its.length > 0 && its.every((stem) => lines.some(({ text }) => words(text).includes(stem))))).pop()
    : first ? work[work.length - 1] : /previous|old|прошл|предыдущ/u.test(which) ? work[1] : /second/u.test(which) ? work[work.length - 2] : work[0];
  if (!one) return null;
  const { day, at, lines } = one;
  const long = day.length > 4 && day < life.today ? howLong(day, life.today, null, russian) : null;
  const near = day.length === 4 ? day : full(day, russian);
  const on = russian ? (day.length === 10 ? near : day.length === 7 ? `в ${ru.IN_MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)} года` : `в ${day} году`) : `${day.length === 10 ? 'on' : 'in'} ${near}`;
  const ago = long ? (russian ? `, ${long} назад` : `, ${long} ago`) : '';
  const say = itself && first
    ? russian ? `Первая работа здесь${at ? `: ${at}. Она` : ''} началась ${on}${ago}.` : `My first job here${at ? ` is ${at}. I started` : ' began'} ${on}${ago}.`
    : russian ? `Работа${at ? ` в ${at}` : ''} началась ${on}${ago}.` : `I started${at ? ` at ${at}` : ''} ${on}${ago}.`;
  return { kind: 'answer', say, from: lines.some(({ kind }) => kind === 'LinkedIn') ? 'work' : 'mine', lines: lines.filter(({ text }, i) => lines.findIndex((other) => other.text === text) === i), rest: [], sure: true, ...(day.length === 10 ? { day } : day.length === 7 ? { see: day } : {}) };
}
