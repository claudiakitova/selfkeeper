// How much of my digital self is in, and the one next step. A part is my photos, or one service's copy of my data
// (src/core/sources.ts). A part is in when Selfkeeper has read something from it, whether on this phone or in a file
// from the computer. Parts I said I'd skip don't count.

import type { Counter } from './readers.ts';
import { SOURCES, type Source, type SourceState } from './sources.ts';

/** in: something of it has been read; asked: I asked the service and I'm waiting; skip: I said I don't use it. */
export type Part = { id: string; name: string; state: 'in' | 'asked' | 'skip' | 'todo' };

/**
 * waiting: I asked for this copy, so it may have arrived; photos: start with my photos; quick: I can make this file
 * myself in a couple of minutes; ask: the service makes it, in hours or days; computer: only a computer can get it.
 */
export type Next = { id: string; name: string; why: 'waiting' | 'photos' | 'quick' | 'ask' | 'computer' };

export type Building = { parts: Part[]; done: number; total: number; next: Next | null };

const has = (read: Counter, source: Source) => source.reads.some((what) => (read.get(what) ?? 0) > 0);

/**
 * `read` is what Selfkeeper has read so far (life.read), `photos` whether my photos are in, `marks` what I ticked
 * under "Add chats, posts and music".
 */
export function building(read: Counter, photos: boolean, marks: Record<string, SourceState> = {}, sources: Source[] = SOURCES): Building {
  const parts: Part[] = [{ id: 'photos', name: 'Photos', state: photos ? 'in' : 'todo' }];
  for (const source of sources) {
    const mark = marks[source.id]?.status;
    parts.push({ id: source.id, name: source.name, state: has(read, source) || mark === 'have' ? 'in' : mark === 'asked' ? 'asked' : mark === 'skip' ? 'skip' : 'todo' });
  }
  const counted = parts.filter((part) => part.state !== 'skip');
  const todo = (test: (source: Source) => boolean) => sources.find((source) => parts.find((part) => part.id === source.id)?.state === 'todo' && test(source));
  const asked = parts.find((part) => part.state === 'asked');
  const pick = (source: Source | undefined, why: Next['why']): Next | null => (source ? { id: source.id, name: source.name, why } : null);
  const next: Next | null = asked
    ? { id: asked.id, name: asked.name, why: 'waiting' }
    : !photos
      ? { id: 'photos', name: 'Photos', why: 'photos' }
      : (pick(todo((source) => !!source.now), 'quick') ?? pick(todo((source) => !source.computer), 'ask') ?? pick(todo(() => true), 'computer'));
  return { parts, done: counted.filter((part) => part.state === 'in').length, total: counted.length, next };
}
