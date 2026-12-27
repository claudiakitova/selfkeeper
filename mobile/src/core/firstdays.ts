// Three birthdays, asked for once when my life here begins, so that the year ahead has something in it from the first day. Me asks when
// fewer than three are known from my contacts, my calendar and my notes, and "Not now" ends it: "Add a birthday" stays at the end of My 2027. Each
// becomes a note of mine, "Leo's birthday", as the ones written there do.
//
// Phone-only.

import type { Found } from './birthdays.ts';
import { MONTH_NAMES, noteDate } from './dates.ts';
import type { Person } from './life.ts';
import type { Mine } from './mine.ts';
import { birthdayProblem, birthdayYear } from './note.ts';
import { isGone } from './people.ts';
import { birthdayNote, birthdayTitle, saysBirthday } from './writedown.ts';
import { shortName } from './person.ts';
import type { PutOff } from './renew.ts';

export const WANTED = 3;
/** What "Not now" and the first one I write put away for good. */
export const ASKED = 'birthdays';
export const FOR_GOOD = '9999-12-31';

/** How many birthdays of others are known. */
export const knownBirthdays = (found: readonly Found[]): number => new Set(found.filter(({ who }) => who !== 'me').map(({ who }) => who.toLowerCase())).size;
/** Whether Me may still ask, before anything is read. */
export const mayAsk = (later: PutOff, today: string): boolean => !(Object.hasOwn(later, ASKED) && later[ASKED] > today);

/** Names to tap instead of typing: my people whose birthday isn't here, as their page would write it. Nobody who has died. */
export function namesToTap(ofMine: readonly Person[], people: Person[], mine: Mine, found: readonly Found[], kept: readonly string[]): string[] {
  const titles = new Set([...found.map(({ who }) => `${who}'s birthday`.toLowerCase()), ...kept.map((title) => title.toLowerCase())]);
  return ofMine.flatMap((person) => {
    if (person.group || isGone(mine, person.name)) return [];
    const title = birthdayNote(person.name, people, mine);
    return title && !titles.has(title.toLowerCase()) && !titles.has(`${person.name}'s birthday`.toLowerCase()) ? [shortName(person, people)] : [];
  });
}

/** The note a birthday becomes, or what is still missing and where. */
export function birthdayFrom(typed: string, month: string, day: string, today: string, people: Person[]): { title: string; date: string } | { at: 'name' | 'date'; words: string } {
  const title = birthdayTitle(typed);
  if (!title || !saysBirthday(title, people)) return { at: 'name', words: 'Write whose birthday it is, just the name, like: Leo.' };
  const date = noteDate(birthdayYear(month, day, today), month, day);
  return date?.length === 10 ? { title, date } : { at: 'date', words: birthdayProblem(month, day) };
}
export const dayOfMonth = (date: string): string => `${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}`;
