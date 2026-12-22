// Family words and the people behind them, so what I said about a person holds under every name they go by: my calendar
// says "Grandpa's birthday" or «День рождения дедушки», my chats have him as Viktor Novak, and "my grandfather" is what
// I wrote on his page. Used by Today (thisday.ts, today.ts) to keep someone who has died, or whom I keep out of it, out
// of it in any of these words. Phone only: it reads what I typed on the phone (mine.ts).

import { family, FAMILY } from './birthdays.ts';
import type { Person } from './life.ts';
import { saidUnder, type Mine } from './mine.ts';
import { alsoCalled } from './people.ts';
import { joins } from './same.ts';
import { casefold } from './text.ts';

const fold = (word: string) => casefold(word).replace(/ё/g, 'е');

/** More forms than a birthday line needs (birthdays.ts: FAMILY, which the computer shares): how people name a contact,
 * and the other cases of the Russian words. */
const MORE = new Map<string, string>(
  (
    [
      ['Mom', 'mama mamma momma mummy маму мамой мамочку мамочки мамочке мамули мамуле'],
      ['Dad', 'papa pops папу папой папочку папочки папочке папули отец отца отцу отцом'],
      ['Grandma', 'nana gran grannie babushka oma бабушку бабушкой бабули бабуле бабулю бабуся'],
      ['Grandpa', 'granddad grandad gramps grandpapa dedushka opa дед деду дедом дедушку дедушкой дедули дедуле дедулю'],
      ['Sister', 'сестру сестрой сестрёнки сестрёнке сестрёнку сестричка'],
      ['Brother', 'братом братишка братик'],
    ] as [string, string][]
  ).flatMap(([kin, words]) => words.split(' ').map((word) => [fold(word), kin] as [string, string])),
);
/** A contact may be called this («Баба Нина», «Мать»), but in a sentence the word is too often something else. */
const ONLY_NAMES = new Map<string, string>([['баба', 'Grandma'], ['мать', 'Mom'], ['матери', 'Mom']]);

/** The family word a word is, or null: "Mama", «маме» and "mother" are "Mom". */
export function kinOf(word: string): string | null {
  return family(word) ?? MORE.get(fold(word)) ?? ONLY_NAMES.get(fold(word)) ?? null;
}

/** Every way to write one family word in a sentence, folded: "Grandpa" → grandpa, grandfather, дедушка, дедушке... */
export function kinWords(kin: string): string[] {
  const out: string[] = [];
  for (const words of [FAMILY, MORE]) for (const [word, of] of words) if (of === kin) out.push(fold(word));
  return out;
}

const wordsOf = (text: string) => text.split(/[^\p{L}\p{N}'’-]+/u).filter(Boolean);
/** The words of a text, folded, each once: for looking up many words in it with one pass. */
export const foldedWords = (text: string) => new Set(text.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(fold));

/** Words that may stand before the family word without changing whose it is. */
const BEFORE = new Set('my our the dear beloved late older elder younger big little мой моя мои наш наша дорогой дорогая любимый любимая родной родная старший старшая младший младшая'.split(' '));

/**
 * Who someone is to me when my words say it plainly: "my grandfather, who taught me to fish" → Grandpa, «мой дедушка
 * Виктор» → Grandpa, with the names said right after it. Null when the words are about somebody else's family ("Leo's
 * dad", «мамин папа», "my sister's father") or only like family ("like a sister to me").
 */
export function relationOf(text: string): { kin: string; names: string[] } | null {
  const words = wordsOf(text.split(/[,.;:(!?\n]/)[0]);
  for (let i = 0; i < words.length; i++) {
    const kin = kinOf(words[i]);
    if (!kin) {
      if (BEFORE.has(fold(words[i]))) continue;
      return null;
    }
    const after = words.slice(i + 1);
    if (after[0] && (kinOf(after[0]) || /^(?:of|in-law)$/i.test(after[0]))) return null; // «папа мамы», "father of my children"
    const names: string[] = [];
    for (const word of after) {
      if (!/^\p{Lu}/u.test(word)) break;
      names.push(word);
    }
    return { kin, names };
  }
  return null;
}

/** The people one name or family word may mean. `person` is the one in my chats, when it can only be one. */
export type Meant = { names: string[]; person: string | null };

/**
 * Finds whom a birthday line means. A name of someone in my chats is that person (`named`: today.ts personNamed), and
 * so is a name I joined to theirs. A family word is everyone who may be that to me: a contact called that in either
 * language, someone whose page says it in my words, a name I marked that isn't in my chats. When a word may mean
 * several people, all are given, so a mark on any of them counts.
 */
export function whoIsMeant(people: Person[], mine: Mine, named: (name: string) => string | null): (who: string) => Meant {
  const chats = new Set<string>();
  const byKin = new Map<string, Set<string>>();
  const byWord = new Map<string, Set<string>>();
  const add = (map: Map<string, Set<string>>, key: string, name: string) => {
    const had = map.get(key);
    if (had) had.add(name);
    else map.set(key, new Set([name]));
  };
  /** what a name says by itself: "Mama" and "Grandpa Viktor" are family words */
  const byName = (written: string, name: string) => {
    const kin = kinOf(wordsOf(written)[0] ?? '');
    if (kin) add(byKin, kin, name);
  };
  for (const person of people) {
    if (person.group) continue;
    chats.add(person.name);
    byName(person.name, person.name);
  }
  for (const [other, name] of joins(mine)) {
    byName(other, name);
    add(byWord, fold(other), name);
    for (const word of wordsOf(other)) add(byWord, fold(word), name);
  }
  for (const [id, words] of saidUnder(mine, 'person:')) {
    const at = id.lastIndexOf(':');
    const name = id.slice(0, at);
    const what = id.slice(at + 1);
    if (what === 'is') {
      const told = relationOf(words);
      if (told) add(byKin, told.kin, name);
      for (const word of told?.names ?? []) add(byWord, fold(word), name);
    } else if (what === 'names') {
      // the other names I call them, as I typed them on their page: «дед», "Gramps"
      for (const also of alsoCalled(mine, name)) {
        byName(also, name);
        add(byWord, fold(also), name);
      }
    } else if ((what === 'gone' || what === 'quiet') && !chats.has(name)) {
      byName(name, name);
      add(byWord, fold(name), name);
    }
  }
  return (who) => {
    const found = new Set<string>();
    const literal = named(who);
    if (literal) found.add(literal);
    if (!found.size) {
      const words = wordsOf(who);
      const rest = words.filter((word) => !kinOf(word));
      for (const name of byWord.get(fold(who)) ?? []) found.add(name);
      // "Grandpa Viktor": the name first, then the family word
      if (words.length > 1) for (const word of rest) {
        const person = named(word);
        if (person) found.add(person);
      }
      if (!found.size) for (const word of rest) for (const name of byWord.get(fold(word)) ?? []) found.add(name);
      if (!found.size) for (const word of words) for (const name of byKin.get(kinOf(word) ?? '') ?? []) found.add(name);
    }
    const names = [...found];
    const inChats = names.filter((name) => chats.has(name));
    return { names, person: inChats.length === 1 ? inChats[0] : null };
  };
}
