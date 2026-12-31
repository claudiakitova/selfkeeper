// The day in whatever way a service writes it: "2024-05-03T10:00:00Z", "May 3, 2024", "3 мая 2024", "Fri May 03 10:00:00 +0000 2024",
// "20240503", 1714730400. Only for files no reader knows (anyfile.ts): the readers of known services know how theirs are written.
// "05/03/2024" can be March or May. A column or a page is asked as a whole: one 25 among its first numbers settles it for all of them,
// and when nothing does, it is read the way this phone writes dates and the page offers to swap the two.
//
// Phone-only.

import { dayOfMoment } from './dates.ts';

const pad = (n: number): string => String(n).padStart(2, '0');

/** The months in the languages services write in most: English, German, French, Spanish, Italian, Portuguese, Dutch, Russian. */
const MONTHS = [
  'january januar jänner janvier enero gennaio janeiro januari январь января', 'february februar février fevrier febrero febbraio fevereiro februari февраль февраля', 'march märz maerz mars marzo março maart mrt март марта',
  'april avril abril aprile апрель апреля', 'may mai mayo maggio maio mei май мая', 'june juni juin junio giugno junho июнь июня', 'july juli juillet julio luglio julho июль июля', 'august août aout agosto augustus август августа',
  'september septembre septiembre settembre setembro сентябрь сентября', 'october oktober octobre octubre ottobre outubro октябрь октября', 'november novembre noviembre novembro ноябрь ноября', 'december dezember décembre decembre diciembre dicembre dezembro декабрь декабря',
].map((names) => names.split(' '));

/** 5 for "May", "mayo" and "мая", also cut short: "Sept", "дек". 0 for any other word: "Maybe". */
function monthOf(word: string): number {
  const low = word.toLowerCase();
  return low.length < 3 ? 0 : MONTHS.findIndex((names) => names.some((name) => name.startsWith(low))) + 1;
}

const FIRST_YEAR = 1900;
/** What a program writes when it has no day: where its clock starts. */
const NO_DAY = new Set(['1970-01-01', '1969-12-31', '1900-01-01', '1904-01-01', '1980-01-01']);
/** "01/15/27" in 2026 is a day soon to come, such as the end of a card, and none of 1927. */
const SOON = 20;
function real(year: number, month: number, day: number, last: number): string | null {
  if (year < FIRST_YEAR || year > last || month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return null;
  const found = `${year}-${pad(month)}-${pad(day)}`;
  return NO_DAY.has(found) ? null : found;
}

/** A day found at the start of some words, where it ends in them, and, when it is written in numbers only, the two that can be day or month. */
export type DayFound = { day: string; end: number; two: [number, number] | null };

const WEEKDAY = /^(?:mon|tue|wed|thu|fri|sat|sun|mo|di|mi|do|fr|sa|so|lun|mar|mié|jue|vie|sáb|dom|пн|вт|ср|чт|пт|сб|вс|понедельник|вторник|среда|четверг|пятница|суббота|воскресенье)[\p{L}]{0,7}\.?,? +(?=[\p{L}\d])/iu;
const YMD = /^(\d{4})([-./]|[年년] ?)(\d{1,2})(?:[-./]|[月월] ?)(\d{1,2})[日일]?(?!\d)/u;
const PLAIN = /^((?:19|20)\d\d)([01]\d)([0-3]\d)(?=$|[T_ -]\d{4}|[T_ ]|\.[a-z])/u;
const NUMBERS = /^(\d{1,2})([-./])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/u;
const NAMED = /^(\p{L}{3,11})\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})(?!\d)/u;
const DAY_NAMED = /^(\d{1,2})(?:st|nd|rd|th|\.)?[ -](?:de )?(\p{L}{3,11})\.?,?[ -](?:de )?(\d{4})(?!\d)/u;
/** "May 03 10:00:00 +0000 2024": the year comes last */
const YEAR_LAST = /^(\p{L}{3,9}) +(\d{1,2}) \d{1,2}:\d\d(?::\d\d)? (?:[+-]\d{4} |[A-Z]{3,5} )?(\d{4})(?!\d)/u;

/** The day these words begin with. `monthFirst`: how 05/03/2024 is read. `last`: the latest year there can be. */
export function dayAtStart(words: string, monthFirst: boolean, last: number): DayFound | null {
  // "Mar 5, 2024" is a day in March before it is a Tuesday in Spanish
  const weekday = WEEKDAY.exec(words)?.[0].length ?? 0;
  return dayFrom(words, 0, monthFirst, last) ?? (weekday ? dayFrom(words, weekday, monthFirst, last) : null);
}

function dayFrom(words: string, from: number, monthFirst: boolean, last: number): DayFound | null {
  const rest = from ? words.slice(from) : words;
  const found = (hit: RegExpExecArray, day: string | null, two: [number, number] | null = null): DayFound | null => (day ? { day, end: from + hit[0].length, two } : null);
  let hit = YMD.exec(rest);
  if (hit) return found(hit, real(Number(hit[1]), Number(hit[3]), Number(hit[4]), last));
  hit = PLAIN.exec(rest);
  if (hit) return found(hit, real(Number(hit[1]), Number(hit[2]), Number(hit[3]), last));
  hit = NUMBERS.exec(rest);
  if (hit) {
    const [a, b, y] = [Number(hit[1]), Number(hit[3]), Number(hit[4])];
    const year = hit[4].length === 4 ? y : y + (2000 + y > last + SOON ? 1900 : 2000);
    const first = a > 12 ? false : b > 12 ? true : hit[2] === '.' ? false : monthFirst;
    return found(hit, first ? real(year, a, b, last) : real(year, b, a, last), hit[2] === '.' ? null : [a, b]);
  }
  hit = NAMED.exec(rest);
  if (hit && monthOf(hit[1])) return found(hit, real(Number(hit[3]), monthOf(hit[1]), Number(hit[2]), last));
  hit = DAY_NAMED.exec(rest);
  if (hit && monthOf(hit[2])) return found(hit, real(Number(hit[3]), monthOf(hit[2]), Number(hit[1]), last));
  hit = YEAR_LAST.exec(rest);
  if (hit && monthOf(hit[1])) return found(hit, real(Number(hit[3]), monthOf(hit[1]), Number(hit[2]), last));
  return null;
}

const CLOCKED = /^-?\d{9,10}(?:\.\d+)?$|^\d{12,13}(?:\.\d+)?$|^\d{15,16}$/;
const [EARLY, LATE] = [3e8, 3e9]; // seconds: 1979, and far enough that `last` decides
/** The day of a clock number: seconds, thousandths or millionths since 1970. */
export function dayOfClock(value: string, last: number): string | null {
  const wrapped = /^\/Date\((\d+)/.exec(value)?.[1] ?? value;
  if (!CLOCKED.test(wrapped)) return null;
  const n = Number(wrapped);
  const seconds = n > 1e14 ? n / 1e6 : n > 1e11 ? n / 1000 : n;
  if (seconds < EARLY || seconds > LATE) return null;
  const [year, month, day] = (dayOfMoment(seconds * 1000) ?? '0-0-0').split('-').map(Number);
  return real(year, month, day, last);
}

/** How a whole column or page reads its numbers: the ones only one way can explain decide. Null when nothing does. */
export function orderOf(found: readonly DayFound[]): 'month' | 'day' | null {
  let [month, day] = [0, 0];
  for (const { two } of found) {
    if (!two) continue;
    if (two[0] > 12) day += 1;
    else if (two[1] > 12) month += 1;
  }
  return month > day ? 'month' : day > month ? 'day' : null;
}

/** Whether this phone writes May 3 as 5/3. */
export function monthComesFirst(): boolean {
  try {
    const shown = new Date(2024, 10, 25).toLocaleDateString();
    return shown.indexOf('11') < shown.indexOf('25') && !/^2024/.test(shown);
  } catch {
    return true;
  }
}

/** The same day with its day and month changed over, where both can be either. */
export function swapped(day: string): string {
  const [year, month, date] = day.split('-');
  return Number(date) <= 12 ? `${year}-${date}-${month}` : day;
}
