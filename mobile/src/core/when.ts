// When I watched or read something no file has a date for, as I say it on Date unknown. Kept under
// mineKey.when(kind, title) as "<date>" or "<date>|<my line>"; the date is a year, a month or a day ("2010", "2010-05",
// "2010-05-14"), or two years when I'm not sure ("2010/2012"). Pure: the screen is app/.../undated.tsx, and what I said
// reaches My story through core/own.ts. Phone-only: the toolkit never has what I typed on the phone.

import { SHORT, when } from './dates.ts';

/** `until` is "" unless I gave two years; `line` is my own words about it, or "". */
export type When = { from: string; until: string; line: string };

/** What is kept, read back; null for anything that isn't a date. */
export function readWhen(kept: string | null | undefined): When | null {
  if (!kept) return null;
  const bar = kept.indexOf('|');
  const date = (bar < 0 ? kept : kept.slice(0, bar)).trim();
  const found = /^(\d{4}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?)?)(?:\/(\d{4}))?$/.exec(date);
  if (!found || (found[2] && found[1].length > 4)) return null;
  return { from: found[1], until: found[2] ?? '', line: bar < 0 ? '' : kept.slice(bar + 1).trim() };
}

/** What to keep: "2010", "2010-05|college, with my roommate", "2010/2012". */
export function keptWhen({ from, until, line }: When): string {
  const words = line.trim().replace(/\s+/g, ' ');
  return `${from}${until && until !== from ? `/${until}` : ''}${words ? `|${words}` : ''}`;
}

/** "2010", "May 2010", "around 2010 to 2012". */
export function whenSaid({ from, until }: Pick<When, 'from' | 'until'>): string {
  return until ? `around ${from} to ${until}` : when(from);
}

/** Saying when, while I type it: the year, a second year when I'm not sure, a month if I know it, and my own line. */
export type WhenForm = { from: string; until: string; month: string; line: string };
export const EMPTY_WHEN: WhenForm = { from: '', until: '', month: '', line: '' };

/** The form for what I said before, or an empty one. */
export function whenForm(said: When | null): WhenForm {
  if (!said) return EMPTY_WHEN;
  return { from: said.from.slice(0, 4), until: said.until, month: said.from.length >= 7 ? String(Number(said.from.slice(5, 7))) : '', line: said.line };
}

/** The form as it is kept while I type (one line of text), and back. Nothing typed is kept as "". */
export function whenFormText(form: WhenForm): string {
  return Object.values(form).some((value) => value.trim()) ? JSON.stringify(form) : '';
}
export function whenFormOf(text: string): WhenForm {
  if (!text) return EMPTY_WHEN;
  try {
    const kept: unknown = JSON.parse(text);
    if (!kept || typeof kept !== 'object') return EMPTY_WHEN;
    const out = { ...EMPTY_WHEN };
    for (const key of Object.keys(EMPTY_WHEN) as (keyof WhenForm)[]) {
      const value = (kept as Record<string, unknown>)[key];
      if (typeof value === 'string') out[key] = value;
    }
    return out;
  } catch {
    return EMPTY_WHEN;
  }
}

/** What the form says, or the one thing wrong with it in a sentence. `was` keeps a whole day I gave before (Ask or an
 * older version may have kept one), as long as its month is still the one chosen. */
export function saidWhen(form: WhenForm, today: string, was: When | null = null): { when: When } | { problem: string } {
  const from = form.from.trim();
  const until = form.until.trim();
  const thisYear = today.slice(0, 4);
  if (!/^\d{4}$/.test(from)) return { problem: 'Write the year with four digits, like 2010.' };
  if (until && !/^\d{4}$/.test(until)) return { problem: 'Write the second year with four digits, or leave it empty.' };
  if (from > thisYear || until > thisYear) return { problem: 'That year hasn’t come yet. Check the year.' };
  if (from < '1900') return { problem: 'That is before 1900. Check the year.' };
  if (until && until < from) return { problem: 'The second year is before the first. Check the years.' };
  if (until && until !== from) return { when: { from, until, line: form.line.trim() } };
  let date = form.month ? `${from}-${form.month.padStart(2, '0')}` : from;
  if (date > today.slice(0, date.length)) return { problem: 'That month hasn’t come yet. Check the month.' };
  if (was && was.from.length === 10 && was.from.startsWith(date) && date.length === 7) date = was.from;
  return { when: { from: date, until: '', line: form.line.trim() } };
}

/** The months to choose from: "Jan" and its number as the form keeps it. */
export const MONTH_CHOICES = SHORT.map((name, i) => ({ name, value: String(i + 1) }));
