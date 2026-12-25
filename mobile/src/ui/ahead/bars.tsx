// Bars of time to tap: a year, or half of one, each with its number over it. The one I tapped is dark, the others light.
// With large text, or on a narrow phone, they lie down, one to a line, so no number is squeezed.

import { Pressable, StyleSheet, View } from 'react-native';

import { T } from '../kit';
import { useNarrow } from '../story/rows';
import { hue, useColors } from '../theme';

export type OneBar = {
  key: string;
  /** under the bar: "2026", "Late 2026" */
  title: string;
  n: number;
  /** what a screen reader says: "2026, 84 of a hundred" */
  say: string;
};

const TALL = 112;

export function Bars({ bars, chosen, onChoose, most }: { bars: OneBar[]; chosen?: string; onChoose?: (key: string) => void; most?: number }) {
  const c = useColors();
  const narrow = useNarrow();
  const top = Math.max(1, most ?? 0, ...bars.map(({ n }) => n));
  return (
    <View accessibilityRole={onChoose ? 'radiogroup' : undefined} style={narrow ? styles.lying : styles.standing}>
      {bars.map(({ key, title, n, say }) => {
        const on = !onChoose || key === chosen;
        const bar = { backgroundColor: hue.time, opacity: on ? 1 : 0.35 };
        const number = (
          <T kind="small" style={{ fontWeight: on && onChoose ? '700' : '400', color: on ? c.ink : c.soft }}>
            {String(n)}
          </T>
        );
        const name = (
          <T kind="tiny" style={{ textAlign: narrow ? 'left' : 'center', fontWeight: on && onChoose ? '700' : '400', color: on ? c.ink : c.soft }}>
            {title}
          </T>
        );
        const inside = narrow ? (
          <>
            {name}
            <View style={styles.line}>
              <View style={{ flex: 1 }}>
                <View style={[styles.lyingBar, bar, { width: `${Math.max(2, (n / top) * 100)}%` }]} />
              </View>
              {number}
            </View>
          </>
        ) : (
          <>
            {number}
            <View style={[styles.bar, bar, { height: Math.max(3, Math.round((n / top) * TALL)) }]} />
            {name}
          </>
        );
        const look = narrow ? styles.row : styles.one;
        if (!onChoose) return <View key={key} accessible accessibilityLabel={say} style={look}>{inside}</View>;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, selected: on }}
            accessibilityLabel={say}
            onPress={() => onChoose(key)}
            style={({ pressed }) => [look, { opacity: pressed ? 0.7 : 1 }]}
          >
            {inside}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  standing: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, minHeight: TALL + 50 },
  lying: { gap: 6 },
  one: { flex: 1, minWidth: 44, minHeight: TALL + 50, alignItems: 'center', justifyContent: 'flex-end', gap: 5 },
  row: { minHeight: 44, justifyContent: 'center', gap: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { alignSelf: 'stretch', marginHorizontal: 3, borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  lyingBar: { height: 16, borderRadius: 5 },
});
