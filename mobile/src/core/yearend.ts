// Around New Year: the year that is ending, told in its own line, beside the one that is coming. Today shows it from
// Dec 30 to Jan 10, and from Dec 27 to Jan 3 the first question under "Ask myself" is about it. Nothing when it could hurt: a time in that year
// I handle with care, someone who died in it, someone marked gone when I didn't say when, or a line I wrote for myself
// that year that says somebody hurt me. Phone-only.

import { leadOf, yearCover, type PhotoOf } from './story.ts';
import type { Life } from './life.ts';
import { saidUnder, type Mine } from './mine.ts';
import { diedLately, hurtIn } from './over.ts';
import { notByItself } from './people.ts';
import type { FileLife } from './readers.ts';

/** The year on everyone's mind: from Dec 27 the one that ends, until Jan 3 the one that has ended. Null on other days. */
export function endingYear(today: string): string | null {
  const day = today.slice(5);
  return day >= '12-27' ? today.slice(0, 4) : day <= '01-03' ? String(Number(today.slice(0, 4)) - 1) : null;
}

/** Whether a year can come up by itself. */
export function kindYear(mine: Mine, year: string): boolean {
  if (saidUnder(mine, 'care:').some(([time]) => time.startsWith(year))) return false;
  return !saidUnder(mine, 'person:').some(([id, words]) => {
    if (!id.endsWith(':gone')) return false;
    const said = words.match(/(?<!\d)(?:19|20)\d{2}(?!\d)/g);
    return !said || said.includes(year);
  });
}

const MONTHS = 3; // with something of mine in them
const QUARTERS = ['12-31', '09-30', '06-30', '03-31'];
/** Whether someone died in that year by a line of mine, also when I marked nobody. */
export const deathIn = (life: Life, files: Pick<FileLife, 'replies' | 'said'>, mine: Mine, year: string): boolean => QUARTERS.some((end) => diedLately({ life, files, mine, today: `${year}-${end}` }));
export type YearEnd = { year: string; next: string; line: string; photoId: string | null };

/** The card on Today from Dec 30 to Jan 10, or null. Its line names nobody I keep out of Today and no group. */
export function yearEnd(life: Life, files: Pick<FileLife, 'replies' | 'said'>, mine: Mine, today: string, photoOf: PhotoOf): YearEnd | null {
  const day = today.slice(5);
  const key = day >= '12-30' ? today.slice(0, 4) : day <= '01-10' ? String(Number(today.slice(0, 4)) - 1) : null;
  const year = key ? life.years.find((one) => one.year === key) : undefined;
  // a few days of January, when my copies end there, aren't my year
  if (!key || !year || year.months.filter(({ talk, music, photos, trips }) => talk.length || music.length || photos || trips.length).length < MONTHS || !kindYear(mine, key)) return null;
  if (deathIn(life, files, mine, key)) return null;
  const hurt = hurtIn(life, files, mine, key);
  if (hurt === 'written') return null;
  // told to a friend, it may be of anybody I write with: then the card names no one
  const months = year.months.map((month) => ({ ...month, talk: hurt ? [] : month.talk.filter(([name]) => !name.endsWith(' (group)') && !name.startsWith('an unknown ') && !notByItself(mine, name)) }));
  const line = leadOf(months, life.homes);
  // one sentence ("At home in Berlin.") isn't a year
  if (line.split(/(?<=\.)\s+(?=\p{Lu})/u).length < 2) return null;
  return { year: key, next: String(Number(key) + 1), line, photoId: yearCover(year, life.months, photoOf) };
}
