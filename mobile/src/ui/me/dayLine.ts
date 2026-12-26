// My line about today, as the notebook on Me keeps it: as I type (after a short pause), and at once when I leave the
// field, the tab or the app, under mineKey.day(today). Next year it is that year's line under this day in other years.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { mineKey, said } from '../../core/mine.ts';
import { useLife } from '../LifeContext';

/** How long after the last key the line is kept. */
const PAUSE = 700;

export function useDayLine(today: string) {
  const { mine, setMine } = useLife();
  const [text, setText] = useState(() => said(mine, mineKey.day(today)) ?? '');
  // once I tapped the field, the way to a longer note stays, so a tap on it isn't lost when the field closes
  const [writing, setWriting] = useState(false);
  const [focused, setFocused] = useState(false);
  // words typed and not kept yet, and the day they belong to (a line typed before midnight stays on its own day)
  const pending = useRef<{ day: string; words: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keep = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const now = pending.current;
    pending.current = null;
    if (now) setMine(mineKey.day(now.day), now.words);
  }, [setMine]);

  // a new day: keep what was typed for the day before, then show the new day's line
  const shownDay = useRef(today);
  useEffect(() => {
    if (shownDay.current === today) return;
    keep();
    shownDay.current = today;
    setText(said(mine, mineKey.day(today)) ?? '');
  }, [today, mine, keep]);

  // changed or taken off on the day's own page: the notebook shows the same
  const kept = said(mine, mineKey.day(today)) ?? '';
  const shown = useRef(kept);
  useEffect(() => {
    if (shown.current === kept) return;
    shown.current = kept;
    if (!pending.current && !focused) setText(kept);
  }, [kept, focused]);

  // leaving the tab, the app going to the background, or the screen closing: keep it now
  useFocusEffect(useCallback(() => () => keep(), [keep]));
  useEffect(() => {
    const away = AppState.addEventListener('change', (state) => (state !== 'active' ? keep() : undefined));
    return () => {
      away.remove();
      keep();
    };
  }, [keep]);

  const change = (words: string) => {
    setText(words);
    pending.current = { day: today, words };
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(keep, PAUSE);
  };

  return {
    text,
    writing,
    focused,
    change,
    keep,
    focus: () => {
      setWriting(true);
      setFocused(true);
    },
    blur: () => {
      setFocused(false);
      keep();
    },
  };
}
