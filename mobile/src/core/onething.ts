// One thing for today, on Me: a single card with something small I could do, from what waits for a word from me, a plan
// with no day yet, or a chore that has been waiting. The three pages work out their own; here one of them is chosen, a
// different one each day, and "Show me something else" goes to the next.
//
// Phone-only.

/** `to` is the page it opens, `params` what that page needs. */
export type OneThing = { key: string; title: string; detail: string; button: string; to: string; params?: Record<string, string> };

/** The one to show: another each day, and the next with each `skipped`. Null when nothing waits. */
export function todaysThing(things: OneThing[], today: string, skipped = 0): OneThing | null {
  if (!things.length) return null;
  const day = Math.round(Date.parse(`${today}T00:00:00Z`) / 86_400_000);
  return things[(((day + skipped) % things.length) + things.length) % things.length];
}
