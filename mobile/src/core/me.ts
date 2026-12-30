// Me, People and "Add to my digital self" in words: the name and three numbers on Me, the parts of my
// digital self sorted by where they stand, the next step in plain words, and the people I wrote to in an order I can
// search, each with one line.

import { inCare } from './chapters.ts';
import { count, joined, thousands, when } from './dates.ts';
import type { Life, MonthView, Person } from './life.ts';
import { firstNames } from './about.ts';
import { BIRTHDAYS, CALLS, PHONE_EVENTS, PHONE_MOODS, PHONE_PERIODS, REMINDERS, WORKOUTS } from './itself.ts';
import type { Mine } from './mine.ts';
import type { SoFar } from './moments.ts';
import { isGone } from './people.ts';
import { firstOf, nameless } from './names.ts';
import { inWords, type Building, type Next, type Part } from './progress.ts';
import { LINES_FROM, SECOND_FILE, type Counter } from './readers.ts';
import { SOURCES, type Source } from './sources.ts';
import { nameHasTyped, typedName } from './words.ts';

/** "irene brooks" → "Irene Brooks": names worked out from chats are kept in lower case. */
function capitalized(name: string): string {
  return name.replace(/(^|[\s-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
}

/**
 * The name at the top of Me: the one I typed as my name in chats, else the one Selfkeeper worked out from my chats,
 * else none (the screen says "Me"). `known` is in lower case, as the readers keep it; a full name beats a first name.
 */
export function myName(typed: string[], known: Iterable<string> = []): string | null {
  const mine = typed.map((name) => name.trim()).find(Boolean);
  if (mine) return mine;
  const found = [...known].map((name) => name.trim()).filter(Boolean);
  const best = found.find((name) => name.includes(' ')) ?? found[0];
  return best ? capitalized(best) : null;
}

/** What the top of Me and A hard day call me: a name I typed stands as I typed it ("Mary Ann"), unless it is the full name my chats
 * have, which is said by its first word, like the ones Selfkeeper works out ("Irene Brooks" → "Irene"). */
export function calledMe(typed: string, name: string, known: Iterable<string> = []): string {
  const mine = typed.trim();
  return mine && ![...known].some((one) => one.trim().toLowerCase() === mine.toLowerCase()) ? mine : firstOf(name);
}

/** "Irene Brooks" → "IB", "Leo" → "L". */
export function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
}

export type Figure = { n: string; what: string };

/** The three numbers My life so far starts with: photos, messages and countries when this life has them, else the next ones. */
export function topNumbers(life: Life | null, countries: number): Figure[] {
  if (!life) return [];
  const people = life.people.filter((p) => !p.group && p.messages > 0).length;
  const all: [number, string, string][] = [
    [life.photos, 'photo', 'photos'],
    [life.messages, 'message', 'messages'],
    [countries, 'country', 'countries'],
    [people, 'person I wrote to', 'people I wrote to'],
    [life.trips.length, 'trip', 'trips'],
    [life.posts, 'post', 'posts'],
    [life.notes, 'note', 'notes'],
  ];
  return all
    .filter(([n]) => n > 0)
    .slice(0, 3)
    .map(([n, one, many]) => ({ n: thousands(n), what: n === 1 ? one : many }));
}

/** "My photos and WhatsApp are in · next: Telegram", the line under "Add to my digital self" on Me: said the way
 * progress.ts inWords says it, by names until three services are in, since "0 of 13" reads as failing. */
export function progressLine(b: Building): string {
  return b.next ? `${inWords(b)} · next: ${b.next.name}` : inWords(b);
}

/** The next step in a sentence, with the words for its button. */
export function nextWords(next: Next): { line: string; button: string } {
  switch (next.why) {
    case 'waiting':
      return { line: `I asked ${next.name} for my copy. When their email comes, add the file.`, button: 'Add it' };
    case 'photos':
      return { line: 'Next: my photos. Reading them takes a couple of minutes.', button: 'Read my photos' };
    case 'quick':
      return { line: `Next: ${next.name}. I can make the file myself right now.`, button: 'Show me how' };
    case 'ask':
      return { line: `Next: ask ${next.name} for my copy. It comes by email.`, button: 'Show me how' };
    case 'computer':
      return { line: `Next: ${next.name}. This one needs a computer.`, button: 'Show me how' };
  }
}

export type Stage = 'asked' | 'now' | 'computer' | 'in' | 'skip';

/** Where each part stands, in the order the Add screen shows them: what I can act on first, then what's in. */
export const STAGES: { stage: Stage; title: string; detail: string }[] = [
  { stage: 'asked', title: 'Waiting for a copy I asked for', detail: 'Add the file when it comes' },
  { stage: 'now', title: 'Ready to do now', detail: 'The quick ones first. Some take days to arrive.' },
  { stage: 'computer', title: 'Needs a computer', detail: 'These services make the file only on a computer' },
  { stage: 'in', title: 'In my digital self', detail: '' },
  { stage: 'skip', title: 'Not for me', detail: '' },
];

/**
 * The parts of my digital self by where they stand. Photos are a part too ("photos"). Ready-to-do parts that I can
 * make myself come before the ones I ask a service for, as the next step picks them. `leaveOut` is the part shown on
 * its own as the next step.
 */
export function stages(b: Building, sources: Source[] = SOURCES, leaveOut?: string): { stage: Stage; parts: Part[] }[] {
  const source = (id: string) => sources.find((s) => s.id === id);
  const stageOf = (part: Part): Stage =>
    part.state === 'in' ? 'in' : part.state === 'asked' ? 'asked' : part.state === 'skip' ? 'skip' : source(part.id)?.computer ? 'computer' : 'now';
  const quick = (part: Part) => (part.id === 'photos' ? 0 : source(part.id)?.now ? 1 : 2);
  return STAGES.map(({ stage }) => ({
    stage,
    parts: b.parts
      .filter((part) => part.id !== leaveOut && stageOf(part) === stage)
      .map((part, i) => [part, i] as const)
      .sort(([a, i], [b2, j]) => (stage === 'now' ? quick(a) - quick(b2) : 0) || i - j)
      .map(([part]) => part),
  })).filter((group) => group.parts.length);
}

export type Order = 'most' | 'name';

/** The people I wrote to, apart from group chats, found by any part of a name, in either alphabet or by a short name
 * ("Лео" finds "Leo Hart", "Аня" finds "Anna Berg"), most messages first or A to Z. */
export function findPeople(people: Person[], query = '', order: Order = 'most'): { people: Person[]; groups: Person[] } {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean).map(typedName);
  const found = people.filter((p) => words.every((word) => nameHasTyped(p.name, word)));
  // a phone number, or a name that is only dashes or dots, comes after Z, not first
  const last = (name: string) => (nameless(name) ? 2 : /^[\s+(#*]*\d/u.test(name) ? 1 : 0);
  const sorted = order === 'name' ? [...found].sort((a, b) => last(a.name) - last(b.name) || a.name.localeCompare(b.name)) : [...found].sort((a, b) => b.messages - a.messages);
  return { people: sorted.filter((p) => !p.group), groups: sorted.filter((p) => p.group) };
}

/** "Leo (group)" → "Leo": the readers mark a group chat in its name; the list shows it under Group chats instead. */
export function chatName(person: Pick<Person, 'name' | 'group'>): string {
  return person.group ? person.name.replace(/ \(group\)$/, '') : person.name;
}

/**
 * The one soft line under a name on People. Who they are to me, in my words, when I've said ("my grandfather"): that
 * is what I'd want to see in a list of a thousand names, more than a date. Otherwise when we last wrote: "Last in Aug
 * 2025". Someone who has died gets no "Last in": it reads as if they might still write; their line is only who they
 * were to me, or nothing. No message counts in either order: who matters is not who wrote most, and the person's page
 * has the numbers.
 */
export function personRowLine(person: Pick<Person, 'last'>, who: string | null = null, gone = false): string {
  if (who) return who;
  if (gone) return '';
  return person.last ? `Last in ${when(person.last.slice(0, 7))}` : 'Added by hand';
}

/**
 * True when "In touch most" names someone else than the people I wrote to most of all (in any order); else it only
 * repeats the first rows of Everyone. It is weighed against the most-messages order whatever order the list is in, so
 * People keeps its shape when I sort A to Z. `people` may be in any order; group chats don't count.
 */
export function showInTouch(close: string[], people: Pick<Person, 'name' | 'messages' | 'group'>[]): boolean {
  if (!close.length) return false;
  // the first few by messages, kept in one pass: a long life has a thousand people
  const top: Pick<Person, 'name' | 'messages'>[] = [];
  for (const person of people) {
    if (person.group) continue;
    if (top.length === close.length && person.messages <= top[top.length - 1].messages) continue;
    const at = top.findIndex((other) => person.messages > other.messages);
    top.splice(at === -1 ? top.length : at, 0, person);
    if (top.length > close.length) top.pop();
  }
  const under = new Set(top.map((person) => person.name));
  return close.some((name) => !under.has(name));
}

/** "64 messages these months a year ago, 3 now": both ways, as the months count them. */
export function driftLine(then: number, now: number): string {
  return `${count(then, 'message')} these months a year ago, ${now ? thousands(now) : 'none'} now`;
}

// ---------- What's kept ----------

/**
 * Where my life is, in two short sentences, the same words in the introduction, on the first pages and in What's kept:
 * that nothing is sent, and that the phone's own backup makes a copy, said together so neither is found out later.
 */
export const staysWords = (android: boolean, whose: 'my' | 'your' = 'my'): string =>
  android
    ? `Selfkeeper sends nothing. If ${whose} phone's Google backup is on, Google keeps a copy of what's here.`
    : `Selfkeeper sends nothing. If ${whose} phone's iCloud backup is on, Apple keeps a copy of what's here.`;

/** What starting over takes with it, said the same on Settings and in the question it asks first. */
export const START_OVER =
  'Everything Selfkeeper kept on this phone goes: what it read, and everything I wrote or marked here too, with my notes to myself, my answers, my people and their numbers. My photos and files stay where they are.';

/**
 * Each kind of thing Selfkeeper reads: its words for one and for many (plain, for someone who never saw the file), where
 * it comes from, and which months of my life have it, for its span. A kind without `has` has no span: chats count by
 * person, not by app. Kinds the readers name that aren't here show as they are.
 */
const KINDS: Record<string, { one: string; many: string; from: string; app?: string; has?: (m: MonthView) => boolean }> = {
  photos: { one: 'photo', many: 'photos', from: "this phone's photo library", has: (m) => m.photos > 0 },
  'snapshots from a computer': { one: 'snapshot from a computer', many: 'snapshots from a computer', from: 'Selfkeeper on a computer' },
  'Telegram chats': { one: 'Telegram chat', many: 'Telegram chats', from: 'Telegram' },
  'WhatsApp chats': { one: 'WhatsApp chat', many: 'WhatsApp chats', from: 'WhatsApp' },
  'Messenger chats': { one: 'Messenger chat', many: 'Messenger chats', from: 'Facebook' },
  'Instagram chats': { one: 'Instagram chat', many: 'Instagram chats', from: 'Instagram' },
  'Signal chats': { one: 'Signal chat', many: 'Signal chats', from: 'Signal' },
  'Snapchat chats': { one: 'Snapchat chat', many: 'Snapchat chats', from: 'Snapchat' },
  'TikTok chats': { one: 'TikTok chat', many: 'TikTok chats', from: 'TikTok' },
  'text messages': { one: 'text message', many: 'text messages', from: "my phone's messages", app: 'messages' },
  [CALLS]: { one: 'call', many: 'calls', from: 'a backup of my iPhone, read on a computer', app: 'phone', has: (m) => m.did.some((one) => one[1] === 'call') },
  'emails I sent': { one: 'email I sent', many: 'emails I sent', from: 'my email', app: 'email' },
  'location history files': { one: 'location history file', many: 'location history files', from: 'Google Maps Timeline', has: (m) => m.visited.length > 0 },
  'Facebook posts': { one: 'Facebook post', many: 'Facebook posts', from: 'Facebook', has: (m) => m.posts.some((p) => p[1] === 'Facebook') },
  'Instagram posts': { one: 'Instagram post', many: 'Instagram posts', from: 'Instagram', has: (m) => m.posts.some((p) => p[1] === 'Instagram') },
  'X posts': { one: 'post on X', many: 'posts on X', from: 'X (Twitter)', has: (m) => m.posts.some((p) => p[1] === 'X') },
  'TikTok posts': { one: 'video with words of mine', many: 'videos with words of mine', from: 'TikTok', has: (m) => m.posts.some((p) => p[1] === 'TikTok') },
  'Instagram stories': { one: 'Instagram story', many: 'Instagram stories', from: 'Instagram', has: (m) => m.stories.length > 0 },
  'comments I wrote': { one: 'comment I wrote', many: 'comments I wrote', from: 'Facebook, Instagram and wherever else I write', has: (m) => m.comments.length > 0 },
  'calendar events': { one: 'calendar event', many: 'calendar events', from: 'Google Calendar, in my Google copy', has: (m) => m.calendar.length > 0 },
  [PHONE_EVENTS]: { one: 'event from my calendar', many: 'events from my calendar', from: 'the calendar on this phone', app: 'calendar', has: (m) => m.calendar.length > 0 },
  'songs played (Spotify)': { one: 'song played', many: 'songs played', from: 'Spotify', has: (m) => m.music.length > 0 },
  'YouTube videos watched': { one: 'YouTube video watched', many: 'YouTube videos watched', from: 'YouTube, in my Google copy' },
  'Netflix titles watched': { one: 'episode or film watched on Netflix', many: 'episodes and films watched on Netflix', from: 'Netflix' },
  'films in my Letterboxd diary': { one: 'film in my Letterboxd diary', many: 'films in my Letterboxd diary', from: 'Letterboxd' },
  'books read': { one: 'book read', many: 'books read', from: 'Goodreads', has: (m) => m.books.length > 0 },
  'books read (StoryGraph)': { one: 'book read', many: 'books read', from: 'StoryGraph', has: (m) => m.books.length > 0 },
  'books read without a date': { one: 'book read, date unknown', many: 'books read, date unknown', from: 'my list of books' },
  'shows watched without a date': { one: 'show watched, date unknown', many: 'shows watched, date unknown', from: 'Selfkeeper on a computer' },
  'Keep notes': { one: 'Google Keep note', many: 'Google Keep notes', from: 'Google Keep, in my Google copy', has: (m) => m.kept.length > 0 },
  searches: { one: 'Google search', many: 'Google searches', from: 'my Google copy', has: (m) => m.searches.length > 0 },
  'searches on TikTok': { one: 'search on TikTok', many: 'searches on TikTok', from: 'TikTok', has: (m) => m.searches.length > 0 },
  'AI chats': { one: 'chat with ChatGPT', many: 'chats with ChatGPT', from: 'ChatGPT', has: (m) => m.asked.length > 0 },
  'chats with Claude': { one: 'chat with Claude', many: 'chats with Claude', from: 'Claude', has: (m) => m.asked.length > 0 },
  'chats with Gemini': { one: 'chat with Gemini', many: 'chats with Gemini', from: 'my Google copy', has: (m) => m.asked.length > 0 },
  'Journal entries': { one: 'entry in Apple Journal', many: 'entries in Apple Journal', from: 'Apple Journal', has: (m) => m.diary.length > 0 },
  'Day One entries': { one: 'entry in Day One', many: 'entries in Day One', from: 'Day One', has: (m) => m.diary.length > 0 },
  'Journey entries': { one: 'entry in Journey', many: 'entries in Journey', from: 'Journey', has: (m) => m.diary.length > 0 },
  'time tracker entries': { one: 'entry from my time tracker', many: 'entries from my time tracker', from: 'my time tracker app', app: 'time tracker', has: (m) => m.hours.length > 0 },
  'mood diary days': { one: 'day in my mood diary', many: 'days in my mood diary', from: 'my mood diary app', app: 'mood diary', has: (m) => m.moods.length > 0 },
  [PHONE_MOODS]: { one: 'day with a mood', many: 'days with a mood', from: 'Apple Health', app: 'health', has: (m) => m.moods.length > 0 },
  'nights of sleep': { one: 'night of sleep', many: 'nights of sleep', from: 'Apple Health', app: 'health', has: (m) => m.sleep.size > 0 },
  'days of steps': { one: 'day of steps', many: 'days of steps', from: 'Apple Health or Google Fit', app: 'health', has: (m) => m.steps.size > 0 },
  [WORKOUTS]: { one: 'workout', many: 'workouts', from: 'Apple Health', app: 'health', has: (m) => m.did.some((one) => one[1] === 'workout') },
  [REMINDERS]: { one: 'reminder ticked off', many: 'reminders ticked off', from: 'Reminders on this phone', app: 'reminders', has: (m) => m.did.some((one) => one[1] === 'reminder') },
  [BIRTHDAYS]: { one: 'birthday', many: 'birthdays', from: 'my contacts', app: 'contacts' },
  'periods (Flo)': { one: 'period', many: 'periods', from: 'Flo', app: 'Flo', has: (m) => m.periods.length > 0 },
  [PHONE_PERIODS]: { one: 'period', many: 'periods', from: 'Apple Health', app: 'health', has: (m) => m.periods.length > 0 },
  'LinkedIn positions': { one: 'job on LinkedIn', many: 'jobs on LinkedIn', from: 'LinkedIn', has: (m) => m.work.length > 0 },
  'notes of my own': { one: 'note of my own', many: 'notes of my own', from: 'what I wrote myself', app: 'me', has: (m) => m.notes.length > 0 },
  'replies I wrote': { one: 'reply I wrote', many: 'replies I wrote', from: 'my chats' },
};

/** The kinds of a copy that this phone can bring too, under a name of their own. */
const OVERLAPS = ['calendar events', 'mood diary days', 'periods (Flo)'];

/** The kinds that fill one list of my months together: how far each goes is known from its own copies. */
const TOGETHER = ['searches', 'searches on TikTok', 'AI chats', 'chats with Claude', 'chats with Gemini', 'books read', 'books read (StoryGraph)', 'Journal entries', 'Day One entries', 'Journey entries'];

/** The kinds that run day after day: where they stop matters, since an answer about a later month can't use them. */
const RUNNING = ['nights of sleep', 'days of steps', 'mood diary days', 'time tracker entries', 'location history files', 'songs played (Spotify)'];

/** "412 songs played", "1 book read": so many of a kind, in its own words. Of a chat app it is messages, not chats. */
export function kindWords(what: string, n: number): string {
  if (what.startsWith(LINES_FROM)) return kindOf(what, n);
  if (what.endsWith(' chats') && what !== 'AI chats') return count(n, 'message');
  if (what.endsWith(' comments')) return count(n, what.slice(0, -1));
  const kind = Object.hasOwn(KINDS, what) ? KINDS[what] : undefined;
  return `${thousands(n)} ${kind ? (n === 1 ? kind.one : kind.many) : what}`;
}

/** The same, with a chat as a chat: "4 Telegram chats". */
export function kindOf(what: string, n: number): string {
  if (what.startsWith(LINES_FROM)) return `${count(n, 'line')} from ${what.slice(LINES_FROM.length)}`;
  const kind = Object.hasOwn(KINDS, what) ? KINDS[what] : undefined;
  return `${thousands(n)} ${kind ? (n === 1 ? kind.one : kind.many) : what}`;
}

export type KeptKind = { what: string; line: string; span: [string, string] | null; from: string };

/** Which months each kind covers, from the first to the last month that has it. One pass over the months. */
function spans(life: Life, kinds: string[]): Map<string, [string, string]> {
  const out = new Map<string, [string, string]>();
  const looked = kinds.filter((what) => KINDS[what]?.has);
  for (const month of [...life.months.keys()].sort()) {
    const m = life.months.get(month) as MonthView;
    for (const what of looked) {
      if (!(KINDS[what].has as (m: MonthView) => boolean)(m)) continue;
      const span = out.get(what);
      if (span) span[1] = month;
      else out.set(what, [month, month]);
    }
  }
  return out;
}

/** "Jan 2024 to Jun 2025", or one month. */
const spanWords = ([first, last]: [string, string]) => (first === last ? when(first) : `${when(first)} to ${when(last)}`);

/**
 * Everything Selfkeeper has read, a kind to a line, in the order the readers keep: "547 nights of sleep, Jan 2024 to Jun
 * 2025", from "Apple Health". What was left out ("retweets left out") isn't here: see leftOutLines.
 */
export function keptKinds(life: Life): KeptKind[] {
  const all: [string, number][] = [...(life.photos ? [['photos', life.photos] as [string, number]] : []), ...life.read];
  const read = all.filter(([what, n]) => n > 0 && !what.endsWith(' left out'));
  const order = Object.keys(KINDS);
  read.sort((a, b) => (order.includes(a[0]) ? order.indexOf(a[0]) : order.length) - (order.includes(b[0]) ? order.indexOf(b[0]) : order.length));
  const covered = spans(life, read.map(([what]) => what));
  // my months hold what the phone brought and what my copies have together: here each says how far it goes itself
  const own = (what: string): [string, string] | undefined => {
    const phone = life.itself?.get(what);
    const held = TOGETHER.includes(what) || (life.itself?.size && OVERLAPS.includes(what)) ? life.held.get(what) : undefined;
    const files = phone && life.held.get(what);
    const [first, last] = phone ?? (held ? [held.first, held.last] : []);
    if (!first || !last) return undefined;
    return [(files && files.first < first ? files.first : first).slice(0, 7), (files && files.last > last ? files.last : last).slice(0, 7)];
  };
  return read.map(([what, n]) => {
    const kind = Object.hasOwn(KINDS, what) ? KINDS[what] : undefined;
    let span = own(what) ?? covered.get(what) ?? null;
    // a weekly class goes on in months that no event begins in
    const goesOn = what === 'calendar events' ? (life.held.get(what)?.last ?? '').slice(0, 7) : '';
    if (span && goesOn > span[1]) span = [span[0], goesOn];
    const words = kindOf(what, n);
    return { what, line: span ? `${words}, ${spanWords(span)}` : words, span, from: kind ? `From ${kind.from}` : '' };
  });
}

/**
 * The line over everything read: "From my photos and 13 services", and the other apps when some kinds came from apps
 * that aren't among the services (a mood diary, Apple Health, a time tracker). It counts services the way Me and Add do,
 * and nothing else, so the three never show different numbers.
 */
export function keptTotal(kinds: KeptKind[], services: number): string {
  if (!kinds.length) return 'Nothing yet';
  const photos = kinds.some((kind) => kind.what === 'photos');
  const apps = new Set(kinds.map((kind) => KINDS[kind.what]?.app).filter((app): app is string => Boolean(app) && app !== 'me'));
  const parts = [photos ? 'my photos' : '', services ? count(services, 'service') : '', apps.size ? count(apps.size, 'other app') : ''].filter(Boolean);
  return parts.length ? `From ${joined(parts)}` : 'From files I added';
}

/** What wasn't read, and why, in a sentence each: what was left out while reading, then what was skipped. */
export function leftOutLines(read: Counter, skipped: Counter): string[] {
  const out: string[] = [];
  for (const [what, n] of read) {
    if (!n || !what.endsWith(' left out')) continue;
    if (what === 'retweets left out') out.push(`${count(n, 'repost', 'reposts')} of other people's posts on X: their words, not mine.`);
    else out.push(`${thousands(n)} ${what}.`);
  }
  for (const [why, n] of skipped) {
    if (!n) continue;
    if (why.startsWith('photos in downloads')) {
      out.push(`${count(n, 'photo')} inside my downloads, skipped: my photos are read from this phone's photo library instead, so none is counted twice.`);
    } else if (why === SECOND_FILE) {
      out.push(`${count(n, 'Messenger chat')} may go on in a second file. Facebook leaves encrypted chats out of its download. How to get them is on Add, under Facebook.`);
    } else if (n > 1) out.push(`${thousands(n)} ${why}`);
    // "1 damaged file in a zip"; a photo, a video or another is only one of them
    else out.push(`1 ${why.startsWith('photos, videos and other files') ? why.replace('photos, videos and other files', 'other file') : why.replace(/\b(\w+?)s\b/, '$1')}`);
  }
  return out;
}

/**
 * Where my data ends, said once on My life so far: "My data runs to Aug 28, 2025. For sleep and steps it runs only to
 * Jun 2025, for my time tracker to Jun 2024." Kinds that run day after day and stop in an earlier month are named, grouped by the month they stop. Null
 * when there's no end. `end` is where what I added ends (today.ts: copiesEnd), `photos` the day of my last photo: when it is
 * from a later month, it is said apart.
 */
export function endsLine(end: string | null, kinds: KeptKind[], photos: string | null = null): string | null {
  if (!end) return null;
  const sooner = new Map<string, string[]>();
  for (const kind of kinds) {
    if (!RUNNING.includes(kind.what) || !kind.span || kind.span[1] >= end.slice(0, 7)) continue;
    const name = SHORT_NAMES[kind.what] ?? kind.what;
    const some = sooner.get(kind.span[1]);
    if (some) some.push(name);
    else sooner.set(kind.span[1], [name]);
  }
  const parts = [...sooner].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([month, names], i) => `for ${joined(names)}${i ? '' : ' it runs only'} to ${when(month)}`);
  const sentence = parts.length ? ` ${parts.length > 2 ? `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}` : parts.join(' and ')}.` : '';
  const later = photos && photos.slice(0, 7) > end.slice(0, 7) ? `, and my photos to ${when(photos)}` : '';
  return `My data runs to ${when(end)}${later}.${sentence && sentence[0] + sentence[1].toUpperCase() + sentence.slice(2)}`;
}

const SHORT_NAMES: Record<string, string> = {
  'nights of sleep': 'sleep',
  'days of steps': 'steps',
  'mood diary days': 'my mood diary',
  'time tracker entries': 'my time tracker',
  'location history files': 'my location history',
  'songs played (Spotify)': 'Spotify',
};

// ---------- My life so far, with my marks ----------

/** Every month from one day to another, as "2021-06". */
function monthsOf(start: string, end: string): string[] {
  const out: string[] = [];
  let [y, m] = [Number(start.slice(0, 4)), Number(start.slice(5, 7)) || 1];
  const [ey, em] = [Number(end.slice(0, 4)), Number(end.slice(5, 7)) || 12];
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) [y, m] = [y + 1, 1];
  }
  return out;
}

/** Whether any day from `start` to `end` falls in a year or month I marked to handle with care: a trip that starts
 * before a care month and runs into it is in care too. */
export function spanInCare(mine: Mine, start: string, end: string): boolean {
  return monthsOf(start, end || start).some((month) => inCare(mine, month));
}

/**
 * The firsts and mosts of My life so far that may show, by my marks (phone only: the marks are what I typed on the
 * phone; moments.ts lifeSoFar stays as the computer has it). "Wrote most to" is left out when that person has died;
 * someone I keep out of Today still shows, since I came here to look (Dec 21, 2026), and "Longest trip" and "First photo" when they fall in a time I keep with care. Each is left out,
 * not replaced by the next one: "Longest trip" naming the second longest would not be true.
 */
export function soFarShown(sofar: Pick<SoFar, 'firstPhoto' | 'longestTrip' | 'closest'>, mine: Mine): Pick<SoFar, 'firstPhoto' | 'longestTrip' | 'closest'> {
  const { firstPhoto, longestTrip, closest } = sofar;
  return {
    firstPhoto: firstPhoto && !inCare(mine, firstPhoto.day) ? firstPhoto : null,
    longestTrip: longestTrip && !spanInCare(mine, longestTrip.start, longestTrip.end) ? longestTrip : null,
    closest: closest && !isGone(mine, closest.name) ? closest : null,
  };
}

// ---------- Me on a quiet day ----------

/**
 * What the left page of Me's notebook shows today. On a day that belongs to someone I marked gone (thisday.ts: quietDays, the
 * same day Today shows its quiet card) Me is quiet too: no memory of another day, no question, only one calm line and
 * the way to Today. Until Me knows whether today is such a day (it needs the birthdays, worked out a moment after Me
 * shows, and only when anyone is marked gone) it keeps the memory's place empty and holds the question back, so neither
 * shows for a moment and then goes. `quiet` is null while that is being worked out.
 */
export function meToday<M>(
  anyoneGone: boolean,
  quiet: string[] | null,
  memory: M | null | undefined,
): { row: 'wait' | 'quiet' | 'memory' | 'none'; question: boolean } {
  if (anyoneGone && quiet === null) return { row: 'wait', question: false };
  if (quiet?.length) return { row: 'quiet', question: false };
  if (memory === undefined) return { row: 'wait', question: true };
  return { row: memory ? 'memory' : 'none', question: true };
}

/** What the row "Today" on Me says is behind it, at most two things: what is next in my calendar, the nearest birthday or plan, the
 * year that is ending. With none of them, what is there on any day. */
export function todayRow(has: { plan: { title: string; when: string } | null; soon: { text: string; when: string } | null; ending: string | null; years: boolean; /** whether Today asks me something */ question?: boolean }): string {
  const small = (words: string) => words[0].toLowerCase() + words.slice(1);
  const parts: string[] = [];
  if (has.plan) parts.push(`${has.plan.title}, ${small(has.plan.when)}`);
  // the same dentist in my calendar and in a note of mine is said once
  if (has.soon && has.soon.text.toLowerCase() !== has.plan?.title.toLowerCase()) parts.push(`${has.soon.text}, ${has.soon.when.replace(/^plan · /, '')}`);
  if (has.ending) parts.push(`My ${has.ending} in a few lines`);
  return parts.length ? parts.slice(0, 2).join(' · ') : has.years ? 'This day in my other years' : has.question === false ? 'My photos, messages and notes of today' : 'A question for me';
}

/** The calm line on Me on a quiet day: "Today I remember Grandpa." Names as I'd say them. */
export function quietLine(names: string[]): string {
  const shown = firstNames(names);
  return `Today I remember ${joined(names.map((name) => shown.get(name) as string))}.`;
}
