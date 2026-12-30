// The big things I want: each in my words, with one small first step, until it happened or I let it go. Letting go is not a failure
// and is never counted as one by name.
//
// How often they come true is counted as the study of my own past was: only wishes that are at least two years old, and how many of
// them happened within two years. A younger one that came true is left out too, or the share would come out too high. A wish I let go
// stays in the count: leaving it out would do the same.
//
// Phone-only.

import { dateIn, shareWords, yearLater, type Apart, type Part } from './ahead-me.ts';
import { addDays, MONTH_NAMES } from './dates.ts';
import { mineKey, thingsOf, type Mine } from './mine.ts';
import { often, type Often } from './often.ts';

export type Wish = {
  id: string;
  text: string;
  /** the day I wrote it */
  on: string;
  step: string | null;
  /** the day I wrote the step */
  stepOn: string | null;
  /** when it happened: a day, a month or a year */
  done: string | null;
  /** the day I let it go */
  gone: string | null;
  /** never counted, asked about or on Me: a baby, getting well, or one of those below */
  apart: boolean;
  /** kept behind a row of its own on the page too: it names someone who has died or whom I keep out of Today, or is from a time
   * I handle with care */
  away: boolean;
  /** kept after the ways to get help had come first: the page shows only my words */
  risky: boolean;
};

const YEARS = 2;
const TIME = /^\d{4}(-\d\d(-\d\d)?)?$/;

export const wishing = (text: string, today: string): Part[] => [['text', text], ['on', today]];
export const stepping = (step: string, today: string): Part[] => [['step', step.trim() || null], ['stepOn', step.trim() ? today : null]];

/** What I want and wanted, the latest first. */
export function wishes(mine: Mine, today: string, apart: Apart, away: Apart = apart): Wish[] {
  return thingsOf(mine, 'wish')
    .flatMap(({ id, parts }): Wish[] => {
      if (!parts.text) return [];
      const time = (words: string | undefined) => (words && TIME.test(words) ? words : null);
      const on = time(parts.on) ?? today;
      const risky = parts.apart !== undefined;
      const words = `${parts.text}\n${parts.step ?? ''}`.trim();
      return [{ id, text: parts.text, on, step: parts.step ?? null, stepOn: time(parts.stepOn), done: time(parts.done), gone: time(parts.gone), risky, apart: risky || apart(words, on), away: risky || away(words, on) }];
    })
    .sort((a, b) => (a.on > b.on ? -1 : a.on < b.on ? 1 : 0));
}

/** What I want now, on the page: a wish I wrote knowing how hard it is stays among the others. */
export const now = (all: Wish[]): Wish[] => all.filter(({ done, gone, away }) => !done && !gone && !away);
/** The ones behind a row of their own. */
export const keptAway = (all: Wish[]): Wish[] => all.filter(({ done, gone, apart, away }) => away || (apart && (done || gone)));
/** Of what I want now, what may be on Me. */
export const wanted = (all: Wish[]): Wish[] => all.filter(({ done, gone, apart }) => !done && !gone && !apart);
/** Those that happened, the latest first. */
export const happened = (all: Wish[]): Wish[] => all.filter(({ done, apart }) => done && !apart).sort((a, b) => ((a.done as string) > (b.done as string) ? -1 : 1));
export const letGo = (all: Wish[]): Wish[] => all.filter(({ done, gone, apart }) => gone && !done && !apart);

/** The last day a time can mean: "2026-05" may be as late as May 31. */
const lastOf = (time: string) => (time.length === 10 ? time : time.length === 7 ? `${time}-31` : `${time}-12-31`);
const within = ({ on, done }: Wish, years: number) => done !== null && (done.length === 10 ? done <= yearLater(on, years) : lastOf(done).slice(0, 7) <= yearLater(on, years).slice(0, 7));

export type CameTrue = { count: Often; first: number; since: string };
/** How many happened within two years, of all I wrote down at least two years ago; `first` of them within one. No count while there
 * are too few of them, and none when fewer than a quarter happened: such a count says nothing I could use. */
export function cameTrue(all: Wish[], today: string): CameTrue | null {
  const old = all.filter(({ on, apart }) => !apart && yearLater(on, YEARS) <= today);
  const yes = old.filter((one) => within(one, YEARS)).length;
  const count = often(yes, old.length);
  if (!count || yes * 4 < old.length) return null;
  return { count, first: old.filter((one) => within(one, 1)).length, since: old.reduce((year, { on }) => (on.slice(0, 4) < year ? on.slice(0, 4) : year), '9999') };
}

/** "About a third of the big things I want happen within two years, and most of those in the first year." */
export const cameTrueWords = ({ count, first }: CameTrue): string => `${shareWords(count)} of the big things I want happen within two years${first * 2 > count.yes ? ', and most of those in the first year' : ''}.`;
export const cameTrueNote = ({ count, first }: CameTrue): string => `${count.yes} of the ${count.all} I wrote down more than two years ago.${first ? ` ${first} of them in the first year.` : ''}`;

/** "October 2025" for a day of that month. */
const monthOf = (time: string) => (time.length < 7 ? time : `${MONTH_NAMES[Number(time.slice(5, 7)) - 1]} ${time.slice(0, 4)}`);
/** Under one that happened: when I wrote it and when it happened, and nothing guessed about how. */
export function happenedLine({ on, done }: Wish): string {
  const [wrote, came] = [monthOf(on), monthOf(done as string)];
  return wrote === came ? `I wrote it in ${wrote}, and it happened the same month` : `I wrote it in ${wrote}, and it happened in ${came}`;
}

/** A year and a month I typed for when it happened, as it is kept, or what is wrong with them. */
export function whenHappened(year: string, month: string, today: string): { done: string } | { problem: string } {
  if (!/^(19|20)\d\d$/.test(year)) return { problem: 'A year has four digits, like 2024.' };
  const done = month ? `${year}-${month.padStart(2, '0')}` : year;
  return done > today.slice(0, done.length) ? { problem: 'That is still to come.' } : { done };
}

export const wishLine = ({ step, on }: Wish, today: string): string => (step ? `My first step: ${step}` : `I wrote it on ${dateIn(on, today)}`);

/** The line on Me: only how many there are, never one of them. Whoever sits next to me sees that page too, and a wish can be the
 * thing I have told nobody. */
export function wishesLine(all: Wish[]): string | null {
  const { length } = wanted(all);
  return length ? (length === 1 ? 'One so far' : `${length} of them`) : null;
}
export const WISHES_INVITE = 'Something I want, and one small first step';

// ---------- Irene's ----------

/** [what, written, happened or let go, the first step]. The dates that belong to her life are the ones her photos have. */
const HERS: [text: string, on: string, done: string | null, gone: string | null, step?: string][] = [
  ['Live by the sea for a month', '2019-06-10', null, null, 'Ask Anna about her aunt in Rostock'],
  ['Work as a designer', '2019-09-03', '2020-12-01', null],
  ['Run a marathon', '2020-01-02', null, '2021-05-20'],
  ['See Lisbon', '2020-09-14', '2021-08-13', null],
  ['Learn the cello', '2021-01-10', null, null],
  ['Speak Polish with Grandpa', '2021-03-28', '2021-12-26', null],
  ['An apartment with room for two desks', '2021-06-02', '2022-04-01', null],
  ['Write a book for children', '2021-11-21', null, null],
  ['A cat', '2022-10-09', '2024-03-09', null],
  ['Open a shop of my own', '2023-08-19', null, '2025-02-11'],
  ['Bike from Berlin to the sea', '2024-02-25', null, null],
  ['See the cherry blossoms in Japan', '2024-05-02', '2025-04-05', null],
  ['Learn to sail', '2024-06-30', null, null],
  ['Grow tomatoes on the balcony', '2020-04-12', '2020-08-09', null],
  ['Bake a bread that rises', '2020-04-26', '2021-01-24', null],
  ['The whole family at one table', '2022-01-09', '2023-06-18', null],
  ['Take a pottery class', '2024-04-14', '2025-10-06', null],
];

/** What Irene wants, by the day it is now: old ones enough for a count, two from the last months, and one she wrote last week. */
export function sampleWishes(today: string): Mine {
  const out: Mine = {};
  const put = (id: string, parts: Part[]) => {
    for (const [part, words] of parts) if (words) out[mineKey.part('wish', id, part)] = words;
  };
  HERS.forEach(([text, on, done, gone, step = ''], i) => put(`irene${i + 1}`, [...wishing(text, on), ...stepping(step, on), ['done', done], ['gone', gone]]));
  put('ireneBowl', [...wishing('A bowl that holds water', addDays(today, -400)), ['done', addDays(today, -310)]]);
  put('ireneNorth', wishing('See the northern lights', addDays(today, -70)));
  put('ireneGarden', wishing('A garden of my own', addDays(today, -9)));
  return out;
}
