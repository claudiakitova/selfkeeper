// Copies of the same service that overlap, counted once: toolkit/selfkeeper/copies.py in TypeScript, and the two must
// agree (tests/newer.test.ts reads the same files with both).
//
// I download my data again every year or so, and the new copy holds most of the old one. The old one can't simply go: the
// service has deleted things since, and some copies hold only a part. So every copy is read, and this file finds what two
// of them say about the same thing:
//
//   - What is in one file counts as often as the file says it. Two songs in one minute, or "ok" twice, are two.
//   - Something in another file is the same thing when its own number is the same, or its exact time and its words. Each
//     thing is matched once, so the number that counts is the one from the copy that has it most often.
//   - What only one copy has stays, whichever copy that is.
//
// Three shapes of this: `fresh` for things that never change (a song played, a search), `things` for what can be edited
// later (a post, an event), and `Chats` for messages, where a chat is put together from its copies before anything is
// counted, so my replies come out right too.

import { dayOfMoment, phoneSaysDay } from './dates.ts';
import { casefold } from './text.ts';

const LONG = 8; // letters: shorter messages ("ok") say little about which chat this is
const RARE = 12; // letters: from here on the words alone can lead to the chat they were said in
const ENOUGH = 5; // so many different long messages, at the same minutes, before two names can be one chat
const MANY = 20; // and so many from each side when all of mine are short ("ok")
const QUARTER = 900; // seconds: clocks around the world differ by whole quarters of an hour
const FARTHEST = 26 * 3600; // and never by more than this
export const ME = '\u0000me'; // who wrote it, where a file says only that much
export const THEM = '\u0000them';
const NOT_A_NAME = new Set(['deleted account', 'facebook user', 'instagram user', 'an unknown number', 'an unknown address', '(unknown)']);

/** Whether this is what someone is called: not a phone number, nor what a service writes for someone who left. */
export function realName(name: string | null): boolean {
  return !!name && !NOT_A_NAME.has(casefold(name)) && !NUMBER.test(name) && name[0] !== '\u0000';
}
// digits and what is written between them; WhatsApp puts marks for the direction of writing around a number
const NUMBER = /^[0-9\s+()\-.~\u2010-\u2015\u200e\u200f\u202a-\u202e\u2066-\u2069]*$/;

/** What a chat is looked for by: the name, or for someone who isn't in my contacts the digits of the number. Null when it
 * is neither. */
function knownAs(name: string | null): string | null {
  if (realName(name)) return casefold(name as string);
  const digits = name && NUMBER.test(name) ? name.replace(/[^0-9]/g, '') : '';
  return digits.length >= 5 ? `+${digits}` : null;
}

/** How many letters, as Python counts them. */
function letters(text: string): number {
  let n = text.length;
  for (let i = 0; i < text.length; i++) if ((text.charCodeAt(i) & 0xfc00) === 0xd800) n -= 1;
  return n;
}
/** letters(text) >= least, without counting a long text. */
function atLeast(text: string, least: number): boolean {
  return text.length >= least && (text.length >= 2 * least || letters(text) >= least);
}

/** Whether these words take the place of the ones I have: newer ones do, and longer ones when neither is newer. */
function better(words: string, version: number | string, was: string, before: number | string): boolean {
  if (!words || !was) return !!words || (!was && version > before);
  return version > before || (version === before && letters(words) > letters(was));
}

/** [its number or exact time, the thing, its words, its version] */
export type Thing = [id: string, value: string[], words: string, version: number | string];

const alike = (a: string[], b: string[]) => a.length === b.length && a.every((one, n) => one === b[n]);

/** What can be changed after it was written: the same number in another copy is the same thing, and the newer version of it
 * is kept, but words never give way to none. `close` says whether two versions can be of one thing at all; `blend` makes one
 * of the words I have and a newer version without any; `put` writes one into the life at the end. */
class Things {
  rows: Thing[] = [];
  places = new Map<string, number[]>(); // number → where in rows
  put: (value: string[]) => void;
  close?: (was: string[], now: string[]) => boolean;
  blend?: (was: string[], now: string[]) => string[];

  constructor(put: (value: string[]) => void, close?: (was: string[], now: string[]) => boolean, blend?: (was: string[], now: string[]) => string[]) {
    this.put = put;
    this.close = close;
    this.blend = blend;
  }

  add(coming: Thing[]): void {
    const taken = new Set<number>();
    const changed: Thing[] = [];
    for (const one of coming) {
      const place = this.places.get(one[0])?.find((n) => !taken.has(n) && alike(this.rows[n][1], one[1]));
      if (place === undefined) {
        changed.push(one);
        continue;
      }
      taken.add(place);
      if (one[3] > this.rows[place][3]) this.rows[place][3] = one[3];
    }
    for (const one of changed) {
      let place = this.places.get(one[0])?.find((n) => !taken.has(n) && (!this.close || this.close(this.rows[n][1], one[1])));
      if (place === undefined) {
        place = this.rows.length;
        const known = this.places.get(one[0]);
        if (known) known.push(place);
        else this.places.set(one[0], [place]);
        this.rows.push(one);
      } else if (better(one[2], one[3], this.rows[place][2], this.rows[place][3])) this.rows[place] = one;
      else if (this.blend && one[3] > this.rows[place][3]) {
        const [id, was, words] = this.rows[place];
        this.rows[place] = [id, this.blend(was, one[1]), words, one[3]];
      }
      taken.add(place);
    }
  }

  settle(): void {
    for (const row of this.rows) this.put(row[1]);
  }
}

/** [its time in seconds or null when the file gives only the day, the day, who wrote it, the words, its number, the minute of that day] */
export type Line = [at: number | null, day: string, who: string, said: string, uid: number | string | null, minute?: number | null];
export type Kind = 'one' | 'group' | 'channel' | null;
type Sure = 'same number' | 'name' | 'words' | 'other name' | 'other name, short answers';
const renamed = (sure: Sure) => sure === 'other name' || sure === 'other name, short answers';
const byWhatWasSaid = (sure: Sure) => sure === 'words' || renamed(sure);

/** A message's time in seconds; when the file gives only the day, that day's start. */
function moment(at: number | null, day: string): number {
  return at ?? Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 1000;
}

/** The day of a time in seconds, on the clock it was written by. */
const dayAt = (at: number) => new Date(Math.floor(at / 86400) * 86400000).toISOString().slice(0, 10);

/** Whether one can be the other after a change: more than half of the shorter one stands at the two ends of both. A message
 * without words can be a picture that the other copy has a name for. */
function edited(was: string, now: string): boolean {
  if (!was || !now) return true;
  const [a, b] = [Array.from(was), Array.from(now)];
  const short = Math.min(a.length, b.length);
  let [start, end] = [0, 0];
  while (start < short && a[start] === b[start]) start += 1;
  while (end < short - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end += 1;
  return 2 * (start + end) > short;
}

/** Whether two notes of one minute in a mood diary can be the same one: one was changed a little, or isn't there. */
export const oneNote = (was: string, now: string): boolean => !was || !now || edited(was, now);

const toMinute = (at: number) => Math.floor(at / 60) * 60;

/** words → where they are, or null when they are there more than once. */
function single(count: number, said: (n: number) => string, least: number): Map<string, number | null> {
  const found = new Map<string, number | null>();
  for (let n = 0; n < count; n++) {
    const words = said(n);
    if (atLeast(words, least)) found.set(words, found.has(words) ? null : n);
  }
  return found;
}

/** Puts each place in a list under its key, the last one first, so taking from the end takes the first. */
function spotsOf(count: number, key: (n: number) => string | null): Map<string, number[]> {
  const spots = new Map<string, number[]>();
  for (let n = count - 1; n >= 0; n--) {
    const at = key(n);
    if (at === null) continue;
    const here = spots.get(at);
    if (here) here.push(n);
    else spots.set(at, [n]);
  }
  return spots;
}

/** What the app knows of my own words about people while it reads (same.ts: saidAbout): whether I wrote something about
 * this name, and whether two names have to stay two people, whatever their chats say. */
export type About = { said(name: string): boolean; apart(a: string, b: string): boolean };
const NOTHING_SAID: About = { said: () => false, apart: () => false };

/** One chat, put together from its copies. */
export class Chat {
  key: string | null; // how its service knows it, or null
  kind: Kind; // null when only the people in it tell
  names: [ends: number, name: string, people: string[]][] = []; // where its copy ends, name, the people in it
  at: (number | null)[] = [];
  day: string[] = [];
  who: string[] = [];
  said: string[] = [];
  uid: (number | string | null)[] = [];
  minute: (number | null)[] = []; // of its day (minutes.ts), or null when it isn't known
  made: number[] = [];
  mine = new Set<string>(); // who of them is me, where the file says so
  called = new Map<string, string>(); // who → name, where the two differ
  also = new Map<string, string>(); // a name in one copy → the same person's name here
  copies = 0;
  unnamed = ''; // what to call it when no copy has a name
  about: About = NOTHING_SAID; // which of its names I wrote something about
  files = new Set<string>(); // the downloads it came in, where a chat comes by itself

  constructor(key: string | null, kind: Kind) {
    this.key = key;
    this.kind = kind;
  }

  when(n: number): number {
    return moment(this.at[n], this.day[n]);
  }

  /** Adds another copy of this chat. `step`: the file tells the time to the second (1), to the minute and on the clock of
   * the phone it came from (60, WhatsApp), or exactly (0). `sure`: how I know it is this chat. By the service's own number
   * for it ("same number") there is no doubt. By "name", it isn't when the two cover the same time and agree on less than
   * half of it. By "words", it is only when they agree on half of it. Under an "other name", it is only when they agree on
   * nearly all of it, whoever wrote: two people counted as one is worse than one person counted twice. When it isn't,
   * nothing is added and the answer is false. */
  join(rows: Line[], made: number, step: number, sure: Sure = 'same number'): boolean {
    if (!rows.length) return true;
    let found: (number | null)[] | null = null;
    let shifts: number[] | null = null;
    if (this.at.length) {
      let [ourFirst, ourLast, first, last] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let n = 0; n < this.at.length; n++) {
        const at = this.when(n);
        if (at < ourFirst) ourFirst = at;
        if (at > ourLast) ourLast = at;
      }
      for (const row of rows) {
        const at = moment(row[0], row[1]);
        if (at < first) first = at;
        if (at > last) last = at;
      }
      if (first <= ourLast + FARTHEST && ourFirst <= last + FARTHEST) {
        const matched = this.match(rows, step, sure);
        if (!matched) return false;
        [found, shifts] = matched;
      } else if (byWhatWasSaid(sure)) return false;
    }
    this.copies += 1;
    // on this chat's clock a message can be on another day; a phone's database has the exact time and the day beside it
    const dayThen = shifts?.some((shift) => shift !== 0) ? this.clockOfDays() : null;
    for (let n = 0; n < rows.length; n++) {
      const [at, day, who, said, uid, minute = null] = rows[n];
      const place = found ? found[n] : null;
      if (place === null) {
        const shift = shifts ? shifts[n] : 0;
        this.at.push(at === null ? null : at + shift);
        this.day.push(dayThen && shift && at !== null ? dayThen(at + shift) : day);
        this.who.push(this.also.get(who) ?? who);
        this.said.push(said);
        this.uid.push(uid);
        this.minute.push(minute === null || !shift ? minute : dayThen ? (((minute + Math.round(shift / 60)) % 1440) + 1440) % 1440 : null); // on this chat's clock, or not known
        this.made.push(made);
        continue;
      }
      if (said !== this.said[place] && better(said, made, this.said[place], this.made[place])) this.said[place] = said;
      if (made > this.made[place]) this.made[place] = made;
      if (this.uid[place] === null) this.uid[place] = uid;
    }
    return true;
  }

  /** How this chat's times tell its days: as they are written, or on the phone's own clock (dates.ts: daysByPhone). Null when neither
   * does, and when both do: then each message keeps the day its own file gives. */
  private clockOfDays(): ((at: number) => string) | null {
    const fits = (dayOf: (at: number) => string | null) => this.at.every((at, n) => at === null || dayOf(at) === this.day[n]);
    if (!phoneSaysDay()) return fits(dayAt) ? dayAt : null;
    const here = (at: number) => dayOfMoment(at * 1000) ?? dayAt(at);
    const [written, phones] = [fits(dayAt), fits(here)];
    return written === phones ? null : written ? dayAt : here;
  }

  /** [for each row, the place of the same message here or null; the seconds to add to its time], or null. */
  private match(rows: Line[], step: number, sure: Sure): [(number | null)[], number[]] | null {
    const count = this.at.length;
    const tick = step ? (at: number) => Math.floor(at / step) : (at: number) => at;
    let shifts: number[] = new Array<number>(rows.length).fill(0);
    let others: number[] | null = null;
    if (step === 60) [shifts, others] = this.shifts(rows);
    const found: (number | null)[] = new Array<number | null>(rows.length).fill(null);
    const free: boolean[] = new Array<boolean>(count).fill(true);
    const numbers = new Map<number | string, number>();
    for (let n = 0; n < count; n++) if (this.uid[n] !== null) numbers.set(this.uid[n]!, n);
    if (numbers.size) {
      for (let j = 0; j < rows.length; j++) {
        // by the message's own number
        const uid = rows[j][4];
        const n = uid !== null ? numbers.get(uid) : undefined;
        if (n !== undefined && free[n]) {
          found[j] = n;
          free[n] = false;
        }
      }
    }
    let spots = spotsOf(count, (n) => (free[n] ? `${tick(this.when(n))} ${this.said[n]}` : null));
    for (const tried of others ? [shifts, others] : [shifts]) {
      // by its time and words
      for (let j = 0; j < rows.length; j++) {
        if (found[j] !== null) continue;
        const [at, day, , said, uid] = rows[j];
        const n = this.take(spots.get(`${tick(moment(at, day) + tried[j])} ${said}`), uid);
        if (n === null) continue;
        found[j] = n;
        free[n] = false;
        shifts[j] = tried[j];
      }
    }
    const votes = new Map<string, Map<string, number>>(); // who wrote it here, for who wrote it there
    let both = 0;
    for (let j = 0; j < rows.length; j++) {
      const n = found[j];
      if (n === null) continue;
      both += 1;
      if (!rows[j][3] && rows[j][4] === null) continue;
      let vote = votes.get(rows[j][2]);
      if (!vote) votes.set(rows[j][2], (vote = new Map()));
      vote.set(this.who[n], (vote.get(this.who[n]) ?? 0) + 1);
    }
    let evident = true;
    let agreed: () => boolean = () => true;
    if (step === 60 || sure !== 'same number') {
      let [ourFirst, ourLast, first, last] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let n = 0; n < count; n++) [ourFirst, ourLast] = [Math.min(ourFirst, this.when(n)), Math.max(ourLast, this.when(n))];
      const moved = rows.map((row, j) => moment(row[0], row[1]) + shifts[j]);
      for (const at of moved) [first, last] = [Math.min(first, at), Math.max(last, at)];
      const [low, high] = [Math.max(ourFirst, first), Math.min(ourLast, last)];
      let here = 0;
      for (let n = 0; n < count; n++) if (low <= this.when(n) && this.when(n) <= high) here += 1;
      const there = moved.reduce((sum, at) => sum + (low <= at && at <= high ? 1 : 0), 0);
      evident = both > 0 && 2 * both >= Math.min(here, there);
      if (renamed(sure)) agreed = () => this.agree(rows, found, moved, low, high, sure);
      if (!evident && (Math.min(here, there) > 0 || byWhatWasSaid(sure)) && sure !== 'same number') return null;
    }
    const known = new Set(this.who);
    const also = new Map(this.also);
    for (const [name, vote] of votes) if (!known.has(name)) also.set(name, most(vote) as string);
    if (evident) {
      // the same minute and person, other words: it was edited, or one copy has the picture's name instead
      spots = spotsOf(count, (n) => (free[n] ? `${tick(this.when(n))} ${this.who[n]}` : null));
      if (spots.size) {
        for (let j = 0; j < rows.length; j++) {
          if (found[j] !== null) continue;
          const [at, day, who, said, uid] = rows[j];
          found[j] = this.take(spots.get(`${tick(moment(at, day) + shifts[j])} ${also.get(who) ?? who}`), uid, step === 60 ? said : null);
        }
      }
    }
    if (!agreed()) return null;
    this.also = also;
    return [found, shifts];
  }

  /** Whether nearly every message of the time both copies cover is in both, from each who wrote. */
  private agree(rows: Line[], found: (number | null)[], moved: number[], low: number, high: number, sure: Sure): boolean {
    const same = new Set(found);
    const here = [0, 0]; // [in one copy only, in both]
    const there = new Map<string, number[]>();
    for (let n = 0; n < this.at.length; n++) if (low <= this.when(n) && this.when(n) <= high) here[same.has(n) ? 1 : 0] += 1;
    for (let j = 0; j < rows.length; j++) {
      if (moved[j] < low || moved[j] > high) continue;
      let one = there.get(rows[j][2]);
      if (!one) there.set(rows[j][2], (one = [0, 0]));
      one[found[j] === null ? 0 : 1] += 1;
    }
    const each = [...there.values()];
    if ([here, ...each].some(([alone, both]) => alone > Math.max(1, Math.floor((alone + both) / 10)))) return false;
    return sure !== 'other name, short answers' || each.filter(([, both]) => both >= MANY).length > 1;
  }

  /** The first of these places that can be the same message, and it is used up. Two different numbers are two messages, and
   * so are two different texts in one minute: `said` is given where only the minute is known. */
  private take(places: number[] | undefined, uid: number | string | null, said: string | null = null): number | null {
    if (!places) return null;
    for (let k = places.length - 1; k >= 0; k--) {
      if ((uid === null || this.uid[places[k]] === null) && (said === null || edited(this.said[places[k]], said))) return places.splice(k, 1)[0];
    }
    return null;
  }

  /** How many seconds to add to each row's time to get this chat's clock. A phone that moved to another time zone writes
   * every message in the new one, summer time included, so the difference can change along the chat: it is taken from the
   * nearest message whose words are in both copies once. The second list has the next nearest, on the other side: right
   * after the clocks change, that is the one. */
  private shifts(rows: Line[]): [number[], number[] | null] {
    let anchors: [number, number][] = [];
    for (const least of [LONG, 1]) {
      const here = single(this.said.length, (n) => this.said[n], least);
      const there = single(rows.length, (n) => rows[n][3], least);
      anchors = [];
      for (const [said, n] of there) {
        const place = here.get(said);
        if (n === null || place === null || place === undefined) continue;
        const at = moment(rows[n][0], rows[n][1]);
        const shift = toMinute(this.when(place)) - toMinute(at);
        if (Math.abs(shift) <= FARTHEST && shift % QUARTER === 0) anchors.push([at, shift]);
      }
      if (anchors.length >= 2) break;
    }
    const votes = new Map<number, number>();
    for (const [, shift] of anchors) votes.set(shift, (votes.get(shift) ?? 0) + 1);
    const top = Math.max(0, ...votes.values());
    const least = top === 1 && votes.size > 1 ? 2 : Math.max(Math.min(2, top), top * 0.1); // one message alone, among others that disagree, says nothing
    anchors = anchors.filter(([, shift]) => shift === 0 || votes.get(shift)! >= least).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (!anchors.length) return [new Array<number>(rows.length).fill(0), null];
    const out: number[] = [];
    const others: number[] = [];
    for (const row of rows) {
      const at = moment(row[0], row[1]);
      let [low, high] = [0, anchors.length];
      while (low < high) {
        const middle = (low + high) >> 1;
        if (anchors[middle][0] < at) low = middle + 1;
        else high = middle;
      }
      let before = anchors[Math.max(low - 1, 0)];
      let after = anchors[Math.min(low, anchors.length - 1)];
      if (at - before[0] > after[0] - at) [before, after] = [after, before];
      out.push(before[1]);
      others.push(after[1]);
    }
    return [out, others];
  }

  /** Who of the people in it is me. */
  calledMe(me: Set<string>): Map<string, boolean> {
    const mine = new Map<string, boolean>();
    for (const who of this.who) if (!mine.has(who)) mine.set(who, this.mine.has(who) || who === ME || me.has(casefold(this.called.get(who) ?? who)));
    return mine;
  }

  /** The name and people of the copy whose name I wrote something about, or else of the oldest one, so my words stay with
   * someone who changes their name. A number, or what a service writes for someone who has left, only when no copy has a name. */
  name(): [string | null, string[]] {
    let best: [number, string, string[]] | null = null;
    const rank = (name: string) => (realName(name) ? 2 : 0) + (this.about.said(name) ? 1 : 0);
    for (const one of this.names) {
      const more = best ? rank(one[1]) - rank(best[1]) : 1;
      if (!best || more > 0 || (more === 0 && one[0] < best[0])) best = one;
    }
    return best ? [best[1], best[2]] : [null, []];
  }

  /** The places of its messages, oldest first; a chat with one copy keeps the order of its file. */
  order(): number[] {
    const places = this.at.map((_, n) => n);
    if (this.copies > 1) places.sort((a, b) => this.when(a) - this.when(b) || a - b);
    return places;
  }
}

/** Counter.most_common(1)[0][0]: a tie goes to the one seen first. */
function most(counter: Map<string, number>): string | undefined {
  let best: string | undefined;
  for (const [key, n] of counter) if (best === undefined || n > counter.get(best)!) best = key;
  return best;
}


type Coming = { kind?: Kind; people?: string[]; mine?: string[]; called?: Map<string, string>; made?: number; look?: boolean };

/** The chats of one service. A copy of a chat finds its chat by the service's own number for it, or else by its name or
 * the phone number that stands for it, or else (WhatsApp, where a file has only a name, and people get renamed) by what
 * was said in it. */
export class Chats {
  all: Chat[] = [];
  keys = new Map<string, Chat[]>(); // more than one only when I wrote something about each of its names
  names = new Map<string, Chat[]>();
  rare = new Map<string, [Chat, number] | null>(); // words said once in all chats → their chat, and when
  put: (chat: Chat) => void;
  step: number;
  about: About;

  constructor(put: (chat: Chat) => void, step = 0, about = NOTHING_SAID) {
    this.put = put;
    this.step = step;
    this.about = about;
  }

  /** One copy of one chat; `rows` are oldest first. `look`: whether to look for it by name and words when its number is new
   * or it has none. */
  add(key: string | null, name: string | null, rows: Line[], { kind = null, people = [], mine = [], called, made, look = true }: Coming = {}): Chat {
    let ends = rows.length ? -Infinity : 0;
    for (const row of rows) ends = Math.max(ends, moment(row[0], row[1]));
    const version = made ?? ends;
    const known = knownAs(name);
    const mayBe = (one: Chat) => !name || one.names.every(([, was]) => was === name || !this.about.apart(was, name));
    let chat = key !== null ? this.keys.get(key)?.find(mayBe) : undefined;
    if (chat) chat.join(rows, version, this.step);
    else if (look) {
      const byName: Sure = realName(name) ? 'name' : 'same number';
      const named = (known && this.names.get(known)) || [];
      const tries: [Sure, Chat][] = [
        ...named.map((one): [Sure, Chat] => [key === null || one.key === null ? byName : 'words', one]),
        ...this.byWords(rows, known),
      ];
      chat = tries.find(([sure, one]) => mayBe(one) && one.join(rows, version, this.step, sure))?.[1];
    }
    if (!chat) {
      chat = new Chat(key, kind);
      chat.about = this.about;
      chat.join(rows, version, this.step);
      this.all.push(chat);
    }
    if (key !== null) {
      const those = this.keys.get(key);
      if (!those) this.keys.set(key, [chat]);
      else if (!those.includes(chat)) those.push(chat);
    }
    if (name) chat.names.push([ends, name, people]);
    if (known) {
      const those = this.names.get(known);
      if (!those) this.names.set(known, [chat]);
      else if (!those.includes(chat)) those.push(chat);
    }
    for (const who of mine) chat.mine.add(chat.also.get(who) ?? who);
    for (const [who, so] of called ?? []) {
      const here = chat.also.get(who) ?? who;
      if (!chat.called.has(here)) chat.called.set(here, so);
    }
    if (this.step === 60) {
      for (const [at, day, , said] of rows) {
        if (!atLeast(said, RARE)) continue;
        const was = this.rare.get(said);
        if (was === undefined) this.rare.set(said, [chat, moment(at, day)]);
        else if (was && was[0] !== chat) this.rare.set(said, null); // said in two chats: it leads nowhere
      }
    }
    return chat;
  }

  /** The chats where the same things were said at the same times under another name, and how sure that makes me. Both sides
   * have to have said something long there more than once: what only I wrote can be one message to many, and what only they
   * wrote can be a text passed on. A group needs three who write, since two can post the same in two groups. */
  private byWords(rows: Line[], known: string | null): [Sure, Chat][] {
    if (this.step !== 60) return [];
    const votes = new Map<Chat, Map<string, Set<string>>>();
    for (const [at, day, who, said] of rows) {
      const hit = atLeast(said, RARE) ? this.rare.get(said) : null;
      if (!hit) continue;
      const shift = toMinute(hit[1]) - toMinute(moment(at, day));
      if (Math.abs(shift) > FARTHEST || shift % QUARTER !== 0) continue;
      let vote = votes.get(hit[0]);
      if (!vote) votes.set(hit[0], (vote = new Map()));
      const those = vote.get(who);
      if (those) those.add(said);
      else vote.set(who, new Set([said]));
    }
    if (!votes.size) return [];
    const them = new Set([...new Set(rows.map((row) => row[2]))].filter((who) => who === THEM || (known !== null && knownAs(who) === known)));
    const total = (said: Map<string, Set<string>>) => [...said.values()].reduce((sum, those) => sum + those.size, 0);
    return [...votes].sort((a, b) => total(b[1]) - total(a[1])).flatMap(([chat, said]): [Sure, Chat][] => {
      const all = total(said);
      const theirs = [...said].reduce((sum, [who, those]) => sum + (them.has(who) ? those.size : 0), 0);
      const sides = them.size ? [theirs, all - theirs] : [...said.values()].map((those) => those.size);
      if (!them.size && known !== null && sides.length < 3) return [];
      if (all >= ENOUGH && sides.length > 1 && (Math.min(...sides) > 1 || sides.length > 2)) return [['other name', chat]];
      return theirs >= MANY ? [['other name, short answers', chat]] : [];
    });
  }

  settle(): void {
    for (const chat of this.all) this.put(chat);
  }
}

/** A name as it is compared: a file's name loses the signs a folder can't have, and an iPhone writes "ë" as two letters. */
const bare = (name: string) => casefold(name.normalize('NFKC')).replace(/[^\p{L}\p{N}]/gu, '') || casefold(name);

/** Adds my name to `me` when nobody in any of these chats is known as me: two people write in a chat that is called after
 * one of them, so the other one is me. So one chat is enough, and so is a service that calls me by another name than the
 * rest. Someone a chat of mine is called after is never me. */
export function findMeByTitle(me: Set<string>, chats: Chats): void {
  const inIt = chats.all.map((chat) => [...chat.calledMe(me)]);
  if (inIt.some((who) => who.some(([, mine]) => mine))) return;
  const titles = chats.all.map((chat) => bare(chat.name()[0] ?? ''));
  const others = new Map<string, number>();
  chats.all.forEach((chat, i) => {
    const who = inIt[i].map(([name]) => name).filter((name) => name[0] !== '\u0000').map((name) => chat.called.get(name) ?? name);
    const rest = who.filter((name) => bare(name) !== titles[i]);
    if (who.length === 2 && rest.length === 1 && !titles.includes(bare(rest[0]))) others.set(rest[0], (others.get(rest[0]) ?? 0) + 1);
  });
  if (others.size) me.add(casefold(most(others) as string));
}

/** Adds my names to `me`. When none is known, whoever is in most chats is me. A name I had in another copy is mine as well:
 * the same messages carry it there. */
export function findMe(me: Set<string>, stores: Chats[], people: (chat: Chat) => Iterable<string> = (chat) => chat.who): void {
  const all = stores.flatMap((store) => store.all);
  const same = new Map<string, string>();
  for (const chat of all) {
    for (const [name, here] of chat.also) {
      if (here === ME) me.add(casefold(chat.called.get(name) ?? name));
      else if (realName(name) && realName(here) && !same.has(name)) same.set(name, here);
    }
  }
  const root = (name: string) => {
    const seen = new Set<string>();
    while (same.has(name) && !seen.has(name)) {
      seen.add(name);
      name = same.get(name) as string;
    }
    return name;
  };
  if (!me.size) {
    const presence = new Map<string, number>();
    let chats = 0;
    for (const chat of all) {
      const named = new Set<string>();
      for (const name of new Set(people(chat))) if (name[0] !== '\u0000') named.add(root(name));
      for (const name of named) presence.set(name, (presence.get(name) ?? 0) + 1);
      if (named.size) chats += 1;
    }
    if (chats > 1) me.add(casefold(most(presence) as string));
  }
  const names = [...same].flat();
  const mine = new Set(names.filter((name) => me.has(casefold(name))).map(root));
  for (const name of names) if (mine.has(root(name))) me.add(casefold(name));
}

/** What one of a service's files tells with the day only, and another with the time in another time zone (Netflix: the list
 * on the website, and the copy I can ask for). The day can be one off, so these wait until both have been read. */
class NearDays {
  timed = new Map<string, number>(); // thing and day, in the file that has the time
  rows: [thing: string, day: string][] = [];
  put: (thing: string, day: string) => void;

  constructor(put: (thing: string, day: string) => void) {
    this.put = put;
  }

  settle(): void {
    for (const [thing, day] of this.rows) {
      const near = this.timed.size ? [day, ...beside(day)].find((one) => (this.timed.get(`${one} ${thing}`) ?? 0) > 0) : undefined;
      if (near) this.timed.set(`${near} ${thing}`, this.timed.get(`${near} ${thing}`)! - 1);
      else this.put(thing, day);
    }
  }
}

function beside(day: string): string[] {
  const at = Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));
  if (Number.isNaN(at)) return [];
  return [-86400000, 86400000].map((by) => new Date(at + by).toISOString().slice(0, 10));
}

/** What all the copies read so far hold, each thing once. */
export class Copies {
  private known = new Map<string, Map<string, number>>(); // kind → thing → how many times the fullest copy has it
  private here = new Map<string, Map<string, number>>(); // the same for the file being read
  private kept = new Map<string, Things | Chats | NearDays>(); // what waits until every file is read, in the order it came

  private diaries: [heads: Set<string>, known: Map<string, [mood: string, note: string]>][] = []; // the mood diaries so far, with the first lines of their files
  private about: About;

  constructor(about = NOTHING_SAID) {
    this.about = about;
  }

  nextFile(): void {
    this.here = new Map();
  }

  /** Whether this is one more than the other files have of the same thing. */
  fresh(kind: string, key: string): boolean {
    let here = this.here.get(kind);
    if (!here) this.here.set(kind, (here = new Map()));
    let known = this.known.get(kind);
    if (!known) this.known.set(kind, (known = new Map()));
    const count = (here.get(key) ?? 0) + 1;
    here.set(key, count);
    if (count <= (known.get(key) ?? 0)) return false;
    known.set(key, count);
    return true;
  }

  /** Which mood diary this file is of. Two apps can both have a line for one day, so it goes by the file's first line, or,
   * since an app adds a column now and then, by saying the same as before about half of the days or more. `days`:
   * when → its mood and note. */
  diary(head: string, days: Map<string, [mood: string, note: string]>): number {
    const place = this.diaries.findIndex(([heads, known]) => {
      const both = [...days].filter(([when]) => known.has(when));
      return heads.has(head) || (both.length > 0 && 2 * both.filter(([when, [mood, note]]) => known.get(when)![0] === mood && oneNote(known.get(when)![1], note)).length >= both.length);
    });
    if (place < 0) return this.diaries.push([new Set([head]), new Map(days)]) - 1;
    const [heads, known] = this.diaries[place];
    heads.add(head);
    for (const [when, said] of days) known.set(when, said);
    return place;
  }

  things(kind: string, rows: Thing[], put: (value: string[]) => void, close?: (was: string[], now: string[]) => boolean, blend?: (was: string[], now: string[]) => string[]): void {
    this.waiting(kind, () => new Things(put, close, blend)).add(rows);
  }

  chats(kind: string, put: (chat: Chat) => void, step = 0): Chats {
    return this.waiting(kind, () => new Chats(put, step, this.about));
  }

  nearDays(kind: string, put: (thing: string, day: string) => void): NearDays {
    return this.waiting(kind, () => new NearDays(put));
  }

  private waiting<T extends Things | Chats | NearDays>(kind: string, make: () => T): T {
    const was = this.kept.get(kind);
    if (was) return was as T;
    const made = make();
    this.kept.set(kind, made);
    return made;
  }

  /** Every file has been read: what waited is written down. */
  settle(): void {
    const { kept } = this;
    this.kept = new Map();
    this.known = new Map();
    this.here = new Map();
    for (const one of kept.values()) one.settle();
  }
}
