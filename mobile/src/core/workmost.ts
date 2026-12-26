// "When am I most productive?", "When did I work the most?", «Когда я больше всего работала?»: how productive a day was isn't kept
// anywhere here. The hours I logged for work are, by the month, when I logged them.
//
// Phone-only.

import { tidy } from './again.ts';
import { careHidden, timesIn, type Entry, type Marks } from './ask.ts';
import { monthTitle } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^${text}$`, 'u');
const TIME = '(?<time>(?: (?:in|during|of|this|last|over) (?:the )?.+)?)';
const PRODUCTIVE = [
  re(`(?:when|what time|which (?:day|month|year|time)|what (?:day|month|year))(?: of (?:the )?(?:day|week|month|year))? (?:am|was|were|have) i (?:been )?(?:the )?(?:most|more|usually|normally)(?: the most)? (?:productive|efficient|focused)${TIME}`),
  re(`(?:when|what) (?:is|was|were|are) my (?:most productive|busiest|best working) (?:time|day|days|month|months|week|hours|year)(?: (?:of (?:the )?(?:day|week|year)|at work))?${TIME}`),
];
const WORKED = [
  re(`(?:when|(?:in )?(?:which|what) (?:month|year)) (?:did|do|have) i (?:work(?:ed)?|been working) (?:the )?(?:most|hardest|a lot)${TIME}`),
  re(`(?:in )?(?:which|what) month did i (?:spend|log|have) (?:the )?most (?:time|hours) (?:on|at|of|for) work${TIME}`),
];
const PRODUCTIVE_RU = re('когда я (?:(?:наиболее|самая|самый|более|больше всего|обычно) )*(?:продуктив\\p{L}+|эффектив\\p{L}+)(?: всего)?(?<time>(?: (?:в|за|этой|этим|прошл\\p{L}+) .+)?)');
const WORKED_RU = re('(?:когда|в каком месяце) я (?:(?:больше|дольше) всего )?работал[аи]?(?: (?:больше|дольше) всего)(?<time>(?: (?:в|за|прошл\\p{L}+) .+)?)|(?:когда|в каком месяце) я (?:больше|дольше) всего работал[аи]?(?: (?:в|за|прошл\\p{L}+) .+)?');
const HOURS = /(?:^|[ ,:])(?:work|job|работа) \((\d[\d,.]*) h\)/iu;

export function aboutWorkedMost(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const productive = (russian ? [PRODUCTIVE_RU] : PRODUCTIVE).some((one) => one.test(q));
  if (!productive && !(russian ? [WORKED_RU] : WORKED).some((one) => one.test(q))) return null;
  const { times } = timesIn(question, life.today);
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  let logged = 0; // months of it
  let most: { entry: Entry; hours: number } | null = null;
  for (const entry of life.found) {
    if (entry.kind !== 'time' || entry.day > life.today || hide?.(entry)) continue;
    const month = Number(entry.day.slice(0, 4)) * 12 + Number(entry.day.slice(5, 7)) - 1;
    if (times.length && !times.some(([, from, until]) => month >= from && month <= until)) continue;
    const hours = Number(HOURS.exec(entry.text)?.[1].replace(/,/gu, '') ?? 0);
    if (hours > 0) logged += 1;
    if (hours > 0 && (!most || hours >= most.hours)) most = { entry, hours };
  }
  const none = russian ? (productive ? 'Продуктивность здесь нигде не записана.' : `Моих рабочих часов${times.length ? ' за это время' : ''} здесь нет.`) : productive ? 'How productive I am isn’t kept anywhere here.' : `My working hours${times.length ? ' from then' : ''} aren’t here.`;
  if (!most) return { kind: 'unknown', why: none, rest: [], sure: true };
  const day = most.entry.day;
  const say = logged === 1
    ? russian ? `Рабочие часы здесь есть только за один месяц, ${ru.monthLabel(Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1)}: ${ru.thousandsRu(most.hours)}.` : `${monthTitle(day.slice(0, 7))} is the only month${times.length ? ' of it' : ''} with my working hours here: ${most.hours}.`
    : russian ? `Больше всего рабочих часов у меня записано ${ru.inMonth(Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1)}: ${ru.thousandsRu(most.hours)}.`
    : `The month with the most hours of work I logged is ${monthTitle(day.slice(0, 7))}, with ${most.hours}.`;
  return { kind: 'answer', say: productive ? `${none} ${say}` : say, from: 'counted', lines: [most.entry], rest: [], sure: true };
}
