// What I watched and read when no one knows the date: shows ticked off years later, books on a "read" shelf without a
// day. They belong to no month, so the months, the counts and Ask's dated lines leave them alone. This file lists them,
// and finds the ones a question is about (phone-only: Ask on a computer doesn't look here).

import { timesIn } from './ask.ts';
import { count } from './dates.ts';
import type { FileLife } from './readers.ts';
import { casefold } from './text.ts';

export type UndatedKind = 'show' | 'book';
export type Undated = { kind: UndatedKind; title: string; detail: string };
type Files = Pick<FileLife, 'undatedShows' | 'undatedBooks'>;

/** Every show, most episodes first, then every book by its title. */
export function undatedItems(files: Files): Undated[] {
  const shows = [...files.undatedShows].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const books = [...files.undatedBooks].sort((a, b) => a[0].localeCompare(b[0]));
  return [
    ...shows.map(([title, n]): Undated => ({ kind: 'show', title, detail: count(n, 'episode') })),
    ...books.map(([title, author]): Undated => ({ kind: 'book', title, detail: author })),
  ];
}

/** "132 shows and 331 books", or "" when everything has a date. */
export function undatedLine(files: Files): string {
  const parts = [
    files.undatedShows.size ? count(files.undatedShows.size, 'show') : '',
    files.undatedBooks.length ? count(files.undatedBooks.length, 'book') : '',
  ];
  return parts.filter(Boolean).join(' and ');
}

/** The items whose title or author has what I typed. */
export function findUndated(items: Undated[], query: string): Undated[] {
  const typed = casefold(query.trim());
  if (!typed) return items;
  return items.filter((item) => casefold(item.title).includes(typed) || (item.kind === 'book' && casefold(item.detail).includes(typed)));
}

const WORD = /[\p{L}\p{N}]+/gu;
const wordsOf = (text: string): string[] => text.replace(/['’]/g, '').match(WORD) ?? [];
/** The words a title goes by: without "The", a subtitle or "(Series, #1)". */
function nameOf(title: string): string[] {
  const short = title.replace(/\s*\([^)]*\)\s*$/, '').split(/:\s/)[0];
  const all = wordsOf(casefold(short));
  return all.length > 1 && ['the', 'a', 'an'].includes(all[0]) ? all.slice(1) : all;
}

const has = (words: string[], pattern: RegExp) => words.some((word) => pattern.test(word));
const DOING: Record<UndatedKind, RegExp> = { show: /^(?:watch(?:ed|ing)?|(?:по|про)?см[оа]тр.*)$/u, book: /^(?:read|reading|(?:про)?чита.*)$/u };
const SEEING = /^(?:see|seen|saw|видел.*)$/u;
const THINGS: Record<UndatedKind, RegExp> = { show: /^(?:shows|series|сериал.*)$/u, book: /^(?:books?|книг.*)$/u };
const ASKING = /^(?:what|which|list|many|all|какие|сколько|все)$/u;
const TIME_BEFORE = new Set(['in', 'of', 'from', 'since', 'during', 'until', 'before', 'after', 'в', 'с', 'до', 'после', 'за']);

/**
 * The undated titles a question names. A title of one everyday word ("Friends", "Lost", "The Office") counts only next
 * to a word for watching or reading, or when it is the whole question; a title of two words also when it is written
 * with capitals; a longer one always. "See" is said of people too, so it needs the capital as well.
 */
export function namedUndated(files: Files, question: string, limit = 3): Undated[] {
  const typed = wordsOf(question);
  const asked = typed.map(casefold);
  const capital = (i: number) => casefold(typed[i]) !== typed[i];
  const found: { item: Undated; at: number; long: number }[] = [];
  for (const item of undatedItems(files)) {
    const name = nameOf(item.title);
    if (!name.length) continue;
    for (let at = 0; at + name.length <= asked.length; at++) {
      if (!name.every((word, i) => asked[at + i] === word)) continue;
      const rest = [...asked.slice(0, at), ...asked.slice(at + name.length)];
      if (name.length === 1 && /^\d{4}$/.test(name[0]) && TIME_BEFORE.has(asked[at - 1])) continue; // "in 1984" is a year
      const written = name.every((_, i) => capital(at + i));
      const alone = rest.every((word) => ['the', 'a', 'an'].includes(word));
      const doing = has(rest, DOING[item.kind]) || (item.kind === 'show' && written && has(rest, SEEING));
      if (alone || doing || (name.length === 2 && written) || name.length > 2) {
        found.push({ item, at, long: name.length });
        break;
      }
    }
  }
  // a title inside a longer one that was named too ("The Office" in "The Office Party") isn't meant
  const meant = found.filter((one) => !found.some((other) => other.long > one.long && other.at <= one.at && other.at + other.long >= one.at + one.long));
  return meant.slice(0, limit).map(({ item }) => item);
}

/** One line for Ask to show: its icon's kind, what it says, and what to look for on the Date unknown screen. */
export type UndatedSaid = { kind: UndatedKind; title: string; detail: string; find: string };

/** What the undated list adds to an answer: the titles the question names, or, for "what shows have I watched" with no
 * time in it, how many more there are. Nothing for any other question. */
export function undatedFor(files: Files, question: string, russian = false, today?: string): UndatedSaid[] {
  const named = namedUndated(files, question);
  if (named.length) {
    return named.map((item) => ({
      kind: item.kind,
      title: item.title,
      detail:
        item.kind === 'show'
          ? russian
            ? `Серий без даты: ${files.undatedShows.get(item.title)}`
            : `I watched ${item.detail} with no date`
          : russian
            ? 'Прочитано, дата неизвестна'
            : `I read it${item.detail ? `, by ${item.detail}` : ''}. No date`,
      find: item.title,
    }));
  }
  const asked = wordsOf(question).map(casefold);
  if (!has(asked, ASKING) || timesIn(question, today).times.length) return [];
  const out: UndatedSaid[] = [];
  const add = (kind: UndatedKind, n: number, title: string) => {
    if (n && has(asked, THINGS[kind])) out.push({ kind, title, detail: russian ? 'Дата неизвестна' : 'Date unknown', find: '' });
  };
  const [shows, books] = [files.undatedShows.size, files.undatedBooks.length];
  add('show', shows, russian ? `Ещё сериалов без даты: ${shows}` : `${count(shows, 'show')} I watched`);
  add('book', books, russian ? `Ещё книг без даты: ${books}` : `${count(books, 'more book', 'more books')} I read`);
  return out;
}
