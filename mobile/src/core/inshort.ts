// A question of a word or two, asked in full: "job" is "Where do I work?" and "friends" is "Who are my people?". And "Was I in Berlin?"
// about a town or a country where I lived is about living there: a search finds only the first photo from it.
//
// It comes after the question is written out (hasty.ts). Phone-only.

import { placeAsked } from './again.ts';
import { isCyrillic, placeIn } from './words.ts';

const cleaned = (question: string) => question.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/[^\p{L}\p{N}'\s]+/gu, ' ').replace(/\s+/gu, ' ').trim();

const IN_FULL: [RegExp, string][] = [
  [/^(?:my )?(?:current |present )?(?:job|work|workplace|employer)$/u, 'Where do I work?'],
  [/^(?:my )?(?:close |closest )?friends$/u, 'Who are my people?'],
  [/^(?:my )?best friend$/u, 'Who is my best friend?'],
  [/^(?:my )?moods?$/u, 'How do I feel?'],
  [/^(?:the |my )?(?:next |upcoming )?birthdays$/u, 'Whose birthday is next?'],
  [/^(?:my |all )?(?:photos|pictures)$/u, 'How many photos do I have?'],
  [/^wishes$/u, 'my wishes'],
  [/^(?:the )?(?:people|friends|those) (?:that |who |whom )?(?:i|i've|i have) (?:lost touch|fell out of touch|lost contact|stopped talking|stopped writing) ?(?:with|to)?$/u, 'Who have I lost touch with?'],
  [/^(?:люди |те |друзья )?с кем (?:я )?(?:потеряла?|пропала?) (?:связь|контакт)$/u, 'С кем я потеряла связь?'],
  [/^(?:моя )?(?:нынешняя |текущая )?работа$/u, 'Где я работаю?'],
  [/^(?:мои )?(?:близкие )?друзья$/u, 'Кто мои люди?'],
  [/^(?:мо[йя] )?(?:лучш(?:ий друг|ая подруга))$/u, 'Кто мой лучший друг?'],
  [/^(?:мое )?настроение$/u, 'Как я себя чувствую?'],
  [/^(?:ближайшие |следующие )?дни рождения$/u, 'У кого скоро день рождения?'],
  [/^(?:мои |все )?(?:фото|фотографии)$/u, 'Сколько у меня фото?'],
  [/^(?:желания|мечты)$/u, 'мои желания'],
];
/** The question in full, or as it was. */
export const inFull = (question: string): string => IN_FULL.find(([short]) => short.test(cleaned(question)))?.[1] ?? question;

/** What a question about having been somewhere is made of, beside the place: "When was I last in", «Я была в». */
const BEEN = new Set("when was were did have had has i i've ive ever last lately ago first been be go went gone visit visited in to the my a and so time years life".split(' '));
const BEEN_RU = new Set('а и когда я была был бывала бывал ездила ездил приезжала в во на последний первый раз ли уже хоть нибудь то там'.split(' '));
/** "Was I in Berlin?", "Have I been to Germany?", "berlin": where I lived is asked as "When did I live in Berlin?". `homes` are the towns
 * I lived in, the latest last. */
export function livedThere(question: string, homes: string[], countryOf: (town: string) => string): string {
  const russian = isCyrillic(question);
  const words = cleaned(question).split(' ');
  if (words.length > 9 || !homes.length) return question;
  const asked = placeAsked(question);
  const town = homes.findLast((one) => asked.is(one)) ?? homes.findLast((one) => asked.is(countryOf(one)));
  if (!town) return question;
  // nothing but the place and "was I in": a month, a person or a dish there is another question
  const place = placeAsked(words.filter((word) => !(russian ? BEEN_RU : BEEN).has(word)).join(' '));
  const left = words.filter((word) => !(russian ? BEEN_RU : BEEN).has(word) && !placeAsked(word).is(town) && !placeAsked(word).is(countryOf(town)));
  if (left.length && !(left.length > 1 && (place.is(town) || place.is(countryOf(town))) && left.every((word) => `${town} ${countryOf(town)}`.toLowerCase().split(/[^\p{L}]+/u).includes(word)))) return question;
  return russian ? `Когда я жила ${placeIn(town) ?? `в ${town}`}?` : `When did I live in ${town}?`;
}
