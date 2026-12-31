// "How many hours did I work in 2024?", "How much time did I spend drawing?", «Сколько часов я работала в июне?»: the hours I logged,
// added up over the months asked about, and which months those are. Only what I logged by its name counts: sleep, steps and workouts have
// answers of their own, and what I never logged isn't guessed.
//
// Phone-only.

import { tidy } from './again.ts';
import { careHidden, timesIn, type Entry, type Marks } from './ask.ts';
import { MONTH_NAMES, monthTitle } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

const TIME = '(?<time>(?: (?:in|during|of|this|last|over|since|before|after|from|between|so far|in total|altogether|total|overall|here) ?.*)?)';
const HOW_MUCH = '(?:(?:about |around )?how (?:many hours|much time|much|long)(?: in total)?|what(?:\'s| is| was) the (?:total )?(?:number of hours|time))';
const PAST = [
  // how many hours did I work, how much time have I spent drawing, how much time did I spend on work
  new RegExp(`^${HOW_MUCH} (?:did|have|had) i (?:log(?:ged)? |(?:spen[dt]|put|do|did) )?(?:(?:on|at|in|into|for|with) )?(?:my )?(?<what>\\p{L}+)${TIME}$`, 'u'),
];
const NOW = new RegExp(`^${HOW_MUCH} do i (?:spend )?(?:usually |normally |typically )?(?:spend )?(?:(?:on|at) )?(?:my )?(?<what>\\p{L}+)(?<per> (?:a|per|each|every) (?:day|week|month|year))?$`, 'u');
const TIME_RU = '(?<time>(?: (?:в|во|за|с|со|до|после|этой|этим|прошл\\p{L}+|всего|на данный момент) ?.*)?)';
const PAST_RU = [
  new RegExp(`^сколько (?:всего )?(?:часов |времени )?(?:всего )?я (?:всего )?(?:потратил[аи]? (?:на )?|провел[аи]? (?:за |на )?)?(?<what>\\p{L}+)${TIME_RU}$`, 'u'),
  new RegExp(`^сколько (?:всего )?(?:часов |времени )?(?:ушло|потрачено) (?:у меня )?на (?<what>\\p{L}+)${TIME_RU}$`, 'u'),
];
/** What an activity may be called when I log it, by the word I ask with. */
const CALLED: [RegExp, RegExp][] = [
  [/^(?:work(?:ing|ed)?|job|office|работ\p{L}*)$/u, /^(?:work|job|office|работа)(?!\p{L})/iu],
  [/^(?:draw(?:ing|n)?|drew|рис(?:ова|у)\p{L}*)$/u, /^(?:draw|рисов)/iu], [/^(?:read(?:ing)?|чита\p{L}*|чтени\p{L}*)$/u, /^(?:read|чтени|чита)/iu],
  [/^(?:writ(?:e|ing|ten)|wrote|писа\p{L}*)$/u, /^(?:writ|писа|письмо)/iu], [/^(?:stud(?:y|ied|ying)|learn(?:ing|ed)?|уч(?:еб|ил)\p{L}*|занима\p{L}*)$/u, /^(?:stud|learn|уч[её]б)/iu],
  [/^(?:clean(?:ing|ed)?|убира\p{L}*|уборк\p{L}*)$/u, /^(?:clean|уборк)/iu], [/^(?:cook(?:ing|ed)?|готов\p{L}*)$/u, /^(?:cook|готовк)/iu],
  [/^(?:cod(?:e|ing|ed)|program(?:ming|med)|программир\p{L}*)$/u, /^(?:cod|program|программир)/iu], [/^(?:train(?:ing|ed)?|sports?|gym|exercis\p{L}+|тренир\p{L}*|спорт\p{L}*)$/u, /^(?:train|sport|gym|exercis|трениров|спорт)/iu],
];
/** Asked with a word that is no activity: these have answers of their own. */
const NOT_THIS = /^(?:sle(?:ep|pt|eping)|walk(?:ed|ing)?|spen[dt]|i|it|time|talk(?:ed|ing)?|call(?:ed|ing|s)?|phone|listen(?:ed|ing)?|music|сплю|спал\p{L}*|ходил\p{L}*|прошл\p{L}*|говорил\p{L}*|слушал\p{L}*|жил\p{L}*|был\p{L}*)$/u;

const stem = (word: string) => word.replace(/(?:ing|ed|s)$/u, '');

/** The months of `from`..`until` I logged hours in, said as what they are: "from January to June". */
function monthsSaid(months: string[], russian: boolean, year: boolean): string {
  const [first, last] = [months[0], months[months.length - 1]];
  const number = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
  if (russian) return first === last ? ru.monthLabel(number(first)) : `${ru.monthLabel(number(first))} – ${ru.monthLabel(number(last))}`;
  const name = (month: string) => (year ? MONTH_NAMES[Number(month.slice(5, 7)) - 1] : monthTitle(month));
  return first === last ? name(first) : `from ${name(first)} to ${name(last)}`;
}

export function aboutHours(question: string, life: LeadLife, marks: Marks): Reply | null {
  if (!life.months) return null;
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const now = russian ? null : NOW.exec(q);
  const found = now ?? (russian ? PAST_RU : PAST).map((one) => one.exec(q)).find(Boolean);
  const what = found?.groups?.what;
  if (!what || NOT_THIS.test(what)) return null;
  const called = CALLED.find(([word]) => word.test(what))?.[1];
  const is = (name: string) => (called ? called.test(name) : stem(what).length > 2 && stem(name.toLowerCase()) === stem(what));
  const work = !!called && called === CALLED[0][1];
  const { times } = timesIn(question, life.today);
  // "last night", "since I moved": a time this can't count by months
  // «сколько я работала в» a firm is told by that job
  if (russian && !times.length && /^ ?(?:в|во) /u.test(found.groups?.time ?? '') && !/^ ?(?:в|во) (?:общей|сумме|целом|среднем)/u.test(found.groups?.time ?? '')) return null;
  if (!times.length && /(?: (?:last|this|since|before|after|from|between|during|прошл\p{L}+|этой|этим|с|со|до|после) )/u.test(` ${found.groups?.time ?? ''} `)) return null;
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const lines: Entry[] = [];
  let [hours, label] = [0, ''];
  for (const entry of life.found) {
    if (entry.kind !== 'time' || entry.day > life.today || hide?.(entry)) continue;
    const month = Number(entry.day.slice(0, 4)) * 12 + Number(entry.day.slice(5, 7)) - 1;
    if (times.length && !times.some(([, from, until]) => month >= from && month <= until)) continue;
    const spent = (life.months.get(entry.day.slice(0, 7))?.hours ?? []).filter(([name]) => is(name));
    if (!spent.length) continue;
    label = spent[0][0];
    hours += spent.reduce((sum, [, n]) => sum + n, 0);
    lines.push(entry);
  }
  if (!lines.length) {
    if (!work || /^(?:how long|how much do)/u.test(q)) return null;
    const why = russian ? `Моих рабочих часов${times.length ? ' за это время' : ''} здесь нет.` : `My working hours${times.length ? ' from then' : ''} aren’t here.`;
    return { kind: 'unknown', why, rest: [], sure: true, settled: true };
  }
  lines.sort((a, b) => (a.day < b.day ? -1 : 1));
  const months = lines.map(({ day }) => day.slice(0, 7));
  const oneYear = times.length === 1 && /^\d{4}$/u.test(times[0][0]);
  const [n, each] = [Math.round(hours), Math.round(hours / lines.length)];
  const share = lines.slice(-6);
  if (now) {
    const say = `I logged about ${each.toLocaleString('en-US')} hours of ${label.toLowerCase()} a month, ${monthsSaid(months, false, false)}.`;
    return { kind: 'answer', say, from: 'counted', lines: share, rest: [], sure: true };
  }
  const one = months.length === 1;
  const all = russian
    ? `${one ? `В записях за ${monthsSaid(months, true, false)}` : `В записях за ${months.length} ${ru.plural(months.length, 'месяц', 'месяца', 'месяцев')} (${monthsSaid(months, true, false)})`} у меня ${ru.thousandsRu(n)} ${ru.plural(n, 'час', 'часа', 'часов')}: «${label}»${one ? '' : `, в среднем ${ru.thousandsRu(each)} в месяц`}.`
    : `I logged ${n.toLocaleString('en-US')} ${n === 1 ? 'hour' : 'hours'} of ${label.toLowerCase()} ${one ? `in ${monthTitle(months[0])}` : oneYear ? `in ${times[0][0]}, ${monthsSaid(months, false, true)}` : monthsSaid(months, false, false)}${one ? '' : `, about ${each} a month`}.`;
  return { kind: 'answer', say: all, from: 'counted', lines: share, rest: [], sure: true };
}
