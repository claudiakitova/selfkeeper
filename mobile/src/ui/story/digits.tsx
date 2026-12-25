// A year written large: its digits are windows onto photos of that year. Over the photos lies a plate in the color of the
// page with digit-shaped holes, and a thin outline keeps a pale photo readable. A year with no photos stands in gray, the
// year ahead only as an outline. The plates are white pictures (assets/digits), tinted here, so light and dark share them.
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Thumb } from '../kit';
import { useLife } from '../LifeContext';
import { useColors } from '../theme';

const HOLE = [
  require('../../../assets/digits/hole0.png'), require('../../../assets/digits/hole1.png'), require('../../../assets/digits/hole2.png'),
  require('../../../assets/digits/hole3.png'), require('../../../assets/digits/hole4.png'), require('../../../assets/digits/hole5.png'),
  require('../../../assets/digits/hole6.png'), require('../../../assets/digits/hole7.png'), require('../../../assets/digits/hole8.png'),
  require('../../../assets/digits/hole9.png'),
];
const LINE = [
  require('../../../assets/digits/line0.png'), require('../../../assets/digits/line1.png'), require('../../../assets/digits/line2.png'),
  require('../../../assets/digits/line3.png'), require('../../../assets/digits/line4.png'), require('../../../assets/digits/line5.png'),
  require('../../../assets/digits/line6.png'), require('../../../assets/digits/line7.png'), require('../../../assets/digits/line8.png'),
  require('../../../assets/digits/line9.png'),
];
/** One plate is this much taller than wide. */
const TALL = 348 / 264;

export function YearDigits({ year, pictures, width, ahead }: { year: string; pictures: string[]; width: number; ahead?: boolean }) {
  const { photos, source } = useLife();
  const c = useColors();
  const wide = Math.floor(width / 4);
  const high = Math.round(wide * TALL);
  return (
    // the row around it says the year, so a screen reader doesn't read four pictures
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', height: high }}>
      {[...year].map((digit, i) => {
        const id = pictures.length ? pictures[i % pictures.length] : null;
        return (
          <View key={i} style={{ width: wide, height: high, overflow: 'hidden', backgroundColor: ahead || id ? undefined : c.soft }}>
            {id && !ahead ? <Thumb id={id} size={wide} height={high} radius={0} sample={source === 'sample'} place={photos.get(id)?.place} /> : null}
            {ahead ? null : <Image source={HOLE[Number(digit)]} tintColor={c.bg} contentFit="fill" style={StyleSheet.absoluteFill} />}
            {ahead || id ? <Image source={LINE[Number(digit)]} tintColor={ahead ? c.accent : c.ink} contentFit="fill" style={[StyleSheet.absoluteFill, ahead ? null : styles.edge]} /> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ edge: { opacity: 0.55 } });
