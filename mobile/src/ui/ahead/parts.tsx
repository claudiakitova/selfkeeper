// What the pages about what is ahead of me share: a count drawn as dots with its sentence, my own words on paper, and a
// line that something is done, with Undo.

import { useEffect, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';

import { dotsOf, type Often } from '../../core/often.ts';
import { shorten } from '../../core/story.ts';
import { Button, Card, T } from '../kit';
import { useLargeText } from '../me/parts';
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

/** A count as small dots, the times it came true filled, and the same in words beside them. */
export function Share({ yes, of, words }: { yes: number; of: number; words: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 4, paddingTop: 3 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: of }, (_, i) => (
          <View key={i} style={[styles.small, { backgroundColor: i < yes ? c.accent : c.line }]} />
        ))}
      </View>
      <T kind="tiny" soft>
        {words}
      </T>
    </View>
  );
}

/** "Of 9 things I was worried about, 6 went better than I wrote." with its dots, and what belongs under it. */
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
export function useSaid(words: string) {
  useEffect(() => AccessibilityInfo.announceForAccessibility(words), [words]);
}

/** After my messages were open, on a phone that doesn't say whether anything was sent from there. */
export function DidISend({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  return (
    <Card>
      <T kind="subheading">Did I send it?</T>
      <Button title="Yes, I sent it" icon="check" onPress={onYes} />
      <Button title="Not yet" kind="quiet" onPress={onNo} />
    </Card>
  );
}

/** What I just did, with the way back. */
export function DoneLine({ title, detail, undo = 'Undo', onUndo, also }: { title: string; detail?: string; undo?: string; onUndo: () => void; also?: { title: string; go: () => void } }) {
  useSaid(title);
  return (
    <Card>
      <T kind="subheading">{title}</T>
      {detail ? (
        <T kind="small" soft>
          {detail}
        </T>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 28 }}>
        <Button title={undo} kind="quiet" onPress={onUndo} />
        {also ? <Button title={also.title} kind="quiet" onPress={also.go} /> : null}
      </View>
    </Card>
  );
}

/** A row whose tap puts something back: its words, and beside them what the tap does. With large text that stands under them, or the
 * words beside it break into pieces. */
export function BackRow({ title, detail, back = 'Put it back', last, onPress }: { title: string; detail?: string; back?: string; last?: boolean; onPress: () => void }) {
  const c = useColors();
  const large = useLargeText();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, detail, back].filter(Boolean).join('. ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        large ? { alignItems: 'stretch', gap: 6 } : { flexDirection: 'row', alignItems: 'center', gap: 12 },
        { backgroundColor: pressed ? c.field : 'transparent', borderBottomColor: c.line, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth },
      ]}
    >
      <View style={[large ? null : { flex: 1 }, { gap: 2 }]}>
        <T>{title}</T>
        {detail ? (
          <T kind="small" soft>
            {detail}
          </T>
        ) : null}
      </View>
      <T style={{ color: c.accent, fontWeight: '600' }}>{back}</T>
    </Pressable>
  );
}

/** What a row in a list becomes when I removed it: it stays in its place, where I tapped, with the way back, until I leave the page. */
export function RemovedRow({ title = removedWords(), detail = UNDO_UNTIL, last, onUndo }: { title?: string; detail?: string; last?: boolean; onUndo: () => void }) {
  useSaid(title);
  return <BackRow title={title} detail={detail} back="Undo" last={last} onPress={onUndo} />;
}
/** "I removed: A garden of my own". `heavy`: words that aren't said again. */
export const removedWords = (what = '', heavy = false): string => (what.trim() && !heavy ? `I removed: ${shorten(what.trim(), 70)}` : 'I removed it');
/** Under what I removed for good. */
export const UNDO_UNTIL = 'I can undo this until I leave this page';

const styles = StyleSheet.create({
  row: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 12 },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, maxWidth: 220 },
  small: { width: 10, height: 10, borderRadius: 5 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5 },
  said: { borderRadius: 14, borderCurve: 'continuous', paddingHorizontal: 14, paddingVertical: 11 },
});
