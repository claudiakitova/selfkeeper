// A section's name on Today and on a day ("Coming up", "Where I was"), in the small capitals of Label, said as a
// heading by a screen reader so it can jump from one part to the next.

import { View } from 'react-native';

import { Label } from '../kit';

export function SectionLabel({ children }: { children: string }) {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={children}>
      <Label>{children}</Label>
    </View>
  );
}
