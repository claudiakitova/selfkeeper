// A bet between me and my digital self about a coming month: will I walk more than the month before, will I go on a
// trip. It makes its guess from my own past, I make mine, both are closed until the month is over, and then it says who
// was right. It only bets on what comes in by itself (steps from Health, trips from my photos), so a bet can open
// without a new copy of anything.
//
// How it guesses: there are a few plain ways to guess (the same as last time, as in the same month a year ago, back to
// my usual, what happens most). It tries each on my own past months and takes the one that was right most often. The
// score it shows is a fair one: for every past month it chose its way from the months before that one only.
//
// Phone only: it reads what I closed on the phone (mine.ts), so there is no Python twin.

import { count, MONTH_NAMES } from './dates.ts';
import type { Life } from './life.ts';
import { mineKey, said, withMine, type Mine } from './mine.ts';

export type BetKind = 'steps' | 'trip';
export const BET_KINDS: readonly BetKind[] = ['steps', 'trip'];

/** One month of my past: for steps the usual day's steps, for trips 1 when I was away and 0 when I wasn't. */
export type Point = { month: string; value: number };
export type Score = { right: number; of: number };
/** `its` is what it guesses: yes means more steps, or a trip. */
export type Bet = { kind: BetKind; month: string; its: boolean; score: Score };
export type Opened = { kind: BetKind; month: string; my: boolean; its: boolean; was: boolean };

/** A month of steps counts with this many days in it. */
const DAYS = 20;
/** It bets once it could have guessed this many of my past months. */
const LEAST = 6;

/** The month `n` months from `month` ("2026-12", 1 → "2027-01"). */
export function monthFrom(month: string, n: number): string {
  const total = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

/** My past months of one kind, oldest first, up to and with `last`. */
export function points(life: Pick<Life, 'months' | 'trips' | 'photosByDay'>, kind: BetKind, last: string): Point[] {
  if (kind === 'steps') {
    const out: Point[] = [];
    for (const { month, steps } of life.months.values()) {
      if (month > last || steps.size < DAYS) continue;
      let sum = 0;
      for (const n of steps.values()) sum += n;
      out.push({ month, value: sum / steps.size });
    }
    return out.sort((a, b) => (a.month < b.month ? -1 : 1));
  }
  let first = '';
  for (const day of life.photosByDay.keys()) if (!first || day < first) first = day;
  if (!first) return [];
  const away = new Set<string>();
  for (const trip of life.trips) for (let m = trip.start.slice(0, 7); m <= trip.end.slice(0, 7); m = monthFrom(m, 1)) away.add(m);
  const out: Point[] = [];
  for (let m = first.slice(0, 7); m <= last; m = monthFrom(m, 1)) out.push({ month: m, value: away.has(m) ? 1 : 0 });
  return out;
}

/** What happened in the month at `i`: more steps than the month before, or a trip. Null when it can't be known. */
function happened(kind: BetKind, past: Point[], i: number): boolean | null {
  if (kind === 'trip') return past[i].value > 0;
  const before = past[i - 1];
  return before && before.month === monthFrom(past[i].month, -1) ? past[i].value > before.value : null;
}

/** A way to guess the month `target` from the months before it, `past[0..end)`. Null when it has nothing to go by. */
type Way = (kind: BetKind, past: Point[], end: number, target: string) => boolean | null;

const mean = (list: Point[]) => list.reduce((sum, p) => sum + p.value, 0) / list.length;

/** What happens most, over the last two years. */
const most: Way = (kind, past, end) => {
  let yes = 0;
  let all = 0;
  for (let i = Math.max(0, end - 24); i < end; i += 1) {
    const was = happened(kind, past, i);
    if (was === null) continue;
    all += 1;
    if (was) yes += 1;
  }
  return all ? yes * 2 > all : null;
};
/** As in the same month a year before. */
const season: Way = (kind, past, end, target) => {
  const i = past.findIndex((p) => p.month === monthFrom(target, -12));
  return i >= 0 && i < end ? happened(kind, past, i) : null;
};
/** Back to my usual: after a month of much walking, less. For trips: it's about time, by how far apart they usually are. */
const usual: Way = (kind, past, end, target) => {
  if (kind === 'steps') {
    const last = past[end - 1];
    return last && last.month === monthFrom(target, -1) && end >= 3 ? last.value < mean(past.slice(Math.max(0, end - 12), end)) : null;
  }
  const away: number[] = [];
  for (let i = 0; i < end; i += 1) if (past[i].value > 0 && !(i > 0 && past[i - 1].value > 0)) away.push(i);
  if (away.length < 2) return null;
  const gaps = away.slice(1).map((n, i) => n - away[i]).sort((a, b) => a - b);
  return end - away[away.length - 1] >= gaps[gaps.length >> 1];
};
/** The same as last month. */
const again: Way = (kind, past, end) => (end > 0 ? happened(kind, past, end - 1) : null);

const WAYS: readonly Way[] = [most, season, usual, again];

/** Every guess it could have made and what happened, by way: `tried[way][month]` is 1 right, 0 wrong, -1 no guess. */
function tries(kind: BetKind, past: Point[]): number[][] {
  return WAYS.map((way) =>
    past.map((p, i) => {
      const was = happened(kind, past, i);
      const guess = was === null ? null : way(kind, past, i, p.month);
      return guess === null ? -1 : guess === was ? 1 : 0;
    }),
  );
}

/** Its guess for the month after `past[0..end)`, by the way that was right most often in the months before it. A way that
 * could guess only a few times counts for less than one that was as good many times. */
function guess(kind: BetKind, past: Point[], end: number, target: string, tried: number[][]): boolean | null {
  let best: boolean | null = null;
  let high = -1;
  WAYS.forEach((way, w) => {
    const says = way(kind, past, end, target);
    if (says === null) return;
    let right = 0;
    let of = 0;
    for (let i = 0; i < end; i += 1) {
      if (tried[w][i] < 0) continue;
      of += 1;
      right += tried[w][i];
    }
    const good = (right + 1) / (of + 2);
    if (good > high) {
      high = good;
      best = says;
    }
  });
  return best;
}

/** Its bet for a month, from what came before it, with its fair score so far. Null when my past is too short. */
export function betFor(life: Pick<Life, 'months' | 'trips' | 'photosByDay'>, kind: BetKind, month: string): Bet | null {
  const past = points(life, kind, monthFrom(month, -1));
  if (!past.length || past[past.length - 1].month !== monthFrom(month, -1)) return null;
  // a bet has to be able to go either way: for someone who is seldom away, "no trip" is right almost every time
  if (kind === 'trip') {
    const share = mean(past.slice(-24));
    if (share < 0.2 || share > 0.8) return null;
  }
  const tried = tries(kind, past);
  const score: Score = { right: 0, of: 0 };
  for (let i = 1; i < past.length; i += 1) {
    const was = happened(kind, past, i);
    const says = was === null ? null : guess(kind, past, i, past[i].month, tried);
    if (says === null) continue;
    score.of += 1;
    if (says === was) score.right += 1;
  }
  const its = guess(kind, past, past.length, month, tried);
  return its === null || score.of < LEAST ? null : { kind, month, its, score };
}

/** The month I can bet on today: in a month's last ten days the next one, in its first week this one, else none. */
export function openMonth(today: string): string | null {
  const month = today.slice(0, 7);
  const day = Number(today.slice(8, 10));
  if (day <= 7) return month;
  const last = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0)).getUTCDate();
  return day > last - 10 ? monthFrom(month, 1) : null;
}

// ---------- closed and opened ----------

/** Both guesses, closed: its guess is kept beside mine, so that new data can't change it later. */
export function seal(mine: Mine, bet: Bet, my: boolean): Mine {
  return withMine(mine, mineKey.bet(bet.month, bet.kind), `${my ? 'yes' : 'no'} ${bet.its ? 'yes' : 'no'}`);
}

/** The bet I closed for a month, or null. */
export function sealed(mine: Mine, kind: BetKind, month: string): { my: boolean; its: boolean } | null {
  const match = /^(yes|no) (yes|no)$/.exec(said(mine, mineKey.bet(month, kind)) ?? '');
  return match ? { my: match[1] === 'yes', its: match[2] === 'yes' } : null;
}

/** The closed bets whose month is over and whose answer is known, the latest first. */
export function opened(life: Pick<Life, 'months' | 'trips' | 'photosByDay'>, mine: Mine, today: string): Opened[] {
  const over = monthFrom(today.slice(0, 7), -1);
  const out: Opened[] = [];
  for (const kind of BET_KINDS) {
    const past = points(life, kind, over);
    past.forEach(({ month }, i) => {
      const bet = sealed(mine, kind, month);
      const was = bet && happened(kind, past, i);
      if (bet && was !== null) out.push({ kind, month, ...bet, was: was === true });
    });
  }
  return out.sort((a, b) => (a.month > b.month ? -1 : a.month < b.month ? 1 : 0));
}

// ---------- in words ----------

const name = (month: string) => MONTH_NAMES[Number(month.slice(5, 7)) - 1];

export function question({ kind, month }: Pick<Bet, 'kind' | 'month'>): string {
  return kind === 'steps' ? `Will I walk more in ${name(month)} than in ${name(monthFrom(month, -1))}?` : `Will I go on a trip in ${name(month)}?`;
}

export const choices = (kind: BetKind): { yes: string; no: string } => (kind === 'steps' ? { yes: 'More', no: 'Less' } : { yes: 'Yes', no: 'No' });

/** When both guesses open. */
export const opensOn = (month: string): string => `It opens on ${name(monthFrom(month, 1))} 1, next to mine.`;

/** "Right in 14 of 20 months", its fair score. */
export const scoreWords = ({ right, of }: Score): string => `It would have been right in ${right} of my last ${count(of, 'month')}.`;

/** What came of a bet, both guesses in one line. */
export function openedWords(bet: Opened): string {
  const what = bet.kind === 'steps' ? (bet.was ? `I walked more in ${name(bet.month)}` : `I walked less in ${name(bet.month)}`) : bet.was ? `I went on a trip in ${name(bet.month)}` : `No trip in ${name(bet.month)}`;
  const right = bet.my === bet.was;
  const its = bet.its === bet.was;
  return `${what}. ${right && its ? 'We were both right.' : right ? 'I was right, and my digital self was wrong.' : its ? 'My digital self was right, and I was wrong.' : 'We were both wrong.'}`;
}
