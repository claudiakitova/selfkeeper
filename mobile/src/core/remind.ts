// "Remind me" on a date of My 2027 and on a plan: my phone says it on the days I chose before it, at ten in the morning. Only what I
// asked for: nothing here is ever set by itself. What I chose is kept by a mark of the date, not by its words (markof.ts), so a plan I
// move takes its reminders along. The phone is told again each time my life opens, from the same dates the page shows: whoever has
// died since, whom I keep out, a time I handle with care, a date I hid or a plan I deleted is not among them, and says nothing.
//
// The phone shows a reminder also while it is locked. A birthday is said by its name. My own words, a plan or a line from my calendar,
// are said only when I choose so, and what is hard for me never is: then the phone says that there is a date, and a tap shows which.
//
// Phone-only.

import { fine, sureDates, weekdayOf, type Known, type Sure } from './coming.ts';
import { addDays, MONTH_NAMES, when } from './dates.ts';
import { isDark } from './gentle.ts';
import { parted, withoutParted } from './lastwords.ts';
import { markOf } from './markof.ts';
import { mineKey, thingsOf, type Mine } from './mine.ts';
import { addMonths } from './today.ts';

/** How long before the date: a month, a week, a day, or on the day itself. */
export const BEFORE = ['30', '7', '1', '0'] as const;
export type Before = (typeof BEFORE)[number];
export const BEFORE_WORDS: Record<Before, string> = { '30': 'A month before', '7': 'A week before', '1': 'The day before', '0': 'On the day' };
const SAYS: Record<Before, string> = { '30': 'In a month', '7': 'In a week', '1': 'Tomorrow', '0': 'Today' };

/** The hour of the day the phone says it. */
export const HOUR = 10;
/** The day and the hour now, by this phone's clock. */
export type Now = { day: string; hour: number };

/** What I chose for one date. `day` is when the date was at that moment, for a reminder whose date isn't here anymore. */
export type Reminder = { id: string; day: string; before: Before[]; shown: boolean };

type Date_ = Pick<Sure, 'key' | 'text' | 'why' | 'day' | 'birthday'>;
/** What names a date's reminder among my words. */
export const remindId = (key: string): string => markOf(key);

export function remindersOf(mine: Mine): Reminder[] {
  return thingsOf(mine, 'remind').flatMap(({ id, parts }) => {
    const chosen = (parts.before ?? '').split(' ');
    const before = BEFORE.filter((one) => chosen.includes(one));
    return before.length && /^\d{4}-\d\d-\d\d$/u.test(parts.day ?? '') ? [{ id, day: parts.day, before, shown: parts.shown === 'yes' }] : [];
  });
}
export const reminderOf = (mine: Mine, key: string): Reminder | null => remindersOf(mine).find(({ id }) => id === remindId(key)) ?? null;

/** The day the phone says it: a month before May 31 is April 30. */
export const sayingDay = (day: string, before: Before): string => (before === '30' ? addMonths(day, -1) : addDays(day, -Number(before)));

/** Whether that moment is still to come. */
const ahead = (day: string, before: Before, now: Now): boolean => {
  const on = sayingDay(day, before);
  return on > now.day || (on === now.day && now.hour < HOUR);
};
/** What can still be chosen for a date. */
export const canBefore = (day: string | null, now: Now): Before[] => (day ? BEFORE.filter((one) => ahead(day, one, now)) : []);

/** Whether the phone may say what the date is, also while it is locked: nothing hard, and nobody I keep out. */
export const mayShow = (mine: Mine, date: Pick<Date_, 'text' | 'why'>): boolean => fine(mine, `${date.text}. ${date.why}`) && !isDark(date.text) && !isDark(date.why);

/** How a new reminder begins: a birthday with its name; my own words the way I chose the last time, and without them the first time. With
 * the app's lock on nothing is said until I choose it. */
export function showsAtFirst(mine: Mine, date: Pick<Date_, 'text' | 'why' | 'birthday'>, locked: boolean): boolean {
  if (!mayShow(mine, date)) return false;
  return date.birthday ? !locked : (remindersOf(mine).at(-1)?.shown ?? false);
}

/** What the phone says: "Tomorrow: Anna's birthday", with the day under it, or only that there is a date. */
export function sayingOf(date: Pick<Date_, 'text'> & { day: string }, before: Before, shown: boolean): { title: string; body: string } {
  if (!shown) return { title: `${SAYS[before]}: a date I want to remember`, body: 'A tap shows which one' };
  const { day, text } = date;
  return { title: `${SAYS[before]}: ${text}`, body: `${weekdayOf({ day, month: day.slice(0, 7) }, day.slice(0, 4))}, ${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}` };
}

/** What to keep when I choose. Nothing chosen takes the reminder away. */
export function setReminder(date: { key: string; day: string }, before: readonly Before[], shown: boolean): [key: string, words: string | null][] {
  const part = (name: string) => mineKey.part('remind', remindId(date.key), name);
  const some = BEFORE.filter((one) => before.includes(one));
  return [[part('before'), some.join(' ') || null], [part('day'), some.length ? date.day : null], [part('shown'), some.length && shown ? 'yes' : null]];
}
export const dropReminder = (id: string): [key: string, words: string | null][] => ['before', 'day', 'shown'].map((name) => [mineKey.part('remind', id, name), null]);
/** A tap on one of them: on, or off again. */
export const toggled = (before: readonly Before[], one: Before): Before[] => BEFORE.filter((each) => (each === one ? !before.includes(one) : before.includes(each)));

const short = (day: string) => `${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;
/** "Reminder on March 6 and March 13", under a date's name: the ones still to come. Empty when they are over. */
export function reminderLine(day: string, { before }: Pick<Reminder, 'before'>, now: Now): string {
  const days = before.filter((one) => ahead(day, one, now)).map((one) => short(sayingDay(day, one)));
  if (!days.length) return '';
  return `Reminder on ${days.length < 3 ? days.join(' and ') : `${days.slice(0, -1).join(', ')} and ${days[days.length - 1]}`}`;
}

/** The dates a page about the year ahead shows, from today to the end of next year. */
export function datesAhead(known: Known, from: string, until: string, born: string | null): Sure[] {
  return withoutParted(sureDates(known, from, until, born), known.life.people, (name) => parted(known.files, name, known.today));
}
export const lastDayAhead = (today: string): string => `${Number(today.slice(0, 4)) + 1}-12-31`;

/** One thing for the phone to say. `id` holds all of it, so one that is there already isn't told again. */
export type Saying = { id: string; day: string; hour: number; title: string; body: string; date: string };
const START = 'remind:';
/** Whether the phone has it from here. */
export const isSaying = (id: string): boolean => id.startsWith(START);
const MOST = 60; // an iPhone keeps 64 for one app: the nearest ones, and the next ones when the app opens again

/** Everything the phone should say, the nearest first. `dates` are those of `datesAhead`. */
export function sayings(dates: readonly Sure[], mine: Mine, now: Now): Saying[] {
  const chosen = new Map(remindersOf(mine).map((one) => [one.id, one]));
  if (!chosen.size) return [];
  const all = dates.flatMap((date): Saying[] => {
    const id = remindId(date.key);
    const one = chosen.get(id);
    const { day } = date;
    if (!one || !day) return [];
    const shown = one.shown && mayShow(mine, date);
    return one.before.filter((each) => ahead(day, each, now)).map((each) => {
      const say = { day: sayingDay(day, each), hour: HOUR, ...sayingOf({ text: date.text, day }, each, shown), date: id };
      return { id: `${START}${markOf(JSON.stringify(say))}`, ...say };
    });
  });
  return all.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)).slice(0, MOST);
}

/** What My reminders lists: each with how the page says its date, or, when that date isn't here anymore, only its day. Those whose day
 * is over are left out. */
export function listed(dates: readonly Sure[], mine: Mine, now: Now): { id: string; text: string; line: string; here: boolean }[] {
  const byId = new Map(dates.map((date) => [remindId(date.key), date]));
  return remindersOf(mine)
    .map((one) => ({ one, date: byId.get(one.id) }))
    .filter(({ one, date }) => (date?.day ?? one.day) >= now.day)
    .sort((a, b) => ((a.date?.day ?? a.one.day) < (b.date?.day ?? b.one.day) ? -1 : 1))
    .map(({ one, date }) => ({
      id: one.id, here: !!date?.day,
      text: date?.text ?? `A date on ${when(one.day)}`,
      line: date?.day ? reminderLine(date.day, one, now) || `The phone has said it. The day is ${short(date.day)}` : 'It isn’t among my dates now, so the phone says nothing',
    }));
}
