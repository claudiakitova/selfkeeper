// What comes up by itself: a memory, a date, someone to write to, one thing for today, a question for me. Each can be turned off
// (Settings, "What comes up by itself"), and one memory or one date can be taken out for good. Here are only the marks and the
// questions the other files ask about them; everything I hid, as one list to bring back, is in hidden.ts.
//
// Phone only: these are marks I make on the phone (mine.ts), so there is no Python twin.

import { marked, mineKey, saidUnder, type Mine } from './mine.ts';

/** In the order the page has them. */
export const COMES_UP = ['memories', 'dates', 'people', 'card', 'questions'] as const;
export type ComesUp = (typeof COMES_UP)[number];

/** Each with what it is, in the words of the page. */
export const COMES_UP_WORDS: Record<ComesUp, { title: string; detail: string }> = {
  memories: { title: 'Memories', detail: 'This time in my other years, on Me and Today' },
  dates: { title: 'Dates', detail: 'A birthday or a plan in the next two weeks, on Me and Today' },
  people: { title: 'People to write to', detail: 'Someone I haven’t written to in a long time' },
  card: { title: 'One thing for today', detail: 'A card on Me, with something from my list or my plans' },
  questions: { title: 'Questions for me', detail: 'One question on Today' },
};

/** Whether it still comes up: all of it does until I say no. */
export const comesUp = (mine: Mine, what: ComesUp): boolean => !marked(mine, mineKey.upOff(what));

/** What a tap on its row keeps. */
export const setComesUp = (what: ComesUp, on: boolean): [key: string, words: string | null] => [mineKey.upOff(what), on ? null : 'yes'];

// ---------- one memory ----------

/** "Not this one": nothing of this day comes up by itself. It stays in My story and in Ask. */
export const dayOff = (mine: Mine, day: string): boolean => marked(mine, mineKey.upNot('memory', day));
/** `words`: how the memory I hid begins, so that I know it again in the list of what I hid. */
export const setDayOff = (day: string, off: boolean, words = ''): [key: string, words: string | null] => [mineKey.upNot('memory', day), off ? words.trim() || 'yes' : null];
/** Those days, the newest first. */
export const daysOff = (mine: Mine): string[] => saidUnder(mine, 'up:not:memory:').map(([day]) => day).sort().reverse();

// ---------- one date ----------

/**
 * What a date of My 2027 is about, the same in every year: "Adopted Pixel" is one thing, whether it is three years or a thousand
 * days. `key` is the date's own (coming.ts, today.ts), which ends with its day in that year. An event in my calendar is only
 * itself.
 */
export function dateId(key: string): string {
  if (key.startsWith('calendar ')) return key;
  const once = key.replace(/ \d{4}-\d\d(?:-\d\d)?$/u, '').replace(/^mine$/u, 'my birthday');
  const days = /^days (.+) \d{4,5}$/u.exec(once)?.[1];
  if (days) return /^\d{4}-\d\d/u.test(days) ? `since ${days}` : `friend ${days}`;
  return once;
}
/** Whether I took this date off: "Don't show this date". */
export const dateOff = (mine: Mine, key: string): boolean => marked(mine, mineKey.upNot('date', dateId(key)));
/** `text` is how the page says it, so the list of what I took off can say it too. */
export const setDateOff = (key: string, text: string | null): [key: string, words: string | null] => [mineKey.upNot('date', dateId(key)), text];
/** What I took off, as [what puts it back, how the page said it]. */
export const datesOff = (mine: Mine): [key: string, text: string][] => saidUnder(mine, 'up:not:date:').map(([id, text]) => [mineKey.upNot('date', id), text]);
/** What I took off that came from the phone's calendar: with "Turn off and take it out" its words go too. */
export const fromCalendar = (mine: Mine): string[] => datesOff(mine).map(([key]) => key).filter((key) => key.startsWith(mineKey.upNot('date', 'calendar ')));

/** The marks here, for what is worked out again only when one of them changes (thisday.ts: marksOf). */
export const upMarks = (mine: Mine): [key: string, words: string][] => saidUnder(mine, 'up:').map(([rest, words]) => [`up:${rest}`, words]);
