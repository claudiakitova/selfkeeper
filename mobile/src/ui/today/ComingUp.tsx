// What's coming up: at most three plain rows, anniversaries of my own moments and the plans I wrote down.

import { StyleSheet, View } from 'react-native';

import { SHORT } from '../../core/dates.ts';
import type { Coming } from '../../core/today.ts';
import { DateBadge, Group, IconTile, Label, T } from '../kit';
import { useColors } from '../theme';

export function ComingUp({ items }: { items: Coming[] }) {
  const c = useColors();
  if (!items.length) return null;
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <Label>Coming up</Label>
      <Group>
        {items.map((item, i) => (
          <View key={item.key} style={styles.row}>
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
              <T kind="body">{item.text}</T>
              <T kind="tiny" soft>
                {item.when}
              </T>
            </View>
          </View>
        ))}
      </Group>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16 },
  badge: { width: 48, alignItems: 'center' },
  words: { flex: 1, gap: 1, paddingVertical: 12 },
});
