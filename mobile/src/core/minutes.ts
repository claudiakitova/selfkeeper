// The time of a message, beside its day. A reply is a row [day, person, their words, mine] and a message by itself [day, chat, who, words]
// (readers.ts, said.ts), and everything that reads a row takes it as that, so the minute stands beside the row and never in it: nothing
// shows a time that nobody asked for (whattime.ts is the one that says it). In a file it is two lists of their own, "reply_times" and
// "said_times", in the order of the rows: an app from before passes over them, and a file from before has none.
// toolkit/selfkeeper/selfkeeper.py writes the same (minutes).
//
// Minutes are counted from midnight on the clock the row's day is told by: 1172 is 7:32 PM.

import { phoneSaysDay } from './dates.ts';

type Row = readonly unknown[] | object;
export type Minute = number | null | undefined;

const wrote = new WeakMap<Row, number>(); // a reply → when they wrote; a message by itself → when it was written
const answered = new WeakMap<Row, number>(); // a reply → when I answered

/** Keeps when a row was written, and for a reply when I answered. A burst of messages has the time it began. */
export function timed<T extends Row>(row: T, at: Minute, mine?: Minute): T {
  if (typeof at === 'number') wrote.set(row, at);
  if (typeof mine === 'number') answered.set(row, mine);
  return row;
}
export const wroteAt = (row: Row): number | null => wrote.get(row) ?? null;
export const answeredAt = (row: Row): number | null => answered.get(row) ?? null;
/** The same row made anew (another name, a day more), with the times it had. */
export const asTimed = <T extends Row>(from: Row, to: T): T => (from === to ? to : timed(to, wrote.get(from), answered.get(from)));

/** The minute of a moment, on the clock its day is told by (dates.ts: dayOfMoment). */
export function minuteOfMoment(ms: number): number | null {
  const at = new Date(ms);
  const minute = phoneSaysDay() ? at.getHours() * 60 + at.getMinutes() : at.getUTCHours() * 60 + at.getUTCMinutes();
  return Number.isNaN(minute) ? null : minute;
}

type Rows = { replies: readonly Row[]; said: readonly Row[] };

/** What a file has of the times: for each reply when they wrote and when I answered, one after the other, and one for each message by
 * itself; null where only the day is known. Nothing at all when no time is. */
export function timesToJson({ replies, said }: Rows): { reply_times?: Minute[]; said_times?: Minute[] } {
  const both = replies.flatMap((row) => [wroteAt(row), answeredAt(row)]);
  const alone = said.map(wroteAt);
  const any = (list: Minute[]) => list.some((at) => at !== null);
  return { ...(any(both) ? { reply_times: both } : {}), ...(any(alone) ? { said_times: alone } : {}) };
}

const isMinute = (at: unknown): at is number => Number.isInteger(at) && (at as number) >= 0 && (at as number) < 1440;

/** Reads them back beside the rows. A list of another length belongs to other rows, and then no time is better than a wrong one. */
export function timesFromJson(data: { reply_times?: unknown; said_times?: unknown }, { replies, said }: Rows): void {
  const [both, alone] = [data.reply_times, data.said_times];
  const minute = (at: unknown) => (isMinute(at) ? at : null);
  if (Array.isArray(both) && both.length === replies.length * 2) replies.forEach((row, n) => timed(row, minute(both[2 * n]), minute(both[2 * n + 1])));
  if (Array.isArray(alone) && alone.length === said.length) said.forEach((row, n) => timed(row, minute(alone[n])));
}
