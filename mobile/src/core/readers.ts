// Every export Selfkeeper reads, ported line by line from toolkit/selfkeeper/selfkeeper.py (the readers and read_all),
// so the phone reads a download exactly as the computer does. tests/readers.test.ts replays every case the toolkit's
// own tests check, and the demo person's exports, and compares the results with the Python code's.
//
// Photos inside downloads are left out here: the phone reads photos from its own library instead. Gmail's .mbox files
// are read on a computer for now.

import { cleanName, isLinesFile, type LinesFile } from './anyfile.ts';
import { Copies, findMe, findMeByTitle, ME, oneNote, realName, THEM, type Chat, type Chats, type Kind, type Line, type Thing } from './copies.ts';
import { dayFromNumber, pad, SHORT } from './dates.ts';
import { isLifeFile } from './link.ts';
import { JOURNAL_PAGE, journalPage } from './pages.ts';
import type { Towns } from './places.ts';
import type { SaidAbout } from './same.ts';
import type { Said } from './said.ts';
import { exchange } from './theirday.ts';
import { casefold, csvRecords, decode, readable, splitLines, squash, unescapeHtml, xmlElements } from './text.ts';
import { without, type Leave } from './without.ts';

export type Counter = Map<string, number>;
type Card = { first: string; last: string; messages: number; mine: number };
/** A reply I wrote, with the message before it: [day, person, what they wrote, what I answered], and the day they wrote
 * when it was another one than my answer's, or null when a file made before that doesn't tell (theirday.ts). */
export type Reply = [day: string, person: string, said: string, reply: string, wrote?: string | null];
/** One message of a chat, oldest first: [day, mine, text, its time in seconds or null when only the day is known]. */
type Turn = [string, boolean, string, number | null];

/** Raised when the readers learn something new from the same files (2: my replies, for my twin; 3: sleep and steps; 4: a
 * pause of over 10 minutes splits a run of messages, so my reply goes with the last burst only; 5: read books without a day;
 * 6: what two copies of the same service share counts once; 7: the day they wrote, beside the day I answered; 8: messages
 * no reply goes with, for Ask; 9: WhatsApp chats from more regions, a second copy of one from an iPhone, and Facebook's
 * second file; 10: which of two towns of one name a visit was in; 11: chats with Gemini, in the copy from Google; 12: who I am
 * when only one chat is here), so the downloads the phone kept are read again once. */
export const READERS = 12;
export const REPLY_CHARS = 400; // a longer message is cut here: enough to hear how I write
export const REPLIES_KEPT = 20000; // how many replies the phone keeps: the latest ones
export const SAID_KEPT = 20000; // and how many of the messages no reply goes with
export const BURST = 600; // seconds: messages from one side this close to the one before are one message

/** The first `limit` letters: Python counts letters, not UTF-16 units. */
function cut(text: string, limit = REPLY_CHARS): string {
  return text.length <= limit ? text : [...text].slice(0, limit).join('');
}

/** A chat message on one line, cut to REPLY_CHARS. */
function chatText(text: string): string {
  return cut(squash(text));
}

function daysApart(first: string, second: string): number {
  if (first === second) return 0;
  const at = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));
  const days = Math.round((at(second) - at(first)) / 86400000);
  return Number.isNaN(days) ? 99 : days;
}

/** A message's time in seconds, to tell a burst of messages from a pause, or null when only the day is known
 * (selfkeeper.py: clock). A number is Unix time in seconds or milliseconds, as in dayOf; text is an ISO time
 * ("2021-05-01T10:00:00"), read without its time zone: only the time between two messages of one chat matters. */
function clock(value: unknown): number | null {
  if (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))) {
    const number = Number(value);
    return number > 1e11 ? number / 1000 : number;
  }
  const match = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(value) : null;
  if (!match || !realDate(Number(match[1]), Number(match[2]), Number(match[3]))) return null;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6] ?? 0)) / 1000;
}

/** The moment itself, in seconds, whichever time zone the text gives it in. Null when there is only a day. */
function instant(value: unknown): number | null {
  const at = clock(value);
  const zone = at !== null && typeof value === 'string' ? /([+-])(\d{2}):?(\d{2})$/.exec(value) : null;
  return zone ? at! - (zone[1] === '+' ? 1 : -1) * (Number(zone[2]) * 3600 + Number(zone[3]) * 60) : at;
}

/** The latest `limit` replies, or other lines that begin with their day, in the order they were found. */
export function latestReplies<T extends Reply | Said>(replies: T[], limit = REPLIES_KEPT): T[] {
  if (replies.length <= limit) return replies;
  const order = replies.map((_, n) => n).sort((a, b) => (replies[a][0] < replies[b][0] ? -1 : replies[a][0] > replies[b][0] ? 1 : a - b));
  return order.slice(-limit).sort((a, b) => a - b).map((n) => replies[n]);
}

export const PHOTO_TYPES = new Set(['.jpg', '.jpeg', '.png', '.heic', '.webp']);
export const SAMPLE_MARKER = '.lifekeeper-sample';
export const SKIP_DIRS = new Set([
  'node_modules', '__pycache__', 'site-packages', 'venv', '$recycle.bin', 'system volume information', 'thumbs',
  'thumbnails', 'cache', 'assets',
]);

export function bump(counter: Counter, key: string, by = 1): void {
  counter.set(key, (counter.get(key) ?? 0) + by);
}

function within<T>(map: Map<string, T>, key: string, make: () => T): T {
  let value = map.get(key);
  if (value === undefined) map.set(key, (value = make()));
  return value;
}

function inner(map: Map<string, Counter>, key: string): Counter {
  return within(map, key, () => new Map());
}

function add<T>(map: Map<string, T[]>, key: string, item: T): void {
  within(map, key, () => [] as T[]).push(item);
}

/** What was read of one service: its first and last day, how much a month, and for messages with whom: [last day, how many]. */
export type Held = { first: string; last: string; months: Counter; people: Map<string, [last: string, n: number]> };

/** What the files say: selfkeeper.py's Life, without the photos. */
export class FileLife {
  me = new Set<string>();
  visits = new Map<string, Counter>(); // month → place → visits in the location history
  sent: Counter = new Map(); // month → messages I wrote
  talk = new Map<string, Counter>(); // month → person → messages both ways
  people = new Map<string, Card>(); // person → first day, last day, messages, mine
  posts = new Map<string, [string, string, string][]>(); // month → (day, where, text)
  notes = new Map<string, [string, string, string][]>(); // month (or year) → (day, title, note)
  work = new Map<string, [string, string][]>(); // month → (month, text) from LinkedIn
  music = new Map<string, Counter>(); // month → artist → minutes
  watched = new Map<string, Counter>(); // month → show or channel → times
  books = new Map<string, [string, string, string][]>(); // month → (day, title, author)
  undatedBooks: [string, string][] = []; // (title, author) of books I read, no one knows when
  undatedShows: Counter = new Map(); // show → episodes I watched, no one knows when (from a snapshot)
  calendar = new Map<string, [string, string][]>(); // month → (day, event)
  kept = new Map<string, [string, string][]>(); // month → (day, note) from Google Keep
  searches = new Map<string, Counter>(); // month → what I searched for → times
  asked = new Map<string, [string, string][]>(); // month → (day, title) of a conversation with an AI
  hours = new Map<string, Counter>(); // month → activity → hours
  moods = new Map<string, [string, string][]>(); // month → (day, mood)
  diary = new Map<string, [string, string][]>(); // month → (day, text) from a mood diary
  stories = new Map<string, [string, string][]>(); // month → (day, caption)
  comments = new Map<string, [string, string, string][]>(); // month → (day, where, text)
  other = new Map<string, [string, string, string][]>(); // month → (day, from, text): lines of a service no reader knows, which I said yes to (anyfile.ts)
  periods = new Map<string, string[]>(); // month → day a period started
  sleep = new Map<string, Counter>(); // month → night (the day I woke up) → minutes asleep
  steps = new Map<string, Counter>(); // month → day → steps
  did = new Map<string, [string, string, string][]>(); // month → (day, 'workout', 'reminder' or 'call', what): from this phone (phone.ts), and calls from a computer
  born = new Map<string, string>(); // person → the last day their birthday came around, from my contacts (phone.ts)
  bornIn = new Map<string, number>(); // person → the year they were born, when my contacts have it (phone.ts)
  phones = new Map<string, string[]>(); // person → their numbers in my contacts (phone.ts)
  read: Counter = new Map(); // what was read
  skipped: Counter = new Map(); // why something wasn't
  located = new Map<string, Counter>(); // town → day → photos (0 for a day known from the location history)
  spots = new Map<string, Counter>(); // town → which of the towns of that name (Towns.spotOf) → days, for names several towns have
  toldHomes: [string, string, string][] = []; // (town, from, until) from my_homes.csv
  toldTrips: [string, string, string][] = []; // (from, until, note) from my_trips.csv: days that were one trip
  photoMonths = new Map<string, { photos: number; places: Counter }>(); // month → photos counted on a computer (from a snapshot)
  countries = new Map<string, string>(); // town → country, for towns the town list doesn't know (from a snapshot)
  replies: Reply[] = []; // my replies, each with the message before it: for my twin (twin.ts)
  said: Said[] = []; // the messages no reply of mine goes with, in chats with one person and in groups: for Ask (said.ts)
  held = new Map<string, Held>(); // what was read, as in `read` → how far my copies of it go, how much is in them and with whom
  gave = new Map<string, Map<string, [first: string, last: string]>>(); // the download → what of each service is in it, from when to when
  computer: { made: string; held: boolean; file?: string } | null = null; // the file from my computer: its day, false when an older Selfkeeper made it, and its name
  singly = new Map<string, string[]>(); // person → the downloads with my WhatsApp chat with them: WhatsApp gives one chat at a time
  renamed = new Map<string, string>(); // another name a chat had in one of its copies → the person it is with
  itself = new Map<string, [first: string, last: string]>(); // what this phone brings by itself (phone.ts) → from when to when
  encrypted = ''; // the last day in Facebook's second file, the one with the encrypted Messenger chats; '' when it isn't here
  numbers = new Map<string, string>(); // a service and its own number for a chat → who it is with (from a snapshot): the name there can be another
  fixed = new Map<string, string>(); // a line as I put it right → the key of my correction (fixes.ts)
  lostFixes = new Set<string>(); // my corrections of a line that no file has anymore
  taken = new Set<string>(); // the downloads some reader knew a file of, whatever was in it; not kept
  /** only while reading */
  about: SaidAbout | null = null;
  copies: Copies | null = null;
  overlap: Overlap | null = null;
  from = ''; // the download being read
  leave: Leave | null = null; // what I took out (without.ts): it goes nowhere
  private nowhere: FileLife | null = null;

  constructor(me: string[] = []) {
    for (const name of me) if (name.trim()) this.me.add(casefold(name));
  }

  message(day: string, person: string | null, mine: boolean): void {
    const month = day.slice(0, 7);
    if (mine) bump(this.sent, month);
    if (person) {
      bump(inner(this.talk, month), person);
      const card = within(this.people, person, () => ({ first: day, last: day, messages: 0, mine: 0 }));
      if (day < card.first) card.first = day;
      if (day > card.last) card.last = day;
      card.messages += 1;
      card.mine += mine ? 1 : 0;
    }
  }

  /**
   * My replies in a chat with one person, each with the message before it, for my twin (selfkeeper.py:
   * Life.conversation). `rows` are oldest first, each with its time in seconds, or null when the export gives only the
   * day. What one of us writes in a burst is one message: each message within BURST of the one before it, or on the
   * same day when the time isn't known. So my reply goes with the other person's last burst only, and a second burst of
   * mine later that day isn't part of the reply. A reply counts when it comes the same day or the next: `day` in it
   * is my answer's, and when they wrote on another day, that day comes last in it. A picture or a sticker has no words,
   * so it ends the exchange. Group chats and people without a name are left out.
   * What is in no reply (they wrote and I didn't answer, or I wrote first) goes into `said`, a burst a line.
   */
  conversation(person: string | null, rows: Turn[]): void {
    if (!person || person.endsWith(' (group)') || person.startsWith('an unknown ')) return;
    let before: [string, string] | null = null; // their latest burst: day, text
    let answer: Reply | null = null; // the reply I'm writing, already in this.replies
    let last: [string, number | null, boolean] | null = null; // the day and time of the message before this one
    let alone: Said | null = null; // the burst before this message, when it is the last one in this.said
    const saidAlone = (day: string, by: string, words: string, together: boolean) => {
      if (words && alone && together) alone[3] = cut(`${alone[3]}\n${words}`);
      else if (words) this.said.push((alone = [day, person, by, words]));
      else alone = null;
    };
    for (const [day, mine, words, at] of rows) {
      const said = chatText(words);
      const together = !!last && last[2] === mine && (at !== null && last[1] !== null ? at - last[1] <= BURST : last[0] === day);
      if (mine) {
        if (said && answer && together) answer[3] = cut(`${answer[3]}\n${said}`);
        else if (said && before && daysApart(before[0], day) <= 1) {
          answer = before[0] < day ? [day, person, before[1], said, before[0]] : [day, person, before[1], said]; // never later than my answer
          this.replies.push(answer);
          if (alone) this.said.pop(); // it has its answer now
          alone = null;
        } else {
          answer = null;
          saidAlone(day, '', said, together);
        }
        before = null;
      } else {
        if (said && before && together) before[1] = cut(`${before[1]}\n${said}`);
        else before = said ? [day, said] : null;
        saidAlone(day, person, said, together);
        answer = null;
      }
      last = [day, at, mine];
    }
  }

  /** What was said in a group, a burst a line, for Ask: who wrote each ('' for me). My replies there are nobody's in
   * particular, so none of it is for my twin. */
  inGroup(group: string, rows: [day: string, by: string, words: string, at: number | null][]): void {
    let last: [string, number | null, string] | null = null;
    let line: Said | null = null;
    for (const [day, by, words, at] of rows) {
      const said = chatText(words);
      const together = !!last && last[2] === by && (at !== null && last[1] !== null ? at - last[1] <= BURST : last[0] === day);
      if (said && line && together) line[3] = cut(`${line[3]}\n${said}`);
      else if (said) this.said.push((line = [day, group, by, said]));
      else line = null;
      last = [day, at, by];
    }
  }

  /** One thing of a service, on its day: how far my copies of it go, how much is in them and with whom. */
  hold(what: string, day: string, people: string[] = []): void {
    let card = this.held.get(what);
    if (!card) this.held.set(what, (card = { first: day, last: day, months: new Map(), people: new Map() }));
    if (day < card.first) card.first = day;
    if (day > card.last) card.last = day;
    bump(card.months, day.slice(0, 7));
    for (const person of people) {
      const had = card.people.get(person);
      if (!had) card.people.set(person, [day, 1]);
      else {
        if (day > had[0]) had[0] = day;
        had[1] += 1;
      }
    }
  }

  /** The download being read has something of this service on this day, whether or not another one has it too. */
  gives(what: string, day: string): void {
    if (this.leave?.kinds.has(what)) return;
    const has = within(this.gave, this.from, () => new Map<string, [string, string]>());
    const span = has.get(what);
    if (!span) has.set(what, [day, day]);
    else {
      if (day < span[0]) span[0] = day;
      if (day > span[1]) span[1] = day;
    }
  }

  /** Where something of a service goes: into this life, or beside it when the file from my computer reaches that far and
   * may have it already (mergeSnapshot puts the two together). */
  at(what: string, day: string, person?: string | null): FileLife {
    if (this.leave?.kinds.has(what)) return (this.nowhere ??= new FileLife());
    return this.overlap?.reaches(what, day, person) ? this.overlap.beside : this;
  }

  /** Everything has been read: what was only for that goes. */
  whole(): void {
    this.copies = this.overlap = this.about = this.leave = this.nowhere = null;
  }

  /** A day spent in a town: for visits and trips. Only real towns, not "near ..." or coordinates. */
  locate(day: string, place: string | null, photos = 0, spot = ''): void {
    if (place && day.length === 10 && !place.startsWith('near ') && !place.includes('°')) {
      if (spot && !this.located.get(place)?.has(day)) bump(inner(this.spots, place), spot);
      bump(inner(this.located, place), day, photos);
    }
  }
}

/** The file from my computer was made from copies that I may have on the phone too. What a download here says of a service
 * up to the last day the computer had of it waits `beside`, to be held against the computer's own numbers. */
export class Overlap {
  beside = new FileLife();
  private known: Map<string, Held>;
  private services: Set<string>;
  private made: string;
  private numbers: Map<string, string>;
  private two = new Set<string>(); // a name two of these chats have here: it says nothing about who it is

  constructor(snapshot: FileLife) {
    this.known = snapshot.held;
    this.numbers = snapshot.numbers;
    this.services = new Set(snapshot.read.keys());
    if (this.services.has('comments I wrote')) for (const where of ['Facebook', 'Instagram']) this.services.add(`${where} comments`);
    this.made = snapshot.computer?.made || '9999';
    this.beside.me = snapshot.me;
  }

  reaches(what: string, day: string, person?: string | null): boolean {
    const held = this.known.get(what);
    if (!held) return this.services.has(what) && day <= this.made; // made before the file said how far each service goes
    if (!person || !held.people.size) return day <= held.last;
    const with_ = held.people.get(person);
    return !!with_ && day <= with_[0];
  }

  /** Who the file from my computer says this chat is with, by the service's own number for it. A contact saved as "Лео"
   * can be Leo Hart there, and one renamed since has the old name there. Null when it doesn't know the chat, or when I
   * said that the two names are two people. */
  named(what: string, chat: Chat): string | null {
    const number = chatNumber(chat.key);
    const person = number && this.numbers.get(`${what} ${number}`);
    const end = chat.kind === 'group' ? ' (group)' : '';
    return person && !chat.names.some(([, was]) => was + end !== person && chat.about.apart(was + end, person)) ? person : null;
  }

  /** That a name in a download here is this person. When two chats have the name, it leads to neither. */
  alsoNamed(life: FileLife, name: string, person: string): void {
    if (name === person || this.two.has(name)) return;
    const had = life.renamed.get(name);
    if (had === undefined || had === person) life.renamed.set(name, person);
    else {
      this.two.add(name);
      life.renamed.delete(name);
    }
  }
}

/** The service's own number for a chat, out of how the readers know it: Telegram's comes after my account's. Null when
 * the chat goes by a name or a folder. */
const chatNumber = (key: string | null): string | null => /(?:^| )(-?\d+)$/.exec(key ?? '')?.[1] ?? null;

const copiesOf = (life: FileLife): Copies => (life.copies ??= new Copies(life.about ?? undefined));

/** Writes down something of mine that waited until all its copies were read: its day first, then the rest. `service`: where
 * it is from, when `what` doesn't say. */
function written(life: FileLife, kind: 'posts' | 'notes' | 'calendar' | 'kept' | 'asked' | 'stories' | 'comments' | 'diary', what: string, service = what): (value: string[]) => void {
  return (value) => {
    const into = life.at(service, value[0]);
    add(into[kind] as Map<string, string[][]>, value[0].slice(0, 7), value);
    bump(into.read, what);
    into.hold(service, value[0]);
  };
}

/** Who wrote a message in a group, by name. Someone who isn't in my contacts is "Someone": a number says nothing to me. */
function writer(chat: Chat, n: number): string {
  const name = chat.called.get(chat.who[n]) ?? chat.who[n];
  return realName(name) ? name : 'Someone';
}

/** One chat, put together from all its copies: its messages are counted, and my replies in it kept. `each`: the service
 * counts messages, not chats. */
function toldChat(life: FileLife, what: string, chat: Chat, each = false): string | null {
  const name = chat.name()[0];
  const told = life.overlap?.named(what, chat) ?? null;
  let person: string | null = told ?? (name || chat.unnamed || 'deleted account');
  if (chat.kind === 'group' && !told) person += ' (group)';
  else if (chat.kind === 'channel') person = null; // channels and public groups: only my own messages count
  const end = chat.kind === 'group' ? ' (group)' : '';
  if (life.leave && (life.leave.kinds.has(what) || [person, ...chat.names.map(([, was]) => was && was + end)].some((one) => one && life.leave!.chats.has(one)))) return null; // I took it out
  const [mine, order] = [chat.calledMe(life.me), chat.order()];
  const rows = chat.kind !== 'one' ? [] : order.map((n): Turn => [chat.day[n], mine.get(chat.who[n])!, chat.said[n], chat.at[n]]);
  if (told && chat.kind !== 'channel') for (const [, was] of chat.names) if (was && realName(was)) life.overlap!.alsoNamed(life, was + end, told);
  if (name && !told && chat.kind !== 'channel') for (const [, was] of chat.names) if (was && was !== name) life.renamed.set(was + end, name + end);
  const people = person ? [person] : [];
  for (const n of order) {
    const into = life.at(what, chat.day[n], person);
    into.message(chat.day[n], person, mine.get(chat.who[n])!);
    into.hold(what, chat.day[n], people);
    if (each) bump(into.read, what);
  }
  if (!each) bump(life.read, what);
  if (!person || chat.kind === 'channel') return person;
  const into = life.overlap ? new FileLife() : life;
  // a chat of two people that doesn't say which one is me: each line is its writer's, and none is a reply of mine
  const unknown = chat.kind === 'one' && mine.size > 1 && ![...mine.values()].some(Boolean);
  if (chat.kind === 'one' && !unknown) into.conversation(person, rows);
  else into.inGroup(person, order.map((n) => [chat.day[n], mine.get(chat.who[n])! ? '' : writer(chat, n), chat.said[n], chat.at[n]]));
  if (into === life) return person;
  for (const reply of into.replies) life.at(what, reply[0], person).replies.push(reply);
  for (const line of into.said) life.at(what, line[0], person).said.push(line);
  return person;
}

// ---------- dates ----------

/** A date from a Unix timestamp (seconds or milliseconds) or an ISO string, as YYYY-MM-DD. */
export function dayOf(value: unknown): string | null {
  if (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))) {
    const number = Number(value);
    const ms = (number > 1e11 ? number / 1000 : number) * 1000;
    const t = new Date(ms);
    if (!Number.isFinite(ms) || Number.isNaN(t.getTime())) return null;
    const year = t.getUTCFullYear();
    if (year < 1 || year > 9999) return null;
    return `${String(year).padStart(4, '0')}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  return null;
}

/** A real calendar day, or null (datetime(year, month, day) in Python). */
function realDate(year: number, month: number, day: number): string | null {
  if (!(year >= 1 && year <= 9999 && month >= 1 && month <= 12 && day >= 1)) return null;
  const days = [31, (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day > days[month - 1]) return null;
  return `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`;
}

/** The day in "2024-03-05 08:10", "2024.03.05", "Mar 5, 2024, 8:10 AM" or "05.03.2024 08:10". */
export function stampDay(value: string | undefined): string | null {
  const text = (value || '').trim();
  let found = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/.exec(text);
  if (found) return realDate(Number(found[1]), Number(found[2]), Number(found[3]));
  found = /^([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4})/.exec(text);
  const title = found ? found[1][0].toUpperCase() + found[1].slice(1).toLowerCase() : '';
  if (found && SHORT.includes(title)) return realDate(Number(found[3]), SHORT.indexOf(title) + 1, Number(found[2]));
  found = /^(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(text);
  if (!found) return null;
  return realDate(Number(found[3]), Number(found[2]), Number(found[1]));
}

// ---------- the readers ----------

type Json = Record<string, unknown>;
const isDict = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string => (typeof value === 'string' ? value : value == null ? '' : String(value));
const dict = (value: unknown): Json => (isDict(value) ? value : {});

/** Counter.most_common(1)[0][0], or undefined. A tie goes to the one seen first. */
function mostCommon(counter: Counter): string | undefined {
  let best: string | undefined;
  for (const [key, n] of counter) if (best === undefined || n > (counter.get(best) as number)) best = key;
  return best;
}

/** The words of a Telegram message: plain text is a string, text with links or bold is a list of parts. A forwarded
 * message is someone else's words, so it counts as a message without words. */
function telegramText(message: Json): string {
  if (truthy(message.forwarded_from) || truthy(message.forwarded_from_id)) return '';
  const said = message.text;
  if (Array.isArray(said)) return said.map((part) => (typeof part === 'string' ? part : isDict(part) ? text(part.text || '') : '')).join('');
  return typeof said === 'string' ? said : '';
}

const TELEGRAM_KINDS = new Map<unknown, Kind>([['personal_chat', 'one'], ['private_group', 'group'], ['private_supergroup', 'group']]);

/** Who I am in a chat with one person that was exported by itself: it has their number, so the other one who writes is me. */
function meIn(chat: Json): string | null {
  if (TELEGRAM_KINDS.get(chat.type) !== 'one' || !chat.id) return null;
  const who = [...new Set(list(chat.messages).map((message) => text(dict(message).from_id || '')).filter(Boolean))];
  const them = `user${text(chat.id)}`;
  return who.length === 2 && who.includes(them) ? (who.find((one) => one !== them) as string) : null;
}

export function telegram(life: FileLife, data: Json): void {
  const info = dict(data.personal_information);
  let owner: string | null = info.user_id ? `user${text(info.user_id)}` : null;
  if (info.first_name) life.me.add(casefold(`${text(info.first_name)} ${text(info.last_name ?? '')}`.trim()));
  if (isDict(data.chats) && !Array.isArray(data.chats.list)) throw new Error('not a Telegram export'); // Python: KeyError
  const chats = isDict(data.chats) ? list(data.chats.list) : [data];
  if (!owner && !life.me.size) {
    // the one who writes in every chat is the owner
    const senders: Counter = new Map();
    for (const chat of chats) {
      const seen = new Set<string>();
      for (const message of list(dict(chat).messages)) {
        const from = dict(message).from_id;
        if (from) seen.add(text(from));
      }
      for (const from of seen) bump(senders, from);
    }
    owner = senders.size && chats.length > 1 ? (mostCommon(senders) as string) : null;
  }
  owner ??= chats.length === 1 ? meIn(dict(chats[0])) : null;
  const what = 'Telegram chats';
  const store = copiesOf(life).chats(what, (chat) => toldChat(life, what, chat));
  const found: [Kind, Json, Line[], Map<string, string>][] = [];
  let made = 0;
  for (const chat of chats.map(dict)) {
    const kind = TELEGRAM_KINDS.get(chat.type) ?? 'channel';
    const rows: Line[] = [];
    const called = new Map<string, string>();
    for (const message of list(chat.messages).map(dict)) {
      const day = dayOf(message.date);
      if (message.type !== 'message' || !day) continue;
      const who = text(message.from_id || message.from || '');
      if (kind === 'channel' && who !== owner && !life.me.has(casefold(text(message.from)))) continue;
      if (!called.has(who)) called.set(who, text(message.from));
      const at = clock(message.date_unixtime || message.date);
      rows.push([at, day, who, chatText(telegramText(message)), (message.id as number | undefined) ?? null]);
      if (at !== null && at > made) made = at;
      life.gives(what, day);
    }
    found.push([kind, chat, rows, called]);
  }
  for (const [kind, chat, rows, called] of found) {
    const name = text(chat.name);
    const number = text(chat.id || name || '');
    const key = number ? telegramChat(store, owner, number, called) : null;
    store.add(key, name, rows, { kind, mine: owner ? [owner] : [], called, made, look: false });
  }
}

/** How the store knows this chat. The same friend writes to two accounts of mine: those are two chats. A chat exported by
 * itself doesn't say whose account it is, so there it goes by who writes in it. */
function telegramChat(store: Chats, owner: string | null, number: string, called: Map<string, string>): string {
  const alone = ` ${number}`;
  if (owner) {
    const key = `${owner} ${number}`;
    return !store.keys.has(key) && store.keys.get(alone)?.some((chat) => chat.who.includes(owner)) ? alone : key;
  }
  for (const who of called.keys()) if (store.keys.has(`${who} ${number}`)) return `${who} ${number}`;
  return alone;
}

/** The start of a line that starts a message or a notice: its day, a word before the hour, the hour and the minute. Most
 * regions write "12/24/26, 9:14 PM", "[24.12.2026, 21:14:33]" or "2027/2/3 09:05". */
const WHATSAPP_STAMP = /^\u200e?\[?(\d{1,4}[./-]\d{1,2}[./-]\d{2,4}|\d{4}[./-]\d{1,2}[./-]\d),?\s+()(\d{1,2}):(\d{2})/;
/** The others, tried only on a file with no message like the ones above: "24.12.2026 21.14" in Denmark and Indonesia,
 * "24.12.2026 klo 21.14" in Finland, "2026. 12. 24. 21:14" in Hungary, "2026. 12. 24. 오후 9:14" in Korea, "2026/12/24
 * 晚上9:14" in Taiwan, and with Arabic digits, which are made plain before, and the marks of direction that go with them. */
const WHATSAPP_STAMP_THERE =
  /^[\u200e\u200f]*\[?(\d{1,4}[\u200e\u200f]?[./-] ?\d{1,2}[\u200e\u200f]?[./-] ?\d{2,4}|\d{4}[./-] ?\d{1,2}[./-] ?\d)[.,\u060c]{0,2}\s+(?:([^\s\d:]{1,4})\s*)?(\d{1,2})[.:](\d{2})/;
/** What follows: the seconds, the half of the day, and who wrote it. */
const WHATSAPP_WHO = /^(?::\d{2})?\s*([AaPp]\.?\s?[Mm]\.?)?\]?\s*(?:[-\u2013]\s*)?([^:]{1,60}?):\s/;
const WHATSAPP_WHO_THERE = /^(?:[.:]\d{2})?\s*([AaPp]\.?\s?[Mm]\.?|[\u0645\u0635](?=[\s\]]))?\]?\s*(?:[-\u2013]\s*)?([^:]{1,60}?):\s/;
/** The later half of the day in Korean, Chinese, Japanese and Arabic, and the earlier one. */
const LATER_HALF = /^(?:오후|下午|晚上|傍晚|中午|午後|\u0645|[Pp])/;
const EARLIER_HALF = /^(?:오전|上午|早上|清晨|凌晨|午前|\u0635|[Aa])/;
const plainDigits = (line: string) => line.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) & 15));

/** What a line starts: null when it goes on with the message before it, 'a notice' when nobody wrote it, else its day in
 * three parts, the hour, the minute, "p", "a" or "" for the half of the day, who wrote it, and what. `there`: read the
 * way the other regions write it. */
function whatsappLine(line: string, there: boolean): string[] | 'a notice' | null {
  const read = there ? plainDigits(line) : line;
  const stamp = (there ? WHATSAPP_STAMP_THERE : WHATSAPP_STAMP).exec(read);
  if (!stamp) return null;
  const who = (there ? WHATSAPP_WHO_THERE : WHATSAPP_WHO).exec(read.slice(stamp[0].length));
  if (!who) return 'a notice';
  const half = who[1] || stamp[2] || '';
  return [...stamp[1].split(/[\u200e\u200f]?[./-] ?/), stamp[3], stamp[4], LATER_HALF.test(half) ? 'p' : EARLIER_HALF.test(half) ? 'a' : '', who[2], line.slice(stamp[0].length + who[0].length)];
}

/** A message without words: a picture left out of the export ("<Media omitted>", "image omitted", "<attached: …>"), a
 * deleted one, a call. On an iPhone all that WhatsApp says itself starts with an invisible sign, with another one in
 * Arabic, Hebrew and Urdu. */
const WHATSAPP_NO_WORDS =
  /^[\u202a-\u202e]*[\u200e\u200f]|^<[^<>]*>$|^(?:image|video|audio|sticker|gif|document|contact card) omitted$|^(?:this message was deleted|you deleted this message|данное сообщение удалено|вы удалили данное сообщение)\.?$/i;
/** What it puts behind somebody's words: "<This message was edited>" in the phone's language, and the file that came with
 * them, "look <attached: 00000012-PHOTO-2026-03-04.jpg>", each after such a sign. */
const WHATSAPP_BEHIND = /\s*(?:[\u200e\u200f]<[^<>\n]+>|<This message was edited>)\s*$/;
/** On Android a file's name stands first, "IMG-20260304-WA0003.jpg (file attached)", and what was written to it below. */
const WHATSAPP_FILE = /^[\u200e\u200f]?(?:IMG|VID|PTT|AUD|STK|DOC)-\d{8}-WA\d{4,}\.\w+ \([^()\n]+\)\s*/;

/** What somebody wrote, without what WhatsApp adds to it. */
function whatsappWords(text: string): string {
  if (WHATSAPP_NO_WORDS.test(text.trim())) return '';
  return text.replace(WHATSAPP_FILE, '').replace(WHATSAPP_BEHIND, '');
}

/** (day, sender, text, its time in seconds) for every message. The date order (day first or month first) is worked out
 * from the file itself. A message can run over several lines; a notice ("Pat changed the subject") belongs to no one. */
export function whatsappMessages(content: string): [string, string, string, number][] {
  const rows: string[][] = [];
  const lines = splitLines(content);
  const there = !lines.some((line) => Array.isArray(whatsappLine(line, false)));
  for (const line of lines) {
    const row = whatsappLine(line, there);
    if (Array.isArray(row)) rows.push(row);
    else if (rows.length && row === null) rows[rows.length - 1][7] += `\n${line}`;
  }
  if (!rows.length) return [];
  let monthFirst = rows.some((row) => row[5]) && !rows.some((row) => Number(row[0]) > 12);
  if (rows.some((row) => Number(row[1]) > 12)) monthFirst = true;
  if (rows.some((row) => Number(row[0]) > 12 && row[0].length <= 2)) monthFirst = false;
  const out: [string, string, string, number][] = [];
  for (const row of rows) {
    const [a, b] = row;
    let year = row[2];
    let month: string;
    let day: string;
    if (a.length === 4) [year, month, day] = [a, b, year];
    else {
      [month, day] = monthFirst ? [a, b] : [b, a];
      if (year.length === 2) year = `20${year}`;
    }
    if (Number(year) > 2400) year = String(Number(year) - 543); // an iPhone in Thailand counts the years its own way
    if (Number(year) < 2009) continue; // before WhatsApp: a calendar I don't know, as in Iran
    const date = realDate(Number(year), Number(month), Number(day));
    const half = row[5];
    const hour = half ? (Number(row[3]) % 12) + (half === 'p' ? 12 : 0) : Number(row[3]); // 12 AM is 0, 12 PM is 12
    const at = Date.UTC(Number(year), Number(month) - 1, Number(day), hour, Number(row[4])) / 1000;
    if (date) out.push([date, row[6].trim(), whatsappWords(row[7]), at]);
  }
  return out;
}

const CHAT_NAME = [
  /^(?:whatsapp[ -]?chatt?|chat de whatsapp|conversa do whatsapp|discussion whatsapp|chat whatsapp|czat whatsapp|чат whatsapp)\s*(?:with|con|com|mit|avec|met|med|z|с контактом|с|з|-)\s+(.+)$/i,
  /^whatsapp chat\s*-\s*(.+)$/i,
  /^(.+?)\s+ile whatsapp sohbeti$/i,
];

function baseName(name: string): string {
  return name.split('/').pop() ?? name;
}
function stemOf(name: string): string {
  const base = baseName(name);
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(0, dot) : base;
}
function parentName(name: string): string {
  const parts = name.split('/');
  return parts.length > 1 ? parts[parts.length - 2] : '';
}

/** What a browser or a phone adds to a file it already has: "WhatsApp Chat with Leo (1).txt". */
const TWICE = /\s*\(\d{1,2}\)$/;

/** The chat's name from its file, or null. iPhone exports (_chat.txt) carry it on their folder, or on the zip they came in
 * ("WhatsApp Chat - Sam.zip"). */
export function whatsappChatName(name: string): string | null {
  for (const candidate of [stemOf(name), parentName(name).replace(TWICE, '').replace(/\.zip$/i, '')]) {
    for (const pattern of CHAT_NAME) {
      const match = pattern.exec(candidate.trim().replace(TWICE, ''));
      if (match) return match[1].trim();
    }
  }
  return null;
}

/** The chat's name as the people in it are called. Files on an iPhone calls the second copy of a chat "WhatsApp Chat - Zoe
 * Park 2.zip": when Zoe Park writes in it and nobody called Zoe Park 2 does, it is Zoe's. */
function nameInside(name: string | null, rows: [string, string, string, number][]): string | null {
  const plain = name?.replace(/ \d{1,2}$/, '') ?? null;
  return plain !== name && rows.some((row) => row[1] === plain) && !rows.some((row) => row[1] === name) ? plain : name;
}

/** Whether nobody has written in a chat yet: its file is empty, or has only notices ("Messages are encrypted"). */
function nobodyWrote(content: string): boolean {
  const lines = splitLines(content).filter((line) => line.trim()).map((line) => whatsappLine(line, false) ?? whatsappLine(line, true));
  return !lines.length || (lines.includes('a notice') && !lines.some((line) => Array.isArray(line)));
}

/** One chat of many: if it can't be read it is counted as unreadable, and the others are still read. */
function one(life: FileLife, kind: string, read: () => void): void {
  try {
    read();
  } catch {
    bump(life.skipped, `unreadable ${kind}`);
  }
}

/** All WhatsApp chats together: the one who writes in a chat called after somebody else is me, or whoever writes in most of
 * them (unless my name was given). They can be copies of each other. */
export function whatsapp(life: FileLife, files: [string, string][]): void {
  const what = 'WhatsApp chats';
  if (!files.length) return;
  const chats = copiesOf(life).chats(what, (chat) => one(life, '.txt', () => toldWhatsapp(life, chat)), 60);
  for (const [name, content] of files) {
    life.from = name.split('/')[0];
    const rows = whatsappMessages(content);
    if (!rows.length) {
      if (!nobodyWrote(content)) bump(life.skipped, "WhatsApp chats with dates Selfkeeper can't read");
      continue;
    }
    for (const [day] of rows) life.gives(what, day);
    const chat = chats.add(null, nameInside(whatsappChatName(name), rows), rows.map(([day, sender, said, at]): Line => [at, day, sender, chatText(said), null]));
    chat.unnamed ||= stemOf(name);
    chat.files.add(life.from);
  }
  findMeByTitle(life.me, chats);
  findMe(life.me, [chats]);
}

function toldWhatsapp(life: FileLife, chat: Chat): void {
  const mine = chat.calledMe(life.me);
  const senders: Counter = new Map();
  for (const who of chat.who) bump(senders, who);
  const others = [...senders].filter(([who]) => !mine.get(who)).sort((a, b) => b[1] - a[1]).map(([who]) => who);
  chat.kind ??= others.length >= (life.me.size ? 2 : 3) ? 'group' : 'one'; // more than one other person writes: a group
  if (others.length && others[0] !== THEM) chat.unnamed = others[0];
  const person = toldChat(life, 'WhatsApp chats', chat);
  if (person) life.singly.set(person, [...new Set([...(life.singly.get(person) ?? []), ...chat.files])]);
}

/** One visit, known by the minute it began: Google may have learned a better name for the place since. */
function visitTo(life: FileLife, day: string, name: string, town: string | null, spot: string, start: unknown): number {
  const at = instant(start);
  const what = 'location history files';
  life.gives(what, day);
  if (!copiesOf(life).fresh('visits', at === null ? `${day} ${name}` : String(Math.floor(at / 60)))) return 0;
  const into = life.at(what, day);
  bump(inner(into.visits, day.slice(0, 7)), name);
  into.locate(day, town, 0, spot);
  into.hold(what, day);
  return 1;
}

export function locationHistory(life: FileLife, data: Json, towns: Towns): number {
  let found = 0;
  for (const item of list(data.timelineObjects).map(dict)) {
    // Takeout's Semantic Location History
    const visit = item.placeVisit;
    if (!visit) continue;
    const place = dict(dict(visit).location);
    const duration = dict(dict(visit).duration);
    const day = dayOf(duration.startTimestamp || duration.startTimestampMs);
    const [lat, lon] = [(Number(place.latitudeE7) || 0) / 1e7, (Number(place.longitudeE7) || 0) / 1e7];
    const town = towns.placeName(lat, lon);
    const name = text(place.name) || town;
    if (day && name) found += visitTo(life, day, name, town, towns.spotOf(town, lat, lon), duration.startTimestamp || duration.startTimestampMs);
  }
  for (const segment of list(data.semanticSegments).map(dict)) {
    // the newer Timeline export from the phone
    const visit = segment.visit;
    const day = dayOf(segment.startTime);
    const latlng = text(dict(dict(dict(visit).topCandidate).placeLocation).latLng);
    const numbers = latlng.match(/-?\d+(?:\.\d+)?/g) ?? [];
    if (day && numbers.length === 2) {
      const [lat, lon] = numbers.map(Number);
      const name = towns.placeName(lat, lon);
      if (name) found += visitTo(life, day, name, name, towns.spotOf(name, lat, lon), segment.startTime);
    }
  }
  if (found) bump(life.at('location history files', '').read, 'location history files');
  return found;
}

/** Posts from one file. */
function posted(life: FileLife, rows: Thing[]): void {
  for (const [, value] of rows) life.gives(`${value[1]} posts`, value[0]);
  copiesOf(life).things('posts', rows, (value) => written(life, 'posts', `${value[1]} posts`)(value));
}

/** The last time in a file: how new this copy is. */
function latest(stamps: unknown[]): number {
  let last = 0;
  for (const stamp of stamps) last = Math.max(last, instant(stamp) ?? 0);
  return last;
}

export function facebookPosts(life: FileLife, items: unknown[]): void {
  const rows: Thing[] = [];
  const made = latest(items.map((item) => dict(item).timestamp));
  for (const item of items.map(dict)) {
    const day = dayOf(item.timestamp);
    const texts = list(item.data)
      .filter((part) => isDict(part) && part.post)
      .map((part) => readable(text((part as Json).post)));
    if (day && texts.length) rows.push([`Facebook ${text(item.timestamp)}`, [day, 'Facebook', texts.join(' ')], texts.join(' '), made]);
  }
  posted(life, rows);
}

export function instagramPosts(life: FileLife, items: unknown[]): void {
  const rows: Thing[] = [];
  for (const item of items.map(dict)) {
    const media = list(item.media);
    const first = dict(media[0]);
    const stamp = item.creation_timestamp || (media.length ? first.creation_timestamp : null);
    const day = dayOf(stamp);
    const caption = readable(text(item.title || (media.length ? first.title : '') || ''));
    if (day) rows.push([`Instagram ${text(stamp)}`, [day, 'Instagram', caption || '(a post without a caption)'], caption, instant(stamp) ?? 0]);
  }
  const made = rows.reduce((last, row) => Math.max(last, row[3] as number), 0);
  posted(life, rows.map(([id, value, words]) => [id, value, words, made]));
}

/** What Meta writes in place of a picture or a reaction: not anyone's words. */
const META_NO_WORDS = /^(?:.{0,80} sent an attachment\.|Reacted .{0,16} to your message ?|Liked a message)$/;

/** Messenger and Instagram chats (message_1.json in each chat's folder; a long chat goes on in message_2.json). Whoever is
 * in every chat is me. A chat's folder ends in its number, which stays the same in every copy. An encrypted chat, from
 * Facebook's second file (slim), has no such number, so it finds the older part of the chat by its name. */
export function metaThreads(life: FileLife, threads: [string, Json][]): void {
  const stores: Chats[] = [];
  for (const [name, data] of threads) one(life, '.json', () => {
    life.from = name.split('/')[0];
    const where = name.toLowerCase().includes('instagram') ? 'Instagram chats' : 'Messenger chats';
    const people = list(data.participants).map((p) => readable(text(dict(p).name)));
    const folder = text(data.thread_path).replace(/\/+$/, '').split('/').pop() || parentName(name);
    const number = /_(\d+)$/.exec(folder) ?? /_(\d+)$/.exec(parentName(name));
    const rows: Line[] = [];
    for (const message of list(data.messages).map(dict)) {
      const day = dayOf(message.timestamp_ms);
      if (!day) continue;
      const said = typeof message.content === 'string' ? readable(message.content) : '';
      rows.push([clock(message.timestamp_ms), day, readable(text(message.sender_name)), META_NO_WORDS.test(said) ? '' : chatText(said), null]);
      life.gives(where, day);
    }
    rows.sort((a, b) => (a[0] as number) - (b[0] as number)); // Meta lists the newest message first
    const store = copiesOf(life).chats(where, (chat) => one(life, '.json', () => toldThread(life, where, chat)));
    if (!stores.includes(store)) stores.push(store);
    if (data.encrypted) for (const [, day] of rows) if (day > life.encrypted) life.encrypted = day;
    store.add(data.encrypted ? null : number ? number[1] : name.split('/').slice(0, -1).join('/'), readable(text(data.title || '')) || people.join(', '), rows, { people });
  });
  findMe(life.me, stores, (chat) => chat.name()[1]);
}

function toldThread(life: FileLife, where: string, chat: Chat): void {
  const [title, people] = chat.name();
  const others = people.filter((person) => !life.me.has(casefold(person)));
  chat.kind = people.length === 2 && others.length ? 'one' : 'group';
  if (chat.kind === 'one' || !title || title === people.join(', ')) chat.names = [[0, chat.kind === 'one' ? others[0] : others.slice(0, 3).join(', '), people]];
  toldChat(life, where, chat);
}

const TWEET_DATE = /^([A-Za-z]{3}) ([A-Za-z]{3}) (\d{1,2}) (\d{1,2}):(\d{1,2}):(\d{1,2}) ([+-]\d{4}) (\d{4})$/;

/** X/Twitter archive (data/tweets.js). Retweets are other people's words, so they're left out. */
export function twitter(life: FileLife, content: string): void {
  const start = content.indexOf('=');
  if (start < 0) throw new Error('not an X archive');
  const items = JSON.parse(content.slice(start + 1)) as unknown[];
  const rows: Thing[] = [];
  for (const raw of items) {
    const item = dict(raw);
    const tweet = 'tweet' in item ? dict(item.tweet) : item;
    const words = text(tweet.full_text || tweet.text || '');
    const when = TWEET_DATE.exec(text(tweet.created_at));
    const month = when ? SHORT.indexOf(when[2][0].toUpperCase() + when[2].slice(1).toLowerCase()) + 1 : 0;
    const day = when && month ? realDate(Number(when[8]), month, Number(when[3])) : null;
    if (!day) continue;
    const number = `X ${text(tweet.id_str || tweet.id || tweet.created_at)}`;
    if (words.startsWith('RT @')) {
      if (copiesOf(life).fresh('retweets', number)) bump(life.at('retweets left out', day).read, 'retweets left out');
      continue;
    }
    rows.push([number, [day, 'X', unescapeHtml(words)], words, 0]);
  }
  posted(life, rows);
}

export function calendarEvents(life: FileLife, content: string): void {
  const unfolded = content.replace(/\r+\n/g, '\n').replace(/\n[ \t]/g, ''); // long lines are folded in .ics files
  const rows: Thing[] = [];
  for (const block of unfolded.matchAll(/BEGIN:VEVENT([\s\S]*?)END:VEVENT/g)) {
    const start = /^DTSTART[^:\n]*:((\d{4})(\d{2})(\d{2})[^\n]*)/m.exec(block[1]);
    const summary = /^SUMMARY[^:\n]*:([^\n]*)$/m.exec(block[1]);
    if (!start) continue;
    const day = `${start[2]}-${start[3]}-${start[4]}`;
    const title = summary ? summary[1].trim().replace(/\\([,;\\])/g, '$1').replace(/\\n/g, ' ') : '(no title)';
    const number = /^UID[^:\n]*:([^\n]*)$/m.exec(block[1]);
    const once = /^RECURRENCE-ID[^:\n]*:([^\n]*)$/m.exec(block[1]); // one date of a repeating event that was changed
    let edited = '';
    for (const [, when] of block[1].matchAll(/^(?:LAST-MODIFIED|DTSTAMP)[^:\n]*:([^\n]*)$/gm)) if (when.trim() > edited) edited = when.trim();
    rows.push([number ? `${number[1].trim()} ${once ? once[1].trim() : ''}` : `${start[1].trim()} ${title}`, [day, title], title, edited]);
    life.gives('calendar events', day);
  }
  // an event that moved keeps its title, one that was renamed keeps its day: with neither, the number is no proof
  copiesOf(life).things('calendar', rows, written(life, 'calendar', 'calendar events'), (was, now) => was[0] === now[0] || was[1] === now[1]);
}

/** Both of Spotify's files: the "extended" one, and "account data" with the last year only, which gives the time to the
 * minute. A song is known by the minute it ended and how long it played, so a year that is in both counts once. */
export function spotify(life: FileLife, items: unknown[]): void {
  const what = 'songs played (Spotify)';
  for (const item of items.map(dict)) {
    const artist = text(item.master_metadata_album_artist_name || item.artistName);
    const ended = text(item.ts || item.endTime || '');
    const day = dayOf(item.ts || ended.slice(0, 10));
    const at = instant(ended);
    const played = Number(item.ms_played || item.msPlayed || 0) || 0;
    const minutes = played / 60000;
    if (!artist || !day || minutes < 0.5) continue;
    life.gives(what, day);
    if (!copiesOf(life).fresh('songs', `${at === null ? ended : Math.floor(at / 60)} ${played}`)) continue;
    const into = life.at(what, day);
    bump(inner(into.music, day.slice(0, 7)), artist, minutes);
    bump(into.read, what);
    into.hold(what, day);
  }
}

/** Google's "My Activity" files from Takeout: videos watched on YouTube, and what was searched for. One download can have
 * the same video twice, in YouTube's own history and in My Activity: it is known by the second and the video. */
export function youtube(life: FileLife, items: unknown[]): void {
  if (items.some((item) => dict(item).header === 'Gemini Apps')) return geminiChats(life, items);
  for (const item of items.map(dict)) {
    const title = text(item.title ?? '');
    const day = dayOf(item.time);
    const second = instant(item.time) ?? text(item.time);
    if (title.startsWith('Searched for ') && !item.details) {
      const words = squash(title.slice('Searched for '.length));
      if (!day) continue;
      life.gives('searches', day);
      if (!copiesOf(life).fresh('searches', `${second} ${words}`)) continue;
      const into = life.at('searches', day);
      bump(inner(into.searches, day.slice(0, 7)), words.slice(0, 120));
      bump(into.read, 'searches');
      into.hold('searches', day);
      continue;
    }
    if (item.details || !list(item.subtitles).length || !title.startsWith('Watched')) continue; // ads, removed videos, pages
    if (!day) continue;
    const what = 'YouTube videos watched';
    life.gives(what, day);
    const video = /[?&]v=([\w-]+)/.exec(text(item.titleUrl));
    if (!copiesOf(life).fresh('videos', `${second} ${video ? video[1] : title}`)) continue;
    const first = dict(list(item.subtitles)[0]);
    const into = life.at(what, day);
    bump(inner(into.watched, day.slice(0, 7)), 'name' in first ? text(first.name) : 'YouTube');
    bump(into.read, what);
    into.hold(what, day);
  }
}

/** Both of Netflix's files: the list on its website (a day for each title), and the copy I can ask for (the time, and whose
 * profile it was). What is in both counts once, a day apart at most. */
export function netflix(life: FileLife, content: string): void {
  const what = 'Netflix titles watched';
  const put = (full: string, day: string) => {
    const into = life.at(what, day);
    bump(inner(into.watched, day.slice(0, 7)), full.split(':')[0].trim()); // "Dark: Season 1: Secrets" is Dark
    bump(into.read, what);
    into.hold(what, day);
  };
  const days = copiesOf(life).nearDays('netflix', put);
  for (const row of csvRecords(content)) {
    const full = (row.Title || '').trim().replace(/\s*\(Episode \d+\)$/, '');
    const started = (row['Start Time'] || '').trim();
    const stamp = started || (row.Date || '').trim();
    let day: string | null = null;
    let parts: string[];
    if (/^\d{4}-\d{2}-\d{2}/.test(stamp)) day = stamp.slice(0, 10);
    else if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(stamp)) {
      parts = stamp.split('/'); // the website's file: month/day/year
      day = `${parts[2].length === 2 ? `20${parts[2]}` : parts[2]}-${pad(Number(parts[0]))}-${pad(Number(parts[1]))}`;
    } else if (/^\d{1,2}\.\d{1,2}\.\d{2,4}$/.test(stamp)) {
      parts = stamp.split('.'); // day.month.year in many countries
      day = `${parts[2].length === 2 ? `20${parts[2]}` : parts[2]}-${pad(Number(parts[1]))}-${pad(Number(parts[0]))}`;
    }
    if (!full.split(':')[0].trim() || !day) continue;
    life.gives(what, day);
    if (!started) {
      if (copiesOf(life).fresh('netflix days', `${day} ${full}`)) days.rows.push([full, day]);
    } else if (copiesOf(life).fresh('netflix times', `${started} ${row['Profile Name'] || ''} ${full}`)) {
      bump(days.timed, `${day} ${full}`);
      put(full, day);
    }
  }
}

/** A book one file knows the day of is not undated because another file doesn't: it leaves the list. Run once every file
 * has been read, so the order they came in never matters (selfkeeper.py: dated_after_all). */
function datedAfterAll(life: FileLife): void {
  if (!life.undatedBooks.length) return;
  const dated = new Map<string, string[]>();
  for (const books of life.books.values()) for (const [, title, author] of books) dated.set(casefold(title), [...(dated.get(casefold(title)) ?? []), casefold(author ?? '')]);
  const left = life.undatedBooks.filter(([title, author]) => !dated.get(casefold(title))?.some((by) => !by || !author || by === casefold(author)));
  if (left.length === life.undatedBooks.length) return;
  life.undatedBooks = left;
  if (left.length) life.read.set('books read without a date', left.length);
  else life.read.delete('books read without a date');
}

/** A book I read, no one knows when: once, however many files name it. */
function undatedBook(life: FileLife, title: string, author: string): void {
  if (life.undatedBooks.some(([t, a]) => t === title && a === author)) return;
  life.undatedBooks.push([title, author]);
  bump(life.read, 'books read without a date');
}

export function goodreads(life: FileLife, content: string): void {
  if (life.leave?.kinds.has('books read')) return; // StoryGraph may have the same books: this one doesn't stand in its way
  for (const row of csvRecords(content)) {
    const stamp = (row['Date Read'] || '').trim().replace(/\//g, '-');
    if (/^\d{4}-\d{2}-\d{2}/.test(stamp) && row.Title) {
      const day = stamp.slice(0, 10);
      life.gives('books read', day);
      const known = !copiesOf(life).fresh('books', `${day} ${casefold((row['Book Id'] || row.Title).trim())}`);
      if (!copiesOf(life).fresh('titles', `${day} ${casefold(row.Title.trim())}`) || known) continue; // StoryGraph may have it too
      const into = life.at('books read', day);
      add(into.books, day.slice(0, 7), [day, row.Title.trim(), (row.Author || '').trim()]);
      bump(into.read, 'books read');
      into.hold('books read', day);
    } else if (row.Title && (row['Exclusive Shelf'] || '').trim() === 'read') {
      undatedBook(life, row.Title.trim(), (row.Author || '').trim()); // read, but Goodreads doesn't know when
    }
  }
}

const STORYGRAPH = 'books read (StoryGraph)';
/** StoryGraph's list of my books. "Dates Read" has each time I read it ("2023/05/01-2023/05/14, 2024/01/02"). */
export function storygraph(life: FileLife, content: string): void {
  if (life.leave?.kinds.has(STORYGRAPH)) return;
  for (const row of csvRecords(content)) {
    const title = (row.Title || '').trim();
    const author = (row.Authors || '').trim();
    if (!title || (row['Read Status'] || '').trim() !== 'read') continue;
    const times = (row['Dates Read'] || '').split(',').map((time) => time.split('-').pop()!);
    const days = [...times, row['Last Date Read']].map((time) => stampDay(time)).filter((day) => day !== null);
    if (!days.length) undatedBook(life, title, author);
    for (const day of new Set(days)) {
      life.gives(STORYGRAPH, day);
      if (!copiesOf(life).fresh('titles', `${day} ${casefold(title)}`)) continue;
      const into = life.at(STORYGRAPH, day);
      add(into.books, day.slice(0, 7), [day, title, author]);
      bump(into.read, STORYGRAPH);
      into.hold(STORYGRAPH, day);
    }
  }
}

/** Letterboxd: the diary of films I saw, and in another file what I wrote about them. */
export function letterboxd(life: FileLife, content: string): void {
  const what = 'films in my Letterboxd diary';
  const said: Thing[] = [];
  for (const row of csvRecords(content)) {
    const name = (row.Name || '').trim();
    const day = stampDay(row['Watched Date']) ?? stampDay(row.Date);
    if (!name || !day) continue;
    const link = (row['Letterboxd URI'] || '').trim() || name;
    if (row.Review !== undefined) {
      const words = squash(unescapeHtml(row.Review.replace(/<(?:br|\/?p)[^>]*>/gi, ' ').replace(/<[^>]*>/g, '')));
      if (words) said.push([`Letterboxd ${link}`, [day, `Letterboxd, on ${name}`, words], words, 0]);
      continue;
    }
    life.gives(what, day);
    if (!copiesOf(life).fresh('films', `${day} ${link}`)) continue;
    const into = life.at(what, day);
    bump(inner(into.watched, day.slice(0, 7)), name);
    bump(into.read, what);
    into.hold(what, day);
  }
  commented(life, said);
}

function monthOf(value: string | undefined): string | null {
  const v = (value || '').trim();
  let found = /^([A-Za-z]{3}) (\d{4})$/.exec(v);
  if (found) {
    const index = SHORT.findIndex((name) => name.toLowerCase() === found![1].toLowerCase());
    if (index >= 0) return `${found[2]}-${pad(index + 1)}`;
  }
  found = /^(\d{4})$/.exec(v);
  return found ? `${found[1]}-01` : null;
}

export function linkedinPositions(life: FileLife, content: string): void {
  const what = 'LinkedIn positions';
  const rows: Thing[] = [];
  for (const row of csvRecords(content)) {
    const company = (row['Company Name'] || '').trim();
    const title = (row.Title || '').trim();
    const started = monthOf(row['Started On']);
    const finished = monthOf(row['Finished On']);
    for (const month of [started, finished]) if (month) life.gives(what, month);
    // a job I had in June and left by December is one job
    if (started || finished) rows.push([`${company} ${started || title}`, [company, title, started || '', finished || ''], finished || '', 0]);
  }
  copiesOf(life).things('work', rows, ([company, title, started, finished]) => {
    const into = life.at(what, started || finished);
    if (started && company) add(into.work, started, [started, title ? `Started as ${title} at ${company}` : `Started at ${company}`]);
    if (finished && company) add(life.at(what, finished).work, finished, [finished, `Left ${company}`]);
    bump(into.read, what);
    for (const month of [started, finished]) if (month) life.at(what, month).hold(what, month);
  });
}

export function keepNote(life: FileLife, data: Json): void {
  if (data.isTrashed) return;
  const ms = Math.floor(Number(data.createdTimestampUsec ?? 0) / 1000);
  if (Number.isNaN(ms)) throw new Error('not a Keep note');
  const day = dayOf(ms || null);
  let note = text(data.title || '').trim() || squash(text(data.textContent || '')).slice(0, 120);
  if (!note && list(data.listContent).length) {
    note = list(data.listContent)
      .slice(0, 5)
      .map((item) => text(dict(item).text ?? ''))
      .join(', ');
  }
  if (!day || !note) return;
  life.gives('Keep notes', day);
  copiesOf(life).things('kept', [[text(data.createdTimestampUsec), [day, note], note, Number(data.userEditedTimestampUsec) || 0]], written(life, 'kept', 'Keep notes'));
}

/** The last 9 digits, so "+1 (555) 010-2345" and "5550102345" are the same person (selfkeeper.py: handle_key). */
export function handleKey(handle: string): string | null {
  const trimmed = handle.trim();
  if (trimmed.includes('@')) return casefold(trimmed);
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 ? digits.slice(-9) : null;
}

/** Android text messages saved by the "SMS Backup & Restore" app. Numbers never reach the page. */
export function textMessages(life: FileLife, content: string): void {
  const what = 'text messages';
  const chats = new Map<string, { name: string; rows: Line[] }>(); // the other side's number → their name and messages
  for (const sms of xmlElements(content, 'sms')) {
    const day = dayOf(sms.date);
    if (!day) continue;
    const known = sms.contact_name && sms.contact_name !== '(Unknown)' ? sms.contact_name : '';
    const chat = within(chats, handleKey(sms.address || '') || sms.address || known, () => ({ name: known, rows: [] }));
    chat.name ||= known;
    chat.rows.push([clock(sms.date), day, sms.type === '2' ? ME : THEM, chatText(sms.body || ''), null]);
    life.gives(what, day);
  }
  const store = copiesOf(life).chats(what, (chat) => toldChat(life, what, chat, true), 1);
  for (const [key, { name, rows }] of chats) {
    rows.sort((a, b) => (a[0] as number) - (b[0] as number));
    store.add(key, name, rows, { kind: 'one', look: false }).unnamed = 'an unknown number';
  }
}

export function instagramStories(life: FileLife, items: unknown[]): void {
  const rows: Thing[] = [];
  const made = latest(items.map((item) => dict(item).creation_timestamp));
  for (const item of items.map(dict)) {
    const day = dayOf(item.creation_timestamp);
    if (!day) continue;
    const words = squash(readable(text(item.title || '')));
    rows.push([text(item.creation_timestamp), [day, words], words, made]);
    life.gives('Instagram stories', day);
  }
  copiesOf(life).things('stories', rows, written(life, 'stories', 'Instagram stories'));
}

function commented(life: FileLife, rows: Thing[]): void {
  const service = (value: string[]) => `${value[1].split(',')[0]} comments`;
  for (const [, value] of rows) life.gives(service(value), value[0]);
  copiesOf(life).things('comments', rows, (value) => written(life, 'comments', 'comments I wrote', service(value))(value));
}

/** Comments I wrote on Instagram posts and reels: string_map_data with Comment, Media Owner and Time. */
export function instagramComments(life: FileLife, items: unknown[]): void {
  const rows: Thing[] = [];
  for (const item of items.map(dict)) {
    const fields = dict(item.string_map_data);
    const said = readable(text(dict(fields.Comment).value || ''));
    const stamp = dict(fields.Time).timestamp;
    const day = dayOf(stamp);
    const owner = readable(text(dict(fields['Media Owner']).value || ''));
    const words = squash(said);
    if (day && said.trim()) rows.push([`Instagram ${text(stamp)} ${words}`, [day, `Instagram${owner ? `, on ${owner}` : ''}`, words], words, 0]);
  }
  commented(life, rows);
}

/** Comments I wrote on Facebook (comments_v2). */
export function facebookComments(life: FileLife, items: unknown[]): void {
  const rows: Thing[] = [];
  const made = latest(items.map((item) => dict(item).timestamp));
  for (const item of items.map(dict)) {
    const day = dayOf(item.timestamp);
    const texts = list(item.data)
      .filter(isDict)
      .map((part) => readable(text(dict(part.comment).comment || '')));
    const said = squash(texts.join(' '));
    if (day && said) rows.push([`Facebook ${text(item.timestamp)}`, [day, 'Facebook', said], said, made]);
  }
  commented(life, rows);
}

/** Flo's own data download: the day each period started. */
export function flo(life: FileLife, data: Json): void {
  for (const cycle of list(dict(data.operationalData).cycles)) {
    const day = dayOf(text(dict(cycle).period_start_date || '').slice(0, 10));
    if (!day) continue;
    const what = 'periods (Flo)';
    life.gives(what, day);
    if (!copiesOf(life).fresh('periods', day)) continue;
    const into = life.at(what, day);
    add(into.periods, day.slice(0, 7), day);
    bump(into.read, what);
    into.hold(what, day);
  }
}

/** A ChatGPT export (conversations.json): when each conversation started and what it was called. */
export function aiChats(life: FileLife, items: unknown[]): void {
  const rows: Thing[] = [];
  for (const item of items.map(dict)) {
    const day = dayOf(item.create_time);
    if (!day) continue;
    const title = squash(text(item.title || '(no title)')).slice(0, 160);
    rows.push([text(item.conversation_id || item.id || item.create_time), [day, title], title, instant(item.update_time) ?? 0]);
    life.gives('AI chats', day);
  }
  copiesOf(life).things('asked', rows, written(life, 'asked', 'AI chats'));
}

/** A copy of my chats with Claude (conversations.json): when each began and what it was called, or what I asked first. */
export function claudeChats(life: FileLife, items: unknown[]): void {
  const what = 'chats with Claude';
  const rows: Thing[] = [];
  for (const item of items.map(dict)) {
    const day = dayOf(item.created_at);
    const first = list(item.chat_messages).map(dict).find((message) => message.sender === 'human');
    if (!day || !first) continue; // opened, and nothing asked
    const asked = list(first.content).map((part) => text(dict(part).text ?? '')).join(' ') || text(first.text ?? '');
    const title = squash(text(item.name || '')) || squash(asked) || '(no title)';
    rows.push([text(item.uuid || item.created_at), [day, cut(title, 160)], title, instant(item.updated_at) ?? 0]);
    life.gives(what, day);
  }
  copiesOf(life).things(what, rows, written(life, 'asked', what));
}

const PAUSE = 1800; // seconds without a question to Gemini: the next one begins another chat

/** What I asked Gemini, in Google's "My Activity": it lists every question. Those of one chat, or within half an hour of
 * each other where the file names no chat, are one, called by its first question. */
export function geminiChats(life: FileLife, items: unknown[]): void {
  const what = 'chats with Gemini';
  const asked: [at: number, day: string, words: string, chat: string][] = [];
  for (const item of items.map(dict)) {
    const [day, at, title] = [dayOf(item.time), instant(item.time), text(item.title ?? '')];
    if (!day || at === null || item.header !== 'Gemini Apps' || !title.startsWith('Prompted ')) continue;
    const links = [item.titleUrl, ...list(item.details).map((one) => dict(one).url)].map((url) => /gemini\.google\.com\/(?:u\/\d+\/)?app\/([\w-]+)/.exec(text(url))?.[1]);
    asked.push([at, day, squash(title.slice('Prompted '.length)), links.find(Boolean) ?? '']);
    life.gives(what, day);
  }
  asked.sort((a, b) => a[0] - b[0]);
  const rows: Thing[] = [];
  const known = new Set<string>();
  let last = -Infinity;
  for (const [at, day, words, chat] of asked) {
    if (chat ? !known.has(chat) : at - last > PAUSE) rows.push([chat || String(at), [day, cut(words, 160)], words, 0]);
    if (chat) known.add(chat);
    else last = at;
  }
  copiesOf(life).things(what, rows, written(life, 'asked', what));
}

// ---------- diaries ----------

/** A day and its time zone, as an app writes them: "2024-06-15T03:20:00Z" and "America/Los_Angeles" are June 14. Without
 * the zone, or on a phone that doesn't know it, the phone's own clock says which day it was. */
function dayThere(value: unknown, zone: string): string | null {
  const at = instant(value);
  if (at === null) return dayOf(value);
  const date = new Date(at * 1000);
  if (Number.isNaN(date.getTime())) return null;
  for (const timeZone of zone ? [zone, undefined] : [undefined]) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
      const part = (type: string) => parts.find((one) => one.type === type)!.value;
      return `${part('year').padStart(4, '0')}-${part('month')}-${part('day')}`;
    } catch {
      // not a zone this phone knows
    }
  }
  return dayOf(at);
}

/** What I wrote, out of Markdown: without its marks, pictures and empty lines. */
function plain(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .split('\n')
    .map((line) => squash(line.replace(/^\s*(?:#{1,6}|>)\s+/, '').replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/\\([\\`*_{}[\]()#+\-.!>|~])/g, '$1')))
    .filter(Boolean)
    .join('\n');
}

/** Day One's copy: a file for each of my journals. Where I was when I wrote it is a visit to that place. */
export function dayOne(life: FileLife, data: Json, towns: Towns): void {
  const what = 'Day One entries';
  const rows: Thing[] = [];
  for (const entry of list(data.entries).map(dict)) {
    const place = dict(entry.location);
    const day = dayThere(entry.creationDate, text(entry.timeZone || place.timeZoneName || ''));
    if (!day) continue;
    const words = plain(text(entry.text ?? ''));
    const [lat, lon] = [place.latitude, place.longitude];
    const town = typeof lat === 'number' && typeof lon === 'number' ? towns.placeName(lat, lon) : null;
    if (town) life.at(what, day).locate(day, town, 0, towns.spotOf(town, lat as number, lon as number));
    if (!words) continue; // a picture
    rows.push([text(entry.uuid || entry.creationDate), [day, words], words, text(entry.modifiedDate ?? '')]);
    life.gives(what, day);
  }
  copiesOf(life).things(what, rows, written(life, 'diary', what));
}

/** An entry of the Journey app: a small file for each. An entry without a place has 0 and 0 there, or a number no place has. */
export function journeyEntry(life: FileLife, data: Json, towns: Towns): void {
  const what = 'Journey entries';
  const day = dayThere(typeof data.date_journal === 'number' ? new Date(data.date_journal).toISOString() : data.date_journal, text(data.timezone ?? ''));
  const said = text(data.text ?? '');
  const words = plain(/<\w+[^>]*>/.test(said) ? unescapeHtml(said.replace(/<br\s*\/?>|<\/(?:p|li|div|h\d)>/gi, '\n').replace(/<[^>]*>/g, '')) : said);
  const [lat, lon] = [data.lat, data.lon];
  const town = typeof lat === 'number' && typeof lon === 'number' && (lat || lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? towns.placeName(lat, lon) : null;
  if (day && town) life.at(what, day).locate(day, town, 0, towns.spotOf(town, lat as number, lon as number));
  if (!day || !words) return;
  life.gives(what, day);
  copiesOf(life).things(what, [[text(data.id || data.date_journal), [day, words], words, text(data.date_modified ?? '').padStart(16, '0')]], written(life, 'diary', what));
}

/** One entry of Apple's Journal, a page for each. */
export function journalEntry(life: FileLife, name: string, html: string): void {
  const what = 'Journal entries';
  const entry = journalPage(baseName(name), html);
  if (!entry) throw new Error('not a Journal entry');
  const [day, words] = entry;
  if (!words) return; // only pictures
  life.gives(what, day);
  copiesOf(life).things(what, [[stemOf(baseName(name)), [day, words], words, 0]], written(life, 'diary', what));
}

// ---------- more chats ----------

/** Snapchat's chats (chat_history.json), with the names from friends.json: a chat goes by the other one's user name. Until
 * 2023 the file had two lists instead, what I got and what I sent, with an apostrophe written as on a web page. What says that a message was erased isn't a message. */
export function snapchat(life: FileLife, histories: [string, Json][], friends: Json[]): void {
  const what = 'Snapchat chats';
  if (!histories.length) return;
  const called = new Map<string, string>();
  for (const lists of friends) {
    for (const friend of Object.values(lists).flatMap(list).map(dict)) {
      const [user, name] = [text(friend.Username ?? ''), squash(text(friend['Display Name'] ?? ''))];
      if (user && name && !called.has(user)) called.set(user, name);
    }
  }
  const store = copiesOf(life).chats(what, (chat) => one(life, '.json', () => toldChat(life, what, chat)));
  for (const [file, data] of histories) one(life, '.json', () => {
    life.from = file.split('/')[0];
    const chats = new Map<string, { title: string; rows: Line[] }>();
    for (const [key, messages] of Object.entries(data)) {
      for (const message of list(messages).map(dict)) {
        const stamp = message['Created(microseconds)'] || message.Created; // milliseconds, whatever its name says
        const [day, kind] = [dayOf(stamp), text(message['Media Type'] ?? '').toUpperCase()];
        const now = 'IsSender' in message;
        const other = now ? key : text(message.From || message.To || '');
        if (!day || !other || kind.startsWith('STATUS')) continue;
        const mine = now ? message.IsSender === true : key.startsWith('Sent');
        const chat = within(chats, other, () => ({ title: squash(text(message['Conversation Title'] ?? '')), rows: [] }));
        chat.rows.push([clock(stamp), day, mine ? ME : text(message.From || other), kind === 'TEXT' ? chatText(now ? text(message.Content ?? message.Text ?? '') : unescapeHtml(text(message.Text ?? message.Content ?? ''))) : '', null]);
        life.gives(what, day);
      }
    }
    for (const [key, { title, rows }] of chats) {
      rows.sort((a, b) => (a[0] as number) - (b[0] as number)); // the newest message comes first in the file
      const others = [...new Set(rows.map((row) => row[2]))].filter((who) => who !== ME);
      const group = !!title || others.length > 1;
      const named = others.map((who) => called.get(who) ?? who);
      store.add(key, group ? title || named.slice(0, 3).join(', ') : (called.get(key) ?? key), rows, { kind: group ? 'group' : 'one', called });
    }
  });
}

/** Signal's name for someone: the one in my contacts, which is what my other chats call them, else the one I gave them there, their own, or
 * their number. */
function signalName(contact: Json): string {
  const nickname = dict(contact.nickname);
  const full = (given: unknown, family: unknown) => squash(`${text(given ?? '')} ${text(family ?? '')}`);
  return (
    full(contact.systemGivenName, contact.systemFamilyName) || full(nickname.given, nickname.family) || full(contact.profileGivenName, contact.profileFamilyName) || (contact.e164 ? `+${text(contact.e164)}` : '') || text(contact.username ?? '')
  );
}

/** What in a line of Signal's is a message of somebody. The rest is Signal's own: a call, a new member, a message that was deleted. */
const SIGNAL_SAID = ['standardMessage', 'directStoryReplyMessage', 'contactMessage', 'stickerMessage', 'viewOnceMessage', 'poll', 'giftBadge', 'paymentNotification'];

/** Signal's own export (main.jsonl): a line for each person, chat and message, first who, then the chats, then what was said. My notes to
 * myself and Signal's news are no chat with anyone. A last line that was cut off is left out. */
export function signal(life: FileLife, content: string): void {
  const what = 'Signal chats';
  const people = new Map<string, { name: string; key: string | null; group: boolean }>();
  const chats = new Map<string, { person: string; rows: Line[] }>();
  let ours = false;
  for (const line of content.split('\n')) {
    if (!line.trim()) continue;
    let frame: Json;
    try {
      frame = dict(JSON.parse(line));
    } catch {
      continue;
    }
    ours ||= 'backupTimeMs' in frame;
    if (!ours) break;
    const [who, chat, item] = [dict(frame.recipient), dict(frame.chat), dict(frame.chatItem)];
    if (who.id) {
      const contact = dict(who.contact);
      if (isDict(who.contact)) people.set(text(who.id), { name: signalName(contact), key: text(contact.aci ?? contact.e164 ?? '') || null, group: false });
      else if (isDict(who.deletedContact)) people.set(text(who.id), { name: '', key: null, group: false });
      else if (isDict(who.group)) people.set(text(who.id), { name: squash(text(dict(dict(dict(who.group).snapshot).title).title ?? '')), key: null, group: true });
    } else if (chat.id) {
      if (people.has(text(chat.recipientId))) chats.set(text(chat.id), { person: text(chat.recipientId), rows: [] });
    } else if (item.chatId) {
      const [into, day, mine] = [chats.get(text(item.chatId)), dayOf(item.dateSent), 'outgoing' in item];
      if (!into || !day || (!mine && !('incoming' in item)) || !SIGNAL_SAID.some((kind) => kind in item)) continue;
      const said = dict(dict(item.standardMessage).text).body ?? dict(dict(dict(item.directStoryReplyMessage).textReply).text).body;
      into.rows.push([clock(item.dateSent), day, mine ? ME : people.get(text(item.authorId))?.name || 'deleted account', chatText(text(said ?? '').replace(/\ufffc/g, '')), null]); // the sign stands for a name
      life.gives(what, day);
    }
  }
  if (!ours) throw new Error("not Signal's export");
  const store = copiesOf(life).chats(what, (chat) => toldChat(life, what, chat));
  for (const { person, rows } of chats.values()) {
    const { name, key, group } = people.get(person)!;
    if (!rows.length) continue;
    rows.sort((a, b) => (a[0] as number) - (b[0] as number));
    store.add(key, name || null, rows, { kind: group ? 'group' : 'one' });
  }
}

const letters = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, '');
/** What stands under a name in TikTok's file, wherever it is: the parts were moved and renamed over the years ("Chat
 * History" → "ChatHistory"), and one often stands inside another of the same name. */
function under(data: unknown, name: string): unknown {
  let level: unknown[] = [data];
  for (let depth = 0; depth < 5 && level.length; depth++) {
    const next: unknown[] = [];
    for (const part of level.filter(isDict)) {
      for (const [key, value] of Object.entries(part)) {
        if (letters(key) !== name) next.push(value);
        else {
          const inside = under(value, name);
          return isDict(inside) ? inside : value;
        }
      }
    }
    level = next;
  }
  return undefined;
}
/** The parts of one of TikTok's lines, whether their names begin with a capital or not. */
const parts = (line: unknown): Record<string, string> => Object.fromEntries(Object.entries(dict(line)).map(([key, value]) => [letters(key), text(value)]));
const WITH = /^Chat History with (.+?):?$/;
/** A video passed on, a picture or a GIF: a link in the file, and nobody's words. */
const TIKTOK_LINK = /https:\/\/www\.tiktokv?\.com\/\S+|\[https?:\/\/[^\]]+\]|^Camera_(?:Image|Video)\/\S*/g;

/** TikTok's copy of me, one file: my chats, what I searched for, my comments, and my videos with words of their own. What I
 * watched has only links in it. */
export function tiktok(life: FileLife, data: Json): void {
  const me = casefold(text(under(under(data, 'profilemap'), 'username') ?? ''));
  const chats = 'TikTok chats';
  const store = copiesOf(life).chats(chats, (chat) => one(life, '.json', () => toldChat(life, chats, chat)));
  const talk = (messages: unknown, other: string | null) => {
    const rows: Line[] = [];
    for (const message of list(messages).map(parts)) {
      const day = dayOf(message.date);
      if (!day) continue;
      const mine = me ? casefold(message.from) === me : other !== null && casefold(message.from) !== casefold(other);
      rows.push([clock(message.date), day, mine ? ME : (other ?? message.from), chatText((message.content ?? '').replace(TIKTOK_LINK, '')), null]);
      life.gives(chats, day);
    }
    rows.sort((a, b) => (a[0] as number) - (b[0] as number));
    const others = [...new Set(rows.map((row) => row[2]))].filter((who) => who !== ME);
    if (rows.length && (other || others.length)) store.add(null, other ?? others.slice(0, 3).join(', '), rows, { kind: other ? 'one' : 'group' });
  };
  for (const [key, messages] of Object.entries(dict(under(data, 'chathistory')))) if (WITH.test(key)) talk(messages, WITH.exec(key)![1]);
  for (const messages of Object.values(dict(under(data, 'groupchat')))) talk(messages, null); // the file doesn't say what a group is called
  const searched = 'searches on TikTok';
  for (const line of list(under(data, 'searchlist')).map(parts)) {
    const [day, words] = [dayOf(line.date), squash(line.searchterm ?? '')];
    if (!day || !words) continue;
    life.gives(searched, day);
    if (!copiesOf(life).fresh(searched, `${line.date} ${words}`)) continue;
    const into = life.at(searched, day);
    bump(inner(into.searches, day.slice(0, 7)), words.slice(0, 120));
    bump(into.read, searched);
    into.hold(searched, day);
  }
  const rows = (name: string, said: string, from: unknown): Thing[] =>
    list(under(from, name)).map(parts).flatMap((line): Thing[] => {
      const [day, words] = [dayOf(line.date), squash(line[said] ?? '')];
      return day && words && words !== 'N/A' ? [[`TikTok ${line.date} ${words}`, [day, 'TikTok', words], words, 0]] : [];
    });
  commented(life, rows('commentslist', 'comment', data));
  posted(life, rows('videolist', 'title', under(data, 'post')));
}

/** A time tracker's CSV (aTimeLogger and similar): Activity type, Duration, From. The totals at the end have no date. */
export function timeTracker(life: FileLife, content: string): void {
  for (const row of csvRecords(content)) {
    const day = stampDay(row.From);
    const parts = (row.Duration || '').match(/\d+/g) ?? [];
    const activity = (row['Activity type'] || '').trim();
    if (day && activity && parts.length >= 2) {
      const what = 'time tracker entries';
      life.gives(what, day);
      if (!copiesOf(life).fresh('hours', `${activity} ${(row.From as string).trim()}`)) continue;
      const into = life.at(what, day);
      const hours = Number(parts[0]) + Number(parts[1]) / 60 + (parts.length > 2 ? Number(parts[2]) / 3600 : 0);
      bump(inner(into.hours, day.slice(0, 7)), activity, hours);
      bump(into.read, what);
      into.hold(what, day);
    }
  }
}

/** A mood diary's CSV (Daylio, DailyBean and similar): a date, a mood, and sometimes a few words. */
export function moodDiary(life: FileLife, content: string): void {
  const what = 'mood diary days';
  const rows: Thing[] = [];
  let made = '';
  for (const raw of csvRecords(content)) {
    const row: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) row[(key || '').trim().toLowerCase()] = (value || '').trim();
    const day = stampDay(row.full_date || row.date);
    if (!day || !row.mood) continue;
    const words = squash([row.note_title, row.note || row.short_diary || row.diary].filter(Boolean).join(' '));
    rows.push([`${row.full_date || row.date} ${row.time || ''}`, [day, row.mood, words], words, '']);
    if (day > made) made = day;
    life.gives(what, day);
  }
  const app = copiesOf(life).diary(content.split('\n', 1)[0].trim(), new Map(rows.map(([when, value]) => [when, [value[1], value[2]]])));
  for (const row of rows) [row[0], row[3]] = [`${app} ${row[0]}`, made];
  const put = ([day, mood, words]: string[]) => {
    const into = life.at(what, day);
    add(into.moods, day.slice(0, 7), [day, mood]);
    if (words) add(into.diary, day.slice(0, 7), [day, words]);
    bump(into.read, what);
    into.hold(what, day);
  };
  copiesOf(life).things('moods', rows, put, (was, now) => oneNote(was[2], now[2]), (was, now) => [now[0], now[1], was[2]]); // the newer mood, and the note I had written
}

const ASLEEP = new Set(['HKCategoryValueSleepAnalysisAsleep', 'HKCategoryValueSleepAnalysisAsleepCore', 'HKCategoryValueSleepAnalysisAsleepDeep',
  'HKCategoryValueSleepAnalysisAsleepREM', 'HKCategoryValueSleepAnalysisAsleepUnspecified']);

/** "2024-03-01 23:10:00 +0100" as seconds (selfkeeper.py: health_time). */
function healthSeconds(value: string): number {
  const found = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-])(\d{2})(\d{2})$/.exec(value);
  if (!found) throw new Error('not a time');
  const at = Date.parse(`${found[1]}T${found[2]}${found[3]}${found[4]}:${found[5]}`);
  if (Number.isNaN(at)) throw new Error('not a time');
  return at / 1000;
}

/** One number per day: the largest, as two sources (a phone and a watch, or two apps) count the same steps or sleep, and so
 * do two copies. The last day of a copy is rarely a whole one. */
function keepMost(life: FileLife, kind: 'steps' | 'sleep', what: string, day: string, value: number): void {
  life.gives(what, day);
  const into = life.at(what, day);
  const month = inner(into[kind], day.slice(0, 7));
  if (!month.has(day)) {
    bump(into.read, what);
    into.hold(what, day);
  }
  month.set(day, Math.max(month.get(day) ?? 0, value));
}

/** Apple Health's export.xml (selfkeeper.py: apple_health): steps per day and minutes asleep per night. Each source is
 * added up on its own, and the day keeps the largest. */
export function appleHealth(life: FileLife, text: string): void {
  const steps = new Map<string, number>();
  const sleep = new Map<string, number>();
  const plus = (map: Map<string, number>, key: string, by: number) => map.set(key, (map.get(key) ?? 0) + by);
  for (const found of text.matchAll(/<Record\b([^>]*)>/g)) {
    const field: Record<string, string> = {};
    for (const [, key, value] of found[1].matchAll(/([A-Za-z0-9_]+)="([^"]*)"/g)) field[key] = value;
    const start = field.startDate ?? '';
    const end = field.endDate ?? '';
    const source = field.sourceName ?? '';
    try {
      if (field.type === 'HKQuantityTypeIdentifierStepCount' && start) {
        const value = Number(field.value ?? '0');
        if (Number.isNaN(value) || !(field.value ?? '0').trim()) throw new Error('not a number');
        plus(steps, `${start.slice(0, 10)}\u0000${source}`, value);
      } else if (field.type === 'HKCategoryTypeIdentifierSleepAnalysis' && ASLEEP.has(field.value ?? '') && start && end) {
        plus(sleep, `${end.slice(0, 10)}\u0000${source}`, Math.trunc(healthSeconds(end) - healthSeconds(start)));
      }
    } catch {
      continue;
    }
  }
  for (const [key, total] of steps) keepMost(life, 'steps', 'days of steps', key.split('\u0000')[0], Math.trunc(total));
  for (const [key, seconds] of sleep) keepMost(life, 'sleep', 'nights of sleep', key.split('\u0000')[0], Math.floor(seconds / 60));
}

/** Google Fit's "Daily activity metrics.csv" from Takeout (selfkeeper.py: daily_activity): steps per day. */
export function dailyActivity(life: FileLife, content: string): void {
  for (const raw of csvRecords(content)) {
    const row: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) row[(key || '').trim().toLowerCase()] = (value || '').trim();
    const day = row.date ?? '';
    const count = row['step count'] ?? '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !count) continue;
    const value = Number(count);
    if (Number.isNaN(value)) continue;
    keepMost(life, 'steps', 'days of steps', day, Math.trunc(value));
  }
}

export function myEvents(life: FileLife, content: string): void {
  const rows: Thing[] = [];
  for (const row of csvRecords(content)) {
    const day = (row.date || '').trim();
    if (/^\d{4}(-\d{2}(-\d{2})?)?$/.test(day) && (row.title || '').trim()) {
      // "1977" stays a year: it shows with the year, not under January
      const [title, note] = [(row.title as string).trim(), (row.note || '').trim()];
      rows.push([`${day} ${title}`, [day, title, note], note, 0]);
      life.gives('notes of my own', day);
    }
  }
  copiesOf(life).things('notes', rows, written(life, 'notes', 'notes of my own'));
}

/** my_homes.csv: place,from,until (until can be empty: you still live there). */
export function readHomes(content: string): [string, string, string][] {
  const told: [string, string, string][] = [];
  for (const row of csvRecords(content)) {
    const [place, from, until] = ['place', 'from', 'until'].map((key) => (row[key] || '').trim());
    if (place && from) told.push([place, from, until]);
  }
  return told;
}

/** my_trips.csv: from,until,note. The days from "from" to "until" were one trip; the note is optional and describes it. */
export function readTrips(content: string): [string, string, string][] {
  const told: [string, string, string][] = [];
  for (const row of csvRecords(content)) {
    const [start, end, note] = ['from', 'until', 'note'].map((key) => (row[key] || '').trim());
    const real = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && realDate(Number(day.slice(0, 4)), Number(day.slice(5, 7)), Number(day.slice(8, 10))) === day;
    if (real(start) && real(end) && start <= end) told.push([start, end, note]);
  }
  return told;
}

// ---------- which files, in which order ----------

/** The name in `read` of lines from a service no reader knows: "lines from Reddit". */
export const LINES_FROM = 'lines from ';

/** Lines of a service no reader knows, as I said yes to them (anyfile.ts). Another file of the same service repeats some: each counts once. */
function otherLines(life: FileLife, data: LinesFile): void {
  const from = cleanName(data.from) || 'another app';
  const what = `${LINES_FROM}${from}`;
  const rows = data.lines.flatMap((row): Thing[] => {
    const [day, said] = [dayOf(text(list(row)[0])), text(list(row)[1]).trim()];
    return day && said ? [[`${from} ${day} ${said}`, [day, from, said], said, 0]] : [];
  });
  for (const [, [day]] of rows) life.gives(what, day);
  copiesOf(life).things('other', rows, ([day, where, said]) => {
    add(life.other, day.slice(0, 7), [day, where, said]); // `where`: this is asked once, for the files of every such service
    bump(life.read, `${LINES_FROM}${where}`);
  });
}

/** A file Selfkeeper might read: its path (as in the export, "instagram.zip/your_activity/…/posts_1.json") and its bytes. */
export type ExportFile = { name: string; read: () => Promise<Uint8Array> | Uint8Array };

/** Program and cache folders, hidden folders and video thumbnails stay out (selfkeeper.py: entries). */
export function kept(name: string, skipped: Counter): boolean {
  const parts = name.split('/');
  const folders = parts.slice(0, -1);
  if (folders.some((folder) => folder.startsWith('.') || SKIP_DIRS.has(folder.toLowerCase()))) {
    bump(skipped, 'files in program, cache or hidden folders');
    return false;
  }
  if (parts[parts.length - 1].toLowerCase().endsWith('_thumb.jpg')) {
    bump(skipped, 'video thumbnails');
    return false;
  }
  return true;
}

export function suffixOf(name: string): string {
  const base = baseName(name);
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(dot).toLowerCase() : '';
}

/** Files the readers below can use. Everything else in a download (photos, videos, web pages) isn't kept on the phone. */
export function wanted(name: string): boolean {
  const suffix = suffixOf(name);
  return ['.txt', '.csv', '.ics', '.json', '.js', '.xml'].includes(suffix) || JOURNAL_PAGE.test(name) || firstName(baseName(name).toLowerCase()) === 'main.jsonl';
}

/** What Selfkeeper reads as JSON, in the HTML version of a download: Instagram, Facebook, Telegram and Google make that one,
 * for looking at, unless I choose JSON. */
export const HTML_PAGE = /(?:^|\/)(?:message_\d+|messages\d*|your_posts[^/]*|posts_\d+|stories|post_comments[^/]*|reels_comments|comments|chat_history|watch-history|search-history|my ?activity)\.html?$/i;
export const HTML = 'pages in HTML (Selfkeeper reads the JSON version of a download)';

/** A file's name without what a browser adds when the folder already has one: "positions (1).csv", "positions-2.csv". */
export function firstName(base: string): string {
  return base.replace(/(?:\s*\(\d{1,2}\)|[ _-]copy(?: \d{1,2})?|[ -]\d)(?=\.[a-z]+$)/, '');
}

/** What all the files say together: selfkeeper.py's read_all, without photos. Files are read in the order given, except
 * the file from my computer: it says what the computer had, so it comes before the downloads that may repeat it. */
export async function readFiles(files: ExportFile[], me: string[], towns: Towns, life = new FileLife(me), about: SaidAbout | null = null, leave: Leave | null = null): Promise<FileLife> {
  const first = new Set(files.filter(({ name }) => isLifeFile(baseName(name))));
  for (;;) {
    const work = new FileLife();
    work.me = new Set(life.me);
    work.skipped = new Map(life.skipped);
    work.about = about;
    work.leave = leave;
    const late = await readAll([...first, ...files.filter((file) => !first.has(file))], work, towns, first.size);
    if (!late) return Object.assign(life, work);
    first.add(late); // it has another name than it was given: read again, with it first
  }
}

/** Reads the files into `life`; the first `fromComputer` of them came from my computer. When another one turns out to be
 * such a file, it is given back and what was read so far is worth nothing. */
async function readAll(files: ExportFile[], life: FileLife, towns: Towns, fromComputer: number): Promise<ExportFile | null> {
  const leave = life.leave;
  const whatsappFiles: [string, string][] = [];
  const threads: [string, Json][] = [];
  const [snaps, friends]: [[string, Json][], Json[]] = [[], []];
  const copies = copiesOf(life);
  let computer: FileLife | null = null;
  for (let n = 0; n < files.length; n++) {
    const { name, read } = files[n];
    if (n === fromComputer && computer) life.overlap = new Overlap(computer);
    life.from = name.split('/')[0];
    copies.nextFile();
    let known = true;
    const lower = name.toLowerCase();
    const suffix = suffixOf(lower);
    const base = firstName(baseName(lower));
    try {
      if (PHOTO_TYPES.has(suffix)) {
        bump(life.skipped, 'photos in downloads (Selfkeeper reads the photos on your phone)');
      } else if (suffix === '.txt' && (lower.includes('whatsapp') || lower === '_chat.txt' || lower.endsWith('/_chat.txt'))) {
        whatsappFiles.push([name, decode(await read(), true)]);
      } else if (base === 'my_events.csv') {
        myEvents(life, decode(await read()));
      } else if (base === 'my_homes.csv') {
        const homes = readHomes(decode(await read()));
        copies.things('told homes', homes.map((home): Thing => [`${home[0]} ${home[1]}`, home, home[2], 0]), (home) => life.toldHomes.push(home as [string, string, string]));
      } else if (base === 'my_trips.csv') {
        const trips = readTrips(decode(await read()));
        copies.things('told trips', trips.map((trip): Thing => [`${trip[0]} ${trip[1]}`, trip, trip[2], 0]), (trip) => life.toldTrips.push(trip as [string, string, string]));
      } else if (base === 'viewingactivity.csv' || base === 'netflixviewinghistory.csv') {
        netflix(life, decode(await read()));
      } else if (base === 'goodreads_library_export.csv') {
        goodreads(life, decode(await read()));
      } else if (base === 'positions.csv') {
        linkedinPositions(life, decode(await read()));
      } else if (base === 'tweets.js' || base === 'tweet.js') {
        twitter(life, decode(await read(), true));
      } else if (JOURNAL_PAGE.test(name)) {
        journalEntry(life, name, decode(await read(), true));
      } else if (base === 'main.jsonl') {
        signal(life, decode(await read(), true));
      } else if (suffix === '.ics') {
        calendarEvents(life, decode(await read(), true));
      } else if (suffix === '.csv') {
        // told apart by their first line
        const content = decode(await read());
        const firstLine = content.split('\n', 1)[0];
        const columns = new Set(firstLine.split(',').map((column) => column.trim().replace(/^"+|"+$/g, '').toLowerCase()));
        if (columns.has('activity type') && columns.has('duration') && columns.has('from')) timeTracker(life, content);
        else if (columns.has('mood') && (columns.has('full_date') || columns.has('date'))) moodDiary(life, content);
        else if (columns.has('date') && columns.has('step count')) dailyActivity(life, content);
        else if (columns.has('letterboxd uri') && columns.has('watched date')) letterboxd(life, content);
        else if (columns.has('read status') && columns.has('authors')) storygraph(life, content);
        else known = false;
      } else if (suffix === '.xml') {
        const bytes = await read();
        if (decode(bytes.subarray(0, 2000), true).includes('<smses')) textMessages(life, decode(bytes, true));
        else if (decode(bytes.subarray(0, 4000), true).includes('<HealthData')) appleHealth(life, decode(bytes, true));
        else known = false;
      } else if (suffix === '.mbox') {
        bump(life.skipped, 'mailboxes (Selfkeeper on a computer reads them)');
      } else if (suffix === '.json') {
        const data: unknown = JSON.parse(decode(await read(), true));
        if (isLinesFile(data)) otherLines(life, data);
        else if (isDict(data) && data.lifekeeper === 'snapshot') {
          if (n >= fromComputer) return files[n];
          const snapshot = without(openSnapshot(data), leave);
          snapshot.computer!.file = life.from;
          for (const [what, { first, last }] of snapshot.held) for (const day of [first, last]) life.gives(what, day);
          if (computer) largest(computer, snapshot);
          computer ??= snapshot;
        } else if (base === 'chat_history.json' && isDict(data)) snaps.push([name, data]);
        else if (base === 'friends.json' && isDict(data)) friends.push(data);
        else known = readJson(life, name, data, threads, towns);
      } else known = false;
      if (known) life.taken.add(life.from);
    } catch {
      bump(life.skipped, `unreadable ${suffix || 'files'}`);
    }
  }
  whatsapp(life, whatsappFiles);
  metaThreads(life, threads);
  snapchat(life, snaps, friends);
  copies.settle();
  if (computer) {
    if (life.overlap) largest(computer, life.overlap.beside);
    addSnapshot(life, computer);
  }
  life.whole();
  life.skipped.delete(SECOND_FILE); // the computer may not have had that file when this phone does
  if (goesOn(life).size) life.skipped.set(SECOND_FILE, goesOn(life).size);
  datedAfterAll(life);
  if (life.replies.length) life.read.set('replies I wrote', life.replies.length);
  life.replies = latestReplies(life.replies);
  life.said = latestReplies(life.said, SAID_KEPT);
  return null;
}

/** A chat as metaThreads needs it: every thread waits until all are read, so what isn't used (pictures, reactions, calls)
 * is let go at once instead of filling the phone's memory. Facebook has the encrypted Messenger chats in a second file,
 * messages.zip, with other names for the same things: the people by their names alone, and the chat's name with a number
 * after it that says nothing outside that file. */
function slim(data: Json): Json {
  const encrypted = 'threadName' in data;
  const messages = list(data.messages)
    .filter(isDict)
    .filter((m) => !m.isUnsent)
    .map((m) => ({ sender_name: m.sender_name ?? m.senderName, timestamp_ms: m.timestamp_ms ?? m.timestamp, content: m.content ?? m.text }));
  const participants = list(data.participants).map((one) => (typeof one === 'string' ? { name: one } : one));
  return { participants, title: encrypted ? text(data.threadName).replace(/_\d+$/, '') : data.title, encrypted, messages };
}

const ENCRYPTED_SINCE = '2023-12-01';
const STILL = 60; // days: a chat whose last message is this close to the end of the copy goes to its end
/** What stands under what wasn't read while Facebook's second file isn't here (selfkeeper.py has the same words). */
export const SECOND_FILE = "Messenger chats that may go on in Facebook's second file, the one with encrypted chats";

/** The people whose Messenger chats stop in Facebook's download without having stopped. It encrypts chats with one person
 * since December 2023, most since the spring of 2024, and leaves them out; groups go on in it. So a chat that stops after
 * that day, two months or more before the last thing Facebook has of me, may go on in its second file. With that file
 * here, only the chats that went on to its end, when the rest is from a later day: a newer copy of one, and not of the
 * other. */
export function goesOn({ held, encrypted }: Pick<FileLife, 'held' | 'encrypted'>): Set<string> {
  const chats = held.get('Messenger chats');
  if (!chats) return new Set();
  const end = ['Facebook posts', 'Facebook comments'].reduce((last, what) => ((held.get(what)?.last ?? '') > last ? held.get(what)!.last : last), chats.last);
  const stops = (last: string) => maybeEncrypted(last, end) && (!encrypted || (daysApart(last, encrypted) <= STILL && daysApart(encrypted, end) > STILL));
  return new Set([...chats.people].filter(([person, [last]]) => !person.endsWith(' (group)') && stops(last)).map(([person]) => person));
}

/** Whether a chat with one person that stops on a day, in a copy that goes to `end`, may be an encrypted one. */
const maybeEncrypted = (last: string, end: string): boolean => last >= ENCRYPTED_SINCE && daysApart(last, end) > STILL;

/** How far I know a Messenger chat with one person whose last message is on `last`: to the end of my copy, or, when it
 * may be an encrypted one, only as far as Facebook's second file goes, and to its own last message without that file. */
export function messengerEnd({ held, encrypted }: Pick<FileLife, 'held' | 'encrypted'>, last: string): string {
  const end = held.get('Messenger chats')?.last ?? last;
  if (!maybeEncrypted(last, end)) return end;
  return encrypted && daysApart(encrypted, end) <= STILL ? end : encrypted > last ? encrypted : last;
}

/** Hands what a .json holds to the reader that knows it. False when none does. */
function readJson(life: FileLife, name: string, data: unknown, threads: [string, Json][], towns: Towns): boolean {
  const first = Array.isArray(data) && data.length && isDict(data[0]) ? (data[0] as Json) : {};
  if (isDict(data) && ('photoTakenTime' in data || 'geoData' in data)) return true; // a photo's own .json
  if (isDict(data) && Array.isArray(data.ig_stories)) instagramStories(life, data.ig_stories);
  else if (isDict(data) && Array.isArray(data.comments_reels_comments)) instagramComments(life, data.comments_reels_comments);
  else if (isDict(data) && Array.isArray(data.comments_v2)) facebookComments(life, data.comments_v2);
  else if (isDict(data) && Array.isArray(dict(data.operationalData).cycles)) flo(life, data);
  else if ('string_map_data' in first && 'Comment' in dict(first.string_map_data)) instagramComments(life, data as unknown[]);
  else if (isDict(data) && 'participants' in data && Array.isArray(data.messages)) threads.push([name, slim(data)]);
  else if (isDict(data) && (isDict(data.chats) || (truthy(data.messages) && 'type' in data))) telegram(life, data);
  else if (isDict(data) && ('timelineObjects' in data || 'semanticSegments' in data)) locationHistory(life, data, towns);
  else if (isDict(data) && 'createdTimestampUsec' in data) keepNote(life, data);
  else if (isDict(data) && Array.isArray(data.entries) && 'creationDate' in dict(data.entries[0])) dayOne(life, data, towns);
  else if (isDict(data) && 'date_journal' in data && 'text' in data) journeyEntry(life, data, towns);
  else if (/(?:^|\/)user_data[^/]*\.json$/i.test(name) && isDict(data)) tiktok(life, data);
  else if ('timestamp' in first && 'data' in first) facebookPosts(life, data as unknown[]);
  else if ('media' in first) instagramPosts(life, data as unknown[]);
  else if ('ms_played' in first || 'msPlayed' in first) spotify(life, data as unknown[]);
  else if ('header' in first && 'time' in first) youtube(life, data as unknown[]);
  else if ('mapping' in first && 'create_time' in first) aiChats(life, data as unknown[]);
  else if ('chat_messages' in first && 'uuid' in first) claudeChats(life, data as unknown[]);
  else return false;
  return true;
}

/** Python's truthiness, for the values a JSON file holds. */
function truthy(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0;
  if (isDict(value)) return Object.keys(value).length > 0;
  return !!value;
}

// ---------- keeping it ----------

/** FileLife as plain JSON, keeping every order (Maps become lists of pairs). */
/** Whether a reader took a file by its name or its columns and found nothing at all in it: a broker's "positions.csv" is no LinkedIn, and a
 * mood diary with "5/3/2024" isn't Daylio's. Such a file is asked about like any other nobody knows (anyfile.ts). `life`: that file alone. */
export function saysNothing(life: FileLife): boolean {
  const all = (one: FileLife) => JSON.stringify({ ...(lifeToJson(one) as object), me: null, skipped: null, read: null }); // it may count a chat it found no message in
  return all(life) === all(new FileLife());
}

export function lifeToJson(life: FileLife): unknown {
  const pairs = <T,>(map: Map<string, T>, each: (value: T) => unknown = (v) => v) => [...map].map(([k, v]) => [k, each(v)]);
  const nested = (map: Map<string, Counter>) => pairs(map, (c) => pairs(c));
  return {
    me: [...life.me].sort(),
    visits: nested(life.visits),
    sent: pairs(life.sent),
    talk: nested(life.talk),
    people: pairs(life.people, (card) => ({ ...card })),
    posts: pairs(life.posts),
    notes: pairs(life.notes),
    work: pairs(life.work),
    music: nested(life.music),
    watched: nested(life.watched),
    books: pairs(life.books),
    undated_books: life.undatedBooks,
    undated_shows: pairs(life.undatedShows),
    calendar: pairs(life.calendar),
    kept: pairs(life.kept),
    searches: nested(life.searches),
    asked: pairs(life.asked),
    hours: nested(life.hours),
    moods: pairs(life.moods),
    diary: pairs(life.diary),
    stories: pairs(life.stories),
    comments: pairs(life.comments),
    periods: pairs(life.periods),
    sleep: nested(life.sleep),
    steps: nested(life.steps),
    ...(life.did.size ? { did: pairs(life.did) } : {}),
    ...(life.other.size ? { other: pairs(life.other) } : {}),
    replies: life.replies,
    ...(life.said.length ? { said: life.said } : {}),
    their_days: true, // a reply names the day they wrote when it wasn't my answer's; files made before didn't
    read: pairs(life.read),
    skipped: pairs(life.skipped),
    located: nested(life.located),
    ...(life.spots.size ? { spots: nested(life.spots) } : {}),
    told_homes: life.toldHomes,
    told_trips: life.toldTrips,
    photo_months: [...life.photoMonths].map(([month, { photos, places }]) => [month, photos, pairs(places)]),
    countries: pairs(life.countries),
    held: [...life.held].map(([what, { first, last, months, people }]) => [what, first, last, pairs(months), [...people].map(([person, said]) => [person, ...said])]),
    gave: nested(life.gave as unknown as Map<string, Counter>),
    computer: life.computer,
    singly: [...life.singly],
    ...(life.renamed.size ? { renamed: [...life.renamed] } : {}),
    ...(life.encrypted ? { encrypted: life.encrypted } : {}),
  };
}

export function lifeFromJson(json: unknown): FileLife {
  const data = json as Record<string, unknown[]>;
  const life = new FileLife();
  const maps = <T,>(key: string, each: (value: unknown) => T = (v) => v as T) =>
    new Map((data[key] ?? []).map((entry) => [(entry as [string, unknown])[0], each((entry as [string, unknown])[1])]));
  const counters = (key: string) => maps(key, (v) => new Map(v as [string, number][]));
  life.me = new Set((data.me ?? []) as string[]);
  life.visits = counters('visits');
  life.sent = maps('sent');
  life.talk = counters('talk');
  life.people = maps('people');
  life.posts = maps('posts');
  life.notes = maps('notes');
  life.work = maps('work');
  life.music = counters('music');
  life.watched = counters('watched');
  life.books = maps('books');
  life.undatedBooks = (data.undated_books ?? []) as [string, string][];
  life.undatedShows = maps('undated_shows');
  life.calendar = maps('calendar');
  life.kept = maps('kept');
  life.searches = counters('searches');
  life.asked = maps('asked');
  life.hours = counters('hours');
  life.moods = maps('moods');
  life.diary = maps('diary');
  life.stories = maps('stories');
  life.comments = maps('comments');
  life.periods = maps('periods');
  life.sleep = counters('sleep');
  life.steps = counters('steps');
  life.did = maps('did');
  life.other = maps('other');
  // a file made before the day they wrote was kept: which of these came the next day isn't known
  const told = (json as Json).their_days === true;
  life.replies = ((data.replies ?? []) as Reply[]).map((reply) => (told || reply.length > 4 ? [...reply] : [...reply, null]) as Reply);
  life.said = ((data.said ?? []) as Said[]).map((line) => [...line] as Said);
  life.read = maps('read');
  life.skipped = maps('skipped');
  life.located = counters('located');
  life.spots = counters('spots');
  life.toldHomes = (data.told_homes ?? []) as [string, string, string][];
  life.toldTrips = (data.told_trips ?? []) as [string, string, string][];
  life.photoMonths = new Map(
    ((data.photo_months ?? []) as [string, number, [string, number][]][]).map(([month, photos, places]) => [month, { photos, places: new Map(places) }]),
  );
  life.countries = maps('countries');
  for (const [what, first, last, months, people] of (data.held ?? []) as [string, string, string, [string, number][], [string, string, number][]][]) {
    life.held.set(what, { first, last, months: new Map(months), people: new Map(people.map(([person, ...said]) => [person, said])) });
  }
  for (const [what, number, person] of (data.chats ?? []) as [string, string, string][]) life.numbers.set(`${what} ${number}`, person);
  life.gave = counters('gave') as unknown as FileLife['gave'];
  life.computer = ((json as Json).computer ?? null) as FileLife['computer'];
  life.renamed = new Map((data.renamed ?? []) as [string, string][]);
  life.encrypted = text((json as Json).encrypted);
  life.singly = new Map((data.singly ?? []) as [string, string[]][]);
  return life;
}

// ---------- a snapshot from a computer ----------

export const SNAPSHOT_VERSION = 1;

function openSnapshot(data: Json): FileLife {
  if (Number(data.version) > SNAPSHOT_VERSION) throw new Error('This file was made by a newer Selfkeeper.');
  const life = lifeFromJson(data);
  life.computer = { made: text(data.made), held: life.held.size > 0 };
  return life;
}

/** Adds a snapshot to what the downloads say, as something they have nothing of. */
export function mergeSnapshot(life: FileLife, data: Json): void {
  addSnapshot(life, openSnapshot(data));
}

const CHATS = new Set(['Telegram chats', 'WhatsApp chats', 'Messenger chats', 'Instagram chats', 'Signal chats', 'Snapchat chats', 'TikTok chats']);
const LISTS = ['posts', 'notes', 'work', 'books', 'calendar', 'kept', 'asked', 'moods', 'diary', 'stories', 'comments', 'periods', 'did', 'other'] as const;
const COUNTED = ['visits', 'talk', 'music', 'watched', 'searches', 'hours', 'located', 'spots'] as const;
const LINES: Partial<Record<(typeof LISTS)[number], string>> = { // a kind of line → what it is called in `read`; a job and a diary aren't one line each
  notes: 'notes of my own', books: 'books read', calendar: 'calendar events', kept: 'Keep notes', asked: 'AI chats', moods: 'mood diary days',
  stories: 'Instagram stories', comments: 'comments I wrote', periods: 'periods (Flo)', did: 'calls',
};
/** Lines of the same kind that count under names of their own: with one of them in, the lines don't say how many each has. */
const BESIDE: Partial<Record<(typeof LISTS)[number], string[]>> = { asked: ['chats with Claude', 'chats with Gemini'], books: [STORYGRAPH] };

/**
 * Puts into `computer`, the file from my computer, what the downloads on the phone say of the same services and the same
 * days. The file has numbers, not messages, so one can't be told from another: for each person and month, artist and month
 * and so on the larger number of the two is kept. Lines (posts, events) are compared by their words, and my replies are
 * taken for the days and people the computer has none of. That is exact when one of the two has all the other has.
 */
function largest(computer: FileLife, beside: FileLife): void {
  for (const [person, card] of beside.people) {
    const had = computer.people.get(person);
    if (!had) {
      computer.people.set(person, { ...card });
      continue;
    }
    let more = 0;
    for (const [month, talk] of beside.talk) more += Math.max(0, (talk.get(person) ?? 0) - (computer.talk.get(month)?.get(person) ?? 0));
    if (card.first < had.first) had.first = card.first;
    if (card.last > had.last) had.last = card.last;
    had.mine += Math.min(more, Math.max(0, card.mine - had.mine));
    had.messages += more;
  }
  for (const key of [...COUNTED, 'sleep', 'steps'] as const) {
    for (const [outer, counter] of beside[key]) {
      const into = inner(computer[key], outer);
      for (const [k, n] of counter) into.set(k, Math.max(n, into.get(k) ?? 0));
    }
  }
  for (const [month, n] of beside.sent) computer.sent.set(month, Math.max(n, computer.sent.get(month) ?? 0));
  for (const [what, n] of beside.read) computer.read.set(what, Math.max(n, computer.read.get(what) ?? 0));
  for (const key of LISTS) {
    const all = computer[key] as Map<string, unknown[]>;
    for (const [month, items] of beside[key] as Map<string, unknown[]>) {
      const had: Counter = new Map();
      for (const item of all.get(month) ?? []) bump(had, JSON.stringify(item));
      for (const item of items) {
        const line = JSON.stringify(item);
        if (had.get(line)) bump(had, line, -1);
        else add(all, month, item);
      }
    }
    const what = LINES[key];
    if (what && all.size && computer.read.has(what) && !BESIDE[key]?.some((other) => computer.read.has(other))) computer.read.set(what, Math.max(computer.read.get(what)!, [...all.values()].reduce((sum, items) => sum + items.length, 0)));
  }
  if (computer.replies.some((reply) => reply[4] === null)) {
    // an older file from the computer doesn't tell the day they wrote; the same exchange in a download here does
    const days = new Map(beside.replies.map((reply) => [exchange(reply), reply[4]]));
    computer.replies = computer.replies.map((reply) => {
      const key = exchange(reply);
      if (reply[4] !== null || !days.has(key)) return reply;
      const wrote = days.get(key);
      return (wrote === undefined ? reply.slice(0, 4) : [...reply.slice(0, 4), wrote]) as Reply;
    });
  }
  const answered = new Set(computer.replies.map(([day, person]) => `${day} ${person}`));
  for (const reply of beside.replies) if (!answered.has(`${reply[0]} ${reply[1]}`)) computer.replies.push(reply);
  const told = new Set(computer.said.map(([day, chat]) => `${day} ${chat}`));
  for (const line of beside.said) if (!told.has(`${line[0]} ${line[1]}`)) computer.said.push(line);
  for (const [what, card] of beside.held) {
    const had = computer.held.get(what);
    if (!had) {
      computer.held.set(what, card);
      continue;
    }
    if (card.first < had.first) had.first = card.first;
    if (card.last > had.last) had.last = card.last;
    for (const [month, n] of card.months) had.months.set(month, Math.max(n, had.months.get(month) ?? 0));
    for (const [person, [last, n]] of card.people) {
      const was = had.people.get(person);
      had.people.set(person, was ? [last > was[0] ? last : was[0], Math.max(n, was[1])] : [last, n]);
    }
  }
  for (const [title, author] of beside.undatedBooks) undatedBook(computer, title, author);
  for (const [number, person] of beside.numbers) if (!computer.numbers.has(number)) computer.numbers.set(number, person);
}

/** A snapshot is what Selfkeeper on a computer read (selfkeeper.py --snapshot, or Claudia), as one file. What the phone's
 * own downloads repeat of it has been taken out before (Overlap, largest), so here the two are added up: counts add up,
 * lists join, people's first and last days widen. Photos in it are counts by month; buildLife uses them only for months
 * without photos on this phone. My replies come with it, for my twin. */
function addSnapshot(life: FileLife, other: FileLife): void {
  for (const name of other.me) life.me.add(name);
  if (other.encrypted > life.encrypted) life.encrypted = other.encrypted;
  for (const key of COUNTED) {
    for (const [outer, counter] of other[key]) {
      const into = inner(life[key], outer);
      for (const [k, n] of counter) bump(into, k, n);
    }
  }
  for (const [month, n] of other.sent) bump(life.sent, month, n);
  for (const [what, n] of other.read) {
    if (['photos', 'trips', 'replies I wrote', 'books read without a date', 'shows watched without a date'].includes(what)) continue; // worked out again here
    // a chat goes on after the day the computer last had of it: it is one chat, however its messages were split
    if (CHATS.has(what)) life.read.set(what, Math.max(n, life.read.get(what) ?? 0));
    else bump(life.read, what, n);
  }
  for (const key of ['sleep', 'steps'] as const) {
    for (const [month, days] of other[key]) {
      const into = inner(life[key], month);
      for (const [day, n] of days) into.set(day, Math.max(n, into.get(day) ?? 0));
    }
  }
  for (const reply of other.replies) life.replies.push(reply);
  for (const line of other.said) life.said.push(line);
  for (const [why, n] of other.skipped) bump(life.skipped, why, n);
  for (const key of LISTS) {
    for (const [month, items] of other[key] as Map<string, unknown[]>) for (const item of items) add(life[key] as Map<string, unknown[]>, month, item);
  }
  for (const [person, card] of other.people) {
    const mine = life.people.get(person);
    if (!mine) life.people.set(person, { ...card });
    else {
      if (card.first < mine.first) mine.first = card.first;
      if (card.last > mine.last) mine.last = card.last;
      mine.messages += card.messages;
      mine.mine += card.mine;
    }
  }
  for (const [what, card] of other.held) {
    const mine = life.held.get(what);
    if (!mine) {
      life.held.set(what, card);
      continue;
    }
    if (card.first < mine.first) mine.first = card.first;
    if (card.last > mine.last) mine.last = card.last;
    for (const [month, n] of card.months) bump(mine.months, month, n);
    for (const [person, [last, n]] of card.people) {
      const was = mine.people.get(person);
      mine.people.set(person, was ? [last > was[0] ? last : was[0], n + was[1]] : [last, n]);
    }
  }
  // the same title in a download here and in the snapshot is one book, one show: never added up
  for (const [title, author] of other.undatedBooks) undatedBook(life, title, author);
  for (const [show, n] of other.undatedShows) {
    if (!life.undatedShows.has(show)) bump(life.read, 'shows watched without a date');
    life.undatedShows.set(show, Math.max(n, life.undatedShows.get(show) ?? 0));
  }
  // a home or a trip I told in both: with the day I moved out, if one of them has it
  for (const key of ['toldHomes', 'toldTrips'] as const) {
    for (const told of other[key]) {
      const mine = life[key].find((one) => one[0] === told[0] && one[1] === told[1]);
      if (!mine) life[key].push(told);
      else mine[2] ||= told[2];
    }
  }
  for (const [month, { photos, places }] of other.photoMonths) {
    const into = within(life.photoMonths, month, () => ({ photos: 0, places: new Map() }));
    into.photos += photos;
    for (const [place, n] of places) bump(into.places, place, n);
  }
  for (const [town, country] of other.countries) if (!life.countries.has(town)) life.countries.set(town, country);
  life.computer = other.computer;
  bump(life.read, 'snapshots from a computer');
}

export { dayFromNumber };
