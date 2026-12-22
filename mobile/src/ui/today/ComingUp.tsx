// A birthday or a plan in the next two weeks: at most two rows. A birthday of someone in my chats opens their page, a
// plan its note, an anniversary the day it is from. A birthday of someone who isn't in my chats opens right here: the
// day it is from, and a way to say that this person has died or not to show it again (NameMarks). When the words are
// large, they go under the date instead of being squeezed beside it.

import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { SHORT } from '../../core/dates.ts';
import type { Coming } from '../../core/today.ts';
import { goTo } from '../go';
import { DateBadge, Group, Icon, IconTile, T } from '../kit';
import { useColors } from '../theme';
import { Link } from './Memory';
import { NameMarks } from './NameMarks';
import { SectionLabel } from './SectionLabel';

/** Where a row goes, and what a screen reader says it does. */
function opens(item: Coming): { go: () => void; hint: string } | null {
  const { person, note, from } = item;
  if (person) return { go: () => goTo({ pathname: '/person/[name]', params: { name: person } }), hint: `Opens my page about ${person}` };
  if (item.plan && note) return { go: () => goTo({ pathname: '/note', params: { id: note } }), hint: 'Opens my note' };
  if (from) return { go: () => goTo({ pathname: '/day/[day]', params: { day: from } }), hint: 'Opens the day it is from' };
  return null;
}

export function ComingUp({ items }: { items: Coming[] }) {
  const c = useColors();
  // the birthday I opened here: it stays on screen after I mark it, so I can take that back
  const [open, setOpen] = useState<Coming | null>(null);
  const shown = open && !items.some((item) => item.key === open.key) ? [open, ...items] : items;
  if (!shown.length) return null;
  return (
    <View style={{ gap: 10, marginTop: 4 }}>
      <SectionLabel>Coming up</SectionLabel>
      <Group>
        {shown.map((item, i) => {
          const here = item.birthday && !item.person && item.who;
          const on = open?.key === item.key;
          const to = opens(item);
          const from = item.from;
          return (
            <View key={item.key} style={{ borderBottomWidth: i === shown.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.text}, ${item.when}`}
                accessibilityHint={here ? 'Shows what I can say about it' : to?.hint}
                accessibilityState={here ? { expanded: on } : undefined}
                disabled={!here && !to}
                onPress={here ? () => setOpen(on ? null : item) : to?.go}
                style={({ pressed }) => ({ backgroundColor: pressed ? c.field : 'transparent' })}
              >
                <Line item={item} arrow={here ? (on ? 'up' : 'down') : to ? 'on' : null} />
              </Pressable>
              {here && on ? (
                <View style={styles.more}>
                  <NameMarks who={here} />
                  {from ? <Link title="See where it comes from" hint="Opens the day it is from" onPress={() => goTo({ pathname: '/day/[day]', params: { day: from } })} /> : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </Group>
    </View>
  );
}

function Line({ item, arrow }: { item: Coming; arrow: 'on' | 'down' | 'up' | null }) {
  const c = useColors();
  const { fontScale } = useWindowDimensions();
  const turn = arrow === 'down' ? '90deg' : arrow === 'up' ? '-90deg' : '0deg';
  return (
    <View style={styles.row}>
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
        {arrow ? (
          <View style={{ transform: [{ rotate: turn }] }}>
            <Icon name="chevron" size={14} color={c.faint} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  words: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  more: { paddingHorizontal: 16, paddingBottom: 8 },
});
