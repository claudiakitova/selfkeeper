// A month of my mood diary, as Ask reads it: how many days, how many of each mood, their average, and the month's mood
// in words that are true. The same as toolkit/selfkeeper/moods.py. "Mostly" is said only for more than half the days;
// a tie names both. My best and lowest months go by the average of the days I marked, by the same
// rule as What made me well (well.ts).
//
// Ask's line for a month carries its days (`moods`), so an answer can count the days of one trip, not the whole month.
// A line without them (made by hand) is read from its words.

import { mostCommon } from './life.ts';
import { casefold } from './text.ts';
import { moodMonths, ranked } from './well.ts';
import * as ru from './words.ts';

/** Mood words with their numbers, as What made me well has them (well.ts: WORDS). */
const WORDS = new Map([['rad', 5], ['great', 5], ['good', 4], ['meh', 3], ['okay', 3], ['ok', 3], ['bad', 2], ['awful', 1], ['terrible', 1]]);
/** The mood app's own words said plainly: "rad" and "meh" are its words, not mine. */
const PLAIN = new Map([['rad', 'very good'], ['meh', 'okay'], ['ok', 'okay']]);
const RUSSIAN = new Map([['very good', 'очень хорошо'], ['great', 'отлично'], ['good', 'хорошо'], ['okay', 'так себе'], ['bad', 'плохо'], ['awful', 'ужасно'], ['terrible', 'ужасно']]);

export type Moods = {
  /** how many days have a mood */
  days: number;
  /** mood word, said plainly → days, the most first */
  times: [mood: string, days: number][];
  /** the average of the days, 5 the best; null when no mood is a number or a word I know */
  average: number | null;
  /** how many of the days were good or better, or null when moods are numbers on a scale I don't know */
  good: number | null;
};

type Line = { day: string; text: string; moods?: [string, string][] };

export const plainMood = (mood: string) => PLAIN.get(casefold(mood.trim())) ?? mood.trim();
export const moodRu = (mood: string) => RUSSIAN.get(casefold(mood)) ?? mood;

export function moodNumber(mood: string): number | null {
  const text = mood.trim().replace(/,/g, '.');
  if (/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(text)) return Number(text);
  return WORDS.get(casefold(text)) ?? (casefold(text) === 'very good' ? 5 : null);
}

/** The moods of some days, added up. */
export function addUp(moods: string[]): Moods {
  const times = new Map<string, number>();
  let sum = 0;
  let rated = 0;
  let numbers = false;
  let good = 0;
  for (const mood of moods) {
    const n = moodNumber(mood);
    if (/^[+-]?[\d.]/.test(mood.trim())) numbers = true;
    times.set(plainMood(mood), (times.get(plainMood(mood)) ?? 0) + 1);
    if (n === null) continue;
    sum += n;
    rated++;
    if (n >= 4) good++;
  }
  return { days: moods.length, times: mostCommon(times), average: rated ? sum / rated : null, good: numbers || rated < moods.length ? null : good };
}

const TOLD = /^Mood (?:mostly|most often) (.+) \((\d+) days?\)$/u;
const TIED = /^Mood as often (.+) as (.+) \((\d+) days?\)$/u;

/** The moods of a month's line, or null when it can't be read. */
export function moodsOf(line: Line): Moods | null {
  if (line.moods) return line.moods.length ? addUp(line.moods.map(([, mood]) => mood)) : null;
  const told = TOLD.exec(line.text);
  if (told) return addUp(Array.from({ length: Number(told[2]) }, () => told[1]));
  const tied = TIED.exec(line.text);
  if (!tied) return null;
  return addUp(Array.from({ length: Number(tied[3]) }, (_, i) => tied[1 + (i % 2)]));
}

/** The moods of the days from `first` to `last`, of all the months given; null when no such day is marked. */
export function moodsWithin(lines: Line[], first: string, last: string): Moods | null {
  const days = lines.flatMap((line) => (line.moods ?? []).filter(([day]) => first <= day && day <= last).map(([, mood]) => mood));
  return days.length ? addUp(days) : null;
}

/** All of them together. */
export function together(all: Moods[]): Moods {
  const times = new Map<string, number>();
  let sum = 0;
  let rated = 0;
  for (const one of all) {
    for (const [mood, n] of one.times) times.set(mood, (times.get(mood) ?? 0) + n);
    if (one.average !== null) {
      sum += one.average * one.days;
      rated += one.days;
    }
  }
  return {
    days: all.reduce((n, one) => n + one.days, 0),
    times: mostCommon(times),
    average: rated ? sum / rated : null,
    good: all.some((one) => one.good === null) ? null : all.reduce((n, one) => n + (one.good as number), 0),
  };
}

const list = (items: string[], and: string) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`);

/** The moods said only as far as the days go: "mostly good" for more than half of them, "most often good" for the first
 * place with less, "as often very good as okay" for a tie (life.ts: moodWords). */
export function moodSaid(moods: Moods, russian = false): string {
  if (moods.good === null && moods.times.every(([mood]) => /^[+-]?[\d.,]+$/.test(mood))) {
    const average = (moods.average ?? 0).toFixed(1);
    return russian ? `в среднем ${average.replace('.', ',')}` : `${average} on average`;
  }
  const most = moods.times[0][1];
  const top = moods.times.filter(([, n]) => n === most).map(([mood]) => (russian ? `«${moodRu(mood)}»` : mood));
  if (top.length === 1) return `${most * 2 > moods.days ? (russian ? 'в основном' : 'mostly') : russian ? 'чаще всего' : 'most often'} ${top[0]}`;
  if (top.length === 2) return russian ? `одинаково часто ${top[0]} и ${top[1]}` : `as often ${top[0]} as ${top[1]}`;
  return russian ? `по ${most} ${ru.plural(most, 'дню', 'дня', 'дней')}: ${list(top, 'и')}` : `${list(top, 'and')}, ${most} day${most === 1 ? '' : 's'} each`;
}

/** "98 were very good, 190 good and 8 awful": the days by mood, the best first. */
export function daysByMood(moods: Moods, russian = false): string {
  const order = [...moods.times].sort((a, b) => (moodNumber(b[0]) ?? 0) - (moodNumber(a[0]) ?? 0) || b[1] - a[1]);
  if (russian) return list(order.map(([mood, n]) => `«${moodRu(mood)}» ${n}`), 'и');
  return list(order.map(([mood, n], i) => (i ? `${n} ${mood}` : `${n} ${n === 1 ? 'was' : 'were'} ${mood}`)), 'and');
}

/**
 * My best and lowest months of some, by the one rule What made me well has (well.ts: moodMonths, ranked), the clearest
 * first, three at most. None when too few months have enough days, or every month's average is the same.
 */
export function bestAndLowest<T extends { day: string }>(months: [T, Moods][]): { best: T[]; lowest: T[] } {
  const lines = new Map(months.filter(([line]) => line.day.length === 7).map(([line]) => [line.day, line]));
  const days = new Map(
    months.map(([line, moods]) => [line.day, moods.times.flatMap(([mood, n]) => Array.from({ length: n }, () => [line.day, String(moodNumber(mood) ?? mood)] as [string, string]))]),
  );
  const rated = moodMonths(new Map([...days].filter(([month]) => lines.has(month))));
  if (!rated.length || rated.every((month) => month[1] === rated[0][1])) return { best: [], lowest: [] };
  const named = (kind: 'good' | 'hard') => ranked(rated, kind).slice(0, 3).map((month) => lines.get(month) as T);
  return { best: named('good'), lowest: named('hard') };
}
