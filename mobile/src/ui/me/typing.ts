// Words I'm typing into a field that are never lost if I leave the screen: kept a moment after I stop typing and at once
// when I leave, until I save or clear them (core/about.ts: withTyping). The same care as a note's draft (app/note.tsx).
// On the made-up life they are kept only until the app closes, like everything typed there. Every field of one store
// shares one copy of it, written only when a field's words change (core/typing.ts).

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { type Typing } from '../../core/about.ts';
import { typingKeeper, type KeptTyping } from '../../core/typing.ts';
import { forgotten, load, save } from '../../data/store';

const typing = typingKeeper({
  load: (name) => load<Typing>(name, {}),
  save: (name, kept) => void save(name, kept),
  forgotten,
});

/**
 * A field's words for `key` in the store `name` ("about-typing", "self-typing"), starting from `saved` (what is kept
 * now) or from what I left typed last time. Returns the words, a setter, whether they came back from last time, and
 * `done` to call after saving or clearing, which forgets the typing. A field for another `key` is another component (give
 * it a React key), so each starts fresh. `held` tells which words are never kept half typed, or brought back: the ones that may
 * mean I'm in danger (ui/ahead/writing.tsx).
 */
export function useTyping(name: string, key: string, saved: string, sample: boolean, held?: (words: string) => boolean) {
  const [words, setWords] = useState(saved);
  const [cameBack, setCameBack] = useState(false);
  const store = useRef<KeptTyping | null>(null); // null until read: nothing is written over typing not yet read
  const now = useRef(saved);
  const finished = useRef(false);
  const touched = useRef(false); // a field I never typed in keeps nothing, and follows what is saved
  const holds = useRef(held);
  useEffect(() => {
    holds.current = held;
  }, [held]);

  useEffect(() => {
    let live = true;
    store.current = null;
    void typing.open(name, sample).then((kept) => {
      if (!live) return;
      store.current = kept;
      let left = kept.left(key);
      if (left !== null && holds.current?.(left)) {
        kept.done(key);
        left = null;
      }
      if (left !== null && left.trim() && left.trim() !== saved.trim()) {
        now.current = left;
        setWords(left);
        touched.current = true;
        setCameBack(true);
      } else if (!touched.current) {
        now.current = saved;
        setWords(saved);
      }
    });
    return () => {
      live = false;
    };
  }, [name, key, saved, sample]);

  const keep = useCallback(() => {
    if (!store.current || finished.current || !touched.current) return;
    if (holds.current?.(now.current)) store.current.done(key);
    else store.current.keep(key, now.current, saved);
  }, [key, saved]);

  const change = useCallback((text: string) => {
    touched.current = true;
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
    touched.current = false;
    store.current?.done(key);
    setCameBack(false); // what came back is saved or gone: the line about it goes too, on a screen that stays open
  }, [key]);

  return { words, setWords: change, cameBack, done };
}

/** Which of these fields, by their keys in one store and with a space between them, have words I typed and haven't kept. Looked at
 * each time I come to the screen, and once more when the page I came from has closed. */
export function useLeftTyped(name: string, keys: string, sample: boolean): string {
  const [left, setLeft] = useState('');
  useFocusEffect(
    useCallback(() => {
      let live = true;
      const look = () =>
        void typing.open(name, sample).then((kept) => {
          if (live) setLeft(keys.split(' ').filter((key) => kept.left(key)?.trim()).join(' '));
        });
      look();
      const again = setTimeout(look, 900);
      return () => {
        live = false;
        clearTimeout(again);
      };
    }, [name, keys, sample]),
  );
  return left;
}
