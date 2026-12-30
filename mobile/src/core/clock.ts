// "What time is it?", «Который час?»: my phone's own clock, with the day after it. What time it is in some town isn't in my data: then
// the time here is said, and that this one isn't known.
//
// Phone-only.

import { tidy } from './again.ts';
import { longDate } from './day.ts';
import type { LeadLife, Reply } from './lead.ts';
import { WEEKDAY_RU, weekdayOf } from './theday.ts';
import * as ru from './words.ts';

const IT_IS = /^(?:(?:do you know|can you tell me|what is|what's) )?(?:what time (?:is it|it is)|what(?:'s| is) the time|the time)(?: (?:right )?now| here| today)*(?<town> in (?!(?:my|the|this|a) )\p{L}[\p{L}'-]*(?: \p{L}[\p{L}'-]*){0,2})?$/u;
const IT_IS_RU = /^(?:(?:который|какой) (?:сейчас )?час|сколько (?:сейчас |там )?(?:времени|время)|(?:какое (?:сейчас )?время|сколько (?:сейчас )?на часах))(?: (?:сейчас|теперь|там))*(?<town> (?:в|на) (?!(?:моей|моем|этом|эту|это|конце|начале|день|неделю|году) )\p{L}[\p{L}-]*(?: \p{L}[\p{L}-]*)?)?$/u;

const two = (n: number) => String(n).padStart(2, '0');

/** `now` is the phone's clock. */
export function whatTime(question: string, life: Pick<LeadLife, 'today'>, now = new Date()): Reply | null {
  const russian = ru.isCyrillic(question);
  const found = (russian ? IT_IS_RU : IT_IS).exec(tidy(question));
  if (!found) return null;
  const [hour, minute] = [now.getHours(), two(now.getMinutes())];
  const time = russian ? `${hour}:${minute}` : `${hour % 12 || 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`;
  if (found.groups?.town) {
    return { kind: 'unknown', why: russian ? `Здесь на телефоне ${time}. Который час в других городах, отсюда не видно.` : `It’s ${time} here, by this phone. What time it is in other towns isn’t in my data.`, rest: [], sure: true, settled: true };
  }
  const say = russian ? `Сейчас ${time}, ${WEEKDAY_RU[weekdayOf(life.today)]}, ${ru.dayLabel(life.today)}.` : `It’s ${time} on ${longDate(life.today)}.`;
  return { kind: 'answer', say, from: 'app', lines: [], rest: [], sure: true };
}
