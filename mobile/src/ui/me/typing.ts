// Words I'm typing into a field that are never lost if I leave the screen: kept a moment after I stop typing and at once
// when I leave, until I save or clear them (core/about.ts: withTyping). The same care as a note's draft (app/note.tsx).
// On the made-up life they are kept only until the app closes, like everything typed there.

import { useCallback, useEffect, useRef, useState } from 'react';

import { typed, withTyping, type Typing } from '../../core/about.ts';
import { load, save } from '../../data/store';

/** The made-up life's typing: never written to the phone. */
const sampleTyping: Record<string, Typing> = {};

/**
 * A field's words for `key` in the store `name` ("about-typing", "self-typing"), starting from `saved` (what is kept
 * now) or from what I left typed last time. Returns the words, a setter, whether they came back from last time, and
 * `done` to call after saving or clearing, which forgets the typing. A field for another `key` is another component (give
 * it a React key), so each starts fresh.
 */
export function useTyping(name: string, key: string, saved: string, sample: boolean) {
  const [words, setWords] = useState(saved);
  const [cameBack, setCameBack] = useState(false);
  const all = useRef<Typing | null>(null); // null until loaded: nothing is written over typing not yet read
  const now = useRef(saved);
  const finished = useRef(false);

  useEffect(() => {
    let live = true;
    const got = sample ? Promise.resolve(sampleTyping[name] ?? {}) : load<Typing>(name, {});
    void got.then((kept) => {
      if (!live) return;
      all.current = kept && typeof kept === 'object' ? kept : {};
      const left = typed(all.current, key);
      if (left !== null && left.trim() && left.trim() !== saved.trim()) {
        now.current = left;
        setWords(left);
        setCameBack(true);
      }
    });
    return () => {
      live = false;
    };
  }, [name, key, saved, sample]);

  const write = useCallback(
    (next: Typing) => {
      all.current = next;
      if (sample) sampleTyping[name] = next;
      else void save(name, next);
    },
    [name, sample],
  );

  const keep = useCallback(() => {
    if (!all.current || finished.current) return;
    write(withTyping(all.current, key, now.current, saved));
  }, [key, saved, write]);

  const change = useCallback((text: string) => {
    finished.current = false; // typing again after a save is kept again
    now.current = text;
    setWords(text);
  }, []);

  useEffect(() => {
    const later = setTimeout(keep, 400);
    return () => clearTimeout(later);
  }, [words, keep]);
  useEffect(() => keep, [keep]); // at once when I leave

  /** After saving or clearing: the typing is forgotten. */
  const done = useCallback(() => {
    finished.current = true;
    if (!all.current) return;
    const { [key]: _, ...rest } = all.current;
    write(rest);
  }, [key, write]);

  return { words, setWords: change, cameBack, done };
}
