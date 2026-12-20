// What I'm typing in the app's fields, kept so it is never lost (ui/me/typing.ts shows it; the rule for one field is
// withTyping in core/about.ts). A store such as "chapter-name-typing" has a field for every chapter on the screen at
// once, so the fields of one store share one copy of it: each changes only its own words in it, and it is written only
// when they change. Before, every field held its own copy and wrote all of it, over what another field had just kept.

import { typed, withTyping, type Typing } from './about.ts';

/** Where the typing is kept: the phone, through data/store.ts. */
export interface TypingDisk {
  load(name: string): Promise<Typing>;
  save(name: string, typing: Typing): void;
  /** How many times everything was deleted: what was typed before the last time is never written after it. */
  forgotten(): number;
}

/** One store's typing, for a field that has opened it. */
export interface KeptTyping {
  /** What I left typed for `key` last time, or null. */
  left(key: string): string | null;
  /** Keeps `words` for `key`, or forgets them when they are empty or what is saved already. */
  keep(key: string, words: string, saved: string): void;
  /** After the field was saved or cleared: its typing is forgotten. */
  done(key: string): void;
}

type Shared = { life: number; typing: Typing; read: Promise<void> };

export function typingKeeper(disk: TypingDisk) {
  const mine = new Map<string, Shared>();
  const madeUp = new Map<string, Shared>(); // the made-up life's typing: never written to the phone

  /** The store `name`, read from the phone once for every field that opens it. `sample`: the made-up life. */
  async function open(name: string, sample: boolean): Promise<KeptTyping> {
    const stores = sample ? madeUp : mine;
    const life = disk.forgotten();
    let found = stores.get(name);
    if (!found || found.life !== life) {
      const fresh: Shared = { life, typing: {}, read: Promise.resolve() };
      if (!sample) {
        fresh.read = disk.load(name).then(
          (kept) => {
            if (kept && typeof kept === 'object' && !Array.isArray(kept)) fresh.typing = kept;
          },
          () => undefined, // unreadable: nothing was typed
        );
      }
      stores.set(name, fresh);
      found = fresh;
    }
    const store = found;
    await store.read;

    const write = (next: Typing) => {
      if (store.life !== disk.forgotten()) return; // everything was deleted since: it is not written back
      store.typing = next;
      if (!sample) disk.save(name, next);
    };
    return {
      left: (key) => typed(store.typing, key),
      keep(key, words, saved) {
        const next = withTyping(store.typing, key, words, saved);
        if (typed(next, key) !== typed(store.typing, key)) write(next);
      },
      done(key) {
        if (!Object.hasOwn(store.typing, key)) return;
        const { [key]: _, ...rest } = store.typing;
        write(rest);
      },
    };
  }

  return { open };
}
