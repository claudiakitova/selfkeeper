// What People makes of my own words together with the rules of other features: my people (the one rule is about.ts's
// peopleLine, the same names as Me, never a second rule here), finding someone by any name I call them, how much of a
// long list shows at first, and whether what I typed for when someone died can be true. A file of its own because
// about.ts, me.ts and thisday.ts all read people.ts.
//
// Phone only: it reads what I typed on the phone (mine.ts), so there is no Python twin.

import { peopleLine } from './about.ts';
import { kinOf } from './kin.ts';
import type { Life, Person } from './life.ts';
import { findPeople, type Order } from './me.ts';
import { mineKey, said, type Mine } from './mine.ts';
import { alsoCalled, isClose, isGone, isOff, whoIs } from './people.ts';
import { joinedInto, joins } from './same.ts';
import { goneWhen as asDate } from './thisday.ts';
import { nameHasTyped, typedName } from './words.ts';

// ---------- my people ----------

/** One of my people: `chosen` when I said so myself, else Selfkeeper guessed them from my chats. */
export type OfMine = { person: Person; chosen: boolean };

/**
 * My people, the same ones in the same order as the line on Me (about.ts: peopleLine), each marked as my choice or a
 * guess. Someone who has died stays, as Me keeps them. A name with no chat behind it (its file was removed) has no
 * page to open and is left out.
 */
export function myPeopleNow(life: Pick<Life, 'months' | 'people'>, mine: Mine, today: string): OfMine[] {
  const names = peopleLine(life, mine, today)?.people ?? [];
  if (!names.length) return [];
  const wanted = new Set(names);
  const byName = new Map(life.people.filter((person) => wanted.has(person.name)).map((person) => [person.name, person] as const));
  return names.flatMap((name) => {
    const person = byName.get(name);
    // someone who has died is not a guess to confirm: they stay as someone I remember
    return person ? [{ person, chosen: isClose(mine, name) || isGone(mine, name) }] : [];
  });
}

/** The line under one of my people: who they are to me in my words; else that they are someone I remember, when they have
 * died; else when we last wrote (`lastLine`). That Selfkeeper guessed is said once, under the list (guessWords). */
export function ofMineLine({ person }: OfMine, mine: Mine, lastLine: string): string {
  return whoIs(mine, person.name) ?? (isGone(mine, person.name) ? 'Someone I remember' : lastLine);
}

/** What the small print under my people says: nothing when every one is my choice. */
export function guessWords(people: OfMine[]): string | null {
  const guesses = people.filter((one) => !one.chosen).length;
  if (!guesses) return null;
  if (guesses === people.length) return `Selfkeeper guessed ${guesses === 1 ? 'this one' : 'these'} from my last year of chats. ${guesses === 1 ? 'Is it' : 'Are they'} right?`;
  return `Selfkeeper guessed the ${guesses === 1 ? 'one' : 'ones'} with “Yes, mine” from my last year of chats.`;
}

/** The line under "One of my people" on the page of someone I chose. */
export function closeWords(people: OfMine[], name: string, gone: boolean): string | undefined {
  const one = people.find((each) => each.person.name === name);
  return one?.chosen && gone ? 'Stays here as someone I remember.' : undefined;
}

/** What a guess asks on their page, instead of two boxes that say opposite things. */
export const guessAsks = (first: string): { title: string; detail: string } => ({
  title: `Is ${first} one of my people?`,
  detail: 'Selfkeeper guessed so from my last year of chats.',
});

/** The line about my people I wrote on Me myself, or null: it stands there instead of the names below. */
export const myPeopleWords = (mine: Mine): string | null => said(mine, mineKey.about('people'));

// ---------- finding someone ----------

const called = new WeakMap<Mine, Map<string, string>>();

/** person → every other word they can be found by: the names I call them, who they are to me, a name I joined. Read from my
 * own words, which are few, once per change of them. */
function otherWords(mine: Mine): Map<string, string> {
  let out = called.get(mine);
  if (out) return out;
  out = new Map();
  const names = new Set(joins(mine).values());
  for (const key of Object.keys(mine)) {
    const found = /^person:(.*):(?:names|is)$/s.exec(key);
    if (found) names.add(found[1]);
  }
  for (const name of names) out.set(name, [...alsoCalled(mine, name), whoIs(mine, name) ?? '', ...joinedInto(mine, name)].filter(Boolean).join(' '));
  called.set(mine, out);
  return out;
}

/** findPeople (me.ts), and with them whoever I find by another name I call them or by who they are to me: «Петрович» finds
 * Grandpa once I wrote «мой дед, Иван Петрович». A single letter looks only in the names. Whom I took off People is found only by
 * typing. */
export function searchPeople(everyone: Person[], query: string, order: Order, mine: Mine): { people: Person[]; groups: Person[] } {
  const people = query.trim() ? everyone : everyone.filter((person) => !isOff(mine, person.name));
  const found = findPeople(people, query, order);
  const typed = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (typed.join('').length < 2) return found;
  const other = otherWords(mine);
  // "granddad" and «дедушка» find Grandpa
  const kin = typed.length === 1 ? kinOf(typed[0]) : null;
  if (!other.size && !kin) return found;
  const words = typed.map(typedName);
  const names = new Set([...found.people, ...found.groups].map((person) => person.name));
  const had = names.size;
  for (const person of people) {
    const more = other.get(person.name);
    if (kin && !person.group && kinOf(person.name.split(/\s+/u)[0]) === kin) names.add(person.name);
    if (more && words.every((word) => nameHasTyped(person.name, word) || nameHasTyped(more, word))) names.add(person.name);
  }
  return names.size === had ? found : findPeople(people.filter((person) => names.has(person.name)), '', order);
}

/** Whom I took off People, people first, A to Z: at the end of the page, to put them back. */
export function takenOff(people: Person[], mine: Mine): Person[] {
  const off = findPeople(people.filter((person) => isOff(mine, person.name)), '', 'name');
  return [...off.people, ...off.groups];
}

/** Names for "People I remember" (Settings) by what I typed. Those with a word that starts so come alone when there are
 * any: the loose search, which forgives a typo, would answer "Ann" with Daniel and Grandpa, and nobody should meet a wrong
 * name there. `dated` are names only my calendar has; "Anna" is left out when Anna Berg is found. */
export function namesToRemember(people: Person[], dated: string[], query: string, mine: Mine): string[] {
  const typed = query.trim().toLocaleLowerCase();
  if (typed.length < 2) return [];
  const starts = (name: string) => ` ${name.toLocaleLowerCase()}`.includes(` ${typed}`);
  const found = searchPeople(people, query, 'name', mine).people.map((person) => person.name);
  const near = found.filter(starts);
  const chats = near.length ? near : found;
  const known = people.map((person) => person.name.toLocaleLowerCase());
  return [...new Set([...chats, ...dated.filter((name) => starts(name) && !known.some((one) => one.startsWith(`${name.toLocaleLowerCase()} `)))])];
}

/** How many people show before "Show all": a long life has a thousand, and one letter typed finds most of them. */
export const FIRST_PEOPLE = 40;

/** The part of a list that shows: all of it once I asked for all of this very list (`openFor` is the search it was asked
 * for, "" for the whole list), so typing another letter starts short again. */
export function firstPart<X>(list: X[], query: string, openFor: string | null): X[] {
  return openFor === query.trim() ? list : list.slice(0, FIRST_PEOPLE);
}

// ---------- when someone died ----------

const YEAR = /(?<!\d)(\d{4})(?!\d)/g;
const IN_NUMBERS = /(?<!\d)(\d{1,2})[./](\d{1,2})[./](\d{4})(?!\d)/;
const TO_COME = /^\s*(?:tomorrow|next\s|завтра|послезавтра|в следующ)/iu;

/**
 * What to say when what I typed for when someone died can't be: a time that hasn't come. Null for anything else, also what
 * can't be read as a date ("last spring"), and also a time before our last message: a chat goes on in a group, and only I
 * know. A date in numbers is refused only when it is to come whichever number is the month.
 */
export function goneProblem(typed: string, today: string): string | null {
  const problem = "That time hasn't come yet. I can fix the date, or leave it empty.";
  if (TO_COME.test(typed)) return problem;
  const day = asDate(typed);
  if (day) return day > today.slice(0, day.length) ? problem : null;
  const numbers = IN_NUMBERS.exec(typed);
  if (numbers) {
    const [, a, b, year] = numbers;
    const readings = [[a, b], [b, a]].filter(([month]) => Number(month) >= 1 && Number(month) <= 12);
    if (readings.length && readings.every(([month, d]) => `${year}-${month.padStart(2, '0')}-${d.padStart(2, '0')}` > today)) return problem;
    return null;
  }
  return [...typed.matchAll(YEAR)].some(([, year]) => year > today.slice(0, 4)) ? problem : null;
}
