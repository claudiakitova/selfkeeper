// Ask's thread and its field, above the keyboard.

import { useHeaderHeight } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { useColors } from '../theme';

/** On an iPhone Ask reaches the window's lower end, so its field goes up by what the keyboard covers (`covers`, from
 * useKeyboard). KeyboardAvoidingView counts from the header's height instead, and iOS 26 tells that 15 points too small
 * until the keyboard is up: the keyboard hid the lower edge of the field. */
export function AboveKeyboard({ covers, children }: { covers: number; children: ReactNode }) {
  const c = useColors();
  const header = useHeaderHeight();
  const style = { flex: 1, backgroundColor: c.bg };
  if (Platform.OS === 'ios') return <View style={[style, { paddingBottom: covers }]}>{children}</View>;
  const web = Platform.OS === 'web';
  return (
    <KeyboardAvoidingView style={style} behavior={web ? undefined : 'padding'} keyboardVerticalOffset={web ? 0 : header}>
      {children}
    </KeyboardAvoidingView>
  );
}
