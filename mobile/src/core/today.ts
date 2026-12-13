// Today, the first screen: the greeting by the phone's clock, memories from this day in other years (the ones with the
// most to remember first), two questions that change every day, what's coming up (birthdays too), someone to get back
// in touch with, where my data ends, and the one next step in building my digital self. Plain rules, so they can be
// tested.

import { addDays, count, dayNumber, joined, MONTH_NAMES, monthTitle, SHORT, when } from './dates.ts';
import type { Entry } from './ask.ts';
import type { Life, Note, Person } from './life.ts';
import { comingUp, onThisDay, plans, type Day, type Moment, type Replied } from './moments.ts';
import { firstName } from './person.ts';
import type { Next } from './progress.ts';
import { casefold } from './text.ts';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Saturday, December 12" for "2026-12-12". */
export function dateLabel(today: string): string {
  const weekday = WEEKDAYS[(((dayNumber(today) + 4) % 7) + 7) % 7]; // Jan 1, 1970 was a Thursday
  return `${weekday}, ${MONTH_NAMES[Number(today.slice(5, 7)) - 1]} ${Number(today.slice(8, 10))}`;
}

/** "Good morning" from 5 to noon, "Good afternoon" until 5 pm, "Good evening" after that and through the night. */
export function greeting(hour: number, firstName?: string): string {
  const words = hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 17 ? 'Good afternoon' : 'Good evening';
  return firstName ? `${words}, ${firstName}` : words;
}

// ---------- memories ----------

/** How many days either side of today a memory may come from at first; further only when those days are all one year. */
export const NEAR = 3;
const WINDOWS = [NEAR, 7, 14];
/** How many pages of memories Today shows. */
export const PAGES = 4;
/** How many days back Today works out which memory came first on each day, so today's first is never yesterday's. */
const LOOK_BACK = 13;
/** How many of the last days' first memories today's first stays away from, when it can. */
const RECENT = 6;

/** A day in another year, with how many days from today's date it is (0 on this exact day). */
export type Memory = Day & { shift: number };

/** The kinds of moment that make a day worth opening: words of mine, a day of a trip, a first message with someone. */
const BEST = new Set(['note', 'diary', 'post', 'kept', 'trip', 'first']);

/**
 * What there is to remember on a day, from 3 down to 1: words of mine, a day inside a trip or my first message with
 * someone (3); photos away from where I lived that month (2); anything else, like photos in my own town (1). `home` is
 * where I lived that month, when it's known; `placeOf` gives a photo's place.
 */
export function worth(day: Day, home: string | undefined, placeOf: (id: string) => string | null | undefined): number {
  if (day.moments.some((m) => BEST.has(m.kind))) return 3;
  const ids = day.moments.find((m) => m.kind === 'photos')?.photoIds ?? [];
  if (ids.some((id) => { const place = placeOf(id); return !!place && place !== home; })) return 2;
  return 1;
}

/** The same day of the year `shift` days away, in earlier years: never today itself or a day still to come. */
function shifted(life: Life, today: string, shift: number, replies: Replied): Memory[] {
  const day = addDays(today, shift);
  return onThisDay(life, day, replies)
    .filter((found) => found.day < today)
    .map((found) => ({ ...found, shift, yearsAgo: shift ? Math.round((dayNumber(today) - dayNumber(found.day)) / 365.25) : found.yearsAgo }))
    .filter((found) => found.yearsAgo >= 1);
}

/**
 * What a memory page says: how long ago, one main line and a small line under it. A page is either words (my note, a
 * post, my reply in a chat, a trip...) on a calm card, or that day's photos filling the card: never both, so a picture is
 * never read as a picture of what I wrote.
 */
export type MemoryCard = {
  /** the photo that fills a photos page; null on a words page */
  photoId: string | null;
  /** the kind of the main line's moment ("note", "trip", "reply"...), or "photos" on a photos page */
  kind: string;
  /** "3 years ago", with the date when it isn't this exact day: "3 years ago · Aug 13" */
  ago: string;
  /** over the main line, for my reply: what the other person wrote ("Leo wrote: What do you want for dinner?") */
  before: string;
  title: string;
  /** the rest of a note in my words: "At Anna's birthday party." */
  body: string;
  /** under the title: where the words come from ("my note"), or for photos alone how many that day, or the date */
  detail: string;
  /** the day it opens: "2021-08-13" */
  day: string;
  /** that day's month: "2021-08" */
  month: string;
  /** days from today's date (0 on this exact day) */
  shift: number;
  /** the place of a photos page, or the person of a reply or a first message: two pages of one year differ in this */
  who: string;
  /** everything on the card, for a screen reader */
  label: string;
};

/** Where a moment comes from, in my words: "my note", "my Instagram post". Trips and photos need no word. */
function from(moment: Moment): string {
  if (moment.kind === 'post') return `my ${moment.text.slice(0, moment.text.indexOf(': '))} post`;
  const words: Record<string, string> = { note: 'my note', diary: 'my diary', calendar: 'my calendar', kept: 'my Keep notes', first: 'my chats' };
  return words[moment.kind] ?? '';
}

/** The main line of a moment: a note's title, a post's words, a diary line folded until it's opened. */
function headline(moment: Moment): string {
  if (moment.kind === 'diary') return 'From my diary';
  if (moment.kind === 'note') {
    const cut = moment.text.indexOf(': ');
    return cut > 0 ? moment.text.slice(0, cut) : moment.text;
  }
  if (moment.kind === 'post') return moment.text.slice(moment.text.indexOf(': ') + 2);
  return moment.text;
}

/** "2 photos that day". */
const photosThatDay = (n: number) => `${count(n, 'photo')} that day`;

/**
 * The pages for one day in another year: a words page when the day has words of mine (or a trip, a calendar line...),
 * a page for my first reply in a chat that day, and a photos page when it has photos. `placeOf` gives a photo's place,
 * when it's known.
 */
export function memoryCards(day: Day, shift: number, placeOf: (id: string) => string | null | undefined): MemoryCard[] {
  const ids = day.moments.find((m) => m.kind === 'photos')?.photoIds ?? [];
  // my own words, a trip or a first message before a calendar line or a book
  const words = day.moments.filter((m) => m.kind !== 'photos' && m.kind !== 'reply').sort((a, b) => Number(BEST.has(b.kind)) - Number(BEST.has(a.kind)));
  const reply = day.moments.find((m) => m.kind === 'reply');
  const ago = `${count(day.yearsAgo, 'year')} ago${shift ? ` · ${SHORT[Number(day.day.slice(5, 7)) - 1]} ${Number(day.day.slice(8, 10))}` : ''}`;
  const said = `${count(day.yearsAgo, 'year')} ago, ${when(day.day)}`;
  const base = { ago, day: day.day, month: day.day.slice(0, 7), shift };
  const out: MemoryCard[] = [];
  const main = words[0];
  if (main) {
    const title = headline(main);
    const detail = from(main) || when(day.day);
    const body = main.kind === 'note' && main.text.includes(': ') ? main.text.slice(main.text.indexOf(': ') + 2) : '';
    const who = main.kind === 'first' ? main.text.replace('First message with ', '') : '';
    out.push({ ...base, photoId: null, kind: main.kind, before: '', title, body, detail, who, label: `${said}. ${title}. ${detail}.` });
  }
  if (reply?.person) {
    const name = firstName({ name: reply.person, group: false });
    const before = `${name} wrote: ${reply.said ?? ''}`;
    const detail = `my reply to ${name}`;
    out.push({ ...base, photoId: null, kind: 'reply', before, title: reply.text, body: '', detail, who: reply.person, label: `${said}. ${before}. I answered: ${reply.text}.` });
  }
  if (ids.length) {
    const place = placeOf(ids[0]) ?? null;
    const title = place ?? photosThatDay(ids.length);
    const detail = place ? photosThatDay(ids.length) : when(day.day);
    out.push({ ...base, photoId: ids[0], kind: 'photos', before: '', title, body: '', detail, who: place ?? '', label: `${said}. ${title}. ${detail}.` });
  }
  return out;
}

/**
 * How much a page has to remember: my own words, a trip or a first message (4); my reply in a chat (3); photos away
 * from where I lived that month (2); a calendar line or a book (1.5); photos in my own town (1).
 */
function pageWorth(card: MemoryCard, home: string | undefined): number {
  if (card.kind === 'photos') return card.who && card.who !== home ? 2 : 1;
  if (card.kind === 'reply') return 3;
  return BEST.has(card.kind) ? 4 : 1.5;
}

const cardKey = (card: Pick<MemoryCard, 'day' | 'kind'>) => `${card.day}:${card.kind}`;

/** The memory pages of one day, before thinking of the days before it: every page near the day, best first. */
function candidates(life: Life, today: string, placeOf: (id: string) => string | null | undefined, replies: Replied): MemoryCard[] {
  let found: { card: MemoryCard; worth: number; n: number }[] = [];
  const seen = new Set<number>();
  for (const near of WINDOWS) {
    for (let shift = -near; shift <= near; shift++) {
      if (seen.has(shift)) continue;
      seen.add(shift);
      for (const day of shifted(life, today, shift, replies)) {
        for (const card of memoryCards(day, shift, placeOf)) found.push({ card, worth: pageWorth(card, life.homes.get(card.month)), n: found.length });
      }
    }
    // near days are enough when they hold more than one year; otherwise look a little further
    if (new Set(found.map(({ card }) => card.day.slice(0, 4))).size >= 2) break;
  }
  found = found.sort(
    (a, b) =>
      b.worth - a.worth ||
      Math.abs(a.card.shift) - Math.abs(b.card.shift) ||
      (a.card.day < b.card.day ? 1 : a.card.day > b.card.day ? -1 : 0) ||
      a.card.shift - b.card.shift ||
      a.n - b.n,
  );
  return found.map(({ card }) => card);
}

/** The pages for one day: the first is the best page not shown first on the last days (`recent`, yesterday first),
 * from this day or the days just before it when it can, and
 * then the others for variety: another year first, then another kind of page, then another place or person, the more
 * to remember first. Two
 * pages of only photos of one place in one year are one memory, and so are two replies to one person. */
function pick(cards: MemoryCard[], recent: string[], limit: number): MemoryCard[] {
  if (!cards.length) return [];
  // a day still to come this year leads only when nothing else can, so a memory isn't used up before its own date
  // (and never the day before its date, when anything else can)
  const order = [...cards.filter((card) => card.shift <= 0), ...cards.filter((card) => card.shift > 1), ...cards.filter((card) => card.shift === 1)];
  // the best page of this exact day leads on its day, even when it was first a few days ago (never two days running)
  const exact = order[0].shift === 0 && cardKey(order[0]) !== recent[0] ? order[0] : undefined;
  const lead = exact ?? order.find((card) => !recent.includes(cardKey(card))) ?? order.find((card) => cardKey(card) !== recent[0]) ?? order[0];
  const out = [lead];
  const years = new Set([lead.day.slice(0, 4)]);
  const whos = new Set([lead.who].filter(Boolean));
  const kinds = new Set([lead.kind === 'photos' ? 'photos' : lead.kind === 'reply' ? 'reply' : 'words']);
  const kindOf = (card: MemoryCard) => (card.kind === 'photos' ? 'photos' : card.kind === 'reply' ? 'reply' : 'words');
  const same = (a: MemoryCard, b: MemoryCard) => a.kind === b.kind && a.day.slice(0, 4) === b.day.slice(0, 4) && a.who === b.who && (a.kind === 'photos' || a.kind === 'reply');
  const left = cards.filter((card) => card !== lead);
  while (out.length < limit) {
    let best = -1;
    let bestScore = -1;
    left.forEach((card, i) => {
      if (out.some((taken) => same(taken, card))) return;
      const score = (years.has(card.day.slice(0, 4)) ? 0 : 4) + (kinds.has(kindOf(card)) ? 0 : 2) + (card.who && !whos.has(card.who) ? 1 : 0);
      if (score > bestScore) {
        best = i;
        bestScore = score;
      }
    });
    if (best < 0) break;
    const [card] = left.splice(best, 1);
    out.push(card);
    years.add(card.day.slice(0, 4));
    if (card.who) whos.add(card.who);
    kinds.add(kindOf(card));
  }
  return out;
}

/**
 * The memories Today shows: what happened on this day in other years, and on the days up to three days either side
 * (up to two weeks when those days are all from one year). My own words come first, then my replies in chats, then
 * photos away from home, then the rest; the first page is never the one that came first yesterday (nor, when there is
 * enough, on any of the last six days), so every day opens on another memory. The other pages go to other years first,
 * then to another kind (words, a reply, photos), then to other places and people. `replies` are my replies in chats (FileLife.replies). `near` is true when any page
 * is from a day other than this exact one.
 */
export function memories(
  life: Life,
  today: string,
  placeOf: (id: string) => string | null | undefined = () => undefined,
  replies: Replied = [],
  limit = PAGES,
): { cards: MemoryCard[]; near: boolean } {
  const recent: string[] = [];
  let cards: MemoryCard[] = [];
  for (let back = LOOK_BACK; back >= 0; back--) {
    const day = addDays(today, -back);
    cards = pick(candidates(life, day, placeOf, replies), recent, back ? 1 : limit);
    if (cards[0]) recent.unshift(cardKey(cards[0]));
    recent.length = Math.min(recent.length, RECENT);
  }
  return { cards, near: cards.some((card) => card.shift !== 0) };
}

// ---------- the memory pages on screen ----------

/** What identifies the pages on screen: the cards and the width they were laid out for. A new one starts on page 1. */
export function pagesKey(cards: Pick<MemoryCard, 'day' | 'kind'>[], width: number): string {
  return `${cards.map(cardKey).join('|')}@${width}`;
}

/** The page the dots light: the page kept for these very pages, or page 1 when the pages changed since (new cards, a
 * new width), never past the last. So a dot never lights for a card that isn't showing. */
export function pageShown(kept: { pages: string; page: number }, pages: string, count: number): number {
  return kept.pages === pages ? Math.max(0, Math.min(kept.page, count - 1)) : 0;
}

/** A finger or a mouse that moves further than this between down and up was dragging, not tapping. */
export const SLOP = 10;
/** A drag this long across a card turns the page where the pages don't scroll by themselves (a mouse in a browser). */
export const TURN = 40;

/** What a press on a memory card was, from how far it moved between down and up: a tap opens the day, a drag never
 * does; a long sideways drag turns the page (left to the next, right to the one before). */
export function gesture(dx: number, dy: number): 'tap' | 'next' | 'before' | 'drag' {
  if (Math.abs(dx) <= SLOP && Math.abs(dy) <= SLOP) return 'tap';
  if (Math.abs(dx) > TURN && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'next' : 'before';
  return 'drag';
}

// ---------- questions ----------

/** Kinds of record that only count something: a month with only these isn't a month to ask about. */
const COUNTS = new Set(['messages', 'music', 'sleep', 'steps', 'mood', 'searches', 'watched', 'time', 'location history']);

const monthIndex = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;

/** People I wrote to one to one and haven't for over six months before the end of my data, most messages first. */
export function quiet(people: Person[], end: string, least = 50): Person[] {
  const before = addMonths(end, -6);
  return people
    .filter((p) => !p.group && !p.name.startsWith('an unknown ') && p.messages >= least && p.last < before)
    .sort((a, b) => b.messages - a.messages);
}

/**
 * Every question the two chips under the Ask field can ask, each kind in its own list, built from this life only, so
 * Ask always has records for them: the same month one to five years back, who I talked to most in a year, where I was
 * in a summer, what I listened to in a month, when I last talked to someone I haven't for a long time, and what
 * happened in a year. `found` are the records of my life (ask.ts: records).
 */
export function questionKinds(life: Life, found: Entry[], today: string): string[][] {
  const thisYear = Number(today.slice(0, 4));
  const mm = today.slice(5, 7);
  const monthName = MONTH_NAMES[Number(mm) - 1];
  const past = (year: number) => year < thisYear;
  const end = dataEnd(life, today);
  const happened = new Set(found.filter((entry) => entry.day.length >= 7 && !COUNTS.has(entry.kind)).map((entry) => entry.day.slice(0, 7)));

  const sameMonth: string[] = [];
  for (let back = 1; back <= 5; back++) if (happened.has(`${thisYear - back}-${mm}`)) sameMonth.push(`What did I do in ${monthName} ${thisYear - back}?`);

  const years = life.years.filter((y) => past(Number(y.year)));
  const talked = years
    .filter((y) => y.months.some((m) => m.talk.filter(([name]) => !name.endsWith(' (group)')).length >= 2))
    .map((y) => `Who did I talk to most in ${y.year}?`);

  const summers = years
    .filter((y) => y.months.some((m) => ['06', '07', '08'].includes(m.month.slice(5, 7)) && (m.places.length || m.visited.length)))
    .map((y) => `Where was I in the summer of ${y.year}?`);

  // one month a year: this month, or the nearest one of that year with music
  const music: string[] = [];
  for (const y of years) {
    const months = y.months.filter((m) => m.music.length).map((m) => m.month);
    if (!months.length) continue;
    const month = [...months].sort((a, b) => Math.abs(Number(a.slice(5)) - Number(mm)) - Math.abs(Number(b.slice(5)) - Number(mm)))[0];
    music.push(`What was I listening to in ${monthTitle(month)}?`);
  }

  const lost = end ? quiet(life.people, end, 20).slice(0, 3).map((p) => `When did I last talk to ${p.name}?`) : [];

  const happenedIn = years.filter((y) => y.months.some((m) => happened.has(m.month))).map((y) => `What happened in ${y.year}?`);

  // the oldest first in each list, so the ones furthest back come first
  return [sameMonth, talked, summers, music, lost, happenedIn].map((list, i) => (i === 0 || i === 4 ? list : [...list].reverse())).filter((list) => list.length);
}

/** Every question in the order the days go through them: one of each kind in turn. */
export function questionPool(life: Life, found: Entry[], today: string): string[] {
  const kinds = questionKinds(life, found, today);
  const pool: string[] = [];
  for (let i = 0; kinds.some((list) => i < list.length); i++) for (const list of kinds) if (i < list.length) pool.push(list[i]);
  return pool;
}

/** Things that happen once in a month of my life, kept by month: what happened, who I talked to, what I played. */
type Months = { happened: Set<string> };

/** Every item of one list in turn with the others: the first of each, then the second of each... */
function interleave(lists: string[][]): string[] {
  const out: string[] = [];
  for (let i = 0; lists.some((list) => i < list.length); i++) for (const list of lists) if (i < list.length) out.push(list[i]);
  return out;
}

/**
 * The questions about my life near a day of the year, all from this month in other years: the first message with
 * someone I met in this month, a trip that started in it, who I talked to most in this month of each year, what I did
 * in it, and what I listened to. The latest year first, one kind after another. Only what this life has records for.
 */
export function monthQuestions(life: Life, months: Months, today: string): string[] {
  const thisYear = Number(today.slice(0, 4));
  const mm = today.slice(5, 7);
  const monthName = MONTH_NAMES[Number(mm) - 1];
  const firsts = life.people
    .filter((p) => !p.group && !p.name.startsWith('an unknown ') && p.messages >= 20 && p.first.slice(5, 7) === mm && Number(p.first.slice(0, 4)) < thisYear)
    .sort((a, b) => b.messages - a.messages)
    .slice(0, 3)
    .map((p) => `When did I first talk to ${p.name}?`);
  const trips = life.trips
    .filter((t) => t.start.slice(5, 7) === mm && Number(t.start.slice(0, 4)) < thisYear)
    .reverse()
    .map((t) => `What did I do in ${t.places[0]} in ${t.start.slice(0, 4)}?`);
  const talked: string[] = [];
  const did: string[] = [];
  const music: string[] = [];
  for (const y of [...life.years].reverse()) {
    if (Number(y.year) >= thisYear) continue;
    const month = life.months.get(`${y.year}-${mm}`);
    if (!month) continue;
    if (month.talk.filter(([name]) => !name.endsWith(' (group)')).length >= 2) talked.push(`Who did I talk to most in ${monthName} ${y.year}?`);
    if (months.happened.has(month.month)) did.push(`What did I do in ${monthName} ${y.year}?`);
    if (month.music.length) music.push(`What was I listening to in ${monthName} ${y.year}?`);
  }
  return interleave([firsts, trips, talked, did, music]);
}

/** How many days back the questions are worked out, so today's two are never yesterday's. */
const QUESTION_DAYS = 7;

/**
 * The two questions under the Ask field today. They are about this month in other years (monthQuestions), each day the
 * next two in turn, so two days in a row never ask the same one and a month goes through them all; a life with too few
 * of those also asks the general ones (questionPool). Never one of yesterday's.
 */
export function dailyQuestions(life: Life, found: Entry[], today: string, n = 2): string[] {
  const months: Months = { happened: new Set(found.filter((entry) => entry.day.length >= 7 && !COUNTS.has(entry.kind)).map((entry) => entry.day.slice(0, 7))) };
  const pools = new Map<string, string[]>();
  const poolOf = (day: string) => {
    let pool = pools.get(day.slice(0, 7));
    if (!pool) {
      pool = monthQuestions(life, months, day);
      if (pool.length < n * 2) for (const q of questionPool(life, found, day)) if (!pool.includes(q)) pool.push(q);
      pools.set(day.slice(0, 7), pool);
    }
    return pool;
  };
  let before: string[] = [];
  for (let back = QUESTION_DAYS; back >= 0; back--) {
    const day = addDays(today, -back);
    const pool = poolOf(day);
    if (pool.length <= n) {
      before = pool;
      continue;
    }
    const start = (((dayNumber(day) * n) % pool.length) + pool.length) % pool.length;
    const picked: string[] = [];
    for (let i = 0; i < pool.length && picked.length < n; i++) {
      const q = pool[(start + i) % pool.length];
      if (!before.includes(q)) picked.push(q);
    }
    before = picked;
  }
  return before;
}

// ---------- one question with its answer ----------

/**
 * Questions Ask answers with a sentence from my own numbers, for the example under the Ask field: who I talked to most,
 * my trips, my photos, when I first wrote to the people I talk to most, who I talked to most in a year. Only the ones
 * this life has the records for.
 */
export function exampleQuestions(life: Life, today: string): string[] {
  const people = life.people.filter((p) => !p.group && !p.name.startsWith('an unknown ')).slice(0, 3);
  const most = people.length >= 2 ? ['Who did I talk to most?'] : [];
  const trips = life.trips.length ? ['What was my first trip?', 'What was my last trip?', ...(life.trips.length > 1 ? ['How many trips did I take?'] : [])] : [];
  const firsts = people.map((p) => `When did I first talk to ${p.name}?`);
  const photos = life.photos ? ['How many photos do I have?'] : [];
  const years = life.years
    .filter((y) => Number(y.year) < Number(today.slice(0, 4)) && y.months.some((m) => m.talk.filter(([name]) => !name.endsWith(' (group)')).length >= 2))
    .reverse()
    .map((y) => `Who did I talk to most in ${y.year}?`);
  return interleave([most, firsts, trips, years, photos]);
}

/**
 * One question with its answer for today, from my own numbers (answers.ts through ask.ts: summary): "Who did I talk to
 * most?" and "I wrote most with Anna Berg: 1,240 messages." Another question each day, never one of `avoid` (the two
 * questions under the field). `answerOf` gives the sentence, or null when Ask has none; at most four are tried. Null when
 * none has an answer.
 */
export function askExample(
  life: Life,
  today: string,
  answerOf: (question: string) => string | null,
  avoid: string[] = [],
): { question: string; answer: string } | null {
  const pool = exampleQuestions(life, today).filter((q) => !avoid.includes(q));
  if (!pool.length) return null;
  const start = ((dayNumber(today) % pool.length) + pool.length) % pool.length;
  for (let i = 0; i < Math.min(4, pool.length); i++) {
    const question = pool[(start + i) % pool.length];
    const said = answerOf(question);
    if (said) return { question, answer: firstSentence(said) };
  }
  return null;
}

/** The first sentence of an answer: "I wrote most with Anna Berg: 1,240 messages." of a longer one. "Apr 5 to 18, 2025,
 * 14 days." stays whole: a sentence ends at a full stop before a capital letter. */
export function firstSentence(text: string): string {
  const cut = /[.!?](?=\s+\p{Lu})/u.exec(text);
  return cut ? text.slice(0, cut.index + 1) : text.trim();
}

// ---------- coming up ----------

/** "today", "tomorrow", "in 5 days", "in 3 weeks", "in 3 months", "in 2 years": how soon, since the date itself is on
 * the tile beside it. */
export function howSoon(day: string, today: string): string {
  const n = dayNumber(day) - dayNumber(today);
  if (n <= 0) return n === 0 ? 'today' : when(day);
  if (n === 1) return 'tomorrow';
  if (n < 14) return `in ${n} days`;
  if (n < 60) return `in ${Math.round(n / 7)} weeks`;
  const months = Math.round(n / 30.44);
  if (months < 12) return `in ${months} months`;
  return `in ${count(Math.max(1, Math.round(n / 365.25)), 'year')}`;
}

/** What comes back every year: birthdays and anniversaries, as words in any case, in English and Russian. */
const YEARLY = /(?<![\p{L}\p{N}_])(?:birthday|bday|anniversary|(?:день|дня|днём|днем)\s+рождения|др|годовщин\p{L}*|юбиле\p{L}*)(?![\p{L}\p{N}_])/iu;
const NAMED = /^\s*(\p{Lu}[\p{L}-]*(?:\s+\p{Lu}[\p{L}-]*)?)['’]s\s+(?:birthday|bday)(?![\p{L}\p{N}_])/u;
const NAMED_RU = /(?<![\p{L}\p{N}_])(?:(?:день|дня|днём|днем)\s+рождения|др)\s+(\p{Lu}[\p{L}-]*)/iu;

/** True when a line is about a date that comes back every year. */
export function yearly(text: string): boolean {
  return YEARLY.test(text);
}

/** A birthday or anniversary and its name: "Anna's birthday" for "Anna's birthday party", «День рождения Маши» for
 * «др Маши»; anything else as it is, with no name. */
export function yearlyText(text: string): { text: string; name: string | null } {
  const en = NAMED.exec(text);
  if (en) return { text: `${en[1]}'s birthday`, name: en[1] };
  const ru = NAMED_RU.exec(text);
  if (ru) return { text: `День рождения ${ru[1]}`, name: ru[1] };
  return { text: text.trim(), name: null };
}

/** The person in my chats with this first name, as a whole word: "Anna" finds Anna Berg. A Russian name may be in
 * another case («Маши» finds Маша). Never a group chat. */
export function personNamed(people: Person[], name: string): string | null {
  const said = casefold(name);
  const stem = (word: string) => (word.length > 3 ? word.slice(0, -1) : word);
  for (const person of people) {
    if (person.group) continue;
    const first = casefold(firstName(person));
    if (casefold(person.name) === said || first === said) return person.name;
  }
  if (!/\p{Script=Cyrillic}/u.test(name)) return null;
  for (const person of people) {
    if (person.group) continue;
    const first = casefold(firstName(person));
    if (stem(first) === stem(said) || first === stem(said)) return person.name;
  }
  return null;
}

/** The next time a month and day ("03-13") comes, from today on; Feb 29 comes on Feb 28 in other years. */
function nextTime(monthDay: string, today: string): string {
  for (const year of [Number(today.slice(0, 4)), Number(today.slice(0, 4)) + 1]) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const day = `${year}-${monthDay === '02-29' && !leap ? '02-28' : monthDay}`;
    if (day >= today) return day;
  }
  return `${Number(today.slice(0, 4)) + 1}-${monthDay}`;
}

/** The words for the people a birthday greeting may name instead of a name: "Happy birthday, Mom", «С днём рождения,
 * мама». A Map, so a word from the data is looked up, never matched against a list. */
const RELATIONS = new Map<string, string>([
  ['mom', 'Mom'], ['mum', 'Mom'], ['mommy', 'Mom'], ['mother', 'Mom'], ['мама', 'Mom'], ['мамочка', 'Mom'], ['мамуля', 'Mom'], ['мам', 'Mom'],
  ['dad', 'Dad'], ['daddy', 'Dad'], ['father', 'Dad'], ['папа', 'Dad'], ['папочка', 'Dad'], ['пап', 'Dad'],
  ['grandma', 'Grandma'], ['granny', 'Grandma'], ['бабушка', 'Grandma'], ['бабуля', 'Grandma'],
  ['grandpa', 'Grandpa'], ['дедушка', 'Grandpa'], ['деда', 'Grandpa'], ['дедуля', 'Grandpa'],
  ['sis', 'Sister'], ['sister', 'Sister'], ['сестра', 'Sister'], ['сестрёнка', 'Sister'], ['bro', 'Brother'], ['brother', 'Brother'], ['брат', 'Brother'],
]);
/** Words after "Happy birthday," that aren't anyone's name: never a birthday from these. */
const NOT_A_NAME = new Set(['me', 'to', 'you', 'everyone', 'all', 'guys', 'dear', 'my', 'love', 'darling', 'friend', 'friends', 'мне', 'тебя', 'всех', 'дорогой', 'дорогая']);
/** A greeting at the start of a line, with the word after it: "Happy birthday, Mom!", «С днём рождения, мама!». */
const GREETING = /^\s*(?:happy\s+(?:birthday|bday)|с\s+(?:дн[её]м\s+рождения|днем\s+рождения|др))(?![\p{L}\p{N}_])(?:,?\s+(?:to\s+)?(?:my\s+)?([\p{L}-]+))?/iu;
/** The same greeting in the middle of a post, after the end of a sentence: "...! Happy birthday, Mom." */
const GREETING_ANYWHERE = /(?:^|[.!?\n]\s*)((?:happy\s+(?:birthday|bday)|с\s+(?:дн[её]м\s+рождения|др))(?![\p{L}\p{N}_])[^.!?\n]*)/giu;

/**
 * Who a birthday greeting is for, when the words say it: "Happy birthday, Mom." is Mom, «С днём рождения, Маша!» is
 * Маша. A bare "Happy birthday!!" says nobody (`bare` is true), and "Happy birthday to me" is never anyone: my own
 * birthday is never guessed. A name is a capitalized word or a word for family (mom, мама).
 */
export function greeted(text: string): { name: string | null; bare: boolean } | null {
  const lines: string[] = [];
  for (const found of text.matchAll(GREETING_ANYWHERE)) lines.push(found[1]);
  if (!lines.length) return null;
  let bare = false;
  for (const line of lines) {
    const found = GREETING.exec(line);
    if (!found) continue;
    const word = found[1];
    if (!word) {
      bare = true;
      continue;
    }
    const folded = casefold(word);
    const relation = RELATIONS.get(folded);
    if (relation) return { name: relation, bare: false };
    if (NOT_A_NAME.has(folded)) return null;
    if (/^\p{Lu}/u.test(word)) return { name: word, bare: false };
  }
  return bare ? { name: null, bare: true } : null;
}

/** Where a birthday was found: my calendar or notes say it best, then a post of mine, then my own message in a chat. */
type Source = 'calendar' | 'post' | 'chat';
const TRUST: Record<Source, number> = { calendar: 0, post: 1, chat: 2 };

/**
 * Birthdays and anniversaries from my calendar and my notes, each once, on the next day they come; and birthdays from
 * my posts and my own messages in chats when the words are clear: a post "Happy birthday, Mom." on May 9 is Mom's
 * birthday on May 9, and so is my message "Happy birthday!" in a chat with Anna, once it is on the same day in two
 * years. A greeting somebody sent me never counts, and my own birthday is never guessed. A person's birthday counts
 * once, from the source I trust most. `replies` are my replies in chats; `me` my own names, folded.
 */
export function yearlyDates(life: Life, today: string, replies: Replied = [], me: Set<string> = new Set()): Coming[] {
  const lines: [string, string][] = [];
  for (const month of life.months.values()) {
    for (const [day, text] of month.calendar) lines.push([day, text]);
    for (const note of month.notes) if (note.date.length === 10) lines.push([note.date, note.title]);
  }
  /** person (folded) → the best birthday found for them; `text` keeps a Russian calendar line as it is */
  const birthdays = new Map<string, { name: string; person: string | null; date: string; source: Source; text: string | null }>();
  const keep = (name: string, date: string, source: Source, text: string | null = null) => {
    if (me.has(casefold(name))) return;
    const person = personNamed(life.people, name);
    if (person && me.has(casefold(person))) return;
    const key = casefold(person ?? name);
    const had = birthdays.get(key);
    if (!had || TRUST[source] < TRUST[had.source] || (TRUST[source] === TRUST[had.source] && date > had.date)) birthdays.set(key, { name, person, date, source, text });
  };
  const seen = new Set<string>();
  const out: Coming[] = [];
  for (const [date, said] of lines.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))) {
    if (!yearly(said)) continue;
    const { text, name } = yearlyText(said);
    if (name) {
      // a name is found only for a birthday: "Anna's birthday party", «др Маши»
      keep(name, date, 'calendar', /\p{Script=Cyrillic}/u.test(text) ? text : null);
      continue;
    }
    const key = `${name ? `b:${casefold(name)}` : `t:${casefold(text)}`}:${date.slice(5)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const day = nextTime(date.slice(5), today);
    out.push({ key: `yearly${key}`, day, text, when: howSoon(day, today), plan: false, person: name ? personNamed(life.people, name) : null, birthday: false, from: date, note: null });
  }
  for (const month of life.months.values()) {
    for (const [date, , text] of month.posts) {
      if (date.length !== 10 || !yearly(text)) continue;
      const to = greeted(text);
      if (to?.name) keep(to.name, date, 'post');
    }
  }
  // my own "Happy birthday!" in a chat: to the person named, or, bare, to the person I wrote to when it comes on the
  // same day of the year at least twice
  const bareDays = new Map<string, Set<string>>();
  for (const [date, person, , reply] of replies) {
    if (date.length !== 10 || !yearly(reply)) continue;
    const to = greeted(reply);
    if (to?.name) keep(to.name, date, 'chat');
    else if (to?.bare && !person.endsWith(' (group)')) {
      const key = `${person}\n${date.slice(5)}`;
      let years = bareDays.get(key);
      if (!years) bareDays.set(key, (years = new Set()));
      years.add(date.slice(0, 4));
      if (years.size >= 2) keep(person, date, 'chat');
    }
  }
  for (const [key, { name, person, date, text }] of birthdays) {
    const day = nextTime(date.slice(5), today);
    const said = person ? `${firstName({ name: person, group: false })}'s birthday` : (text ?? `${name}'s birthday`);
    out.push({ key: `birthday${key}`, day, text: said, when: howSoon(day, today), plan: false, person, birthday: true, from: date, note: null });
  }
  return out;
}

export type Coming = {
  key: string;
  /** the day on its tile; null for a plan known only by its month or year */
  day: string | null;
  text: string;
  /** how soon: "in 3 weeks", "plan · tomorrow" */
  when: string;
  plan: boolean;
  /** the person it's about, when one in my chats has that name: a tap opens their page */
  person: string | null;
  birthday: boolean;
  /** the day it happened (an anniversary) or was found (a birthday): a tap opens that day when there's no person */
  from: string | null;
  /** the note of a plan: a tap opens it to change */
  note: string | null;
};

/** How far ahead Coming up looks. */
export const AHEAD = 45;

/**
 * What's coming up, at most three: birthdays, anniversaries from my calendar, of my own notes and trips, and my plans,
 * the nearest first, all in the next 45 days. The next birthday is always there, however far ("Anna's birthday, in 3
 * months"). When nothing else is that near, the next one after it, a birthday before an anniversary. Today's
 * anniversaries of notes and trips are left to On this day. `replies` and `me` are for birthdays (yearlyDates).
 */
export function upcoming(life: Life, today: string, n = 3, replies: Replied = [], me: Set<string> = new Set()): Coming[] {
  const items: (Coming & { at: string })[] = [];
  for (const item of yearlyDates(life, today, replies, me)) items.push({ ...item, at: item.day as string });
  for (const item of comingUp(life, today, 366)) {
    if (item.kind !== 'anniversary' || item.day <= today || yearly(item.text)) continue;
    items.push({
      key: `since${item.day}${item.text}`,
      day: item.day,
      at: item.day,
      text: item.text,
      when: howSoon(item.day, today),
      plan: false,
      person: null,
      birthday: false,
      from: item.from,
      note: null,
    });
  }
  for (const note of plans(life, today) as Note[]) {
    if (yearly(note.title)) continue;
    const day = note.date.length === 10 ? note.date : null;
    const at = day ?? (note.date.length === 7 ? `${note.date}-01` : `${note.date}-01-01`);
    items.push({ key: `plan${note.id}`, day, at, text: note.title, when: `plan · ${day ? howSoon(day, today) : when(note.date)}`, plan: true, person: null, birthday: false, from: day, note: note.id });
  }
  items.sort((a, b) => dayNumber(a.at) - dayNumber(b.at) || a.text.localeCompare(b.text));
  const limit = addDays(today, AHEAD);
  const birthday = items.find((item) => item.birthday);
  let out = items.filter((item) => item.at <= limit).slice(0, n);
  if (!out.length) {
    // nothing near: the next birthday, then the next of the rest
    const other = items.find((item) => item !== birthday);
    out = [birthday, other].filter((item): item is Coming & { at: string } => !!item).slice(0, n);
    if (birthday && other && !other.birthday) return out.map(({ at: _, ...item }) => item);
  } else if (birthday && !out.includes(birthday)) {
    out = [...out.slice(0, n - 1), birthday];
  }
  return out.sort((a, b) => dayNumber(a.at) - dayNumber(b.at) || a.text.localeCompare(b.text)).map(({ at: _, ...item }) => item);
}

// ---------- someone to get back in touch with ----------

export type BackInTouch = { name: string; line: string; detail: string };

/**
 * One person to get back in touch with: one to one, at least 50 messages, and the last one more than six months
 * before the end of my data (not before today: when the data is old, everyone would look lost). The one I wrote most
 * with first; each week the next. Null when nobody fits.
 */
export function backInTouch(life: Life, today: string): BackInTouch | null {
  const end = dataEnd(life, today);
  if (!end) return null;
  const people = quiet(life.people, end);
  if (!people.length) return null;
  const week = Math.floor((dayNumber(today) + 3) / 7); // weeks start on a Monday
  const person = people[((week % people.length) + people.length) % people.length];
  return {
    name: person.name,
    line: `${person.name} and I last wrote in ${monthTitle(person.last.slice(0, 7))}`,
    detail: `We wrote ${count(person.messages, 'message')} since ${person.first.slice(0, 4)}`,
  };
}

// ---------- where my data ends ----------

/** The day `n` months from `day` ("2025-08-28", -6 → "2025-02-28"), on the month's last day when it's shorter. */
export function addMonths(day: string, n: number): string {
  const total = monthIndex(day) + n;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(Math.min(Number(day.slice(8, 10)), last)).padStart(2, '0')}`;
}

/**
 * The last day anything in my life is dated, up to today: photos, messages, notes, posts, diary, calendar and the
 * rest. Plans and calendar days still to come don't count. A month known only as a month (music played, places visited)
 * counts to its last day when it's later than every dated day. Null for a life with nothing in it.
 */
export function dataEnd(life: Life, today: string): string | null {
  let last = '';
  const see = (day: string) => {
    if (day.length === 10 && day <= today && day > last) last = day;
  };
  for (const day of life.photosByDay.keys()) see(day);
  for (const person of life.people) see(person.last);
  let lastMonth = '';
  for (const m of life.months.values()) {
    for (const note of m.notes) see(note.date);
    for (const list of [m.diary, m.calendar, m.kept, m.stories, m.moods, m.posts, m.comments, m.books]) for (const [day] of list) see(day);
    for (const day of m.periods) see(day);
    for (const day of [...m.sleep.keys(), ...m.steps.keys()]) see(day);
    const counted = m.photos || m.talk.length || m.music.length || m.visited.length || m.watched.length || m.searches.length || m.hours.length;
    if (counted && m.month <= today.slice(0, 7) && m.month > lastMonth) lastMonth = m.month;
  }
  if (lastMonth && lastMonth > last.slice(0, 7)) {
    const end = addMonths(`${lastMonth}-01`, 1);
    const day = addDays(end, -1);
    return day < today ? day : today;
  }
  return last || null;
}

/**
 * The quiet line at the bottom of Today when my data stops more than three months before today: "My data runs to Aug
 * 28, 2025." Null when it's fresh or there's nothing.
 */
export function dataEndLine(end: string | null, today: string): string | null {
  if (!end || end >= addMonths(today, -3)) return null;
  return `My data runs to ${when(end)}.`;
}

/** The kinds kept day by day, which a person expects to run to the end with the rest, and their names in a sentence. */
const DAILY: [string, string][] = [['messages', 'messages'], ['music', 'music'], ['mood', 'mood diary'], ['sleep', 'sleep'], ['steps', 'steps']];

/**
 * When a kind kept day by day ends more than a month before the rest of my data: "My sleep and steps stop at Jun 30,
 * 2025." Kinds that end on the same day are said together. Null when nothing ends early.
 */
export function earlyEnds(life: Life, end: string | null): string | null {
  if (!end) return null;
  const last = new Map<string, string>();
  const see = (kind: string, day: string) => {
    if (day.length === 10 && day <= end && day > (last.get(kind) ?? '')) last.set(kind, day);
  };
  for (const person of life.people) see('messages', person.last);
  for (const m of life.months.values()) {
    const lastDay = addDays(addMonths(`${m.month}-01`, 1), -1); // music is kept by month
    if (m.music.length) see('music', lastDay < end ? lastDay : end);
    for (const [day] of m.moods) see('mood', day);
    for (const day of m.sleep.keys()) see('sleep', day);
    for (const day of m.steps.keys()) see('steps', day);
  }
  const early = addMonths(end, -1);
  const byDay = new Map<string, string[]>();
  for (const [kind, words] of DAILY) {
    const day = last.get(kind);
    if (day && day < early) byDay.set(day, [...(byDay.get(day) ?? []), words]);
  }
  if (!byDay.size) return null;
  return [...byDay.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([day, kinds]) => `My ${joined(kinds)} ${kinds.length > 1 || kinds[0] === 'steps' || kinds[0] === 'messages' ? 'stop' : 'stops'} at ${when(day)}.`)
    .join(' ');
}

/** What the bottom of Today says about where my data ends, or null: the end when it's old, and kinds that end early. */
export function dataNotice(life: Life, today: string): string | null {
  const end = dataEnd(life, today);
  const words = [dataEndLine(end, today), earlyEnds(life, end)].filter(Boolean);
  return words.length ? words.join(' ') : null;
}

// ---------- a note I just saved ----------

/** The note in `notes` that isn't in `known` (the notes Today had seen), the latest added; null when there's none. */
export function newNote(known: ReadonlySet<string>, notes: Note[]): Note | null {
  for (let i = notes.length - 1; i >= 0; i--) if (!known.has(notes[i].id) && !notes[i].removed) return notes[i];
  return null;
}

/** What Today says right after I save a note, and where a tap takes me: the note's day, or its month or year. */
export function savedNote(note: Note, today: string): { line: string; link: string; day: string | null; month: string | null } {
  const line = `I saved my note: ${note.title}.`;
  if (note.date.length === 10) return { line, link: note.date === today ? "Open today's page" : `Open ${when(note.date)}`, day: note.date, month: null };
  if (note.date.length === 7) return { line, link: `Open ${monthTitle(note.date)}`, day: null, month: note.date };
  return { line, link: '', day: null, month: null };
}

// ---------- the next step ----------

/** The sentence under "My digital self" for the next step, and the button's words. */
export function nextStep(next: Next): { text: string; button: string } {
  switch (next.why) {
    case 'waiting':
      return { text: `Next: ${next.name}. I asked for my copy, so it may have arrived.`, button: 'Add it' };
    case 'photos':
      return { text: 'Next: my photos. They show where I was each month, and take two minutes.', button: 'Use my photos' };
    case 'quick':
      return { text: `Next: ${next.name}. I can make this file myself in two minutes.`, button: 'Add it' };
    case 'ask':
      return { text: `Next: ${next.name}. I ask for a copy, and it takes hours or days to come.`, button: 'Ask for it' };
    case 'computer':
      return { text: `Next: ${next.name}. This one needs a computer.`, button: 'See how' };
  }
}
