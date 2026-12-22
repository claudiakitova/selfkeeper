// How the app's small files are saved so that nothing I typed is lost. data/store.ts runs these rules on the phone's
// own disk; they are here, apart from the phone, so the tests can run them on a disk that fails the way a phone's does.
//
// 1. Saves of one name take turns. Two at once shared the file being written: the second found it already moved, and
//    on an iPhone "move over the old file" takes the old file away before it looks for the new one. The file was gone.
// 2. Of the saves waiting for one name only the newest is written: each one holds everything.
// 3. Reading waits for the saves of that name. If the phone died between taking the old file away and putting the new
//    one in its place, the new one is read.
// 4. "Delete everything" waits for what is being saved, so nothing lands after it. A save asked while it runs is dropped,
//    and a read asked while it runs waits and finds nothing.
// 5. Each step on the disk has a time limit: a stuck write fails instead of holding up every save and the delete.

/** The app's own folder on the phone, as much of it as saving needs. A file is named without its folder. */
export interface Disk {
  exists(file: string): boolean;
  read(file: string): Promise<string>;
  /** A new file with `text` in it, in place of any file of that name. */
  write(file: string, text: string): Promise<void>;
  /** `from` becomes `to`, in place of any file of that name. */
  move(from: string, to: string): Promise<void>;
  /** Everything the app kept is deleted. */
  clear(): void;
}

export interface Keeper {
  /** `value` as it is now, kept under `name`. Fails only if the phone could not write it; the old file then stays. */
  save(name: string, value: unknown): Promise<void>;
  /** What is kept under `name`, or `fallback` when there is nothing readable. */
  load<T>(name: string, fallback: T): Promise<T>;
  /** "Delete everything": after what is being saved has finished. */
  forget(): Promise<void>;
  /** How many times everything was deleted. What was typed before the last time must not be written after it. */
  forgotten(): number;
}

/** How long one step on the disk may take before it counts as failed, so a stuck write never holds up the rest. */
export const STEP_LIMIT = 5000;

/** `work`, or a failure once it has taken longer than `ms`. */
function inTime<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('the phone took too long to save')), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

export function keeper(disk: Disk, limit = STEP_LIMIT): Keeper {
  const turns = new Map<string, Promise<void>>(); // the last save asked for each name, while it is not finished
  const newest = new Map<string, number>();
  const results = new Map<string, Promise<void>>(); // what the newest save of each name answers its caller
  let asked = 0;
  let forgets = 0;
  let forgetting: Promise<void> | null = null; // "Delete everything" while it runs

  function save(name: string, value: unknown): Promise<void> {
    // asked while everything is being deleted: it belongs to the life that is going, so it is not kept
    if (forgetting) return Promise.resolve();
    const text = JSON.stringify(value); // as it is now, whatever it becomes while it waits
    const mine = ++asked;
    newest.set(name, mine);
    const file = `${name}.json`;
    const next = `${name}.next.json`;
    const turn = (turns.get(name) ?? Promise.resolve()).then(async () => {
      if (newest.get(name) !== mine) return; // a newer save is waiting, and it holds everything this one does
      // the last save took the old file away and then failed: its new file is the only good copy, so it goes in place
      // before this save writes over it
      if (!disk.exists(file) && disk.exists(next)) {
        try {
          JSON.parse(await inTime(disk.read(next), limit));
          await inTime(disk.move(next, file), limit);
        } catch {
          // half written: nothing to keep
        }
      }
      await inTime(disk.write(next, text), limit);
      await inTime(disk.move(next, file), limit);
    });
    const settled = turn.catch(() => undefined); // a save that failed does not stop the next one
    turns.set(name, settled);
    void settled.then(() => {
      if (turns.get(name) === settled) turns.delete(name);
    });
    // a caller whose save was skipped hears how the newer one that holds its words went
    const result: Promise<void> = turn.then(() => {
      const later = results.get(name);
      return later && later !== result ? later : undefined;
    });
    results.set(name, result);
    void result.catch(() => undefined).then(() => {
      if (results.get(name) === result) results.delete(name);
    });
    return result;
  }

  async function load<T>(name: string, fallback: T): Promise<T> {
    if (forgetting) await forgetting; // nothing from before "Delete everything" is read during it
    await turns.get(name);
    for (const file of [`${name}.json`, `${name}.next.json`]) {
      try {
        if (disk.exists(file)) return JSON.parse(await inTime(disk.read(file), limit)) as T;
      } catch {
        // unreadable, or half written when the phone died: the other one, or nothing
      }
    }
    return fallback;
  }

  function forget(): Promise<void> {
    if (forgetting) return forgetting;
    forgets += 1;
    forgetting = (async () => {
      // every save waits at most a step's time per step, so this ends even if the phone is stuck
      while (turns.size) await Promise.all([...turns.values()]);
      disk.clear();
    })().finally(() => {
      forgetting = null;
    });
    return forgetting;
  }

  return { save, load, forget, forgotten: () => forgets };
}
