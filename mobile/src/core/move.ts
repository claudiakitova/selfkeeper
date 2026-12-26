// Do I expect to move within a year? I answer first; then I see how it went for other people of my age who said the same, and in a
// year it asks me how it went. The numbers are not mine: they are from a US study (NLSY97, the Bureau of Labor Statistics) that has
// asked the same people since 1997, all born 1980 to 1984. A new address counts, also in the same city. They are for the ages it has
// asked at: 20 to 29, looked at again about a year later, and 30 to 42, about two years later. For any other age, or when I
// haven't said when I was born, there is no number. Nothing in my life is counted for this and no answer is guessed.
//
// Phone-only.

import { dateIn, shareWords, yearLater, type Part } from './ahead-me.ts';
import { bornYear } from './about.ts';
import { addDays, dayNumber } from './dates.ts';
import type { Note } from './life.ts';
import { mineKey, said as saidIn, thingsOf, type Mine } from './mine.ts';
import type { Often } from './often.ts';

export type Says = 'yes' | 'no' | 'unsure';
export const SAYS: { value: Says; title: string }[] = [{ value: 'yes', title: 'Yes' }, { value: 'no', title: 'No' }, { value: 'unsure', title: 'I don’t know' }];

export type Move = {
  id: string;
  said: Says;
  on: string;
  /** the day Me asked how it went */
  asked: string | null;
  /** whether I had a new address, once I said */
  came: 'yes' | 'no' | null;
};

const DAY = /^\d{4}-\d\d-\d\d$/;

/** What I answered, the latest first. */
export function moves(mine: Mine, today: string): Move[] {
  return thingsOf(mine, 'move')
    .flatMap(({ id, parts }): Move[] => {
      const said = SAYS.find(({ value }) => value === parts.said)?.value;
      return said ? [{ id, said, on: DAY.test(parts.on ?? '') ? parts.on : today, asked: parts.asked ?? null, came: parts.came === 'yes' || parts.came === 'no' ? parts.came : null }] : [];
    })
    .sort((a, b) => (a.on > b.on ? -1 : a.on < b.on ? 1 : 0));
}

export const saying = (said: Says, today: string): Part[] => [['said', said], ['on', today], ['asked', null], ['came', null]];

/** The answer that waits to be compared, or null: when I haven't answered, or said already how it went. */
export const waiting = (all: Move[]): Move | null => (all[0] && all[0].came === null ? all[0] : null);
/** The day it asks how it went. */
export const askOn = ({ on }: Pick<Move, 'on'>): string => yearLater(on);
export const isDue = (one: Move, today: string): boolean => one.came === null && askOn(one) <= today;
/** The answer Me asks about today: on one day only, the first on which I see it. */
export function moveToday(all: Move[], today: string): Move | null {
  const one = waiting(all);
  return one && isDue(one, today) && (one.asked === null || one.asked === today) ? one : null;
}

/** "On January 5, 2028, it asks me how it went.": with its year on every day, or it reads like the day I said it. */
export const askWords = (one: Pick<Move, 'on'>, today: string): string => `On ${dateIn(askOn(one), today).replace(/, \d{4}$/u, '')}, ${askOn(one).slice(0, 4)}, it asks me how it went.`;

const SAID: Record<Says, string> = { yes: 'I said yes', no: 'I said no', unsure: 'I didn’t know' };
export const saidWords = ({ said, on }: Move, today: string): string => `${SAID[said]} on ${dateIn(on, today)}`;
/** Late by more than two months, "now" is no longer the year I meant. */
export const howWords = (one: Move, today: string): string =>
  dayNumber(today) - dayNumber(askOn(one)) > 60 ? 'Did I have a new address within a year?' : 'Do I have a new address?';
/** What came of it, in one sentence with nothing to be proud or ashamed of. */
export function cameWords({ said, came }: Move): string {
  if (said === 'unsure') return came === 'yes' ? 'I moved.' : 'I stayed.';
  return said === came ? 'It went as I said.' : 'It went the other way.';
}
/** "I said no, and I moved": one of my earlier answers in the list. */
export const thenWords = ({ said, came }: Move): string => `${SAID[said]}, and I ${came === 'yes' ? 'moved' : 'stayed'}`;

// ---------- the study ----------

type Group = { of: string; later: string; share: Record<Says, number>; note?: string };
/** How many of a hundred had a new address. */
const TWENTIES: Group = { of: 'Of people in their twenties', later: 'a year later', share: { yes: 68, no: 35, unsure: 49 } };
const THIRTIES: Group = { of: 'Of people from 30 to 42', later: 'about two years later', share: { yes: 70, no: 26, unsure: 53 }, note: ' At that age it asks them every two years.' };
const WHO: Record<Says, string> = { yes: 'who said yes', no: 'who said no', unsure: 'who didn’t know' };

/** My year of birth: what I said about where I was born, or the year I typed here. Never guessed. */
export function myBirthYear(mine: Mine, notes: Pick<Note, 'date' | 'title' | 'note'>[]): number | null {
  const typed = saidIn(mine, BORN_KEY);
  return Number(bornYear(mine, notes) ?? (typed && /^(19|20)\d\d$/.test(typed) ? typed : '')) || null;
}
/** The year I typed on this page, where nothing else has it. */
export const BORN_KEY = mineKey.part('move', 'me', 'born');

function groupOf(born: number | null, today: string): Group | null {
  if (!born) return null;
  const age = turning(born, today);
  return age >= 20 && age <= 29 ? TWENTIES : age >= 30 && age <= 42 ? THIRTIES : null;
}
/** The age I have or reach this year: a year of birth alone says no more. */
const turning = (born: number, today: string) => Number(today.slice(0, 4)) - born;

/** Whether there are numbers for my age: null when I haven't said when I was born. */
export const hasNumbers = (born: number | null, today: string): boolean | null => (born ? groupOf(born, today) !== null : null);

/** How it went for people of my age who said the same, or null when the study has none of my age. */
export function study(born: number | null, said: Says, today: string): { words: string; count: Often; note: string } | null {
  const group = groupOf(born, today);
  if (!group) return null;
  const count = { yes: group.share[said], all: 100 };
  const share = shareWords(count);
  const age = turning(born as number, today);
  // on the edge of a group I may still be a year younger than the people in it
  const mine = age === 20 || age === 30 ? ` I turn ${age} this year, so I’m counted with them.` : '';
  return {
    words: `${group.of} ${WHO[said]}, ${share[0].toLowerCase()}${share.slice(1)} had a new address ${group.later}.`,
    count,
    note: `${count.yes} of 100.${mine} From the National Longitudinal Survey of Youth 1997, US Bureau of Labor Statistics: people born 1980 to 1984, asked again and again since 1997.${group.note ?? ''} It is not about me. A move inside the same city counts.`,
  };
}

/** For someone the study has nobody for. A year of birth can mean two ages, so it says whom it asked, not how old I am. */
export const NOBODY = 'The study I look this up in asked people from 20 to 42.';

// ---------- on Me ----------

/** The line on Me: what I said, or that it asks. Null when nothing waits. */
export function moveLine(all: Move[], today: string): string | null {
  const one = waiting(all);
  if (!one) return null;
  return moveToday(all, today) ? 'A year has passed' : saidWords(one, today);
}
/** What the row offers, for someone the study has numbers for and for everybody else. */
export const moveInvite = (born: number | null, today: string): string =>
  groupOf(born, today) ? 'I answer first, then I see how many others moved' : 'I answer, and in a year I see how it went';

// ---------- Irene's ----------

/** Irene answered once before, fourteen months ago, and said how it went. The question is open again. */
export function sampleMove(today: string): Mine {
  const on = addDays(today, -425);
  const parts: Part[] = [['said', 'no'], ['on', on], ['asked', yearLater(on)], ['came', 'no']];
  const out: Mine = { [BORN_KEY]: '1997' };
  for (const [part, words] of parts) if (words) out[mineKey.part('move', 'irene1', part)] = words;
  return out;
}
