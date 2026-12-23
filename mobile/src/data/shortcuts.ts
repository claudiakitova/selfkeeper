// What the action "Add to Selfkeeper" (plugins/shortcuts, for the Shortcuts app on iPhone) put into the app's own folder.
// The app takes it from there when it opens. The folder is inside the app's own, so "Delete everything" deletes it too.

import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { phoneRecords } from '../../modules/phone-records';

/** The action is in the same builds as the module that reads Health and the calendar. */
export const canHandOver = Platform.OS === 'ios' && !!phoneRecords;

export async function readHanded(): Promise<{ files: File[]; text: string }> {
  const nothing = { files: [], text: '' };
  if (!canHandOver) return nothing;
  const folder = new Directory(Paths.document, 'lifekeeper', 'from-shortcuts');
  if (!folder.exists) return nothing;
  const files = folder.list().filter((one): one is File => one instanceof File && one.name.endsWith('.txt'));
  const texts: string[] = [];
  for (const file of files) texts.push(await file.text());
  return { files, text: texts.join('\n') };
}

export function clearHanded(files: File[]): void {
  for (const file of files) {
    try {
      if (file.exists) file.delete();
    } catch {
      // it is read again the next time, and counts once
    }
  }
}
