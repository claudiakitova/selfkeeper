// What I'm dreading: I write it down with its day, and it is closed until the day after. While it is closed only that is said, and
// until when, never my words. Then my words come back and it asks once how it was. When I don't answer, nothing is counted and
// nothing says so.
//
// What tells of a death or an illness, or falls in a time I handle with care, is kept apart (ahead-me.ts): it closes and opens
// again like the others, but it isn't brought up on Me, isn't asked about and isn't counted. For three months after a death nothing
// is: whatever opens then comes back with my words and without the question, and no count of what went well stands there.
//
// Phone-only.

import { dateIn, dayAhead, type Apart, type Part } from './ahead-me.ts';
import { addDays } from './dates.ts';
import { mineKey, thingsOf, type Mine } from './mine.ts';
import { often, type Often } from './often.ts';

export const BETTER = 'Better than that';
export const SAME = 'As I thought';
export const WORSE = 'Worse';
export const HOWS = [BETTER, SAME, WORSE] as const;
export type How = (typeof HOWS)[number];

export type Dread = {
  id: string;
  text: string;
  /** the day I wrote it, the day it is about, and the day it opens */
  on: string;
  day: string;
  /** I didn't know the day: it opens after a month, and no page says a day I never gave */
  dayless: boolean;
  opens: string;
  /** the day Me asked how it was */
  asked: string | null;
  how: How | null;
  line: string | null;
  /** still closed today */
  closed: boolean;
  /** never brought up, asked about or counted */
  apart: boolean;
  /** it opens, or I look at it, in the three months after a death: no question, and no count */
  quiet: boolean;
  /** kept after the ways to get help had come first: only my words, never closed, asked about or counted */
  risky: boolean;
};

const DAY = /^\d{4}-\d\d-\d\d$/;

/** How long one is closed when I don't know its day. */
const A_MONTH = 30;
/** The day it opens: the one after its own, or in a month. */
export const opensOn = (day: string | null, today: string): string => addDays(day ?? today, day ? 1 : A_MONTH);
/** What to keep when I close it. Without a day (null) none is kept. */
export const closing = (text: string, day: string | null, today: string): Part[] => [['text', text], ['on', today], ['day', day], ['opens', opensOn(day, today)]];
/** It hasn't been yet: closed again until the day after the new day, or for another month. */
export const onAnotherDay = (day: string | null, today: string): Part[] => [['day', day], ['opens', opensOn(day, today)], ['asked', null], ['how', null]];
/** My answer, or null to take it back. The line I wrote about it is a part of its own and stays, unless it comes with another. */
export const answering = (how: How | null, line?: string): Part[] => [['how', how], ...(line === undefined ? [] : [['line', line.trim() || null] as Part])];
/** Everything I dreaded, the latest first. */
export function dreads(mine: Mine, today: string, apart: Apart): Dread[] {
  const now = apart.mourning?.(today) ?? false;
  return thingsOf(mine, 'dread')
    .flatMap(({ id, parts }): Dread[] => {
      if (!parts.text) return [];
      const on = DAY.test(parts.on ?? '') ? parts.on : today;
      const opens = DAY.test(parts.opens ?? '') ? parts.opens : on;
      const day = DAY.test(parts.day ?? '') ? parts.day : addDays(opens, -1);
      const how = HOWS.find((one) => one === parts.how) ?? null;
      return [{ id, text: parts.text, on, day, dayless: !DAY.test(parts.day ?? ''), opens, asked: parts.asked ?? null, how, line: parts.line ?? null, closed: opens > today && !how && parts.apart === undefined, quiet: now || (!how && opens <= today && (apart.mourning?.(opens) ?? false)), risky: parts.apart !== undefined, apart: parts.apart !== undefined || apart(`${parts.text}\n${parts.line ?? ''}`.trim(), on, day, opens) }];
    })
    .sort((a, b) => (a.day > b.day ? -1 : a.day < b.day ? 1 : a.on > b.on ? -1 : a.on < b.on ? 1 : 0));
}

/** The ones that are closed, the next to open first. */
export const closedOnes = (all: Dread[]): Dread[] => all.filter(({ closed }) => closed).reverse();

/** The one that opened and is asked about today, or null. Each is asked about on one day only, the first on which I see it. */
export function askedToday(all: Dread[], today: string): Dread | null {
  const open = all.filter((one) => !one.closed && !one.how && !one.apart && !one.quiet);
  return open.find(({ asked }) => asked === today) ?? open.find(({ asked }) => asked === null) ?? null;
}

/** What isn't asked about and has opened, until I put it away: my words, with no question. */
export const openedApart = (all: Dread[]): Dread[] => all.filter((one) => (one.apart || one.quiet) && !one.risky && !one.closed && !one.how && one.asked === null);

/** The ones that are over, for the list: with my answer, or only their day. */
export const over = (all: Dread[], today: string): Dread[] => {
  const now = askedToday(all, today);
  const back = openedApart(all);
  return all.filter((one) => !one.closed && !one.apart && one !== now && !back.includes(one));
};

/** How often it went better than I wrote. Only answered ones count, and not in the months after a death. When less than half did, there is no count: it would tell a
 * hard year in dots. The lines stand there either way. */
export function better(all: Dread[]): Often | null {
  if (all.some(({ quiet, how }) => quiet && how)) return null;
  const answered = all.filter(({ how, apart }) => how && !apart);
  const yes = answered.filter(({ how }) => how === BETTER).length;
  return yes * 2 >= answered.length ? often(yes, answered.length) : null;
}

export const betterWords = ({ yes, all }: Often): string => `Of ${all} things I was worried about, ${yes} went better than I wrote.`;

/** What stands under one that is over: how it was in my words, else in the word I chose, and its day, or the day I wrote it when it had none. */
export function howLine({ how, line, day, dayless, on }: Dread, today: string): string {
  const said = line ?? how;
  const date = dayless ? `I wrote it on ${dateIn(on, today)}` : dateIn(day, today);
  return said ? `${said}${/[.!?…]$/u.test(said) ? '' : '.'} ${date}` : date;
}

/** Until when it is closed. Never a word of what is in it. */
export const closedWords = ({ opens }: Pick<Dread, 'opens'>, today: string): string => `Closed until ${dayAhead(opens, today)}`;

/** The line on Me: what opened, what is closed. Null when there is nothing of the kind, and then only what I could write. */
export function dreadLine(all: Dread[], today: string): string | null {
  if (askedToday(all, today)) return 'One is open again';
  const closed = closedOnes(all);
  if (!closed.length) return null;
  const days = [...new Set(closed.map(({ opens }) => opens))];
  if (closed.length === 1) return closedWords(closed[0], today);
  return days.length === 1 ? `${closed.length} closed until ${dayAhead(days[0], today)}` : `${closed.length} closed, the first until ${dayAhead(days[0], today)}`;
}

/** The row on Me when nothing is closed: how the others went, or what the page is for. */
export function dreadInvite(all: Dread[]): string {
  // one that isn't asked about has opened: the row says that it is here, and nothing of what it is
  if (openedApart(all).some(({ quiet }) => !quiet)) return 'What I wrote is here, open again';
  const count = better(all);
  return count ? `Of ${count.all} things, ${count.yes} went better than I wrote` : DREAD_INVITE;
}
export const DREAD_INVITE = 'I write it down, and it stays closed until it is over';

// ---------- Irene's ----------

const HERS: [text: string, how: How, line: string, ago: number][] = [
  ['The dentist will find five holes.', BETTER, 'None.', 12],
  ["Leo's parents will hate the soup.", BETTER, 'They asked for more.', 34],
  ["I'll know nobody at the party.", BETTER, 'I knew three.', 58],
  ['The big bowl will crack.', SAME, 'It did.', 83],
  ['The long drive will be too much for Grandpa.', BETTER, 'He slept, then told stories.', 121],
  ['The client will hate the green.', BETTER, 'They kept it.', 150],
  ['The talk with my boss will go badly.', WORSE, 'It did, for an hour.', 188],
  ["I'll be late for the train.", BETTER, 'The train was later.', 230],
  ['The landlord will say no to the shelf.', SAME, 'No, was the whole answer.', 271],
];

/** What Irene dreaded, by the day it is now: nine that are over, one that opens today, and one that stays closed for a while. */
export function sampleDreads(today: string): Mine {
  const out: Mine = {};
  const put = (id: string, parts: Part[]) => {
    for (const [part, words] of parts) if (words) out[mineKey.part('dread', id, part)] = words;
  };
  HERS.forEach(([text, how, line, ago], i) => {
    const day = addDays(today, -ago);
    put(`irene${i + 1}`, [...closing(text, day, addDays(day, -6)), ['asked', addDays(day, 1)], ...answering(how, line)]);
  });
  put('irene10', closing("The presentation. They'll ask about the budget and I'll freeze.", addDays(today, -1), addDays(today, -8)));
  put('irene11', closing("Moving the piano with Leo. We'll drop it on the stairs.", addDays(today, 8), addDays(today, -2)));
  return out;
}
