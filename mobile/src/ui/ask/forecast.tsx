// "Predict my 2027" on one card: the first thing in large words with why, then a line for each page that has a count, then the
// dates that are sure (core/yearahead.ts). A tap on any of them opens its page.

import { type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Page } from '../../core/lead.ts';
import type { Foreseen, Forecast } from '../../core/yearahead.ts';
import { Share } from '../ahead/parts';
import { goTo } from '../go';
import { Card, Icon, IconTile, T, type IconName } from '../kit';
import { useColors, type Hue } from '../theme';

const LOOKS: Record<Foreseen['id'], [IconName, Hue]> = { place: ['trip', 'trip'], dread: ['mood', 'mood'], friend: ['message', 'post'], wishes: ['star', 'note'], dates: ['calendar', 'calendar'] };

export function ForecastCard({ forecast: { first, rows }, to }: { forecast: Forecast; to: (page: Page) => Href }) {
  const c = useColors();
  return (
    <Card style={styles.card}>
      <Line one={first} large onPress={() => goTo(to(first.open))} />
      {rows.length ? <View style={{ height: StyleSheet.hairlineWidth, marginHorizontal: 18, marginVertical: 4, backgroundColor: c.line }} /> : null}
      {rows.map((one) => (
        <Line key={one.id} one={one} onPress={() => goTo(to(one.open))} />
      ))}
    </Card>
  );
}

function Line({ one: { id, title, detail, count, often }, large = false, onPress }: { one: Foreseen; large?: boolean; onPress: () => void }) {
  const c = useColors();
  const [icon, tint] = LOOKS[id];
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.line, { backgroundColor: pressed ? c.field : 'transparent' }]}>
      {large ? null : <IconTile name={icon} tint={tint} size={32} />}
      <View style={{ flex: 1, gap: large ? 5 : 2 }}>
        <T kind={large ? 'heading' : 'subheading'}>{title}</T>
        <T kind="small" soft>
          {detail}
        </T>
        {count && often ? <Share yes={count.yes} of={count.all} words={often} /> : null}
      </View>
      <View style={{ paddingTop: large ? 7 : 5 }}>
        <Icon name="chevron" size={14} color={c.faint} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 0, paddingVertical: 8, gap: 0, overflow: 'hidden' },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 18, paddingVertical: 10 },
});
