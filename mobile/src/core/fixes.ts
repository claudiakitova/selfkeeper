// A line of my files that isn't right: a train in the calendar that I changed, a book that was somebody else's. I take the line out or put
// it right (from the page of its day, or with "This isn't right" under an answer), and it stays so. The rules, as in Claudia:
// - what I say is kept apart from the files (mine.ts: "fix:<kind>:<day>:<words>"), so a newer copy of them can't undo it;
// - a line is found by what the file says, its day and its words, never by its place in a list, and never by a guess: a line that
//   isn't there anymore changes nothing, and "What I corrected" says so;
// - the file itself is never changed. Without my correction its line is back, word for word.
//
// A line has the kind and the words that Ask gives it (ask.ts: records), so an answer and a page of a day name the same one. Only lines with
// a day and words can be put right: a month of music or messages is a count. A job from LinkedIn has no day and is only taken out.
//
// Phone-only: the computer's toolkit never has what I typed on the phone.

import type { Entry } from './ask.ts';
import { addDays, when } from './dates.ts';
import { CALLS, PHONE_EVENTS, REMINDERS, WORKOUTS } from './itself.ts';
import type { Note } from './life.ts';
import { mineKey, saidUnder, type Mine } from './mine.ts';
import type { FileLife } from './readers.ts';
import { squash } from './text.ts';
import { date } from './words.ts';

type Row = string[];
type List = 'posts' | 'work' | 'calendar' | 'did' | 'kept' | 'books' | 'diary' | 'stories' | 'comments' | 'asked' | 'other';

/** How a row of each list reads as a line of Ask, which part of it can say something else, and the row with that part changed. */
const LISTS: Record<List, { kind: (row: Row) => string; words: (row: Row) => string; own: (row: Row) => string; put: (row: Row, words: string) => Row }> = {
  posts: { kind: ([, where]) => `${where} post`, words: ([, , text]) => text, own: ([, , text]) => text, put: ([day, where], text) => [day, where, text] },
  work: { kind: () => 'LinkedIn', words: ([, text]) => text, own: ([, text]) => text, put: ([day], text) => [day, text] },
  calendar: { kind: () => 'calendar', words: ([, title]) => title, own: ([, title]) => title, put: ([day, , ...rest], title) => [day, title, ...rest] },
  did: { kind: ([, kind]) => kind, words: ([, kind, what]) => (kind === 'reminder' ? `Done: ${what}` : what), own: ([, , what]) => what, put: ([day, kind], what) => [day, kind, what] },
  kept: { kind: () => 'Keep note', words: ([, text]) => text, own: ([, text]) => text, put: ([day], text) => [day, text] },
  books: { kind: () => 'book read', words: ([, title, author]) => (author ? `${title} by ${author}` : title), own: ([, title]) => title, put: ([day, , author], title) => [day, title, author] },
  diary: { kind: () => 'diary', words: ([, text]) => text, own: ([, text]) => text, put: ([day], text) => [day, text] },
  stories: { kind: () => 'Instagram story', words: ([, caption]) => caption, own: ([, caption]) => caption, put: ([day], caption) => [day, caption] },
  comments: { kind: () => 'comment', words: ([, where, text]) => `${where}: ${text}`, own: ([, , text]) => text, put: ([day, where], text) => [day, where, text] },
  other: { kind: ([, from]) => `from ${from}`, words: ([, , text]) => text, own: ([, , text]) => text, put: ([day, from], text) => [day, from, text] },
  asked: { kind: () => 'AI chat', words: ([, title]) => title, own: ([, title]) => title, put: ([day], title) => [day, title] },
};
const NAMES = Object.keys(LISTS) as List[];

/** Which list a kind of line stands in, or null for a line that is no row of my files: a trip, a chat, a month of music. */
export function listOf(kind: string): List | null {
  if (kind.startsWith('from ')) return 'other'; // before a post: a service can be called "my old post"
  if (kind.endsWith(' post')) return 'posts';
  if (kind === 'workout' || kind === 'reminder' || kind === 'call') return 'did';
  return NAMES.find((list) => list !== 'posts' && list !== 'did' && LISTS[list].kind([]) === kind) ?? null;
}

const LONGEST = 160;
/** The key of a line as the file says it: its first 160 letters tell it from the others of its day. */
export const fixKey = (kind: string, day: string, words: string): string => mineKey.fix(kind, day, [...squash(words)].slice(0, LONGEST).join(''));

/** The day before and the day after; none for a month or a year. */
const daysBeside = (day: string): string[] => (/^\d{4}-\d\d-\d\d$/.test(day) ? [addDays(day, -1), addDays(day, 1)] : []);

/** Whether these are the words the app kept of a Keep note until 0.2.1: its title without the note, 120 letters of a note with no title,
 * or the first five lines of a list. */
const letters = (words: string): string => words.replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();
function keptBefore(note: string, words: string): boolean {
  if (note.startsWith(words) && (/^:/u.test(note.slice(words.length)) || (/[.!?:]$/u.test(words) && note[words.length] === ' ') || (note[words.length] === ',' && words.split(', ').length > 4))) return true;
  const its = letters(words);
  return its !== '' && ([...words].length > 110 ? letters(note).startsWith(its) : letters(note) === its);
}

/** Why I took a line out. */
export const REASONS = { 'not mine': 'It isn’t mine', 'did not happen': 'It didn’t happen', 'not here': 'I don’t want it here' } as const;
export type Reason = keyof typeof REASONS;

/** What I said about a line: that it goes, or its other day and its other words ('' for what stays as the file has it). */
export type Said = { out: true; why: Reason | null } | { out: false; day: string; words: string };

const isReason = (why: string): why is Reason => Object.hasOwn(REASONS, why);
const DAY = /^\d{4}-\d{2}-\d{2}$/u;

/** My correction as it is kept: "out", "out|not mine", "2026-05-13|", "|other words" or both. */
export const keptAs = (said: Said): string => (said.out ? (said.why ? `out|${said.why}` : 'out') : `${said.day}|${said.words.trim()}`);

export function saidOf(value: string): Said | null {
  const cut = value.indexOf('|');
  const [first, rest] = cut < 0 ? [value.trim(), ''] : [value.slice(0, cut).trim(), value.slice(cut + 1).trim()];
  if (first === 'out') return { out: true, why: isReason(rest) ? rest : null };
  if (first && !DAY.test(first)) return null;
  return first || rest ? { out: false, day: first, words: rest } : null;
}

/** One line I corrected: what the file says, and what I say. */
export type Fix = { key: string; kind: string; day: string; words: string; said: Said };

const KEY = /^(.+?):(\d{4}(?:-\d{2}(?:-\d{2})?)?):(.+)$/su;

export function fixesOf(mine: Mine): Fix[] {
  return saidUnder(mine, 'fix:').flatMap(([rest, value]): Fix[] => {
    const [, kind, day, words] = KEY.exec(rest) ?? [];
    const said = words ? saidOf(value) : null;
    return said ? [{ key: `fix:${rest}`, kind, day, words, said }] : [];
  });
}

/** All my corrections as one string, so my life is built again only when one of them changes. '' for none. */
export function fixesText(mine: Mine): string {
  const all = saidUnder(mine, 'fix:');
  return all.length ? JSON.stringify(all.map(([rest, value]) => [`fix:${rest}`, value])) : '';
}

/**
 * What my files say, with my corrections (`text`: fixesText). The same object when there are none. On the new one `fixed` knows the
 * lines that are as I say, and `lostFixes` the corrections whose line no file has anymore.
 */
export function withFixes(files: FileLife, text: string): FileLife {
  if (!text) return files;
  const fixes = new Map(fixesOf(Object.fromEntries(JSON.parse(text) as [string, string][])).map((fix) => [fix.key, fix]));
  if (!fixes.size) return files;
  const months = new Map<List, Set<string>>(); // where to look: only there is a row turned into words
  for (const { kind, day } of fixes.values()) {
    const list = listOf(kind);
    if (list) for (const at of [day, ...daysBeside(day)]) months.set(list, (months.get(list) ?? new Set()).add(at.slice(0, 7)));
  }
  const found = new Set<string>();
  const fixed = new Map<string, string>();
  const lists: Partial<Record<List, Map<string, Row[]>>> = {};
  for (const [list, at] of months) {
    const { kind, words, put } = LISTS[list];
    const all = files[list] as Map<string, Row[]>;
    const next = new Map(all);
    const added: Row[] = [];
    // a line whose day is told by another clock than when I corrected it (dates.ts: daysByPhone) is a day away, with the same words
    const here = new Set<string>();
    for (const month of at) for (const row of all.get(month) ?? []) here.add(fixKey(kind(row), row[0], words(row)));
    const notes = list === 'kept' ? [...fixes.values()].filter((fix) => listOf(fix.kind) === list) : [];
    const keyOf = (row: Row): string => {
      const key = fixKey(kind(row), row[0], words(row));
      if (fixes.has(key)) return key;
      const beside = daysBeside(row[0]).map((day) => fixKey(kind(row), day, words(row))).filter((other) => fixes.has(other) && !here.has(other) && !found.has(other));
      if (beside.length || list !== 'kept') return beside.length === 1 ? beside[0] : key;
      return [row[0], ...daysBeside(row[0])].flatMap((day) => notes.filter((fix) => fix.day === day && !here.has(fix.key) && keptBefore(words(row), fix.words)))[0]?.key ?? key;
    };
    for (const month of at) {
      const rows = all.get(month);
      if (!rows) continue;
      const left = rows.filter((row) => {
        const key = keyOf(row);
        const said = fixes.get(key)?.said;
        if (!said) return true;
        found.add(key);
        if (!said.out) {
          const now = said.words ? put(row, said.words) : [...row];
          if (said.day && list !== 'work') now[0] = said.day;
          fixed.set(fixKey(kind(now), now[0], words(now)), key);
          added.push(now);
        }
        return false;
      });
      if (left.length) next.set(month, left);
      else next.delete(month);
    }
    for (const row of added) next.set(row[0].slice(0, 7), [...(next.get(row[0].slice(0, 7)) ?? []), row]);
    for (const month of new Set(added.map(([day]) => day.slice(0, 7)))) next.set(month, [...(next.get(month) as Row[])].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
    lists[list] = new Map([...next].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  }
  const lost = new Set([...fixes.keys()].filter((key) => !found.has(key)));
  return Object.assign(Object.create(Object.getPrototypeOf(files)) as FileLife, files, lists, { fixed, lostFixes: lost });
}

/** The key of my correction for a line as it stands now, or null when it stands as the file has it. */
export const fixedKey = (files: Pick<FileLife, 'fixed'>, kind: string, day: string, words: string): string | null => files.fixed.get(fixKey(kind, day, words)) ?? null;

/** One line of my files: what the file says, what I said about it, and how it stands now. */
export type FileLine = { key: string; kind: string; file: { day: string; words: string }; fix: Fix | null; day: string; words: string; /** the part that can say something else */ own: string };

/** The line of a key (fixKey), as it stands. Null when no file has it and I never corrected it. */
export function lineAt(files: FileLife, mine: Mine, key: string): FileLine | null {
  const [, kind, day, words] = KEY.exec(key.replace(/^fix:/u, '')) ?? [];
  const list = kind && kind !== HEALTHS ? listOf(kind) : null;
  if (!list) return null;
  const fix = fixesOf(mine).find((one) => one.key === key) ?? null;
  const [at, rows] = [LISTS[list], files[list] as Map<string, Row[]>];
  const now = fix && !fix.said.out && !files.lostFixes.has(key) ? (row: Row) => fixedKey(files, at.kind(row), row[0], at.words(row)) === key : (row: Row) => fixKey(at.kind(row), row[0], at.words(row)) === key;
  const month = fix && !fix.said.out && fix.said.day ? fix.said.day : day;
  const row = (rows.get(month.slice(0, 7)) ?? []).find(now);
  if (!row) return fix ? { key, kind, file: { day, words }, fix, day, words, own: words } : null;
  return { key, kind, file: { day, words }, fix, day: row[0], words: at.words(row), own: at.own(row) };
}

// ---------- where a line comes from ----------

const FROM: Record<string, string[]> = {
  calendar: ['calendar events', PHONE_EVENTS], diary: ['mood diary days', 'Journal entries', 'Day One entries', 'Journey entries'], 'Keep note': ['Keep notes'], 'Instagram story': ['Instagram stories'],
  'book read': ['books read', 'books read (StoryGraph)'], 'AI chat': ['AI chats', 'chats with Claude', 'chats with Gemini'], LinkedIn: ['LinkedIn positions'], workout: [WORKOUTS], reminder: [REMINDERS], call: [CALLS],
};
const SERVICE: Record<string, string> = {
  'calendar events': 'Google Calendar', 'mood diary days': 'my mood diary', 'Journal entries': 'Apple Journal', 'Day One entries': 'Day One', 'Journey entries': 'Journey', 'Keep notes': 'Google Keep', 'Instagram stories': 'Instagram',
  'books read': 'Goodreads', 'books read (StoryGraph)': 'StoryGraph', 'AI chats': 'ChatGPT', 'chats with Claude': 'Claude', 'chats with Gemini': 'Gemini', 'LinkedIn positions': 'LinkedIn', [CALLS]: 'my calls',
};
const PHONE: Record<string, [from: string, change: string]> = {
  [PHONE_EVENTS]: ['the calendar on this phone', 'To change it for good, I change it in Calendar.'],
  [WORKOUTS]: ['Health on this phone', 'To change it for good, I change it in Health.'],
  [REMINDERS]: ['Reminders on this phone', 'To change it for good, I change it in Reminders.'],
};

/** Where a line can come from: the service, the files that have it for that day, and this phone itself. */
export type Source = { from: string[]; files: string[]; phone: string | null };

/** `day` is the day the file gives the line. A file says only from when to when it has a service, so with two of them it is one of the two. */
export function sourceOf(files: Pick<FileLife, 'gave' | 'itself'>, kind: string, day: string, words = ''): Source {
  const whats = kind.startsWith('from ') ? [`lines ${kind}`] : kind.endsWith(' post') ? [`${kind}s`] : kind === 'comment' ? [`${words.split(/[,:]/u)[0]} comments`] : (FROM[kind] ?? []);
  const has = (span: [string, string] | undefined) => !!span && span[0].slice(0, day.length) <= day && day <= (span[1].length < day.length ? `${span[1]}~` : span[1]);
  const phone = whats.find((what) => PHONE[what] && has(files.itself.get(what))) ?? null;
  const [from, names] = [new Set<string>(), new Set<string>()];
  for (const [name, gave] of files.gave) {
    for (const what of whats) {
      if (!has(gave.get(what))) continue;
      from.add(SERVICE[what] ?? what.replace(/^lines from | (?:posts|comments)$/u, ''));
      if (name.includes('.')) names.add(name); // a folder on my computer says nothing here
    }
  }
  if (!from.size && !phone) for (const what of whats.slice(0, 1)) if (!PHONE[what]) from.add(SERVICE[what] ?? what.replace(/^lines from | (?:posts|comments)$/u, ''));
  return { from: [...from], files: [...names], phone };
}

/** "From Google Calendar, in takeout-20261203.zip", "in one of 2 files", "From the calendar on this phone". */
export function sourceWords({ from, files, phone }: Source): string {
  const file = files.length > 1 ? `, in one of ${files.length} files` : files.length ? `, in ${files[0]}` : '';
  const places = [phone ? PHONE[phone][0] : '', from.length ? `${from.join(' or ')}${file}` : ''].filter(Boolean);
  return places.length ? `From ${places.join(', or from ')}` : 'From a file I added';
}

/** What to do so that a line of this phone itself changes for good. */
export const forGood = ({ phone }: Source): string | null => (phone ? PHONE[phone][1] : null);

// ---------- what can be said about a line ----------

/** Why this line can go, in the order the page offers it. A plan or a book can be something that didn't happen, my own words can't. */
export function reasonsFor(kind: string): Reason[] {
  const list = listOf(kind);
  return list === 'calendar' || list === 'did' || list === 'books' || list === 'work' ? ['did not happen', 'not mine'] : ['not mine', 'not here'];
}
/** "It didn't happen" of a book is that I didn't read it. */
export const reasonWords = (kind: string, why: Reason): string => (kind === 'book read' && why === 'did not happen' ? 'I didn’t read it' : kind === 'LinkedIn' && why === 'did not happen' ? 'It isn’t so' : REASONS[why]);

/** A line can move to another day and say something else, but a job from LinkedIn has only a month and words the app counts by. */
export const canChange = (kind: string): boolean => listOf(kind) !== 'work';

/** Under a line I corrected: "I took it out: it isn't mine", "I moved it from May 14, 2026", "The file says: Train to Krakow". */
export function fixSaid({ kind, day, words, said }: Fix): string {
  if (said.out) return said.why ? `I took it out. ${reasonWords(kind, said.why)}` : 'I took it out';
  return [said.day && said.day !== day ? `The file says ${when(day)}` : '', said.words ? `The file says: ${words}` : ''].filter(Boolean).join('. ') || 'As I say it';
}

/** The line as I say it, on the day I say. */
export const asISay = ({ kind, day, words, said }: Fix): { day: string; words: string } => (said.out ? { day, words } : { day: said.day || day, words: said.words || words });

/** Lines that come from Health. */
const HEALTHS = 'workout';
/** Whether a line of an answer can be put right here. A workout can't: what I say about a line is kept with its words among what I wrote,
 * which goes into the phone's backup, and what comes from Health never does. Health itself is the place to change it. */
export const canFix = ({ kind, day, text }: Pick<Entry, 'kind' | 'day' | 'text'>): boolean => !!text && kind !== HEALTHS && listOf(kind) !== null && (day.length === 10 || kind === 'LinkedIn');

// ---------- which lines an answer rests on ----------

const HEAD = 6; // words of a long line that an answer surely has, whatever it cut
const ENOUGH = 12; // letters that name a line without its day

/** A whole day in an answer, in either language: "May 14, 2026", "14 мая 2026". */
const A_DAY = /(?<![\p{L}])\p{Lu}\p{Ll}{2} \d{1,2}, \d{4}|(?<!\d)\d{1,2} \p{Ll}{3,8} \d{4}(?!\d)/u;

/**
 * The lines of my files and the notes that an answer says: it quotes their words, and mostly their day. An answer lists beside itself only
 * what it doesn't say, so the line that is wrong is often in none of its lists. When the answer names a day or a year, a line has to be of it.
 */
export function linesSaid(say: string, files: FileLife, notes: readonly Note[] = []): Entry[] {
  const found: Entry[] = [];
  const day = A_DAY.test(say);
  const years = new Set(say.match(/(?<!\d)(?:19|20)\d\d(?!\d)/gu) ?? []);
  const says = (at: string, text: string, enough: boolean) => {
    const head = squash(text).split(' ').slice(0, HEAD).join(' ').replace(/[.,;:!?…]+$/u, '');
    if (!head || !say.includes(head)) return false;
    if (day) return at.length === 10 ? say.includes(when(at)) || say.includes(date(when(at))) : years.has(at.slice(0, 4));
    return (enough || head.length >= ENOUGH) && (!years.size || years.has(at.slice(0, 4)));
  };
  for (const { date: at, title, note } of notes) if (says(at, title, false)) found.push({ day: at, kind: 'my note', text: squash(note ? `${title}: ${note}` : title) });
  for (const list of NAMES) {
    const { kind, words, own } = LISTS[list];
    for (const rows of (files[list] as Map<string, Row[]>).values()) {
      for (const row of rows) {
        if (!says(row[0], own(row), list === 'books')) continue;
        const line = { day: row[0], kind: kind(row), text: squash(words(row)) };
        found.push(fixedKey(files, line.kind, line.day, line.text) ? { ...line, fixed: true } : line);
      }
    }
  }
  return found.sort((a, b) => (a.day > b.day ? -1 : a.day < b.day ? 1 : 0));
}
