// What's coming up: at most three plain rows, birthdays, anniversaries of my own moments and the plans I wrote down. A
// birthday of someone in my chats opens their page; the other rows are only words.

import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { SHORT } from '../../core/dates.ts';
import type { Coming } from '../../core/today.ts';
import { DateBadge, Group, Icon, IconTile, Label, T } from '../kit';
import { useColors } from '../theme';

export function ComingUp({ items }: { items: Coming[] }) {
  const c = useColors();
  if (!items.length) return null;
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <Label>Coming up</Label>
      <Group>
        {items.map((item, i) => {
          const row = (
            <View style={styles.row}>
              {item.day ? (
                <DateBadge month={SHORT[Number(item.day.slice(5, 7)) - 1]} day={String(Number(item.day.slice(8, 10)))} />
              ) : (
                <View style={styles.badge}>
                  <IconTile name="calendar" tint="calendar" size={40} />
                </View>
              )}
              <View
                style={[
                  styles.words,
                  { borderBottomWidth: i === items.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line },
                ]}
              >
                <View style={{ flex: 1, gap: 1 }}>
                  <T kind="body">{item.text}</T>
                  <T kind="tiny" soft>
                    {item.when}
                  </T>
                </View>
                {item.person ? <Icon name="chevron" size={14} color={c.faint} /> : null}
              </View>
            </View>
          );
          const person = item.person;
          if (!person) return <View key={item.key}>{row}</View>;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={`${item.text}, ${item.when}`}
              accessibilityHint={`Opens my page about ${person}`}
              onPress={() => router.push({ pathname: '/person/[name]', params: { name: person } })}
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16 },
  badge: { width: 48, alignItems: 'center' },
  words: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingRight: 16 },
});
