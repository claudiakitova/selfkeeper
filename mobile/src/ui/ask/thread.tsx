// The thread of Ask, which keeps the newest turn in view, and the pieces every turn uses: what I wrote,
// on the right in the soft accent color, and the line that shows the phone's AI is still writing.

import { useRef, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Card, T } from '../kit';
import { Text } from '../text';
import { space, type, useColors } from '../theme';

type Shows = { turns: { id: number; node: ReactNode }[]; before?: ReactNode; after?: ReactNode };

/** The turns, oldest first, with what comes before the first one and after the last. A new turn scrolls into view: its
 * start at the top when it's long, the end otherwise, and it stays followed while it grows until I scroll myself. */
function Turns({ turns, before, after }: Shows) {
  const scroller = useRef<ScrollViewInstance>(null);
  const follow = useRef(true);
  const followed = useRef(0); // the turn being followed
  const newest = useRef(0); // where it starts
  const seen = useRef(0); // how much of the thread shows
  const tall = useRef(0); // how long the thread is
  const toNewest = () => {
    if (!follow.current) return;
    const most = Math.max(0, tall.current - seen.current);
    scroller.current?.scrollTo({
      y: Math.min(most, Math.max(0, newest.current - 12)),
      animated: true,
    });
  };
  const last = turns.length ? turns[turns.length - 1].id : 0;
  return (
    <ScrollView
      ref={scroller}
      style={{ flex: 1 }}
      contentContainerStyle={styles.thread}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      onLayout={(event) => {
        seen.current = event.nativeEvent.layout.height;
      }}
      onContentSizeChange={(_, height) => {
        tall.current = height;
        toNewest();
      }}
      onScrollBeginDrag={() => {
        follow.current = false;
      }}
    >
      {before}
      {turns.map((turn) => (
        <View
          key={turn.id}
          onLayout={
            turn.id === last
              ? (event) => {
                  newest.current = event.nativeEvent.layout.y;
                  if (followed.current !== turn.id) {
                    followed.current = turn.id;
                    follow.current = true;
                  }
                  toNewest();
                }
              : undefined
          }
        >
          {turn.node}
        </View>
      ))}
      {after}
    </ScrollView>
  );
}

/** The thread. `cover`: the turns to be seen while the app is on its way out (core/leaving.ts); they lie over it, so that it stands where I
 * was reading when I'm back. */
export function Thread({ cover, ...page }: Shows & { cover?: Shows['turns'] | null }) {
  const c = useColors();
  return (
    <View style={{ flex: 1 }}>
      <Turns {...page} before={cover ? null : page.before} />
      {cover ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]}>
          <Turns {...page} turns={cover} />
        </View>
      ) : null}
    </View>
  );
}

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
          : {
              backgroundColor: c.card,
              borderColor: c.border,
              boxShadow: c.shadow,
            },
      ]}
    >
      {children}
    </View>
  );
}

/** The phone's AI is writing: `text` says what, in the screen's language ("… is writing an answer on this phone…"). */
export function Writing({ text }: { text: string }) {
  const c = useColors();
  return (
    <Card tint="accent" style={styles.row}>
      <ActivityIndicator color={c.accent} />
      <T kind="small" style={{ flex: 1 }}>
        {text}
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
  thread: {
    paddingHorizontal: space.gutter,
    paddingTop: 12,
    paddingBottom: 20,
    gap: space.gap + 4,
  },
});
