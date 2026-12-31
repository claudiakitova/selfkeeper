// What comes up by itself: a memory, a date, someone to write to, one thing for today, a question for me. Each can be turned off
// (Settings, "What comes up by itself"), and one memory or one date can be taken out for good. Here are only the marks and the
// questions the other files ask about them; everything I hid, as one list to bring back, is in hidden.ts.
//
// Phone only: these are marks I make on the phone (mine.ts), so there is no Python twin.

import { addDays, when } from './dates.ts';
import { markOf } from './markof.ts';
import { marked, mineKey, said, saidUnder, type Mine } from './mine.ts';
import type { FileLife } from './readers.ts';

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

/** "Hide this": nothing of this day comes up by itself. It stays in My story and in Ask. Only the day is kept, not what the memory said. */
export const dayOff = (mine: Mine, day: string): boolean => marked(mine, mineKey.upNot('memory', day));
export const setDayOff = (day: string, off: boolean): [key: string, words: string | null] => [mineKey.upNot('memory', day), off ? 'yes' : null];
/** Those days, the newest first. */
export const daysOff = (mine: Mine): string[] => saidUnder(mine, 'up:not:memory:').map(([day]) => day).sort().reverse();

/** A memory I hid is told by its day. When my files are read by another clock (dates.ts: daysByPhone), a line of that day can stand on
 * the one before or after: that day is hidden too. `was`: my life as it was read before. */
export function hiddenAlong(mine: Mine, was: Lines, now: Lines): [key: string, words: string][] {
  const out = new Map<string, string>();
  const off = daysOff(mine);
  if (!off.length) return [];
  const beside = new Map<string, Set<string>>(); // the days around → what stands there now
  for (const day of off) for (const at of [day, addDays(day, -1), addDays(day, 1)]) beside.set(at, new Set());
  for (const [day, words] of linesOf(now)) beside.get(day)?.add(words);
  for (const [day, words] of linesOf(was)) {
    if (!words || !dayOff(mine, day) || beside.get(day)!.has(words)) continue;
    for (const at of [addDays(day, -1), addDays(day, 1)]) if (beside.get(at)!.has(words)) for (const [key, value] of [setDayOff(at, true)]) out.set(key, value!);
  }
  return [...out].filter(([key]) => !marked(mine, key));
}
type Lines = Pick<FileLife, 'posts' | 'stories' | 'comments' | 'kept' | 'replies' | 'said'>;
function* linesOf(files: Lines): Generator<[day: string, words: string]> {
  for (const list of [files.posts, files.stories, files.comments, files.kept]) for (const rows of list.values()) for (const [day, ...rest] of rows) yield [day, rest.join('\n')];
  for (const [day, person, said, reply] of files.replies) yield [day, [person, said, reply].join('\n')];
  for (const [day, ...rest] of files.said) yield [day, rest.slice(0, 3).join('\n')];
}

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
/** What puts it back. A date names a person or says what my calendar does, so it is a mark that can't be read (markof.ts). */
export const dateKey = (key: string): string => mineKey.upNot('date', markOf(dateId(key)));
/** Whether I hid this date: "Hide this date". */
export const dateOff = (mine: Mine, key: string): boolean => marked(mine, dateKey(key));
/** What a tap keeps: only what kind of date it is and its day ("birthday 2027-03-09"). */
export const setDateOff = (date: { key: string; kind: string; day: string | null; month: string | null }, off: boolean): [key: string, words: string | null] => [dateKey(date.key), off ? [date.kind, date.day ?? date.month].filter(Boolean).join(' ') : null];
/** What I hid, as [what puts it back, what it is]. `texts`: how the page says those that are still in my data (coming.ts: hiddenDates). */
export function datesOff(mine: Mine, texts: ReadonlyMap<string, string> = new Map()): [key: string, text: string][] {
  return saidUnder(mine, 'up:not:date:').map(([id, words]) => {
    const key = mineKey.upNot('date', id);
    const [kind, day] = words.split(' ');
    // a birthday is each year's
    const on = day ? (kind === 'birthday' ? `, ${when(day).replace(/,? \d{4}$/u, '')}` : `, ${when(day)}`) : '';
    return [key, texts.get(key) ?? `${kind === 'birthday' ? 'A birthday' : kind === 'calendar' ? 'A date from my calendar' : kind === 'plan' ? 'A plan of mine' : 'A date'}${on}`];
  });
}
/** What I hid that came from the phone's calendar: with "Turn off and take it out" its marks go too. */
export const fromCalendar = (mine: Mine): string[] => saidUnder(mine, 'up:not:date:').flatMap(([id, words]) => (words.startsWith('calendar') ? [mineKey.upNot('date', id)] : []));

// ---------- what changed, on My story ----------

const CHANGES = mineKey.upNot('story', 'changes');
/** Whether the row about what changed is off My story: I took it off, and nothing new has changed since. `ids`: the changes there are now. */
export const changesOff = (mine: Mine, ids: readonly string[]): boolean => {
  const seen = said(mine, CHANGES)?.split(' ');
  return !!seen && ids.every((id) => seen.includes(id));
};
export const setChangesOff = (ids: readonly string[], off: boolean): [key: string, words: string | null] => [CHANGES, off ? ids.join(' ') : null];
/** Whether I took it off, whatever has changed since: Settings names it, with the way there. */
export const tookChangesOff = (mine: Mine): boolean => marked(mine, CHANGES);

// ---------- "Same person?", on People ----------

const SAME = mineKey.upNot('people', 'same');
/** "Hide this section": the question whether two names are one person isn't under My people anymore. It waits, closed, at the end of
 * People, with the way back; what I answered and skipped stays as it is. */
export const sameOff = (mine: Mine): boolean => marked(mine, SAME);
export const setSameOff = (off: boolean): [key: string, words: string | null] => [SAME, off ? 'yes' : null];

/** The marks here, for what is worked out again only when one of them changes (thisday.ts: marksOf). */
export const upMarks = (mine: Mine): [key: string, words: string][] => saidUnder(mine, 'up:').map(([rest, words]) => [`up:${rest}`, words]);
