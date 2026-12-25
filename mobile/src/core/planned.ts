// Plans among my notes. A note for a day to come is a plan, and on that day it still is one: "The exhibition with Mom, today". So is a
// month's, until the month is over. But "First snow", written down today, is no plan: a note for today counts only when it was kept
// before today.
//
// Some plans the app writes down for me with one tap: "Mom said yes" (noday.ts), "Pick it up again" (quiet.ts), the month of a trip
// (wanted.ts). When their time is over nobody knows whether it happened, so they are no part of my story. Me asks once, on the first
// day I see it: yes makes an ordinary note of it, no takes it out.
//
// Phone-only.

import { inCare } from './chapters.ts';
import { addDays, dayNumber, localDay, MONTH_NAMES } from './dates.ts';
import type { Note } from './life.ts';
import { mineKey, said, type Mine } from './mine.ts';

type Dated = Pick<Note, 'id' | 'date'>;
/** A plan one of the pages wrote. */
export const byPage = ({ id }: Pick<Note, 'id'>): boolean => /^(?:noday-|place-|theme:)/u.test(id);

/** Which plan with no day yet (noday.ts) a note gave a day to, or null. */
export const noDayId = ({ id }: Pick<Note, 'id'>): string | null => (id.startsWith('noday-') ? id.slice('noday-'.length) : null);

const SINCE = Date.UTC(2025, 0, 1);
const UNTIL = Date.UTC(2050, 0, 1);
/** The day a note of mine was first kept: its id begins with that moment (ui/LifeContext.tsx: newId). Null for any other id. */
export function keptOn(id: string): string | null {
  const ms = /^[0-9a-z]{9,14}$/u.test(id) ? Number.parseInt(id.slice(0, 8), 36) : 0;
  return ms > SINCE && ms < UNTIL ? localDay(ms) : null;
}

/** Whether a note is a plan. One for "2027" is, until that year begins. */
export function toCome(note: Dated, today: string): boolean {
  if (note.date > today) return true;
  const now = today.slice(0, note.date.length);
  if (note.date.length < 7 || note.date !== now) return false;
  return byPage(note) || (keptOn(note.id) ?? now).slice(0, now.length) < now;
}

const isOver = (note: Dated, today: string): boolean => byPage(note) && note.date < today.slice(0, note.date.length);
/** My notes without the plans of these pages whose time is over. The same list when there are none. */
export const lived = (notes: Note[], today: string): Note[] => (notes.some((note) => isOver(note, today)) ? notes.filter((note) => !isOver(note, today)) : notes);

const ASKED_WITHIN = 14; // days after it
const lastDay = (date: string): string => (date.length === 10 ? date : addDays(`${addDays(`${date}-01`, 31).slice(0, 7)}-01`, -1));
export const askedKey = (note: Pick<Note, 'id'>): string => mineKey.part('planned', note.id, 'asked');

/** The plan Me asks about today, the latest first, or null. `may`: whether its words may come up. */
export function didItHappen(notes: readonly Note[], mine: Mine, today: string, may: (words: string) => boolean): Note | null {
  const all = notes.filter((note) => {
    if (!isOver(note, today) || dayNumber(today) - dayNumber(lastDay(note.date)) > ASKED_WITHIN) return false;
    const asked = said(mine, askedKey(note));
    return (asked === null || asked === today) && !inCare(mine, note.date) && may(note.title);
  });
  return all.sort((a, b) => (a.date > b.date ? -1 : 1))[0] ?? null;
}

/** "Planned for yesterday", "Planned for February". */
export function plannedFor({ date }: Pick<Note, 'date'>, today: string): string {
  if (date.length < 10) return `Planned for ${MONTH_NAMES[Number(date.slice(5, 7)) - 1]}`;
  return `Planned for ${date === addDays(today, -1) ? 'yesterday' : `${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}`}`;
}
