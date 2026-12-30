// One line that made somebody laugh, out of the file I just added: "Daniel laughed at this on May 4, 2019: “I came for one plant.”"
// Whether a line is funny isn't for the app to say. Somebody has to have laughed at it: their next message, on the same day or the day
// after, begins with "hahaha" or a laughing face. In my own posts and notes my own laughter counts. Without any of that nothing is
// said.
//
// Never a line about something hard, with a number or a link to keep, from a time I handle with care or one of my lowest months, and
// nobody who has died, whom I lost or keep out of what comes up.
//
// Phone-only.

import { inCare } from './chapters.ts';
import { dayNumber } from './dates.ts';
import { hurts, isDark } from './gentle.ts';
import type { Mine } from './mine.ts';
import { isGone, isQuiet } from './people.ts';
import type { FileLife } from './readers.ts';
import { maybeGone } from './same.ts';
import { LINK, secret, wordCount } from './secret.ts';
import { mayMention } from './thisday.ts';
import { lowMonths } from './well.ts';

/** `who` laughed at it, or null for my own post or note. `loud`: how much. */
export type Funny = { text: string; day: string; who: string | null; loud: number };
type From = Pick<FileLife, 'replies' | 'said' | 'posts' | 'kept' | 'notes' | 'comments' | 'stories' | 'other'>;

const LAUGH = String.raw`(?:b?a?(?:ha){3,}h?|а?(?:ха){3,}х?|(?:ах){3,}а?|lmf?ao+|rofl|lol+|лол|ржу|[\u{1F602}\u{1F923}\u{1F639}\u{1F606}]+)`;
const BEGINS = new RegExp(String.raw`^[^\p{L}\p{N}\u{1F602}\u{1F923}\u{1F639}\u{1F606}]*(?:(?:oh my god|omg|god|боже|блин)[\s,]+)?(${LAUGH})(?![\p{L}\p{N}])`, 'iu');
/** «Ору» alone is a laugh; «ору на детей» isn't. */
const SHOUT = /^[^\p{L}\p{N}]*(ору+)[^\p{L}\p{N}]*$/iu;
const INSIDE = new RegExp(String.raw`(?<![\p{L}\p{N}])(${LAUGH})(?![\p{L}\p{N}])`, 'iu');
/** "hahaha" is a laugh, "hahahahaha" and three faces a loud one. */
const loudness = (laugh: string): number => (/^[a-zа-яё]/iu.test(laugh) ? Math.max(2, laugh.length / 2) : [...laugh].length * 2 + 1);

const MAX = 140;
const plain = (text: string): boolean => {
  const said = text.trim();
  return said.length <= MAX && !said.includes('\n\n') && wordCount(said.replace(INSIDE, '')) >= 3 && !LINK.test(said) && !secret(said) && !hurts(said);
};
const lineKey = (day: string, who: string | null, text: string) => `${day}\n${who ?? ''}\n${text}`;

function* lines(files: From): Generator<Funny> {
  // days with a line that nobody answered: it may be what they laughed at, and no file says which came first
  const alone = new Set(files.said.map(([day, chat]) => `${day}\n${chat}`));
  // my last line to each of them, until they answer it
  const last = new Map<string, { day: string; text: string }>();
  for (const [day, who, theirs, mine, wrote] of files.replies) {
    const before = last.get(who);
    const laugh = (BEGINS.exec(theirs.trim()) ?? SHOUT.exec(theirs.trim()))?.[1];
    const apart = before ? dayNumber(wrote || day) - dayNumber(before.day) : -1;
    if (before && laugh && apart >= 0 && apart <= 1 && !alone.has(`${before.day}\n${who}`) && !alone.has(`${wrote || day}\n${who}`) && !hurts(theirs) && plain(before.text)) yield { text: before.text.trim(), day: before.day, who, loud: loudness(laugh) };
    last.set(who, { day, text: mine });
  }
  const own = function* (day: string, text: string): Generator<Funny> {
    const laugh = INSIDE.exec(text)?.[1];
    if (laugh && day.length === 10 && plain(text)) yield { text: text.trim(), day, who: null, loud: loudness(laugh) };
  };
  for (const some of [files.posts, files.comments, files.other]) for (const month of some.values()) for (const [day, , text] of month) yield* own(day, text);
  for (const some of [files.kept, files.stories]) for (const month of some.values()) for (const [day, text] of month) yield* own(day, text);
  for (const month of files.notes.values()) for (const [day, title, note] of month) yield* own(day, note.trim() || title);
}

const KEPT = 40;
/** What is funny in the files I have now and wasn't there before, the loudest first; the shorter first of two as loud. */
export function whatIsFunny(before: From, now: From): Funny[] {
  const had = new Set<string>();
  for (const { day, who, text } of lines(before)) had.add(lineKey(day, who, text));
  const seen = new Set<string>();
  const out: Funny[] = [];
  for (const one of lines(now)) {
    const key = lineKey(one.day, one.who, one.text);
    if (had.has(key) || seen.has(one.text)) continue;
    seen.add(one.text);
    out.push(one);
  }
  return out.sort((a, b) => b.loud - a.loud || a.text.length - b.text.length || (a.day < b.day ? 1 : -1)).slice(0, KEPT);
}

/** Of those the ones that may come up, by my marks. */
export function mayLaugh(all: Funny[], mine: Mine, moods: FileLife['moods']): Funny[] {
  const low = lowMonths(moods);
  return all.filter(({ text, day, who }) => {
    if (low.has(day.slice(0, 7)) || inCare(mine, day) || !mayMention(mine, text, text) || isDark(text)) return false;
    return who === null || !(isGone(mine, who) || isQuiet(mine, who) || maybeGone(mine, who));
  });
}
