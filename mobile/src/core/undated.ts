// What I watched and read when no one knows the date: shows ticked off years later, books on a "read" shelf without a
// day. They belong to no month until I say when (core/when.ts), so the months, the counts and Ask's dated lines leave them alone. This file lists them,
// and finds the ones a question is about (phone-only: Ask on a computer doesn't look here).

import { timesIn } from './ask.ts';
import { count } from './dates.ts';
import { mineKey, said, type Mine } from './mine.ts';
import type { FileLife } from './readers.ts';
import { casefold } from './text.ts';
import { readWhen, type When } from './when.ts';

export type UndatedKind = 'show' | 'book';
export type Undated = { kind: UndatedKind; title: string; detail: string };
type Files = Pick<FileLife, 'undatedShows' | 'undatedBooks'>;

const NOTHING_SAID: Mine = {};

/** When I said I watched or read this, or null. */
export const whenOf = (mine: Mine, item: Pick<Undated, 'kind' | 'title'>): When | null => readWhen(said(mine, mineKey.when(item.kind, item.title)));

/** What is kept when I said I don't remember: the title stays on its page, and My story no longer asks. */
export const NOT_KNOWN = '?';
export const dontKnow = (mine: Mine, item: Pick<Undated, 'kind' | 'title'>): boolean => said(mine, mineKey.when(item.kind, item.title)) === NOT_KNOWN;

/** Every show, most episodes first, then every book by its title. With my words (`mine`), without the ones I said when
 * I watched or read: those have a date now (saidItems). */
export function undatedItems(files: Files, mine: Mine = NOTHING_SAID): Undated[] {
  const shows = [...files.undatedShows].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const books = [...files.undatedBooks].sort((a, b) => a[0].localeCompare(b[0]));
  const all = [
    ...shows.map(([title, n]): Undated => ({ kind: 'show', title, detail: count(n, 'episode') })),
    ...books.map(([title, author]): Undated => ({ kind: 'book', title, detail: author })),
  ];
  return mine === NOTHING_SAID ? all : all.filter((item) => !whenOf(mine, item));
}

/** The shows and books I said when I watched or read, the earliest first. One that a file has a date for by now isn't
 * here: the file's own date stands. */
export function saidItems(files: Files, mine: Mine): { item: Undated; when: When }[] {
  const out: { item: Undated; when: When }[] = [];
  for (const item of undatedItems(files)) {
    const told = whenOf(mine, item);
    if (told) out.push({ item, when: told });
  }
  return out.sort((a, b) => (a.when.from < b.when.from ? -1 : a.when.from > b.when.from ? 1 : a.item.title.localeCompare(b.item.title)));
}

/** "12 shows and 30 books", or "" when everything has a date. With my words, without the ones I said when, and without those I don't remember. */
export function undatedLine(files: Files, mine: Mine = NOTHING_SAID): string {
  let shows = files.undatedShows.size;
  let books = files.undatedBooks.length;
  if (mine !== NOTHING_SAID) {
    for (const title of files.undatedShows.keys()) if (whenOf(mine, { kind: 'show', title }) || dontKnow(mine, { kind: 'show', title })) shows--;
    for (const [title] of files.undatedBooks) if (whenOf(mine, { kind: 'book', title }) || dontKnow(mine, { kind: 'book', title })) books--;
  }
  return [shows ? count(shows, 'show') : '', books ? count(books, 'book') : ''].filter(Boolean).join(' and ');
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
const DOING: Record<UndatedKind, RegExp> = { show: /^(?:watch(?:ed|ing)?|finish(?:ed)?|(?:по|про)?см[оа]тр.*)$/u, book: /^(?:read|reading|finish(?:ed)?|(?:про)?чита.*)$/u };
const SEEN = /^(?:seen|видел[аи]?)$/u;
const THINGS: Record<UndatedKind, RegExp> = { show: /^(?:shows|series|сериал.*)$/u, book: /^(?:books?|книг.*)$/u };
const ASKING = /^(?:what|which|list|many|all|какие|сколько|все)$/u;
const ARTICLE = /^(?:the|a|an)$/u;
/** What may stand between the word for watching and the title: "смотрела ли я Friends", "watch the show Lost". */
const BETWEEN = /^(?:the|a|an|all|of|ever|show|series|book|ли|я|весь|все|сериал|книгу)$/u;
/** What may follow a title: when. */
const WHEN = /^(?:in|on|at|last|this|year|month|week|summer|winter|spring|fall|autumn|ago|before|after|ever|yet|already|all|the|again|yesterday|today|recently|lately|two|three|few|a|years|months|or|and|в|прошлом|этом|году|года|уже|когда|нибудь|летом|зимой|весной|осенью|или|и)$/u;
/** Things people watch and read in general. */
const SORT = /^(?:news|tv|sports?|movies?|films?|cartoons?|anime|documentar(?:y|ies)|poems?|poetry|stories|novels?|comics?|letters?|magazines?|newspapers?)$/u;
/** Words that point at something already said ("did I read it"), or at a month: titles only when written with a capital. */
const POINTING = /^(?:it|this|that|them|these|those|one|me|us|you|him|her|more|less|much|to|это|его|её|их)$/u;
const MONTH = /^(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)$/u;
/** "What did I watch...", «что я читала...»: what I watched is the question, so one word after it is when, where or with whom.
 * "What year did I watch Lost?" does name it. */
const WHAT_DID = /^(?:what|which)(?: (?!year|month|day|time)\S+)? (?:did|do|does|have|has|had|was|were|am) |^(?:что|какие|какой|сколько)(?: |$)/u;
/** The rest of a question about all of them: "how many books have I read", "list all my shows". */
const PLAIN = /^(?:what|which|how|many|list|all|show|me|of|the|my|have|had|did|do|i|ive|ever|are|there|in|total|series|shows?|books?|watch(?:ed)?|read|seen|see|finished?|какие|сколько|все|всего|я|у|меня|мои|сериал.*|книг.*|(?:по|про)?см[оа]тр.*|(?:про)?чита.*)$/u;

/**
 * The undated titles a question names: the title alone, the title right after a word for watching or reading ("did I
 * watch Lost?"), or a title of two words and more written with a capital. A longer one of no small words counts
 * without capitals too. A title of one word counts right after the verb only when it ends the question, times aside
 * ("did I watch Leo play" is about Leo), and a word for a sort of thing ("did I watch the news", "did I read poems") only
 * with a capital.
 */
export function namedUndated(files: Files, question: string, limit = 3, mine: Mine = NOTHING_SAID): Undated[] {
  const typed = wordsOf(question);
  const asked = typed.map(casefold);
  const whatDid = WHAT_DID.test(asked.join(' '));
  /** Nothing but a time follows. */
  const ends = (from: number) => (/^(?:or|and|или|и)$/u.test(asked[from] ?? '') && asked.length - from <= 3) || asked.slice(from).every((word) => WHEN.test(word) || MONTH.test(word) || /^\d{1,4}$/.test(word));
  const capital = (i: number) => casefold(typed[i]) !== typed[i];
  const found: { item: Undated; at: number; long: number }[] = [];
  /** The title at `at` comes right after a word for watching or reading. */
  const after = (kind: UndatedKind, at: number): boolean => {
    let i = at - 1;
    while (i >= 0 && BETWEEN.test(asked[i])) i--;
    if (i < 0) return false;
    return DOING[kind].test(asked[i]) || (kind === 'show' && SEEN.test(asked[i]) && capital(at));
  };
  for (const item of undatedItems(files, mine)) {
    const name = nameOf(item.title);
    if (!name.length) continue;
    for (let at = 0; at + name.length <= asked.length; at++) {
      if (!name.every((word, i) => asked[at + i] === word)) continue;
      const end = at + name.length;
      const written = capital(at);
      const alone = [...asked.slice(0, at), ...asked.slice(end)].every((word) => ARTICLE.test(word));
      const long = name.length > 1 && (written || (name.length > 2 && name.every((word) => word.length > 2)));
      // one word: right after the verb, or after "or"/"and" and with a capital, as the second title of the question
      const joined = written && at > 1 && /^(?:or|and|или|и)$/u.test(asked[at - 1]) && has(asked.slice(0, at), DOING[item.kind]);
      const month = name.length === 1 && MONTH.test(name[0]) && /^\d/.test(asked[end] ?? '');
      const word = !whatDid && !month && (written || !name.every((one) => POINTING.test(one) || MONTH.test(one))) && (joined || (after(item.kind, at) && ends(end) && (written || !SORT.test(name[0]))));
      if (alone || long || word) {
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
export function undatedFor(files: Files, question: string, russian = false, today?: string, mine: Mine = NOTHING_SAID): UndatedSaid[] {
  const named = namedUndated(files, question, 3, mine);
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
  // "how many books did I read", not "what books by Toni Morrison": the count is of all of them
  if (!has(asked, ASKING) || !asked.every((word) => PLAIN.test(word)) || timesIn(question, today).times.length) return [];
  const out: UndatedSaid[] = [];
  const add = (kind: UndatedKind, n: number, title: string) => {
    if (n && has(asked, THINGS[kind])) out.push({ kind, title, detail: russian ? 'Дата неизвестна' : 'Date unknown', find: '' });
  };
  const left = undatedItems(files, mine);
  const shows = left.filter((item) => item.kind === 'show').length;
  const books = left.length - shows;
  add('show', shows, russian ? `Ещё сериалов без даты: ${shows}` : `${count(shows, 'show')} I watched`);
  add('book', books, russian ? `Ещё книг без даты: ${books}` : `${count(books, 'more book', 'more books')} I read`);
  return out;
}
