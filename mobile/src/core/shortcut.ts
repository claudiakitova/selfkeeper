// What the Shortcuts app hands over: messages and notes, which the phone gives to no app by itself. A shortcut finds them
// and passes them to Selfkeeper's action "Add to Selfkeeper" (plugins/shortcuts), one dictionary a line. Here the lines
// become messages and notes, are kept beside the ones that came before, each once, and join what my downloads say.
//
// Shortcuts doesn't say who a message is from in the way a download does: it gives the name of the chat, the name of the
// one who wrote (nothing for some of my own and for numbers I haven't saved) and the time. Who is me is worked out from
// that, and a chat with a number I haven't saved stays "an unknown number", as in every other copy of my messages.
// No React Native here, so tests run it.

import { localDay } from './dates.ts';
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
    } else if (words(one.get('chat')).trim()) out.messages.push([at, squash(words(one.get('chat'))), squash(words(one.get('from'))), words(one.get('text')).trim()]);
  }
  return out;
}

/** What was kept with what just came, each once: a shortcut reads the last days again every time it runs. A note I have
 * changed since is there as it is now. */
export function handedTogether(had: FromShortcuts, now: FromShortcuts): FromShortcuts {
  const key = ([at, ...rest]: Handed) => [Math.floor(at / 1000), ...rest].join('\u0000');
  const messages = new Map(had.messages.map((one) => [key(one), one]));
  for (const one of now.messages) if (!messages.has(key(one))) messages.set(key(one), one);
  const notes = new Map(had.notes.map((one) => [`${one[0]} ${one[1]}`, one]));
  for (const one of now.notes) notes.set(`${one[0]} ${one[1]}`, one);
  if (messages.size === had.messages.length && now.notes.every((one) => had.notes.some((was) => was.join('\u0000') === one.join('\u0000')))) return had;
  return { messages: [...messages.values()].sort((a, b) => a[0] - b[0]), notes: [...notes.values()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)) };
}

/** A chat that goes by a number and not a name: a phone number, or a short one of a bank. */
export const isNumber = (name: string) => /^\+?[\d\s().\u00a0-]{3,}$/.test(name);

type Chat = { name: string; group: boolean; rows: { at: number; mine: boolean; text: string; by: string }[] };

/** The messages as chats: who each one is with, and which are mine. `me` are my own names, folded. */
export function handedChats(messages: Handed[], me: ReadonlySet<string>): Chat[] {
  const chats = new Map<string, Handed[]>();
  for (const one of messages) {
    const key = handleKey(one[1]) ?? casefold(one[1]);
    const list = chats.get(key);
    if (list) list.push(one);
    else chats.set(key, [one]);
  }
  const names = (list: Handed[]) => new Set(list.flatMap(([, , from]) => (from ? [casefold(from)] : [])));
  // in a chat with one person, named after them, the other one who writes is me
  const mine = new Set(me);
  for (const list of chats.values()) {
    const who = names(list);
    const chat = casefold(list[0][1]);
    if (who.size === 2 && who.has(chat)) for (const name of who) if (name !== chat) mine.add(name);
  }
  return [...chats.values()].map((list): Chat => {
    const name = list[list.length - 1][1];
    const number = isNumber(name);
    const others = [...names(list)].filter((who) => !mine.has(who));
    return {
      name,
      group: others.length > 1 || (others.length === 1 && !number && others[0] !== casefold(name)),
      // nobody's name is on a message from a number I haven't saved, nor on some of mine: there it isn't known, so it isn't said to be mine
      rows: list.map(([at, , from, text]) => ({ at, mine: from ? mine.has(casefold(from)) : !number, text, by: from })),
    };
  });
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
    const person = isNumber(chat.name) ? 'an unknown number' : chat.name + (chat.group ? ' (group)' : '');
    const rows = chat.rows.filter(({ at }) => at >= from);
    for (const { at, mine: my } of rows) {
      const day = localDay(at);
      out.message(day, person, my);
      out.hold(TEXTS, day, [person]);
      out.read.set(TEXTS, (out.read.get(TEXTS) ?? 0) + 1);
    }
    if (chat.group) out.inGroup(person, rows.map(({ at, mine: my, text, by }) => [localDay(at), my ? '' : by || 'Someone', text, at / 1000]));
    else out.conversation(person, rows.map(({ at, mine: my, text }) => [localDay(at), my, text, at / 1000]));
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
