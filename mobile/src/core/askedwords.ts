// The words of a line that the question has too, for the page to mark: the same word, another form of it ("moved" for "move", «струну» for
// «струна») and the same in the other language («виолончель» for "cello"). Never a word that is only like it, or only means something near:
// "cute" is no "cut", and a ukulele no cello. A line with a password or a code has none.
//
// Phone-only.

import { words as stemsOf, type Marks } from './ask.ts';
import { inOtherLanguage } from './bothways.ts';
import { asWords, PASTS, thingsIn, whomIn } from './closest.ts';
import type { LeadLife } from './lead.ts';
import { ASKING } from './nearest.ts';
import { hasCode } from './secret.ts';
import * as ru from './words.ts';

type Asking = Pick<LeadLife, 'found' | 'people' | 'today' | 'mine'> & LeadLife;

/** A word in small letters, without the signs above them: "Kraków" is "Krakow" to who has no such key. */
const plain = (word: string): string => (ru.isCyrillic(word) ? ru.fold(word) : ru.fold(word).normalize('NFD').replace(/\p{M}/gu, ''));

/** The words of a question that a line may have: what is asked, and whom it names, in the word it names them by. */
function read(question: string, life: Asking, marks: Marks): string[] {
  const q = asWords(question);
  const words = q.split(' ');
  const whos = whomIn(words, life, marks);
  const things = new Set(thingsIn(q, words, whos).things.map(({ stem }) => stem).filter((stem) => !ASKING.has(stem)));
  return words.filter((word, n) => word.length > 1 && /\p{L}/u.test(word) && (things.has(stemsOf(word)[0]) || whos.some(({ me, from, to }) => !me && n >= from && n <= to && stemsOf(word).length > 0))).map(plain);
}
/** One question is read once, and held against every line that shows. */
let last: { question: string; found: LeadLife['found']; marks: Marks; its: string[]; same: Map<string, boolean> } | null = null;
function readOnce(question: string, life: Asking, marks: Marks): { its: string[]; same: Map<string, boolean> } {
  if (last?.question !== question || last.found !== life.found || last.marks !== marks) last = { question, found: life.found, marks, its: read(question, life, marks), same: new Map() };
  return last;
}

/** Forms that no ending makes, besides the pasts Ask knows (closest.ts). */
const NO_RULE = new Map('children child|feet foot|teeth tooth|mice mouse|men man|women woman|people person|geese goose|knives knife|wives wife|leaves leaf|wolves wolf|shelves shelf|loaves loaf|halves half|scarves scarf|saw see|seen see|came come|told tell|said say|made make|shot shoot|bit bite|sat sit|rang ring|led lead|went go|gone go|did do|done do|got get|gotten get|dying die|lying lie|tying tie'.split('|').map((pair) => pair.split(' ') as [string, string]));
/** Words with an "s" that is their own. */
const OWN_S = new Set('news always his this yes was has does lens gas bus plus us as is its series species pants thanks jeans perhaps christmas towards besides'.split(' '));
/** An English word and what it may be a form of: "stopped" is "stop", "moved" is "move" and never "mov". */
function basesOf(given: string): Set<string> {
  const word = given.replace(/['’]s?$/u, '');
  const out = new Set([word]);
  const known = PASTS.get(word) ?? NO_RULE.get(word);
  if (known) return out.add(known);
  if (/ies$/u.test(word) && word.length > 4) out.add(`${word.slice(0, -3)}y`).add(word.slice(0, -1));
  else if (/(?:ss|sh|ch|x|zz|o)es$/u.test(word)) out.add(word.slice(0, -2));
  else if (/[^su]s$/u.test(word) && word.length > 3 && !OWN_S.has(word)) out.add(word.slice(0, -1));
  if (/ied$/u.test(word) && word.length > 4) out.add(`${word.slice(0, -3)}y`);
  const cut = /^(.*[aeiouy].*?)(?:ed|ing)$/u.exec(word)?.[1];
  if (cut && cut.length > 1 && (/[^aeiou]$/u.test(cut) || cut.length > 3)) {
    if (/([bdfgklmnprtvz])\1$/u.test(cut)) out.add(cut).add(cut.slice(0, -1));
    else if (/^[^aeiou]*[aeiou][^aeiouwxy]$/u.test(cut)) out.add(`${cut}e`);
    else out.add(cut).add(`${cut}e`);
  }
  return out;
}
/** Whether two words, in small letters, are one word: in any of its forms, or in the two languages. */
export function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const russian = ru.isCyrillic(a);
  if (russian !== ru.isCyrillic(b)) return ru.sameName(a, b) || inOtherLanguage(a, b);
  if (russian) { const stem = ru.stemRu(a); return stem.length > 2 && stem === ru.stemRu(b); }
  const its = basesOf(a);
  return [...basesOf(b)].some((one) => its.has(one));
}

/** A line in pieces. `same`: a word that the question has too. */
export function matchedIn(question: string, text: string, life: LeadLife, marks: Marks): { text: string; same: boolean }[] {
  if (hasCode(text)) return [{ text, same: false }];
  const { its, same: known } = readOnce(question, life, marks);
  const out: { text: string; same: boolean }[] = [];
  for (const part of text.split(/(\p{L}[\p{L}\p{M}]+)/u)) {
    if (!part) continue;
    let same = false;
    if (/^\p{L}/u.test(part)) {
      const low = plain(part);
      const had = known.get(low);
      if (had === undefined) known.set(low, (same = its.some((one) => sameWord(one, low))));
      else same = had;
    }
    if (!same && out.length && !out[out.length - 1].same) out[out.length - 1].text += part;
    else out.push({ text: part, same });
  }
  return out;
}
/** The matched words of a line, each once: what a screen reader says after it. */
export const matchedWords = (question: string, text: string, life: LeadLife, marks: Marks): string[] =>
  [...new Map(matchedIn(question, text, life, marks).filter(({ same }) => same).map((part) => [part.text.toLowerCase(), part.text])).values()];
