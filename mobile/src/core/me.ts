// Me, People and "Add to my digital self" in words: the name and three numbers at the top of Me, the parts of my
// digital self sorted by where they stand, the next step in plain words, and the people I wrote to in an order I can
// search.

import { count, thousands } from './dates.ts';
import type { Life, Person } from './life.ts';
import type { Building, Next, Part } from './progress.ts';
import { SOURCES, type Source } from './sources.ts';

/** "mira novak" → "Mira Novak": names worked out from chats are kept in lower case. */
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

/** "Mira Novak" → "MN", "Leo" → "L". */
export function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
}

/** "My digital self, since 2019": never a range with an end year. */
export function sinceLine(life: Life | null): string {
  const first = life?.years[0]?.year;
  return first ? `My digital self, since ${first}` : 'My digital self';
}

export type Figure = { n: string; what: string };

/** The three numbers at the top of Me: photos, messages and countries when this life has them, else the next ones. */
export function topNumbers(life: Life | null, countries: number): Figure[] {
  if (!life) return [];
  const people = life.people.filter((p) => !p.group).length;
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

/** "4 of 13 parts in · next: WhatsApp", the line under "Add to my digital self". */
export function progressLine(b: Building): string {
  const done = `${b.done} of ${b.total} parts in`;
  if (!b.next) return b.done ? `All ${b.total} parts in` : done;
  return `${done} · next: ${b.next.name}`;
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
  { stage: 'asked', title: 'Waiting for a copy I asked for', detail: 'Add the file when it comes.' },
  { stage: 'now', title: 'Ready to do now', detail: 'The quick ones first.' },
  { stage: 'computer', title: 'Needs a computer', detail: 'These services make the file only on a computer.' },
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

/** The people I wrote to, apart from group chats, found by any part of a name, most messages first or A to Z. */
export function findPeople(people: Person[], query = '', order: Order = 'most'): { people: Person[]; groups: Person[] } {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const found = people.filter((p) => words.every((word) => p.name.toLocaleLowerCase().includes(word)));
  const sorted = order === 'name' ? [...found].sort((a, b) => a.name.localeCompare(b.name)) : [...found].sort((a, b) => b.messages - a.messages);
  return { people: sorted.filter((p) => !p.group), groups: sorted.filter((p) => p.group) };
}

/** "Leo (group)" → "Leo": the readers mark a group chat in its name; the list shows it under Group chats instead. */
export function chatName(person: Person): string {
  return person.group ? person.name.replace(/ \(group\)$/, '') : person.name;
}

/** "64 messages these months a year ago, 3 now": both ways, as the months count them. */
export function driftLine(then: number, now: number): string {
  return `${count(then, 'message')} these months a year ago, ${now ? thousands(now) : 'none'} now`;
}
