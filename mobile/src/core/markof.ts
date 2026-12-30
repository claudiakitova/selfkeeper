// A mark for something I took out or hid, when that something is words from my chats, my calendar or a note: the mark says which one it
// was and can't be read. So nothing of theirs is kept beside my own words, and nothing of it is left once the chat, the calendar or the
// note is gone (the pages read the words from there while they are there). Older versions kept the words themselves: withoutCopies
// puts marks in their place when the app opens, and when a file from another phone comes in.
//
// Phone only: these are marks I make on the phone (mine.ts), so there is no Python twin.

import type { Mine } from './mine.ts';

/** A short number for any words, the same each time. A long line can't be read back from it; a short word or a code can be guessed by trying
 * them all, so it is never made of one. */
export function markOf(words: string): string {
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let i = 0; i < words.length; i++) {
    const code = words.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `#${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`;
}

/** Something good ("w": their words, "m": mine; a photo and a trip have no words in their keys), a line of How I think by its day, and
 * the line about what matters that I said no to. */
export const goodMark = (key: string): string => (/^[wm]:/u.test(key) ? `${key[0]}${markOf(key)}` : key);
export const quoteMark = (day: string, text: string): string => `${day}${markOf(text.trim())}`;

/** My words without the copies older versions kept in those marks. The same object when there are none. */
export function withoutCopies(mine: Mine): Mine {
  let out = mine;
  const put = (key: string, now: string, words: string) => {
    if (key === now && mine[key] === words) return;
    if (out === mine) out = { ...mine };
    delete out[key];
    out[now] = words;
  };
  for (const [key, words] of Object.entries(mine)) {
    if (key.startsWith('good-not:')) put(key, `good-not:${goodMark(key.slice(9))}`, /^\d{4}(?:-\d\d){0,2}$/u.test(words) ? words : 'yes');
    else if (key.startsWith('think-not:')) {
      const [day, ...text] = key.slice(10).split('\n');
      put(key, text.length ? `think-not:${quoteMark(day, text.join('\n'))}` : key, 'yes');
    } else if (key === 'about-not:matters' && !/^#[0-9a-z]+$/u.test(words)) put(key, key, markOf(words));
  }
  return out;
}
