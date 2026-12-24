// Around New Year, first on Today: the year that is ending in its own line with one picture, and two ways on, back into
// that year and ahead into the next one (core/yearend.ts).

import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { YearEnd as End } from '../../core/yearend.ts';
import { goTo } from '../go';
import { Card, Label, T, Thumb } from '../kit';
import { space, useColors } from '../theme';
import { Link } from './Memory';

export function YearEnd({ end, sample, placeOf }: { end: End; sample: boolean; placeOf: (id: string) => string | null | undefined }) {
  const c = useColors();
  const { width } = useWindowDimensions();
  const wide = Math.min(width, 700) - space.gutter * 2 - 36;
  return (
    <Card style={{ gap: 14, paddingBottom: 6 }}>
      <View accessible accessibilityLabel={`My ${end.year}. ${end.line}`} style={{ gap: 14 }}>
        <Label>{`My ${end.year}`}</Label>
        {end.photoId ? <Thumb id={end.photoId} size={wide} height={Math.round(wide * 0.62)} radius={14} sample={sample} place={placeOf(end.photoId)} /> : null}
        <T>{end.line}</T>
      </View>
      <View style={[styles.foot, { borderTopColor: c.line }]}>
        <Link title={`See my ${end.year}`} hint="Opens the year, month by month" onPress={() => goTo({ pathname: '/year/[year]', params: { year: end.year } })} />
        <Link title={`What's coming in ${end.next}`} hint="Opens the dates I already know" onPress={() => goTo({ pathname: '/ahead', params: { year: end.next } })} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  foot: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 20, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 4 },
});
