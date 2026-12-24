// The list of years behind "Another year": one row for each year that has something on this day or a day nearby, newest
// first. The year on the left, the best thing on the right (my words, my reply, or where I was with a small photo), and
// the date when the line is from a day nearby. A row opens that day. The newest eight, then "Show all 31 years". Under
// it, this week in those years in one sentence each.

import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { shorten } from '../../core/story.ts';
import { listTitle, type YearLine } from '../../core/thisday.ts';
import { goTo } from '../go';
import { Group, Icon, T, Thumb } from '../kit';
import { useColors } from '../theme';
import { SectionLabel } from './SectionLabel';

/** The most characters of a year's line: a long reply in full is on its day's page. */
const LONGEST = 160;
/** How many years show before "Show all". */
const FIRST = 8;

export function ThisDay({
  lines,
  sample,
  placeOf,
}: {
  lines: YearLine[];
  sample: boolean;
  placeOf: (id: string) => string | null | undefined;
}) {
  const c = useColors();
  const { fontScale } = useWindowDimensions();
  const [all, setAll] = useState(false);
  if (!lines.length) return null;
  const shown = all ? lines : lines.slice(0, FIRST);
  const more = lines.length > FIRST;
  const rule = (i: number) => ({ borderBottomWidth: i === shown.length - 1 && !more ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line });
  return (
    <View style={{ gap: 10, marginTop: 4 }}>
      <SectionLabel>{listTitle(lines)}</SectionLabel>
      <Group>
        {shown.map(({ year, card }, i) => (
          <Pressable
            key={year}
            accessibilityRole="button"
            accessibilityLabel={`${year}. ${card.label}`}
            accessibilityHint="Opens that day"
            onPress={() => goTo({ pathname: '/day/[day]', params: { day: card.day } })}
            style={({ pressed }) => [styles.row, rule(i), { backgroundColor: pressed ? c.field : 'transparent' }]}
          >
            <T kind="subheading" style={{ minWidth: 52 }}>
              {year}
            </T>
            {/* beside the year, or under it when the words are large */}
            <View style={[styles.words, { flexBasis: 200 * Math.max(1, fontScale) }]}>
              <View style={{ flex: 1, gap: 1 }}>
                {/* wraps at any size of text, never cut by the screen: a very long reply is shortened on a word */}
                <T kind="body">{shorten(card.title, LONGEST)}</T>
                {card.detail ? (
                  <T kind="tiny" soft>
                    {card.detail}
                  </T>
                ) : null}
              </View>
              {card.photoId ? <Thumb id={card.photoId} size={44} radius={8} sample={sample} place={placeOf(card.photoId)} /> : null}
              <Icon name="chevron" size={14} color={c.faint} />
            </View>
          </Pressable>
        ))}
        {more ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: all }}
            onPress={() => setAll(!all)}
            style={({ pressed }) => [styles.more, { opacity: pressed ? 0.6 : 1 }]}
          >
            <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
              {all ? 'Show fewer years' : `Show all ${lines.length} years`}
            </T>
          </Pressable>
        ) : null}
      </Group>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, paddingHorizontal: 16, paddingVertical: 12, minHeight: 56 },
  words: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  more: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16 },
});
