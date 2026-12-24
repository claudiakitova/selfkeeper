// The file with what I typed (core/typed.ts), out of the app and back in. An iPhone's share sheet takes it from the
// app's cache, where the copy doesn't stay; Android asks for a folder to put it in.

import { Directory, File, Paths } from 'expo-file-system';
import { Platform, Share } from 'react-native';

import { LARGEST_TYPED, typedFrom, type Typed } from '../core/typed.ts';

/** Hands the file over. False when I closed the sheet or chose no folder. */
export async function handOver(name: string, text: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS !== 'ios') {
    let folder: Directory;
    try {
      folder = await Directory.pickDirectoryAsync();
    } catch {
      return false; // no folder chosen
    }
    await folder.createFile(name, 'text/html').write(text);
    return true;
  }
  const dir = new Directory(Paths.cache, 'lifekeeper', 'to-keep');
  if (dir.exists) dir.delete();
  dir.create({ intermediates: true, idempotent: true });
  try {
    const file = new File(dir, name);
    await file.write(text);
    const done = await Share.share({ url: file.uri });
    return done.action === Share.sharedAction;
  } finally {
    try {
      dir.delete();
    } catch {
      // it's only the cache
    }
  }
}

/** What is in a picked file when it is one of these, or null. */
export async function typedIn(file: File): Promise<Typed | null> {
  if (!/\.html?$/i.test(file.name)) return null;
  try {
    return file.size > LARGEST_TYPED ? null : typedFrom(await file.text());
  } catch {
    return null;
  }
}
