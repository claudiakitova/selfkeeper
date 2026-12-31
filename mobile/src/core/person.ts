// A page about one person I wrote to (or one group chat): since when, how much and until when, their birthday from my
// calendar or notes, whether to draft my reply or write first, my last answers to them and the heading over them, my
// own notes and posts that name them, and our messages by year and our busiest months. Also the heading over the newest chats on People, which says how old they are when they aren't recent, the
// words a screen reader says for People's headings, and when the text is too large for a name to share its row.

import type { Entry } from './ask.ts';
import { touchesCare } from './care.ts';
import { count, MONTH_NAMES, monthTitle, when } from './dates.ts';
import type { Life, Person } from './life.ts';
import type { Counter } from './readers.ts';
import { birthdaysIn, byTrust, CONTACT, family, type BirthdayLine, type Found } from './birthdays.ts';
import type { Replied } from './moments.ts';
import { secret } from './secret.ts';
import { firstOf, nameless } from './names.ts';
import { personNamed } from './today.ts';
import { wroteOn } from './theirday.ts';
import { latest, type Pair } from './twin.ts';
import { careOf, inCare } from './chapters.ts';
import type { Mine } from './mine.ts';
import * as ru from './words.ts';

/** A person as a page names them: `short`, when given, is the name to call them by (shortName); `also`, the other names
 * my lines may use for them (people.ts: calledNames). */
export type Named = Pick<Person, 'name' | 'group'> & { short?: string; also?: readonly string[] };

/** "Leo Hart" → "Leo", "Book club (group)" → "Book club": a group chat keeps its whole name (names.ts: firstOf for the
 * others). When the page gave a `short` name (shortName), that one. */
export function firstName(person: Named): string {
  if (person.short) return person.short;
  return person.group || person.name.endsWith(' (group)') ? person.name.replace(/ \(group\)$/, '') : firstOf(person.name);
}

const firstsKept = new WeakMap<readonly Pick<Person, 'name' | 'group'>[], Map<string, number>>();

/**
 * The name a person's page calls someone by: the first name ("Anna"), or the whole name when someone else in my chats
 * has the same first name ("Anna Berg", when there is also an Anna Novak), so "Anna's words to me", "Say that Anna has
 * died" and my notes that name her are never about the other Anna. One count of first names per list of people.
 */
export function shortName(person: Pick<Person, 'name' | 'group'>, people: readonly Pick<Person, 'name' | 'group'>[]): string {
  const first = firstName(person);
  if (person.group) return first;
  let firsts = firstsKept.get(people);
  if (!firsts) {
    firsts = new Map();
    for (const other of people) {
      if (other.group) continue;
      const key = firstName(other).toLocaleLowerCase();
      firsts.set(key, (firsts.get(key) ?? 0) + 1);
    }
    firstsKept.set(people, firsts);
  }
  return (firsts.get(first.toLocaleLowerCase()) ?? 0) > 1 ? person.name.trim() : first;
}

/** What a person's own page calls them: shortName, or "this person" when the name is only dashes or dots. */
export const calledHere = (person: Pick<Person, 'name' | 'group'>, people: readonly Person[]): string =>
  nameless(person.name.replace(/ \(group\)$/, '')) ? (person.group ? 'this group' : 'this person') : shortName(person, people);

/** "Since Mar 14, 2021 · 1,122 messages · last on Aug 28, 2025", or "3 messages on Mar 14, 2021" for a single day. */
export function personLine(person: Pick<Person, 'first' | 'last' | 'messages'>): string {
  if (person.first === person.last) return `${count(person.messages, 'message')} on ${when(person.first)}`;
  return `Since ${when(person.first)} · ${count(person.messages, 'message')} · last on ${when(person.last)}`;
}

/** Our chat in a sentence: "We have written 1,321 messages here since March 2021, the last on Nov 29, 2026. The most were in 2023." For someone
 * who has died there is no last one in it, and a year I handle with care isn't named. Empty for a few messages. `who` stands for "We" when
 * nothing was said of them yet. */
export function ourChat(person: Pick<Person, 'name' | 'first' | 'last' | 'messages'>, months: Life['months'] | undefined, { russian, gone, who, mine }: { russian: boolean; gone: boolean; who?: string; mine: Mine }): string {
  const { messages, first, last } = person;
  if (messages < 5 || !first) return '';
  const [year, m] = [first.slice(0, 4), Number(first.slice(5, 7)) - 1];
  const years = new Map<string, number>();
  for (const [key, { talk }] of months ?? []) for (const [name, n] of talk) if (name === person.name) years.set(key.slice(0, 4), (years.get(key.slice(0, 4)) ?? 0) + n);
  const [top, second] = [...years].sort((a, b) => b[1] - a[1]);
  const most = years.size > 2 && top[1] >= second[1] * 1.15 && !careOf(mine, top[0]) ? top[0] : null;
  if (russian) {
    const n = `${ru.thousandsRu(messages)} ${ru.plural(messages, 'сообщение', 'сообщения', 'сообщений')}`;
    const us = !who ? 'Мы' : ru.declines(who) ? `Мы с ${ru.personRu(who, 2)}` : `${who}: мы`;
    return `${us} написали друг другу ${n}${gone ? `, первое в ${ru.IN_MONTHS[m]} ${year}` : ` с ${ru.OF_MONTHS[m]} ${year}, последнее ${ru.date(when(last))}`}.${most ? ` Больше всего в ${most} году.` : ''}`;
  }
  const us = who ? `${who} and I` : 'We';
  return `${us} ${gone ? 'wrote' : 'have written'} ${count(messages, 'message')} here${gone ? `, the first in ${MONTH_NAMES[m]} ${year}` : ` since ${MONTH_NAMES[m]} ${year}, the last on ${when(last)}`}.${most ? ` The most were in ${most}.` : ''}`;
}

/** "Anna’s birthday is on March 13.", «День рождения 13 марта.»: from "03-13". */
export const bornOn = (who: string, day: string, russian: boolean): string => {
  const [month, date] = [Number(day.slice(0, 2)) - 1, Number(day.slice(3))];
  return russian ? `День рождения ${date} ${ru.OF_MONTHS[month]}.` : `${who}’s birthday is on ${MONTH_NAMES[month]} ${date}.`;
};

/** Our messages each year, from the first year to the last, with the quiet years in between as 0. */
export function byYear(talk: Map<string, Counter>, name: string): { year: string; messages: number }[] {
  const years = new Map<string, number>();
  for (const [month, people] of talk) {
    const n = people.get(name);
    if (n) years.set(month.slice(0, 4), (years.get(month.slice(0, 4)) ?? 0) + n);
  }
  const keys = [...years.keys()].sort();
  if (!keys.length) return [];
  const out: { year: string; messages: number }[] = [];
  for (let y = Number(keys[0]); y <= Number(keys[keys.length - 1]); y++) out.push({ year: String(y), messages: years.get(String(y)) ?? 0 });
  return out;
}

/** The months we wrote the most, most first (the newer month on a tie: it's the one I'm more likely to remember). None
 * when we talked in only one month. */
export function busiestMonths(talk: Map<string, Counter>, name: string, limit = 5): { month: string; messages: number }[] {
  const months: { month: string; messages: number }[] = [];
  for (const [month, people] of talk) {
    const n = people.get(name);
    if (n && month.length === 7) months.push({ month, messages: n });
  }
  if (months.length < 2) return [];
  return months.sort((a, b) => b.messages - a.messages || (a.month < b.month ? 1 : -1)).slice(0, limit);
}

/** The busiest months, or none when they all have the same count: then "most" says nothing. */
export function busiestToShow(months: { month: string; messages: number }[]): { month: string; messages: number }[] {
  return months.some((m) => m.messages !== months[0].messages) ? months : [];
}

/**
 * The heading over my replies to them: "More of my replies to Daniel" under the card that already shows the newest one,
 * "My replies to Grandpa" when there is no such card (`more` false). They are only my replies to their messages, so the
 * newest can be months older than our last message; the heading never says "last" or "lately", and each has its date.
 */
export function repliesHeading(person: Named, more = true): string {
  return `${more ? 'More of my replies' : 'My replies'} to ${firstName(person)}`;
}

/** The small line under one of my answers, saying what it answered: "In answer to Anna: are you coming Sunday?", or "In
 * answer to Anna, who wrote on Aug 16: ..." when it came another day. */
export function answeredLine(pair: Pick<Pair, 'person' | 'said'> & Partial<Pick<Pair, 'day' | 'wrote'>>, short?: string): string {
  const on = wroteOn(pair.day ?? '', pair.wrote);
  return `In answer to ${firstName({ name: pair.person, group: false, short })}${on ? `, who wrote${on}` : ''}: ${pair.said}`;
}

/** The last day of my one-to-one chats: the newest last message of anyone. Empty when there are none. */
export function chatsEnd(people: Pick<Person, 'last' | 'group'>[]): string {
  let end = '';
  for (const person of people) if (!person.group && person.last > end) end = person.last;
  return end;
}

/** How many months without a message make it my turn to write first. */
export const QUIET_MONTHS = 3;

/**
 * True when nobody has written for over three months before the end of my chats: then there's no message of theirs
 * to answer, and the button offers to write first. Measured from the end of my chats, not from today, so an old copy
 * of my chats doesn't make everyone look lost. `end` is chatsEnd.
 */
export function writeFirst(person: Pick<Person, 'last'>, end: string): boolean {
  if (!end) return false;
  const month = monthIndex(end.slice(0, 7)) - QUIET_MONTHS;
  const before = `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, '0')}${end.slice(7)}`;
  return person.last < before;
}

/**
 * The words of the button on a person's page, the line under it, and whether it opens the reply screen to write first.
 * It promises only what that screen does: where the phone has its own AI (`writes`) a draft; anywhere else what I wrote
 * to them before. "Write to Daniel first" opened a screen with nowhere to write (Dec 22, 2026).
 */
export function draftButton(person: Named & Pick<Person, 'last'>, end: string, writes: boolean): { title: string; line: string; first: boolean } {
  const first = writeFirst(person, end);
  const name = firstName(person);
  if (writes) return { title: first ? `Draft a first message to ${name}` : `Draft my reply to ${name}`, line: 'Only a draft, for me to read. Nothing is sent.', first };
  if (first) return { title: `See how I wrote to ${name} before`, line: 'My own words, to start from. Nothing is sent.', first };
  return { title: `Help me answer ${name}`, line: `I paste what ${name} wrote, and see how I answered a message like it before. Nothing is sent.`, first };
}

/** A month and day as words: "03-13" → "March 13". */
function monthDay(md: string): string {
  return `${MONTH_NAMES[Number(md.slice(0, 2)) - 1]} ${Number(md.slice(3, 5))}`;
}

export type Birthday = { day: string; from: 'contacts' | 'calendar' | 'notes' | 'posts' | 'chats' };

const FROM = new Map<string, Birthday['from']>([['contact', 'contacts'], ['calendar', 'calendar'], ['my note', 'notes'], ['chat', 'chats']]);

/**
 * Everyone's birthday my calendar, my notes, my posts or my own chat messages tell, by the one rule of birthdays.ts
 * ("Anna's birthday" on Mar 13 is Anna Berg's, "Happy birthday, Mom." is Mom's, "Grandpa turned 90" is Grandpa's), found
 * once for the whole life: person → month and day ("03-13"). When the lines give a person two dates, my calendar and
 * notes win over a post and a post over a chat, then the newest line. Only people in my chats; never my own.
 * `replies` are my replies in chats (today.ts: Replied).
 */
export function birthdays(life: Pick<Life, 'months' | 'people'> & Partial<Pick<Life, 'born'>>, replies: Replied = []): Map<string, Birthday> {
  const asked = new Map<string, string | null>();
  return birthdaysOf(birthdaysTold(life, replies), (name) => {
    if (!asked.has(name)) asked.set(name, personNamed(life.people, name));
    return asked.get(name) ?? null;
  });
}

/** Every line of my life that tells a birthday, whoever it is about: the slow part, the same whatever I mark. */
function birthdaysTold(life: Pick<Life, 'months' | 'people'> & Partial<Pick<Life, 'born'>>, replies: Replied): Found[] {
  const lines: BirthdayLine[] = [];
  for (const month of life.months.values()) {
    for (const [day, text] of month.calendar) lines.push({ day, kind: 'calendar', text });
    for (const note of month.notes) lines.push({ day: note.date, kind: 'my note', text: note.title });
    for (const [day, where, text] of month.posts) lines.push({ day, kind: `${where} post`, text });
  }
  for (const [person, day] of life.born ?? []) lines.push({ day, kind: 'contact', text: person + CONTACT });
  for (const [day, person, , reply] of replies) lines.push({ day, kind: 'chat', text: reply, person });
  const asked = new Map<string, string | null>(); // a name → the person in my chats, worked out once
  const named = (name: string) => {
    if (!asked.has(name)) asked.set(name, personNamed(life.people, name));
    return asked.get(name) ?? null;
  };
  return birthdaysIn(lines, (name) => named(name) !== null);
}

/** Person → birthday, from the lines that tell one. `named` gives the one person a name or a family word means. */
function birthdaysOf(found: Found[], named: (who: string) => string | null): Map<string, Birthday> {
  const best = new Map<string, Found>();
  for (const told of found) {
    if (told.who === 'me') continue;
    const person = named(told.who);
    if (!person) continue;
    const had = best.get(person);
    if (!had || byTrust(told, had) < 0) best.set(person, told);
  }
  const out = new Map<string, Birthday>();
  for (const [person, told] of best) out.set(person, { day: told.line.day.slice(5), from: FROM.get(told.line.kind) ?? 'posts' });
  return out;
}

const keptBirthdays = new WeakMap<object, WeakMap<object, Found[]>>();
const NO_REPLIES: Replied = [];

/**
 * The lines that tell a birthday, found once per life and its replies and kept while they last: reading twenty thousand
 * replies takes a moment, so People asks for them after it shows, and a person's page then finds them ready.
 */
export function birthdaysFound(life: Pick<Life, 'months' | 'people'> & Partial<Pick<Life, 'born'>>, replies: Replied = NO_REPLIES): Found[] {
  let byReplies = keptBirthdays.get(life);
  if (!byReplies) keptBirthdays.set(life, (byReplies = new WeakMap()));
  let found = byReplies.get(replies);
  if (!found) byReplies.set(replies, (found = birthdaysTold(life, replies)));
  return found;
}

/**
 * One person's birthday, as their page shows it. `meant` says whom a name or a family word means by my own words too
 * (kin.ts: whoIsMeant), so "Mom's birthday" shows on the page of the contact I call Mama.
 */
export function birthdayFor(name: string, found: Found[], meant: (who: string) => { person: string | null }): Birthday | undefined {
  return birthdaysOf(found, (who) => meant(who).person).get(name);
}

/** "Birthday: March 13, from my calendar". */
export function birthdayLine(birthday: Birthday): string {
  return `Birthday: ${monthDay(birthday.day)}, from my ${birthday.from}`;
}

/** The kinds of lines I wrote myself, apart from chats. */
const MINE = new Set(['my note', 'my line', 'diary', 'Keep note', 'Instagram story', 'comment']);
const mine = (kind: string) => MINE.has(kind) || kind.endsWith(' post');

/** A letter, a digit or an underscore, in any language: what a word is made of. */
const WORD_CHAR = /[\p{L}\p{N}_]/u;

/** The character that ends at `at` in `text`, or "" at the start; whole, when it takes two units. */
function before(text: string, at: number): string {
  if (at <= 0) return '';
  const low = text.charCodeAt(at - 1);
  return at >= 2 && low >= 0xdc00 && low <= 0xdfff ? text.slice(at - 2, at) : text[at - 1];
}

/** The character that starts at `at` in `text`, or "" at the end; whole, when it takes two units. */
function after(text: string, at: number): string {
  const point = text.codePointAt(at);
  return point === undefined ? '' : String.fromCodePoint(point);
}

/** True when `text` has `word` as a whole word: not part of a longer word, so "Sam" doesn't find "Same". The first
 * letter must match as the name is written, so a name that is also a word ("Will", "May") isn't found in "I will" or
 * "in May"; the rest may be in any case. It looks the word up as plain text and checks only the two characters around
 * each place it finds: a long life has tens of thousands of lines, and a pattern built for every one of them took a
 * phone seventeen seconds. */
export function names(text: string, word: string): boolean {
  const low = text.toLowerCase();
  const wanted = word.toLowerCase();
  // lowercasing changes the length of a few rare letters; then the places no longer line up with the text as written
  const lined = low.length === text.length;
  for (let at = low.indexOf(wanted); at !== -1; at = low.indexOf(wanted, at + 1)) {
    const whole = !WORD_CHAR.test(before(low, at)) && !WORD_CHAR.test(after(low, at + wanted.length));
    if (whole && (lined ? text[at] === word[0] : true)) return true;
  }
  return false;
}

/** The endings a Russian name has in a sentence: «Аня», «Ани», «Аней»; «Иван», «Ивану», «Иваном». */
const RU_ENDINGS = new Set(['', 'а', 'я', 'ы', 'и', 'е', 'у', 'ю', 'ой', 'ей', 'ёй', 'ём', 'ом', 'ем', 'ью', 'ь', 'й']);
const RU_ENDS = /[аяыиеуюьй]$/u;

/** One name to look for: as typed, in small letters, and for a Russian name its stem, so any case of it is found. */
type Wanted = { word: string; low: string; stem: string | null; anyCase: boolean; /** a family word, in small letters too («подарок маме»), but not somebody else's ("Leo's mom") */ kin?: boolean };

function wanted(word: string, anyCase = false): Wanted {
  const low = word.toLowerCase();
  const stem = /^[а-яё]{3,}$/u.test(low) ? low.replace(RU_ENDS, '') : null;
  return { word, low, stem, anyCase };
}

/** "Leo's ", "his ", «его » before a family word, and a name after it («мамы Лео»): somebody else's. */
const ANOTHERS = /(?:['’]s|s['’]|(?<!\p{L})(?:his|her|their|your|its|a|every|any|no|его|е[её]|их|твоя|твоей|твою|твоего|твоему|ваш\p{L}*|чь\p{L}+|чуж\p{L}+))\s+$/iu;
const OF_A_NAME = /^\s\p{Lu}/u;

/** Whether `text` (`low` in small letters) has this name as a whole word, in any Russian case. Plain lookups, no pattern
 * made or run per line. */
function hasName(text: string, low: string, name: Wanted): boolean {
  const find = name.stem ?? name.low;
  const lined = low.length === text.length;
  for (let at = low.indexOf(find); at !== -1; at = low.indexOf(find, at + 1)) {
    if (WORD_CHAR.test(before(low, at))) continue;
    let end = at + find.length;
    if (name.stem) {
      while (end < low.length && end - at - find.length < 3 && WORD_CHAR.test(low[end])) end++;
      const ending = low.slice(at + find.length, end);
      if (!RU_ENDINGS.has(ending) || (!ending && find.endsWith('ь') && name.low !== find)) continue; // «Иль» is no «Илья»
    }
    if (WORD_CHAR.test(after(low, end))) continue;
    if (name.anyCase || !lined || text[at] === name.word[0]) return true;
    if (name.kin && !ANOTHERS.test(text.slice(Math.max(0, at - 24), at)) && !OF_A_NAME.test(text.slice(end, end + 3))) return true;
  }
  return false;
}

/** Whether a text names one of these, whole and in any Russian case; a word given in small letters («дед») is found in either.
 * The words are made ready once, for many texts. */
export function namesOneOf(words: string[]): (text: string) => boolean {
  const all = [...new Set(words)].filter((word) => [...word].length >= 2).map((word) => wanted(word, word === word.toLowerCase()));
  return (text) => {
    const low = text.toLowerCase();
    return all.some((word) => hasName(text, low, word));
  };
}

/**
 * My own notes, posts, diary lines and lines about a day that name this person, oldest first, none from a year or a month
 * I handle with care (`marks`): by their whole name or first name, or by another name I call them (`person.also`: the name
 * I joined, the short form, the one I typed; one typed in small letters, «дед», is found in either). `lines` are the lines
 * of my life (ask.ts records, without chats).
 */
export function mentions(lines: Entry[], person: Named, marks: Mine = {}): Entry[] {
  const whole = firstName({ name: person.name, group: true });
  const also = person.also ?? [];
  const words = [...new Set([...(nameless(whole) ? [] : [whole, firstName(person)]), ...also])] // dashes name nobody
    .filter((word) => [...word].length >= 2)
    .map((word): Wanted => ({ ...wanted(word, also.includes(word) && word === word.toLowerCase()), kin: word === person.name && !!family(word) }));
  if (!words.length) return [];
  return lines.filter((entry) => {
    if (!mine(entry.kind)) return false;
    const low = entry.text.toLowerCase();
    return words.some((word) => hasName(entry.text, low, word)) && !inCare(marks, entry.day);
  });
}

/** My latest replies to this person, newest first, each with the message before it. None for a group chat, and none
 * from a year or a month I handle with care. */
export function lastReplies(found: Pair[], person: Pick<Person, 'name' | 'group'>, mine: Mine = {}, limit = 3): Pair[] {
  if (person.group) return [];
  return latest(
    found.filter((pair) => pair.person === person.name && !touchesCare((day) => inCare(mine, day), pair)),
    limit,
  ).filter(({ said, reply }) => !secret(`${said}\n${reply}`));
}

/** True when I have replies to this person in a one-to-one chat, so my twin can draft the next one. */
export function canDraft(found: Pair[], person: Pick<Person, 'name' | 'group'>): boolean {
  return !person.group && found.some((pair) => pair.person === person.name);
}

/**
 * True when the text is so large for the screen that a row can't hold a name beside other things: then the name gets
 * a line of its own. `width` is the window's width in points and `fontScale` the phone's text size (1 is the usual).
 * A phone at the usual size (390 wide) keeps rows side by side; the larger accessibility sizes, or a narrow window,
 * stack them.
 */
export function stacked(width: number, fontScale: number): boolean {
  return width / Math.max(fontScale, 0.5) < 340;
}

/** True when each word of these names fits in `room` points in bold letters of this size. A longer one breaks in the
 * middle ("Amberval-e"), so its row is laid out another way. */
export function wordsFit(names: readonly string[], room: number, size: number): boolean {
  return names.every((name) => name.split(/[\s-]+/u).every((word) => [...word].length * size * 0.6 <= room));
}

/** A heading as a screen reader says it, the count with its noun: "Everyone, 6 people", "Group chats, 1 group chat". */
export function headingWords(title: string, n: number, one: string, many: string, more = ''): string {
  return `${title}, ${count(n, one, many)}${more ? `, ${more}` : ''}`;
}

const monthIndex = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;

/** "June to August 2025", "December 2024 to February 2025" or "August 2025". */
export function monthsWords(since: string, until: string): string {
  if (since === until) return monthTitle(until);
  if (since.slice(0, 4) === until.slice(0, 4)) return `${monthTitle(since).split(' ')[0]} to ${monthTitle(until)}`;
  return `${monthTitle(since)} to ${monthTitle(until)}`;
}

/**
 * True when People's "Lately" would bring up a time I handle with care: a month from `since` to `until`, or the same
 * months a year before (what "Drifted apart" weighs them against). Then the block isn't shown: it names who I talked to
 * then, and that time comes up only when I open it.
 */
export function latelyInCare(since: string, until: string, marks: Mine): boolean {
  for (let at = monthIndex(since); at <= monthIndex(until); at++) {
    for (const back of [0, 12]) {
      const m = at - back;
      if (inCare(marks, `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}`)) return true;
    }
  }
  return false;
}

/**
 * The heading over my newest chats on People. "Lately" only when they are recent (the newest is at most three months
 * before this month); otherwise it says when they are from: "My newest chats: June to August 2025".
 */
export function latelyHeading(since: string, until: string, today: string): { title: string; detail: string; old: boolean } {
  const period = monthsWords(since, until);
  const old = monthIndex(today.slice(0, 7)) - monthIndex(until) > 3;
  return old ? { title: `My newest chats: ${period}`, detail: '', old } : { title: 'Lately', detail: period, old };
}
