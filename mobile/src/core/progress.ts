// How much of my digital self is in, and the one next step. A part is my photos, or one service's copy of my data
// (src/core/sources.ts). A part is in when Selfkeeper has read something from it, whether on this phone or in a file
// from the computer. Parts I said I'd skip don't count.

import { localDay } from './dates.ts';
import { BIRTHDAYS, CALLS, PHONE_EVENTS, PHONE_MOODS, PHONE_PERIODS, REMINDERS, WORKOUTS } from './itself.ts';
import type { Mine } from './mine.ts';
import { LINES_FROM, type Counter } from './readers.ts';
import { copyStands, SOURCES, type Source, type SourceState } from './sources.ts';

/** in: something of it has been read; asked: I asked the service and I'm waiting; skip: I said I don't use it. */
export type Part = { id: string; name: string; state: 'in' | 'asked' | 'skip' | 'todo' };

/**
 * waiting: I asked for this copy, and it may have arrived; photos: start with my photos; quick: I can make this file
 * myself in a couple of minutes; ask: the service makes it, in hours or days; computer: only a computer can get it.
 */
export type Next = { id: string; name: string; why: 'waiting' | 'photos' | 'quick' | 'ask' | 'computer' };

export type Building = { parts: Part[]; done: number; total: number; next: Next | null };

const has = (read: Counter, source: Source) => source.reads.some((what) => (read.get(what) ?? 0) > 0);

/**
 * `read` is what Selfkeeper has read so far (life.read), `photos` whether my photos are in, `marks` what I ticked
 * under "Add to my digital self" (also "Not my photos"). A copy I asked for is the next step once it is worth looking for it; until then the next
 * step is something I can do meanwhile.
 */
export function building(
  read: Counter,
  photos: boolean,
  marks: Record<string, SourceState> = {},
  sources: Source[] = SOURCES,
  today = localDay(Date.now()),
): Building {
  const parts: Part[] = [{ id: 'photos', name: 'Photos', state: photos ? 'in' : marks.photos?.status === 'skip' ? 'skip' : 'todo' }];
  for (const source of sources) {
    const mark = marks[source.id]?.status;
    parts.push({ id: source.id, name: source.name, state: has(read, source) || mark === 'have' ? 'in' : mark === 'asked' ? 'asked' : mark === 'skip' ? 'skip' : 'todo' });
  }
  const counted = parts.filter((part) => part.state !== 'skip');
  const todo = (test: (source: Source) => boolean) => sources.find((source) => parts.find((part) => part.id === source.id)?.state === 'todo' && test(source));
  const waiting = parts.filter((part) => part.state === 'asked');
  const asked = waiting.find((part) => copyStands(sources.find((source) => source.id === part.id) as Source, marks[part.id].on, today) !== 'soon');
  const pick = (source: Source | undefined, why: Next['why']): Next | null => (source ? { id: source.id, name: source.name, why } : null);
  const next: Next | null = asked
    ? { id: asked.id, name: asked.name, why: 'waiting' }
    : parts[0].state === 'todo'
      ? { id: 'photos', name: 'Photos', why: 'photos' }
      : (pick(todo((source) => !!source.now), 'quick') ?? pick(todo((source) => !source.computer), 'ask') ?? pick(todo(() => true), 'computer') ?? pick(sources.find((source) => source.id === waiting[0]?.id), 'waiting'));
  return { parts, done: counted.filter((part) => part.state === 'in').length, total: counted.length, next };
}

/**
 * How much of my digital self is in, in words. With three services or more in, how many of how many ("My photos and 5
 * of 13 services are in"); with fewer, their names ("My photos and WhatsApp are in"), because "0 of 13" reads as a
 * failure on the first day. Services I said I don't use aren't counted.
 */
export function inWords(b: Building): string {
  const services = b.parts.filter((part) => part.id !== 'photos' && part.state !== 'skip');
  const names = services.filter((part) => part.state === 'in').map((part) => part.name);
  const photos = b.parts.some((part) => part.id === 'photos' && part.state === 'in');
  const yet = b.parts.some((part) => part.id === 'photos' && part.state === 'skip') ? '' : ', my photos not yet';
  if (names.length >= 3) {
    const of = `${names.length} of ${services.length} services`;
    return photos ? `My photos and ${of} are in` : `${of} are in${yet}`;
  }
  if (!names.length) return photos ? 'My photos are in' : 'My digital self starts here';
  const list = names.length === 1 ? names[0] : `${names[0]} and ${names[1]}`;
  return photos ? `My photos and ${list} are in` : `${list} ${names.length === 1 ? 'is' : 'are'} in${yet}`;
}

/** Whether to show how many of how many as a bar: only once three services are in, as inWords says it. */
export const showBar = (b: Building) => b.parts.filter((part) => part.id !== 'photos' && part.state === 'in').length >= 3;

/** What is read from elsewhere than the services of sources.ts, in words, in this order. */
const OTHER_APPS: [string, string][] = [
  ['Journal entries', 'Apple Journal'],
  ['Day One entries', 'Day One'],
  ['Journey entries', 'Journey'],
  ['Signal chats', 'Signal'],
  ['Snapchat chats', 'Snapchat'],
  ['TikTok chats', 'TikTok'],
  ['searches on TikTok', 'TikTok'],
  ['films in my Letterboxd diary', 'Letterboxd'],
  ['books read (StoryGraph)', 'StoryGraph'],
  ['text messages', 'my text messages'],
  [CALLS, 'my calls'],
  ['emails I sent', 'emails I sent'],
  ['mood diary days', 'my mood diary'],
  [PHONE_EVENTS, "this phone's calendar"],
  [PHONE_MOODS, 'my moods in Health'],
  ['time tracker entries', 'my time tracker'],
  ['periods (Flo)', 'my cycle'],
  [PHONE_PERIODS, 'my cycle'],
  ['nights of sleep', 'sleep'],
  ['days of steps', 'steps'],
  [WORKOUTS, 'my workouts'],
  [REMINDERS, 'my reminders'],
  [BIRTHDAYS, 'birthdays from my contacts'],
  ['notes of my own', 'a file of my own notes'],
];

/** "Also in: my mood diary, my time tracker, sleep and steps.", or "" when nothing from other apps is in. An app
 * Selfkeeper doesn't know has the name I gave it ("Reddit"). `first`: nothing else is in. */
export function alsoIn(read: Counter, first = false): string {
  const unknown = [...read].filter(([key, n]) => n > 0 && key.startsWith(LINES_FROM)).map(([key]) => key.slice(LINES_FROM.length));
  const found = [...new Set([...OTHER_APPS.filter(([key]) => (read.get(key) ?? 0) > 0).map(([, words]) => words), ...unknown])];
  if (!found.length) return '';
  return `${first ? 'In' : 'Also in'}: ${found.length === 1 ? found[0] : `${found.slice(0, -1).join(', ')} and ${found[found.length - 1]}`}.`;
}

/**
 * What I told it myself, in words and without a count: "What I told it myself: where I was born, who people are to me
 * and notes of my own." "" when I haven't told it anything. `mine` is my own words (core/mine.ts); `notes` and `homes`
 * how many notes and homes I wrote on the phone.
 */
export function toldLine(mine: Mine, notes: number, homes: number): string {
  const has = (prefix: string, suffix = '') => Object.keys(mine).some((key) => key.startsWith(prefix) && key.endsWith(suffix) && mine[key].trim());
  const parts: string[] = [];
  if (has('answer:born')) parts.push('where I was born');
  if (homes) parts.push('where I lived');
  if (has('person:', ':is')) parts.push('who people are to me');
  if (notes) parts.push('notes of my own');
  if (has('chapter:')) parts.push('names for my chapters');
  if (has('self:')) parts.push('notes to myself');
  if (Object.keys(mine).some((key) => key.startsWith('answer:') && key !== 'answer:born' && mine[key].trim())) parts.push('answers to its questions');
  if (!parts.length) return '';
  return `What I told it myself: ${parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`}.`;
}
