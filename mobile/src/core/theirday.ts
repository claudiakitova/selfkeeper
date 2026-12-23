// The day someone wrote me, beside the day I answered. A reply of mine is kept on the day I answered, and their message
// can be from the day before, so the day they wrote is kept with it when it was another one (readers.ts: Reply). Files
// made before that don't tell: there it is null, and the app says only when I answered.

import { SHORT, when } from './dates.ts';
import type { Replied } from './moments.ts';

/** The day they wrote: absent when it is the day I answered, null when the file doesn't tell. */
export type Wrote = string | null | undefined;

/** One exchange as a key: my answer's day, who, and both sides' words, whether or not the day they wrote is known. */
export const exchange = ([day, person, said, reply]: Replied[number]): string => [day, person, said, reply].join('\u0000');

/** The day beside their words: the day they wrote, with the day I answered (`replied`) when it was another one, or, when
 * the day they wrote isn't known, the day I answered, marked as such. */
export type TheirDay = { day: string; answered?: true; replied?: string };

export function theirDay(day: string, wrote: Wrote): TheirDay {
  if (wrote === null) return { day, answered: true };
  return wrote === undefined ? { day } : { day: wrote, replied: day };
}

/** That day in words: "Aug 16, 2025", or "I answered on Aug 17, 2025". */
export function theirDaySaid({ day, answered }: TheirDay): string {
  return answered ? `I answered on ${when(day)}` : when(day);
}

/** "Aug 16" beside the day `next`, or "Dec 31, 2024" when the year is another one. */
export function shortBeside(day: string, next: string): string {
  return day.slice(0, 4) === next.slice(0, 4) ? `${SHORT[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}` : when(day);
}

/** What goes after "Grandpa wrote" where the day of my answer is shown: " on Aug 16", or nothing when it was the same
 * day or isn't known. */
export function wroteOn(day: string, wrote: Wrote): string {
  return wrote ? ` on ${shortBeside(wrote, day)}` : '';
}
