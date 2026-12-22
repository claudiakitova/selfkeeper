// This week in other years, on Sundays: one short sentence per year, where I was, who I wrote with most and what I
// listened to. Words only, never a count; nothing to tap.

import { View } from 'react-native';

import { Card, T } from '../kit';
import { SectionLabel } from './SectionLabel';

export function Week({ years }: { years: { year: string; text: string }[] }) {
  if (!years.length) return null;
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <SectionLabel>This week in other years</SectionLabel>
      <Card style={{ gap: 10 }}>
        {years.map((y) => (
          <T key={y.year}>{y.text}</T>
        ))}
      </Card>
    </View>
  );
}
