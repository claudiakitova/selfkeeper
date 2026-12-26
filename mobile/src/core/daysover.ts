// "How many days did I walk more than 10,000 steps?", "How often did I sleep less than 6 hours?", «Сколько дней я прошла больше
// 10 000 шагов?»: the days counted one by one, with the last of them. The search answered with an average.
//
// Steps are counted by the day and sleep by the night, which goes by the day I woke up. Today isn't over, so its steps aren't
// counted, and a time I handle with care isn't either, unless the question says its year.
//
// In English and Russian. Phone-only.

import { tidy } from './again.ts';
import { timesIn, type Entry } from './ask.ts';
import { careOf } from './chapters.ts';
import { count, MONTH_NAMES, thousands, when } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { timeSlept } from './theday.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^${text}$`, 'u');
const N = '(?<n>\\d{1,3}(?:[ ,.]\\d{3})+(?!\\d)|\\d+(?:[.,]\\d)?)(?: ?(?<k>k|thousand|тысяч\\p{L}?|тыс))?';
const THAN = '(?<than>more than|over|above|at least|no less than|less than|fewer than|under|below|at most|no more than)';
const TIME = `(?<time>(?:,? (?:in|during|from|since|over|for|to|last|this|the|past|early|late|year|month|week|spring|summer|autumn|fall|winter|${MONTH_NAMES.map((name) => name.toLowerCase()).join('|')}|(?:19|20)\\d\\d))*)`;
const UNIT = '(?<unit>steps?|hours?|hrs?|h)';
const EACH = '(?: (?:a|per|in (?:a|one|1)) (?:day|night))?';
const ASKED = [
  re(`(?:on )?how (?:many (?:days|times|nights)|often) (?:did|have|do) i (?:ever |actually )?(?:walk(?:ed)?|do|done|make|made|take|taken|get|gotten|got|hit|reach(?:ed)?|(?<slept>sleep|slept)|have|had)(?: for)?(?: ${THAN})? ${N}(?: ${UNIT})?(?: of sleep)?(?<or> or (?:more|less|fewer))?${EACH}${TIME}`),
  re(`how many (?:days|nights) (?:(?:are|were|was|is|there|here|had|have|with|of|did|i) )*${THAN} ${N} ${UNIT}(?<slept> of sleep)?(?<or> or more)?${EACH}(?: (?:were|are|was|is) (?:there|here))?${TIME}`),
];
const THAN_RU = '(?<than>больше|более|свыше|не меньше|не менее|как минимум|меньше|менее|не больше|не более)';
const TIME_RU = '(?<time>(?:,? (?:в|во|за|с|по|этом|прошлом|этот|прошлый|году|год|года|месяце|месяц|весной|летом|осенью|зимой|(?:19|20)\\d\\d|(?:январ|феврал|март|апрел|ма|июн|июл|август|сентябр|октябр|ноябр|декабр)\\p{L}{0,2}))*)';
const ASKED_RU = [
  re(`(?:сколько (?:дней|раз|ночей)|как часто)(?: (?:было|были|у меня|я|когда))*(?: (?:прош(?:ла|ел|ли)|прохо(?:дил[аи]?|жу)|хо(?:дил[аи]?|жу)|сделал[аи]?|делал[аи]?|набрал[аи]?|набирал[аи]?|(?<slept>спал[аи]?|поспал[аи]?|сплю)))?(?: я)?(?: по)?(?: ${THAN_RU})? ${N}(?: (?<unit>шаг\\p{L}*|час\\p{L}*|ч))?(?: сна)?(?: (?:в|за) (?:день|сутки|ночь))?${TIME_RU}`),
];

export function daysOver(question: string, life: LeadLife): Reply | null {
  const q = tidy(question).replace(/,(?= )/gu, '');
  const russian = ru.isCyrillic(question);
  const asked = (russian ? ASKED_RU : ASKED).map((one) => one.exec(q)?.groups).find(Boolean);
  if (!asked || !life.months) return null;
  const than = asked.than ?? '';
  const n = Number(/^\d+[.,]\d$/u.test(asked.n) ? asked.n.replace(',', '.') : asked.n.replace(/[ ,.]/gu, '')) * (asked.k ? 1000 : 1);
  const hours = /^(?:h|ч)/u.test(asked.unit ?? '');
  const sleep = Boolean(asked.slept) || (hours && !/walk|ходил|прош/u.test(q));
  // "walk more than 2 hours": how long I walked isn't here
  if (sleep ? !(hours || !asked.unit) || n < 1 || n > 24 : hours || n < 100) return null;
  const kind = sleep ? 'sleep' : 'steps';
  const { times, vague } = timesIn(asked.time?.trim() ? asked.time : '', life.today);
  if (vague || times.length > 1 || (asked.time?.trim() && !times.length)) return null;
  const [time] = times;
  const at = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
  const all = [...life.months.values()].flatMap((month) => [...month[kind]])
    .filter(([day, value]) => value > 0 && day <= life.today && !(kind === 'steps' && day === life.today) && (!time || (at(day) >= time[1] && at(day) <= time[2])) && (/(?:19|20)\d\d/u.test(asked.time ?? '') || !careOf(life.mine, day)))
    .sort(([a], [b]) => (a < b ? 1 : -1)); // the latest first
  const start = !time ? '' : russian ? `${ru.during(time[1], time[2])} ` : `${/ to /u.test(time[0]) ? 'From' : 'In'} ${time[0]} `;
  if (!all.length) return [...life.months.values()].some((month) => month[kind].size) ? { kind: 'unknown', why: russian ? `${sleep ? 'Сон' : 'Шаги'} ${start}здесь не записан${sleep ? '' : 'ы'}.` : `My ${sleep ? 'sleep' : 'steps'} from ${time?.[0] ?? 'then'} ${sleep ? 'isn’t' : 'aren’t'} here.`, rest: [], sure: true } : null;
  const limit = sleep ? Math.round(n * 60) : n;
  const [less, exact] = [/less than|fewer|under|below|at most|no more|^меньше|^менее|^не бол/u.test(than) && !/no less/u.test(than), /at least|no less|at most|no more|^не |минимум/u.test(than) || !than];
  const under = less || / or (?:less|fewer)/u.test(asked.or ?? '');
  const those = all.filter(([, value]) => (under ? value < limit : value > limit) || (exact && value === limit));
  const amount = (value: number) => (sleep ? timeSlept(value, russian) : russian ? ru.thousandsRu(value) : thousands(value));
  const whole = Number.isInteger(n);
  const said = sleep ? (russian ? `${whole ? n : timeSlept(limit, true)}${whole ? ` ${ru.plural(n, 'часа', 'часов', 'часов')}` : ''}` : whole ? count(n, 'hour') : timeSlept(limit, false)) : russian ? `${ru.thousandsRu(n)} шагов` : `${thousands(n)} steps`;
  const word = russian ? (under ? (exact ? 'не больше' : 'меньше') : exact ? 'не меньше' : 'больше') : under ? (exact ? 'no more than' : sleep ? 'less than' : 'fewer than') : exact ? 'at least' : 'more than';
  const on = (day: string) => (russian ? ru.date(when(day)) : when(day));
  const first = all[all.length - 1][0];
  const since = time ? '' : russian ? ` ${sleep ? 'Мой сон здесь записан' : 'Мои шаги здесь записаны'} с ${on(first)}.` : ` My ${sleep ? 'sleep records' : 'step counts'} here start on ${on(first)}.`;
  const lines = those.slice(1, 31).map(([day, value]): Entry => ({ day, kind, text: sleep ? (russian ? `Сон: ${timeSlept(value, true)}` : `Slept ${timeSlept(value, false)}`) : russian ? `Шаги: ${ru.thousandsRu(value)}` : count(value, 'step') }));
  const answered = (say: string, day?: string): Reply => ({ kind: 'answer', say: `${say}${since}`, from: 'counted', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true, apart: true, ...(day ? { day } : {}) });
  if (!those.length) {
    const [day, value] = [...all].sort((a, b) => (under ? a[1] - b[1] : b[1] - a[1]))[0];
    return answered(russian ? `${upper(`${start}${word} ${said}`)}${sleep ? ' сна' : ''} здесь не было ни в ${sleep ? 'одну ночь' : 'один день'}. ${under ? 'Меньше' : 'Больше'} всего было ${sleep ? `на ${on(day)}` : on(day)}: ${amount(value)}.`
      : `${start}${start ? 'no' : 'No'} ${sleep ? 'night' : 'day'} here has ${word} ${said}. The ${under ? 'least' : 'most'} was ${sleep ? 'the night before' : 'on'} ${on(day)}: ${amount(value)}.`, day);
  }
  const [[day, value]] = those;
  const k = those.length;
  const which = `${sleep ? (russian ? 'на ' : 'the night before ') : ''}${on(day)}: ${amount(value)}.`;
  if (russian) return answered(`${upper(`${start}${word} ${said}`)}${sleep ? ' сна' : ''} было ${k === 1 ? `в ${sleep ? 'одну ночь' : 'один день'}, ${which}` : `${ru.thousandsRu(k)} ${sleep ? ru.plural(k, 'ночь', 'ночи', 'ночей') : ru.plural(k, 'день', 'дня', 'дней')}, ${sleep ? 'последняя' : 'последний'} ${which}`}`, day);
  return answered(`${start}I ${sleep ? 'slept' : 'walked'} ${word} ${said} on ${k === 1 ? `one ${sleep ? 'night' : 'day'}, ` : `${count(k, sleep ? 'night' : 'day')}, the last of them `}${which}`, day);
}
const upper = (text: string) => `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;
