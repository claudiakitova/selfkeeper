// A letter to myself: I write it now, and it is closed until its day, in a year if I don't choose another time. While it is closed only that
// is said, and until when, never a word of it. On its day Me says that it is open, until I have read it. Then it stays with the ones
// before.
//
// A letter kept after the ways to get help had come first (`apart`) is never closed and never brought up. In the three months after a
// death Me says nothing of one that opens: it waits on its page.
//
// Phone-only.

import { dateIn, yearLater, type Apart, type Part } from './ahead-me.ts';
import { addDays, when } from './dates.ts';
import { mineKey, thingsOf, type Mine } from './mine.ts';
import { addMonths } from './today.ts';

/** When it opens, counted from the day I write it. */
export const OPENS_IN = [
  { id: 'half', title: 'In half a year', from: (today: string) => addMonths(today, 6) },
  { id: 'year', title: 'In a year', from: (today: string) => yearLater(today) },
  { id: 'five', title: 'In five years', from: (today: string) => yearLater(today, 5) },
] as const;
export type OpensIn = (typeof OPENS_IN)[number]['id'];
export const opensOn = (in_: OpensIn, today: string): string => (OPENS_IN.find(({ id }) => id === in_) ?? OPENS_IN[1]).from(today);

export type Letter = {
  id: string;
  text: string;
  /** the day I wrote it, and the day it opens */
  on: string;
  opens: string;
  /** the day I read it, once it was open */
  seen: string | null;
  /** still closed today */
  closed: boolean;
  /** kept after the ways to get help had come first: only my words */
  risky: boolean;
  /** open and not read, and Me may say so */
  waits: boolean;
};

const DAY = /^\d{4}-\d\d-\d\d$/;
export const sealing = (text: string, opens: string, today: string): Part[] => [['text', text], ['on', today], ['opens', opens]];

/** All my letters to myself, the latest first. */
export function letters(mine: Mine, today: string, apart?: Apart): Letter[] {
  return thingsOf(mine, 'toself')
    .flatMap(({ id, parts }): Letter[] => {
      if (!parts.text) return [];
      const on = DAY.test(parts.on ?? '') ? parts.on : today;
      const opens = DAY.test(parts.opens ?? '') ? parts.opens : on;
      const risky = parts.apart !== undefined;
      const closed = opens > today && !risky;
      const seen = closed ? null : (parts.seen ?? null);
      return [{ id, text: parts.text, on, opens, seen, closed, risky, waits: !closed && !risky && !seen && !apart?.mourning?.(today) }];
    })
    .sort((a, b) => (a.on > b.on ? -1 : a.on < b.on ? 1 : 0));
}

/** The ones that are closed, the next to open first. */
export const sealed = (all: readonly Letter[]): Letter[] => all.filter(({ closed }) => closed).sort((a, b) => (a.opens < b.opens ? -1 : a.opens > b.opens ? 1 : 0));
/** Open, and not read yet, the first to open first. */
export const unread = (all: readonly Letter[]): Letter[] => all.filter(({ closed, seen, risky }) => !closed && !seen && !risky).sort((a, b) => (a.opens < b.opens ? -1 : 1));

export const sealedWords = ({ opens }: Pick<Letter, 'opens'>, today: string): string => `Closed until ${dateIn(opens, today)}`;
export const wroteWords = ({ on }: Pick<Letter, 'on'>, today: string): string => `I wrote it on ${dateIn(on, today)}`;

/** The line on Me: one that is open, or until when the next one is closed. Null when there is neither. */
export function lettersLine(all: readonly Letter[], today: string): string | null {
  const open = unread(all).length;
  if (open) return open === 1 ? 'One is open' : `${open} are open`;
  const closed = sealed(all);
  if (!closed.length) return null;
  if (closed.length === 1) return sealedWords(closed[0], today);
  return `${closed.length} closed, the first until ${dateIn(closed[0].opens, today)}`;
}
export const LETTERS_INVITE = 'I write it now, and it opens in a year';
/** What the row says in a time I handle with care. */
export const LETTERS_CALM = 'A few words to me, for later';

/** The dates on which one opens, for My 2027 (coming.ts). */
export const openings = (mine: Mine, today: string): { id: string; day: string; why: string }[] =>
  letters(mine, today).filter(({ closed, opens, waits }) => closed || (waits && opens === today)).map(({ id, opens, on }) => ({ id, day: opens, why: `I wrote it on ${when(on)}.` }));

// ---------- Irene's ----------

/** Two letters of Irene's, by the day it is now: one she has read, and one that is closed for most of a year. */
export function sampleLetters(today: string): Mine {
  const out: Mine = {};
  const put = (id: string, parts: Part[]) => {
    for (const [part, words] of parts) if (words) out[mineKey.part('toself', id, part)] = words;
  };
  const [first, second] = [addDays(today, -398), addDays(today, -26)];
  put('irene1', [...sealing('I just signed up for more pottery. I hope the studio still smells of rain, and that I stopped saying sorry for my crooked bowls. Did we get the cat a second window seat?', yearLater(first), first), ['seen', yearLater(first)]]);
  put('irene2', sealing('This year Grandpa took me to Krakow, and I want to remember how he laughed at the pigeons. Are we still going somewhere every spring? Write to Sofia if I haven’t.', yearLater(second), second));
  return out;
}
