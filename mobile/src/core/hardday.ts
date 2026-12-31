// What the hard-day page shows, worked out from what I wrote and marked: who I am, where I live, my note to myself, one
// person to call, the others, and those I remember. Few things, in a steady order, and nothing said as a fact that I
// didn't say: a line the app worked out is left out, or said with its time ("In August 2025 I lived in Berlin."). Work
// and what matters to me are never here: a hard day is not when to read them.
//
// Phone only: it reads what I typed on the phone (core/mine.ts), so there is no Python twin.

import { notesForMe } from './ahead-me.ts';
import { aboutLines, agreed, hiddenKey, myPeopleList, type Drafts, type MyPerson } from './about.ts';
import { MONTH_NAMES } from './dates.ts';
import type { Life, Person } from './life.ts';
import { marked, mineKey, said, type Mine } from './mine.ts';
import { hurtsMe, lostBy } from './over.ts';
import { firstOf, wordOf } from './names.ts';
import { alsoCalled, isGone, isQuiet, numberFor, phoneOf, type Phones } from './people.ts';
import { names } from './person.ts';
import { otherNames, sameName } from './words.ts';

/** One of my people on the hard-day page. `phone` is the number that calls them: the one I typed, else the one in my
 * contacts, when it is one the phone can call. */
export type HardDayPerson = MyPerson & { phone: string | null };

export type HardDay = {
  /** where I live, in my words; or where my data last knew me to live, with its time; or nothing */
  home: string | null;
  /** the note to myself that goes right under the date */
  note: string | null;
  /** the one person the page is about, then the others, for a row each */
  first: HardDayPerson | null;
  others: HardDayPerson[];
  /** those among my people who have died: they stay, with no way to call */
  remembered: MyPerson[];
  /** my other notes to myself, and the lines about me I wrote, lower on the page */
  more: string[];
  /** whose number I could add on a good day, when the first person has none */
  addNumber: HardDayPerson | null;
};

const WORD = /[\p{L}\p{N}]+/gu;
const CAPITAL = /^\p{Lu}/u;
/** Names that are also what I call someone in the middle of a sentence: "call mom" names Mom. */
const FAMILY = new Set(['mom', 'mum', 'mama', 'mother', 'dad', 'papa', 'father', 'grandma', 'granny', 'grandpa', 'grandad', 'мама', 'папа', 'бабушка', 'дедушка']);

/** Where a note names one of my people, or -1: by the name I'd say ("Leo"), by another name I call them (`called`), by a
 * short or Russian form of it («Лео», "Аня" for Anna), or by who they are to me ("my partner"), when I wrote that on
 * their page. */
export function namedAt(note: string, person: Pick<MyPerson, 'name' | 'shown' | 'is'>, called: string[] = []): number {
  const low = note.toLowerCase();
  const other = called.find((name) => names(note, name));
  if (other) return low.indexOf(other.toLowerCase());
  if (names(note, person.shown)) return low.indexOf(person.shown.toLowerCase());
  if (FAMILY.has(person.shown.toLowerCase()) && names(low, person.shown.toLowerCase())) return low.indexOf(person.shown.toLowerCase());
  const who = person.is?.toLowerCase().replace(/[\s.,!?]+$/, '') ?? '';
  if (who.length >= 5 && names(low, who)) return low.indexOf(who);
  if (/\s/.test(person.shown.trim())) return -1; // two people share the first name: only the whole name is theirs
  const first = person.shown.toLowerCase();
  for (const { 0: word, index } of note.matchAll(WORD)) {
    if (!CAPITAL.test(word) || word.length < 2) continue;
    if ([word, ...otherNames(word)].some((one) => one.toLowerCase() === first || sameName(one, person.shown))) return index;
  }
  return -1;
}

const MONTHS = new Set(MONTH_NAMES);

/** Someone a note names who isn't one of my people yet: by the whole name, or by a first name only one person in my life
 * has, written with a capital inside a sentence (so "Will someone..." and "in May" name nobody). */
function namedElsewhere(note: string, people: Pick<Person, 'name' | 'group'>[], mine: Mine, known: Set<string>): string | null {
  const words = new Set<string>();
  for (const { 0: word, index } of note.matchAll(WORD)) {
    if (CAPITAL.test(word) && word.length >= 3 && !MONTHS.has(word) && /[\p{L}\p{N},;:]\s+$/u.test(note.slice(0, index))) words.add(word);
  }
  const byFirst = new Map<string, string[]>();
  for (const person of people) {
    if (person.group || isGone(mine, person.name) || lostBy(mine, person.name) === 'died' || hurtsMe(mine, person.name)) continue;
    const first = wordOf(person.name);
    if (person.name !== first && note.includes(person.name) && !known.has(person.name)) return person.name;
    if (!words.has(first)) continue;
    const same = byFirst.get(first);
    if (same) same.push(person.name);
    else byFirst.set(first, [person.name]);
  }
  for (const word of words) {
    const found = byFirst.get(word);
    if (found?.length === 1 && !known.has(found[0])) return found[0];
  }
  return null;
}

/**
 * The hard-day page. The people are the one list Me and People show (about.ts: myPeopleList), without anyone I keep out
 * of Today unless my own note names them. First comes the person my note names, else one I chose, else the closest; of
 * two alike, the one whose number I typed, then the one whose number is in my contacts (`phones`). Someone who has died is
 * never the one to call: they are in `remembered`. Whoever a line of mine says hurts me isn't here at all, not even when I chose them or my
 * note names them, and neither is a child of mine who goes to school (`young`), unless my note names them. The note at the top is the newest one that names someone I can still
 * call, else the newest; the rest wait below.
 */
export function hardDay(life: Pick<Life, 'months' | 'people'> | null, mine: Mine, today: string, drafts: Drafts, phones?: Phones, young?: (name: string) => boolean): HardDay {
  const everyone = myPeopleList(life, mine, today);
  const all = everyone.filter((person) => !hurtsMe(mine, person.name));
  const hurt = everyone.filter((person) => hurtsMe(mine, person.name));
  const living = all.filter((person) => !person.gone);
  const notes = notesForMe(mine).map(([, words]) => words).reverse(); // the newest first

  let named: string | null = null;
  // "Call Leo" from before isn't the first thing to read
  let note: string | null = notes.find((words) => !hurt.some((person) => namedAt(words, person, alsoCalled(mine, person.name)) >= 0)) ?? null;
  for (const words of notes) {
    const found = living
      .map((person) => ({ person, at: namedAt(words, person, alsoCalled(mine, person.name)) }))
      .filter(({ at }) => at >= 0)
      .sort((a, b) => a.at - b.at)[0];
    named = found?.person.name ?? namedElsewhere(words, life?.people ?? [], mine, new Set(all.map((person) => person.name)));
    if (named) {
      note = words;
      break;
    }
  }
  if (named && !living.some((person) => person.name === named)) {
    living.unshift({ name: named, shown: firstOf(named), is: said(mine, mineKey.personIs(named)), chosen: false, gone: false });
  }

  const typed = (person: HardDayPerson) => person.phone !== null && person.phone === phoneOf(mine, person.name);
  const rank = (person: HardDayPerson) => (person.name === named ? 0 : 6) + (person.chosen ? 0 : 3) + (typed(person) ? 0 : person.phone ? 1 : 2);
  const people = living
    .filter((person) => person.name === named || (!isQuiet(mine, person.name) && !young?.(person.name)))
    .map((person): HardDayPerson => ({ ...person, phone: numberFor(mine, person.name, phones) }))
    .sort((a, b) => rank(a) - rank(b));
  const [first = null, ...others] = people;

  const mineHome = said(mine, mineKey.about('home'));
  const home = marked(mine, hiddenKey('home')) ? null : mineHome ?? (agreed(mine, 'home', drafts.home) ? drafts.home?.text : drafts.home?.then) ?? drafts.home?.text ?? null;
  const lines = aboutLines(drafts, mine)
    .filter((line) => line.mine && (line.slot.startsWith('own-') || (line.slot === 'people' && line.text !== drafts.people?.text)))
    .map((line) => line.text);
  return {
    home,
    note,
    first,
    others,
    remembered: all.filter((person) => person.gone && !isQuiet(mine, person.name)),
    more: [...notes.filter((words) => words !== note), ...lines],
    addNumber: first && !first.phone && !first.name.endsWith(' (group)') ? first : null,
  };
}
