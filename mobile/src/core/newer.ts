// Newer copies of my data: how far each service goes, when I added it and how old that is now, and what a newer copy
// brought. Everything here is counted after the copies were put together (core/copies.ts), so a message two copies hold
// is one message. The screens have the words from here; nothing here draws.

import { addMonths, NOT_REACH } from './today.ts';
import { count, dayNumber, joined, when } from './dates.ts';
import { realName } from './copies.ts';
import { comesByItself } from './itself.ts';
import { kindWords } from './me.ts';
import { goesOn, messengerEnd, type FileLife, type Reply } from './readers.ts';
import { ALL_SOURCES, type SourceState } from './sources.ts';
import { exchange } from './theirday.ts';

/** A file I added, as much of it as is needed here: its name, as FileLife.gave has it, and the day I added it. */
export type AddedFile = { label: string; added: string };

/** The kinds that are messages with people. */
export const CHATS = new Set(['Telegram chats', 'WhatsApp chats', 'Messenger chats', 'Instagram chats', 'Signal chats', 'Snapchat chats', 'TikTok chats', 'text messages']);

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
  ...ALL_SOURCES.map(({ id, name, reads }) => ({ id, name, reads: id === 'instagram' || id === 'facebook' ? [...reads, `${name} comments`] : reads })),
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
  /** I said I don't use this service (anymore): what it has stays, and nothing asks for a newer copy */
  unused: boolean;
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
    // what this phone brings by itself needs no newer copy
    const asks = reads.filter((what) => !comesByItself(files.itself, what));
    const kinds = asks.filter((what) => files.held.has(what));
    if (!kinds.length && !asks.some((what) => (files.read.get(what) ?? 0) > 0)) continue;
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
      unused: mark?.status === 'skip',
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

const LATELY = 12; // months: where we wrote in the year before our last message is where we write
const MAIN = 3; // times: beside a place with so many more messages, another one says little about whether we still write

const WHOLE_CHAT = 39000; // messages: WhatsApp gives the last 40,000 of a chat, so a longer one starts somewhere in its middle

/** From which day on my chats with someone are here, in every place where we write much: before it I may just have no copy. "" when a chat
 * is here from its own beginning, as a WhatsApp chat is unless it is too long. */
export function chatStarts({ held }: Pick<FileLife, 'held'>, known: { name: string; first: string }[]): (person: string) => string {
  const firsts = new Map(known.map(({ name, first }) => [name, first]));
  return (person) => {
    const places = [...held].flatMap(([what, { first, people }]) => {
      const n = CHATS.has(what) ? people.get(person)?.[1] : undefined;
      return n ? [{ n, first: what !== 'WhatsApp chats' ? first : n >= WHOLE_CHAT ? (firsts.get(person) ?? '') : '' }] : [];
    });
    const most = Math.max(0, ...places.map(({ n }) => n));
    return places.filter(({ n }) => n * MAIN >= most).reduce((day, { first }) => later(day, first), '');
  };
}

/**
 * How far my chats go with each person: until this day I would know of a message, after it I can't. Someone I write with
 * in two places alike is known only as far as the copy that ends sooner; a place we left years ago, or one with a few
 * words beside hundreds elsewhere, doesn't count. WhatsApp gives one chat at a time, so there a chat goes to the day I
 * added it; when only the file from my computer has it, to its own last message, since that file doesn't say when the
 * chat was saved. In a service I said I don't use anymore nothing newer can be, so it goes to `today`. A Messenger chat
 * that may go on in Facebook's second file goes only as far as I know it: those people are in `goOn`, and `again` says
 * that the second file here is an older one.
 */
export function chatEnds(files: FileLife, added: AddedFile[], today = '', marks: Record<string, SourceState> = {}): Map<string, string> & { goOn: ReadonlySet<string>; again: boolean } {
  const dayAdded = new Map(added.map((file) => [file.label, file.added]));
  const left = new Set(ALL_SOURCES.filter(({ id }) => marks[id]?.status === 'skip').flatMap(({ reads }) => reads));
  const moved = left.has('Messenger chats') ? new Set<string>() : goesOn(files);
  const goOn = new Set<string>();
  const places = new Map<string, { day: string; n: number; end: string }[]>();
  for (const [what, { last, people }] of files.held) {
    if (!CHATS.has(what)) continue;
    for (const [person, [day, n]] of people) {
      let end = last;
      if (what === 'WhatsApp chats') {
        end = day;
        for (const label of files.singly.get(person) ?? []) end = later(end, dayAdded.get(label) ?? day);
      } else if (what === 'Messenger chats' && !person.endsWith(' (group)')) end = messengerEnd(files, day);
      const place = { day, n, end: left.has(what) ? later(end, today) : end };
      const all = places.get(person);
      if (all) all.push(place);
      else places.set(person, [place]);
    }
  }
  const out = new Map<string, string>();
  for (const [person, all] of places) {
    const last = all.reduce((day, place) => later(day, place.day), '');
    const now = all.filter(({ day }) => day >= addMonths(last, -LATELY));
    const most = Math.max(...now.map(({ n }) => n));
    for (const { end } of now.filter(({ n }) => n * MAIN >= most)) if (!out.has(person) || end < out.get(person)!) out.set(person, end);
    // where we mostly write now is Messenger, and nothing ends sooner
    if (moved.has(person) && out.get(person) === messengerEnd(files, files.held.get('Messenger chats')!.people.get(person)![0])) goOn.add(person);
  }
  return Object.assign(out, { goOn, again: files.encrypted !== '' });
}

// ---------- what a newer copy brought ----------

/** One kind of a service: how much of it, in words too, and the last day it goes to. */
export type Amount = { what: string; n: number; words: string; last: string };

export type NewIn = {
  id: string;
  name: string;
  /** nothing of this service was here before */
  first: boolean;
  /** the last day I had of what is new in it: of that chat (WhatsApp gives one at a time) or that kind (my calendar, what
   * I watched). Null when all of that is here for the first time */
  had: string | null;
  /** the last day it has now */
  last: string;
  /** what is dated after the last day I had, each kind by itself, the most first; for a service here for the first time, all of it */
  added: Amount[];
  /** chats and kinds that weren't here at all, in a service that was: a WhatsApp chat I never added, my calendar */
  fresh: Amount[];
  /** the months `fresh` is from, the first and the last, or null */
  freshMonths: [string, string] | null;
  /** who those chats are with */
  freshPeople: string[];
  /** the same for what is dated before that day and wasn't here: an older copy, or one that has more */
  earlier: Amount[];
  /** the months `earlier` is from, the first and the last, or null */
  earlierMonths: [string, string] | null;
  /** people with a message among `added` or `fresh`: no groups, no numbers without a name */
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
  /** a chat is new here by its name, from days when the file from my computer, or a number without a name, has a chat: it
   * may be the same person, and then their messages count twice */
  unsure: boolean;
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

function reachOf(life: FileLife, today: string): string | null {
  let to: string | null = null;
  for (const [what, { last }] of life.held) if (last.length === 10 && !NOT_REACH.has(what)) to = later(to, upTo(last, today));
  return to;
}

/** The talks and posts `now` has and `before` hadn't, dated after `since`, and the talks of chats that weren't here at all. */
function toldAfter(before: FileLife, now: FileLife, since: string | null, freshPeople: ReadonlySet<string>, today: string): Newer['told'] {
  if (!since && !freshPeople.size) return { replies: [], posts: [] };
  const fresh = (day: string, person = '') => day <= today && ((since !== null && day > since) || freshPeople.has(person));
  const had = new Set<string>();
  for (const reply of before.replies) if (fresh(reply[0], reply[1])) had.add(exchange(reply));
  const replies = now.replies.filter((reply) => fresh(reply[0], reply[1]) && !had.has(exchange(reply)));
  const posts: Newer['told']['posts'] = [];
  for (const [month, items] of since ? now.posts : []) {
    if (month < since!.slice(0, 7)) continue;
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

/** The last day of my calendar up to `limit`: events still to come say nothing about how far it goes. */
function calendarTo(life: FileLife, limit: string): string | null {
  let to: string | null = null;
  for (const [month, events] of life.calendar) if (month <= limit.slice(0, 7)) for (const [day, , , days] of events) for (const at of days ? [day, ...days.split(' ')] : [day]) if (at <= limit) to = later(to, at);
  return to;
}

/** Someone who has another name now (a number I saved since, a contact I renamed): the name in `now` → the one in
 * `before`. Only when one person alone has at least as many messages in each month as the one who is gone. */
function renamed(before: FileLife, now: FileLife): Map<string, string> {
  const out = new Map<string, string>();
  const come = [...now.people.keys()].filter((name) => !before.people.has(name));
  if (!come.length) return out;
  for (const [name, was] of before.people) {
    if (now.people.has(name)) continue;
    const months = [...before.talk].filter(([, people]) => people.has(name));
    const same = come.filter((one) => now.people.get(one)!.first <= was.first && months.every(([month, people]) => (now.talk.get(month)?.get(one) ?? 0) >= people.get(name)!));
    if (same.length === 1) out.set(same[0], name);
  }
  return out;
}

/** One thing whose copies end on a day of their own: a kind of a service, or one WhatsApp chat. `had`: the last day I had
 * of it, null when it wasn't here. `months`: how much more of it there is now, by month. */
type Piece = { what: string; person: string | null; had: string | null; last: string; months: Map<string, number> };

/** What more there is of a kind, in pieces. Most services give everything at once, so a kind goes as far as its copy.
 * WhatsApp gives one chat at a time, so there each chat goes as far as itself. */
function pieces(what: string, before: FileLife, now: FileLife, today: string, names: Map<string, string>): Piece[] {
  const [was, card] = [before.held.get(what), now.held.get(what)!];
  const more = new Map<string, number>();
  for (const [month, n] of card.months) if (n > (was?.months.get(month) ?? 0)) more.set(month, n - (was?.months.get(month) ?? 0));
  if (!more.size) return [];
  if (what === 'calendar events') {
    // the copy was made when the rest of what I had ended, more or less; what it has after that was still to come
    const google = SERVICES.find(({ reads }) => reads.includes(what))!.reads;
    const rest = [...before.gave.values()].filter((gave) => gave.has(what)).flatMap((gave) => google.filter((one) => !NOT_REACH.has(one) && gave.has(one)).map((one) => gave.get(one)![1])).sort();
    const limit = upTo(rest[rest.length - 1] ?? reachOf(before, today) ?? today, today);
    return [{ what, person: null, had: was ? (rest.length ? limit : (calendarTo(before, limit) ?? was.first)) : null, last: calendarTo(now, today) ?? upTo(card.last, today), months: more }];
  }
  const whole: Piece = { what, person: null, had: was ? upTo(was.last, today) : null, last: upTo(card.last, today), months: more };
  if (what !== 'WhatsApp chats') return [whole];
  const record = (life: FileLife, kind: string, name: string) => life.held.get(kind)?.people.get(name);
  const out: Piece[] = [];
  const together: { had: string | null; last: string }[] = []; // who has more in another app too: how much of it is WhatsApp isn't known by month
  for (const [person, [last, n]] of card.people) {
    const old = names.get(person) ?? person;
    const had = record(before, what, old);
    if (n <= (had?.[1] ?? 0)) continue;
    const piece: Piece = { what, person, had: had ? upTo(had[0], today) : null, last: upTo(last, today), months: new Map() };
    if ([...CHATS].some((kind) => kind !== what && (record(now, kind, person)?.[1] ?? 0) > (record(before, kind, old)?.[1] ?? 0))) {
      together.push(piece);
      continue;
    }
    for (const [month, left] of more) {
      const n = Math.min(left, (now.talk.get(month)?.get(person) ?? 0) - (before.talk.get(month)?.get(old) ?? 0));
      if (n <= 0) continue;
      piece.months.set(month, n);
      more.set(month, left - n);
    }
    if (piece.months.size) out.push(piece);
  }
  const months = new Map([...more].filter(([, n]) => n > 0));
  if (!months.size) return out;
  const hads = together.map(({ had }) => had);
  const had = !together.length ? whole.had : hads.every((day) => day === null) ? null : hads.reduce((a, b) => (b !== null && (a === null || b > a) ? b : a), null);
  return [...out, { ...whole, had, last: together.length ? together.reduce((day, one) => later(day, one.last), '') : whole.last, months }];
}

/**
 * What came in with the copies I just added. `before` and `now` are what all my files say without them and with them.
 * "New since Jun 14, 2025: 3 services, 412 messages with 9 people, 530 songs played and 4 Facebook posts." What I had is
 * known for each kind, and for each WhatsApp chat: Anna's chat from June is not older because Leo's came yesterday. What
 * is here for the first time is named by itself, and so is what is older than the day I had it to. Null when it
 * can't be said: what was here before was read, on the phone or on my computer, by a Selfkeeper that didn't write down how
 * far each service goes.
 */
export function whatIsNew(before: FileLife, now: FileLife, today: string): Newer | null {
  if (before.computer?.held === false || now.computer?.held === false) return null;
  if (!before.held.size && before.read.size) return null; // read by an earlier version, and not again yet
  const services: NewIn[] = [];
  const known: { had: string; begins: string }[] = []; // each piece with something new after the day I had it to
  const [talked, older] = [new Set<string>(), new Set<string>()];
  const [from, to] = [reachOf(before, today), reachOf(now, today)];
  const filled = new Set<string>(); // the months after `from` with something new
  const names = renamed(before, now);
  for (const { id, name, reads } of SERVICES) {
    const first = !reads.some((what) => before.held.has(what));
    const [added, earlier, fresh] = [0, 1, 2].map(() => new Map<string, number>());
    const ends = new Map<string, string>(); // the kind → the last day of what is new in it
    const [people, freshPeople] = [new Set<string>(), new Set<string>()];
    const [months, freshMonths]: string[][] = [[], []];
    const mine: typeof known = [];
    for (const what of reads) {
      if (!now.held.has(what)) continue;
      for (const { person, had, last, months: more } of pieces(what, before, now, today, names)) {
        let begins = '';
        for (const [month, n] of more) {
          // the month I had it to belongs to what came after, unless this copy goes no further than what I had
          const isOlder = had !== null && (month < had.slice(0, 7) || (month === had.slice(0, 7) && last <= had));
          const into = isOlder ? earlier : had === null && !first ? fresh : added;
          into.set(what, (into.get(what) ?? 0) + n);
          if (from && !NOT_REACH.has(what) && month > from.slice(0, 7) && month <= today.slice(0, 7)) filled.add(month);
          if (isOlder) months.push(month);
          else if (into === fresh) freshMonths.push(month);
          else if (!begins || month < begins) begins = month;
        }
        if (had !== null && begins) mine.push({ had, begins });
        ends.set(what, later(ends.get(what) ?? null, last));
        const those = person !== null ? [[person, last] as const] : [...now.held.get(what)!.people].filter(([one, [, n]]) => n > (before.held.get(what)?.people.get(names.get(one) ?? one)?.[1] ?? 0)).map(([one, [day]]) => [one, day] as const);
        for (const [one, day] of those) {
          if (!named(one)) continue;
          if (had !== null && day <= had) older.add(one);
          else {
            people.add(one);
            if (!first) talked.add(one);
            if (had === null && !first) freshPeople.add(one);
          }
        }
      }
    }
    if (!added.size && !earlier.size && !fresh.size) continue;
    known.push(...mine);
    let last = '';
    for (const what of reads) if (now.held.has(what)) last = later(last, what === 'calendar events' ? (calendarTo(now, today) ?? '') : upTo(now.held.get(what)!.last, today));
    const parts = (counts: Map<string, number>) => amounts(counts, (what) => ends.get(what) ?? last);
    services.push({
      id, name, first, had: sinceWhen(mine), last, added: parts(added), fresh: parts(fresh), freshMonths: earlierMonths(freshMonths), freshPeople: [...freshPeople].sort(),
      earlier: parts(earlier), earlierMonths: earlierMonths(months), people: [...people].sort(),
    });
  }
  const more = services.filter((one) => !one.first && one.added.length);
  const since = sinceWhen(known);
  const newPeople = [...now.people.keys()].filter((name) => named(name) && !before.people.has(name) && !names.has(name)).sort();
  const people = [...talked].sort();

  const said: string[] = [];
  if (since) {
    const parts = inWords(more.map((one) => one.added), people.filter((name) => more.some((one) => one.people.includes(name) && !one.freshPeople.includes(name))));
    said.push(more.length === 1 ? `New in ${more[0].name} since ${when(since)}: ${joined(parts)}.` : `New since ${when(since)}: ${joined([count(more.length, 'service'), ...parts])}.`);
  }
  const firsts = services.flatMap(({ first, name, added, fresh, freshPeople }) => {
    if (first) return [`${name} (${added[0].words})`];
    if (!fresh.length) return [];
    return [`${fresh.length === 1 && freshPeople.length === 1 && CHATS.has(fresh[0].what) ? `my ${name} chat with ${freshPeople[0]}` : `more of ${name}`} (${fresh[0].words})`];
  });
  if (firsts.length) said.push(`Here for the first time: ${joined(firsts)}.`);
  const back = services.filter((one) => one.earlierMonths);
  const months = earlierMonths(back.flatMap((one) => one.earlierMonths!));
  if (months) said.push(`${since ? 'Also new' : 'New'} from ${months[0] === months[1] ? when(months[0]) : `${when(months[0])} to ${when(months[1])}`}: ${joined(inWords(back.map((one) => one.earlier), [...older]))}.`);
  if (!said.length) said.push('Nothing new: everything in it was here already.');
  const messages = services.filter((one) => !one.first).flatMap((one) => [...one.added, ...one.fresh]).reduce((sum, { what, n }) => sum + (CHATS.has(what) ? n : 0), 0);
  const told = toldAfter(before, now, since, new Set(services.flatMap((one) => one.freshPeople)), today);
  const unsure = services.some(({ freshPeople, fresh }) => freshPeople.some((name) => fresh.some(({ what }) => {
    const known = CHATS.has(what) && now.held.get(what)!.people.has(name) ? before.held.get(what) : undefined;
    if (!known || !(before.computer || [...known.people.keys()].some((one) => !realName(one)))) return false;
    return [...now.talk].some(([month, people]) => people.has(name) && month >= known.first.slice(0, 7) && month <= known.last.slice(0, 7));
  })));
  return { since, services, messages, people, newPeople, unsure, line: said.join(' '), reach: { from, to, months: filled.size, first: filled.size ? [...filled].sort()[0] : null }, told };
}
