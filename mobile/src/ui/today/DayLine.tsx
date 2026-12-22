// One line about today: a line in a diary, not a search. What I type is kept as I type (after a short pause, and at once
// when I leave the field, the tab or the app), under mineKey.day(today), and next year it is that year's line under
// This day, every year. It looks like a page of a notebook, not like the Ask field on Me: no frame, no search icon, a
// ruled line under the words.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, TextInput, View } from 'react-native';

import { mineKey, said } from '../../core/mine.ts';
import { keptLine } from '../../core/thisday.ts';
import { Icon, T } from '../kit';
import { useLife } from '../LifeContext';
import { useColors } from '../theme';

/** How long after the last key the line is kept. */
const PAUSE = 700;

export function DayLine({ today }: { today: string }) {
  const c = useColors();
  const { mine, setMine } = useLife();
  const [text, setText] = useState(() => said(mine, mineKey.day(today)) ?? '');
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

  return (
    <View style={[styles.page, { backgroundColor: c.note }]}>
      <View style={[styles.ruled, { borderBottomColor: c.line }]}>
        <Icon name="note" size={17} color={c.soft} />
        <TextInput
          style={[styles.input, { color: c.ink }]}
          value={text}
          onChangeText={change}
          onBlur={keep}
          placeholder="One line about today"
          placeholderTextColor={c.soft}
          accessibilityLabel="One line about today"
          accessibilityHint="Kept as I type. Next year it shows under this year"
          multiline
          maxLength={400}
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          onSubmitEditing={keep}
        />
      </View>
      {text.trim() ? (
        <T kind="tiny" soft>
          {keptLine(today)}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { borderRadius: 18, borderCurve: 'continuous', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12, gap: 8 },
  ruled: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, minHeight: 52 },
  input: { flex: 1, fontSize: 18, lineHeight: 25, paddingVertical: 12 },
});
