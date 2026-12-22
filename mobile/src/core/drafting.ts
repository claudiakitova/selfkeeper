// What a draft for one person may be made from. My replies to someone who has died or whom I keep out of Today, and
// anything from a time I handle with care, never turn up in a draft for somebody else, nor do the lines of my life that
// name them. My replies to the person I'm writing to stay: I chose them by name. Phone-only: the computer has no marks.

import { NO_MARKS, outOfTouch, type Entry, type Marks } from './ask.ts';
import { names } from './person.ts';
import { casefold } from './text.ts';
import type { Pair } from './twin.ts';

const cared = (marks: Marks, day: string) => marks.care.size > 0 && (marks.care.has(day.slice(0, 7)) || marks.care.has(day.slice(0, 4)));

/** The replies fit for anyone's draft, kept per list and marks: the twin counts the words of a list once (twin.ts). */
const kept = new WeakMap<Pair[], { marks: Marks; common: Pair[]; own: Map<string, Pair[]> }>();

/** My replies a draft for `person` (nobody chosen: null) learns from. The person's own come back when no other reply to
 * them is left: someone I keep out of Today, or talked with only in a time in care. */
export function pairsFor(found: Pair[], person: string | null, marks: Marks = NO_MARKS): Pair[] {
  if (!marks.gone.size && !marks.quiet.size && !marks.care.size) return found;
  let ready = kept.get(found);
  if (!ready || ready.marks !== marks) {
    ready = { marks, common: found.filter((pair) => !outOfTouch(marks, pair.person) && !cared(marks, pair.day)), own: new Map() };
    kept.set(found, ready);
  }
  if (!person) return ready.common;
  const to = casefold(person);
  let list = ready.own.get(to);
  if (!list) {
    const theirs = (pair: Pair) => casefold(pair.person) === to;
    list = ready.common.some(theirs) || !found.some(theirs) ? ready.common : [...ready.common, ...found.filter(theirs)];
    ready.own.set(to, list);
  }
  return list;
}

/** The lines of my life a draft for `person` may use: none from a time in care, and none that name someone else who has
 * died or whom I keep out of Today, by any name I call them (`called`: Grandpa → Gramps, Ivan Petrovich). */
export function linesFor(lines: Entry[], person: string | null, marks: Marks = NO_MARKS, called: (name: string) => string[] = () => []): Entry[] {
  const hidden = [...new Set([...marks.gone.keys(), ...marks.quiet])].filter((name) => name !== person);
  if (!hidden.length && !marks.care.size) return lines;
  const words = [...new Set(hidden.flatMap((name) => [name, name.split(' ')[0], ...called(name)]))].filter((word) => word.length > 1);
  return lines.filter((entry) => !cared(marks, entry.day) && !words.some((word) => names(entry.text, word)));
}
