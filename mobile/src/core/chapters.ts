// The chapters of My story as I tell them: the name and the few lines I gave a chapter, kept in my own words (core/mine.ts)
// under the chapter's first month. Pure: the screens read and write them through LifeContext. Phone-only: these rules
// work on what I type on the phone, so the toolkit has no twin of them.

import { homeRuns, type Life } from './life.ts';
import { mineKey, said, type Mine } from './mine.ts';
import { chapters, type Chapter } from './story.ts';

/** A chapter key's month: "1982" → "1982-01", "2019-03" stays. */
const monthOf = (from: string) => (from.length === 4 ? `${from}-01` : from.slice(0, 7));

/**
 * The first months under which I named or described a chapter, oldest first, from every "chapter:<from>:name" and
 * "chapter:<from>:text" in my words. Read once per change of my words, not per chapter.
 */
export function chapterKeys(mine: Mine): string[] {
  const out = new Set<string>();
  for (const key of Object.keys(mine)) {
    const match = /^chapter:(\d{4}(?:-\d{2})?):(name|text)$/.exec(key);
    if (match && mine[key].trim()) out.add(match[1]);
  }
  return [...out].sort((a, b) => (monthOf(a) < monthOf(b) ? -1 : monthOf(a) > monthOf(b) ? 1 : 0));
}

/**
 * The key a chapter's words are kept under. A chapter's first month moves when older data comes in (a photo from the
 * month before I moved), and its last month moves with every new month, so the key is not looked up by equality: it is
 * the first key I already used that falls inside the chapter's months. Only when I haven't named the chapter yet is it
 * the chapter's own first month. So a name stays with its chapter while the chapter grows at either end; if a new home
 * splits it in two, the name stays with the part that holds the month I named it at.
 */
export function chapterKey(chapter: Pick<Chapter, 'from' | 'until'>, keys: string[]): string {
  return keys.find((key) => chapter.from <= monthOf(key) && monthOf(key) <= chapter.until) ?? chapter.from;
}

/** What I call a chapter and what I wrote about it, and the key they're kept under. null where I said nothing. */
export function chapterWords(
  chapter: Pick<Chapter, 'from' | 'until'>,
  mine: Mine,
  keys: string[],
): { key: string; name: string | null; text: string | null } {
  const key = chapterKey(chapter, keys);
  return { key, name: said(mine, mineKey.chapterName(key)), text: said(mine, mineKey.chapterText(key)) };
}

/** The chapter that holds a month or a year key ("2019-03", "1982"), or undefined. */
export function chapterAt<C extends Pick<Chapter, 'from' | 'until'>>(story: C[], from: string): C | undefined {
  const month = monthOf(from);
  return story.find((chapter) => chapter.from <= month && month <= chapter.until);
}

/** The story of a life, worked out once: its chapters oldest first, and which chapter each year is in. */
export type Book = {
  chapters: Chapter[];
  ofYear: Map<string, Chapter>;
};

/** Everything My story's chapters need, from one life. Kept by the screens per life, so it is never redone per render. */
export function storyBook(life: Pick<Life, 'years' | 'homes'>, today = ''): Book {
  const story = chapters(life.years, homeRuns(life.homes), false, today);
  const ofYear = new Map<string, Chapter>();
  for (const chapter of story) for (const year of chapter.years) ofYear.set(year, chapter);
  return { chapters: story, ofYear };
}

/** The chapters newest first, the years inside them too, without changing the book. */
export function turned(story: Chapter[]): Chapter[] {
  return [...story].reverse().map((chapter) => ({ ...chapter, years: [...chapter.years].reverse() }));
}
