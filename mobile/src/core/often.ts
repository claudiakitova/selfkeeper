// How often something came true, counted in my own past: "Of 9 things I was worried about, 6 went better than I wrote." One rule for
// every page that says such a thing: a count shows only once there are enough cases for it to mean something, and before
// that the cases themselves show, without a count. It is a count of what happened, never a chance next to a name.
//
// Phone-only.

/** Fewer cases than this and nothing is counted. */
export const ENOUGH = 8;

/** `yes` of `all` cases. */
export type Often = { yes: number; all: number };

/** The count, or null while there are too few cases (or it makes no sense). */
export function often(yes: number, all: number): Often | null {
  return all >= ENOUGH && yes >= 0 && yes <= all ? { yes, all } : null;
}

/** A count drawn as dots, at most `most` of them, in the same proportion: 40 of 60 is 13 of 20. Never all of them full, or
 * all empty, when that isn't so. */
export function dotsOf({ yes, all }: Often, most = 20): Often {
  if (all <= most) return { yes, all };
  const full = Math.round((yes / all) * most);
  return { yes: yes === 0 ? 0 : yes === all ? most : Math.min(most - 1, Math.max(1, full)), all: most };
}
