// Every word of a life by how it begins, by its root and by its sound, made once: a long life has eighty thousand words, and a word of a question
// is held against the few hundred that may be it. Which of those it is, and how well, is said by alike (closest.ts) and by lookedfor.ts:
// nothing they would take is left out here.
//
// Phone-only.

import { inWordOrder, wordsIn, type Entry } from './ask.ts';
import { byLetter, rootOf } from './closest.ts';
import { soundOf } from './twotongues.ts';

export type Vocabulary = { all: string[]; starts: Map<string, string[]>; roots: Map<string, string[]>; sounds: { same: Map<string, string[]>; longer: Map<string, string[]> } | null };
const VOCABULARY = new WeakMap<Entry[], Vocabulary>();
export const more = <T>(of: Map<string, T[]>, key: string, one: T): void => { const had = of.get(key); if (had) had.push(one); else of.set(key, [one]); };
export const whole = <T>(steps: Generator<void, T>): T => { let step = steps.next(); while (!step.done) step = steps.next(); return step.value; };

/** By the first three letters and by the root, with stops (readahead.ts). */
export function* readVocabulary(found: Entry[]): Generator<void, Vocabulary> {
  const all = [...new Set([...wordsIn(found, false), ...wordsIn(found, true)])];
  const its: Vocabulary = { all, starts: new Map(), roots: new Map(), sounds: null };
  for (const [n, word] of all.entries()) { more(its.starts, word.slice(0, 3), word); more(its.roots, rootOf(word), word); if (n % 500 === 499) yield; }
  VOCABULARY.set(found, its);
  return its;
}
export const vocabularyOf = (found: Entry[]): Vocabulary => VOCABULARY.get(found) ?? whole(readVocabulary(found));

/** By the sound: each word under its own, and under its own without the last consonant. */
export function* readSounds(found: Entry[]): Generator<void, NonNullable<Vocabulary['sounds']>> {
  const its = vocabularyOf(found);
  if (its.sounds) return its.sounds;
  const [same, longer] = [new Map<string, string[]>(), new Map<string, string[]>()];
  for (const [n, word] of its.all.entries()) {
    const sound = word.length > 3 ? soundOf(word) : '';
    if (sound) { more(same, sound, word); more(longer, sound.slice(0, -1), word); }
    if (n % 200 === 199) yield;
  }
  return (its.sounds = { same, longer });
}

/** The words that alike may take for this one, or for one of its groups. */
export function mayBeLike(stem: string, root: string, groups: string[][], { starts, roots }: Vocabulary): Set<string> {
  const out = new Set<string>();
  const add = (some: Iterable<string> | undefined): void => { if (some) for (const one of some) out.add(one); };
  add(roots.get(root));
  add(starts.get(stem.slice(0, 3)));
  for (const its of byLetter(groups).values()) {
    add(its.whole);
    for (const one of its.starts) if (one.length > 2) add(starts.get(one.slice(0, 3))); else for (const [begins, words] of starts) if (begins.startsWith(one)) add(words);
  }
  return out;
}
/** The words that may sound like one with these consonants: with the same ones, or with one more or less at the end. */
export function mayBeHeard(sound: string, found: Entry[]): string[] {
  const { same, longer } = vocabularyOf(found).sounds ?? whole(readSounds(found));
  return [sound, sound.slice(0, -1)].flatMap((one) => same.get(one) ?? []).concat(longer.get(sound) ?? []);
}
/** These words in the order of `all`: my own lines first, then the chats. */
export function inTheirOrder(some: Set<string>, found: Entry[]): string[] {
  const own = inWordOrder(found, false, some);
  const had = new Set(own);
  return own.concat(inWordOrder(found, true, some).filter((word) => !had.has(word)));
}
