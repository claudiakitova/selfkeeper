// The pieces every turn of the conversation uses: what I wrote, on the right in the soft accent color, and the line that
// shows the phone's AI is still writing.

import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { MODEL_NAME } from '../../../modules/on-device-model';
import { Card, T } from '../kit';
import { type, useColors } from '../theme';

/** What I typed or said, on the right. */
export function Mine({ children }: { children: string }) {
  const c = useColors();
  return (
    <View style={[styles.mine, { backgroundColor: c.accentSoft }]}>
      <Text selectable style={[type.body, { color: c.ink }]}>
        {children}
      </Text>
    </View>
  );
}

/** A bubble on the left: what came back, or a message someone sent me. */
export function Theirs({ children, tint }: { children: ReactNode; tint?: 'field' }) {
  const c = useColors();
  const field = tint === 'field';
  return (
    <View
      style={[
        styles.theirs,
        field
          ? { backgroundColor: c.field, borderColor: 'transparent' }
          : { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow },
      ]}
    >
      {children}
    </View>
  );
}

/** The phone's AI is writing: `what` says what, like "an answer" or "my reply". */
export function Writing({ what }: { what: string }) {
  const c = useColors();
  return (
    <Card tint="accent" style={styles.row}>
      <ActivityIndicator color={c.accent} />
      <T kind="small" style={{ flex: 1 }}>
        {`${MODEL_NAME} is writing ${what} on this phone…`}
      </T>
    </Card>
  );
}

/** One turn: what I wrote, and under it what came back. */
export function Turn({ children }: { children: ReactNode }) {
  return <View style={styles.turn}>{children}</View>;
}

const styles = StyleSheet.create({
  mine: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    borderRadius: 20,
    borderBottomRightRadius: 6,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  theirs: {
    alignSelf: 'flex-start',
    maxWidth: '88%',
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  turn: { gap: 10 },
});
