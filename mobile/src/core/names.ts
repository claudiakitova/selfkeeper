// What to call someone by, from the name my chats have for them: "Leo Hart" is Leo, "Aunt Rose Miller" is Aunt Rose.
// Phone only.

import { family } from './birthdays.ts';

/** Words that say nothing about someone without the one after them: "Dr. Smith", "van der Berg", "New Neighbor", "My Love". */
const SAYS_NOTHING = new Set(
  `the great dr doctor mr mrs ms miss mx prof professor rev reverend pastor rabbi coach captain sir lady st saint
van von der den de del della di da dos la le el al bin ibn abu my our new old little big best
доктор профессор мой моя мое мои наш наша новый новая старый старая любимый любимая`.split(/\s+/),
);
/** Words that do, and are still no name: "Aunt Rose", «Тётя Оля». */
const RELATIVE = new Set('aunt auntie aunty uncle cousin nana тетя тетушка дядя баба дед деда'.split(' '));
/** After a family word these only say which number it is: "Mom cell" is Mom, and «Мама Тани» is not. */
const WHICH_NUMBER = /^(?:cell|mobile|home|work|office|phone|iphone|new|old|whatsapp|telegram|viber|моб|мобильн\p{L}*|дом|домашн\p{L}*|работ\p{L}*|рабоч\p{L}*|нов\p{L}*|стар\p{L}*|[^\p{L}]*)$/iu;
/** "Танина", "Лёшин", "Петрова": before a family word it says whose. */
const WHOSE = /(?:ин|ына|ина|ов|ова|ев|ева)$/u;

/** The service a computer's file puts before a name ("Instagram · Leo Hart"): not a part of the name. */
export const SERVICE = /^(?:Facebook(?: Marketplace)?|Messenger|Instagram|LinkedIn|Threads|Telegram|WhatsApp|X) · (?=\S)/u;

/** The name without what a computer's file says of the chat: "Instagram · Leo Hart · message request" is Leo Hart. Empty for an account that is
 * gone ("deleted account"): no line of mine can name it. */
export function ofPerson(name: string): string {
  const own = name.includes(' · ') ? name.trim().replace(SERVICE, '').replace(/ · .*$/u, '') : name;
  return NOBODY.test(own) ? '' : own;
}
const NOBODY = /^(?:deleted account|(?:facebook|instagram|linkedin|telegram|whatsapp) (?:user|member)|unknown|an unknown (?:number|address)|\(unknown\))(?!\p{L})/iu;

const bare = (word: string) => word.replace(/[:;,.]+$/u, '') || word;
const plain = (word: string) => bare(word).toLowerCase().replace(/ё/g, 'е');

/**
 * The name to call someone by: the first word, without a colon or a comma after it ("Lena: Brno office" → "Lena"). A word
 * that needs the next one keeps it: "Aunt Rose Miller" → "Aunt Rose", "Dr. Smith". "Leo's mom" and «Мама Тани» stay
 * whole, or they would be Leo and my own mom.
 */
export function firstOf(name: string): string {
  let first = FIRSTS.get(name);
  if (first === undefined) {
    if (FIRSTS.size > 20000) FIRSTS.clear();
    FIRSTS.set(name, (first = firstWords(name)));
  }
  return first;
}
/** Asked for each person of a life, several times a question. */
const FIRSTS = new Map<string, string>();
function firstWords(name: string): string {
  if (/^\+?[\d\s().-]*\d[\d\s().-]*$/u.test(name.trim())) return name.trim(); // a number nobody saved a name for: all of it, not "+1"
  const all = name.trim().replace(SERVICE, '').split(/\s+/), named = all.findIndex((word) => /[\p{L}\p{N}]/u.test(word)); // "❤️ Anna" is Anna
  const words = named > 0 ? all.slice(named) : all;
  if (words.length > 1) {
    if (/['’]s$/u.test(words[0]) || plain(words[0]) === 'the' || (WHOSE.test(plain(words[0])) && family(bare(words[1])))) return words.join(' ');
    let n = 0;
    while (n < words.length - 1 && (RELATIVE.has(plain(words[n])) || SAYS_NOTHING.has(plain(words[n])))) n += 1;
    if (!n && family(bare(words[0])) && !WHICH_NUMBER.test(words[1])) n = 1;
    if (n) return [...words.slice(0, n), bare(words[n])].join(' ');
  }
  return bare(words[0]);
}

/** Whether a name has nothing to call anyone by: "-----", "...". "🦊" is a name. */
export const nameless = (name: string): boolean => !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(name);

/**
 * The word a line may name them by alone: "Leo" for "Leo Hart", "Aunt" for "Aunt Rose", "Grandpa" for "Grandpa Joe". "My"
 * is not one for "My Love", or every line with "my" in it would be about her: there it is what I call them (firstOf).
 */
export function wordOf(name: string): string {
  const [word = name] = name.trim().replace(SERVICE, '').split(/\s+/);
  return /[\p{L}\p{N}]/u.test(word) && !SAYS_NOTHING.has(plain(word)) ? word : firstOf(name);
}

/** Whether a chat is called by somebody's name, and not by what they do or sell: "Lima tour guide", "Pottery class (Oslo)", "Hotel Vista | Bergen". */
export function isName(name: string): boolean {
  const words = ofPerson(name).replace(/\s*\(.*?\)/gu, '').split(/\s+/u).filter(Boolean);
  return words.length > 0 && !/[|/]/u.test(name) && !(words.length > 1 && /^(?!(?:van|von|der|den|de|del|della|di|da|dos|la|le|el|al|bin|ibn|and|и)$)\p{Ll}/u.test(words[1]));
}

/** "Omar, Vera's boyfriend" is Omar, «Аня мама Лёши» is Аня: neither my boyfriend nor my mother, and not Vera. */
const THEIRS_TOO = /^(\p{L}[\p{L} .-]*?),? \p{L}+['’]s? \p{L}[\p{L} ]*$|^(\p{L}+),? (?:мама|папа|муж|жена|сын|доч(?:ь|ка)|сестра|брат|парень|девушка|друг|подруга|бабушка|дедушка|няня|врач|учител\p{L}+) \p{Lu}\p{L}+$/u;
export const itself = (name: string): string => { const said = THEIRS_TOO.exec(name); return said?.[1] ?? said?.[2] ?? name; };
