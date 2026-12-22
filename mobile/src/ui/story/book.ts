// The story of the open life, worked out once per life and shared by My story, a chapter, a year and a month, so going
// from one to the other never works the chapters out again. It is my life with what I typed on the phone in it, up to
// today (core/own.ts), so every screen of My story shows the same years.

import { useMemo } from 'react';

import { chapterKeys, storyBook, type Book } from '../../core/chapters.ts';
import type { Home, Life, Own } from '../../core/life.ts';
import { mineKey, said, type Mine } from '../../core/mine.ts';
import { ownWords, storyOf, type Story } from '../../core/own.ts';
import type { FileLife } from '../../core/readers.ts';
import { useLife } from '../LifeContext';

type Kept = { key: string; homes: Home[]; story: Story & { book: Book } };
const kept = new WeakMap<Life, Kept>();
const typed = new WeakMap<Mine, { files: FileLife; own: Own[]; key: string }>();

/** What I typed, read once per change of my words. `key` changes only when something My story shows did. */
function ownOf(mine: Mine, files: FileLife) {
  const was = typed.get(mine);
  if (was && was.files === files) return was;
  const own = ownWords(mine, files);
  const now = { files, own, key: JSON.stringify([own, said(mine, mineKey.answer('born'))]) };
  typed.set(mine, now);
  return now;
}

function bookOf(life: Life, files: FileLife, mine: Mine, homes: Home[], today: string): Kept['story'] {
  const { own, key: words } = ownOf(mine, files);
  const key = `${today}\n${words}`;
  const was = kept.get(life);
  if (was && was.key === key && was.homes === homes) return was.story;
  const told = [...files.toldHomes.map(([place, from, until]) => ({ place, from, until })), ...homes];
  const story = storyOf(life, mine, own, told, today);
  const whole = { ...story, book: storyBook(story.life, today, story.born?.year) };
  kept.set(life, { key, homes, story: whole });
  return whole;
}

/** My life as My story tells it, and that I was born; null while the life is loading. */
export function useStory(): Kept['story'] | null {
  const { life, files, mine, homes, today } = useLife();
  return useMemo(() => (life ? bookOf(life, files, mine, homes, today) : null), [life, files, mine, homes, today]);
}

/** The open life's chapters (oldest first) and which chapter each year is in; null while the life is loading. */
export function useBook(): Book | null {
  return useStory()?.book ?? null;
}

/** The keys my chapter words are kept under, read again only when my words change. */
export function useChapterKeys(): string[] {
  const { mine } = useLife();
  return useMemo(() => chapterKeys(mine), [mine]);
}
