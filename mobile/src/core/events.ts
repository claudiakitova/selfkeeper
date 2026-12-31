// My calendar on any day: an event with its hour, and a repeating one on every day it came. In my files it is one line, with its other
// days beside it, so that a class I go to every week doesn't fill a whole year.

import type { Entry } from './ask.ts';
import type { MonthView } from './life.ts';

type Months = ReadonlyMap<string, Pick<MonthView, 'calendar'>>;
/** `on`: the day its line stands on in my files, the first one of a repeating event. `time`: "19:30", or "". */
export type DayEvent = { text: string; time: string; on: string };
type Repeating = DayEvent & { days: string[] };

const known = new WeakMap<Months, Map<string, Repeating[]>>(); // month → the repeating events that came in it, their first day aside
function repeating(months: Months): Map<string, Repeating[]> {
  let all = known.get(months);
  if (all) return all;
  known.set(months, (all = new Map()));
  for (const { calendar } of months.values()) {
    for (const [on, text, time = '', later] of calendar) {
      if (!later) continue;
      const by = new Map<string, string[]>();
      for (const day of later.split(' ')) by.set(day.slice(0, 7), [...(by.get(day.slice(0, 7)) ?? []), day]);
      for (const [month, days] of by) all.set(month, [...(all.get(month) ?? []), { text, time, on, days }]);
    }
  }
  return all;
}

/** What my calendar has on a day, by the hour; what takes the whole day comes first. */
export function eventsOn(months: Months, day: string): DayEvent[] {
  const month = day.slice(0, 7);
  const own = (months.get(month)?.calendar ?? []).filter(([on]) => on === day).map(([on, text, time = '']) => ({ text, time, on }));
  const again = (repeating(months).get(month) ?? []).filter(({ days }) => days.includes(day)).map(({ text, time, on }) => ({ text, time, on }));
  return again.length || own.some(({ time }) => time) ? [...own, ...again].sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0)) : own;
}

/** A month's events, a repeating one once: its first day in that month and how many days it has there. */
export function eventsIn(months: Months, month: string): (DayEvent & { day: string; days: number })[] {
  const again = repeating(months).get(month) ?? [];
  const left = new Set(again);
  const own = (months.get(month)?.calendar ?? []).map(([on, text, time = '', later]) => {
    const its = later ? again.find((one) => left.has(one) && one.on === on && one.text === text && one.time === time) : undefined;
    if (its) left.delete(its);
    return { text, time, on, day: on, days: 1 + (its?.days.length ?? 0) };
  });
  return [...own, ...[...left].map(({ text, time, on, days }) => ({ text, time, on, day: days[0], days: days.length }))]
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
}

/** A line of my calendar on each of its days. */
export const everyTime = (entry: Entry): Entry[] => (entry.days ? [entry, ...entry.days.map((day): Entry => ({ ...entry, day, days: undefined }))] : [entry]);

/** "7:30 PM", «19:30». */
export function hourWords(time: string, russian = false): string {
  const [hour, minute] = [Number(time.slice(0, 2)), time.slice(3)];
  return russian ? `${hour}:${minute}` : `${hour % 12 || 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`;
}
