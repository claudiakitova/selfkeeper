// This day, every year: one row per year under the date, newest first, readable in one look. The year on the left, the
// best thing of that day on the right (my words, my reply, or where I was with a small photo), and the date when the
// line is from a day nearby. A row opens that day. Years with nothing are one quiet line. The newest eight, then
// "Show all 31 years".

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { shorten } from '../../core/story.ts';
import { FIRST_LINES, type YearLine } from '../../core/thisday.ts';
import { Group, Icon, T, Thumb } from '../kit';
import { useColors } from '../theme';
import { SectionLabel } from './SectionLabel';

/** The most characters of a year's line: a long reply in full is on its day's page. */
const LONGEST = 160;

export function ThisDay({
  lines,
  years,
  sample,
  placeOf,
}: {
  lines: YearLine[];
  years: number;
  sample: boolean;
  placeOf: (id: string) => string | null | undefined;
}) {
  const c = useColors();
  const { fontScale } = useWindowDimensions();
  const [all, setAll] = useState(false);
  if (!lines.length) return null;
  const shown = all ? lines : lines.slice(0, FIRST_LINES);
  const more = lines.length > FIRST_LINES;
  const rule = (i: number) => ({ borderBottomWidth: i === shown.length - 1 && !more ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line });
  return (
    <View style={{ gap: 10, marginTop: 4 }}>
      <SectionLabel>On this day</SectionLabel>
      <Group>
        {shown.map((line, i) => {
          if (line.kind === 'nothing') {
            return (
              <View key={`n${line.years[0]}`} style={[styles.quiet, rule(i)]}>
                <T kind="small" soft>
                  {line.text}
                </T>
              </View>
            );
          }
          const { card } = line;
          return (
            <Pressable
              key={line.year}
              accessibilityRole="button"
              accessibilityLabel={`${line.year}. ${card.label}`}
              accessibilityHint="Opens that day"
              onPress={() => router.push({ pathname: '/day/[day]', params: { day: card.day } })}
              style={({ pressed }) => [styles.row, rule(i), { backgroundColor: pressed ? c.field : 'transparent' }]}
            >
              <T kind="subheading" style={{ minWidth: 52 }}>
                {line.year}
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
          );
        })}
        {more ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: all }}
            accessibilityLabel={all ? 'Show fewer years' : `Show all ${years} years`}
            onPress={() => setAll(!all)}
            style={({ pressed }) => [styles.more, { opacity: pressed ? 0.6 : 1 }]}
          >
            <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
              {all ? 'Show fewer years' : `Show all ${years} years`}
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
  quiet: { paddingHorizontal: 16, paddingVertical: 10 },
  more: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16 },
});
