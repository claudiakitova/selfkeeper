// The lists behind the numbers on My life so far: my photos by year, my posts and my notes, the newest first. Each list has exactly as
// many as its number says. What is from a time I handle with care says only when it was; the page of its day has the rest.
//
// Phone-only.

import { inCare } from './chapters.ts';
import { count, when } from './dates.ts';
import type { Life, Note } from './life.ts';
import type { Mine } from './mine.ts';
import { covered, coveredNote } from './secret.ts';
import { shorten } from './story.ts';

export const COUNTED = ['photos', 'posts', 'notes'] as const;
export type Listed = (typeof COUNTED)[number];
export const LISTED_TITLES: Record<Listed, string> = { photos: 'My photos', posts: 'My posts', notes: 'My notes' };
export const isListed = (what: string | undefined): what is Listed => COUNTED.some((one) => one === what);

/** One of them: my words in short, when it was and from where, and the page it opens. */
export type Counted = { id: string; words: string; under: string; to: string };
export type CountedYear = { year: string; n: number; line: string; all: () => Counted[] };

const LONG = 140;
const WITH_CARE = 'From a time I handle with care';
const newest = <One,>(all: One[], day: (one: One) => string): One[] => all.map((one, i) => ({ one, i })).sort((a, b) => (day(a.one) < day(b.one) ? 1 : day(a.one) > day(b.one) ? -1 : a.i - b.i)).map(({ one }) => one);
const pageOf = (day: string) => (day.length === 10 ? `/day/${day}` : day.length === 7 ? `/month/${day}` : `/year/${day.slice(0, 4)}`);

function posts(life: Life, year: string, mine: Mine): Counted[] {
  const all = [...life.months.values()].filter(({ month }) => month.startsWith(year)).flatMap((month) => month.posts.map((post) => ({ post, month: month.month })));
  return newest(all, ({ post: [day], month }) => day || month).map(({ post: [day, from, text], month }, i) => {
    const at = day || month;
    return { id: `${at} ${i}`, words: inCare(mine, at) ? WITH_CARE : shorten(covered(text), LONG) || from, under: [when(at), from].filter(Boolean).join(', '), to: pageOf(at) };
  });
}

function notes(all: Note[], mine: Mine): Counted[] {
  return newest(all, ({ date }) => date).map((note) => ({ id: note.id, words: inCare(mine, note.date) ? WITH_CARE : shorten(coveredNote(note.title, note.note).find(Boolean) ?? '', LONG), under: when(note.date), to: `/note?id=${encodeURIComponent(note.id)}` }));
}

/** The years that have some of them, the newest first. */
export function countedYears(life: Life, what: Listed, mine: Mine): CountedYear[] {
  const one = what.slice(0, -1);
  return [...life.years].reverse().flatMap((view) => {
    const n = view[what];
    if (!n) return [];
    const all = () => (what === 'posts' ? posts(life, view.year, mine) : what === 'notes' ? notes([...view.yearNotes, ...view.months.flatMap((month) => month.notes)], mine) : []);
    return [{ year: view.year, n, line: count(n, one), all }];
  });
}
