// A bet between me and my digital self about my steps: will I walk more today than yesterday, or this week than last week.
// It makes its guess from my own past, I make mine, both are closed until the day or the week is over, and then it says who
// was right. Steps come in by themselves from Health, so a bet opens without a new copy of anything.
//
// How it guesses: there are a few plain ways (back to my usual, the opposite of the last change, the same as the last
// change). It tries each on my own past and takes the one that was right most often. The score it shows is a fair one: for
// every past day it chose its way from the days before that one only. Mostly it wins because an unusual day is followed by
// a more usual one; it doesn't know why I walk.
//
// Phone only: it reads what I closed on the phone (mine.ts), so there is no Python twin.

import { addDays, dayNumber, thousands } from './dates.ts';
import type { Life } from './life.ts';
import { mineKey, said, withMine, type Mine } from './mine.ts';

export type BetKind = 'day' | 'week';
export const BET_KINDS: readonly BetKind[] = ['day', 'week'];

/** One day, or one week named by its Monday, with its steps (for a week, a day's steps on average). */
export type Point = { at: string; value: number };
export type Score = { right: number; of: number };
/** `its` is what it guesses: true for more than the day or week before. */
export type Bet = { kind: BetKind; at: string; its: boolean; score: Score };
export type Opened = { kind: BetKind; at: string; my: boolean; its: boolean; was: boolean };
type Walked = { months: ReadonlyMap<string, Pick<Life['months'] extends Map<string, infer M> ? M : never, 'steps'>> };

const RULES = {
  /** `usual`: how many before it make my usual, and how many of those it needs; `score`: over how many the score is said */
  day: { step: 1, usual: 14, least: 7, score: 60 },
  week: { step: 7, usual: 8, least: 4, score: 26 },
} as const;
const WEEK_DAYS = 5; // a week counts with this many days of steps
const TRIED = 6; // it bets once it could have guessed this many times
const LOOKS_BACK = 400; // how many days or weeks it learns from: the way I walk changes

export const monday = (day: string): string => addDays(day, -((((dayNumber(day) + 3) % 7) + 7) % 7));

/** My days or weeks of steps, oldest first, before `end` (a day; a Monday for weeks). */
export function points(life: Walked, kind: BetKind, end: string): Point[] {
  const days: [string, number][] = [];
  for (const { steps } of life.months.values()) for (const [day, n] of steps) if (n > 0 && day < end) days.push([day, n]);
  days.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  if (kind === 'day') return days.slice(-LOOKS_BACK).map(([at, value]) => ({ at, value }));
  const weeks = new Map<string, number[]>();
  for (const [day, n] of days) {
    const at = monday(day);
    const week = weeks.get(at);
    if (week) week.push(n);
    else weeks.set(at, [n]);
  }
  return [...weeks]
    .filter(([, list]) => list.length >= WEEK_DAYS)
    .map(([at, list]) => ({ at, value: list.reduce((sum, n) => sum + n, 0) / list.length }))
    .slice(-LOOKS_BACK);
}

/** Whether it was more than the one right before it. Null when that one is missing, or they are equal. */
function more(kind: BetKind, past: Point[], i: number): boolean | null {
  const before = past[i - 1];
  if (!before || !past[i] || before.at !== addDays(past[i].at, -RULES[kind].step) || before.value === past[i].value) return null;
  return past[i].value > before.value;
}

/** A way to guess what comes right after `past[last]`. Null when it has too little to go by. */
type Way = (kind: BetKind, past: Point[], last: number) => boolean | null;

/** Back to my usual: after a day of much walking, less. */
const usual: Way = (kind, past, last) => {
  const { step, usual: many, least } = RULES[kind];
  const from = addDays(past[last].at, -step * many);
  let sum = 0;
  let n = 0;
  for (let i = last - 1; i >= 0 && past[i].at >= from; i -= 1) {
    sum += past[i].value;
    n += 1;
  }
  return n >= least ? past[last].value < sum / n : null;
};
/** The opposite of the last change. */
const back: Way = (kind, past, last) => {
  const was = more(kind, past, last);
  return was === null ? null : !was;
};
/** The same as the last change. */
const on: Way = (kind, past, last) => more(kind, past, last);

const WAYS: readonly Way[] = [usual, back, on];

/** Goes through my past once, guessing each day from the ones before it. Gives its next guess and how often it was right. */
function through(kind: BetKind, past: Point[]): { its: boolean | null; tried: boolean[] } {
  const right = WAYS.map(() => 0);
  const of = WAYS.map(() => 0);
  const tried: boolean[] = [];
  let its: boolean | null = null;
  for (let last = 0; last < past.length; last += 1) {
    const says = WAYS.map((way) => way(kind, past, last));
    its = null;
    let high = -1;
    says.forEach((guess, w) => {
      const good = (right[w] + 1) / (of[w] + 2); // a way tried only a few times counts for less
      if (guess !== null && good > high) {
        high = good;
        its = guess;
      }
    });
    const was = more(kind, past, last + 1);
    if (was === null) continue;
    if (its !== null) tried.push(its === was);
    says.forEach((guess, w) => {
      if (guess === null) return;
      of[w] += 1;
      if (guess === was) right[w] += 1;
    });
  }
  return { its, tried };
}

/** Its bet for a day or a week (its Monday), from what came before, with its fair score lately. Null when my past is too
 * short, or the day or week right before has no steps. */
export function betFor(life: Walked, kind: BetKind, at: string): Bet | null {
  const past = points(life, kind, at);
  if (!past.length || past[past.length - 1].at !== addDays(at, -RULES[kind].step)) return null;
  const { its, tried } = through(kind, past);
  if (its === null || tried.length < TRIED) return null;
  const lately = tried.slice(-RULES[kind].score);
  return { kind, at, its, score: { right: lately.filter(Boolean).length, of: lately.length } };
}

/** What I can bet on now: today until noon, this week on Monday and Tuesday. Later I would know too much. */
export function openNow(today: string, hour: number): { kind: BetKind; at: string }[] {
  const out: { kind: BetKind; at: string }[] = [];
  if (hour < 12) out.push({ kind: 'day', at: today });
  if (dayNumber(today) - dayNumber(monday(today)) <= 1) out.push({ kind: 'week', at: monday(today) });
  return out;
}

// ---------- closed and opened ----------

const yes = (more: boolean) => (more ? 'more' : 'less');

/** Both guesses, closed: its guess is kept beside mine, so that new data can't change it later. */
export function seal(mine: Mine, bet: Bet, my: boolean): Mine {
  return withMine(mine, mineKey.bet(bet.kind, bet.at), `${yes(my)} ${yes(bet.its)}`);
}

/** The bet I closed, or null. */
export function sealed(mine: Mine, kind: BetKind, at: string): { my: boolean; its: boolean } | null {
  const match = /^(more|less) (more|less)$/.exec(said(mine, mineKey.bet(kind, at)) ?? '');
  return match ? { my: match[1] === 'more', its: match[2] === 'more' } : null;
}

/** The closed bets that are over and whose answer is known, the latest first. One without steps waits. */
export function opened(life: Walked, mine: Mine, today: string): Opened[] {
  const out: Opened[] = [];
  for (const kind of BET_KINDS) {
    const past = points(life, kind, kind === 'day' ? today : monday(today));
    past.forEach(({ at }, i) => {
      const bet = sealed(mine, kind, at);
      const was = bet ? more(kind, past, i) : null;
      if (bet && was !== null) out.push({ kind, at, ...bet, was });
    });
  }
  return out.sort((a, b) => (a.at > b.at ? -1 : a.at < b.at ? 1 : 0));
}

/** Who is ahead: how often each of us was right. */
export function tally(bets: Opened[]): { my: number; its: number; of: number } {
  return { my: bets.filter((b) => b.my === b.was).length, its: bets.filter((b) => b.its === b.was).length, of: bets.length };
}

// ---------- in words ----------

export const question = (kind: BetKind): string => (kind === 'day' ? 'Will I walk more today than yesterday?' : 'Will I walk more this week than last week?');

export const opensWhen = (kind: BetKind): string => (kind === 'day' ? 'Both open tomorrow, once the steps are in.' : 'Both open on Monday, once the steps are in.');

export const scoreWords = (kind: BetKind, { right, of }: Score): string =>
  `It would have been right ${kind === 'day' ? `on ${right} of my last ${of} days` : `in ${right} of my last ${of} weeks`}.`;

/** What it is compared with: "Yesterday I walked 6,412 steps." */
export function wasWords(life: Walked, { kind, at }: Pick<Bet, 'kind' | 'at'>): string {
  const past = points(life, kind, at);
  const n = thousands(Math.round(past[past.length - 1]?.value ?? 0));
  return kind === 'day' ? `Yesterday I walked ${n} steps.` : `Last week I walked ${n} steps a day.`;
}

/** The newest day with steps before `today`, or null. */
export function lastSteps(life: Walked, today: string): string | null {
  const past = points(life, 'day', today);
  return past.length ? past[past.length - 1].at : null;
}

/** Whether there are enough steps for a bet to make sense at all. */
export const hasSteps = (life: Walked, today: string): boolean => points(life, 'day', today).length > RULES.day.usual;

export const betNotes: readonly string[] = [
  'It has a few plain ways to guess, tries each on my own past, and takes the one that was right most often. Mostly it wins because an unusual day is followed by a more usual one.',
  'It doesn\'t know my plans, and I do. A guess can\'t be changed once it is closed, not mine and not its own.',
];

/** What came of a bet, both guesses in one line. */
export function openedWords(bet: Opened): string {
  const what = bet.kind === 'day' ? `I walked ${yes(bet.was)} than the day before` : `I walked ${yes(bet.was)} than the week before`;
  const right = bet.my === bet.was;
  const its = bet.its === bet.was;
  return `${what}. ${right && its ? 'We were both right.' : right ? 'I was right, and my digital self was wrong.' : its ? 'My digital self was right, and I was wrong.' : 'We were both wrong.'}`;
}
