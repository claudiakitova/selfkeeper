// Newer copies of my data: how far each service goes, when I added it and how old that is now, and what a newer copy
// brought. Everything here is counted after the copies were put together (core/copies.ts), so a message two copies hold
// is one message. The screens have the words from here; nothing here draws.

import { addMonths } from './today.ts';
import { count, dayNumber, joined, when } from './dates.ts';
import { kindWords } from './me.ts';
import type { FileLife, Reply } from './readers.ts';
import { SOURCES, type SourceState } from './sources.ts';
import { exchange } from './theirday.ts';

/** A file I added, as much of it as is needed here: its name, as FileLife.gave has it, and the day I added it. */
export type AddedFile = { label: string; added: string };

/** The kinds that are messages with people. */
export const CHATS = new Set(['Telegram chats', 'WhatsApp chats', 'Messenger chats', 'Instagram chats', 'text messages']);

/** What is read from other places than the services in core/sources.ts, and what I call it. */
const OTHERS: [id: string, name: string, reads: string[]][] = [
  ['texts', 'Text messages', ['text messages']],
  ['email', 'Emails I sent', ['emails I sent']],
  ['moods', 'My mood diary', ['mood diary days']],
  ['hours', 'My time tracker', ['time tracker entries']],
  ['cycle', 'My cycle', ['periods (Flo)']],
  ['health', 'Sleep and steps', ['nights of sleep', 'days of steps']],
];

type Service = { id: string; name: string; reads: string[] };
const SERVICES: Service[] = [
  ...SOURCES.map(({ id, name, reads }) => ({ id, name, reads: id === 'instagram' || id === 'facebook' ? [...reads, `${name} comments`] : reads })),
  ...OTHERS.map(([id, name, reads]) => ({ id, name, reads })),
];

export type Holding = {
  /** the service's id in core/sources.ts, or for the rest: texts, email, moods, hours, cycle, health */
  id: string;
  name: string;
  /** the first and the last day it has. Null when only a file from a computer with an older Selfkeeper has it: that file
   * doesn't say how far each service goes */
  first: string | null;
  last: string | null;
  /** the day I added the copy that goes furthest, and the day I last added any copy with it. Null when neither is known */
  added: string | null;
  /** that copy's name */
  from: string | null;
  latest: string | null;
  /** days from the last day it has to today; for LinkedIn, whose jobs have only the month they began, from the day I
   * last added a copy */
  old: number | null;
  /** the last day of each kind it has */
  ends: { what: string; last: string }[];
  /** how much it had in its last twelve months, each kind by itself, the most first: "1,204 messages", "38 posts" */
  lastYear: { what: string; n: number; words: string }[];
  /** who I wrote with there and until when, the latest first; groups are among them ("Choir (group)") */
  people: { name: string; last: string; messages: number }[];
  /** the file from my computer has it, whether or not a copy on this phone does too */
  computer: boolean;
  /** the day I asked for a newer copy, while this one is in and the newer one isn't */
  askedAgain: string | null;
};

/** A copy of a calendar has the days to come too: it goes no further than the day it was made. */
const upTo = (day: string, limit: string) => (day < limit ? day : limit);
const daysSince = (day: string | null, today: string) => (day ? Math.max(0, dayNumber(today) - dayNumber(day)) : null);
const later = (a: string | null, b: string) => (a === null || b > a ? b : a);

/**
 * Each service I have something from, the one that has waited longest for a newer copy first, and those without a day
 * last. `files` is what was read, `added` the files I added, `marks` what I ticked (asked, have, skip).
 */
export function holdings(files: FileLife, added: AddedFile[], today: string, marks: Record<string, SourceState> = {}): Holding[] {
  const dayAdded = new Map(added.map((file) => [file.label, file.added]));
  const out: Holding[] = [];
  for (const { id, name, reads } of SERVICES) {
    const kinds = reads.filter((what) => files.held.has(what));
    if (!kinds.length && !reads.some((what) => (files.read.get(what) ?? 0) > 0)) continue;
    let [first, last, furthest, latest]: (string | null)[] = [null, null, null, null];
    let reach = '';
    let from: string | null = null;
    for (const [label, gave] of files.gave) {
      const day = dayAdded.get(label);
      for (const what of reads) {
        const span = gave.get(what);
        if (!span || !day) continue;
        latest = later(latest, day);
        const end = upTo(span[1], day);
        if (end > reach || (end === reach && day >= (furthest ?? ''))) [reach, furthest, from] = [end, day, label];
      }
    }
    const lastYear: Holding['lastYear'] = [];
    const ends: Holding['ends'] = [];
    const people = new Map<string, Holding['people'][number]>();
    for (const what of kinds) {
      const card = files.held.get(what)!;
      if (first === null || card.first < first) first = card.first;
      const end = upTo(card.last, what === 'calendar events' ? upTo(latest ?? files.computer?.made ?? today, today) : today);
      last = later(last, end);
      ends.push({ what, last: end });
      for (const [person, [day, n]] of card.people) {
        const had = people.get(person);
        people.set(person, had ? { name: person, last: had.last > day ? had.last : day, messages: had.messages + n } : { name: person, last: day, messages: n });
      }
    }
    if (last) {
      const begin = addMonths(last, -11).slice(0, 7);
      for (const what of kinds) {
        let n = 0;
        for (const [month, times] of files.held.get(what)!.months) if (month >= begin && month <= last.slice(0, 7)) n += times;
        if (n) lastYear.push({ what, n, words: kindWords(what, n) });
      }
      lastYear.sort((a, b) => b.n - a.n);
    }
    const mark = Object.hasOwn(marks, id) ? marks[id] : undefined;
    out.push({
      id,
      name,
      first,
      last,
      added: furthest,
      from,
      latest,
      old: daysSince(last?.length === 10 ? last : (latest ?? (last ? `${last}-01` : null)), today),
      ends,
      lastYear,
      people: [...people.values()].sort((a, b) => (a.last === b.last ? b.messages - a.messages : a.last < b.last ? 1 : -1)),
      computer: !!files.computer && (files.computer.held ? reads.some((what) => files.gave.get(files.computer!.file ?? '')?.has(what)) : !last),
      askedAgain: mark?.status === 'asked' && (!furthest || mark.on >= furthest) ? mark.on : null,
    });
  }
  return out.sort((a, b) => ((a.last ?? '9999') < (b.last ?? '9999') ? -1 : (a.last ?? '9999') > (b.last ?? '9999') ? 1 : 0));
}

/**
 * What I ticked, without the copies I asked for that have come: a service whose furthest copy is one of the files just
 * read (`fresh`, by name). An older copy that turned up meanwhile isn't the one I asked for. The same object when
 * nothing changed.
 */
export function withoutArrived(marks: Record<string, SourceState>, files: FileLife, added: AddedFile[], fresh: ReadonlySet<string>, today: string): Record<string, SourceState> {
  if (!fresh.size || !Object.values(marks).some((mark) => mark.status === 'asked')) return marks;
  const come = holdings(files, added, today).filter((one) => marks[one.id]?.status === 'asked' && one.from !== null && fresh.has(one.from));
  if (!come.length) return marks;
  return Object.fromEntries(Object.entries(marks).filter(([id]) => !come.some((one) => one.id === id)));
}

/**
 * How far my chats go with each person: until this day I would know of a message, after it I can't. Someone I write with
 * in two places is known only as far as the copy that ends sooner. WhatsApp gives one chat at a time, so there a chat
 * goes to the day I added it; when only the file from my computer has it, to its own last message, since that file
 * doesn't say when the chat was saved.
 */
export function chatEnds(files: FileLife, added: AddedFile[]): Map<string, string> {
  const dayAdded = new Map(added.map((file) => [file.label, file.added]));
  const out = new Map<string, string>();
  for (const [what, { last, people }] of files.held) {
    if (!CHATS.has(what)) continue;
    for (const [person, [day]] of people) {
      let end = last;
      if (what === 'WhatsApp chats') {
        end = day;
        for (const label of files.singly.get(person) ?? []) end = later(end, dayAdded.get(label) ?? day);
      }
      const had = out.get(person);
      if (!had || end < had) out.set(person, end);
    }
  }
  return out;
}

// ---------- what a newer copy brought ----------

/** One kind of a service: how much of it, in words too, and the last day it goes to. */
export type Amount = { what: string; n: number; words: string; last: string };

export type NewIn = {
  id: string;
  name: string;
  /** nothing of this service was here before */
  first: boolean;
  /** the last day I had of it, or null when it is here for the first time */
  had: string | null;
  /** the last day it has now */
  last: string;
  /** what is dated after the last day I had, each kind by itself, the most first; for a service here for the first time, all of it */
  added: Amount[];
  /** the same for what is dated before that day and wasn't here: an older copy, or one that has more */
  earlier: Amount[];
  /** the months `earlier` is from, the first and the last, or null */
  earlierMonths: [string, string] | null;
  /** people with a message among `added`: no groups, no numbers without a name */
  people: string[];
};

export type Newer = {
  /** the day everything new is after: the latest of the days my services went to that this is true of. Null when nothing
   * new is dated after what I had */
  since: string | null;
  services: NewIn[];
  /** messages, and the people in them, over all services that were here before */
  messages: number;
  people: string[];
  /** people I had no chat with at all */
  newPeople: string[];
  /** all of it in a sentence or three */
  line: string;
  /** all my services together: the last day they went to before and go to now, and how many months after the first of
   * these have something new. My calendar and my own notes aren't in it: they also have days to come */
  reach: { from: string | null; to: string | null; months: number; first: string | null };
  /** the talks and posts that weren't here before and are dated after what I had: one of them is told on the page that
   * says it's in (thisday.ts: newMemories) */
  told: { replies: Reply[]; posts: [day: string, where: string, text: string][] };
};

const named = (name: string) => !name.endsWith(' (group)') && !name.startsWith('an unknown ');
const SHOWN = 3;
const earlierMonths = (months: string[]): [string, string] | null => (months.length ? [months.reduce((a, b) => (a < b ? a : b)), months.reduce((a, b) => (a > b ? a : b))] : null);

function amounts(counts: Map<string, number>, last: (what: string) => string = () => ''): Amount[] {
  return [...counts].filter(([, n]) => n > 0).map(([what, n]) => ({ what, n, words: kindWords(what, n), last: last(what) })).sort((a, b) => b.n - a.n);
}

/** Kinds that don't say how far my copies go: a calendar has days to come, and my own notes are mine to write any day. */
const NOT_REACH = new Set(['calendar events', 'notes of my own']);

function reachOf(life: FileLife, today: string): string | null {
  let to: string | null = null;
  for (const [what, { last }] of life.held) if (last.length === 10 && !NOT_REACH.has(what)) to = later(to, upTo(last, today));
  return to;
}

/** The talks and posts `now` has and `before` hadn't, dated after `since`. */
function toldAfter(before: FileLife, now: FileLife, since: string | null, today: string): Newer['told'] {
  if (!since) return { replies: [], posts: [] };
  const fresh = (day: string) => day > since && day <= today;
  const had = new Set<string>();
  for (const reply of before.replies) if (fresh(reply[0])) had.add(exchange(reply));
  const replies = now.replies.filter((reply) => fresh(reply[0]) && !had.has(exchange(reply)));
  const posts: Newer['told']['posts'] = [];
  for (const [month, items] of now.posts) {
    if (month < since.slice(0, 7)) continue;
    const were = new Set((before.posts.get(month) ?? []).map((post) => post.join('\u0000')));
    for (const post of items) if (fresh(post[0]) && !were.has(post.join('\u0000'))) posts.push([post[0], post[1], post[2]]);
  }
  return { replies, posts };
}

/** The kinds of several services in one list, chats of every app as messages: "412 messages with 9 people, 530 songs". */
function inWords(parts: NewIn['added'][], people: string[]): string[] {
  let messages = 0;
  const rest = new Map<string, number>();
  for (const { what, n } of parts.flat()) {
    if (CHATS.has(what)) messages += n;
    else rest.set(what, (rest.get(what) ?? 0) + n);
  }
  const with_ = people.length === 1 ? ` with ${people[0]}` : people.length ? ` with ${count(people.length, 'person', 'people')}` : '';
  const out = messages ? [`${count(messages, 'message')}${with_}`] : [];
  for (const { words } of amounts(rest)) out.push(words);
  return out.length > SHOWN ? [...out.slice(0, SHOWN), 'more'] : out;
}

/** The latest of the days my services went to that everything new is after. What is new in a service is after its own last
 * day, and not before the first month with something new. */
function sinceWhen(known: { had: string; begins: string }[]): string | null {
  if (!known.length) return null;
  const all = (day: string) => known.every(({ had, begins }) => day <= had || day < `${begins}-01`);
  const days = known.map(({ had }) => had).sort();
  return days.findLast((day) => day.length === 10 && all(day)) ?? days[0];
}

/**
 * What came in with the copies I just added. `before` and `now` are what all my files say without them and with them.
 * "New since Jun 14, 2025: 3 services, 412 messages with 9 people, 530 songs played and 4 Facebook posts." A service
 * that is here for the first time is named by itself, and so is what is older than the day I had it to. Null when it
 * can't be said: what was here before was read, on the phone or on my computer, by a Selfkeeper that didn't write down how
 * far each service goes.
 */
export function whatIsNew(before: FileLife, now: FileLife, today: string): Newer | null {
  if (before.computer?.held === false || now.computer?.held === false) return null;
  if (!before.held.size && before.read.size) return null; // read by an earlier version, and not again yet
  const services: NewIn[] = [];
  const begins = new Map<string, string>(); // the service → its first month with something new
  const [talked, older] = [new Set<string>(), new Set<string>()];
  const [from, to] = [reachOf(before, today), reachOf(now, today)];
  const filled = new Set<string>(); // the months after `from` with something new
  for (const { id, name, reads } of SERVICES) {
    const [added, earlier] = [new Map<string, number>(), new Map<string, number>()];
    const people = new Set<string>();
    const months: string[] = [];
    let [had, last]: (string | null)[] = [null, null];
    for (const what of reads) {
      const was = before.held.get(what);
      if (was) had = later(had, upTo(was.last, today));
    }
    for (const what of reads) {
      const card = now.held.get(what);
      if (!card) continue;
      const was = before.held.get(what);
      last = later(last, upTo(card.last, today));
      for (const [month, n] of card.months) {
        const more = n - (was?.months.get(month) ?? 0);
        // the month I had it to belongs to what came after, unless this copy goes no further than what I had
        const isOlder = had !== null && (month < had.slice(0, 7) || (month === had.slice(0, 7) && card.last <= had));
        if (more <= 0) continue;
        const into = isOlder ? earlier : added;
        into.set(what, (into.get(what) ?? 0) + more);
        if (from && !NOT_REACH.has(what) && month > from.slice(0, 7) && month <= today.slice(0, 7)) filled.add(month);
        if (isOlder) months.push(month);
        else if (month < (begins.get(id) ?? '9999')) begins.set(id, month);
      }
      for (const [person, [day, n]] of card.people) {
        if (n <= (was?.people.get(person)?.[1] ?? 0) || !named(person)) continue;
        if (had !== null && day <= had) older.add(person);
        else {
          people.add(person);
          if (had !== null) talked.add(person);
        }
      }
    }
    if (!added.size && !earlier.size) continue;
    const ends = (what: string) => upTo(now.held.get(what)!.last, today);
    services.push({ id, name, first: had === null, had, last: last!, added: amounts(added, ends), earlier: amounts(earlier, ends), earlierMonths: earlierMonths(months), people: [...people].sort() });
  }
  const known = services.filter((one) => !one.first && one.added.length);
  const since = sinceWhen(known.map((one) => ({ had: one.had!, begins: begins.get(one.id)! })));
  const newPeople = [...now.people.keys()].filter((name) => named(name) && !before.people.has(name)).sort();
  const people = [...talked].sort();

  const said: string[] = [];
  if (since) {
    const parts = inWords(known.map((one) => one.added), people);
    said.push(known.length === 1 ? `New in ${known[0].name} since ${when(since)}: ${joined(parts)}.` : `New since ${when(since)}: ${joined([count(known.length, 'service'), ...parts])}.`);
  }
  const firsts = services.filter((one) => one.first);
  if (firsts.length) said.push(`Here for the first time: ${joined(firsts.map(({ name, added }) => `${name} (${added[0].words})`))}.`);
  const back = services.filter((one) => one.earlierMonths);
  const months = earlierMonths(back.flatMap((one) => one.earlierMonths!));
  if (months) said.push(`${since ? 'Also new' : 'New'} from ${months[0] === months[1] ? when(months[0]) : `${when(months[0])} to ${when(months[1])}`}: ${joined(inWords(back.map((one) => one.earlier), [...older]))}.`);
  if (!said.length) said.push('Nothing new: everything in it was here already.');
  const messages = known.flatMap((one) => one.added).reduce((sum, { what, n }) => sum + (CHATS.has(what) ? n : 0), 0);
  return { since, services, messages, people, newPeople, line: said.join(' '), reach: { from, to, months: filled.size, first: filled.size ? [...filled].sort()[0] : null }, told: toldAfter(before, now, since, today) };
}
