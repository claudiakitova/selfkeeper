// The years and months I handle with care, for things that have two days: a message someone wrote me and my answer, which
// can come the next day. One of the two in a time in care is enough: the talk stays out wherever that time stays out. This
// is the only place that says so; every filter asks it (memories, Something good, Ask, a person's page, a trip, drafts).

import { addDays } from './dates.ts';

/** An exchange, or a line made of one, with the days it tells: `day` is the one it is kept under. `wrote`: the day they
 * wrote when I answered on `day`, null when the file doesn't tell. `replied`: the day I answered when `day` is theirs.
 * `answered`: only the day of my answer is known. Anything with one day has none of these. */
export type Dated = { day: string; wrote?: string | null; replied?: string; answered?: true };

/** Every day an exchange may be from. When it isn't known on which day they wrote, that can be the day before my answer. */
export function daysOf({ day, wrote, replied, answered }: Dated): string[] {
  const days = [day];
  if (replied) days.push(replied);
  if (wrote) days.push(wrote);
  else if ((wrote === null || answered) && day.length === 10) days.push(addDays(day, -1));
  return days;
}

/** Whether any day of it is in a time in care. `cared` says it of one day: inCare(mine, day), or caredBy(marks). */
export const touchesCare = (cared: (day: string) => boolean, one: Dated): boolean => daysOf(one).some(cared);

/** The care marks a day, month or year falls in: its month's and its year's ("2021-03" and "2021"). */
export function careOfDay(care: ReadonlySet<string>, day: string): string[] {
  const out: string[] = [];
  if (day.length >= 7 && care.has(day.slice(0, 7))) out.push(day.slice(0, 7));
  if (care.has(day.slice(0, 4))) out.push(day.slice(0, 4));
  return out;
}

/** The same question for one day, from my marks as Ask reads them (ask.ts: Marks). */
export const caredBy = ({ care }: { care: ReadonlySet<string> }) => (day: string): boolean => care.size > 0 && careOfDay(care, day).length > 0;
