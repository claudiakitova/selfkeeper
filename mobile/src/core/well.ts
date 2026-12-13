// What made me well: my good and hard months, from my mood diary, set beside the rest of my life. A port of
// toolkit/lifekeeper/well.py; tests/well.test.ts checks it against the toolkit on Mira's made-up life (fixture
// demo-well.json, made by scripts/make_fixtures.py).
//
// A month counts when the diary has 5 or more days with a mood in it. A good month is one in the top third of my own
// months, a hard month one in the bottom third: my own range, not a scale. Then the months are set side by side: with
// a trip and without, when I slept or walked more and less than I usually do, who I wrote with most, where I worked
// and where I lived. Each line only counts. It shows what went together, not what caused what, and it doesn't diagnose
// or predict anything. With fewer than 6 months of moods there is nothing to say.

import { mostCommon, type Life } from './life.ts';
import type { Counter, FileLife } from './readers.ts';
import { casefold } from './text.ts';

/** Daylio's words, and a few like them. */
const WORDS: Record<string, number> = { rad: 5, great: 5, good: 4, meh: 3, okay: 3, ok: 3, bad: 2, awful: 1, terrible: 1 };
const MIN_DAYS = 5; // a month counts with this many days of moods, or nights of sleep, or days of steps
export const MIN_MONTHS = 6; // fewer months than this say nothing
const MIN_SIDE = 2; // two things are set side by side only when each has this many months
const MOST = 3; // how many people, jobs or homes are set side by side

/** What's set beside the months: its words, how many months, and how many of them were good and hard. */
export type Side = [label: string, months: number, good: number, hard: number];
export type Kind = 'good' | 'hard' | '';
export type Well = { months: [month: string, mood: number, days: number, kind: Kind][]; sides: { what: string; sides: Side[] }[] };

/** A mood as a number: the number it is, or Daylio's word for it. Null for a word I don't know. */
function moodNumber(mood: string): number | null {
  const text = mood.trim().replace(/,/g, '.');
  if (/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(text)) return Number(text);
  return WORDS[casefold(text)] ?? null;
}

/** company → [first month, last month] from LinkedIn's lines ("Started as Designer at Studio Kran", "Left Studio Kran"). */
function jobs(work: FileLife['work']): Map<string, [string, string]> {
  const spans = new Map<string, [string, string]>();
  for (const month of [...work.keys()].sort()) {
    for (const [, text] of work.get(month) ?? []) {
      if (text.startsWith('Left ')) {
        const company = text.slice(5);
        spans.set(company, [spans.get(company)?.[0] ?? month, month]);
      } else if (text.startsWith('Started') && text.includes(' at ')) {
        const company = text.slice(text.indexOf(' at ') + 4);
        if (!spans.has(company)) spans.set(company, [month, '9999-12']);
      }
    }
  }
  return spans;
}

/** month → the average a day (whole, rounded down), for the months with enough days. */
function averages(byMonth: Map<string, Counter>, months: string[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const month of months) {
    const days = byMonth.get(month);
    if (!days || days.size < MIN_DAYS) continue;
    let sum = 0;
    for (const n of days.values()) sum += n;
    out.set(month, Math.floor(sum / days.size));
  }
  return out;
}

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** A list for each name, in the order the names first came up. */
function gather(months: string[], nameOf: (month: string) => string | null | undefined): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const month of months) {
    const name = nameOf(month);
    if (!name) continue;
    const some = out.get(name);
    if (some) some.push(month);
    else out.set(name, [month]);
  }
  return out;
}

/** The names with the most months first, `MOST` at most; a tie keeps the order they came up in. */
const most = (groups: Map<string, string[]>) => [...groups].sort((a, b) => b[1].length - a[1].length).slice(0, MOST);

/**
 * My months with their average mood and whether they were good or hard, and what they're set beside (well.py: well).
 * Null when the mood diary has fewer than 6 months. `files` is what the downloads say; `life` gives the trips and homes.
 */
export function well(files: Pick<FileLife, 'moods' | 'sleep' | 'steps' | 'talk' | 'work'>, life: Pick<Life, 'trips' | 'homes'>): Well | null {
  const months = new Map<string, [number, number]>();
  for (const [month, days] of files.moods) {
    const numbers = days.map(([, mood]) => moodNumber(mood)).filter((n): n is number => n !== null);
    if (numbers.length >= MIN_DAYS) months.set(month, [numbers.reduce((sum, n) => sum + n, 0) / numbers.length, numbers.length]);
  }
  if (months.size < MIN_MONTHS) return null;
  const mood = (month: string) => (months.get(month) as [number, number])[0];
  const order = [...months.keys()].sort((a, b) => mood(a) - mood(b) || byText(a, b));
  const third = Math.floor(order.length / 3);
  const hard = new Set(order.slice(0, third));
  const good = new Set(third ? order.slice(-third) : []);
  const each = [...months.keys()].sort();

  const sides: Well['sides'] = [];
  /** One comparison, when at least two of its groups have enough months. */
  const beside = (what: string, groups: [string, string[]][]) => {
    const enough = groups.filter(([, some]) => some.length >= MIN_SIDE);
    if (enough.length < 2) return;
    sides.push({
      what,
      sides: enough.map(([label, some]): Side => [label, some.length, some.filter((m) => good.has(m)).length, some.filter((m) => hard.has(m)).length]),
    });
  };

  const away = each.filter((month) => life.trips.some((trip) => trip.start.slice(0, 7) <= month && month <= trip.end.slice(0, 7)));
  beside('Trips', [['Months with a trip', away], ['Months without one', each.filter((month) => !away.includes(month))]]);

  for (const [what, byMonth, more, less] of [
    ['Sleep', files.sleep, 'Months I slept more', 'Months I slept less'],
    ['Steps', files.steps, 'Months I walked more', 'Months I walked less'],
  ] as const) {
    const usual = averages(byMonth, each);
    const ranked = [...usual.keys()].sort((a, b) => (usual.get(a) as number) - (usual.get(b) as number) || byText(a, b));
    const half = Math.floor(ranked.length / 2);
    beside(what, [[more, ranked.slice(half).sort()], [less, ranked.slice(0, half).sort()]]);
  }

  // the person I wrote with most that month, group chats apart
  const wrote = gather(each, (month) => {
    const people = new Map([...(files.talk.get(month) ?? [])].filter(([person]) => !person.endsWith(' (group)')));
    return mostCommon(people, 1)[0]?.[0];
  });
  beside('People', most(wrote).map(([person, some]) => [`Months I wrote most with ${person}`, some]));

  const spans = jobs(files.work);
  const at = gather(each, (month) => {
    let held: string | null = null; // the job I started last
    for (const [company, [first, last]] of spans) {
      if (first <= month && month <= last && (held === null || first > (spans.get(held) as [string, string])[0])) held = company;
    }
    return held;
  });
  beside('Work', most(at).map(([company, some]) => [`Months at ${company}`, some]));

  const lived = gather(each, (month) => life.homes.get(month));
  beside('Homes', most(lived).map(([town, some]) => [`Months in ${town}`, some]));

  return {
    months: each.map((month) => [month, mood(month), (months.get(month) as [number, number])[1], good.has(month) ? 'good' : hard.has(month) ? 'hard' : '']),
    sides,
  };
}

/** "Months with a trip: 2 of 3 were good, 0 hard". */
export function line([label, count, good, hard]: Side): string {
  return `${label}: ${good} of ${count} were good, ${hard} hard`;
}

export const CLEAR_MONTHS = 5; // a side is named only with this many months
export const CLEAR_GAP = 2; // and with this many more good than hard months, or hard than good
export const NOTHING = 'Nothing stood out between my good and hard months yet.';

/** What a side's months had, in a few words: "a trip", "less walking", "my job at Studio Kran". */
function had(label: string): string {
  const fixed: Record<string, string> = {
    'Months with a trip': 'a trip',
    'Months without one': 'no trip',
    'Months I slept more': 'more sleep',
    'Months I slept less': 'less sleep',
    'Months I walked more': 'more walking',
    'Months I walked less': 'less walking',
  };
  if (fixed[label]) return fixed[label];
  if (label.startsWith('Months I wrote most with ')) return `the most messages with ${label.slice(25)}`;
  if (label.startsWith('Months at ')) return `my job at ${label.slice(10)}`;
  if (label.startsWith('Months in ')) return `my home in ${label.slice(10)}`;
  return label;
}

const listed = (parts: string[]) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);

/**
 * One or two plain sentences from the counts (well.py: plainly). Good and hard months are the same number (a third each),
 * so a side leans one way when it has more of one than the other. It's named only when that's clear: at least 5 months
 * on that side, and at least 2 more good than hard months (or hard than good) and at least a third of its months more.
 * It says what went together, never "because", and diagnoses nothing.
 */
export function plainly(sides: Well['sides']): string[] {
  const good: string[] = [];
  const hard: string[] = [];
  for (const beside of sides) {
    for (const [label, months, g, h] of beside.sides) {
      const gap = Math.abs(g - h);
      if (months < CLEAR_MONTHS || gap < CLEAR_GAP || gap * 3 < months) continue;
      (g > h ? good : hard).push(had(label));
    }
  }
  const out: string[] = [];
  if (good.length) out.push(`My good months more often had ${listed(good)}.`);
  if (hard.length) out.push(`My hard months more often had ${listed(hard)}.`);
  return out.length ? out : [NOTHING];
}
