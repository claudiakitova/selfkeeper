// Between the app and the shortcut "Bring to Selfkeeper" (plugins/shortcuts, for the Shortcuts app on iPhone): a folder of
// the app's own. The app writes there what it wants next, the shortcut's actions read that and leave what they were
// handed, and the app takes it from there while it is open. "Delete everything" deletes the folder too.

import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { phoneRecords } from '../../modules/phone-records';
import type { Back, Want } from '../core/bring.ts';

/** The actions are in the same builds as the module that reads Health and the calendar. */
export const canHandOver = Platform.OS === 'ios' && !!phoneRecords;

const folder = () => new Directory(Paths.document, 'lifekeeper', 'from-shortcuts');

export type HandedFile = { file: File; name: string; text: string };

export async function readHanded(): Promise<HandedFile[]> {
  if (!canHandOver) return [];
  const from = folder();
  if (!from.exists) return [];
  const files = from.list().filter((one): one is File => one instanceof File && one.name.endsWith('.txt'));
  const out: HandedFile[] = [];
  for (const file of files) out.push({ file, name: file.name, text: await file.text() });
  return out;
}

export function clearHanded(files: HandedFile[]): void {
  for (const { file } of files) {
    try {
      if (file.exists) file.delete();
    } catch {
      // it is read again the next time, and counts once
    }
  }
}

/** What the next run brings; nothing at all when nothing is wanted. */
export async function writeWant(want: Want): Promise<void> {
  if (!canHandOver) return;
  try {
    const to = folder();
    const file = new File(to, 'want.json');
    if (!Object.keys(want).length) {
      if (file.exists) file.delete();
      return;
    }
    if (!to.exists) to.create({ intermediates: true, idempotent: true });
    file.create({ overwrite: true });
    await file.write(JSON.stringify(want));
  } catch {
    // the shortcut finds nothing to bring, and the page says so
  }
}

// Shortcuts comes back with a link, which the phone gives to the app before any screen (+native-intent.ts). It waits here
// for the one who listens.
let waiting: Back | null = null;
let listener: ((back: Back) => void) | null = null;

export function tellBack(back: Back): void {
  if (listener) listener(back);
  else waiting = back;
}

export function hearBack(listen: (back: Back) => void): () => void {
  listener = listen;
  if (waiting) listen(waiting);
  waiting = null;
  return () => {
    if (listener === listen) listener = null;
  };
}
