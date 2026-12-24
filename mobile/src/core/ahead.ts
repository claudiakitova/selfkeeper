// My year ahead: what I'll probably do next year, who I'll still be writing to, and when round numbers come, guessed
// from my own past by plain rules. Every guess carries how often the same guess would have been right: it goes back to
// earlier months of my life, guesses as far ahead as now, knowing only what came before, and counts. A guess that was
// seldom right is not shown. It knows my habits, not why I have them, and it never guesses about health, moods or money.
//
// I can keep the guesses: they are closed as they are (mine.ts), and when newer data comes in, the page says which came
// true. People I marked gone or quiet are never in them.
//
// Phone only: it reads what I kept on the phone, so there is no Python twin.

import { addDays, dayNumber, MONTH_NAMES, thousands } from './dates.ts';
import type { Life } from './life.ts';
import { mineKey, said, saidUnder, withMine, type Mine } from './mine.ts';
import { chatsEnd, shortName } from './person.ts';
import type { FileLife } from './readers.ts';
import { speaksToday } from './thisday.ts';

/** What is counted, and how a sentence calls it. */
export const COUNTED = {
  sent: 'messages',
  photos: 'photos',
  stories: 'stories',
  posts: 'posts',
  comments: 'comments',
  asked: 'chats with AI',
  steps: 'steps a day',
} as const;
export type What = keyof typeof COUNTED;
export type Fair = { right: number; of: number };
type Told = { score: Fair };
/** `at` is a month ("2027-01") or a year ("2027"). */
export type Guess = Told &
  (
    | { kind: 'least'; what: What; at: string; n: number }
    | { kind: 'than'; what: What; at: string; more: boolean; before: number }
    | { kind: 'year'; what: What; at: string; n: number; past: number }
    | { kind: 'first'; at: string; who: string[] }
    | { kind: 'two'; at: string; who: string[] }
    | { kind: 'back'; at: string }
    | { kind: 'round'; at: string; n: number; who: string | null }
    /** New Year's Eve and January 1 together; `at` is January 1. How many people hear from me, or one who will. */
    | { kind: 'eve'; at: string; n: number }
    | { kind: 'eveWith'; at: string; who: string[] }
  );
/** Someone I write with now, and the chance that we still write at the end of the year. `like` is what it rests on: how
 * often it was so with people I had written with in as many months. */
export type Stays = { name: string; chance: number; like?: Fair };
export type Ahead = {
  /** "2027" */
  year: string;
  /** the month the month guesses are about: January, or the next one once the year has begun */
  month: string;
  /** the last whole month of my chats, which the guesses start from; null without chats */
  from: string | null;
  guesses: Guess[];
  /** `all`: how often anyone I wrote with was still there that much later. `monthly`: the chance of someone I write with
   * every month. Guesses kept before Dec 24, 2026 have neither. */
  stay: { people: Stays[]; score: Fair; all?: Fair; monthly?: number } | null;
};
type FilesRead = Pick<FileLife, 'sent' | 'steps' | 'replies'>;
type LifeRead = Pick<Life, 'months' | 'people'>;
type Values = { from: number; list: (number | null)[] };

const LEAST_TRIES = 12; // fewer tries than this say nothing
const SHOWN = 0.6; // a guess right less often than this isn't shown
const HOLDS = 0.75; // "at least" takes the highest number that held this often
const FAR = 30; // months: further ahead than this from where my data ends, there is no guessing
const YEARS = 3; // a guess about a day that comes once a year needs this many years to have been tried on
const STEP_DAYS = 20; // a month counts for steps with this many days

const ord = (month: string): number => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
const monthOf = (n: number): string => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
const sum = (list: readonly number[]): number => list.reduce((all, n) => all + n, 0);
const hundredths = (n: number): number => Math.round(n * 100) / 100;
const right = (tries: boolean[]): Fair => ({ right: tries.filter(Boolean).length, of: tries.length });
export const holds = ({ right: r, of }: Fair, least = SHOWN): boolean => of >= LEAST_TRIES && r / of >= least;

function median(list: number[]): number {
  const sorted = [...list].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
}

/** A number a person would say: 137 → 125, 1,357 → 1,250. Never above the number. */
export function plainNumber(x: number): number {
  for (const step of [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000]) if (x < step * 12) return Math.floor(x / step) * step;
  return Math.floor(x / 5000) * 5000;
}

/** The year the page is about: the next one from July on, this one before that. */
export const yearAhead = (today: string): string => String(Number(today.slice(0, 4)) + (Number(today.slice(5, 7)) >= 7 ? 1 : 0));
/** The month the month guesses are about. */
export const monthAhead = (today: string): string => monthOf(Math.max(ord(`${yearAhead(today)}-01`), ord(today.slice(0, 7)) + 1));

// ---------- my months as numbers ----------

/** The last month of my chats that is whole: the month my copies end in counts from its 28th day. One service may reach
 * further than the rest (a few letters after my chats end), so up to three last months with hardly anything in them,
 * next to the six before, are not taken as whole either. */
function wholeMonth({ people, months }: LifeRead, today: string): number | null {
  const end = chatsEnd(people);
  if (!end) return null;
  const last = end > today ? today : end;
  let month = ord(last.slice(0, 7)) - (Number(last.slice(8, 10)) >= 28 ? 0 : 1);
  const wrote = (m: number) => sum((months.get(monthOf(m))?.talk ?? []).map(([, n]) => n));
  for (let i = 0; i < 3; i += 1, month -= 1) {
    const usual = median([1, 2, 3, 4, 5, 6].map((back) => wrote(month - back)));
    if (usual < 20 || wrote(month) >= usual / 4) break;
  }
  return month;
}

/** One kind, a number a month from its first month to its last whole one. A month without steps is not known; a month
 * without a post is none. */
function valuesOf(life: LifeRead, files: FilesRead, what: What, chats: number | null, today: string): Values | null {
  const found = new Map<number, number>();
  if (what === 'sent') for (const [month, n] of files.sent) found.set(ord(month), n);
  else if (what === 'steps') {
    for (const [month, days] of files.steps) {
      const walked = [...days.values()].filter((n) => n > 0);
      if (walked.length >= STEP_DAYS) found.set(ord(month), sum(walked) / walked.length);
    }
  } else for (const [month, view] of life.months) {
    const n = what === 'photos' ? view.photos : view[what].length;
    if (n) found.set(ord(month), n);
  }
  const now = ord(today.slice(0, 7));
  const months = [...found.keys()].filter((m) => m < now);
  if (!months.length) return null;
  const from = Math.min(...months);
  // the phone's own photos go up to today, so a month that is over is whole, whether or not a photo came after it
  const own = what === 'photos' && [...life.months.values()].some(({ photoIds }) => photoIds?.length);
  // the last month of a file is seldom whole, except steps, which count their days
  const until = what === 'sent' && chats !== null ? Math.min(chats, now - 1) : own ? now - 1 : Math.max(...months) - (what === 'steps' || Math.max(...found.keys()) >= now ? 0 : 1);
  if (until < from) return null;
  return { from, list: Array.from({ length: until - from + 1 }, (_, i) => found.get(from + i) ?? (what === 'steps' ? null : 0)) };
}

/** The last `n` numbers up to `i`, or null when one isn't known. */
function lately(list: (number | null)[], i: number, n: number): number[] | null {
  if (i - n + 1 < 0) return null;
  const part = list.slice(i - n + 1, i + 1);
  return part.every((x) => x !== null) ? (part as number[]) : null;
}

/** "At least so many in January": the highest share of my usual month that held often enough. */
function least({ from, list }: Values, what: What, at: string): Guess | null {
  const ahead = ord(at) - (from + list.length - 1);
  const now = lately(list, list.length - 1, 12);
  if (!now || ahead < 1 || ahead > FAR) return null;
  for (const share of [0.9, 0.8, 0.7, 0.6, 0.5]) {
    const tries: boolean[] = [];
    for (let i = 11; i + ahead < list.length; i += 1) {
      const then = lately(list, i, 12);
      const was = list[i + ahead];
      const says = then ? plainNumber(median(then) * share) : 0;
      if (says >= 1 && was !== null) tries.push(was >= says);
    }
    const n = plainNumber(median(now) * share);
    const score = right(tries);
    if (n >= 3 && holds(score, HOLDS)) return { kind: 'least', what, at, n, score };
  }
  return null;
}

/** More or fewer than in the same month a year before, by my last three months. */
function than({ from, list }: Values, what: What, at: string): Guess | null {
  const ahead = ord(at) - (from + list.length - 1);
  if (ahead < 1 || ahead > 12) return null; // the year before has to be known already
  const says = (i: number): boolean | null => {
    const last = lately(list, i, 3);
    const before = list[i + ahead - 12];
    return last && before !== null && before !== undefined ? sum(last) / 3 > before : null;
  };
  const tries: boolean[] = [];
  for (let i = 2; i + ahead < list.length; i += 1) {
    const guess = says(i);
    const before = list[i + ahead - 12];
    const was = list[i + ahead];
    if (guess !== null && before !== null && was !== null && was !== before) tries.push(guess === was > before!);
  }
  const more = says(list.length - 1);
  const before = list[list.length - 1 + ahead - 12];
  const score = right(tries);
  return more !== null && before && before >= 5 && holds(score) ? { kind: 'than', what, at, more, before: Math.round(before), score } : null;
}

/** "At least so many in all of 2027", from my last twelve months. */
function inYear({ from, list }: Values, what: What, year: string): Guess | null {
  const start = ord(`${year}-01`) - (from + list.length - 1); // may be behind me: the part of the year I know counts too
  const now = lately(list, list.length - 1, 12);
  if (what === 'steps' || !now || start > FAR || start < -10) return null;
  for (const share of [1.1, 1, 0.9, 0.8, 0.7, 0.6, 0.5]) {
    const tries: boolean[] = [];
    for (let i = 11; i + start + 11 < list.length; i += 1) {
      const says = plainNumber(sum(lately(list, i, 12) ?? [0]) * share);
      const was = lately(list, i + start + 11, 12);
      if (says >= 1 && was) tries.push(sum(was) >= says);
    }
    const n = plainNumber(sum(now) * share);
    const score = right(tries);
    if (n >= 5 && holds(score, HOLDS)) return { kind: 'year', what, at: year, n, past: sum(now), score };
  }
  return null;
}

/** The month a round number comes, at the pace of my last six months. Right within two months counts as right. */
function round({ from, list }: Values, who: string | null, today: string, year: string): Guess | null {
  const known = list.map((n) => n ?? 0);
  const total: number[] = [];
  known.forEach((n, i) => total.push(n + (total[i - 1] ?? 0)));
  const last = known.length - 1;
  const pace = (i: number) => Math.max(sum(known.slice(Math.max(0, i - 5), i + 1)) / Math.min(6, i + 1), 0.1);
  const next = (i: number, size: number) => (Math.floor(total[i] / size) + 1) * size;
  const sizes = [100000, 50000, 25000, 10000, 5000, 2500, 1000, 500];
  for (const size of sizes) {
    const n = next(last, size);
    const far = (n - total[last]) / pace(last);
    const at = monthOf(from + last + Math.max(1, Math.round(far)));
    if (far > FAR || at <= today.slice(0, 7) || at.slice(0, 4) > year) continue;
    const tries: boolean[] = [];
    for (let i = 5; i < last; i += 1) {
      for (const each of sizes) {
        const to = next(i, each);
        const months = (to - total[i]) / pace(i);
        if (months < far / 2 || months > far * 1.5) continue;
        const hit = total[last] >= to ? total.findIndex((t) => t >= to) - i : null;
        if (hit !== null) tries.push(Math.abs(hit - Math.round(months)) <= 2);
        else if (last - i > months + 2) tries.push(false);
      }
    }
    const score = right(tries);
    if (holds(score, 0.55)) return { kind: 'round', at, n, who, score };
  }
  return null;
}

// ---------- my people ----------

type Talk = { from: number; months: ReadonlyMap<string, number>[] };

/** Who I wrote with one to one, month by month, up to the last whole month. */
function talkOf(life: LifeRead, until: number): Talk | null {
  const oneToOne = new Set(life.people.filter((p) => !p.group && !p.name.startsWith('an unknown ')).map((p) => p.name));
  const from = Math.min(...[...life.months].filter(([, view]) => view.talk.length).map(([month]) => ord(month)));
  if (!Number.isFinite(from) || until < from) return null;
  return {
    from,
    months: Array.from({ length: until - from + 1 }, (_, i) => new Map((life.months.get(monthOf(from + i))?.talk ?? []).filter(([name]) => oneToOne.has(name)))),
  };
}

const leading = (counts: ReadonlyMap<string, number>, n: number): string[] =>
  [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n).map(([name]) => name);

function together(months: ReadonlyMap<string, number>[]): Map<string, number> {
  const all = new Map<string, number>();
  for (const month of months) for (const [name, n] of month) all.set(name, (all.get(name) ?? 0) + n);
  return all;
}

/** Who I'll write with most: by my last three months. */
function most({ from, months }: Talk, at: string, speaks: (name: string) => boolean): Guess[] {
  const last = months.length - 1;
  const ahead = ord(at) - (from + last);
  if (ahead < 1 || ahead > FAR) return [];
  const first: boolean[] = [];
  const two: boolean[] = [];
  const back: boolean[] = [];
  for (let i = 5; i + ahead <= last; i += 1) {
    const now = leading(together(months.slice(i - 2, i + 1)), 3);
    const then = leading(months[i + ahead], 3);
    if (now.length && then.length) first.push(then.slice(0, 2).includes(now[0]));
    if (now.length === 3 && then.length === 3) two.push(now.filter((name) => then.includes(name)).length >= 2);
    if (i >= 11) back.push(returned(months, i + ahead));
  }
  const out: Guess[] = [];
  const who = leading(together(months.slice(-3)), 3);
  if (who.length > 1 && speaks(who[0]) && holds(right(first))) out.push({ kind: 'first', at, who: [who[0]], score: right(first) });
  if (who.length === 3 && who.every(speaks) && holds(right(two))) out.push({ kind: 'two', at, who, score: right(two) });
  if (holds(right(back))) out.push({ kind: 'back', at, score: right(back) });
  return out;
}

/** Whether someone I hadn't written with for six months was there again. */
function returned(months: ReadonlyMap<string, number>[], i: number): boolean {
  for (const name of months[i].keys()) {
    if (months.slice(Math.max(0, i - 6), i).some((month) => month.has(name))) continue;
    if (months.slice(0, Math.max(0, i - 6)).some((month) => month.has(name))) return true;
  }
  return false;
}

/** The chance, for everyone I wrote with in the last three months, that we write in the last three months of the year:
 * how often it was so with people I had written with in as many of the twelve months before. */
function staying({ from, months }: Talk, year: string, speaks: (name: string) => boolean): Ahead['stay'] {
  const last = months.length - 1;
  const ahead = ord(`${year}-12`) - (from + last);
  if (ahead < 3 || ahead > FAR) return null;
  const now = (i: number): [string, number][] =>
    [...together(months.slice(Math.max(0, i - 2), i + 1)).keys()].map((name) => [name, months.slice(Math.max(0, i - 11), i + 1).filter((month) => month.has(name)).length]);
  const step = (often: number) => (often >= 11 ? 4 : often >= 8 ? 3 : often >= 5 ? 2 : often >= 3 ? 1 : 0);
  const yes = [0, 0, 0, 0, 0];
  const of = [0, 0, 0, 0, 0];
  // a little of everyone's chance is in each step's, so that a few people don't make it certain
  const chance = (often: number) => {
    const all = (sum(yes) + 1) / (sum(of) + 2);
    const s = step(often);
    return Math.min(0.97, Math.max(0.03, (yes[s] + 3 * all) / (of[s] + 3)));
  };
  const tries: boolean[] = [];
  const wrote = (name: string, i: number) => months.slice(i - 2, i + 1).some((month) => month.has(name));
  for (let i = 11; i <= last; i += 1) {
    const learned = i - ahead; // what was said then is known by now
    if (learned >= 11) for (const [name, often] of now(learned)) {
      of[step(often)] += 1;
      if (wrote(name, i)) yes[step(often)] += 1;
    }
    if (i + ahead <= last && sum(of) >= LEAST_TRIES) for (const [name, often] of now(i)) tries.push(chance(often) > 0.5 === wrote(name, i + ahead));
  }
  const score = right(tries);
  if (sum(of) < LEAST_TRIES || !holds(score)) return null;
  const all = together(months.slice(-12));
  const people = now(last)
    .filter(([name]) => speaks(name))
    .map(([name, often]) => ({ name, chance: hundredths(chance(often)), like: { right: yes[step(often)], of: of[step(often)] } }))
    .sort((a, b) => b.chance - a.chance || (all.get(b.name) ?? 0) - (all.get(a.name) ?? 0));
  return people.length ? { people, score, all: { right: sum(yes), of: sum(of) }, monthly: hundredths(chance(12)) } : null;
}

// ---------- New Year ----------

/** Who I answered on New Year's Eve or January 1, for every New Year my answers cover, by the year that began. */
function newYears(files: FilesRead, today: string): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>();
  let first = '';
  let last = '';
  for (const [day, person] of files.replies) {
    if (day >= today) continue;
    if (!first || day < first) first = day;
    if (day > last) last = day;
    const eve = day.endsWith('-12-31');
    if (!eve && !day.endsWith('-01-01')) continue;
    const year = eve ? String(Number(day.slice(0, 4)) + 1) : day.slice(0, 4);
    const people = found.get(year);
    if (people) people.add(person);
    else found.set(year, new Set([person]));
  }
  // a New Year without an answer counts too, when my chats were there before and after it
  for (let y = Number(first.slice(0, 4)) + 1; first && `${y}-01-02` <= last; y += 1) if (!found.has(String(y))) found.set(String(y), new Set());
  return new Map([...found].filter(([year]) => first < `${Number(year) - 1}-12-31` && last > `${year}-01-01`).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
}

/** New Year's Eve and January 1: at least how many people hear from me, and the one I answered most in the half year before. */
function newYear(files: FilesRead, today: string, speaks: (name: string) => boolean): Guess[] {
  const at = `${Number(today.slice(0, 4)) + 1}-01-01`;
  const years = [...newYears(files, today)];
  const says = (before: number[]) => Math.max(1, Math.floor(median(before.slice(-3)) * 0.7));
  // as long before each New Year as my answers end before this one, so that the past was no easier to guess
  const last = files.replies.reduce((end, [day]) => (day < today && day > end ? day : end), '');
  if (!last) return [];
  const gap = Math.max(1, dayNumber(at) - dayNumber(last));
  const mostly = (day: string): string | null => {
    const until = addDays(day, -gap);
    const since = addDays(until, -180);
    const counts = new Map<string, number>();
    for (const [d, person] of files.replies) if (d > since && d <= until && !d.endsWith('-12-31')) counts.set(person, (counts.get(person) ?? 0) + 1);
    return leading(counts, 1)[0] ?? null;
  };
  const sizes = years.map(([, people]) => people.size);
  const many = right(sizes.slice(1).map((n, i) => n >= says(sizes.slice(0, i + 1))));
  const withThem = right(years.flatMap(([year, people]) => {
    const who = mostly(`${year}-01-01`);
    return who ? [people.has(who)] : [];
  }));
  const good = ({ right: r, of }: Fair) => of >= YEARS && r / of >= SHOWN;
  const out: Guess[] = [];
  const who = mostly(at);
  if (who && speaks(who) && good(withThem)) out.push({ kind: 'eveWith', at, who: [who], score: withThem });
  if (sizes.length && says(sizes) >= 2 && good(many)) out.push({ kind: 'eve', at, n: says(sizes), score: many });
  return out;
}

// ---------- all of it ----------

/** My year ahead, guessed from my data as it is today. */
export function lookAhead(life: LifeRead, files: FilesRead, mine: Mine, today: string): Ahead {
  const year = yearAhead(today);
  const month = monthAhead(today);
  const chats = wholeMonth(life, today);
  const speaks = (name: string) => speaksToday(mine, name);
  const guesses: Guess[] = [];
  if (year > today.slice(0, 4) && chats !== null && ord(`${year}-01`) - chats <= 12) guesses.push(...newYear(files, today, speaks));
  const talk = chats === null ? null : talkOf(life, chats);
  if (talk) {
    guesses.push(...most(talk, month, speaks));
    for (const name of leading(together(talk.months.slice(-12)), 3).filter(speaks)) {
      const guess = round({ from: talk.from, list: talk.months.map((m) => m.get(name) ?? 0) }, name, today, year);
      if (guess) guesses.push(guess);
    }
  }
  for (const what of Object.keys(COUNTED) as What[]) {
    const values = valuesOf(life, files, what, chats, today);
    if (!values) continue;
    const found = [least(values, what, month), than(values, what, month), inYear(values, what, year), what === 'sent' || what === 'photos' ? round(values, null, today, year) : null];
    // two round numbers without a name would read the same: a photo's is said with its word
    found.forEach((guess) => guess && guesses.push(guess.kind === 'round' && what === 'photos' ? { ...guess, who: PHOTOS } : guess));
  }
  return { year, month, from: chats === null ? null : monthOf(chats), guesses, stay: talk ? staying(talk, year, speaks) : null };
}

/** Whether a guess is about one month and nothing else. */
export const monthly = (guess: Guess): boolean => guess.kind === 'first' || guess.kind === 'two' || guess.kind === 'back' || guess.kind === 'least' || guess.kind === 'than';

/** The guesses about one month still to come, from my data as it is today. */
export function lookAtMonth(life: LifeRead, files: FilesRead, mine: Mine, today: string, month: string): Ahead {
  const chats = wholeMonth(life, today);
  const talk = chats === null ? null : talkOf(life, chats);
  const guesses = talk ? most(talk, month, (name) => speaksToday(mine, name)) : [];
  for (const what of Object.keys(COUNTED) as What[]) {
    const values = valuesOf(life, files, what, chats, today);
    if (values) for (const guess of [least(values, what, month), than(values, what, month)]) if (guess) guesses.push(guess);
  }
  return { year: month.slice(0, 4), month, from: chats === null ? null : monthOf(chats), guesses, stay: null };
}

/** Stands where a round number of photos would name a person. No name has a line break in it. */
export const PHOTOS = '\nphotos';

/** How many guesses there are, the people's as one each. */
export const howMany = (ahead: Ahead): number => ahead.guesses.length + (ahead.stay?.people.length ?? 0);

// ---------- kept, and what came true ----------

export type Kept = Ahead & { on: string };

export const keep = (mine: Mine, ahead: Ahead, today: string): Mine => withMine(mine, mineKey.ahead(ahead.year), keptWords(ahead, today));
/** What is kept under mineKey.ahead: the guesses as they are, and the day. */
export const keptWords = (ahead: Ahead, today: string): string => JSON.stringify({ ...ahead, on: today });

/** The guesses I kept for a year, or null. Without anyone I marked gone or quiet since. */
export function keptFor(mine: Mine, year: string): Kept | null {
  const words = said(mine, mineKey.ahead(year));
  if (!words) return null;
  try {
    const kept = JSON.parse(words) as Kept;
    if (kept.year !== year || !Array.isArray(kept.guesses) || typeof kept.on !== 'string') return null;
    const speaks = (name: string) => name === PHOTOS || speaksToday(mine, name);
    const named = (guess: Guess) => (guess.kind === 'first' || guess.kind === 'two' || guess.kind === 'eveWith' ? guess.who : guess.kind === 'round' && guess.who ? [guess.who] : []);
    return {
      ...kept,
      guesses: kept.guesses.filter((guess) => named(guess).every(speaks)),
      stay: kept.stay ? { ...kept.stay, people: kept.stay.people.filter(({ name }) => speaks(name)) } : null,
    };
  } catch {
    return null;
  }
}

/** The years to choose from, oldest first: the ones I kept guesses for, and the one ahead. */
export const yearsToShow = (mine: Mine, today: string): string[] =>
  [...new Set([...saidUnder(mine, 'ahead:').map(([year]) => year).filter((year) => keptFor(mine, year)), yearAhead(today)])].sort();

/** The year the page opens on: this year while I have guesses kept for it, else the one ahead. */
export const yearShown = (mine: Mine, today: string): string => (keptFor(mine, today.slice(0, 4)) ? today.slice(0, 4) : yearAhead(today));

/** Whether a kept guess came true, by my data now. Null while it can't be known. */
export function cameTrue(guess: Guess, life: LifeRead, files: FilesRead, today: string): boolean | null {
  const chats = wholeMonth(life, today);
  if (guess.kind === 'first' || guess.kind === 'two' || guess.kind === 'back') {
    const talk = chats === null || chats < ord(guess.at) ? null : talkOf(life, chats);
    if (!talk) return null;
    const i = ord(guess.at) - talk.from;
    if (i < 0) return null;
    if (guess.kind === 'back') return returned(talk.months, i);
    const top = leading(talk.months[i], 3);
    return guess.kind === 'first' ? top.slice(0, 2).includes(guess.who[0]) : guess.who.filter((name) => top.includes(name)).length >= 2;
  }
  if (guess.kind === 'eve' || guess.kind === 'eveWith') {
    const people = newYears(files, today).get(guess.at.slice(0, 4));
    return people ? (guess.kind === 'eve' ? people.size >= guess.n : people.has(guess.who[0])) : null;
  }
  if (guess.kind === 'round') {
    const { who } = guess;
    const talk = who && who !== PHOTOS && chats !== null ? talkOf(life, chats) : null;
    const values = who && who !== PHOTOS ? talk && { from: talk.from, list: talk.months.map((m) => m.get(who) ?? 0) } : valuesOf(life, files, who ? 'photos' : 'sent', chats, today);
    if (!values) return null;
    let total = 0;
    const hit = values.list.findIndex((n) => (total += n ?? 0) >= guess.n);
    if (hit >= 0) return Math.abs(values.from + hit - ord(guess.at)) <= 2;
    return values.from + values.list.length - 1 > ord(guess.at) + 2 ? false : null;
  }
  const values = valuesOf(life, files, guess.what, chats, today);
  if (!values) return null;
  const last = values.from + values.list.length - 1;
  if (guess.kind === 'year') {
    const start = ord(`${guess.at}-01`);
    const got = sum(values.list.filter((_, i) => values.from + i >= start && values.from + i <= start + 11).map((n) => n ?? 0));
    return got >= guess.n ? true : last >= start + 11 ? false : null;
  }
  const was = last >= ord(guess.at) ? values.list[ord(guess.at) - values.from] : null;
  if (was === null || was === undefined) return null;
  return guess.kind === 'least' ? was >= guess.n : guess.more ? was > guess.before : was < guess.before;
}

/** Whether we did still write at the end of the year. Null until my chats reach it. */
export function stayed(name: string, year: string, life: LifeRead, today: string): boolean | null {
  const chats = wholeMonth(life, today);
  if (chats === null || chats < ord(`${year}-12`)) return null;
  return ['10', '11', '12'].some((m) => life.months.get(`${year}-${m}`)?.talk.some(([other]) => other === name));
}

/** The guesses I kept for one year, and how they went: true, false, or null while nobody can know. */
export type KeptSoFar = { year: string; results: (boolean | null)[] };
/** How the guesses I kept went: for the newest year with something to say, else for the newest one. Null when I kept none. */
export function keptSoFar(mine: Mine, life: LifeRead, files: FilesRead, today: string): KeptSoFar | null {
  const all = saidUnder(mine, 'ahead:').map(([year]) => keptFor(mine, year)).filter((kept) => kept !== null).sort((a, b) => (a.year < b.year ? 1 : -1))
    .map((kept) => ({ year: kept.year, results: [...kept.guesses.map((guess) => cameTrue(guess, life, files, today)), ...(kept.stay?.people ?? []).map(({ name }) => stayed(name, kept.year, life, today))] }));
  return all.find(({ results }) => results.some((r) => r !== null)) ?? all[0] ?? null;
}

/** What there is to say today about what comes next (asked.ts): the year's guesses I kept, without what is over by now, and
 * new ones about the next month when the kept ones are about an earlier one. In March nothing is told about January. */
export function aheadNow(life: LifeRead, files: FilesRead, mine: Mine, today: string): Ahead {
  const kept = keptFor(mine, yearShown(mine, today));
  if (!kept) return lookAhead(life, files, mine, today);
  const now = today.slice(0, 7);
  const month = kept.month > now ? kept.month : monthOf(ord(now) + 1);
  const open = kept.guesses.filter((guess) => guess.at >= today.slice(0, guess.at.length) && !(guess.kind === 'round' && cameTrue(guess, life, files, today) !== null));
  return { ...kept, month, guesses: month === kept.month ? open : [...open, ...lookAtMonth(life, files, mine, today, month).guesses] };
}

// ---------- in words ----------

const monthName = (at: string) => MONTH_NAMES[Number(at.slice(5, 7)) - 1];
const VERB: Record<What, string> = { sent: 'write', photos: 'take', stories: 'post', posts: 'write', comments: 'leave', asked: 'start', steps: 'walk' };

/** The large word of a guess: a number, a name, "More". */
export function bigWords(guess: Guess, people: Life['people']): string {
  if (guess.kind === 'least' || guess.kind === 'year' || guess.kind === 'eve') return `${thousands(guess.n)}+`;
  if (guess.kind === 'than') return guess.more ? 'More' : 'Fewer';
  if (guess.kind === 'back') return 'A comeback';
  if (guess.kind === 'round') return thousands(guess.n);
  const names = guess.who.map((name) => called(name, people));
  return names.join(', ');
}

/** What a person is called on the page: the first name, or the whole one when two share it. */
export const called = (name: string, people: Life['people']): string => shortName({ name, group: false }, people);

/** The guess as a sentence. */
export function guessWords(guess: Guess, people: Life['people']): string {
  switch (guess.kind) {
    case 'least':
      return `I'll ${VERB[guess.what]} at least ${thousands(guess.n)} ${COUNTED[guess.what]} in ${monthName(guess.at)}.`;
    case 'than':
      return `I'll ${VERB[guess.what]} ${guess.more ? 'more' : 'fewer'} ${COUNTED[guess.what]} than in ${monthName(guess.at)} ${Number(guess.at.slice(0, 4)) - 1}, when it was ${thousands(guess.before)}.`;
    case 'year':
      return `I'll ${VERB[guess.what]} at least ${thousands(guess.n)} ${COUNTED[guess.what]} in ${guess.at}.`;
    case 'first':
      return `In ${monthName(guess.at)}, ${called(guess.who[0], people)} will be first or second among the people I write with.`;
    case 'two':
      return `In ${monthName(guess.at)}, at least two of them will be in my top three people.`;
    case 'back':
      return `In ${monthName(guess.at)}, someone I haven't written with for half a year will be back.`;
    case 'eve':
      return `At least ${guess.n} people will hear from me on New Year's Eve or January 1.`;
    case 'eveWith':
      return `${called(guess.who[0], people)} will hear from me on New Year's Eve or January 1.`;
    case 'round':
      return guess.who === PHOTOS ? `My ${thousands(guess.n)}th photo.` : guess.who ? `The ${thousands(guess.n)}th message between ${called(guess.who, people)} and me.` : `The ${thousands(guess.n)}th message I've written.`;
  }
}

/** "Around June" */
export const aroundWords = (at: string, year: string): string => `Around ${monthName(at)}${at.startsWith(year) ? '' : ` ${at.slice(0, 4)}`}`;

/** Out of ten, for the dots and the words beside them. */
export const outOfTen = ({ right: r, of }: Fair): number => Math.round((r / of) * 10);
export const fairWords = (score: Fair, yearly = false): string =>
  yearly ? `Right in ${score.right} of my last ${score.of} years` : outOfTen(score) === 10 ? 'Right nearly every time' : `Right about ${outOfTen(score)} times in 10`;

/** What a chance about someone rests on. "Right 9 times in 10" would say little here: when nearly everyone stays, a yes to
 * everyone is right as often. This says how it went with the people the chance was counted from. */
export function likeWords(like?: Fair): string {
  if (!like?.of) return '';
  const n = outOfTen(like);
  const often = like.of < LEAST_TRIES ? `stayed ${like.right} of ${like.of} times` : n === 10 ? 'stayed nearly every time' : n === 0 ? 'hardly ever stayed' : `stayed about ${n} ${n === 1 ? 'time' : 'times'} in 10`;
  return `people I wrote with this often ${often}`;
}
/** The same for all of them: how many of the people I wrote with were still there that much later. */
export function stayedWords(all?: Fair): string {
  if (!all?.of) return '';
  const n = outOfTen(all);
  return `${n === 10 ? 'nearly everyone' : n === 0 ? 'hardly anyone' : `about ${n} in 10 people`} stayed that long`;
}
/** What a low number on the list means, and what moves it: the number of the ones I write with every month. */
export function lowWords({ people, monthly = 0 }: NonNullable<Ahead['stay']>): string | null {
  const low = Math.min(...people.map(({ chance }) => chance));
  if (low >= 0.65) return null;
  const every = monthly >= low + 0.1 ? ` People I write with every month are at ${Math.round(monthly * 100)}%.` : '';
  return `A low number means we write less often, not that someone matters less.${every}`;
}
/** What the guesses need, for a life that is too short here (counted Dec 23, 2026, on a made-up life cut to its last
 * years and on invented people: from about 25 months, with regular photos too). */
export const NEEDED = 'A little over two years of photos, chats or steps are usually enough for the first guesses, and three to four years of chats for who I’ll still be writing to.';

/** What a chance means, said gently: it is about a habit, never about how much someone matters. */
export const chanceWords = (chance: number): string => (chance >= 0.9 ? 'almost surely' : chance >= 0.65 ? 'likely' : chance >= 0.4 ? 'could go either way' : 'if one of us writes first');

/** How the kept guesses went so far: "3 of 5 came true so far." */
export function soFar(results: (boolean | null)[]): string {
  const known = results.filter((r) => r !== null);
  if (!known.length) return 'None of them can be checked yet.';
  return `${known.filter(Boolean).length} of ${known.length} came true so far.`;
}

/** The day the page guesses from: today. The made-up life ended a while ago, so hers is the day after its last chat. */
export function guessingDay(today: string, sample: boolean, people: Life['people']): string {
  const end = sample ? chatsEnd(people) : '';
  return end && end < today ? `${monthOf(ord(end.slice(0, 7)) + 1)}-01` : today;
}
