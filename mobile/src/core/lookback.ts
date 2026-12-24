// What my digital self would have said about the last month and the last year that are over. It makes its guesses from my
// life as it was on the day before each began, with nothing later to look at, and they are held against what came. So on
// the first evening, with nothing kept yet, I already see whether they are worth anything.
//
// People are counted and not named: someone who is gone from my chats may be gone for a reason that hurts, and on the first
// evening nobody is marked yet. The same for a guess about a person that went wrong. A time I handle with care is passed
// over, and so is a month that may have been a hard one.
//
// Phone only, like ahead.ts.

import { aroundWords, guessWords, lookAhead, lookAtMonth, monthly, outcome, PHOTOS, stayed, type Ends, type Guess } from './ahead.ts';
import { joined, MONTH_NAMES, monthTitle, thousands, when } from './dates.ts';
import type { Life } from './life.ts';
import type { Mine } from './mine.ts';
import type { FileLife } from './readers.ts';
import { hardMonth } from './surprise.ts';
import { inCare, speaksToday } from './thisday.ts';

export type Looked = { guess: Guess; was: boolean; told: string | null };
/** `about` is a month ("2026-11") or a year ("2025"), and `from` the last day it knew of. */
export type Part = { about: string; from: string; guesses: Looked[] };
export type LookedBack = {
  parts: Part[];
  /** the people I wrote with before that year: how many it expected to still be there at the end of it, and how many were */
  people: { year: string; of: number; expected: number; stayed: number } | null;
};
type LifeRead = Pick<Life, 'months' | 'people'>;
type FilesRead = Pick<FileLife, 'sent' | 'steps' | 'replies' | 'moods'>;

const LEAST = 3; // fewer results than this say nothing
const BACK = 3; // months or years: longer ago than this it says little about its guesses now

const monthOf = (n: number): string => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
const lastDay = (month: string): string => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);

/** My life as it was at the end of a month, looked at on the first day of the next one: on its last day a month isn't over
 * yet, and the guesses would leave it out. */
export function asOf(life: LifeRead, files: FilesRead, ends: Ends, month: string): { life: LifeRead; files: FilesRead; ends: Ends; today: string } {
  const day = lastDay(month);
  const until = (one: string) => (one > day ? day : one);
  return {
    today: `${monthOf(Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)))}-01`,
    life: {
      months: new Map([...life.months].filter(([each]) => each <= month)),
      people: life.people.filter(({ first }) => first <= day).map((person) => ({ ...person, last: until(person.last) })),
    },
    files: {
      moods: files.moods,
      sent: new Map([...files.sent].filter(([each]) => each <= month)),
      steps: new Map([...files.steps].filter(([each]) => each <= month)),
      replies: files.replies.filter(([each]) => each <= day),
    },
    ends: ends && Object.assign(new Map([...ends].map(([name, end]): [string, string] => [name, until(end)])), { goOn: ends.goOn, again: ends.again }),
  };
}

/** Its guesses about the last month and the last year that are over and can be told, or null when there are too few. */
export function lookBack(life: LifeRead, files: FilesRead, mine: Mine, today: string, ends: Ends = null): LookedBack | null {
  const speaks = (name: string) => speaksToday(mine, name);
  const held = (guesses: Guess[]) => guesses.flatMap((guess): Looked[] => {
    const { was, told } = outcome(guess, life, files, today, ends, speaks);
    return was === null ? [] : [{ guess, was, told }];
  });
  const months: Part[] = [];
  const years: Part[] = [];
  const results = () => [...months, ...years].reduce((all, { guesses }) => all + guesses.length, 0);
  let people: LookedBack['people'] = null;

  const last = Number(today.slice(0, 4)) - 1;
  for (let year = last; year > last - BACK; year -= 1) {
    if (MONTH_NAMES.some((_, i) => inCare(mine, monthOf(year * 12 + i)))) continue;
    const then = asOf(life, files, ends, `${year - 1}-12`);
    const ahead = lookAhead(then.life, then.files, mine, then.today, then.ends, String(year));
    const guesses = held(ahead.guesses.filter((guess) => !monthly(guess)));
    const known = (ahead.stay?.people ?? []).flatMap(({ name, chance }) => {
      const was = stayed(name, String(year), life, today, ends);
      return was === null ? [] : [{ chance, was }];
    });
    if (known.length >= LEAST) people = { year: String(year), of: known.length, expected: Math.round(known.reduce((sum, { chance }) => sum + chance, 0)), stayed: known.filter(({ was }) => was).length };
    if (!guesses.length && !people) continue;
    years.push({ about: String(year), from: lastDay(`${year - 1}-12`), guesses });
    break;
  }

  // one month, and with few results, as when there are only photos or only steps, the ones before it too
  const now = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
  for (let back = 1; back <= BACK && (!months.length || results() < LEAST); back += 1) {
    const month = monthOf(now - back);
    if (hardMonth(life, files, mine, month)) continue;
    const then = asOf(life, files, ends, monthOf(now - back - 1));
    const guesses = held(lookAtMonth(then.life, then.files, mine, then.today, month, then.ends).guesses);
    if (guesses.length) months.push({ about: month, from: lastDay(monthOf(now - back - 1)), guesses });
  }
  return results() >= LEAST ? { parts: [...months, ...years], people } : null;
}

// ---------- in words ----------

/** How many came true, of how many, in all parts or in one. */
export function backCount(parts: Part[]): { right: number; of: number } {
  const all = parts.flatMap(({ guesses }) => guesses);
  return { right: all.filter(({ was }) => was).length, of: all.length };
}
/** "11 of 13 came true" */
export function backWords(parts: Part[]): string {
  const { right, of } = backCount(parts);
  return right === of ? `All ${of} came true` : `${right || 'None'} of ${of} came true`;
}

const titled = ({ about }: Part): string => (about.length > 4 ? monthTitle(about) : about);
/** "About November 2026, knowing nothing after Oct 31, 2026" */
export const partTitle = (part: Part): string => `About ${titled(part)}, knowing nothing after ${when(part.from)}`;
/** "November 2026 and 2025" */
export const aboutWhat = (parts: Part[]): string => joined(parts.map(titled));

/** A guess as it would have said it. One about a person that went wrong says what it was about, and not who; nor does one
 * about three people that needed only two of them, since the third may be the one who is gone. */
export function thenWords({ guess, was }: Looked, about: string, people: Life['people']): string {
  if (guess.kind === 'round') {
    const at = aroundWords(guess.at, about).replace(/^A/, 'a');
    return was || !guess.who || guess.who === PHOTOS ? `${guessWords(guess, people).replace(/\.$/, '')}, ${at}.` : `When a chat of mine would reach ${thousands(guess.n)} messages.`;
  }
  const month = MONTH_NAMES[Number(guess.at.slice(5, 7)) - 1];
  if (was) return guess.kind === 'two' ? `At least two of the three people I'd been writing with most will be in my top three in ${month} too.` : guessWords(guess, people);
  if (guess.kind === 'first') return `Who I'd write with most in ${month}.`;
  if (guess.kind === 'two') return `Which three people I'd write with most in ${month}.`;
  if (guess.kind === 'eveWith') return "Who would hear from me on New Year's Eve or January 1.";
  return guessWords(guess, people);
}

/** What it would have said about one of these times, or about both, with what came: at most three of them. */
export function saidThen({ parts }: LookedBack, people: Life['people'], about = ''): string {
  const some = parts.some((part) => part.about.startsWith(about)) ? parts.filter((part) => part.about.startsWith(about)) : parts;
  const told = some.flatMap((part) => part.guesses.map((one) => ({ one, part }))).filter(({ one }) => one.was || !('who' in one.guess && one.guess.who)).slice(0, 3);
  return `Before ${joined(some.map(titled))} began, it would have said: ${told.map(({ one, part }) => [`“${thenWords(one, part.about, people)}”`, one.told ?? (one.was ? 'It happened.' : "It didn't happen.")].join(' ')).join(' ')}`;
}

/** "I wrote with 7 people then. It expected 6 of them to still be there at the end of 2025, and it was 5." */
export function stayedThen({ people }: LookedBack): string {
  if (!people) return '';
  const { year, of, expected, stayed: there } = people;
  const many = (n: number) => (n === of ? 'all' : n || 'none');
  return `I wrote with ${of} people then. It expected ${many(expected)} of them to still be there at the end of ${year}, and ${there === expected ? 'so it was' : `it was ${many(there)}`}.`;
}
