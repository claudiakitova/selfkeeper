// "When did I last lose my keys?": the newest line of mine that says I did it, and nobody else. "When did I lose my keys?" is told by
// the first such line, and then the last one belongs to it: "And again on May 2, 2026." Only a line that begins with me doing it counts
// ("Lost my keys again", "I lost my keys"), so "Leo lost his keys", "I want to sell the car" and "Nearly lost my keys" tell nothing.
//
// Phone only, so there is no Python twin.

import { words } from './ask.ts';
import { PAST } from './inshort.ts';
import { BEGINS, NOT_DONE } from './mydoing.ts';

/** Whom I last saw or wrote to and where I last went have answers of their own (answers.ts, known.ts): the chats and the trips know more
 * than a note. */
const ELSEWHERE = /^(?:see|saw|meet|met|talk\p{L}*|speak|spoke|write|wrote|text\p{L}*|call\p{L}*|messag\p{L}*|hear|heard|go|went|been|be|was|visit\p{L}*|travel\p{L}*|fly|flew|live\p{L}*|work\p{L}*|say|said|tell|told|have|had|do|did|feel|felt)$/iu;
const LAST = /^(?:(?:so|and|ok|okay) )*when (?:did i last (?<now>.+)|was the last time (?:that )?i (?<then>.+)|did i (?<end>.+?) (?:last|the last time))$/iu;
const PLAIN = /^(?:(?:so|and|ok|okay) )*when did i (?<now>.+)$/iu;
/** «Когда я последний раз теряла ключи?»: asked with "was losing", written down as "lost". */
const LAST_RU = /^(?:(?:а|и|ну) )*когда (?:я )?(?:в )?последний раз (?:я )?(?<now>.+)$/iu;
const DONE_RU: [RegExp, string][] = [
  [/^(?:по)?терял[аи]?$/iu, 'потерял'], [/^(?:с)?ломал[аи]?$/iu, 'сломал'], [/^(?:покупал|купил)[аи]?$/iu, 'купил'], [/^прода(?:вал|л)[аи]?$/iu, 'продал'], [/^(?:за)?платил[аи]?$/iu, 'заплатил'],
  [/^(?:по)?менял[аи]?$/iu, 'поменял'], [/^(?:по)?чинил[аи]?$/iu, 'починил'], [/^(?:за)?болел[аи]?$/iu, '(?:за)?болел'], [/^плавал[аи]?$/iu, 'плавал'], [/^бегал[аи]?$/iu, 'бегал'], [/^плакал[аи]?$/iu, 'плакал'],
];
const AGAIN = '(?:(?:again|once more|once again|снова|опять)[\\s,:]+)*';
const SMALL = new Set('my the a an our some any myself again once more another time today yesterday just finally so i we to of for at in on with and мой моя мои мою свой свою свои я мы снова опять ещё еще раз сегодня вчера и в на'.split(' '));

type Line = { day: string; text: string };
export type Doing = { last: boolean; /** what a line of mine begins with when I did it */ did: RegExp; /** what I did it to */ what: string[] };

const past = (verb: string): string => {
  const low = verb.toLowerCase();
  if (PAST[low]) return PAST[low];
  if (Object.values(PAST).includes(low) || /(?:[^e]ed|ied)$/u.test(low)) return low;
  if (/(?:cut|put|hurt|hit|read|let|set|shut)$/u.test(low)) return low;
  if (/e$/u.test(low)) return `${low}d`;
  if (/[^aeiou]y$/u.test(low)) return `${low.slice(0, -1)}ied`;
  return `${low}${/^[^aeiou]*[aeiou][^aeiouwxy]$/u.test(low) ? `${low.at(-1)}?` : ''}ed`;
};
const contents = (text: string): string[] => words(text.split(/[^\p{L}\p{N}'’-]+/u).filter((word) => word && !SMALL.has(word.toLowerCase())).join(' '));

/** What of mine a question asks the day of, or null: "lose my keys", with whether it asks for the last time. */
export function doingAsked(question: string): Doing | null {
  const said = question.trim().replace(/[\s?!.…]+$/u, '').replace(/’/gu, "'").replace(/\s+/gu, ' ');
  const russian = LAST_RU.exec(said)?.groups?.now;
  if (russian) {
    const [verb, ...rest] = russian.split(' ');
    const did = DONE_RU.find(([asks]) => asks.test(verb))?.[1];
    return did ? { last: true, did: new RegExp(`${BEGINS}${AGAIN}${did}[аи]?(?!\\p{L})`, 'iu'), what: contents(rest.join(' ')) } : null;
  }
  const last = LAST.exec(said)?.groups;
  const asked = last?.now ?? last?.then ?? last?.end ?? PLAIN.exec(said)?.groups?.now;
  if (!asked || (!last && /(?<!\p{L})(?:first|last|ever)(?!\p{L})/iu.test(asked))) return null;
  const [verb, ...rest] = /^break up(?: |$)/iu.test(asked) ? ['break up', ...asked.split(' ').slice(2)] : asked.split(' ');
  if (ELSEWHERE.test(verb) || !/^[a-z ]+$/iu.test(verb)) return null;
  return { last: !!last, did: new RegExp(`${BEGINS}${AGAIN}${past(verb)}(?!\\p{L})`, 'iu'), what: contents(rest.join(' ')) };
}

/** The lines of mine that say I did it, the newest first. `only`: nothing else is in them, so it is the same thing once more ("Bought the
 * car a new battery" isn't the day I bought the car again). */
export function doneLines<L extends Line>(asked: Doing, lines: L[], today: string, only = false): L[] {
  const extra = only ? new Set(asked.what) : null;
  return lines
    .filter(({ day, text }) => {
      if (day.length !== 10 || day > today) return false;
      return text.split(/(?<=[.!?…:])\s+/u).some((part) => {
        const found = asked.did.exec(part);
        if (!found || NOT_DONE.test(part)) return false;
        const has = contents(part.slice(found[0].length));
        return asked.what.every((stem) => has.includes(stem)) && (!extra || has.every((stem) => extra.has(stem)));
      });
    })
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
}
