// Whose birthday "Hugo's birthday" is, when a Hugo has died and another one still writes to me. Whoever lives stays among the birthdays to
// come: by the full name of our chat, by how I call the one I lost ("uncle Hugo" is never only "Hugo"), or by my wishes in our chat on that very
// day. Only where nothing tells the two apart it is left out: a reminder of somebody I buried hurts more than one that is missing.
//
// Asked only after a line of mine told of a death by that name (over.ts). In English and Russian. Phone-only.

import { addDays, dayNumber } from './dates.ts';
import { kinCalled, sameName } from './farewell.ts';
import type { Person } from './life.ts';

/** `told`: the lines that say they died; `wishes`: my messages of good wishes, looked for only when they are needed. */
export type Alike = { people: readonly Person[]; told: readonly { day: string; text: string }[]; wishes: () => readonly { day: string; to: string }[] };
const wordsIn = (text: string): string[] => text.match(/\p{L}[\p{L}’'-]*/gu) ?? [];
const bare = (word: string): string => word.replace(/['’]s?$/u, '');
export const WISHES_ONE = /(?<!\p{L})(?:happy (?:\p{L}+ )?(?:b(?:irth)?-?day|bday)|hbd|с (?:\p{L}+ )?(?:дн[её]м (?:рожд\p{L}*|варенья)|др(?!\p{L}))|поздравля\p{L}+)/iu;

/** Whether the birthday kept under `who` on that day of a year ("05-14", or '') is of somebody who lives. */
export function ofTheLiving(who: string, on: string, { people, told, wishes }: Alike): boolean {
  const words = wordsIn(who).map(bare);
  if (!words.length || !told.length || words.some((word) => kinCalled(word) !== null)) return false; // "Grandpa", "uncle Hugo"
  const [first, ...rest] = words;
  const until = addDays(told.reduce((last, { day }) => (day > last ? day : last), '').padEnd(10, '-28').slice(0, 10), 30);
  const living = people.filter((one) => {
    const [name = '', ...others] = wordsIn(one.name);
    return !one.group && one.last > until && sameName(name, first) && rest.every((word) => others.some((other) => sameName(other, word)));
  });
  if (!living.length) return false;
  const calls = told.flatMap(({ text }) => {
    const all = wordsIn(text).map(bare);
    return all.flatMap((word, i) => (sameName(word, first) ? [{ kin: i > 0 && kinCalled(all[i - 1]) !== null, last: /^\p{Lu}/u.test(all[i + 1] ?? '') || /(?<!\d)(?:1[89]|20)\d\d ?[-\u2013\u2014] ?(?:19|20)\d\d/u.test(text) ? all.slice(i + 1, i + 4) : [] }] : []));
  });
  // "Hugo Lind": unless a line says that very name died
  if (rest.length) { if (!calls.some(({ last }) => rest.every((word) => last.some((one) => sameName(one, word))))) return true; }
  else if (calls.some(({ kin }) => kin) && calls.every(({ kin, last }) => kin || last.length > 0)) return true;
  if (!on) return false;
  const near = (day: string) => { const n = Math.abs(dayNumber(day) - dayNumber(`${day.slice(0, 4)}-${on}`)); return n <= 1 || n >= 364; };
  return wishes().some(({ day, to }) => day.length === 10 && near(day) && living.some(({ name }) => name === to));
}
