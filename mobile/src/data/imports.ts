// Downloads someone adds from the Files app. Selfkeeper keeps a copy of the text parts it reads (chats, posts, lists),
// never the photos or videos, so it can read everything again when it gets better, without asking for the files again.
// A big zip is never loaded whole: only the files inside that Selfkeeper reads are taken out of it.

import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { Platform } from 'react-native';

import { pickedName } from '../../modules/picked-name';
import type { AnyEntry } from '../core/anyfile.ts';
import { localDay } from '../core/dates.ts';
import { bump, suffixOf, wanted, type Counter, type ExportFile } from '../core/readers.ts';
import { HOLDS, isTemporaryCopy, nameFor, NOT_READING, readingFrom, renumbered, room, takeZip, temporaryFolder, TOO_BIG, TOO_MUCH, whyNot, type Reading } from '../core/reading.ts';
import { listZip, readZipEntry, type ZipSource } from '../core/zip.ts';
import { load, save } from './store';

export type Download = {
  id: string;
  /** the file's name, as it arrived ("instagram-irene-2025-09-01.zip") */
  label: string;
  added: string;
  files: { name: string; stored: string; size: number }[];
  /** what was left out, and why */
  left: [string, number][];
};

function folder(): Directory {
  return new Directory(Paths.document, 'lifekeeper', 'downloads');
}

export async function loadDownloads(): Promise<Download[]> {
  return renumbered(await load<Download[]>('downloads', []));
}

/** The system's picker, for one or more files from Files, iCloud Drive or another app's folder. */
export async function pickDownloads(): Promise<File[]> {
  const picked = await File.pickFileAsync({ multipleFiles: true });
  if (picked.canceled) return [];
  for (const file of picked.result) {
    const name = await pickedName(file.uri); // on Android, where file.name is a number out of its address
    if (name) Object.defineProperty(file, 'name', { value: name });
  }
  return picked.result;
}

function fileSource(file: File): { source: ZipSource; close: () => void } {
  const handle = file.open();
  return {
    source: {
      size: handle.size ?? file.size,
      read: async (offset, length) => {
        handle.offset = offset;
        return handle.readBytes(length);
      },
    },
    close: () => handle.close(),
  };
}

/** A zip starts with "PK\x03\x04": how a zip is known when Android hands over a name without ".zip". */
async function looksLikeZip(file: File): Promise<boolean> {
  try {
    const handle = file.open();
    try {
      const start = await handle.readBytes(4);
      return start.length === 4 && start[0] === 0x50 && start[1] === 0x4b && start[2] === 0x03 && start[3] === 0x04;
    } finally {
      handle.close();
    }
  } catch {
    return false;
  }
}

export function newDownloadId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Takes in one picked file under `id`: the text parts of a zip, or the file itself if Selfkeeper reads it. What the
 * phone can hold is in core/reading.ts. The picked file itself is left to forgetPicked. */
export async function addDownload(
  id: string,
  file: File,
  existing: Download[],
  progress: (done: number, total: number) => void,
): Promise<Download> {
  const label = nameFor(file.name, existing.map((d) => d.label));
  const dir = new Directory(folder(), id);
  dir.create({ intermediates: true, idempotent: true });
  const left: Counter = new Map();
  const files: Download['files'] = [];
  const space = room(existing.reduce((sum, d) => sum + d.files.reduce((n, f) => n + f.size, 0), 0));
  try {
    if (suffixOf(file.name) === '.zip' || (!suffixOf(file.name) && (await looksLikeZip(file)))) {
      const { source, close } = fileSource(file);
      try {
        const keep = async (name: string, bytes: Uint8Array) => {
          const stored = `${files.length}.bin`;
          const out = new File(dir, stored);
          out.create({ overwrite: true });
          await out.write(bytes);
          files.push({ name: `${label}/${name}`, stored, size: bytes.length });
        };
        await takeZip(source, space, left, keep, progress);
      } finally {
        close();
      }
    } else if (!wanted(file.name)) bump(left, whyNot(file.name));
    else if (file.size > HOLDS.file) bump(left, TOO_BIG);
    else if (file.size > space) bump(left, TOO_MUCH);
    else {
      const copy = new File(dir, '0.bin');
      try {
        await file.copy(copy);
      } catch {
        copy.create({ overwrite: true }); // a file Android hands over from another app: read it, then write it
        await copy.write(await file.bytes());
      }
      files.push({ name: label, stored: '0.bin', size: file.size });
    }
  } catch (error) {
    dir.delete();
    throw error;
  }
  return { id, label, added: localDay(Date.now()), files, left: [...left] };
}

/** The files inside a picked one, or itself alone, for core/anyfile.ts, which looks into what no reader knows. When its copy is gone already,
 * the parts kept of it. `close` when done. */
export async function insideOf(file: File, d: Download): Promise<{ entries: AnyEntry[]; close: () => void }> {
  const nothing = () => undefined;
  if (!file.exists) return { entries: d.files.map((f) => ({ name: f.name.slice(d.label.length + 1) || f.name, size: f.size, read: () => new File(folder(), d.id, f.stored).bytes() })), close: nothing };
  if (suffixOf(file.name) !== '.zip' && (suffixOf(file.name) || !(await looksLikeZip(file)))) return { entries: [{ name: file.name, size: file.size, read: () => file.bytes() }], close: nothing };
  const { source, close } = fileSource(file);
  try {
    return { entries: (await listZip(source)).filter(({ name }) => !name.endsWith('/')).map((entry) => ({ name: entry.name, size: entry.size, read: () => readZipEntry(source, entry, HOLDS.file) })), close };
  } catch (error) {
    close();
    throw error;
  }
}

/** Whether this is a file I added before, to the last byte: its parts are the same size and have the same contents. */
export function sameAs(download: Download, existing: Download[]): Download | null {
  const sizes = (d: Download) => d.files.map((f) => f.size).sort((a, b) => a - b).join(' ');
  const contents = (d: Download) => d.files.map((f) => new File(folder(), d.id, f.stored).md5 ?? f.stored + d.id).sort().join(' ');
  const mine = sizes(download);
  const alike = existing.filter((d) => d.files.length && sizes(d) === mine);
  if (!alike.length) return null;
  const inside = contents(download);
  return alike.find((d) => contents(d) === inside) ?? null;
}

/** On iPhone the picker hands over temporary copies, so they go in every case: taken in, damaged or locked. On Android it
 * hands over my own files, which stay where they are. */
export function forgetPicked(picked: File[]): void {
  if (!isTemporaryCopy(Platform.OS)) return;
  for (const file of picked) {
    try {
      if (file.exists) file.delete();
    } catch {
      // it's already gone
    }
  }
}

/** What was left behind if the app closed in the middle: parts of a file that never came in, the picker's copies, a file
 * on its way from the computer. `list` is what I added, or null when everything goes; `never` is the file that was being
 * taken in. */
export function clearLeftovers(list: Download[] | null, never?: string): void {
  if (Platform.OS === 'web') return;
  const quietly = (work: () => void) => {
    try {
      work();
    } catch {
      // nothing there, or not ours to delete
    }
  };
  if (list) {
    const known = new Set(list.map((d) => d.id));
    quietly(() => {
      const dir = folder();
      if (!dir.exists) return;
      // an empty list may be one the phone failed to read: then only what is known to be half taken in goes
      for (const one of dir.list()) if (!known.has(one.name) && (known.size || one.name === never)) quietly(() => one.delete());
    });
  }
  quietly(() => {
    const at = temporaryFolder(Paths.cache.uri, Platform.OS);
    if (!at) return;
    for (const one of new Directory(at).list()) if (one instanceof Directory && one.name.endsWith('-Inbox')) quietly(() => one.delete());
  });
  forgetFetched();
  // earlier versions let the picture library keep copies of the photos I looked at; now none are made, so the old ones go
  void Image.clearDiskCache().catch(() => undefined);
}

/** The words of a file another app sent here: only for a note, which is small. */
export function sharedText(uri: string): Promise<string> {
  return new File(uri).text();
}

/** Files other apps sent here land in the app's own inbox. Each is a copy, and goes once I have answered for it. */
export function clearShared(): void {
  if (Platform.OS !== 'ios') return;
  try {
    const inbox = new Directory(Paths.document, 'Inbox');
    for (const one of inbox.exists ? inbox.list() : []) one.delete();
  } catch {
    // nothing there, or gone already
  }
}

export async function loadReading(): Promise<Reading> {
  return readingFrom(await load<unknown>('reading', NOT_READING));
}

export function saveReading(state: Reading): Promise<void> {
  return save('reading', state);
}

export async function saveDownloads(downloads: Download[]): Promise<void> {
  await save('downloads', downloads);
}

export function forgetDownload(download: Download): void {
  const dir = new Directory(folder(), download.id);
  if (dir.exists) dir.delete();
}

function fetched(): Directory {
  return new Directory(Paths.cache, 'lifekeeper', 'from-computer');
}

/** Downloads the file Selfkeeper on a computer offers on the home Wi-Fi (Send to my phone) into the app's cache, to be
 * taken in like a picked file. Only links checked by fromComputer() come here. */
export async function fetchFromComputer(url: string, name: string): Promise<File> {
  const dir = new Directory(fetched(), Date.now().toString(36));
  dir.create({ intermediates: true, idempotent: true });
  return File.downloadFileAsync(url, new File(dir, name));
}

/** The lines I said yes to, as a file of their own (core/anyfile.ts), to be taken in like a picked one. forgetFetched lets go of it. */
export async function linesFile(name: string, text: string): Promise<File> {
  const dir = new Directory(fetched(), Date.now().toString(36));
  dir.create({ intermediates: true, idempotent: true });
  const file = new File(dir, name);
  await file.write(text);
  return file;
}

/** The downloaded copy goes once it's taken in: what Selfkeeper keeps of it is with the other downloads. */
export function forgetFetched(): void {
  try {
    const dir = fetched();
    if (dir.exists) dir.delete();
  } catch {
    // it's only the cache
  }
}

/** Python sorts paths part by part ("a/b" before "a-b/c"); the files are read in that order, as on a computer. */
function byParts(a: string, b: string): number {
  const x = a.split('/');
  const y = b.split('/');
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return x.length - y.length;
}

/** Every kept file of every download, ready for readFiles. `at` is told whose part is about to be read, and `shut` that
 * one of them can't be opened. */
export function downloadFiles(downloads: Download[], at: (d: Download) => Promise<void> = async () => undefined, shut: () => void = () => undefined): ExportFile[] {
  return downloads
    .flatMap((d) =>
      d.files.map((f) => ({
        name: f.name,
        read: async () => {
          await at(d);
          try {
            return await new File(folder(), d.id, f.stored).bytes();
          } catch (error) {
            shut();
            throw error;
          }
        },
      })),
    )
    .sort((a, b) => byParts(a.name, b.name));
}
