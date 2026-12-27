// One thing for today, on Me: a single card with something small I could do, from what waits for a word from me, a plan
// with no day yet, or a chore that has been waiting. The three pages work out their own; here one of them is chosen, a
// different one each day, and "Show me something else" goes to the next.
//
// Phone-only.

import type { KindOfMine } from './mine.ts';

/** What "Hide this" writes down (mineKey.part, "yes"), and what the card says then. */
export type Hide = { kind: KindOfMine; id: string; part: string; /** what is written there, when it isn't "yes" */ value?: string; title: string; detail: string; /** what is written with it: a reminder's own words, so it stays a reminder */ with?: [part: string, words: string | null][] };
/** `to` is the page it opens, `params` what that page needs. */
export type OneThing = { key: string; title: string; detail: string; button: string; to: string; params?: Record<string, string>; /** what I put off until today: it comes before the others */ first?: true; /** how it is hidden for good */ hide?: Hide };

/** The one to show: another each day, and the next with each `skipped`. Null when nothing waits. */
export function todaysThing(things: OneThing[], today: string, skipped = 0): OneThing | null {
  if (!things.length) return null;
  const rest = things.filter(({ first }) => !first);
  const from = rest.length ? turnOf(today) % rest.length : 0;
  const order = [...things.filter(({ first }) => first), ...rest.slice(from), ...rest.slice(0, from)];
  return order[((skipped % order.length) + order.length) % order.length];
}

/** The number of a day: with it everything here takes its turn. */
export const turnOf = (today: string): number => Math.round(Date.parse(`${today}T00:00:00Z`) / 86_400_000);
