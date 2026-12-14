// What's coming up: at most three plain rows, birthdays, anniversaries of my own moments and the plans I wrote down.
// Every row opens something: a birthday of someone in my chats opens their page, an anniversary the day it happened,
// a plan its note. When the words are large, the words go under the date instead of being squeezed beside it.

import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { SHORT } from '../../core/dates.ts';
import type { Coming } from '../../core/today.ts';
import { DateBadge, Group, Icon, IconTile, T } from '../kit';
import { useColors } from '../theme';
import { SectionLabel } from './SectionLabel';

/** Where a row goes, and what a screen reader says it does. */
function opens(item: Coming): { go: () => void; hint: string } | null {
  const person = item.person;
  if (person) return { go: () => router.push({ pathname: '/person/[name]', params: { name: person } }), hint: `Opens my page about ${person}` };
  const note = item.note;
  if (item.plan && note) return { go: () => router.push({ pathname: '/note', params: { id: note } }), hint: 'Opens my note' };
  const day = item.from;
  if (day && day.length === 10) return { go: () => router.push({ pathname: '/day/[day]', params: { day } }), hint: 'Opens the day it happened' };
  return null;
}

export function ComingUp({ items }: { items: Coming[] }) {
  const c = useColors();
  const { fontScale } = useWindowDimensions();
  if (!items.length) return null;
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <SectionLabel>Coming up</SectionLabel>
      <Group>
        {items.map((item, i) => {
          const open = opens(item);
          const row = (
            <View
              style={[
                styles.row,
                { borderBottomWidth: i === items.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line },
              ]}
            >
              {item.day ? (
                <DateBadge month={SHORT[Number(item.day.slice(5, 7)) - 1]} day={String(Number(item.day.slice(8, 10)))} />
              ) : (
                <IconTile name="calendar" tint="calendar" size={40} />
              )}
              {/* the words take the rest of the line, or a line of their own under the date when they're large */}
              <View style={[styles.words, { flexBasis: 190 * Math.max(1, fontScale) }]}>
                <View style={{ flex: 1, gap: 1 }}>
                  <T kind="body">{item.text}</T>
                  <T kind="tiny" soft>
                    {item.when}
                  </T>
                </View>
                {open ? <Icon name="chevron" size={14} color={c.faint} /> : null}
              </View>
            </View>
          );
          if (!open) return <View key={item.key}>{row}</View>;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={`${item.text}, ${item.when}`}
              accessibilityHint={open.hint}
              onPress={open.go}
              style={({ pressed }) => ({ backgroundColor: pressed ? c.field : 'transparent' })}
            >
              {row}
            </Pressable>
          );
        })}
      </Group>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  words: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
});
