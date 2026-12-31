// The days a repeating event of a calendar file comes on: "every Tuesday", "the last Friday of the month", "every two weeks until June"
// (RRULE in RFC 5545). A rule with a part this doesn't know gives nothing, and the event stands on its first day alone.
//
// The same in toolkit/selfkeeper/repeats.py.

const DAY_MS = 86400000;
const MOST = 12000; // a day in thirty years
const WEEKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const KNOWN = new Set(['FREQ', 'INTERVAL', 'COUNT', 'UNTIL', 'BYDAY', 'BYMONTHDAY', 'BYMONTH', 'BYSETPOS', 'WKST']);

const number = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / DAY_MS;
const dayAt = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10);
const weekday = (n: number) => (((n + 3) % 7) + 7) % 7; // Monday is 0: January 1, 1970, was a Thursday
const integers = (value: string | undefined): number[] | null => (value === undefined ? [] : /^[+-]?\d+(?:,[+-]?\d+)*$/.test(value) ? value.split(',').map(Number) : null);

/**
 * Every day after `start` that the rule names, up to `last`. `until` is the end the rule itself gives, on the event's own clock: the
 * day, and the time when it has one. `time` is the event's ("" when it takes the whole day). COUNT counts the first day too.
 */
export function repeatDays(rule: string, start: string, time: string, last: string, until: [day: string, time: string] | null): string[] {
  const parts = new Map(rule.trim().toUpperCase().split(';').filter(Boolean).map((part) => [part.slice(0, part.indexOf('=')), part.slice(part.indexOf('=') + 1)] as [string, string]));
  if ([...parts.keys()].some((key) => !KNOWN.has(key))) return [];
  const often = parts.get('FREQ') ?? '';
  const step = Number(parts.get('INTERVAL') ?? 1);
  const count = Number(parts.get('COUNT') ?? Infinity);
  const [monthDays, months, places] = [integers(parts.get('BYMONTHDAY')), integers(parts.get('BYMONTH')), integers(parts.get('BYSETPOS'))];
  const on = parts.get('BYDAY')?.split(',').map((one) => /^([+-]?\d+)?(MO|TU|WE|TH|FR|SA|SU)$/.exec(one)) ?? [];
  if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(often) || !(step >= 1) || !(count >= 1) || !monthDays || !months || !places || on.some((one) => !one)) return [];
  const byDay = on.map((one) => [Number(one![1] ?? 0), WEEKDAYS.indexOf(one![2])] as [nth: number, day: number]);
  if (byDay.some(([nth]) => nth) && (often === 'DAILY' || often === 'WEEKLY')) return [];
  if (often === 'YEARLY' && byDay.length && !months.length) return []; // the 20th Monday of a year
  const first = number(start);
  const end = Math.min(number(last), until ? number(until[0]) - (until[1] && time && time > until[1] ? 1 : 0) : Infinity);
  const [year, month, date] = [Number(start.slice(0, 4)), Number(start.slice(5, 7)) - 1, Number(start.slice(8, 10))];
  const week = first - ((weekday(first) - Math.max(0, WEEKDAYS.indexOf(parts.get('WKST') ?? 'MO')) + 7) % 7);

  /** The days of a month that the rule names. */
  const inMonth = (y: number, m: number): number[] => {
    const from = Date.UTC(y, m, 1) / DAY_MS;
    const long = Date.UTC(y, m + 1, 1) / DAY_MS - from;
    const all = Array.from({ length: long }, (_, n) => n + 1);
    const wanted = monthDays.length || !byDay.length ? (monthDays.length ? monthDays.map((n) => (n < 0 ? long + 1 + n : n)) : [date]) : null;
    return all.filter((n) => {
      if (wanted && !wanted.includes(n)) return false;
      if (!byDay.length) return true;
      const its = weekday(from + n - 1);
      return byDay.some(([nth, day]) => day === its && (!nth || (nth > 0 ? Math.ceil(n / 7) === nth : Math.ceil((long - n + 1) / 7) === -nth)));
    }).map((n) => from + n - 1);
  };
  const monthOf = (n: number) => Number(dayAt(n).slice(5, 7));
  const period = (k: number): [from: number, days: number[]] => {
    if (often === 'DAILY') {
      const n = first + k * step;
      const day = dayAt(n);
      const long = Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)), 0) / DAY_MS - n + Number(day.slice(8, 10)); // how many days its month has
      const its = Number(day.slice(8, 10));
      return [n, (!byDay.length || byDay.some(([, one]) => one === weekday(n))) && (!monthDays.length || monthDays.some((one) => (one < 0 ? long + 1 + one : one) === its)) ? [n] : []];
    }
    if (often === 'WEEKLY') {
      const from = week + 7 * k * step;
      const its = byDay.length ? byDay.map(([, day]) => day) : [weekday(first)];
      return [from, Array.from({ length: 7 }, (_, n) => from + n).filter((n) => its.includes(weekday(n)))];
    }
    if (often === 'MONTHLY') {
      const at = year * 12 + month + k * step;
      return [Date.UTC(Math.floor(at / 12), at % 12, 1) / DAY_MS, inMonth(Math.floor(at / 12), at % 12)];
    }
    const y = year + k * step;
    return [Date.UTC(y, 0, 1) / DAY_MS, (months.length ? [...months].sort((a, b) => a - b).filter((m) => m >= 1 && m <= 12) : monthDays.length ? Array.from({ length: 12 }, (_, n) => n + 1) : [month + 1]).flatMap((m) => inMonth(y, m - 1))];
  };

  const out: string[] = [];
  let told = 1; // the first day
  for (let k = 0; k < MOST; k++) {
    const [from, days] = period(k);
    if (from > end) break;
    let its = often === 'YEARLY' || !months.length ? days : days.filter((n) => months.includes(monthOf(n)));
    if (places.length) its = its.filter((_, n) => places.includes(n + 1) || places.includes(n - its.length));
    for (const n of its) {
      if (n <= first) continue;
      if (n > end || told >= count || out.length >= MOST) return out;
      out.push(dayAt(n));
      told += 1;
    }
  }
  return out;
}
