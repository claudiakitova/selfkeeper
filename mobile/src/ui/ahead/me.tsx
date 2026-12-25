// On Me, under the notebook: one thing for today, what is ahead of me, and what is on my list. `quiet` is a day that belongs to
// someone I marked gone, or not known yet (core/me.ts: meToday): then nothing shows.

export function AheadOfMe({ quiet }: { quiet: boolean }) {
  if (quiet) return null;
  return null;
}
