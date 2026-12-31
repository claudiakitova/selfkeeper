// This day in other years: the page Today is for, and the one memory it tells whole (Me shows the same one, shorter).
// A memory is the best thing of this exact date in an earlier year (a talk with both sides, my own words, or where I
// was with a photo), or of a day within three days, said as it is ("4 years ago this week"). When this date has
// nothing, one from this month or any earlier day stands in, with its own date. Behind it, one line for each year that
// has something. A year with nothing to show is never named: "nothing kept" was untrue whenever a line was only hidden
// (someone who died, a time in care) or the year had messages that are kept by month. A time I marked to handle with
// care is left out, and someone I marked gone or quiet is never a chat line here.
// Also the quiet day for a loss: on the dates of someone I marked gone, Today shows only them.
//
// Phone-only: it reads what I typed on the phone (core/mine.ts), so the toolkit has no twin of it.

import { formsOf, joinForms, lastIsTheirs, wordIs, type Forms, type Verdict } from './allnames.ts';
import { touchesCare } from './care.ts';
import { inCare } from './chapters.ts';
import { dayOff, upMarks } from './comesup.ts';
import { addDays, count, dayNumber, SHORT, when } from './dates.ts';
import { agoWords } from './day.ts';
import { hurts, isDark } from './gentle.ts';
import { glad } from './good.ts';
import { foldWord, kinOf, kinWords, relationOf, whoIsMeant } from './kin.ts';
import type { Life } from './life.ts';
import { marked, mineKey, said, saidUnder, thingsOf, type Mine } from './mine.ts';
import { allDays, momentsOn, type Moment, type Replied } from './moments.ts';
import { alsoCalled, theirWords, warmth } from './people.ts';
import { names, shortName } from './person.ts';
import { joins, MAYBE_GONE, maybeGone, SAME } from './same.ts';
import { endWith, personNamed, type ChatEnds } from './today.ts';
import { firstOf, wordOf } from './names.ts';
import { letRest } from './themes.ts';
import { besideLinks, LINK, secret, wordCount } from './secret.ts';
import { wroteOn, type TheirDay } from './theirday.ts';
import { asPair, type Pair } from './twin.ts';
import { well } from './well.ts';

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
  /** over the memory on Today, true to its date: "4 years ago today", "4 years ago this week", "2 years ago this month" */
  over: string;
  /** its date, "Dec 20, 2022", when it isn't this exact day of the year; empty when it is */
  date: string;
  /** what the other person wrote, for my reply ("Anna wrote: Did you get home ok?"); empty otherwise */
  before: string;
  /** the same words alone, for a talk told whole */
  theirs: string;
  /** " on Aug 16", when they wrote on another day than I answered; empty otherwise */
  wroteOn: string;
  title: string;
  /** the rest of a note in my words, or the words of a diary line */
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
  /** what the memory calls that person: "Anna", or "Anna Berg" when I know two */
  called: string;
  /** everything on the line, for a screen reader */
  label: string;
};

/** A year that has something near this day, and its line. */
export type YearLine = { year: string; card: MemoryCard };

/** How many days either side a year's line may reach when its own day has nothing. */
export const REACH = 3;
/** How many days back the memory that leads is worked out, so today's is never the one that led yesterday. */
const LOOK_BACK = 7;

/** The order a day's things are told in: my own words first, then a talk, then a first message, then where I was and my
 * photos, then a talk that says little by itself, a calendar line or a book. */
const RANK: Record<string, number> = { line: 0, note: 1, post: 2, diary: 3, kept: 4, reply: 5, first: 6, place: 7, calendar: 8, book: 9 };
const THIN_TALK = 7.5;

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

/** Whether someone may be a chat line on an ordinary day: not marked gone, not marked quiet, and not someone who may be
 * another name of a person marked gone. */
export function speaksToday(mine: Mine, person: string): boolean {
  return !marked(mine, mineKey.personGone(person)) && !marked(mine, mineKey.personQuiet(person)) && !maybeGone(mine, person);
}

/** What names the people I marked, for gone and for quiet: every form of their names (allnames.ts: in small letters, in a
 * Russian case, short and tender, in the other alphabet, the last name alone), of the ones I joined to them and the other
 * ones I call them, and the family words they go by ("Grandpa", «дедушка»), from the name itself or from who I said they
 * are to me. Someone my own lines say I lost, whom I marked nowhere (over.ts: withDied), counts the same: who died as
 * gone, and who left, or may have, as someone I keep out of Today. */
type Named = { forms: Forms; kin: Set<string>; none: boolean; /** what each word of my lines was read as: a life says the same words again and again */ read: Map<string, Verdict> };
const namedOf = new WeakMap<Mine, { gone: Named; quiet: Named }>();
function markedNames(mine: Mine): { gone: Named; quiet: Named } {
  let named = namedOf.get(mine);
  if (!named) {
    const all = { gone: { forms: [] as Forms[], kin: new Set<string>() }, quiet: { forms: [] as Forms[], kin: new Set<string>() } };
    let joined: [string, string][] | null = null;
    const marks: [string, 'gone' | 'quiet'][] = saidUnder(mine, MAYBE_GONE).map(([name, lost]) => [name, lost === 'over' ? 'quiet' : 'gone']);
    for (const [id] of saidUnder(mine, 'person:')) {
      const mark = /:(gone|quiet)$/.exec(id);
      if (mark) marks.push([id.slice(0, -mark[0].length), mark[1] as 'gone' | 'quiet']);
    }
    for (const [name, mark] of marks) {
      const to = all[mark];
      joined ??= [...joins(mine)];
      const names = [name, ...alsoCalled(mine, name), ...joined.filter(([, kept]) => kept === name).map(([other]) => other)];
      const kin = new Set(names.map((n) => kinOf(wordOf(n))).filter((k): k is string => !!k));
      const told = relationOf(said(mine, mineKey.personIs(name)) ?? '');
      if (told) kin.add(told.kin);
      for (const n of [...names, ...(told?.names.slice(0, 1) ?? [])]) to.forms.push(formsOf(n));
      for (const k of kin) for (const word of kinWords(k)) to.kin.add(word);
    }
    const made = ({ forms, kin }: { forms: Forms[]; kin: Set<string> }): Named => ({ forms: joinForms(forms), kin, none: !forms.length && !kin.size, read: new Map() });
    named = { gone: made(all.gone), quiet: made(all.quiet) };
    namedOf.set(mine, named);
  }
  return named;
}

const WORDS = /[\p{L}\p{N}]+/gu;
function namesAny(text: string, { forms, kin, none, read }: Named): boolean {
  if (!text || none) return false;
  for (const whole of forms.whole) if (names(text, whole)) return true;
  WORDS.lastIndex = 0;
  for (let found = WORDS.exec(text); found; found = WORDS.exec(text)) {
    const word = found[0];
    let is = read.get(word);
    if (is === undefined) {
      if (read.size > 20000) read.clear();
      read.set(word, (is = kin.has(foldWord(word)) ? 'them' : wordIs(word, forms)));
    }
    if (is === 'them' || (is === 'last' && lastIsTheirs(text, found.index))) return true;
  }
  return false;
}

/** Whether a line names someone I said has died, by any name or family word they go by. */
export const namesGone = (mine: Mine, text: string): boolean => namesAny(text, markedNames(mine).gone);

/**
 * Whether a line may be on an ordinary day, by the people it names (the line, and for my reply what the other person
 * wrote). Someone I keep out of Today is out of it in any words, mine too: that is what I asked for. Someone who has
 * died stays in my own words (my note about him is my memory of him), but a line where someone else asks after him
 * ("Mom wrote: How is Grandpa?") is left out: it speaks of him as if he could still be reached, in words I didn't
 * write. Names are matched as whole words, so a shared first name may hide a little more, never less.
 */
export function mayMention(mine: Mine, mineWords: string, theirs = ''): boolean {
  const { gone, quiet } = markedNames(mine);
  if (gone.none && quiet.none) return true;
  if (namesAny(mineWords, quiet) || namesAny(theirs, quiet)) return false;
  return !namesAny(theirs, gone);
}

/** Whether a day falls in a year or a month I marked to handle with care: the one reader, chapters.ts. */
export { inCare };


/**
 * How well a talk stands by itself years later: a question and its answer, or warm words, both short enough to read at
 * once. "Grandpa wrote: How are you, sweetheart?" with my answer is worth more than "yes, and the bread is even better"
 * to two questions in a row. Below 1 it says too little to be a memory before a photo of that day.
 */
export function talkWorth(theirs: string, answer: string): number {
  const [a, b] = [theirs.trim(), answer.trim()];
  if (!a || !b || LINK.test(a) || LINK.test(b)) return -5;
  const [n, m] = [wordCount(b), wordCount(a)];
  return (
    (n >= 3 ? 2 : n === 2 ? 0 : -2) +
    (m >= 3 ? 1 : m === 2 ? 0 : -1) +
    (a.includes('\n') ? -1 : 1) +
    (/\?\s*$/.test(a) ? 2 : 0) +
    (b.includes('?') ? 1 : 0) +
    (warmth(a) ? 3 : 0) +
    (warmth(b) ? 3 : 0) -
    (a.length > 400 || b.length > 400 ? 2 : 0)
  );
}

type Pick = { rank: number; moment: Moment | null; line: string; photoIds: string[]; trip: Moment | null };

/** The best thing of one day, or null when it has nothing I'd keep. Chats with someone gone or quiet are left out. */
function pickOf(life: Life, day: string, replies: Replied, mine: Mine, calm: (...words: string[]) => boolean = () => true): Pick | null {
  const line = linesOf(mine).get(day) ?? '';
  let best: { rank: number; moment: Moment | null; worth: number } | null = line && mayMention(mine, line) && !letRest(mine, line) && !secret(line) && calm(line) ? { rank: RANK.line, moment: null, worth: 0 } : null;
  let photoIds: string[] = [];
  let trip: Moment | null = null;
  for (const m of momentsOn(life, day, replies)) {
    if (m.kind === 'photos') photoIds = m.photoIds ?? [];
    if (m.kind === 'trip') trip = m;
    if (m.kind === 'reply' && (!m.person || !speaksToday(mine, m.person) || touchesCare((one) => inCare(mine, one), { day, wrote: m.wrote }))) continue;
    if (m.kind === 'first' && !speaksToday(mine, m.text.replace('First message with ', ''))) continue;
    if (m.kind === 'calendar' && namesGone(mine, m.text)) continue; // the birthday of someone who has died, in last year's calendar
    const worth = m.kind === 'reply' ? talkWorth(m.said ?? '', m.text) : 0;
    const words = besideLinks(m.kind === 'post' ? m.text.slice(m.text.indexOf(': ') + 2) : m.text);
    if (words === 0 || secret(m.text) || secret(m.said ?? '')) continue; // a link alone is no memory
    const thin = m.kind === 'reply' ? worth < 1 : words !== null && words < 3;
    const rank = m.kind === 'photos' || m.kind === 'trip' ? RANK.place : thin ? THIN_TALK : RANK[m.kind];
    if (rank === undefined) continue;
    if (m.kind !== 'photos' && (!mayMention(mine, m.text, m.said) || letRest(mine, m.text) || letRest(mine, m.said ?? ''))) continue;
    // only what would lead is read word by word
    if ((!best || rank < best.rank || (rank === best.rank && worth > best.worth)) && (m.kind === 'photos' || calm(m.text, m.said ?? ''))) best = { rank, moment: m, worth };
  }
  return best && { rank: best.rank, moment: best.moment, line, photoIds, trip };
}

/** What the memory of a day says, the way it comes up: for the list of what I hid, where only the day is kept. Null when nothing of it is
 * there any more. */
export function memoryOf(life: Life, day: string, replies: Replied, mine: Mine): string | null {
  if (inCare(mine, day)) return null;
  const pick = pickOf(life, day, replies, mine, calm);
  return pick ? (pick.moment?.text ?? (pick.line || pick.trip?.text) ?? null) || null : null;
}

/** How long ago, true to the date: this exact day of the year, a day near it, a day of this month, or any other. */
function overOf(day: string, today: string, shift: number): string {
  const years = Number(today.slice(0, 4)) - Number(day.slice(0, 4));
  if (years < 1) return agoWords(day, today);
  if (!shift) return `${count(years, 'year')} ago today`;
  if (Math.abs(shift) <= REACH) return `${count(years, 'year')} ago this week`;
  if (day.slice(5, 7) === today.slice(5, 7)) return `${count(years, 'year')} ago this month`;
  return agoWords(day, today);
}

/** The head of the left page of Me's notebook, true to its date like `over`: "This week in 2022"; any other day is headed by its
 * own date. */
export function notebookTitle(card: { over: string; day: string }): string {
  const time = / ago today$/.test(card.over) ? 'day' : / ago this (week|month)$/.exec(card.over)?.[1];
  return time ? `This ${time} in ${card.day.slice(0, 4)}` : when(card.day);
}

/** Words closed with a full stop, unless they end with a mark of their own. */
const ended = (words: string) => (/[.!?…]$/.test(words) ? words : `${words}.`);

/** A picked thing as its card. `shift` is how many days it is from this day of the year. */
function cardOf(life: Life, day: string, pick: Pick, today: string, shift: number, placeOf: (id: string) => string | null | undefined): MemoryCard {
  const near = shift ? `${short(day)} · ` : '';
  const over = overOf(day, today, shift);
  const yearsAgo = Number(today.slice(0, 4)) - Number(day.slice(0, 4));
  const long = Math.abs(shift) <= REACH && yearsAgo > 0 ? `${count(yearsAgo, 'year')} ago` : agoWords(day, today);
  const spokenWhen = `${long}, ${when(day)}`;
  const base = {
    ago: `${long}${shift ? ` · ${short(day)}` : ''}`, over, date: shift ? when(day) : '', day, month: day.slice(0, 7), shift,
    before: '', theirs: '', wroteOn: '', body: '', who: '', called: '', photoId: null as string | null,
  };
  const card = (kind: string, title: string, from: string, more: Partial<MemoryCard> = {}): MemoryCard => {
    const detail = `${near}${from}`.replace(/ · $/, '');
    const spoken = more.before ? `${spokenWhen}. ${ended(more.before)} I answered: ${ended(title)}` : `${spokenWhen}. ${ended(title)}${from ? ` ${from}.` : ''}`;
    return { ...base, kind, title, detail, label: spoken, ...more };
  };
  const m = pick.moment;
  if (!m) return card('line', pick.line, 'my line that day');
  switch (m.kind) {
    case 'note': {
      const cut = m.text.indexOf(': ');
      // a note without a title is told by its words
      return card('note', cut > 0 ? m.text.slice(0, cut) : m.text.replace(/^: /, ''), 'my note', { body: cut > 0 ? m.text.slice(cut + 2) : '' });
    }
    case 'post': {
      const cut = m.text.indexOf(': ');
      return card('post', m.text.slice(cut + 2), `my ${m.text.slice(0, cut)} post`);
    }
    case 'diary':
      return card('diary', 'From my diary', 'my diary', { body: m.text }); // in a list it stays folded; the memory on Today tells it
    case 'kept':
      return card('kept', m.text, 'my Keep notes');
    case 'reply': {
      const who = m.person as string;
      const called = shortName({ name: who, group: false }, life.people);
      const on = wroteOn(day, m.wrote);
      return card('reply', m.text, `my reply to ${called}`, { before: `${called} wrote${on}: ${m.said ?? ''}`, theirs: m.said ?? '', wroteOn: on, who, called });
    }
    case 'first':
      return card('first', m.text, 'my chats', { who: m.text.replace('First message with ', '') });
    case 'calendar':
      return card('calendar', m.text, 'my calendar');
    case 'book':
      return card('book', m.text, '');
    default: {
      // where I was: a trip's places, or the place of that day's photos, with how many photos
      const ids = pick.photoIds;
      const place = ids.length ? (placeOf(ids[0]) ?? null) : null;
      const photos = ids.length ? count(ids.length, 'photo') : '';
      const title = pick.trip ? pick.trip.text : (place ?? photos);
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

/** The best thing of a day, looked up once however many times it is asked for. */
type PickOf = (day: string) => Pick | null;
function picker(life: Life, replies: Replied, mine: Mine, may: (pick: Pick, day: string) => boolean = () => true, calm?: (...words: string[]) => boolean): PickOf {
  const kept = new Map<string, Pick | null>();
  return (day) => {
    let pick = kept.get(day);
    if (pick === undefined) {
      pick = inCare(mine, day) || dayOff(mine, day) ? null : pickOf(life, day, replies, mine, calm);
      if (pick && !may(pick, day)) pick = null;
      kept.set(day, pick);
    }
    return pick;
  };
}

/** The best line of one year near this day of the year, or null when it has none within three days of it. */
function lineOfYear(life: Life, year: number, today: string, placeOf: (id: string) => string | null | undefined, of: PickOf): MemoryCard | null {
  const mmdd = today.slice(5, 10);
  const leapless = mmdd === '02-29' && !isLeap(year);
  // Feb 29 in a year without one: Feb 28 is the nearest, and says its date
  const pivot = `${year}-${leapless ? '02-28' : mmdd}`;
  // this day first, then the day before, the day after, two days before...
  for (const step of [0, -1, 1, -2, 2, -3, 3]) {
    const day = addDays(pivot, step);
    if (!day.startsWith(String(year)) || day >= today) continue;
    const pick = of(day);
    if (pick) return cardOf(life, day, pick, today, leapless && step <= 0 ? step - 1 : step, placeOf);
  }
  return null;
}

/**
 * This day in every year, the newest first: one line for each year that has something on that exact day, or on the
 * nearest day within three days (it then says which). A year with nothing to show is left out and never said to be
 * empty: its line may only be hidden, or its messages kept by month.
 */
export function yearLines(
  life: Life,
  today: string,
  placeOf: (id: string) => string | null | undefined = () => undefined,
  replies: Replied = [],
  mine: Mine = {},
): YearLine[] {
  // "Mom died at four", a year ago today, doesn't stand there by itself: another line of that day or of a day near it does
  const of = picker(life, replies, mine, undefined, (...words) => calm(...words) && !words.some(isDark));
  const lines: YearLine[] = [];
  for (const year of coveredYears(life, mine, Number(today.slice(0, 4)))) {
    const card = lineOfYear(life, year, today, placeOf, of);
    if (card) lines.push({ year: String(year), card });
  }
  return lines;
}

/** What the list of years is called: "On this day" only when every row is from this very day. */
export const listTitle = (lines: YearLine[]): string => (lines.every((line) => !line.card.shift) ? 'On this day' : 'Around this day');

/** My lowest months by my mood diary, as What made me well counts them (well.ts), once per life. */
const lowOf = new WeakMap<Life, Set<string>>();
function lowMonths(life: Life): Set<string> {
  let low = lowOf.get(life);
  if (!low) {
    const moods = new Map([...life.months.values()].filter((m) => m.moods.length).map((m) => [m.month, m.moods] as const));
    const empty = () => new Map();
    const found = moods.size ? well({ moods, sleep: empty(), steps: empty(), talk: empty(), work: empty() }, { trips: [], homes: new Map() }) : null;
    low = new Set((found?.months ?? []).filter(([, , , kind]) => kind === 'hard').map(([month]) => month));
    lowOf.set(life, low);
  }
  return low;
}

/** Words of a hard time: a memory with one never leads when there is another. A note about a baby on the way is one of them,
 * because the app can't know how it ended ("Baby due", "12 week scan"). */
export const HEAVY = /(?<!\p{L})(?:died|death|funeral|hospital|cancer|miscarr\p{L}*|stillb\p{L}+|ectopic|abortion\p{L}*|pregnan\p{L}*|ultrasound|baby(?: is)? due|due date|(?:\d{1,2}[- ]weeks?|dating|anatomy|baby) scan|lost (?:the|our|my|a) baby|hospice|ivf|chemo\p{L}*|divorce|suicid\p{L}*|выкидыш\p{L}*|беремен\p{L}*|аборт\p{L}*|узи|химиотерап\p{L}*|хоспис\p{L}*|умер(?:ла|ли)?|смерт\p{L}*|похорон\p{L}*|больниц\p{L}*|развод\p{L}*)(?!\p{L})/iu;
/** «Он меня ударил», and not «Гром ударил»: with whom. */
const WHOM_RU = '(?:меня|мне|нас|маму|папу|сестру|брата|сына|дочь|дочку|детей|реб[её]нка|жену|е[её]|его|их)';
const BEAT_RU = '(?:(?:ударил|бил|побил|толкнул|душил|пнул)[аи]?|бь[её]т)(?!\\p{L})';
/** What nobody wants to come upon, told in plain words: somebody passed away, somebody hit me, the test came back positive, I want to see nobody.
 * One line too many that stays away costs nothing. */
const HARDER = new RegExp(
  [
    "(?:pass(?:ed|ing) away|(?:we|i)(?:'ve| have| just| finally)* lost (?:him|her|them|the pregnancy)|(?:he|she|they)(?:'s|'re| is| are) gone(?= (?:now|forever|for good)|[.,!;…]|\\s*$)|left (?:me|us) for good|gone for good)",
    "(?:diagnos\\p{L}*|biops\\p{L}+|tumou?rs?|terminal(?:ly)? ill\\p{L}*|heart attacks?|dementia|alzheimer\\p{L}*|hiv|seizures?|overdos\\p{L}*|(?:came|come|comes|is|was|tested|test) (?:back )?positive(?! (?:about|that|thing|side|energy|vibes))|threw up|throwing up|vomit\\p{L}*|bulimi\\p{L}*|anorexi\\p{L}*)",
    "(?:hits?|slap(?:s|ped)|punche[sd]|kick(?:s|ed)|chok(?:es|ed)|beat|beats|shov(?:es|ed)|strangl(?:es|ed)|raped?|molest\\p{L}*|threaten(?:s|ed)) me(?! (?:up|at|to|like|that|hard that|with (?:a|an|the) (?:idea|thought|pillow|snowball|ball))(?!\\p{L}))|black eye|bruise[sd]?|rape[sd]?|abus(?:e|ed|es|ive)",
    "(?:do not|don't|dont|did not|didn't) want to (?:see|talk to) (?:anyone|anybody)|(?:told|tell) (?:nobody|no one)|happier (?:if i was(?:n't| not)|without me)|(?:if|when) i (?:was|were|am)(?:n't| not) around",
    "мы (?:его|е[её]|их) потеряли|потеряли (?:его|е[её]|их)|нас покинул\\p{L}*|уш(?:[её]л|ла|ли) (?:от нас|из жизни|навсегда)|(?:его|е[её]|их) больше нет|сердцебиени\\p{L}*",
    `${WHOM_RU}(?: \\p{L}+){0,2} ${BEAT_RU}|${BEAT_RU}(?: \\p{L}+){0,2} (?:${WHOM_RU}|по лицу|по голове)|избил\\p{L}*|изнасил\\p{L}*|пощ[её]чин\\p{L}*|синяк\\p{L}*|насили\\p{L}*`,
    "(?:тест\\p{L}*|анализ\\p{L}*) (?:\\p{L}+ )?положительн\\p{L}*|диагноз\\p{L}*|инфаркт\\p{L}*|деменци\\p{L}*|вырвало|стошнило|рвало|рвот\\p{L}*",
    "не хочу никого видеть|никого не хочу видеть|вс[её] зря|никому не (?:сказал|рассказал)\\p{L}*",
  ].map((one) => `(?<!\\p{L})(?:${one})(?!\\p{L})`).join('|'),
  'iu',
);
/** Whether none of these words tells of something hard. */
export const calm = (...words: string[]): boolean => !words.some((text) => HEAVY.test(text) || HARDER.test(text.replace(/[’‘]/gu, "'")) || hurts(text) || (/lost|pass|gone|sleep|slipped|put|moved out|left|split|broke|ушел|ушёл|ушла|съехал|расста|разве|потерял/iu.test(text) && LOST.test(text)));
/** Someone by name or by a family word. */
const SOMEONE =
  '(?:(?:[Mm]y |[Oo]ur )?(?:[Gg]rand(?:pa|ma|father|mother|dad|mom|son|daughter)|[Gg]ran|[Nn]ana|[Mm][ou]m|[Mm]other|[Dd]ad|[Ff]ather|[Bb]rother|[Ss]ister|[Uu]ncle|[Aa]unt|[Cc]ousin|[Hh]usband|[Ww]ife|[Ss]on|[Dd]aughter|[Bb]oyfriend|[Gg]irlfriend|[Pp]artner|[Bb]aby|[Dd]og|[Cc]at|[Ff]riend)(?!\\p{L})|(?!(?:I|We|It|The|This|That|Time|Today|Yesterday|Everyone|Everything|They|You)(?!\\p{L}))\\p{Lu}\\p{L}+)(?: \\p{Lu}\\p{L}+)?';
/** A loss said softly: "Grandpa passed in his sleep", "I lost Grandpa", "We had to put Rex down", "Leo moved out". One too many costs only a memory. */
const LOST = new RegExp(
  [
    "(?<!\\p{L})(?:passed|slipped away|went)(?: \\p{L}+){0,2} (?:in (?:his|her|their|the) sleep|peacefully)",
    `(?<!\\p{L})${SOMEONE} (?:has |have |just |finally |quietly )*(?:passed|slipped away|is gone|are gone|was gone)(?= (?:this|last|today|tonight|yesterday|on|at|in|early|before|after|now)(?!\\p{L})|[.,!;…]|\\s*$)`,
    `(?<!\\p{L})(?:[Ii]|[Ww]e)(?:'ve| have| just)* lost (?:our |my )?(?:dear |little |sweet )?${SOMEONE}(?!\\p{L})`,
    "(?<!\\p{L})put (?:\\p{L}+ ){1,3}(?:to sleep|down)(?= (?:today|yesterday|this|last)(?!\\p{L})|[.,!;…]|\\s*$)|(?<!\\p{L})(?:was|were|been) put (?:to sleep|down)(?!\\p{L})",
    `(?<!\\p{L})(?:${SOMEONE}|[Hh]e|[Ss]he)(?: has| had| is| just| finally)* mov(?:ed|ing) out(?! of (?:his|her|the|their) (?:room|way|bed))(?!\\p{L})`,
    "(?<!\\p{L})(?:left me(?= (?:today|yesterday|last|this|for)(?!\\p{L})|[.,!;…]|\\s*$)|(?:broke|split|breaking|splitting) up(?! (?:the|a|an|some|those|these|into)(?!\\p{L}))|расстал(?:ись|ась|ся)|разве(?:лись|лась|лся)|мы разошлись)(?!\\p{L})",
    "(?<!\\p{L})(?:съехала?|ушла? от меня|потеряла? (?:папу|маму|бабушку|дедушку|деда|брата|сестру|отца|мать))(?!\\p{L})",
  ].join('|'),
  'u',
);
const heavy = (life: Life, card: MemoryCard) => lowMonths(life).has(card.month) || HEAVY.test(`${card.title} ${card.theirs} ${card.body}`) || ((card.kind === 'note' || card.kind === 'line') && hurts(`${card.title} ${card.body}`));
/** Things I write down because they were good, besides glad words (good.ts). */
const GLAD_THINGS = /(?<!\p{L})(?:adopt\p{L}*|birthday|cake|concert|danc\p{L}+|dinner|engaged|festival|finished|first (?:day|time|snow)|graduat\p{L}*|holiday|lunch|married|met|new (?:job|home|flat|apartment|bike|year)|opening|party|picnic|surprise|swam|together|trip|vacation|wedding|welcome\p{L}*|won|день рождения|концерт|праздник\p{L}*|свадьб\p{L}*|поженил\p{L}*|познаком\p{L}*|новый год|новоселье|отпуск\p{L}*|пикник\p{L}*|торт\p{L}*|вместе|первый (?:день|раз|снег)|закончил\p{L}*|выиграл\p{L}*)(?!\p{L})/iu;
/** "The last dinner in our flat", "First New Year without him". */
const LAST_ONE = /(?<!\p{L})(?:last|final|without|goodbye|no more|послед\p{L}*|без|прощ\p{L}*)(?!\p{L})/iu;
const FRESH = 730; // days: two years
/** Something of the last two years that may still be raw. "No heartbeat. Eleven weeks." and "It has a name now." have no word a list
 * would know, so here it is the other way around: my own words from that time lead only when they say something glad. */
function maybeRaw(card: MemoryCard, today: string): boolean {
  if (dayNumber(today) - dayNumber(card.day) >= FRESH) return false;
  const words = `${card.title} ${card.theirs} ${card.body}`;
  if (card.kind === 'reply') return hurts(words);
  return ['note', 'line', 'post', 'diary', 'kept', 'calendar'].includes(card.kind) && ((!glad(words) && !GLAD_THINGS.test(words)) || hurts(words) || LAST_ONE.test(words));
}
/** A line that tells of a wish not to live never comes up by itself, not even last: "I did not want to live", ten years ago
 * today. It stays on its day's page and in Ask. */
const dark = (card: MemoryCard) => [card.title, card.body, card.theirs].some((text) => !!text && isDark(text));

/** The order memories lead in: this exact day first, then my own words, then a talk, then where I was and photos (away
 * from home first), the newer year first. */
function leadOrder(life: Life, a: MemoryCard, b: MemoryCard): number {
  // photos away from where I lived that month before photos at home
  const rank = (card: MemoryCard) =>
    card.kind === 'photos' || card.kind === 'trip'
      ? RANK.place + (card.who && card.who !== life.homes.get(card.month) ? 0 : 0.4)
      : card.kind === 'reply' && talkWorth(card.theirs, card.title) < 1
        ? THIN_TALK
        : (RANK[card.kind] ?? 9);
  return Number(a.shift !== 0) - Number(b.shift !== 0) || rank(a) - rank(b) || (a.day < b.day ? 1 : a.day > b.day ? -1 : 0);
}

/** How many days are tried when this date has nothing, before a day with only a photo will do. */
const TRIES = 40;
/** Spreads one day's number over a list, so two days in a row don't open on neighbors. */
const STRIDE = 7919;

/**
 * The memories of this day, for Today's one card and Me's line: one card per year that has something, the best first
 * (this exact day, my own words, a talk told whole, the newer year). The first is never the one that led yesterday, and
 * never from one of my lowest months, about a hard time or one that may still be raw (maybeRaw), when my life has anything else: then, or when this date has
 * nothing, one from this month in another year comes first, or from any earlier day. Never a time I handle with care,
 * nor anything that names someone who has died or whom I keep out of Today: on the list of years, which I open myself,
 * my own words about someone who died stay. `near` is true when any card is from another day of the year.
 */
export function memories(
  life: Life,
  today: string,
  placeOf: (id: string) => string | null | undefined = () => undefined,
  replies: Replied = [],
  mine: Mine = {},
): { cards: MemoryCard[]; near: boolean } {
  const of = picker(life, replies, mine, (pick) => !pick.moment ? !namesGone(mine, pick.line) : pick.moment.kind === 'photos' || !namesGone(mine, pick.moment.text), calm);
  // every day that may have something, only when this date has nothing: oldest first
  let all: string[] | null = null;
  const days = () => (all ??= [...new Set([...allDays(life, replies), ...linesOf(mine).keys()])].sort());
  /** a memory from this month in other years, else from any day before yesterday; never `not`, nor one of `near`, whose own date is about now */
  const elsewhere = (day: string, near: MemoryCard[], not?: string): MemoryCard | null => {
    const year = day.slice(0, 4);
    const past = days().filter((d) => d < addDays(day, -1) && d !== not && !near.some((card) => card.day === d));
    const card = (d: string, pick: Pick) => {
      const at = dayNumber(`${year}${d.slice(4)}`) - dayNumber(day);
      return cardOf(life, d, pick, day, at || 1, placeOf);
    };
    for (const list of [past.filter((d) => d.slice(5, 7) === day.slice(5, 7) && d.slice(0, 4) < year), past]) {
      let photo: MemoryCard | null = null;
      const start = list.length ? (dayNumber(day) * STRIDE) % list.length : 0;
      for (let i = 0; i < Math.min(TRIES, list.length); i++) {
        const d = list[(start + i) % list.length];
        const pick = of(d);
        if (!pick) continue;
        const found = card(d, pick);
        if (heavy(life, found) || maybeRaw(found, day) || dark(found)) continue;
        if (pick.rank < RANK.place) return found;
        photo ??= found;
      }
      if (photo) return photo;
    }
    return null;
  };
  let cards: MemoryCard[] = [];
  let before: MemoryCard | undefined;
  // the days before are worked out the same way, so "yesterday's" is the one that really led yesterday
  for (let back = LOOK_BACK; back >= 0; back--) {
    const day = addDays(today, -back);
    const near = coveredYears(life, mine, Number(day.slice(0, 4)))
      .flatMap((year) => lineOfYear(life, year, day, placeOf, of) ?? [])
      .filter((card) => back > 0 || !dark(card)) // slow, so only for the day that is shown
      .sort((a, b) => leadOrder(life, a, b));
    // tomorrow's true date is kept for tomorrow, when there is anything else to tell
    const hides = (card: MemoryCard) => heavy(life, card) || maybeRaw(card, day);
    const light = near.filter((card) => !hides(card)).sort((a, b) => Number(a.shift === 1) - Number(b.shift === 1));
    // the line I wrote on this very day comes back, as the notebook says it does: second, when it doesn't say whether it was a good one
    const own = (card: MemoryCard) => card.kind === 'line' && card.shift === 0 && !heavy(life, card) && !hurts(`${card.title} ${card.body}`);
    const hard = near.filter((card) => hides(card) && !own(card));
    const mineToday = near.filter((card) => hides(card) && own(card));
    const led = (card: MemoryCard | undefined) => !!card && card.day === before?.day && card.kind === before.kind;
    if (led(light[0]) && light.length > 1) light.push(light.shift() as MemoryCard);
    const early = light[0]?.shift === 1;
    const other = !light.length || led(light[0]) || early ? (elsewhere(day, near, before?.day) ?? (light.length ? null : elsewhere(day, near))) : null; // the only one there is comes back
    const again = (card: MemoryCard) => !!other && card.day === other.day && card.kind === other.kind;
    const others = [...light, ...hard].filter((card) => !again(card));
    cards = other ? [other, ...mineToday, ...others] : [...others.slice(0, 1), ...mineToday, ...others.slice(1)];
    if (!other && cards.length > 1 && led(cards[0])) cards.push(cards.shift() as MemoryCard);
    before = cards[0];
  }
  return { cards, near: cards.some((card) => card.shift !== 0) };
}

// ---------- one moment of the months a newer copy brought ----------

/** How many of them "Another one" goes through. */
const NEW_SHOWN = 12;

/**
 * A few moments of what a newer copy brought (newer.ts: Newer.told), told like Today's memory, the best first: a talk
 * that stands by itself, then a post of mine. Never with or about someone who has died or whom I keep out of Today,
 * never from a time I handle with care or one of my lowest months, and never with words that can hurt. Empty when
 * nothing gentle is there. One a day at most, so "Another one" goes on to another day.
 */
export function newMemories(life: Life, told: { replies: Replied; posts: readonly (readonly [string, string, string])[] }, today: string, mine: Mine = {}): MemoryCard[] {
  const found: { day: string; worth: number; moment: Moment }[] = [];
  const low = lowMonths(life);
  const may = (day: string, words: string, theirs = '') =>
    !inCare(mine, day) && !low.has(day.slice(0, 7)) && !secret(words) && !secret(theirs) && !HEAVY.test(words) && !HEAVY.test(theirs) && !hurts(words) && !hurts(theirs) && !namesGone(mine, words) && mayMention(mine, words, theirs);
  for (const [day, person, theirs, answer, wrote] of told.replies) {
    if (touchesCare((one) => inCare(mine, one) || low.has(one.slice(0, 7)), { day, wrote })) continue;
    const worth = talkWorth(theirs, answer);
    if (worth >= 1 && speaksToday(mine, person)) found.push({ day, worth: 100 + worth, moment: { kind: 'reply', text: answer, person, said: theirs, wrote } });
  }
  for (const [day, where, text] of told.posts) {
    if (wordCount(text) >= 3 && !LINK.test(text)) found.push({ day, worth: 0, moment: { kind: 'post', text: `${where}: ${text}` } });
  }
  found.sort((a, b) => b.worth - a.worth || (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  const cards: MemoryCard[] = [];
  const days = new Set<string>();
  for (const { day, moment } of found) {
    // looked at one by one from the best, so a copy with years of talk is not gone through word by word
    if (days.has(day) || !may(day, moment.text, moment.said)) continue;
    days.add(day);
    const card = cardOf(life, day, { rank: RANK.reply, moment, line: '', photoIds: [], trip: null }, today, 1, () => undefined);
    cards.push({ ...card, over: 'New' });
    if (cards.length === NEW_SHOWN) break;
  }
  return cards;
}

// ---------- a quiet day for a loss ----------

/** A quiet day's card: who they were, why today is theirs, and one warm thing they wrote me, when there is one. */
export type QuietDay = {
  name: string;
  /** who they were to me, in my words (mineKey.personIs), or null */
  is: string | null;
  /** why today: "Grandpa's birthday", "March 14, 2026", "We last wrote on Aug 2, 2024" */
  why: string;
  words: (TheirDay & { text: string; who: string }) | null;
  /** they are in my chats, so they have a page to open */
  page: boolean;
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
  for (const one of replies) if (one[1] === person && !touchesCare((day) => inCare(mine, day), { day: one[0], wrote: one[4] })) found.push(asPair(one));
  // not a question: "How are you, sweetheart?" on the day of a loss reads as them asking now
  const warm = theirWords(found, { name: person, group: false }).filter((w) => w.said.length <= 240 && !/\?\s*$/.test(w.said));
  if (!warm.length) return null;
  const w = warm[Number(today.slice(0, 4)) % warm.length];
  return { text: w.said, who: `${firstOf(person)} wrote`, day: w.day, ...(w.answered ? { answered: true } : {}) };
}

/**
 * The quiet days: someone I marked gone (mineKey.personGone) is remembered on their birthday when my life knows it
 * (`birthdays`: the next birthday of each person in my chats, today.ts: yearlyDates), on the day or month I wrote they
 * died (a month is remembered on its first day), and on the day of our last message (only when it is a month or more
 * before my chats with them end: until then it is only where my chats stop; and never when that day is in a year or
 * month I handle with care). Nobody living ever has one. `ends` is how far my chats go (newer.ts: chatEnds), or null.
 */
export function quietDays(
  life: Life,
  today: string,
  mine: Mine,
  replies: Replied = [],
  birthdays: { person: string | null; who?: string | null; day: string | null; birthday?: boolean }[] = [],
  ends: ChatEnds = null,
): QuietDay[] {
  const out: QuietDay[] = [];
  const chatsTo = endWith(life.people, ends);
  const mmdd = today.slice(5, 10);
  // whose birthday it is today, by any name: "Grandpa's birthday" is Viktor's, who is my grandfather (kin.ts)
  const born = new Set<string>();
  const meant = whoIsMeant(life.people, mine, (name) => personNamed(life.people, name));
  for (const b of birthdays) {
    if (b.day !== today || b.birthday === false) continue;
    for (const name of b.person ? [b.person] : b.who ? meant(b.who).names : []) born.add(name);
  }
  for (const [id] of saidUnder(mine, 'person:')) {
    if (!id.endsWith(':gone')) continue;
    const name = id.slice(0, -':gone'.length);
    const wrote = said(mine, mineKey.personGone(name)) ?? '';
    let why = '';
    if (born.has(name)) why = `${firstOf(name)}'s birthday`;
    const died = goneWhen(wrote);
    if (!why && died && (died.length === 10 ? died.slice(5) === mmdd : `${died.slice(5)}-01` === mmdd) && (died.length === 10 ? died : `${died}-01`) <= today) why = wrote;
    const person = life.people.find((p) => p.name === name && !p.group);
    // the day of our last message is worked out, not said by me: never when it falls in a time I handle with care
    if (!why && person && person.last.slice(5) === mmdd && person.last < today && person.last <= addDays(chatsTo(name), -30) && !inCare(mine, person.last)) why = `We last wrote on ${when(person.last)}`;
    if (!why) continue;
    out.push({ name, is: said(mine, mineKey.personIs(name)), why, words: wordsOf(name, replies, today, mine), page: !!person });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** Whether anyone is marked gone: then Today waits for the birthdays before it shows the years. */
export const anyoneGone = (mine: Mine): boolean => saidUnder(mine, 'person:').some(([id]) => id.endsWith(':gone'));

// ---------- one line about today ----------

/** What the line about today says under it once it has words: where it is, and that it's here again next year. A line that tells of
 * something hard doesn't come back by itself, so nothing is promised then. */
export function keptLine(today: string, words = '', sample = false): string {
  if (sample) return `This is Irene’s page, so it isn’t kept. In my own life it goes to My story under ${today.slice(0, 4)}.`;
  return `Kept on this phone, in My story under ${today.slice(0, 4)}.${words && (!calm(words) || isDark(words) || FUNERAL.test(words)) ? '' : ' Next year it’s here again.'}`;
}
const FUNERAL = /(?<!\p{L})(?:buried|bury|burial|cremat\p{L}*|ashes|funeral|wake for|lost my|passed away|хорон\p{L}*|похорон\p{L}*|поминк\p{L}*|кремац\p{L}*|уволили|умер\p{L}*)(?!\p{L})/iu;

/**
 * The part of my words that changes what Today shows besides my line: who is gone or quiet, also by my own lines alone
 * (over.ts: withDied), who they were to me, and the years and months I handle with care. As one string, so typing the line about today never makes Today work its
 * slow parts out again.
 */
export function marksOf(mine: Mine): string {
  const out: Mine = {};
  for (const [id, words] of saidUnder(mine, 'person:')) if (/:(gone|quiet|is|names)$/.test(id)) out[`person:${id}`] = words;
  for (const [time, words] of saidUnder(mine, 'care:')) out[mineKey.care(time)] = words;
  for (const { id, parts } of thingsOf(mine, 'theme')) if (parts.done) out[mineKey.part('theme', id, 'done')] = parts.done;
  for (const [name, kept] of saidUnder(mine, SAME)) out[`${SAME}${name}`] = kept; // the other names they go by
  for (const [name, lost] of saidUnder(mine, MAYBE_GONE)) out[`${MAYBE_GONE}${name}`] = lost;
  for (const [key, words] of upMarks(mine)) out[key] = words; // what doesn't come up by itself
  return JSON.stringify(out);
}

/** What the memories read from my words, as one string: the marks, and my lines about other days than today. */
export function memoryWords(mine: Mine, today: string): string {
  const out = JSON.parse(marksOf(mine)) as Mine;
  for (const [day, words] of saidUnder(mine, 'day:')) if (day !== today) out[mineKey.day(day)] = words;
  return JSON.stringify(out);
}

// ---------- this week in other years ----------

/** How many years This week in other years tells, the newest first. */
export const WEEK_YEARS = 5;

/**
 * This week in other years, under the list of years: one sentence per year, the newest first, for the seven days up to this date in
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
      if (inCare(mine, day) || dayOff(mine, day)) continue;
      for (const m of momentsOn(life, day, replies)) {
        if (m.kind === 'photos') for (const id of m.photoIds ?? []) {
          const place = placeOf(id);
          if (place) places.set(place, (places.get(place) ?? 0) + 1);
        }
        if (m.kind === 'trip' && !trip) trip = m.text.replace(/^(Set off for|In) /, '');
        if (m.kind === 'reply' && m.person && !m.person.endsWith(' (group)') && speaksToday(mine, m.person) && !touchesCare((one) => inCare(mine, one), { day, wrote: m.wrote })) people.set(m.person, (people.get(m.person) ?? 0) + 1);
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
      who ? `writing mostly with ${firstOf(who)}` : null,
      music ? `listening to ${music}` : null,
    ].filter((p): p is string => !!p);
    out.push({ year: String(year), text: `This week in ${year}: ${parts.join(', ')}.` });
  }
  return out;
}
