// Lines of my life, as an answer shows them: each with its kind's icon and color, its date and its words. Every line
// opens the month (or year) it's from; a line about a person opens that person's page.

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Entry } from '../../core/ask.ts';
import { when } from '../../core/dates.ts';
import { Button, Group, Icon, IconTile, T, type IconName } from '../kit';
import { useColors, type Hue } from '../theme';

/** Each kind of line with its icon and color, as months show them. */
const LOOK: Record<string, [IconName, Hue]> = {
  'my note': ['note', 'note'],
  diary: ['diary', 'note'],
  'Facebook post': ['post', 'post'],
  'Instagram post': ['post', 'post'],
  'X post': ['post', 'post'],
  'Instagram story': ['camera', 'post'],
  comment: ['post', 'post'],
  trip: ['trip', 'trip'],
  calendar: ['calendar', 'calendar'],
  LinkedIn: ['work', 'work'],
  'book read': ['book', 'book'],
  'Keep note': ['note', 'note'],
  'AI chat': ['ai', 'time'],
  chat: ['message', 'people'],
  person: ['person', 'people'],
  messages: ['message', 'people'],
  photos: ['photo', 'photo'],
  'location history': ['visited', 'place'],
  period: ['cycle', 'mood'],
  mood: ['mood', 'mood'],
  time: ['time', 'time'],
  searches: ['search', 'search'],
  music: ['music', 'music'],
  watched: ['watch', 'watch'],
  sleep: ['moon', 'time'],
  steps: ['visited', 'place'],
};

/** A kind in plainer words, where its own name needs knowing the service. */
const NAMED: Record<string, string> = { 'Keep note': 'Google Keep note', time: 'time tracker', 'location history': 'Google Maps history' };

/** Lines on their own card, or `bare` inside a card that's already there. */
export function Lines({ entries, numbered, big, bare }: { entries: Entry[]; numbered?: boolean; big?: boolean; bare?: boolean }) {
  const rows = entries.map((entry, i) => (
    <Line
      key={`${entry.day}${entry.kind}${i}`}
      entry={entry}
      n={numbered ? i + 1 : undefined}
      last={i === entries.length - 1}
      big={big}
    />
  ));
  return bare ? <View>{rows}</View> : <Group>{rows}</Group>;
}

/** More lines that match, folded until asked for: long lists wait until they're wanted. */
export function More({ entries }: { entries: Entry[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button title={open ? 'Show fewer' : `Show ${entries.length} more that match`} kind="quiet" onPress={() => setOpen(!open)} />
      {open ? <Lines entries={entries} /> : null}
    </>
  );
}

/** One line of a life: its kind's icon, the date and kind, and the words. It opens the month (or year) it's from. */
function Line({ entry, n, last, big }: { entry: Entry; n?: number; last?: boolean; big?: boolean }) {
  const c = useColors();
  const [icon, tint] = LOOK[entry.kind] ?? ['note', 'plain'];
  // "Leo Hart: first message Mar 14, 2021, ..." is about Leo Hart
  const person = entry.kind === 'person' && entry.text.includes(': ') ? entry.text.slice(0, entry.text.indexOf(': ')) : null;
  const open = () =>
    person
      ? router.push({ pathname: '/person/[name]', params: { name: person } })
      : router.push(entry.day.length >= 7 ? `/month/${entry.day.slice(0, 7)}` : `/year/${entry.day}`);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${n ? `${n}. ` : ''}${when(entry.day)}, ${NAMED[entry.kind] ?? entry.kind}. ${entry.text}`}
      accessibilityHint={person ? `Opens ${person}'s page` : entry.day.length >= 7 ? 'Opens that month' : 'Opens that year'}
      onPress={open}
      style={({ pressed }) => [styles.line, { backgroundColor: pressed ? c.field : 'transparent' }]}
    >
      <IconTile name={icon} tint={tint} size={30} />
      <View style={[styles.words, { borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
        <T kind="small">
          {n ? <T kind="small" style={{ color: c.accent, fontWeight: '700' }}>{`[${n}]  `}</T> : null}
          <T kind="small" style={{ fontWeight: '700' }}>
            {when(entry.day)}
          </T>
          <T kind="small" soft>{`  ${NAMED[entry.kind] ?? entry.kind}`}</T>
        </T>
        <T kind={big ? 'body' : 'small'} lines={big ? undefined : 4}>
          {entry.text}
        </T>
      </View>
      <View style={{ paddingTop: 14 }}>
        <Icon name="chevron" size={14} color={c.faint} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingLeft: 16, paddingRight: 16, paddingTop: 12 },
  words: { flex: 1, gap: 3, paddingBottom: 12 },
});
