// Something worked out from all my lines, once for a life. A question that needs it gets it in one go; the page that reads ahead
// (readahead.ts) does the same work a little at a time: each `yield` is a place to stop. Both give the same.
//
// Phone-only.

import { linesWith, wordsIn, type Entry } from './ask.ts';

type Of = { found: Entry[] };

/** To the end, without a stop. */
export function atOnce<T>(steps: Generator<void, T>): T {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** What `make` finds, kept with the life it is from. `ahead` does it with its stops, and nothing when it's done already. */
export function inSteps<L extends Of, T>(make: (life: L) => Generator<void, T>): { (life: L): T; ahead: (life: L) => Generator<void, void> } {
  const by = inStepsBy<L, null, T>((life) => make(life));
  return Object.assign((life: L) => by(life, null), { ahead: (life: L) => by.ahead(life, null) });
}

/** The same for each of several things: a kind of event, a pattern. */
export function inStepsBy<L extends Of, K, T>(make: (life: L, what: K) => Generator<void, T>): { (life: L, what: K): T; ahead: (life: L, what: K) => Generator<void, void> } {
  const had = new WeakMap<Entry[], Map<K, T>>();
  const of = (life: L): Map<K, T> => { let its = had.get(life.found); if (!its) had.set(life.found, (its = new Map())); return its; };
  const now = (life: L, what: K): T => {
    const its = of(life);
    if (!its.has(what)) its.set(what, atOnce(make(life, what)));
    return its.get(what) as T;
  };
  function* ahead(life: L, what: K): Generator<void, void> {
    const its = of(life);
    if (its.has(what)) return;
    const made = yield* make(life, what);
    if (!its.has(what)) its.set(what, made);
  }
  return Object.assign(now, { ahead });
}

/** What `of` gives for each of them, so many at a time. */
export function* eachOf<A, B>(all: readonly A[], many: number, of: (one: A) => readonly B[]): Generator<void, B[]> {
  const out: B[] = [];
  for (let i = 0; i < all.length; i++) {
    for (const one of of(all[i])) out.push(one);
    if (i % many === many - 1) yield;
  }
  return out;
}

/** The lines that have a word of which `is` holds, by the index: the notes and posts first, then the chats. */
export function* linesByWord(found: Entry[], is: (stem: string) => boolean): Generator<void, Entry[]> {
  const out: Entry[] = [];
  for (const chats of [false, true]) {
    const stems: string[] = [];
    let n = 0;
    for (const stem of wordsIn(found, chats)) {
      if (is(stem)) stems.push(stem);
      if (++n % 1000 === 0) yield;
    }
    for (const line of linesWith(found, stems, chats)) out.push(line);
    yield;
  }
  return out;
}
