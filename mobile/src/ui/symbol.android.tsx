// One icon on Android, where it is a letter of a font. expo-symbols lets that letter grow with the phone's text size but keeps
// its box, so with large text a check mark lost its lower half. Here it stays as large as its box, like the icons on an
// iPhone. The font and the codes are the ones expo-symbols brings; this file keeps them out of the iPhone's app.

import { useFonts } from 'expo-font';
import type { SymbolViewProps } from 'expo-symbols';
import font from 'expo-symbols/androidWeights/regular';
import { Text, View } from 'react-native';

import codes from '../../node_modules/expo-symbols/build/android/symbols.json';

export function SymbolView({ name, size = 24, tintColor }: SymbolViewProps) {
  const [loaded] = useFonts({ [font.name]: font.font });
  const code = typeof name === 'object' && name.android ? codes[name.android] : null;
  return (
    <View collapsable={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      {loaded && code ? (
        <Text allowFontScaling={false} style={{ fontFamily: font.name, fontSize: size, lineHeight: size, color: tintColor }}>
          {String.fromCharCode(code)}
        </Text>
      ) : null}
    </View>
  );
}
