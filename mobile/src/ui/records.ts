// The lines of my life as Ask reads them, made once and shared by every screen that asks (Today's example, Ask, the
// reply screen). Ask keeps its word index per list of lines, so two screens with two lists would each build it again:
// on a life of real size that is over a second on a phone. With one list it is built once.

import { records, type Entry } from '../core/ask.ts';
import type { Life, Note } from '../core/life.ts';
import type { FileLife } from '../core/readers.ts';

type Kept = { files: FileLife; life: Life; notes: Note[]; chats: boolean; found: Entry[] };
const kept: Kept[] = []; // the newest list with my chats and the newest without: a new life or a new note replaces them

/** `records(files, life, notes, chats)`, the same list for the same life, files and notes. */
export function sharedRecords(files: FileLife, life: Life, notes: Note[], chats = true): Entry[] {
  const at = kept.findIndex((each) => each.chats === chats);
  const have = kept[at];
  if (have && have.files === files && have.life === life && have.notes === notes) return have.found;
  const found = records(files, life, notes, chats);
  const next = { files, life, notes, chats, found };
  if (at >= 0) kept[at] = next;
  else kept.push(next);
  return found;
}
