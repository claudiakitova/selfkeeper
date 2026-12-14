// The story of the open life, worked out once per life and shared by My story, a chapter, a year and a month, so going
// from one to the other never works the chapters out again.

import { useMemo } from 'react';

import { chapterKeys, storyBook, type Book } from '../../core/chapters.ts';
import type { Life } from '../../core/life.ts';
import { useLife } from '../LifeContext';

const kept = new WeakMap<Life, { today: string; book: Book }>();

function bookOf(life: Life, today: string): Book {
  const was = kept.get(life);
  if (was && was.today === today) return was.book;
  const book = storyBook(life, today);
  kept.set(life, { today, book });
  return book;
}

/** The open life's chapters (oldest first) and which chapter each year is in; null while the life is loading. */
export function useBook(): Book | null {
  const { life, today } = useLife();
  return useMemo(() => (life ? bookOf(life, today) : null), [life, today]);
}

/** The keys my chapter words are kept under, read again only when my words change. */
export function useChapterKeys(): string[] {
  const { mine } = useLife();
  return useMemo(() => chapterKeys(mine), [mine]);
}
