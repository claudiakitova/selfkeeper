// How the app's small files are saved so that nothing I typed is lost. data/store.ts runs these rules on the phone's
// own disk; they are here, apart from the phone, so the tests can run them on a disk that fails the way a phone's does.
//
// 1. Saves of one name take turns. Two at once shared the file being written: the second found it already moved, and
//    on an iPhone "move over the old file" takes the old file away before it looks for the new one. The file was gone.
// 2. Of the saves waiting for one name only the newest is written: each one holds everything.
// 3. Reading waits for the saves of that name. If the phone died between taking the old file away and putting the new
//    one in its place, the new one is read.
// 4. "Delete everything" waits for what is being saved, so nothing lands after it.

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

export function keeper(disk: Disk): Keeper {
  const turns = new Map<string, Promise<void>>(); // the last save asked for each name, while it is not finished
  const newest = new Map<string, number>();
  let asked = 0;
  let forgets = 0;

  function save(name: string, value: unknown): Promise<void> {
    const text = JSON.stringify(value); // as it is now, whatever it becomes while it waits
    const mine = ++asked;
    newest.set(name, mine);
    const turn = (turns.get(name) ?? Promise.resolve()).then(async () => {
      if (newest.get(name) !== mine) return; // a newer save is waiting, and it holds everything this one does
      await disk.write(`${name}.next.json`, text);
      await disk.move(`${name}.next.json`, `${name}.json`);
    });
    const settled = turn.catch(() => undefined); // a save that failed does not stop the next one
    turns.set(name, settled);
    void settled.then(() => {
      if (turns.get(name) === settled) turns.delete(name);
    });
    return turn;
  }

  async function load<T>(name: string, fallback: T): Promise<T> {
    await turns.get(name);
    for (const file of [`${name}.json`, `${name}.next.json`]) {
      try {
        if (disk.exists(file)) return JSON.parse(await disk.read(file)) as T;
      } catch {
        // unreadable, or half written when the phone died: the other one, or nothing
      }
    }
    return fallback;
  }

  async function forget(): Promise<void> {
    forgets += 1;
    while (turns.size) await Promise.all([...turns.values()]);
    disk.clear();
  }

  return { save, load, forget, forgotten: () => forgets };
}
