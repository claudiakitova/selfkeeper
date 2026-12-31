// My own words about my life, kept by a key: who someone is to me, what a chapter is called, a line about me that I
// corrected, a note to myself, the answer to a question the app asked. One small store for all of them, so every
// feature reads and writes the same way and nothing I said is kept twice. Only what I typed goes here: nothing worked
// out from my data. Pure: the screens keep it through LifeContext (mine, setMine).

/** key → my words. A key that isn't there means I haven't said. */
export type Mine = Record<string, string>;

/** The keys, so two features never pick the same one. `id`s are whatever names the thing: a person's name as People
 * lists it, a chapter's first month, a year, a month or a day as dates are written. */
/** What the keys of my yeses and nos to "Is this it?" begin with. */
export const IS_IT = 'isit:';

export const mineKey = {
  /** a line about me on Me that I wrote or corrected; `slot` is which line ("home", "people", "work", "matters", or my own) */
  about: (slot: string) => `about:${slot}`,
  /** who this person is to me: "my grandfather" */
  personIs: (name: string) => `person:${name}:is`,
  /** this person has died: the value is when, as I said it ("March 2026"), or "yes" */
  personGone: (name: string) => `person:${name}:gone`,
  /** keep this person out of whatever the app brings up by itself: "yes" */
  personQuiet: (name: string) => `person:${name}:quiet`,
  /** a chat, or a whole service, that I took out of everything: the day I did (core/without.ts) */
  out: (what: 'chat' | 'service', id: string) => `out:${what}:${id}`,
  /** I took them off People (core/people.ts offPeople): "yes", or "quiet" when they were kept out of what the app brings up before */
  personOff: (name: string) => `person:${name}:off`,
  /** I call them my ex and still let the app bring them up: "yes" (core/people.ts withEx) */
  personMayComeUp: (name: string) => `person:${name}:may-come-up`,
  /** a line of mine reads as if they had died, and I said it isn't so: "yes". It ends that and nothing else (core/over.ts) */
  personNotDied: (name: string) => `person:${name}:not-died`,
  /** their page asked whether they have died and I said "Not now": the day I did */
  personAskLater: (name: string) => `person:${name}:ask-later`,
  /** the number I typed to call this person */
  personPhone: (name: string) => `person:${name}:phone`,
  /** I added them by hand, without a chat: the day I did (core/byhand.ts) */
  personByHand: (name: string) => `person:${name}:by-hand`,
  /** one of my people, chosen by me: "yes" */
  personClose: (name: string) => `person:${name}:close`,
  /** not one of my people, though the app would guess so: "yes" (core/about.ts) */
  personNotClose: (name: string) => `person:${name}:not-close`,
  /** something the app worked out, and I said it isn't so: a town that was never my home, a trip that was none (by its first day), a
   * change that isn't right (by its id). My words are how the page said it */
  notSo: (what: 'home' | 'trip' | 'change', id: string) => `not-so:${what}:${id}`,
  /** words of someone who has died that I let Something good show: "yes" (core/good.ts) */
  personGoodWords: (name: string) => `person:${name}:good-words`,
  /** a chapter's name and what I wrote about it; `from` is the chapter's first month or year */
  chapterName: (from: string) => `chapter:${from}:name`,
  chapterText: (from: string) => `chapter:${from}:text`,
  /** a year or a month to handle with care: the value is my own line for it, or "yes" */
  care: (time: string) => `care:${time}`,
  /** a note to myself for a hard day; `id` is any id of its own */
  self: (id: string) => `self:${id}`,
  /** my answer to a question the app asked; `id` is the question's id */
  answer: (id: string) => `answer:${id}`,
  /** "Is this it?" under a question in Ask, and what I said: yes or no, the day and the question as I typed it (core/saidyes.ts); `line` is
   * which line it was, without a word of it */
  isIt: (question: string, line: string) => `${IS_IT}${question}\n${line}`,
  /** one line about a day, written on that day */
  day: (day: string) => `day:${day}`,
  /** when I watched or read something no file has a date for: a year, a month or a day; `kind` is "show" or "book" */
  when: (kind: string, title: string) => `when:${kind}:${title}`,
  /** a line of my files that I put right or took out (core/fixes.ts); `words` is what the file says, in one line, cut at 160 letters */
  fix: (kind: string, day: string, words: string) => `fix:${kind}:${day}:${words}`,
  /** something that doesn't come up by itself anymore: "yes"; `what` is one of COMES_UP (comesup.ts) */
  upOff: (what: string) => `up:off:${what}`,
  /** one memory ("memory", its day: "yes") or one date ("date", what it is about: how the page says it) that doesn't come up anymore */
  upNot: (kind: 'memory' | 'date' | 'story' | 'people', id: string) => `up:not:${kind}:${id}`,
  /** something of mine with a few parts of its own (KINDS_OF_MINE), each part under its own key: "dread:k3x:text" */
  part: (kind: KindOfMine, id: string, part: string) => `${kind}:${id}:${part}`,
};

/**
 * What I write down about what is ahead of me, one thing at a time, each with a few parts:
 * - dread: what I'm dreading (`text`, written `on`, its `day`, `opens` on a day, the day it was `asked`, then `how` it was and a
 *   `line` about it)
 * - wish: a big thing I want (`text`, `on`, my first `step` and when, `stepOn`, the day it is `done`, or the day I let it `gone`)
 * - move: whether I expect to move (`said`, `on`, the day it `asked` again, and `came`, how it went a year later); "move:me:born" is
 *   the year I was born, when I typed it there
 * - chore: something that has waited (`text`, `on`, `from` my reminders, its clock: `running` since and `spent` before, `minutes` it
 *   took, `done`, `back` on a day, or `gone`; `hidden`: Me doesn't offer it)
 * - place: a place that keeps coming up (`plan`, the month I want to go, `dream`, or `out`: it isn't about that town); `id` is the
 *   place's name
 * - theme: a big theme that went quiet (`again`, a day, or `done`); `id` is the theme's. The plan to pick it up is a note of mine
 *   with the id "theme:<id>:<day>", a change I kept one with "shifted:<id>:<year>"
 * - story: a story I named (`name`, `on`, and `not`, the days that aren't it)
 * - noday: a plan with no day yet (`offered`, `day`, or `gone` and `back`)
 * - letter: someone I wrote to after a long silence (`on`), or whom I don't want to be asked to write to (`off`, the day I said so)
 * - toself: a letter to myself (`text`, written `on`, the day it `opens`, the day I had `seen` it)
 * - planned: a plan one of these pages wrote, once its day is over (the day Me `asked` whether it happened); `id` is the note's
 * - town: a town on my list of countries and towns, put right by me: `off`, `as` another name, `in` a country, `add` when I added it, `on`, the
 *   year or month I was first there; `id` is the town as my photos call it, or as I typed it
 * - land: a country on that list: `as` another name, `add` and `on` as above
 * - remind: when my phone reminds me of a date (`before`: "7 0", a week before and on the day; its `day`; `shown`: the words may stand
 *   on a locked phone); `id` is a mark of the date (remind.ts)
 * `apart` on any of them: something hard, or about someone gone. It stays on its page, is not counted and never comes up.
 */
export const KINDS_OF_MINE = ['dread', 'wish', 'move', 'chore', 'place', 'theme', 'story', 'noday', 'letter', 'toself', 'planned', 'town', 'land', 'remind'] as const;
export type KindOfMine = (typeof KINDS_OF_MINE)[number];

/** What I said under a key, trimmed, or null. */
export function said(mine: Mine, key: string): string | null {
  const value = Object.hasOwn(mine, key) ? mine[key].trim() : '';
  return value || null;
}

/** Whether I said yes to a mark ("yes", a date, any words). */
export const marked = (mine: Mine, key: string): boolean => said(mine, key) !== null;

/** Every entry whose key starts with a prefix ("self:", "answer:"), as [the rest of the key, my words], in the order kept. */
export function saidUnder(mine: Mine, prefix: string): [id: string, words: string][] {
  const out: [string, string][] = [];
  for (const key of Object.keys(mine)) {
    if (!key.startsWith(prefix)) continue;
    const value = mine[key].trim();
    if (value) out.push([key.slice(prefix.length), value]);
  }
  return out;
}

/** The things of one kind I wrote down, each with its parts, in the order kept. An id may have a colon in it (a name, a
 * place); a part never does. */
export function thingsOf(mine: Mine, kind: KindOfMine): { id: string; parts: Record<string, string> }[] {
  const out = new Map<string, Record<string, string>>();
  for (const [rest, words] of saidUnder(mine, `${kind}:`)) {
    const cut = rest.lastIndexOf(':');
    if (cut < 1) continue;
    const id = rest.slice(0, cut);
    const parts = out.get(id) ?? {};
    parts[rest.slice(cut + 1)] = words;
    out.set(id, parts);
  }
  return [...out].map(([id, parts]) => ({ id, parts }));
}

/** Every key of what I did on On my list with something that came from my phone's reminders: with the first tap its words are kept
 * among mine. "Turn off and take it out" empties them. */
export const fromReminders = (mine: Mine): string[] => {
  const from = Object.keys(mine).flatMap((key) => (mine[key] === 'reminders' ? (/^(chore:.+):from$/su.exec(key)?.[1] ?? []) : []));
  return Object.keys(mine).filter((key) => from.some((one) => key.startsWith(`${one}:`)));
};

/** The store with one key set, or removed when the words are empty or null. Never changes the store it was given. */
export function withMine(mine: Mine, key: string, words: string | null): Mine {
  const next: Mine = { ...mine };
  const value = words?.trim();
  if (value) next[key] = value;
  else delete next[key];
  return next;
}

/** What to write to take back what I am about to write: every key as it is now. */
export const wayBack = (mine: Mine, words: readonly (readonly [string, string | null])[]): [string, string | null][] =>
  [...new Set(words.map(([key]) => key))].map((key) => [key, mine[key] ?? null]);
