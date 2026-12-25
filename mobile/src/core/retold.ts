// "A story I name": the canoe, the night of the lost keys. I give it a name, and here is every time it was told in the
// words this phone keeps: the day, who told it to whom, and the words themselves. My chats, my notes, posts, diary and
// Keep notes. A day counts once, however often it came up that day.
//
// It is found as Ask finds things (ask.ts: words, asking): in any form of a word, in English and Russian, a town also by
// its name in the other language. All words of the name have to be in one message, or in a message and its answer. It only finds; it
// can't know which mention is the story and which is only a boat, so a line that isn't it can be taken off. And it says
// nothing of how the story grew: nobody could tell that from messages.
//
// Someone who has died or whom I keep out of Today, and a time I handle with care, stay out of it here too, as
// everywhere the app puts something together by itself. The page says that something is left out, and that Ask finds it.
//
// Phone-only.

import { asking, words } from './ask.ts';
import { inCare } from './chapters.ts';
import { monthTitle, when } from './dates.ts';
import { isDark } from './gentle.ts';
import type { Life, Note } from './life.ts';
import { mineKey, thingsOf, type Mine } from './mine.ts';
import { shortName } from './person.ts';
import { REPLIES_KEPT, SAID_KEPT, type FileLife } from './readers.ts';
import { mayMention, namesGone, speaksToday } from './thisday.ts';

export type Story = { id: string; name: string; on: string; not: ReadonlySet<string> };
export const LONGEST = 60; // letters of a name
/** Found on more days than this, a name is only a word we say often. */
export const TOO_MANY = 60;
const ONE_DAY = 6; // lines of one day that are kept: enough to read how it was told

// ---------- my stories ----------

/** The stories I named, the latest named first. */
export function storiesOf(mine: Mine): Story[] {
  return thingsOf(mine, 'story')
    .flatMap(({ id, parts }) => (parts.name ? [{ id, name: parts.name, on: parts.on ?? '', not: new Set((parts.not ?? '').split(' ').filter(Boolean)) }] : []))
    .sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : a.id < b.id ? 1 : -1));
}

const key = (id: string, part: 'name' | 'on' | 'not') => mineKey.part('story', id, part);
/** What naming a story writes. */
export const nameIt = (id: string, name: string, today: string): [key: string, words: string][] => [[key(id, 'name'), tidy(name)], [key(id, 'on'), today]];
/** What taking the name off empties, and what "Undo" writes back. */
export const forgetIt = (id: string): [key: string, words: string][] => [[key(id, 'name'), ''], [key(id, 'on'), ''], [key(id, 'not'), '']];
export const sayAgain = ({ id, name, on, not }: Story): [key: string, words: string][] => [[key(id, 'name'), name], [key(id, 'on'), on], [key(id, 'not'), [...not].join(' ')]];
/** A day that isn't the story: off the page, or back on it. */
export const notThatDay = ({ id, not }: Story, day: string, off = true): [key: string, words: string] => [key(id, 'not'), [...not].filter((one) => one !== day).concat(off ? [day] : []).sort().join(' ')];

/** A name as I'd write it over a page: one line, no quotation marks around it, no full stop. */
export const tidy = (name: string): string => {
  const said = name.replace(/\s+/gu, ' ').trim().replace(/^["“«„']+|["”»“']+$/gu, '').replace(/[.!…]+$/u, '').trim().slice(0, LONGEST).trim();
  return said ? said[0].toUpperCase() + said.slice(1) : '';
};

// ---------- the words of a name ----------

/** Words a name has around the thing itself: "the canoe story", «та ночь с каноэ». They are asked for only when there is nothing else. */
const AROUND = new Set(words('story stories tale time times day night evening morning trip thing moment once summer winter weekend история истории рассказ случай раз день ночь вечер утро поездка лето зима момент помнишь remember'));
/** For each word of a name that has to be there, its base forms: any of them will do. Empty when the name has no word to look for. */
export function lookFor(name: string): string[][] {
  let own: string[][] = [];
  try {
    // beside a record with the same words, so a word Ask doesn't know isn't read as a town one letter away ("canoe", Cabo)
    const read = asking([{ day: '2000-01-01', kind: 'my note', text: name }], name);
    own = read.own.map((word, i) => [...new Set([word, ...(read.alts[i] ?? [])])]);
  } catch {
    own = [];
  }
  if (!own.length) own = words(name).map((word) => [word]);
  // not the "s" of "Grandpa's"; and "keys" finds a key, which is too short for Ask to read as one word
  own = own.filter(([word]) => word.length > 1).map((some) => some.flatMap((word) => (/^[a-z]{3}$/.test(word) ? [word, `${word}s`] : /^[a-z]{3}s$/.test(word) ? [word, word.slice(0, 3)] : [word])));
  const itself = own.filter(([word]) => !AROUND.has(word));
  return itself.length ? itself : own;
}

/** Verbs Ask reads as another word ("went" is "go"): their letters say nothing about where they stand. */
const CHANGES = new Set(['meet', 'go', 'buy', 'begin', 'get', 'leav', 'see', 'tak', 'writ', 'read', 'eat', 'run', 'fly', 'mak', 'tak', 'take', 'make', 'write', 'leave']);
type Looked = { id: string; all: string[][]; starts: string[] | null };
/** How a name is looked for in tens of thousands of lines: first by the letters one of its words begins with, which is quick, then by its words. */
function look({ id, name }: Story): Looked {
  const all = lookFor(name);
  const plain = all.find((some) => some.every((word) => !CHANGES.has(word) && word.length > 2));
  return { id, all, starts: plain ? [...new Set(plain.map((word) => word.slice(0, /^[a-z]/.test(word) ? 3 : 2)))] : null };
}
const mayHave = (text: string, { starts }: Looked) => !starts || starts.some((start) => text.includes(start));
const has = (text: string, { all }: Looked) => {
  const said = new Set(words(text));
  return all.every((some) => some.some((word) => said.has(word)));
};
const small = (text: string) => text.toLowerCase().replace(/ё/gu, 'е');

// ---------- every time it was told ----------

/** `by`: '' is me. `to`: a person, a group, or '' for what I wrote for myself, and then `where` says it: "My note". */
export type Told = { day: string; by: string; to: string; where: string; lines: { by: string; text: string }[] };
/** story → its lines, as they are found. */
export type Found = Map<string, Told[]>;

const GROUP = / \(group\)$/u;

/** Finds every story in my copies, a step at a time. */
export function* tellings(files: FileLife, stories: readonly Story[]): Generator<void, Found> {
  const looked = stories.map(look).filter(({ all }) => all.length);
  const found: Found = new Map(stories.map(({ id }) => [id, []]));
  if (!looked.length) return found;
  let n = 0;
  for (const [day, person, theirs, reply, wrote] of files.replies) {
    if (++n % 200 === 0) yield;
    const [a, b] = [small(theirs), small(reply)];
    for (const one of looked) {
      if (!mayHave(a, one) && !mayHave(b, one)) continue;
      const [inTheirs, inMine] = [has(theirs, one), has(reply, one)];
      if (!inTheirs && !inMine && !has(`${theirs} ${reply}`, one)) continue;
      const they = inTheirs || !inMine; // theirs came first
      found.get(one.id)!.push({ day: they ? (wrote ?? day) : day, by: they ? person : '', to: they ? '' : person, where: '', lines: [{ by: person, text: theirs }, { by: '', text: reply }] });
    }
  }
  for (const [day, chat, by, text] of files.said) {
    if (++n % 200 === 0) yield;
    const low = small(text);
    for (const one of looked) if (mayHave(low, one) && has(text, one)) found.get(one.id)!.push({ day, by, to: by === chat ? '' : chat, where: '', lines: [{ by, text }] });
  }
  const own = (day: string, where: string, text: string) => {
    for (const one of looked) if (has(text, one)) found.get(one.id)!.push({ day, by: '', to: '', where, lines: [{ by: '', text }] });
  };
  for (const items of files.notes.values()) for (const [day, title, note] of items) own(day, 'My note', note ? `${title}. ${note}` : title);
  for (const items of files.diary.values()) for (const [day, text] of items) own(day, 'My diary', text);
  for (const items of files.kept.values()) for (const [day, text] of items) own(day, 'My Keep note', text);
  yield;
  for (const items of files.posts.values()) for (const [day, where, text] of items) own(day, `My post on ${where}`, text);
  for (const items of files.stories.values()) for (const [day, text] of items) own(day, 'My story on Instagram', text);
  for (const items of files.comments.values()) for (const [day, where, text] of items) own(day, `My comment on ${where}`, text);
  return found;
}

/** The ones in what I wrote here: my notes, and my lines about a day. */
export function inMyNotes(story: Story, notes: readonly Note[], mine: Mine): Told[] {
  const one = look(story);
  if (!one.all.length) return [];
  const out: Told[] = [];
  const own = (day: string, where: string, text: string) => { if (has(text, one)) out.push({ day, by: '', to: '', where, lines: [{ by: '', text }] }); };
  for (const note of notes) if (!note.removed && !/^(?:theme|shifted):/.test(note.id)) own(note.date, 'My note', note.note ? `${note.title}. ${note.note}` : note.title);
  for (const [at, text] of Object.entries(mine)) if (at.startsWith('day:')) own(at.slice(4), 'My line about the day', text);
  return out;
}

export type Times = {
  /** the latest day first; each with all that was said of it that day */
  days: { day: string; told: Told[] }[];
  /** something is left out: someone who has died or whom I keep out, or a time I handle with care */
  left: boolean;
  /** so many days have these words that they aren't a story */
  often: boolean;
};

/** A story's days, by my marks. */
export function timesOf(story: Story, told: readonly Told[], mine: Mine, today: string): Times {
  const hers = namesGone(mine, story.name); // I named it after them myself
  const days = new Map<string, Told[]>();
  let left = false;
  for (const one of told) {
    if (!/^\d{4}(-\d\d){0,2}$/.test(one.day) || one.day > today || story.not.has(one.day)) continue;
    const who = [one.by, one.to].filter(Boolean);
    const [my, theirs] = [one.lines.filter(({ by }) => !by), one.lines.filter(({ by }) => by)].map((lines) => lines.map(({ text }) => text).join(' … '));
    if (inCare(mine, one.day) || who.some((name) => !speaksToday(mine, name)) || !mayMention(mine, my, hers ? '' : theirs)) {
      left = true;
      continue;
    }
    const had = days.get(one.day);
    if (had && had.length >= ONE_DAY) continue;
    if (days.size <= TOO_MANY && one.lines.some(({ text }) => isDark(text))) continue; // never put on a page; Ask answers it with help
    if (had) had.push(one);
    else days.set(one.day, [one]);
  }
  return { days: [...days].sort(([a], [b]) => (a < b ? 1 : -1)).map(([day, all]) => ({ day, told: all })), left, often: days.size > TOO_MANY };
}

// ---------- in words ----------

/** "Told 9 times since 2019", "Found once, in May 2021", "Not found yet". */
export function timesWords({ days, often }: Times): string {
  if (!days.length) return 'Not found yet';
  if (often) return `In my words on more than ${TOO_MANY} days`;
  const first = days[days.length - 1].day;
  if (days.length === 1) return `Found once, ${first.length === 10 ? `on ${when(first)}` : `in ${first.length === 7 ? monthTitle(first) : first}`}`;
  const [from, to] = [first.slice(0, 4), days[0].day.slice(0, 4)];
  return `Told ${days.length} times ${from === to ? `in ${from}` : `since ${from}`}`;
}

/** Who told it to whom: "Me to Anna", "Anna to me", "Paul in Choir", "My note". */
export function whoTold({ by, to, where }: Told, people: Life['people']): string {
  if (where) return where;
  const called = (name: string) => { const person = people.find((one) => one.name === name); return person ? shortName(person, people) : name.replace(GROUP, ''); };
  if (GROUP.test(to)) return `${by ? called(by) : 'Me'} in ${to.replace(GROUP, '')}`;
  return by ? `${called(by)} to me` : `Me to ${called(to)}`;
}
export const sayer = (by: string, people: Life['people']): string => { const person = people.find((one) => one.name === by); return !by ? 'Me' : person ? shortName(person, people) : by.replace(GROUP, ''); };

/** From when and until when the messages here go, and that older ones aren't kept when there were more than the phone keeps. */
export function keptWords(files: Pick<FileLife, 'replies' | 'said'>): string {
  const ends = [files.replies, files.said].filter((lines) => lines.length).map((lines) => {
    let [first, last] = ['9999', ''];
    for (const [day] of lines as readonly (readonly [string, ...unknown[]])[]) { if (day < first) first = day; if (day > last) last = day; }
    return { first, last };
  });
  if (!ends.length) return '';
  const last = ends.reduce((day, one) => (one.last > day ? one.last : day), '');
  const cut = [files.replies.length >= REPLIES_KEPT, files.said.length >= SAID_KEPT];
  const full = ends.filter((_, i) => (files.replies.length ? cut[i] : cut[1]));
  // where both kinds are whole: from the later of the days the cut ones begin
  const from = (full.length ? full : ends).reduce((day, { first }) => (full.length ? (first > day ? first : day) : first < day || !day ? first : day), '');
  const span = from.slice(0, 7) === last.slice(0, 7) ? `of ${monthTitle(last.slice(0, 7))}` : `from ${monthTitle(from.slice(0, 7))} to ${monthTitle(last.slice(0, 7))}`;
  return full.length ? `Looked for in my messages ${span}. This phone keeps only the latest ones, so what was told before isn't here.` : `Looked for in my messages ${span}, my notes, posts and diary.`;
}

/** Whether there are words here to look in at all: without them there is no row to name a story. */
export const hasWords = (files: Pick<FileLife, 'replies' | 'said'>): boolean => files.replies.length + files.said.length >= 50;

/** The stories the made-up life begins with. For the lead to put beside the other pages' samples; the canoe has to be in her chats first. */
export function sampleStories(today: string): Mine {
  return { [key('canoe', 'name')]: 'The canoe', [key('canoe', 'on')]: today };
}
