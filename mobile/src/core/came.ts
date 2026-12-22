// What came in with the file I just added, in one line and with a way to see it: "In: 4 years of chats with 38 people".
// All my files are read together without it and with it, and this is what is there now and wasn't before. A newer copy
// repeats what the older one had: only what is new in it is said.

import { count, joined } from './dates.ts';
import type { Counter, FileLife } from './readers.ts';

/** Where "See them" leads: my people, one person, my story, or the titles without a date. */
export type See = { to: 'people' | 'story' | 'undated' } | { to: 'person'; name: string };
export type Came = { line: string; see: See | null; button: string | null };

/** "4 years of chats", "5 months of music": whole years only, so it never says more than there is. When most of the
 * time between has nothing, it says only from when to when: "chats from 2012 to 2020". */
export function stretch(months: Iterable<string>, what: string): string {
  const sorted = [...new Set([...months].map((day) => day.slice(0, 7)))].sort();
  const at = (month: string) => Number(month.slice(0, 4)) * 12 + (Number(month.slice(5, 7)) || 1);
  const [first, last] = [sorted[0], sorted[sorted.length - 1]];
  const n = at(last) - at(first) + 1;
  if (n > 12 && sorted.length * 3 < n) return first.slice(0, 4) === last.slice(0, 4) ? `${what} from ${first.slice(0, 4)}` : `${what} from ${first.slice(0, 4)} to ${last.slice(0, 4)}`;
  return `${n < 24 ? count(n, 'month') : count(Math.floor(n / 12), 'year')} of ${what}`;
}

type Piece = { words: string; see: See };
const STORY: See = { to: 'story' };
const CHATS = ['Telegram chats', 'WhatsApp chats', 'Messenger chats', 'Instagram chats', 'text messages', 'emails I sent'];

/** "38 people" or a name, for whoever isn't a group or a bare number. */
function who(names: string[]): { words: string; see: See } {
  const people = names.filter((name) => !name.endsWith(' (group)') && !name.startsWith('an unknown '));
  if (people.length === 1) return { words: people[0], see: { to: 'person', name: people[0] } };
  if (people.length) return { words: count(people.length, 'person', 'people'), see: { to: 'people' } };
  const groups = names.filter((name) => name.endsWith(' (group)')).length;
  return { words: groups ? count(groups, 'group') : 'numbers without a name', see: { to: 'people' } };
}

/**
 * The people and months that weren't here before. When a person had messages in that month already, they are new if this
 * is the first file from its app, or if they are later or earlier than any I had with that person; otherwise the file
 * may only repeat them, and `again` says no more than that.
 */
function chats(before: FileLife, now: FileLife): { piece: Piece | null; again: Piece | null } {
  const firstOfApp = CHATS.some((app) => (now.read.get(app) ?? 0) > 0 && !before.read.get(app));
  const [people, months, repeated] = [new Set<string>(), new Set<string>(), new Set<string>()];
  for (const [month, talk] of now.talk) {
    const had = before.talk.get(month);
    for (const [name, n] of talk) {
      if (n <= (had?.get(name) ?? 0)) continue;
      const [old, card] = [before.people.get(name), now.people.get(name)];
      const beyond = !old || !card || (card.last > old.last && card.last.startsWith(month)) || (card.first < old.first && card.first.startsWith(month));
      if (!had?.has(name) || firstOfApp || beyond) {
        people.add(name);
        months.add(month);
      } else repeated.add(name);
    }
  }
  const piece = people.size ? who([...people]) : null;
  const more = repeated.size ? who([...repeated]) : null;
  return {
    piece: piece && { words: `${stretch(months, 'chats')} with ${piece.words}`, see: piece.see },
    again: more && { words: more.words, see: more.see },
  };
}

type Lists = 'posts' | 'stories' | 'comments' | 'books' | 'kept' | 'asked' | 'work' | 'notes' | 'calendar' | 'moods' | 'periods';
type Counts = 'visits' | 'music' | 'watched' | 'searches' | 'hours' | 'sleep' | 'steps';

/** Each line of a kind that wasn't there before, by its month. A line said twice is one line. */
function newLines(before: FileLife, now: FileLife, key: Lists): [string, unknown][] {
  const out: [string, unknown][] = [];
  for (const [month, items] of now[key] as Map<string, unknown[]>) {
    const had = new Set(((before[key] as Map<string, unknown[]>).get(month) ?? []).map((item) => JSON.stringify(item)));
    for (const item of items) {
      const line = JSON.stringify(item);
      if (had.has(line)) continue;
      had.add(line);
      out.push([month, item]);
    }
  }
  return out;
}

/** The months with something of a kind that wasn't there before. */
function newMonths(before: FileLife, now: FileLife, key: Counts): string[] {
  return [...(now[key] as Map<string, Counter>)].filter(([month, counter]) => [...counter.keys()].some((what) => !before[key].get(month)?.has(what))).map(([month]) => month);
}

/** What `now` has that `before` hadn't, in the order a person would want to hear it. */
function pieces(before: FileLife, now: FileLife): Piece[] {
  const out: Piece[] = [];
  const add = (words: string | null) => words && out.push({ words, see: STORY });
  const things = (key: Lists, one: string, many = `${one}s`, test: (item: unknown) => boolean = () => true) => {
    const n = newLines(before, now, key).filter(([, item]) => test(item)).length;
    add(n ? count(n, one, many) : null);
  };
  const lists = (key: Lists, what: string) => {
    const lines = newLines(before, now, key);
    add(lines.length ? stretch(lines.map(([month]) => month), what) : null);
  };
  const running = (key: Counts, what: string) => {
    const months = newMonths(before, now, key);
    add(months.length ? stretch(months, what) : null);
  };
  const talked = chats(before, now).piece;
  if (talked) out.push(talked);
  running('visits', 'places I was');
  things('posts', 'post');
  things('notes', 'note of my own', 'notes of my own');
  things('books', 'book I read', 'books I read');
  running('music', 'music');
  running('watched', 'shows and videos');
  lists('calendar', 'my calendar');
  things('work', 'job', 'jobs', (item) => String((item as string[])[1]).startsWith('Started '));
  lists('moods', 'my mood diary');
  running('sleep', 'sleep');
  running('steps', 'steps');
  running('hours', 'my time tracker');
  things('stories', 'Instagram story', 'Instagram stories');
  things('comments', 'comment I wrote', 'comments I wrote');
  things('kept', 'Keep note');
  things('asked', 'chat with ChatGPT', 'chats with ChatGPT');
  running('searches', 'searches');
  lists('periods', 'my cycle');
  const had = new Set(before.undatedBooks.map((book) => JSON.stringify(book)));
  const undated = now.undatedBooks.filter((book) => !had.has(JSON.stringify(book))).length + [...now.undatedShows.keys()].filter((show) => !before.undatedShows.has(show)).length;
  if (undated) out.push({ words: count(undated, 'title without a date', 'titles without a date'), see: { to: 'undated' } });
  return out;
}

const SHOWN = 3;
const button = (see: See) => (see.to === 'story' ? 'See my story' : see.to === 'person' ? `See ${see.name}` : 'See them');

/**
 * What a file added. `before` and `now` are what all my files say without it and with it. With nothing new it says so.
 * `replaced`: it took the place of an older file from the computer.
 */
export function whatCame(before: FileLife, now: FileLife, replaced = false): Came {
  const found = pieces(before, now);
  if (found.length) {
    const words = found.slice(0, SHOWN).map((piece) => piece.words);
    if (found.length > SHOWN) words.push('more');
    const { see } = found[0];
    return { line: `${replaced ? 'New since the last file' : 'In'}: ${joined(words)}.`, see, button: button(see) };
  }
  const { again } = chats(before, now);
  if (again && !replaced) return { line: `In: chats with ${again.words}, from months I had already.`, see: again.see, button: button(again.see) };
  return {
    line: replaced ? 'The newer file is in. It has nothing new since the last one.' : 'The file is in, but Selfkeeper found nothing new in it.',
    see: null,
    button: null,
  };
}
