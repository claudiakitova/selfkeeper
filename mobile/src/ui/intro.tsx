// The first pages: how Selfkeeper works, how long it takes and what you get. Swipe or press Next. Before anything is
// read they lead to Where to start (start.tsx); My data opens them again (app/intro.tsx).

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { byWait } from '../core/sources.ts';
import { PHONE } from './device';
import { Button, Card, IconTile, T, Thumb, type IconName } from './kit';
import { hue, space, useColors, type Hue } from './theme';

/** Three made-up photos as prints on a table: what Selfkeeper is about, before anything is read. */
export function Prints() {
  const c = useColors();
  const prints: [string, string, string, number, number][] = [
    ['welcome-a', 'Lisbon', '', -10, -70],
    ['welcome-b', 'Tokyo', '', 9, 70],
    ['welcome-c', 'Berlin', 'Berlin, 2019', -2, 0],
  ];
  return (
    <View style={styles.prints}>
      {prints.map(([id, place, caption, turn, shift]) => (
        <View
          key={id}
          style={[
            styles.print,
            { backgroundColor: c.card, transform: [{ translateX: shift }, { rotate: `${turn}deg` }], boxShadow: '0px 6px 18px rgba(33, 28, 23, 0.16)' },
          ]}
        >
          <Thumb id={id} size={132} height={132} radius={3} sample place={place} />
          <T kind="tiny" soft style={{ textAlign: 'center', marginTop: 6, minHeight: 18 }}>
            {caption}
          </T>
        </View>
      ))}
    </View>
  );
}

/** One thing to know: a colored icon, a few words in bold, a line or two under them. */
function Point({ icon, tint, title, children }: { icon: IconName; tint: Hue; title: string; children: ReactNode }) {
  return (
    <View style={styles.point}>
      <IconTile name={icon} tint={tint} size={36} />
      <View style={{ flex: 1, gap: 2 }}>
        <T kind="subheading">{title}</T>
        <T kind="small" soft>
          {children}
        </T>
      </View>
    </View>
  );
}

function HowItWorks() {
  return (
    <>
      <Prints />
      <T kind="display">How Selfkeeper works</T>
      <T soft>It puts your photos, chats and music together month by month, all on this {PHONE}.</T>
      <Point icon="camera" tint="photo" title="Your photos">
        Selfkeeper reads the day and place of each one and works out your months, where you lived and your trips.
      </Point>
      <Point icon="download" tint="post" title="Your downloads">
        Google, Instagram, WhatsApp, Spotify and others give you a copy of your data when you ask. Selfkeeper shows you
        how, then adds your chats, posts and music.
      </Point>
      <Point icon="note" tint="note" title="Your own notes">
        A move, a job, a person or a plan, in your own words. They come first in every month.
      </Point>
    </>
  );
}

/** The services on a line from the quickest to the slowest, under how soon each copy is ready. A name never breaks
 * across two lines ("X (Twitter)"). */
function Waits() {
  const c = useColors();
  const groups = byWait().filter((group) => group.names.length);
  return (
    <View style={{ marginLeft: 50 }}>
      {groups.map((group, i) => {
        const last = i === groups.length - 1;
        return (
          <View key={group.when} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ width: 12, alignItems: 'center' }}>
              <View style={[styles.dot, { backgroundColor: hue.time }]} />
              {last ? null : <View style={{ flex: 1, width: 2, marginTop: 4, backgroundColor: c.line }} />}
            </View>
            <View style={{ flex: 1, gap: 1, paddingBottom: last ? 0 : 14 }}>
              <T kind="subheading">{group.when}</T>
              <T kind="small" soft>
                {group.names.map((name) => name.replace(/ /g, '\u00a0')).join(', ')}
              </T>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function HowLong() {
  return (
    <>
      <T kind="display">How long it takes</T>
      <Point icon="camera" tint="photo" title="Your photos">
        Reading them can take a minute or two for a big library.
      </Point>
      <Point icon="download" tint="post" title="Your downloads">
        Asking for each copy takes a few steps. How soon it&apos;s ready depends on the service:
      </Point>
      <Waits />
      <Card tint="note">
        <T kind="small">
          You don&apos;t have to wait for all of them. Start with your photos and add each download when it comes. Most
          services email you when yours is ready.
        </T>
      </Card>
    </>
  );
}

function WhatYouGet() {
  return (
    <>
      <T kind="display">What you get</T>
      <T soft>Your life so far, in the five tabs at the bottom of the screen.</T>
      <Point icon="book" tint="book" title="My life">
        Your years, month by month: photos, places, people, music and posts, and today&apos;s date in other years.
      </Point>
      <Point icon="sun" tint="trip" title="Now">
        Who you&apos;ve been in touch with lately, anniversaries coming up, and your plans.
      </Point>
      <Point icon="people" tint="people" title="People">
        Who you wrote to most, from the first message to the last.
      </Point>
      <Point icon="map" tint="place" title="Places">
        Where you lived, year by year, and every trip with its dates and photos.
      </Point>
      <Point icon="archive" tint="plain" title="My data">
        What Selfkeeper has read, and where to add more.
      </Point>
    </>
  );
}

export type Page = { name: string; body: ReactNode };

/** How it works, how long it takes, what you get: the pages before Where to start, and in My data. */
export const INTRO: Page[] = [
  { name: 'How Selfkeeper works', body: <HowItWorks /> },
  { name: 'How long it takes', body: <HowLong /> },
  { name: 'What you get', body: <WhatYouGet /> },
];

/** The dots under the pages: the wide one is where you are, and each takes you to its page. */
function Dots({ pages, page, go }: { pages: Page[]; page: number; go: (to: number) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
      {pages.map((p, i) => (
        <Pressable
          key={p.name}
          accessibilityRole="button"
          accessibilityLabel={`${p.name}, page ${i + 1} of ${pages.length}`}
          accessibilityState={{ selected: i === page }}
          hitSlop={8}
          onPress={() => go(i)}
          style={[styles.pip, { width: i === page ? 22 : 8, backgroundColor: i === page ? c.accent : c.soft }]}
        />
      ))}
    </View>
  );
}

/**
 * Pages side by side: swipe, or press Next. Skip goes to the last page; Done (when there's a `done`) closes them.
 * `start` opens on another page than the first; `padTop` makes room for the status bar when there's no header above.
 */
export function Pager({
  pages,
  skip,
  done,
  start = 0,
  padTop = true,
}: {
  pages: Page[];
  skip?: boolean;
  done?: () => void;
  start?: number;
  padTop?: boolean;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scroller = useRef<ScrollViewInstance>(null);
  const opened = useRef(false);
  const [page, setPage] = useState(start);
  const last = page === pages.length - 1;
  const go = useCallback(
    (to: number) => {
      scroller.current?.scrollTo({ x: to * width, animated: true });
      setPage(to);
    },
    [width],
  );

  // Android's back button goes to the page before, the way a swipe back does
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page === 0) return false;
      go(page - 1);
      return true;
    });
    return () => back.remove();
  }, [page, go]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        onLayout={() => {
          if (opened.current) return;
          opened.current = true;
          if (start) scroller.current?.scrollTo({ x: start * width, animated: false });
        }}
        style={{ flex: 1 }}
      >
        {pages.map((p) => (
          <ScrollView
            key={p.name}
            style={{ width }}
            contentContainerStyle={{
              paddingHorizontal: space.gutter,
              paddingTop: padTop ? insets.top + 12 : 12,
              paddingBottom: 20,
              gap: space.gap,
            }}
          >
            {p.body}
          </ScrollView>
        ))}
      </ScrollView>
      <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
        <View style={[styles.side, { alignItems: 'flex-start' }]}>
          {skip && !last ? <Button title="Skip" kind="quiet" onPress={() => go(pages.length - 1)} /> : null}
        </View>
        <Dots pages={pages} page={page} go={go} />
        <View style={[styles.side, { alignItems: 'flex-end' }]}>
          {!last ? <Button title="Next" onPress={() => go(page + 1)} /> : done ? <Button title="Done" onPress={done} /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  prints: { height: 230, alignItems: 'center', justifyContent: 'center', marginTop: space.gap, marginBottom: 6 },
  print: { position: 'absolute', padding: 8, paddingBottom: 8, borderRadius: 4 },
  point: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 5 },
  pip: { height: 8, borderRadius: 4 },
  // as tall as the Next button, so the dots stay put on the last page, where there's no button
  side: { flex: 1, minHeight: 52, justifyContent: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.gutter, paddingTop: 10 },
});
