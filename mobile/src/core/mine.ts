// My own words about my life, kept by a key: who someone is to me, what a chapter is called, a line about me that I
// corrected, a note to myself, the answer to a question the app asked. One small store for all of them, so every
// feature reads and writes the same way and nothing I said is kept twice. Only what I typed goes here: nothing worked
// out from my data. Pure: the screens keep it through LifeContext (mine, setMine).

/** key → my words. A key that isn't there means I haven't said. */
export type Mine = Record<string, string>;

/** The keys, so two features never pick the same one. `id`s are whatever names the thing: a person's name as People
 * lists it, a chapter's first month, a year, a month or a day as dates are written. */
export const mineKey = {
  /** a line about me on Me that I wrote or corrected; `slot` is which line ("home", "people", "work", "matters", or my own) */
  about: (slot: string) => `about:${slot}`,
  /** who this person is to me: "my grandfather" */
  personIs: (name: string) => `person:${name}:is`,
  /** this person has died: the value is when, as I said it ("March 2026"), or "yes" */
  personGone: (name: string) => `person:${name}:gone`,
  /** keep this person out of Today and out of Get back in touch: "yes" */
  personQuiet: (name: string) => `person:${name}:quiet`,
  /** the number I typed to call this person */
  personPhone: (name: string) => `person:${name}:phone`,
  /** one of my people, chosen by me: "yes" */
  personClose: (name: string) => `person:${name}:close`,
  /** not one of my people, though the app would guess so: "yes" (core/about.ts) */
  personNotClose: (name: string) => `person:${name}:not-close`,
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
  /** one line about a day, written on that day */
  day: (day: string) => `day:${day}`,
  /** when I watched or read something no file has a date for: a year, a month or a day; `kind` is "show" or "book" */
  when: (kind: string, title: string) => `when:${kind}:${title}`,
  /** a bet about a day or a week (core/bets.ts): my guess and my digital self's, closed together. I didn't type its
   * guess: it is kept so that it can't change once the bet is closed */
  bet: (kind: string, at: string) => `bet:${kind}:${at}`,
  /** the guesses about a year that I kept, or about one month of it (core/ahead.ts), closed as they were on that day. Like a bet's, I didn't type them */
  ahead: (time: string) => `ahead:${time}`,
};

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

/** The store with one key set, or removed when the words are empty or null. Never changes the store it was given. */
export function withMine(mine: Mine, key: string, words: string | null): Mine {
  const next: Mine = { ...mine };
  const value = words?.trim();
  if (value) next[key] = value;
  else delete next[key];
  return next;
}
