// Text whose lines keep their room when somebody sets larger text on Android (core/lines.ts says why).

import { Platform, StyleSheet, Text as Plain, useWindowDimensions, type TextProps } from 'react-native';

import { roomyLine } from '../core/lines.ts';

export function Text(props: TextProps) {
  const { fontScale } = useWindowDimensions();
  const { fontSize, lineHeight } = StyleSheet.flatten(props.style) ?? {};
  if (props.allowFontScaling === false || !fontSize || !lineHeight) return <Plain {...props} />;
  const roomy = roomyLine(fontSize, lineHeight, fontScale, Number(Platform.Version), props.maxFontSizeMultiplier || undefined);
  return <Plain {...props} style={[props.style, { lineHeight: roomy }]} />;
}
