// Reading the files I add so that one too heavy for the phone never locks me out. Reading can end the app itself: the
// phone closes an app that takes too much memory, and no error reaches it. So the phone writes down which file it is
// about to read, and crosses it out once everything read is on screen and kept. If the app starts and finds that line,
// it leaves the file alone, opens with what was read before, and says which file it was (ui/add/Stopped.tsx).
//
// 1. "Reading this" is written before a file is read, and before a new one is taken in.
// 2. What was read replaces what was kept only after it has been on screen once: a life too heavy to show is never the
//    one the next start opens with.
// 3. A file I just added gets the blame before one that has been read before: the phone may close at a small old file
//    because of the big new one read just before it.
// 4. The other files are read without the one it stopped at. After two stops in a row nothing is read until I say so.
//
// data/imports.ts and ui/LifeContext.tsx run these rules on the phone; the tests run them on a disk that outlives the app.

import { isLifeFile } from './link.ts';
import { bump, HTML, HTML_PAGE, kept, wanted, type Counter, type FileLife } from './readers.ts';
import { listZip, readZipEntry, TooBig, type ZipSource } from './zip.ts';

/** A file I added, as much of it as these rules need. */
export type Added = { id: string; label: string };
/** `shown`: what it added when it was read before is still on screen, since nothing has been read again without it. */
export type Stopped = Added & { shown: boolean };

export type Reading = {
  /** the file being read or taken in right now: found at a start, it is where the app closed */
  at: Added | null;
  /** the files already begun in the same reading, `at` too */
  begun: string[];
  /** files that have never been read to the end */
  fresh: string[];
  /** files the app closed at: not read again until I ask */
  stopped: Stopped[];
  /** the name of a file the app closed at while taking it in, so nothing of it is kept */
  lost: string | null;
  /** how many times in a row the app closed while reading */
  inARow: number;
};

export const NOT_READING: Reading = { at: null, begun: [], fresh: [], stopped: [], lost: null, inARow: 0 };
/** After this many stops in a row, the other files wait until I ask. */
export const STOPS = 2;

const names = (value: unknown): string[] => (Array.isArray(value) ? value.filter((one): one is string => typeof one === 'string') : []);
const added = (value: unknown): value is Added =>
  typeof value === 'object' && value !== null && typeof (value as Added).id === 'string' && typeof (value as Added).label === 'string';

/** What was written down, whatever shape it is in. */
export function readingFrom(value: unknown): Reading {
  const data = (typeof value === 'object' && value !== null ? value : {}) as Partial<Reading>;
  return {
    at: added(data.at) ? { id: data.at.id, label: data.at.label } : null,
    begun: names(data.begun),
    fresh: names(data.fresh),
    stopped: (Array.isArray(data.stopped) ? data.stopped : []).filter(added).map((one) => ({ id: one.id, label: one.label, shown: !!one.shown })),
    lost: typeof data.lost === 'string' ? data.lost : null,
    inARow: Number(data.inARow) || 0,
  };
}

/** At the app's start: if it closed while reading, which file is left alone from now on. `list` is every file I added,
 * the oldest first. */
export function atStart(was: Reading, list: Added[]): Reading {
  const known = new Map(list.map((one) => [one.id, one]));
  const now: Reading = { ...was, at: null, begun: [], fresh: was.fresh.filter((id) => known.has(id)), stopped: was.stopped.filter((one) => known.has(one.id)) };
  if (!was.at) return now;
  now.inARow = was.inARow + 1;
  if (!known.has(was.at.id)) return { ...now, lost: was.at.label }; // it closed before the file was in
  const left = new Set(now.stopped.map((one) => one.id));
  const isNew = (id: string) => now.fresh.includes(id) && !left.has(id);
  const newest = list.findLast((one) => isNew(one.id) && was.begun.includes(one.id));
  const blamed = isNew(was.at.id) || !newest ? was.at.id : newest.id;
  if (left.has(blamed)) return now;
  return { ...now, stopped: [...now.stopped, { id: blamed, label: (known.get(blamed) as Added).label, shown: !now.fresh.includes(blamed) }] };
}

/** The files that are read: every one but those the app closed at. A newer file from Selfkeeper on a computer stands in
 * place of an older one, which stays until the newer one has been read to the end. */
export function open<T extends Added>(state: Reading, list: T[]): T[] {
  const left = new Set(state.stopped.map((one) => one.id));
  const some = list.filter((one) => !left.has(one.id));
  const newest = some.findLast((one) => isLifeFile(one.label));
  return some.filter((one) => one === newest || !isLifeFile(one.label));
}

/** The older files from a computer that a newer one, read to the end, has taken the place of: they can go. */
export function outdated<T extends Added>(state: Reading, list: T[]): T[] {
  const newest = open(state, list).find((one) => isLifeFile(one.label));
  if (!newest || state.fresh.includes(newest.id)) return [];
  return list.slice(0, list.indexOf(newest)).filter((one) => isLifeFile(one.label));
}

/** Whether some file has never been read and the app no longer tries by itself. */
export function waits(state: Reading, list: Added[]): boolean {
  return state.inARow >= STOPS && open(state, list).some((one) => state.fresh.includes(one.id));
}

/**
 * Whether the files are read again at a start, after the app has opened. `readers` is the readers' number in what was
 * kept (null when nothing was), `now` the number today. Never after two stops in a row, and never when what is on
 * screen holds more than reading would give: a file it closed at that had been read before.
 */
export function readsAtStart(state: Reading, list: Added[], readers: number | null, now: number): boolean {
  const some = open(state, list);
  if (!some.length || state.inARow >= STOPS || state.stopped.some((one) => one.shown)) return false;
  return readers !== now || some.some((one) => state.fresh.includes(one.id));
}

/**
 * Whether the files here are read once more before a newer file from my computer takes the place of the old one. What was kept by an older
 * Selfkeeper doesn't say who each chat is with by its number, only the old file does, and what I wrote about somebody, or a chat I took out,
 * follows by that number (same.ts: carryOver, stillOut). After an update the start reads them anyway; this is for a file that comes first.
 */
export function readsBefore(state: Reading, list: Added[], readers: number | null, now: number): boolean {
  return readers !== null && readers !== now && state.inARow < STOPS && !state.stopped.some((one) => one.shown)
    && open(state, list).some((one) => isLifeFile(one.label) && !state.fresh.includes(one.id));
}

/** "Try again": the file is read with the rest, and is the one left alone if the app closes once more. Without a file,
 * the ones that waited are read. */
export function again(state: Reading, id?: string): Reading {
  const file = state.stopped.find((one) => one.id === id);
  if (!file) return state;
  return {
    ...state,
    stopped: state.stopped.filter((one) => one !== file),
    fresh: file.shown ? state.fresh : [...state.fresh.filter((one) => one !== file.id), file.id],
  };
}

/** What reading needs from the phone. */
export type Shelf<T extends Added> = {
  /** writes down where reading is; done only when it is on the disk */
  write(state: Reading): Promise<void>;
  /** reads the files together, calling `at` before each one's parts, and `shut` for a part that is kept and can't be opened */
  read(list: T[], at: (one: T) => Promise<void>, shut: () => void): Promise<FileLife>;
  /** puts it on screen; done once it is there */
  show(life: FileLife): Promise<void>;
  /** keeps it for the next start */
  keep(life: FileLife): Promise<void>;
  /** whether everything was deleted meanwhile: nothing more is shown or written */
  gone(): boolean;
};

/** Reads every file but the ones the app closed at. Gives what they say and where that leaves things, or null when
 * everything was deleted meanwhile. */
export async function readSafely<T extends Added>(was: Reading, list: T[], shelf: Shelf<T>): Promise<{ life: FileLife; state: Reading } | null> {
  let state: Reading = { ...was, at: null, begun: [] };
  const write = async (next: Reading) => {
    state = next;
    if (!shelf.gone()) await shelf.write(next);
  };
  const some = open(state, list);
  let stuck: unknown = null;
  let [asked, closed] = [0, 0];
  try {
    const life = await shelf.read(some, async (one) => {
      asked += 1;
      if (state.at?.id === one.id) return;
      try {
        await write({ ...state, at: { id: one.id, label: one.label }, begun: [...state.begun.filter((id) => id !== one.id), one.id] });
      } catch (error) {
        stuck = error; // the readers pass over what they can't read; this is not the file's fault
        throw error;
      }
    }, () => void (closed += 1));
    if (stuck) throw stuck; // a phone that can't write the line down (full, say) must not read, or lose what it has
    if (asked && closed === asked) throw new Error('None of the kept files could be opened.'); // then what was read before stays
    if (shelf.gone()) return null;
    await shelf.show(life);
    if (shelf.gone()) return null;
    await shelf.keep(life);
    const read = new Set(some.map((one) => one.id));
    await write({ ...state, at: null, begun: [], inARow: 0, fresh: state.fresh.filter((id) => !read.has(id)), stopped: state.stopped.map((one) => ({ ...one, shown: false })) });
    return shelf.gone() ? null : { life, state };
  } catch (error) {
    if (state.at) await write({ ...state, at: null, begun: [] }).catch(() => undefined); // an error is not a stop: the app is still here
    throw error;
  }
}

// ---------- how much a phone holds ----------

const MB = 1024 * 1024;
/** One file is in memory whole while it is read, and takes several times its size there. Chats wait in memory until every
 * file is read, so there is a limit on one zip's parts together, and on everything I added. */
export const HOLDS = { file: 150 * MB, zip: 250 * MB, all: 500 * MB };
export const TOO_BIG = 'files too big for the phone (Selfkeeper on a computer reads them)';
export const TOO_MUCH = 'files more than the phone can hold at once (Selfkeeper on a computer reads them)';
export const NOT_READ = 'photos, videos and other files Selfkeeper doesn’t read';
export const DAMAGED = 'damaged or locked files in a zip';
/** Why a file isn't read, by its name. */
export const whyNot = (name: string): string => (HTML_PAGE.test(name) ? HTML : NOT_READ);

/** How much of a zip, or of one file, still fits when `held` bytes are kept already. */
export const room = (held: number) => Math.max(0, Math.min(HOLDS.zip, HOLDS.all - held));

/** Takes the parts Selfkeeper reads out of a zip, the small ones first, so one huge file never keeps the rest out. The
 * sizes that count are the real ones. A damaged part is left out; a zip with nothing but such parts fails. */
export async function takeZip(
  source: ZipSource,
  space: number,
  left: Counter,
  keep: (name: string, bytes: Uint8Array) => Promise<void>,
  progress: (done: number, total: number) => void = () => undefined,
): Promise<void> {
  const entries = (await listZip(source)).filter((entry) => !entry.name.endsWith('/'));
  const parts = [];
  for (const entry of entries) {
    if (!kept(entry.name, left)) continue;
    if (wanted(entry.name)) parts.push(entry);
    else bump(left, whyNot(entry.name));
  }
  parts.sort((a, b) => a.size - b.size);
  let used = 0;
  let took = 0;
  let failed: unknown = null;
  for (const [i, entry] of parts.entries()) {
    if (i % 25 === 0) progress(i, parts.length);
    if (Math.max(entry.size, entry.method === 0 ? entry.compressedSize : 0) > HOLDS.file) {
      bump(left, TOO_BIG);
      continue;
    }
    if (entry.size > space - used) {
      bump(left, TOO_MUCH);
      continue;
    }
    let bytes: Uint8Array;
    try {
      bytes = await readZipEntry(source, entry, Math.min(HOLDS.file, space - used));
    } catch (error) {
      failed ??= error;
      bump(left, error instanceof TooBig ? TOO_BIG : DAMAGED);
      continue;
    }
    await keep(entry.name, bytes);
    used += bytes.length;
    took += 1;
  }
  progress(parts.length, parts.length);
  if (!took && failed && !(failed instanceof TooBig)) throw failed;
}

// a file from the computer keeps both parts of its ending: "irene (2).selfkeeper.json" is still known as one
const ENDING = /(?:\.(?:selfkeeper|lifekeeper))?\.[a-z0-9]+$/i;

/** The name a file is kept under: its own, or with a number when I have one of that name already: "result (2).json". The
 * number goes before the ending, which says how the file is read. */
export function nameFor(name: string, taken: Iterable<string>): string {
  const known = new Set(taken);
  if (!known.has(name)) return name;
  const ending = ENDING.exec(name)?.[0] ?? '';
  const stem = name.slice(0, name.length - ending.length);
  for (let n = 2; ; n++) if (!known.has(`${stem} (${n})${ending}`)) return `${stem} (${n})${ending}`;
}

/** The files I added, with the names earlier versions gave a second one of the same name put right: "result.json (2)" had
 * no ending any reader knows, so it was kept and never read. */
export function renumbered<T extends { label: string; files: { name: string }[] }>(list: T[]): T[] {
  return list.map((one) => {
    const old = /^(.+\.[a-z0-9]+) \(\d+\)$/i.exec(one.label);
    if (!old) return one;
    const label = nameFor(old[1], [old[1], ...list.filter((other) => other !== one).map((other) => other.label)]);
    return { ...one, label, files: one.files.map((file) => ({ ...file, name: file.name.startsWith(one.label) ? label + file.name.slice(one.label.length) : file.name })) };
  });
}

/** Whether a file that no reader knew may be of a service Selfkeeper has never seen, so that it is worth looking into (anyfile.ts). The HTML
 * version of a download it knows, or one too big for a phone, has its own words. */
export const maybeUnknown = (left: [string, number][]): boolean => !left.some(([why]) => why === HTML || why === TOO_BIG || why === TOO_MUCH);

/** What I should know about one file after it was taken in, or null when all of it is in: it was in already (`same` is the
 * name it has there, `unread` when the app closed at it), nothing in it is read, some of it is too much for a phone, or
 * some of it, or all, is HTML. */
export function aboutFile(name: string, file: { files: unknown[]; left: [string, number][] }, same: string | null, unread = false): string | null {
  const heavy = file.left.reduce((n, [why, times]) => n + (why === TOO_BIG || why === TOO_MUCH ? times : 0), 0);
  const computer = 'Selfkeeper on a computer can read it, and Send to my phone brings it here.';
  if (same && unread) return `${name} is here already, but not read: Selfkeeper closed while reading it. "Try again" on this screen reads it.`;
  if (same) return `${name} is in already${same === name ? '' : `, as ${same}`}. Nothing new came in.`;
  const html = file.left.reduce((n, [why, times]) => n + (why === HTML ? times : 0), 0);
  const json = 'Selfkeeper reads the JSON version: I ask for the download once more, and where it says format, I choose JSON.';
  if (!file.files.length && !heavy) return html ? `${name} is the HTML version of a download, made for looking at. ${json}` : `Selfkeeper found nothing it reads in ${name}.`;
  if (!file.files.length) return `${name} is too big for the phone. ${computer}`;
  if (heavy) return `${heavy === 1 ? 'One file' : `${heavy} files`} inside ${name} didn't fit on the phone. ${computer}`;
  return html ? `${html === 1 ? 'One part' : `${html} parts`} of ${name} came as HTML. ${json}` : null;
}

/** Whether a picked file is a temporary copy made for the app, which goes once the app is done with it, whatever came of
 * it: an iPhone's picker always hands over a copy. On Android it hands over my own file, which is never touched. */
export const isTemporaryCopy = (os: string): boolean => os === 'ios';

/** The folder where an iPhone's picker leaves its copies, from the app's cache folder: ".../Library/Caches/" sits beside
 * ".../tmp/". Null when the folder isn't where an iPhone keeps it. */
export function temporaryFolder(cache: string, os: string): string | null {
  const at = cache.indexOf('/Library/Caches');
  return os === 'ios' && at > 0 ? `${cache.slice(0, at)}/tmp/` : null;
}
