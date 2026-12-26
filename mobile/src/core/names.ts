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
