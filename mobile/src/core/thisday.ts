// This day, every year: the page Today is for. One line for each year my life covers, for this day of the year, the
// newest first: the best thing of that exact day (my own words, then my reply in a chat, then where I was and my photos),
// or of the nearest day within three days when the exact one has nothing. Years with nothing are folded into one quiet
// line. A time I marked to handle with care is left out, and someone I marked gone or quiet is never a chat line here.
// Also the quiet day for a loss: on the dates of someone I marked gone, Today shows only them.
//
// Phone-only: it reads what I typed on the phone (core/mine.ts), so the toolkit has no twin of it.

import { inCare } from './chapters.ts';
import { addDays, count, SHORT, when } from './dates.ts';
import type { Life } from './life.ts';
import { marked, mineKey, said, saidUnder, type Mine } from './mine.ts';
import { momentsOn, type Moment, type Replied } from './moments.ts';
import { theirWords } from './people.ts';
import { names } from './person.ts';
import type { Pair } from './twin.ts';

/**
 * One memory: how long ago, one main line and a small line under it. Either words (my line that day, a note, a post, my
 * reply in a chat, a first message) or where I was with that day's photos: never both, so a picture is never read as a
 * picture of what I wrote.
 */
export type MemoryCard = {
  /** the first photo of a photos line; null on a words line */
  photoId: string | null;
  /** the kind of the line ("line", "note", "reply", "trip", "photos"...) */
  kind: string;
  /** "3 years ago", with the date when it isn't this exact day: "3 years ago · Dec 15" */
  ago: string;
  /** what the other person wrote, for my reply ("Anna wrote: Did you get home ok?"); empty otherwise */
  before: string;
  title: string;
  /** the rest of a note in my words */
  body: string;
  /** under the title: where the words come from ("my note", "my reply to Anna"), or how many photos; "Dec 15 · " first
   * when the line is from a day near this one */
  detail: string;
  /** the day it opens: "2021-12-15" */
  day: string;
  month: string;
  /** days from this day of the year (0 on this exact day) */
  shift: number;
  /** the person of a reply or a first message, or the place of photos */
  who: string;
  /** everything on the line, for a screen reader */
  label: string;
};

/** A year's line: the best thing of that day, or one quiet line for years with nothing kept near this day. */
export type YearLine =
  | { kind: 'memory'; year: string; card: MemoryCard }
  | { kind: 'nothing'; years: string[]; text: string };

/** How many days either side a year's line may reach when its own day has nothing. */
export const REACH = 3;
/** How many days back the memory that leads is worked out, so today's is never the one that led yesterday. */
const LOOK_BACK = 7;
/** How many lines Today shows before "Show all". */
export const FIRST_LINES = 8;

/** The order a day's things are told in: my own words first, then my reply in a chat, then a first message, then where
 * I was and my photos, then a calendar line or a book. */
const RANK: Record<string, number> = { line: 0, note: 1, post: 2, diary: 3, kept: 4, reply: 5, first: 6, place: 7, calendar: 8, book: 9 };

const first = (name: string) => name.trim().split(/\s+/)[0] || name;
const isLeap = (year: number) => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
const short = (day: string) => `${SHORT[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;

/** My lines about days (mineKey.day), by day: worked out once for each store. */
const dayLines = new WeakMap<Mine, Map<string, string>>();
function linesOf(mine: Mine): Map<string, string> {
  let lines = dayLines.get(mine);
  if (!lines) {
    lines = new Map(saidUnder(mine, 'day:').filter(([day]) => /^\d{4}-\d\d-\d\d$/.test(day)));
    dayLines.set(mine, lines);
  }
  return lines;
}

/** Whether someone may be a chat line on an ordinary day: not marked gone, not marked quiet. */
export function speaksToday(mine: Mine, person: string): boolean {
  return !marked(mine, mineKey.personGone(person)) && !marked(mine, mineKey.personQuiet(person));
}

/** The words that name the people I marked: their whole name and their first name, for gone and for quiet. */
type Named = { gone: string[]; quiet: string[] };
const namedOf = new WeakMap<Mine, Named>();
function markedNames(mine: Mine): Named {
  let named = namedOf.get(mine);
  if (!named) {
    named = { gone: [], quiet: [] };
    for (const [id] of saidUnder(mine, 'person:')) {
      const mark = /:(gone|quiet)$/.exec(id);
      if (!mark) continue;
      const name = id.slice(0, -mark[0].length);
      const words = [...new Set([name, first(name)])].filter((word) => [...word].length >= 2);
      named[mark[1] as 'gone' | 'quiet'].push(...words);
    }
    namedOf.set(mine, named);
  }
  return named;
}

/**
 * Whether a line may be on an ordinary day, by the people it names (the line, and for my reply what the other person
 * wrote). Someone I keep out of Today is out of it in any words, mine too: that is what I asked for. Someone who has
 * died stays in my own words (my note about him is my memory of him), but a line where someone else asks after him
 * ("Mom wrote: How is Grandpa?") is left out: it speaks of him as if he could still be reached, in words I didn't
 * write. Names are matched as whole words, so a shared first name may hide a little more, never less.
 */
export function mayMention(mine: Mine, mineWords: string, theirs = ''): boolean {
  const { gone, quiet } = markedNames(mine);
  if (!gone.length && !quiet.length) return true;
  if (quiet.some((word) => names(mineWords, word) || (theirs && names(theirs, word)))) return false;
  return !theirs || !gone.some((word) => names(theirs, word));
}

/** Whether a day falls in a year or a month I marked to handle with care: the one reader, chapters.ts. */
export { inCare };

/**
 * The best line of one day, or null when it has nothing I'd keep: my own words first, then my reply in a chat, then a
 * first message, then where I was with my photos, then a calendar line or a book. Chats with someone gone or quiet are
 * left out. `yearsAgo` and `shift` are for the words over it.
 */
export function bestOfDay(
  day: string,
  moments: Moment[],
  line: string | null,
  yearsAgo: number,
  shift: number,
  mine: Mine,
  placeOf: (id: string) => string | null | undefined,
): MemoryCard | null {
  type Pick = { rank: number; moment: Moment | null };
  let best: Pick | null = line && mayMention(mine, line) ? { rank: 0, moment: null } : null;
  let ids: string[] = [];
  let trip: Moment | null = null;
  for (const m of moments) {
    if (m.kind === 'photos') ids = m.photoIds ?? [];
    if (m.kind === 'trip') trip = m;
    if (m.kind === 'reply' && (!m.person || !speaksToday(mine, m.person))) continue;
    if (m.kind === 'first' && !speaksToday(mine, m.text.replace('First message with ', ''))) continue;
    const rank = m.kind === 'photos' || m.kind === 'trip' ? RANK.place : RANK[m.kind];
    if (rank === undefined) continue;
    if (m.kind !== 'photos' && !mayMention(mine, m.text, m.said)) continue;
    if (!best || rank < best.rank) best = { rank, moment: m };
  }
  if (!best) return null;
  const near = shift ? `${short(day)} · ` : '';
  const ago = `${count(yearsAgo, 'year')} ago${shift ? ` · ${short(day)}` : ''}`;
  const said = `${count(yearsAgo, 'year')} ago, ${when(day)}`;
  const base = { ago, day, month: day.slice(0, 7), shift, before: '', body: '', who: '', photoId: null as string | null };
  const card = (kind: string, title: string, from: string, more: Partial<MemoryCard> = {}): MemoryCard => {
    const detail = `${near}${from}`.replace(/ · $/, '');
    const spoken = more.before ? `${said}. ${more.before}. I answered: ${title}.` : `${said}. ${title}.${from ? ` ${from}.` : ''}`;
    return { ...base, kind, title, detail, label: spoken, ...more };
  };
  const m = best.moment;
  if (!m) return card('line', line as string, 'my line that day');
  switch (m.kind) {
    case 'note': {
      const cut = m.text.indexOf(': ');
      return card('note', cut > 0 ? m.text.slice(0, cut) : m.text, 'my note', { body: cut > 0 ? m.text.slice(cut + 2) : '' });
    }
    case 'post': {
      const cut = m.text.indexOf(': ');
      return card('post', m.text.slice(cut + 2), `my ${m.text.slice(0, cut)} post`);
    }
    case 'diary':
      return card('diary', 'From my diary', 'my diary'); // a diary line stays folded until the day is opened
    case 'kept':
      return card('kept', m.text, 'my Keep notes');
    case 'reply': {
      const name = first(m.person as string);
      return card('reply', m.text, `my reply to ${name}`, { before: `${name} wrote: ${m.said ?? ''}`, who: m.person as string });
    }
    case 'first':
      return card('first', m.text, 'my chats', { who: m.text.replace('First message with ', '') });
    case 'calendar':
      return card('calendar', m.text, 'my calendar');
    case 'book':
      return card('book', m.text, '');
    default: {
      // where I was: a trip's places, or the place of that day's photos, with how many photos
      const place = ids.length ? (placeOf(ids[0]) ?? null) : null;
      const photos = ids.length ? count(ids.length, 'photo') : '';
      const title = trip ? trip.text : (place ?? photos);
      const from = title === photos ? '' : photos;
      return card(ids.length ? 'photos' : 'trip', title, from, { photoId: ids[0] ?? null, who: place ?? '' });
    }
  }
}

/** The years my life covers: from its first year (or my first line about a day) to last year at the latest. */
function coveredYears(life: Life, mine: Mine, thisYear: number): number[] {
  let from = life.years.length ? Number(life.years[0].year) : Infinity;
  let to = life.years.length ? Number(life.years[life.years.length - 1].year) : -Infinity;
  for (const day of linesOf(mine).keys()) {
    const y = Number(day.slice(0, 4));
    from = Math.min(from, y);
    to = Math.max(to, y);
  }
  to = Math.min(to, thisYear - 1);
  const out: number[] = [];
  for (let y = to; y >= from; y--) out.push(y);
  return out;
}

/** "2019", "2019 and 2020", "2016 to 2019"; two years with a year between them (one I handle with care) are "2019 to
 * 2021", so the line never names the two around it as if one were missing. */
function yearsText(years: string[]): string {
  const sorted = [...years].sort();
  if (sorted.length === 1) return sorted[0];
  if (sorted.length === 2 && Number(sorted[1]) - Number(sorted[0]) === 1) return `${sorted[0]} and ${sorted[1]}`;
  return `${sorted[0]} to ${sorted[sorted.length - 1]}`;
}

/** The best line of one year near this day of the year, or null when nothing is kept within three days of it. */
function lineOfYear(life: Life, year: number, today: string, placeOf: (id: string) => string | null | undefined, replies: Replied, mine: Mine): MemoryCard | null {
  const mmdd = today.slice(5, 10);
  const leapless = mmdd === '02-29' && !isLeap(year);
  // Feb 29 in a year without one: Feb 28 is the nearest, and says its date
  const pivot = `${year}-${leapless ? '02-28' : mmdd}`;
  const lines = linesOf(mine);
  const yearsAgo = Number(today.slice(0, 4)) - year;
  // this day first, then the day before, the day after, two days before...
  for (const step of [0, -1, 1, -2, 2, -3, 3]) {
    if (Math.abs(step) > REACH) continue;
    const day = addDays(pivot, step);
    if (!day.startsWith(String(year)) || day >= today || inCare(mine, day)) continue;
    const shift = leapless && step <= 0 ? step - 1 : step;
    const card = bestOfDay(day, momentsOn(life, day, replies), lines.get(day) ?? null, yearsAgo, shift, mine, placeOf);
    if (card) return card;
  }
  return null;
}

/**
 * This day, every year: one line per year my life covers, the newest first. A year's line is the best thing of that
 * exact day, or of the nearest day within three days (it then says which). Years with nothing near are folded, a run of
 * them into one quiet line ("2016 to 2019"): at forty years a line per empty year would be a wall of "nothing".
 *
 * Two kinds of year say nothing at all (Dec 21, 2026, from the testers):
 * - a year whose day is after my data ends (`end`, from today.ts dataEnd): "2025: nothing kept" was untrue, my export
 *   just stopped, and it led the page every day for a year. The line at the bottom of Today says where my data ends.
 *   A line I wrote for that day still shows.
 * - a year or a month I marked with care, and the empty years next to it: only years that truly hold nothing are
 *   folded, so "2020 to 2022: nothing kept" never runs over 2021, and no "2022: nothing kept" and "2020: nothing kept"
 *   stand around it pointing at it every day. Leaving out a few empty rows costs nothing; naming the gap costs a lot.
 * `years` is how many years the rows cover.
 */
export function yearLines(
  life: Life,
  today: string,
  placeOf: (id: string) => string | null | undefined = () => undefined,
  replies: Replied = [],
  mine: Mine = {},
  end: string | null = null,
): { lines: YearLine[]; years: number } {
  const thisYear = Number(today.slice(0, 4));
  const lines: YearLine[] = [];
  let empty: string[] = [];
  let years = 0;
  const fold = () => {
    if (empty.length) lines.push({ kind: 'nothing', years: empty, text: `${yearsText(empty)}: nothing kept` });
    years += empty.length;
    empty = [];
  };
  // just past a year in care: the empty years under it say nothing either, until a year with a line
  let nextToCare = false;
  for (const year of coveredYears(life, mine, thisYear)) {
    const y = String(year);
    if (inCare(mine, `${y}-${today.slice(5, 7)}`)) {
      empty = []; // the empty years just above it
      nextToCare = true;
      continue;
    }
    const card = lineOfYear(life, year, today, placeOf, replies, mine);
    if (!card) {
      const afterEnd = end !== null && `${y}${today.slice(4)}` > end;
      if (afterEnd) fold();
      else if (!nextToCare) empty.push(y);
      continue;
    }
    fold();
    nextToCare = false;
    years++;
    lines.push({ kind: 'memory', year: y, card });
  }
  fold();
  return { lines, years };
}

/** The order memories lead in, for the one memory Me shows: this exact day first, then my own words, then my reply,
 * then where I was and photos (away from home first), the newer year first. */
function leadOrder(life: Life, a: MemoryCard, b: MemoryCard): number {
  // photos away from where I lived that month before photos at home
  const rank = (card: MemoryCard) =>
    card.kind === 'photos' || card.kind === 'trip' ? RANK.place + (card.who && card.who !== life.homes.get(card.month) ? 0 : 0.5) : (RANK[card.kind] ?? 9);
  return Number(a.shift !== 0) - Number(b.shift !== 0) || rank(a) - rank(b) || (a.day < b.day ? 1 : a.day > b.day ? -1 : 0);
}

/**
 * The memories of this day, built on the same picks as This day, every year, so Me and Today never disagree: one card
 * per year that has a line, the best first (this exact day, my own words, the newer year), and never the card that led
 * yesterday when there is another. `near` is true when any card is from a day near this one.
 */
export function memories(
  life: Life,
  today: string,
  placeOf: (id: string) => string | null | undefined = () => undefined,
  replies: Replied = [],
  mine: Mine = {},
): { cards: MemoryCard[]; near: boolean } {
  const lead = (day: string) =>
    yearLines(life, day, placeOf, replies, mine)
      .lines.flatMap((line) => (line.kind === 'memory' ? [line.card] : []))
      .sort((a, b) => leadOrder(life, a, b));
  // the days before are worked out the same way, so "yesterday's" is the one that really led yesterday
  let cards: MemoryCard[] = [];
  let before: MemoryCard | undefined;
  for (let back = LOOK_BACK; back >= 0; back--) {
    cards = lead(addDays(today, -back));
    if (before && cards.length > 1 && cards[0].day === before.day && cards[0].kind === before.kind) cards.push(cards.shift() as MemoryCard);
    before = cards[0];
  }
  return { cards, near: cards.some((card) => card.shift !== 0) };
}

// ---------- a quiet day for a loss ----------

/** A quiet day's card: who they were, why today is theirs, and one warm thing they wrote me, when there is one. */
export type QuietDay = {
  name: string;
  /** who they were to me, in my words (mineKey.personIs), or null */
  is: string | null;
  /** why today: "Grandpa's birthday", "March 14, 2026", "We last wrote on Aug 2, 2024" */
  why: string;
  words: { text: string; who: string; day: string } | null;
};

/** Each month's whole names and the short forms people write, in English and Russian (the nominative, «марта» and «в
 * марте»): a word is a month only when it is one of these, so "maybe", "decided" and "junior" are not May, December and
 * June. */
const MONTH_WORDS: string[][] = [
  ['january', 'jan', 'январь', 'января', 'январе', 'янв'],
  ['february', 'feb', 'февраль', 'февраля', 'феврале', 'фев', 'февр'],
  ['march', 'mar', 'март', 'марта', 'марте', 'мар'],
  ['april', 'apr', 'апрель', 'апреля', 'апреле', 'апр'],
  ['may', 'май', 'мая', 'мае'],
  ['june', 'jun', 'июнь', 'июня', 'июне', 'июн'],
  ['july', 'jul', 'июль', 'июля', 'июле', 'июл'],
  ['august', 'aug', 'август', 'августа', 'августе', 'авг'],
  ['september', 'sep', 'sept', 'сентябрь', 'сентября', 'сентябре', 'сен', 'сент'],
  ['october', 'oct', 'октябрь', 'октября', 'октябре', 'окт'],
  ['november', 'nov', 'ноябрь', 'ноября', 'ноябре', 'ноя', 'нояб'],
  ['december', 'dec', 'декабрь', 'декабря', 'декабре', 'дек'],
];
const MONTH_OF = new Map<string, number>(MONTH_WORDS.flatMap((words, i) => words.map((word) => [word, i + 1] as [string, number])));

/** The month a whole word names ("March", "mar", «марта»), or null. */
function monthOf(word: string): number | null {
  return MONTH_OF.get(word.toLowerCase().replace(/ё/g, 'е')) ?? null;
}

/**
 * When someone died, as I wrote it, worked out as a day ("2026-03-14") or a month ("2026-03"), or null when it isn't a
 * date ("yes", "2026", "last spring"): "2026-03-14", "2026-03", "March 14, 2026", "14 March 2026", "March 2026",
 * «14 марта 2026», «март 2026».
 */
export function goneWhen(words: string): string | null {
  const text = words.trim().replace(/[,.]/g, ' ').replace(/\s+/g, ' ');
  const pad = (n: number) => String(n).padStart(2, '0');
  const iso = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(text);
  const valid = (y: number, m: number, d?: number) => m >= 1 && m <= 12 && (!d || (d >= 1 && d <= new Date(Date.UTC(y, m, 0)).getUTCDate()));
  if (iso) {
    const [y, m, d] = [Number(iso[1]), Number(iso[2]), iso[3] ? Number(iso[3]) : undefined];
    return valid(y, m, d) ? `${y}-${pad(m)}${d ? `-${pad(d)}` : ''}` : null;
  }
  const parts = text.split(' ');
  const year = parts.find((p) => /^\d{4}$/.test(p));
  const month = parts.map(monthOf).find((m) => m !== null) ?? null;
  if (!year || !month) return null;
  const dayWord = parts.find((p) => /^\d{1,2}$/.test(p));
  const day = dayWord ? Number(dayWord) : undefined;
  if (!valid(Number(year), month, day)) return null;
  return `${year}-${pad(month)}${day ? `-${pad(day)}` : ''}`;
}

/**
 * One warm thing they wrote me, for their day: only words people.ts counts as warm (theirWords: "love you", "proud of
 * you", a heart), a different one each year, never from a year or month I handle with care. Any other message of theirs
 * could be short or sharp, and this is the anniversary of a loss: with nothing warm, the card has no words of theirs.
 */
function wordsOf(person: string, replies: Replied, today: string, mine: Mine): QuietDay['words'] {
  const found: Pair[] = [];
  for (const [day, who, said, reply] of replies) if (who === person && !inCare(mine, day)) found.push({ day, person: who, said, reply });
  // not a question: "How are you, sweetheart?" on the day of a loss reads as them asking now
  const warm = theirWords(found, { name: person, group: false }).filter((w) => w.said.length <= 240 && !/\?\s*$/.test(w.said));
  if (!warm.length) return null;
  const w = warm[Number(today.slice(0, 4)) % warm.length];
  return { text: w.said, who: `${first(person)} wrote`, day: w.day };
}

/**
 * The quiet days: someone I marked gone (mineKey.personGone) is remembered on their birthday when my life knows it
 * (`birthdays`: the next birthday of each person in my chats, today.ts: yearlyDates), on the day or month I wrote they
 * died (a month is remembered on its first day), and on the day of our last message (only when it is a month or more
 * before my data ends: until then it is only where my data stops; and never when that day is in a year or month I
 * handle with care). Nobody living ever has one. `end` is where my data
 * ends (today.ts: dataEnd).
 */
export function quietDays(
  life: Life,
  today: string,
  mine: Mine,
  replies: Replied = [],
  birthdays: { person: string | null; day: string | null; birthday?: boolean }[] = [],
  end: string | null = null,
): QuietDay[] {
  const out: QuietDay[] = [];
  const mmdd = today.slice(5, 10);
  for (const [id] of saidUnder(mine, 'person:')) {
    if (!id.endsWith(':gone')) continue;
    const name = id.slice(0, -':gone'.length);
    const wrote = said(mine, mineKey.personGone(name)) ?? '';
    let why = '';
    if (birthdays.some((b) => b.person === name && b.day === today && b.birthday !== false)) why = `${first(name)}'s birthday`;
    const died = goneWhen(wrote);
    if (!why && died && (died.length === 10 ? died.slice(5) === mmdd : `${died.slice(5)}-01` === mmdd) && (died.length === 10 ? died : `${died}-01`) <= today) why = wrote;
    const person = life.people.find((p) => p.name === name && !p.group);
    // the day of our last message is worked out, not said by me: never when it falls in a time I handle with care
    if (!why && person && person.last.slice(5) === mmdd && person.last < today && end && person.last <= addDays(end, -30) && !inCare(mine, person.last)) why = `We last wrote on ${when(person.last)}`;
    if (!why) continue;
    out.push({ name, is: said(mine, mineKey.personIs(name)), why, words: wordsOf(name, replies, today, mine) });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** Whether anyone is marked gone: then Today waits for the birthdays before it shows the years. */
export const anyoneGone = (mine: Mine): boolean => saidUnder(mine, 'person:').some(([id]) => id.endsWith(':gone'));

// ---------- one line about today ----------

/** What the line about today says under it once it has words: where it goes next year. */
export function keptLine(today: string): string {
  return `Kept on this phone. Next year it's here under ${today.slice(0, 4)}.`;
}

/**
 * The part of my words that changes what Today shows besides my line: who is gone or quiet, who they were to me, and
 * the years and months I handle with care. As one string, so typing the line about today never makes Today work its
 * slow parts out again.
 */
export function marksOf(mine: Mine): string {
  const out: Mine = {};
  for (const [id, words] of saidUnder(mine, 'person:')) if (/:(gone|quiet|is)$/.test(id)) out[`person:${id}`] = words;
  for (const [time, words] of saidUnder(mine, 'care:')) out[mineKey.care(time)] = words;
  return JSON.stringify(out);
}

// ---------- this week in other years ----------

/** True on a Sunday, the day This week in other years shows. */
export const isSunday = (day: string): boolean => new Date(`${day}T12:00:00Z`).getUTCDay() === 0;

/** How many years This week in other years tells, the newest first. */
export const WEEK_YEARS = 5;

/**
 * This week in other years, for Sundays: one sentence per year, the newest first, for the seven days up to this date in
 * that year. Where I was (a trip, or the place of most photos when it is away from home), who I wrote with most (my replies in chats, at least
 * two, never someone gone or quiet), and what I listened to most that month (music is kept by month): "This week in
 * 2021: in Lisbon and Sintra, writing mostly with Leo, listening to Fleetwood Mac." Never a count. The town I lived in
 * isn't news, and music alone isn't enough for a year. A year or month I keep with care is left out, and so is
 * a year with nothing to say.
 */
export function weekInOtherYears(
  life: Life,
  today: string,
  placeOf: (id: string) => string | null | undefined = () => undefined,
  replies: Replied = [],
  mine: Mine = {},
  limit = WEEK_YEARS,
): { year: string; text: string }[] {
  const thisYear = Number(today.slice(0, 4));
  const out: { year: string; text: string }[] = [];
  for (const year of coveredYears(life, mine, thisYear)) {
    if (out.length >= limit) break;
    const end = `${year}-${today.slice(5, 10) === '02-29' && !isLeap(year) ? '02-28' : today.slice(5, 10)}`;
    if (inCare(mine, String(year))) continue;
    const places = new Map<string, number>();
    const people = new Map<string, number>();
    let trip = '';
    for (let back = 6; back >= 0; back--) {
      const day = addDays(end, -back);
      if (inCare(mine, day)) continue;
      for (const m of momentsOn(life, day, replies)) {
        if (m.kind === 'photos') for (const id of m.photoIds ?? []) {
          const place = placeOf(id);
          if (place) places.set(place, (places.get(place) ?? 0) + 1);
        }
        if (m.kind === 'trip' && !trip) trip = m.text.replace(/^(Set off for|In) /, '');
        if (m.kind === 'reply' && m.person && !m.person.endsWith(' (group)') && speaksToday(mine, m.person)) people.set(m.person, (people.get(m.person) ?? 0) + 1);
      }
    }
    const top = (counts: Map<string, number>, least = 1) => {
      let best: [string, number] | null = null;
      for (const entry of counts) if (entry[1] >= least && (!best || entry[1] > best[1])) best = entry;
      return best?.[0] ?? null;
    };
    // the town I lived in is not news: only a trip, or photos away from home
    const home = life.homes.get(end.slice(0, 7));
    const away = top(places);
    const where = trip || (away && away !== home ? away : null);
    const who = top(people, 2);
    // music alone is only the month's: a year needs a place or a person to be told
    if (!where && !who) continue;
    const month = inCare(mine, end) ? undefined : life.months.get(end.slice(0, 7));
    const music = month?.music[0]?.[0] ?? null;
    const parts = [
      where ? `in ${where.replace(/, ([^,]*)$/, ' and $1')}` : null,
      who ? `writing mostly with ${first(who)}` : null,
      music ? `listening to ${music}` : null,
    ].filter((p): p is string => !!p);
    out.push({ year: String(year), text: `This week in ${year}: ${parts.join(', ')}.` });
  }
  return out;
}
