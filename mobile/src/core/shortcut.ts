// What the Shortcuts app hands over: messages and notes, which the phone gives to no app by itself. A shortcut finds them
// and passes them to Selfkeeper's action "Add to Selfkeeper" (plugins/shortcuts), one dictionary a line. Here the lines
// become messages and notes, are kept beside the ones that came before, each once, and join what my downloads say.
//
// Shortcuts doesn't say who a message is from in the way a download does: it gives the name of the chat, the name of the
// one who wrote (nothing for some of my own and for numbers I haven't saved) and the time. Who is me is worked out from
// that, and a chat with a number I haven't saved stays "an unknown number", as in every other copy of my messages. A phone
// may call one person two things, "Anna" over the chat and "Anna Berg" or her number beside her words: she is one person.
// No React Native here, so tests run it.

import { localDay } from './dates.ts';
import { minuteOfMoment } from './minutes.ts';
import { handleKey, type FileLife } from './readers.ts';
import { casefold, squash } from './text.ts';

/** One message: when (milliseconds), the chat's name, who wrote it, and the words. */
export type Handed = [at: number, chat: string, from: string, text: string];
/** One note: its day, its first line, and the rest. */
export type HandedNote = [day: string, title: string, note: string];
export type FromShortcuts = { messages: Handed[]; notes: HandedNote[] };
export const NOTHING_HANDED: FromShortcuts = { messages: [], notes: [] };

const TEXTS = 'text messages';
const NOTES = 'notes of my own';
const APPLE = Date.UTC(2001, 0, 1); // Apple's own clock counts seconds from here

/** The dictionaries in a text, one after another, however they are set apart; what isn't one is left out. */
function dictionaries(text: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  let [depth, start, quoted, escaped] = [0, 0, false, false];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') quoted = false;
    } else if (c === '"') quoted = depth > 0;
    else if (c === '{') {
      if (depth++ === 0) start = i;
    } else if (c === '}' && depth && --depth === 0) {
      try {
        out.push(JSON.parse(text.slice(start, i + 1)) as Record<string, unknown>);
      } catch {
        // half a dictionary: a run that was stopped
      }
    }
  }
  return out;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAY_ALONE = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
const WORDS = /^(?:[a-z]+,?\s+)?(?:([a-z]{3,9})\.?\s+(\d{1,2})|(\d{1,2})\.?\s+([a-z]{3,9})\.?),?\s+(\d{4})(?:,?\s+(?:at\s+)?(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m)?)?$/i;

/** A day alone, or a date in words ("Dec 20, 2026 at 9:15 AM"), by this phone's clock. Read here, because Date.parse in the
 * app is not the one in the tests: it knows no such words, and takes a day alone for midnight in London. */
function inWords(said: string): number {
  const alone = DAY_ALONE.exec(said);
  const [, name, after, before, named, year, hour, minute, second, half] = alone ? [] : (WORDS.exec(said) ?? []);
  if (!alone && !year) return Number.NaN;
  const month = alone ? Number(alone[2]) - 1 : MONTHS.indexOf((name ?? named).slice(0, 3).toLowerCase());
  const day = Number(alone ? alone[3] : (after ?? before));
  const hours = half ? (Number(hour) % 12) + (half.toLowerCase() === 'pm' ? 12 : 0) : Number(hour ?? 0);
  const at = new Date(Number(alone ? alone[1] : year), month, day, hours, Number(minute ?? 0), Number(second ?? 0));
  // Feb 30 is nobody's day, and neither is a month that isn't one
  return month >= 0 && at.getMonth() === month && at.getDate() === day ? at.getTime() : Number.NaN;
}

/** A time as Shortcuts may write it: a number of seconds (from 1970 or from 2001, with the phone's own way to write a
 * number), a date with a time zone, or a date in words. Null for anything else, and for a day still to come. */
export function handedTime(value: unknown, now: number): number | null {
  const said = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
  let at = Number.NaN;
  if (/^\d[\d\s.,'’]*$/.test(said) && said.replace(/\D/g, '').length >= 9) {
    const plain = said.replace(/[\s'’]/g, '');
    const cut = /[.,]\d+$/.exec(plain);
    const whole = cut && plain.slice(0, cut.index).replace(/\D/g, '').length >= 9 ? plain.slice(0, cut.index) : plain;
    const seconds = Number(whole.replace(/\D/g, ''));
    // before 2005 in the count from 1970 is after 2032 in the count from 2001: no message is from either
    at = seconds > 1e11 ? seconds : seconds < 1.1e9 ? APPLE + seconds * 1000 : seconds * 1000;
  } else if (/\d{4}/.test(said)) {
    const plain = said.replace(/[\u202f\u00a0]/g, ' ');
    at = inWords(plain);
    if (Number.isNaN(at) && !DAY_ALONE.test(plain)) at = Date.parse(plain);
  }
  return Number.isFinite(at) && at > APPLE && at <= now + 86_400_000 ? at : null;
}

const words = (value: unknown): string => (typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '');

// a phone puts marks for the direction of writing around names and numbers, which nobody sees
const MARKS = /[\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g;
const called = (value: unknown): string => squash(words(value).replace(MARKS, ''));

/** How many things there are in a text a shortcut handed over, whether or not they can be read; words that are none of
 * them count as one. */
export const thingsIn = (text: string): number => dictionaries(text).length || (text.trim() ? 1 : 0);

/** What is in the text a shortcut handed over. `now` is the time it is read. */
export function handed(text: string, now: number): FromShortcuts {
  const out: FromShortcuts = { messages: [], notes: [] };
  for (const raw of dictionaries(text)) {
    const one = new Map(Object.entries(raw).map(([key, value]) => [key.trim().toLowerCase(), value]));
    const at = handedTime(one.get('date'), now);
    if (at === null) continue;
    if (one.has('note')) {
      const title = squash(words(one.get('title')));
      const note = words(one.get('note')).trim();
      // the first line of a note is its title, and Shortcuts gives it in both places
      const [first, ...rest] = note.split('\n');
      const body = title && squash(first) === title ? rest.join('\n').trim() : note;
      if (title || body) out.notes.push([localDay(at), title || squash(first).slice(0, 80), title ? body : rest.join('\n').trim()]);
    } else if (called(one.get('chat'))) out.messages.push([at, called(one.get('chat')), called(one.get('from')), words(one.get('text')).trim()]);
  }
  return out;
}

/** What was kept, by the names my phone uses now. A number I have saved since, or a chat that was renamed, comes in again
 * with the same words at the same seconds under its new name: all of that chat goes by the new one then. The same list
 * when nothing was renamed. */
function asCalledNow(had: Handed[], now: Handed[]): Handed[] {
  if (!had.length || !now.length) return had;
  const id = ([at, , , text]: Handed) => `${Math.floor(at / 1000)} ${text}`;
  const name = (said: string) => casefold(called(said));
  const [first, last] = now.reduce(([a, b], [at]) => [Math.min(a, at), Math.max(b, at)], [Infinity, 0]);
  const still = new Set(now.map((one) => name(one[1])));
  const again = new Map(now.map((one) => [id(one), one]));
  const news = new Map<string, { chat: string; from: Map<string, string> } | null>(); // null: not all of it came again
  for (const one of had) {
    const chat = name(one[1]);
    if (still.has(chat) || one[0] < first || one[0] > last || news.get(chat) === null) continue;
    const it = one[3] ? again.get(id(one)) : undefined;
    const was = news.get(chat);
    if (!it || (was && was.chat !== it[1])) news.set(chat, null);
    else if (was) was.from.set(name(one[2]), it[2]);
    else news.set(chat, { chat: it[1], from: new Map([[name(one[2]), it[2]]]) });
  }
  if (![...news.values()].some(Boolean)) return had;
  return had.map((one): Handed => {
    const it = news.get(name(one[1]));
    return it ? [one[0], it.chat, it.from.get(name(one[2])) ?? one[2], one[3]] : one;
  });
}

/** What was kept with what just came, each once: a shortcut reads the last days again every time it runs. A note I have
 * changed since is there as it is now. */
export function handedTogether(before: FromShortcuts, now: FromShortcuts): FromShortcuts {
  const renamed = asCalledNow(before.messages, now.messages);
  const had = renamed === before.messages ? before : { ...before, messages: renamed };
  const key = ([at, chat, from, text]: Handed) => [Math.floor(at / 1000), called(chat), called(from), text].join('\u0000');
  const messages = new Map(had.messages.map((one) => [key(one), one]));
  for (const one of now.messages) if (!messages.has(key(one))) messages.set(key(one), one);
  const notes = new Map(had.notes.map((one) => [`${one[0]} ${one[1]}`, one]));
  for (const one of now.notes) notes.set(`${one[0]} ${one[1]}`, one);
  if (messages.size === had.messages.length && now.notes.every((one) => had.notes.some((was) => was.join('\u0000') === one.join('\u0000')))) return had;
  return { messages: [...messages.values()].sort((a, b) => a[0] - b[0]), notes: [...notes.values()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)) };
}

/** A chat that goes by a number and not a name: a phone number, or a short one of a bank. */
const isNumber = (name: string) => /^(?:tel:)?\+?[\d\s().~\u2010-\u2015-]{3,}$/.test(called(name)) && /\d/.test(name);
const isAddress = (name: string) => /^\S+@\S+\.\S+$/.test(name);
/** Whether this is what someone is called, and not where they write from. */
export const isName = (name: string) => !!name && !isNumber(name) && !isAddress(name);

const parts = (name: string) => casefold(name).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** Whether every word of a name is in a longer one: "Anna" or "Anna B." in "Anna Berg". */
const partOf = (short: string[], long: string[]) =>
  short.length <= long.length && short.some((word) => word.length > 1) && short.every((word) => long.some((each) => (word.length > 1 ? each === word : each.startsWith(word))));
/** How near the name of a chat is to the name of the one who writes in it: 3 for the same words, 2 when the chat has the
 * shorter one ("Anna" and "Anna Berg"), 1 when it has the longer one, which can also be a group ("Anna's birthday"), 0 for
 * two different names. */
function nearness(chat: string, writer: string): 0 | 1 | 2 | 3 {
  if (casefold(chat) === casefold(writer)) return 3;
  const [one, other] = [parts(chat), parts(writer)];
  return partOf(one, other) ? (one.length === other.length ? 3 : 2) : partOf(other, one) ? 1 : 0;
}
/** The names in the name of a group nobody has named: "Anna, Leo & Mom", "Anna and 2 others". Empty for any other. */
function severalNames(name: string): string[] {
  const each = name.split(/\s*,\s*|\s+(?:&|and|и|y|et|und|e)\s+/iu).filter(Boolean);
  return each.length > 1 ? each : [];
}

type Open = { list: Handed[]; title: string; wrote: Map<string, string> }; // who wrote in it: their name, folded, and as it is

/** My own names in these chats. In a chat with one person, the one who isn't them is me. */
function mineIn(all: Open[], me: ReadonlySet<string>): Set<string> {
  const mine = new Set(me);
  const two = all.filter(({ wrote }) => wrote.size === 2);
  for (const { title, wrote } of two) if (wrote.has(casefold(title))) for (const who of wrote.keys()) if (who !== casefold(title)) mine.add(who);
  if (all.some(({ wrote }) => [...wrote.keys()].some((who) => mine.has(who)))) return mine;
  // no chat goes by the very name beside their words: I am the one who writes in more of them than anyone else, and none
  // of them is named after me. Where my words come without a name, one such chat isn't enough to say so
  const nameless = all.some(({ list, title }) => isName(title) && list.some(([, , from]) => !from));
  const theirs = new Set(all.flatMap(({ title, wrote }) => [...wrote].flatMap(([who, name]) => (nearness(title, name) ? [who] : []))));
  const chats = new Map<string, number>();
  for (const { wrote } of two) for (const who of wrote.keys()) if (!theirs.has(who)) chats.set(who, (chats.get(who) ?? 0) + 1);
  const [first, second] = [...chats].sort((a, b) => b[1] - a[1]);
  if (first && first[1] > (second?.[1] ?? 0) && (first[1] > 1 || !nameless)) mine.add(first[0]);
  return mine;
}

const TALK = 5; // so many messages from each side, and nobody else's: that is two people talking, whatever the chat is called

type Chat = { name: string; group: boolean; rows: { at: number; mine: boolean; text: string; by: string }[] };

// my life, the list of who I talked to and the count of people all ask for the chats of one and the same list
const made = new WeakMap<Handed[], { me: ReadonlySet<string>; names: number; chats: Chat[] }>();

/** The messages as chats: who each one is with, and which are mine. `me` are my own names, folded. */
export function handedChats(messages: Handed[], me: ReadonlySet<string>): Chat[] {
  const was = made.get(messages);
  if (was && was.me === me && was.names === me.size) return was.chats;
  const chats = chatsOf(messages, me);
  made.set(messages, { me, names: me.size, chats });
  return chats;
}

// a heart on a message comes as a message of its own, with the whole one in it: nobody wrote that (as in selfkeeper.py)
const REACTION = /^(?:(?:Loved|Liked|Disliked|Laughed at|Emphasized|Questioned|Reacted \S+ to) “[^]*”|(?:Removed an? .+ from) “[^]*”)$/;

function chatsOf(messages: Handed[], me: ReadonlySet<string>): Chat[] {
  const chats = new Map<string, Handed[]>();
  for (const [at, chat, from, text] of messages) {
    if (REACTION.test(text)) continue;
    const one: Handed = [at, called(chat), called(from), text]; // what was kept before the marks were taken off has them still
    const key = handleKey(one[1]) ?? casefold(one[1]);
    const list = chats.get(key);
    if (list) list.push(one);
    else chats.set(key, [one]);
  }
  const all = [...chats.values()].map((list): Open => ({
    list, title: list[list.length - 1][1], wrote: new Map(list.flatMap(([, , from]) => (from ? [[casefold(from), from] as const] : []))),
  }));
  const mine = mineIn(all, me);
  const seen = all.map((chat) => {
    const others = [...chat.wrote].filter(([who]) => !mine.has(who));
    return { ...chat, others, near: others.length === 1 ? nearness(chat.title, others[0][1]) : 0 };
  });

  // someone has one chat with me: the one named after them, or else the one we write in most
  const own = new Map<string, (typeof seen)[number]>();
  for (const chat of seen) {
    if (chat.others.length !== 1) continue;
    const was = own.get(chat.others[0][0]);
    if (!was || chat.near > was.near || (chat.near === was.near && chat.list.length > was.list.length)) own.set(chat.others[0][0], chat);
  }
  const alike = seen.some(({ near, title }) => near && isName(title)); // this phone does call a person the same in both places
  const known = seen.flatMap(({ title, others }) => [title, ...others.map(([, name]) => name)]).filter((name) => isName(name) && !severalNames(name).length);
  return seen.map((chat): Chat => {
    const { list, title, others, near } = chat;
    const number = !isName(title);
    const only = others.length === 1 ? others[0][1] : '';
    // nobody's name is on a message from a number I haven't saved, nor on some of mine: there it isn't known, so it isn't said to be mine
    const rows = list.map(([at, , from, text]) => ({ at, mine: from ? mine.has(casefold(from)) : !number, text, by: from }));
    const several = number || near === 3 ? [] : severalNames(title);
    const listed = several.length > 2 || (several.length > 1 && several.every((one) => /^\d+ /.test(one) || known.some((name) => nearness(one, name))));
    const my = rows.filter((row) => row.mine).length;
    const talk = my >= TALK && rows.length - my >= TALK;
    const group = others.length > 1 || listed || (!!only && !number && near < 2 && (own.get(others[0][0]) !== chat || (!near && alike && !talk)));
    // the fuller of a person's two names is the one my other apps know them by
    const fuller = !group && !number && isName(only) && (near === 2 || near === 0);
    return { name: fuller ? only : title, group, rows };
  });
}

/** Who a chat is with, as my people have it. */
const withWhom = ({ name, group }: Chat): string => (isNumber(name) ? 'an unknown number' : isAddress(name) ? 'an unknown address' : name + (group ? ' (group)' : ''));

/** How many people, groups, and numbers without a name are in what came in. */
export function handedWith(messages: Handed[], me: ReadonlySet<string>): { people: number; groups: number; numbers: number } {
  const chats = handedChats(messages, me);
  const people = new Set(chats.filter(({ name, group }) => !group && isName(name)).map(({ name }) => casefold(name)));
  return { people: people.size, groups: chats.filter(({ group }) => group).length, numbers: chats.filter(({ name, group }) => !group && !isName(name)).length };
}

/** My life with what came through Shortcuts. The same object when nothing did. Messages up to the last day my downloads
 * have of them are left out: a backup read on a computer has them all, and better. */
export function withShortcuts(files: FileLife, { messages, notes }: FromShortcuts): FileLife {
  const until = files.held.get(TEXTS)?.last ?? '';
  const fresh = messages.filter(([at]) => localDay(at) > until);
  const known = new Set([...files.notes.values()].flat().map(([day, title]) => `${day} ${casefold(title)}`));
  const mine = notes.filter(([day, title]) => !known.has(`${day} ${casefold(title)}`));
  if (!fresh.length && !mine.length) return files;
  const counters = <T extends Map<string, number>>(map: Map<string, T>) => new Map([...map].map(([key, each]) => [key, new Map(each)]));
  const out = Object.assign(Object.create(Object.getPrototypeOf(files)) as FileLife, files, {
    read: new Map(files.read),
    sent: new Map(files.sent),
    talk: counters(files.talk),
    people: new Map([...files.people].map(([name, card]) => [name, { ...card }])),
    held: new Map([...files.held].map(([what, card]) => [what, what === TEXTS || what === NOTES ? { ...card, months: new Map(card.months), people: new Map([...card.people].map(([name, [last, n]]) => [name, [last, n] as [string, number]])) } : card])),
    replies: [...files.replies],
    said: [...files.said],
    notes: new Map([...files.notes].map(([key, list]) => [key, [...list]])),
  });
  // who is who is worked out from everything that ever came, so a quiet week doesn't turn a group into a person
  const from = fresh[0]?.[0] ?? Infinity;
  for (const chat of handedChats(messages, files.me)) {
    const person = withWhom(chat);
    const rows = chat.rows.filter(({ at }) => at >= from);
    for (const { at, mine: my } of rows) {
      const day = localDay(at);
      out.message(day, person, my);
      out.hold(TEXTS, day, [person]);
      out.read.set(TEXTS, (out.read.get(TEXTS) ?? 0) + 1);
    }
    if (chat.group) out.inGroup(person, rows.map(({ at, mine: my, text, by }) => [localDay(at), my ? '' : isName(by) ? by : 'Someone', text, at / 1000, minuteOfMoment(at)]));
    else out.conversation(person, rows.map(({ at, mine: my, text }) => [localDay(at), my, text, at / 1000, minuteOfMoment(at)]));
  }
  for (const [day, title, note] of mine) {
    const month = day.slice(0, 7);
    const list = out.notes.get(month);
    if (list) list.push([day, title, note]);
    else out.notes.set(month, [[day, title, note]]);
    out.hold(NOTES, day);
    out.read.set(NOTES, (out.read.get(NOTES) ?? 0) + 1);
  }
  return out;
}
