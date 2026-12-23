// What the app keeps, as small JSON files in its own folder on the phone. Nothing is sent anywhere.
// Each save writes a new file and then puts it in place, so a phone that dies mid-save keeps the old one. Saves of one
// file take turns, and reading waits for them: the rules, and why, are in core/saving.ts. What came from Health stays out
// of the phone's iCloud backup: Health keeps its own.

import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { Platform } from 'react-native';

import { phoneRecords } from '../../modules/phone-records';
import { keeper, type Disk } from '../core/saving.ts';

const web = Platform.OS === 'web'; // only for looking at the screens in a browser: kept in the browser

function folder(): Directory {
  return new Directory(Paths.document, 'lifekeeper');
}

const phone: Disk = {
  exists: (file) => new File(folder(), file).exists,
  read: (file) => new File(folder(), file).text(),
  async write(file, text) {
    const dir = folder();
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const next = new File(dir, file);
    next.create({ overwrite: true });
    if (file.startsWith('health.')) await phoneRecords?.leaveOutOfBackup(next.uri); // before a word of it is in, or not at all
    await next.write(text);
  },
  async move(from, to) {
    const dir = folder();
    await new File(dir, from).move(new File(dir, to), { overwrite: true });
  },
  clear() {
    if (web) {
      try {
        for (const key of Object.keys(globalThis.localStorage ?? {})) {
          if (key.startsWith('lifekeeper.')) globalThis.localStorage.removeItem(key);
        }
      } catch {
        // nothing was kept
      }
      return;
    }
    const dir = folder();
    if (dir.exists) dir.delete();
    // and what the app left in the phone's cache: a file from the computer still on its way, copies of my photos
    try {
      const cache = new Directory(Paths.cache, 'lifekeeper');
      if (cache.exists) cache.delete();
    } catch {
      // nothing was cached
    }
    void Image.clearDiskCache().catch(() => undefined);
    void Image.clearMemoryCache().catch(() => undefined);
  },
};

const kept = keeper(phone);

export async function load<T>(name: string, fallback: T): Promise<T> {
  if (web) {
    try {
      const text = globalThis.localStorage?.getItem(`lifekeeper.${name}`);
      return text ? (JSON.parse(text) as T) : fallback;
    } catch {
      return fallback;
    }
  }
  return kept.load(name, fallback);
}

export function save(name: string, value: unknown): Promise<void> {
  if (web) {
    try {
      globalThis.localStorage?.setItem(`lifekeeper.${name}`, JSON.stringify(value));
    } catch {
      // a private window: the screens still work, nothing is kept
    }
    return Promise.resolve();
  }
  return kept.save(name, value);
}

/** "Start again": everything the app kept is deleted. Photos in the library are never touched. */
export function forgetEverything(): Promise<void> {
  return kept.forget();
}

/** How many times everything was deleted: what was typed before the last time is never written after it. */
export function forgotten(): number {
  return kept.forgotten();
}
