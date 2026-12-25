// One line about today: a line in a diary, not a search. What I type is kept as I type (after a short pause, and at once
// when I leave the field, the tab or the app), under mineKey.day(today), and next year it is that year's line under
// this day in other years. It is the one place to write on Today: a line, and from it a longer note dated today, or
// today's own page. It looks like a page of a notebook, not like the Ask field on Me: no frame, no search icon, a
// ruled line under the words.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Keyboard, StyleSheet, TextInput, View } from 'react-native';

import { mineKey, said } from '../../core/mine.ts';
import { keptLine } from '../../core/thisday.ts';
import { Icon, Pill, T } from '../kit';
import { useLife } from '../LifeContext';
import { goTo } from '../go';
import { useColors } from '../theme';
import { Link } from './Memory';

/** How long after the last key the line is kept. */
const PAUSE = 700;

export function DayLine({ today }: { today: string }) {
  const c = useColors();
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
          onFocus={() => {
            setWriting(true);
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
            keep();
          }}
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
        {focused && text.trim() ? <Pill title="Done" onPress={() => { keep(); Keyboard.dismiss(); }} /> : null}
      </View>
      {text.trim() ? (
        <T kind="tiny" soft>
          {keptLine(today)}
        </T>
      ) : null}
      {writing || text.trim() ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 20 }}>
          <Link title="Write a longer note" hint="Opens a note dated today" onPress={() => goTo({ pathname: '/note', params: { date: today } })} />
          {text.trim() ? <Link title="See today" hint="Opens today’s page" onPress={() => goTo({ pathname: '/day/[day]', params: { day: today } })} /> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { borderRadius: 18, borderCurve: 'continuous', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12, gap: 8 },
  ruled: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, minHeight: 52 },
  input: { flex: 1, fontSize: 18, lineHeight: 25, paddingVertical: 12 },
});
