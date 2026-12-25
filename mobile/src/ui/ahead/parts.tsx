// What the pages about what is ahead of me share: a count drawn as dots with its sentence, my own words on paper, and a
// line that something is done, with Undo.

import { useEffect, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { dotsOf, type Often } from '../../core/often.ts';
import { Button, Card, Row, T } from '../kit';
import { useColors } from '../theme';

/** A count as dots: the full ones are the cases where it came true. A screen reader hears the sentence beside it instead. */
export function Dots({ count }: { count: Often }) {
  const c = useColors();
  const { yes, all } = dotsOf(count);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.dots}>
      {Array.from({ length: all }, (_, i) => (
        <View key={i} style={[styles.dot, { borderColor: c.accent, backgroundColor: i < yes ? c.accent : 'transparent' }]} />
      ))}
    </View>
  );
}

/** "Of 9 things I dreaded, 6 went better than I wrote." with its dots, and what belongs under it. */
export function HowOften({ words, count, note, children }: { words: string; count: Often; note?: string; children?: ReactNode }) {
  return (
    <Card>
      <T>{words}</T>
      <Dots count={count} />
      {note ? (
        <T kind="small" soft>
          {note}
        </T>
      ) : null}
      {children}
    </Card>
  );
}

/** Something I wrote or that was written to me, as it stands there. */
export function Said({ children }: { children: string }) {
  const c = useColors();
  return (
    <View style={[styles.said, { backgroundColor: c.field }]}>
      <T>{children}</T>
    </View>
  );
}

/** Says it aloud too, for who doesn't see it come. */
function useSaid(words: string) {
  useEffect(() => AccessibilityInfo.announceForAccessibility(words), [words]);
}

/** What I just did, with the way back. */
export function DoneLine({ title, detail, onUndo }: { title: string; detail?: string; onUndo: () => void }) {
  useSaid(title);
  return (
    <Card>
      <T kind="subheading">{title}</T>
      {detail ? (
        <T kind="small" soft>
          {detail}
        </T>
      ) : null}
      <Button title="Undo" kind="quiet" onPress={onUndo} />
    </Card>
  );
}

/** What a row in a list becomes when I removed it: it stays in its place, where I tapped, with the way back, until I leave the page. */
export function RemovedRow({ title = 'I removed it.', last, onUndo }: { title?: string; last?: boolean; onUndo: () => void }) {
  const c = useColors();
  useSaid(title);
  return <Row title={title} detail={UNDO_UNTIL} right={<T style={{ color: c.accent, fontWeight: '600' }}>Undo</T>} arrow={false} last={last} onPress={onUndo} />;
}
/** Under what I removed for good. */
export const UNDO_UNTIL = 'I can undo this until I leave this page.';

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, maxWidth: 220 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5 },
  said: { borderRadius: 14, borderCurve: 'continuous', paddingHorizontal: 14, paddingVertical: 11 },
});
