// A chat line taken apart, once: who wrote it, to whom, and what I answered. Phone-only.

import type { Entry } from './ask.ts';
import { toldIn, type Told } from './kinlines.ts';

const TOLD = new WeakMap<Entry, Told | null>();
export function toldOf(entry: Entry): Told | null {
  let told = TOLD.get(entry);
  if (told === undefined) TOLD.set(entry, (told = entry.kind === 'chat' ? toldIn(entry.text) : null));
  return told;
}
