// Dates and numbers the way the page writes them: "Mar 14, 2019", "Aug 13–21, 2021", "12,500".
// The same rules as toolkit/selfkeeper/selfkeeper.py (when, span), so the phone and the page read alike.

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
export const SHORT = MONTH_NAMES.map((name) => name.slice(0, 3));

const DAY_MS = 86_400_000;

/** Days since Jan 1, 1970 for "YYYY-MM-DD". */
export function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

export function dayFromNumber(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  return dayFromNumber(dayNumber(day) + n);
}

/** The day a moment fell on, by this phone's clock. */
let byPhone = false;
/** From now on a time that names no zone of mine ("Z", or a number of seconds) is on the day this phone's clock had then: what I
 * wrote at nine in the evening in New York is not tomorrow's. Until then, and in the made-up life, it is London's day. */
export function daysByPhone(on = true): void {
  byPhone = on;
}
export const phoneSaysDay = (): boolean => byPhone;
/** The day of a moment, on that clock; null for none that a calendar has. */
export function dayOfMoment(ms: number): string | null {
  const at = new Date(ms);
  const year = byPhone ? at.getFullYear() : at.getUTCFullYear();
  if (!(year >= 1 && year <= 9999)) return null; // no moment at all, too
  const [month, day] = byPhone ? [at.getMonth(), at.getDate()] : [at.getUTCMonth(), at.getUTCDate()];
  return `${String(year).padStart(4, '0')}-${pad(month + 1)}-${pad(day)}`;
}

/** The day of a moment at a place by its longitude: the phone's own, unless the sun there is hours away from its clock. A morning in
 * Tokyo is not the evening before, though the phone lives in New York. */
export function dayOfMomentAt(ms: number, lon: number | null): string | null {
  const here = -new Date(ms).getTimezoneOffset() / 60;
  const there = Math.round((lon ?? 0) / 15);
  if (!byPhone || lon === null || Number.isNaN(here) || Math.abs(here - there) <= 3) return dayOfMoment(ms);
  const at = new Date(ms + there * 3600000);
  return `${String(at.getUTCFullYear()).padStart(4, '0')}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`;
}

export function localDay(ms: number): string {
  const t = new Date(ms);
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

export function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** The first day a camera's or phone's unset clock shows: not a real date for a photo. */
export const CLOCK_DEFAULTS = new Set(['1970-01-01', '1980-01-01', '2000-01-01']);

/** The day if it can be a photo's date (selfkeeper.py: real_day, then stored_day). */
export function photoDay(day: string | null | undefined, thisYear = new Date().getFullYear()): string | null {
  const match = /^(\d{4})-(\d\d)-(\d\d)$/.exec(day ?? '');
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (y < 1900 || y > thisYear + 1 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return CLOCK_DEFAULTS.has(day as string) ? null : (day as string);
}

/** The day in a picture's own date ("2009:07:14 18:30:05", the way cameras write it), or null when it has none. */
export function pictureDay(date: unknown): string | null {
  const match = /^(\d{4}):(\d\d):(\d\d)/.exec(typeof date === 'string' ? date : '');
  return match ? photoDay(`${match[1]}-${match[2]}-${match[3]}`) : null;
}

/** "Mar 14, 2019", "Mar 2019" or "2019". */
export function when(day: string): string {
  const parts = day.split('-');
  if (parts.length === 3) return `${SHORT[Number(parts[1]) - 1]} ${Number(parts[2])}, ${parts[0]}`;
  if (parts.length === 2) return `${SHORT[Number(parts[1]) - 1]} ${parts[0]}`;
  return day;
}

/** "Aug 13–21, 2021", "Aug 28 – Sep 3, 2021", "Dec 30, 2021 – Jan 2, 2022", or one day. */
export function span(start: string, end: string): string {
  if (start === end) return when(start);
  const [ay, am, ad] = start.split('-').map(Number);
  const [by, bm, bd] = end.split('-').map(Number);
  if (ay !== by) return `${when(start)} – ${when(end)}`;
  if (am !== bm) return `${SHORT[am - 1]} ${ad} – ${SHORT[bm - 1]} ${bd}, ${ay}`;
  return `${SHORT[am - 1]} ${ad}–${bd}, ${ay}`;
}

/** The same month in many years: "Januarys", "Marches". */
export const monthsNamed = (name: string): string => (name === 'March' ? 'Marches' : `${name}s`);

/** "August 2021" for "2021-08". */
export function monthTitle(month: string): string {
  return `${MONTH_NAMES[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

/** 12500 → "12,500". */
export function thousands(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Python's f"{x:,.0f}": an exact half rounds to even, so 8.5 hours is "8" and 9.5 is "10". */
export function whole(x: number): string {
  const doubled = x * 2;
  return thousands(Number.isInteger(doubled) && Math.abs(doubled) % 2 === 1 ? 2 * Math.round(x / 2) : Math.round(x));
}

/** "1 photo", "12 photos", "1,204 photos". */
export function count(n: number, word: string, many = `${word}s`): string {
  return `${thousands(n)} ${n === 1 ? word : many}`;
}

/** ["a"] → "a", ["a", "b", "c"] → "a, b and c". */
export function joined(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** A date someone typed for a note: "2021", "2021-03" or "2021-03-14", checked. */
export function noteDate(year: string, month: string, day: string): string | null {
  const y = year.trim();
  if (!/^\d{4}$/.test(y) || Number(y) < 1000) return null;
  if (!month) return day.trim() ? null : y;
  const m = Number(month);
  if (!(m >= 1 && m <= 12)) return null;
  const d = day.trim();
  if (!d) return `${y}-${pad(m)}`;
  if (!/^\d{1,2}$/.test(d)) return null;
  const full = `${y}-${pad(m)}-${pad(Number(d))}`;
  return dayFromNumber(dayNumber(full)) === full ? full : null; // Feb 30 isn't a day
}
