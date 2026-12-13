// A page about one person I wrote to (or one group chat): since when, how much and until when, my latest replies to
// them and the heading over them, my own notes and posts that name them, and our messages by year and our busiest
// months. Also the heading over the newest chats on People, which says how old they are when they aren't recent.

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

/** A name as a whole word in any language: not part of a longer word, so "Sam" doesn't find "Same". */
function wordPattern(word: string): RegExp {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, 'giu');
}

/** True when `text` has `word` as a whole word. The first letter must match as the name is written, so a name that is
 * also a word ("Will", "May") isn't found in "I will" or "in May"; the rest may be in any case. */
function names(text: string, word: string): boolean {
  for (const match of text.matchAll(wordPattern(word))) if (match[0][0] === word[0]) return true;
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
