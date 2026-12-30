// "What did I do in May 2025?" was told with "i could marry this pizza", though that month had a trip to the sea in it: of several lines the one
// that tells of something done, a place or somebody I was with says more than a joke, a sigh or a question.
//
// In English and Russian. Phone-only.

import { onlyAFigure } from './aside.ts';
import { holdsSecret } from './secret.ts';

/** Something done that day, a place or somebody I was with. */
export const DONE_THEN = /(?<!\p{L})(?:went|walk\p{L}*|hik\p{L}*|swam|swim|swimming|beach|park|lake|river|sea|forest|mountains?|dinner|lunch|brunch|breakfast|picnic|movie|cinema|theat\p{L}+|concert|museum|gallery|party|market|garden|trip|visit\p{L}*|saw|met|cook\p{L}*|bak(?:ed|ing)|play\p{L}*|danc\p{L}*|together|with \p{L}+|гуля\p{L}+|погуля\p{L}+|прогул\p{L}+|пляж\p{L}*|парк\p{L}*|озер\p{L}+|мор[еюя]|лес\p{L}*|гор[аыу]|ужин\p{L}*|обед\p{L}*|завтрак\p{L}*|пикник\p{L}*|кино|театр\p{L}*|концерт\p{L}*|музе\p{L}+|рынок|поехал\p{L}*|ездил\p{L}*|ходил\p{L}*|пек\p{L}+|испек\p{L}+|готовил\p{L}*|вместе|с (?:мамой|папой|друз\p{L}+|подруг\p{L}+))(?!\p{L})|(?<=\p{L}[\p{L},]* )\p{Lu}\p{Ll}{2,}/u;
const NEW = /(?<!\p{L})(?:first|new|started|finished|finally|moved|adopted|bought|got|won|lost|passed|signed|born|married|broke|quit|graduated|перв\p{L}+|нов\p{L}+|начал\p{L}*|законч\p{L}+|наконец|переехал\p{L}*|купил\p{L}*|выиграл\p{L}*|сдал\p{L}*|родил\p{L}*)(?!\p{L})/iu;
/** What is true on any day: "work is work", "age is just a number", "where do socks go". */
const ANY_DAY = /\?\s*$|^\W*(?:who|what|where|when|why|how|which|кто|что|где|куда|когда|почему|зачем|как|сколько)(?!\p{L})|(?<!\p{L})(?:is|are|always|never|just|всегда|никогда|вечно|просто)(?!\p{L})/iu;

/** A wish or a worry, kept in the app: it is told of a day that did not come yet. */
const HOPED = /^(?:A (?:wish|worry) of mine: |Моё желание: |Моя тревога: )/u;

/** "What was the name of that place?" asks, and tells nothing. */
const ASKING = /\?[\s)]*$|^(?:what|who|where|which) (?:is|are|was|were|did|do|does|should|can) |^(?:do|does|did|is|are|can|could|should) (?:i|you|we|it|this|that|anyone|somebody|anybody) |^(?:помнишь|напомни\p{L}*|кто|где|куда|почему|зачем|сколько|как там|что (?:это|за|там)) /iu;

/** How much a line of mine tells of its day. */
export function telling(text: string): number {
  const many = (text.match(/\p{L}+/gu) ?? []).length;
  return (DONE_THEN.test(text) ? 2 : 0) + (NEW.test(text) ? 1 : 0) + (many > 7 ? 1 : 0) - (many < 3 ? 1 : 0) - (ANY_DAY.test(text) ? 1 : 0) - (onlyAFigure(text) ? 4 : 0) - (HOPED.test(text) ? 4 : 0) - (ASKING.test(text) ? 2 : 0) - (holdsSecret(text) ? 6 : 0);
}
/** The one that tells the most, the first of equals. */
export const mostTelling = <T extends { text: string }>(lines: T[]): T | undefined => lines.reduce<T | undefined>((best, one) => (!best || telling(one.text) > telling(best.text) ? one : best), undefined);
/** A Keep note told as part of a day by its title: "Krakow with Grandpa", and not the packing list under it. */
export const titled = <T extends { kind: string; text: string }>(entry: T): T => ((entry.kind === 'Keep note' || holdsSecret(entry.text)) && entry.text.includes(': ') ? { ...entry, text: entry.text.slice(0, entry.text.indexOf(': ')) } : entry);
