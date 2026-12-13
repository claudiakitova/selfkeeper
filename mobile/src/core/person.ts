// A page about one person I wrote to (or one group chat): since when, how much and until when, my latest replies to
// them and the heading over them, my own notes and posts that name them, and our messages by year and our busiest
// months. Also the heading over the newest chats on People, which says how old they are when they aren't recent, the
// words a screen reader says for People's headings, and when the text is too large for a name to share its row.

import type { Entry } from './ask.ts';
import { count, monthTitle, when } from './dates.ts';
import type { Person } from './life.ts';
import type { Counter } from './readers.ts';
import { latest, type Pair } from './twin.ts';

/** "Leo Hart" → "Leo", "Book club (group)" → "Book club": a group chat keeps its whole name. */
export function firstName(person: Pick<Person, 'name' | 'group'>): string {
  if (person.group) return person.name.replace(/ \(group\)$/, '');
  return person.name.trim().split(/\s+/)[0] ?? person.name;
}

/** "Since Mar 14, 2021 · 1,122 messages · last on Aug 28, 2025", or "3 messages on Mar 14, 2021" for a single day. */
export function personLine(person: Pick<Person, 'first' | 'last' | 'messages'>): string {
  if (person.first === person.last) return `${count(person.messages, 'message')} on ${when(person.first)}`;
  return `Since ${when(person.first)} · ${count(person.messages, 'message')} · last on ${when(person.last)}`;
}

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

/** The months we wrote the most, most first (the earlier month on a tie). None when we talked in only one month. */
export function busiestMonths(talk: Map<string, Counter>, name: string, limit = 5): { month: string; messages: number }[] {
  const months: { month: string; messages: number }[] = [];
  for (const [month, people] of talk) {
    const n = people.get(name);
    if (n && month.length === 7) months.push({ month, messages: n });
  }
  if (months.length < 2) return [];
  return months.sort((a, b) => b.messages - a.messages || (a.month < b.month ? -1 : 1)).slice(0, limit);
}

/** The busiest months, or none when they all have the same count: then "most" says nothing. */
export function busiestToShow(months: { month: string; messages: number }[]): { month: string; messages: number }[] {
  return months.some((m) => m.messages !== months[0].messages) ? months : [];
}

/**
 * The heading over my latest replies: "What I wrote to Leo lately", or "What I wrote to Leo" when the newest of them is
 * more than a year before our last message, since then it isn't lately. `replies` are newest first (lastReplies).
 */
export function repliesHeading(person: Pick<Person, 'name' | 'group' | 'last'>, replies: Pick<Pair, 'day'>[]): string {
  const words = `What I wrote to ${firstName(person)}`;
  const newest = replies[0]?.day;
  if (!newest) return words;
  const yearBefore = `${Number(person.last.slice(0, 4)) - 1}${person.last.slice(4)}`;
  return newest < yearBefore ? words : `${words} lately`;
}

/** The kinds of lines I wrote myself, apart from chats. */
const MINE = new Set(['my note', 'diary', 'Keep note', 'Instagram story', 'comment']);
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
function names(text: string, word: string): boolean {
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

/** My own notes, posts and diary lines that name this person by their whole name or first name, oldest first. `lines`
 * are the lines of my life (ask.ts records, without chats). */
export function mentions(lines: Entry[], person: Pick<Person, 'name' | 'group'>): Entry[] {
  const whole = firstName({ name: person.name, group: true });
  const words = [...new Set([whole, firstName(person)])].filter((word) => [...word].length >= 2);
  if (!words.length) return [];
  return lines.filter((entry) => mine(entry.kind) && words.some((word) => names(entry.text, word)));
}

/** My latest replies to this person, newest first, each with the message before it. None for a group chat. */
export function lastReplies(found: Pair[], person: Pick<Person, 'name' | 'group'>, limit = 3): Pair[] {
  if (person.group) return [];
  return latest(
    found.filter((pair) => pair.person === person.name),
    limit,
  );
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
 * The heading over my newest chats on People. "Lately" only when they are recent (the newest is at most three months
 * before this month); otherwise it says when they are from: "My newest chats: June to August 2025".
 */
export function latelyHeading(since: string, until: string, today: string): { title: string; detail: string; old: boolean } {
  const period = monthsWords(since, until);
  const old = monthIndex(today.slice(0, 7)) - monthIndex(until) > 3;
  return old ? { title: `My newest chats: ${period}`, detail: '', old } : { title: 'Lately', detail: period, old };
}
