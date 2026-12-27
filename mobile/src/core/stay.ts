// A year later: how many of the people I wrote with still wrote with me twelve months on, all of them together and never one
// by name. It is counted at every third month of my past, so the same person is in it many times: the words say "about six
// in ten", not "6 of 10 people". A calm fact about how life goes; whether one person stays is nothing it can say, and Ask
// doesn't answer that with a number either (ahead.ts).
//
// Phone only, so there is no Python twin.

import { chatsUntil, LEFT, talkOf, type Ends } from './ahead.ts';
import { MONTH_NAMES } from './dates.ts';
import type { Life } from './life.ts';
import { ENOUGH, type Often } from './often.ts';
import { isGone, nobody } from './people.ts';
import { maybeGone } from './same.ts';
import type { Mine } from './mine.ts';
import { business } from './silence.ts';

const NOW = 10; // messages between us in the last three months: someone I write with
const STEP = 3; // months between two looks
const TRIES = 20; // fewer than this say nothing
const PEOPLE = ENOUGH; // and with fewer people than this the share would be about someone I can guess

/** `yes` of `all` looks; `people`, how many different ones are in it. */
export type Share = Often & { people: number };
/** With those we wrote in 9 or more of the last twelve months, and in 4 to 8 of them; null where too few. `from` and `until`:
 * the months it is counted in. */
export type YearLater = { often: Share | null; some: Share | null; from: string; until: string };

/** Null when my chats don't go back over two years, or there are too few people for either. It ends where my chats end, not
 * today, and leaves out whoever has died: that isn't somebody who stopped writing. In the made-up life (`sample`) a few people are enough. */
export function yearLater(life: Life, mine: Mine, today: string, ends: Ends = null, sample = false): YearLater | null {
  const until = chatsUntil(life, today, ends);
  const talk = until === null ? null : talkOf(life, until, ends);
  if (!talk || talk.months.length < 24) return null;
  const { months, until: reaches, goOn } = talk;
  const last = months.length - 1;
  const out = new Map<string, boolean>();
  const left = (name: string) => {
    let no = out.get(name);
    if (no === undefined) out.set(name, (no = isGone(mine, name) || maybeGone(mine, name) || nobody(mine, name) || business(mine, name)));
    return no;
  };
  // where the copy of a chat ended before that month, nobody knows whether we wrote; one that ended long ago is of a place I left
  const knows = (name: string, month: number) => reaches(name) >= month || (reaches(name) < last - LEFT && !goOn?.has(name));
  const counted = { often: { yes: 0, all: 0, who: new Set<string>() }, some: { yes: 0, all: 0, who: new Set<string>() } };
  let first = last;
  for (let at = last - 12; at >= 11; at -= STEP) {
    first = at;
    const now = new Map<string, number>();
    for (const month of months.slice(at - 2, at + 1)) for (const [name, n] of month) now.set(name, (now.get(name) ?? 0) + n);
    for (const [name, n] of now) {
      if (n < NOW || left(name) || !knows(name, at + 12)) continue;
      const wrote = months.slice(at - 11, at + 1).filter((month) => month.has(name)).length;
      const to = wrote >= 9 ? counted.often : wrote >= 4 ? counted.some : null;
      if (!to) continue;
      to.all += 1;
      to.who.add(name);
      if (months.slice(at + 10, at + 13).some((month) => month.has(name))) to.yes += 1;
    }
  }
  const share = ({ yes, all, who }: (typeof counted)['often']): Share | null => (sample ? all > 0 : all >= TRIES && who.size >= PEOPLE) ? { yes, all, people: who.size } : null;
  const [often, some] = [share(counted.often), share(counted.some)];
  const nameOf = (month: number) => `${Math.floor((talk.from + month) / 12)}-${String(((talk.from + month) % 12) + 1).padStart(2, '0')}`;
  return often || some ? { often, some, from: nameOf(first - 11), until: nameOf(last) } : null;
}

const NUMBERS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** Ten dots for it, never all of them full or empty when that isn't so. */
export function inTen({ yes, all }: Often): Often {
  return { yes: yes === 0 ? 0 : yes === all ? 10 : Math.min(9, Math.max(1, Math.round((yes / all) * 10))), all: 10 };
}
function shareWords(share: Often): string {
  const part = share.yes / share.all;
  return part >= 0.95 ? 'nearly everyone' : part < 0.05 ? 'fewer than one in ten' : `about ${NUMBERS[inTen(share).yes]} in ten`;
}

/** The two sentences on the page, the second one also alone. */
export const oftenWords = (share: Often): string => `Of the people I wrote with in 9 or more months of a year, ${shareWords(share)} still wrote with me a year later.`;
export const someWords = (share: Often): string => `Of those with 4 to 8 months, ${shareWords(share)}.`;
export const someAlone = (share: Often): string => `Of the people I wrote with in 4 to 8 months of a year, ${shareWords(share)} still wrote with me a year later.`;
/** What the count can't say. */
export const STAY_LIMITS = 'People stop writing for many reasons, and nobody can tell from this who stays. Calls and seeing each other aren’t in it.';

const monthName = (month: string): string => `${MONTH_NAMES[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
/** Where it comes from, and until when. */
export const stayNote = ({ from, until }: Pick<YearLater, 'from' | 'until'>): string =>
  `Counted every three months in my chats with one person at a time, from ${monthName(from)} to ${monthName(until)}.`;
