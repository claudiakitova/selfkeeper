// A note of my own while I write it: the words I typed are kept as a draft until I save or clear them, so leaving the
// screen never loses them. One draft for a new note and one for each note I change, kept by the app (data/store.ts)
// under "note-drafts". Pure: the screen (app/note.tsx) loads and saves them.

import { monthTitle } from './dates.ts';

export type NoteDraft = { year: string; month: string; day: string; title: string; text: string };
export type NoteDrafts = Record<string, NoteDraft>;

/** The draft's place: the note's id when I change one, "new" for a new note. */
export const draftKey = (id?: string | null) => (id ? `note:${id}` : 'new');

/** Whether there are words worth keeping: a date alone isn't a draft. */
export const hasWords = (draft: Pick<NoteDraft, 'title' | 'text'>) => Boolean(draft.title.trim() || draft.text.trim());

/**
 * The drafts after one changes: kept when it has words and differs from what the note already says (`saved`), dropped
 * otherwise, so a note I only opened and left doesn't leave a draft behind.
 */
export function withDraft(drafts: NoteDrafts, key: string, draft: NoteDraft, saved?: NoteDraft): NoteDrafts {
  const same = saved && (Object.keys(draft) as (keyof NoteDraft)[]).every((k) => draft[k].trim() === saved[k].trim());
  const { [key]: _, ...rest } = drafts;
  return hasWords(draft) && !same ? { ...rest, [key]: draft } : rest;
}

/** The drafts without one: after Save or Clear. */
export function withoutDraft(drafts: NoteDrafts, key: string): NoteDrafts {
  const { [key]: _, ...rest } = drafts;
  return rest;
}

/** The first year a note can be about: my family's past reaches back before me, a slip of a finger goes further. */
const FIRST_YEAR = '1700';

/** What's wrong with the date, in a sentence, or null when it's fine. `ok` is whether noteDate made a date of it. With
 * `today`: a day to come is a plan and is fine up to the end of next year, no further; and a year before 1700 is a slip. */
export function dateProblem(year: string, month: string, day: string, ok: boolean, today = ''): string | null {
  if (ok) {
    const y = year.trim();
    if (y < FIRST_YEAR) return `That is before ${FIRST_YEAR}. Check the year.`;
    const last = today ? String(Number(today.slice(0, 4)) + 1) : '';
    if (last && y > last) return `That is too far ahead. A plan can be up to the end of ${last}.`;
    return null;
  }
  if (!/^\d{4}$/.test(year.trim())) return 'Write the year with four digits, like 2019.';
  if (day.trim() && !month) return 'Pick the month for that day too.';
  return 'That day isn’t in that month. Check the year, month and day.';
}

/** The screen's words for a note with this date: one for a day still to come is a plan (moments.ts: plans). A `birthday`
 * has its own, whatever its day (writedown.ts: birthdayNote). */
export function noteWords(date: string | null, today: string, birthday = false) {
  if (birthday) {
    return {
      screen: 'A birthday',
      about: 'Once I save it, Ask knows it, and Today shows it when the day is near.',
      what: 'Whose birthday',
      like: 'Like: Leo',
      missing: 'Write whose birthday it is, just the name, like: Leo.',
      saved: (where: string) => `It is a note of mine in ${where}.`,
    };
  }
  return date && date > today
    ? {
        screen: 'A plan of my own',
        about: 'What I plan, in my words. When the day is near, Today shows it.',
        what: 'What I plan',
        like: 'A few words, like: Dinner with Leo',
        missing: 'Write what I plan, in a few words.',
        saved: (where: string) => `My plan is in ${where}.`,
      }
    : {
        screen: 'A note of my own',
        about: 'What happened, in my words: a move, a job, a person, a birth, a loss. My notes come first in each month.',
        what: 'What happened',
        like: 'A few words, like: Met Leo',
        missing: 'Write what happened, in a few words.',
        saved: (where: string) => `My note is in ${where}.`,
      };
}

/** The year a birthday's note is from, which nobody is asked for: this one, or the last with a February 29. */
export function birthdayYear(month: string, day: string, today: string): string {
  const year = Number(today.slice(0, 4));
  return String(Number(month) === 2 && Number(day) === 29 ? year - (year % 4) : year);
}
/** What a birthday still needs: Ask and Today know it by its day and month, whatever the year. */
export const birthdayProblem = (month: string, day: string): string => (month && day.trim() ? 'That day isn’t in that month.' : 'A birthday needs its day and its month.');

/** A note begun from a question of mine (writedown.ts: noteFor) that holds nothing but the question: saved like that,
 * Ask would only say my question back to me. */
export const onlyAsks = (question: string | null, title: string, text: string): boolean => question !== null && title.trim() === question && !text.trim();
export const NEEDS_ANSWER = 'This is only the question. My answer goes under it.';

/** Where a saved note now is, in words: its month ("April 2024") for a day or a month, else its year ("2019"). */
export function savedWhere(date: string): string {
  return date.length >= 7 ? monthTitle(date.slice(0, 7)) : date;
}

type DateParts = Pick<NoteDraft, 'year' | 'month' | 'day'>;

/** The date a note starts with: the day, month or year it was opened for, or today when it was opened for none. With
 * `unknown`, none at all: the date is what I was asked (writedown.ts: asksWhen). */
export function startDate(given: string, today: string, unknown = false): DateParts {
  if (unknown) return { year: '', month: '', day: '' };
  const date = given || today;
  return {
    year: date.slice(0, 4),
    month: date.length >= 7 ? String(Number(date.slice(5, 7))) : '',
    day: date.length === 10 ? String(Number(date.slice(8, 10))) : '',
  };
}

/**
 * The date after I change one part of it. Today's date is only where a new note starts (`start`; null when the date is
 * one I or the page chose): when I type another year, today's month and day go, and when I pick another month, today's
 * day goes, so "1995" never becomes December 22, 1995 without my saying so. Typing today's year again brings them back.
 */
export function changedDate(now: DateParts, part: Partial<DateParts>, start: DateParts | null): DateParts {
  const next = { ...now, ...part };
  if (!start) return next;
  if (part.year !== undefined && part.year.length === 4) {
    if (part.year !== start.year && now.month === start.month && now.day === start.day) return { ...next, month: '', day: '' };
    if (part.year === start.year && !now.month && !now.day) return { ...start };
  }
  if (part.month !== undefined && part.month !== start.month && now.day === start.day) return { ...next, day: '' };
  return next;
}
