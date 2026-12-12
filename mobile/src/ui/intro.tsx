// The first pages: your digital self (what it is and how Selfkeeper makes it), what's under the hood, how long it takes,
// and what it gives you. Swipe or press Next. Before anything is read they lead to Where to start (start.tsx); My data
// opens them again (app/intro.tsx).

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { byWait } from '../core/sources.ts';
import { Button, IconTile, T, Thumb, type IconName } from './kit';
import { hue, space, useColors, type Hue } from './theme';

/** Three made-up photos as prints on a table: what Selfkeeper is about, before anything is read. `size` is a print's
 * side in points. */
export function Prints({ size = 132 }: { size?: number }) {
  const c = useColors();
  const apart = Math.round(size * 0.53);
  const prints: [string, string, string, number, number][] = [
    ['welcome-a', 'Lisbon', '', -10, -apart],
    ['welcome-b', 'Tokyo', '', 9, apart],
    ['welcome-c', 'Berlin', 'Berlin, 2019', -2, 0],
  ];
  return (
    <View style={[styles.prints, { height: Math.round(size * 1.74) }]}>
      {prints.map(([id, place, caption, turn, shift]) => (
        <View
          key={id}
          style={[
            styles.print,
            { backgroundColor: c.card, transform: [{ translateX: shift }, { rotate: `${turn}deg` }], boxShadow: '0px 6px 18px rgba(33, 28, 23, 0.16)' },
          ]}
        >
          <Thumb id={id} size={size} height={size} radius={3} sample place={place} />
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

/** What a digital self is, and how Selfkeeper makes one. */
function DigitalSelf() {
  return (
    <>
      <Prints size={104} />
      <T kind="display">Your digital self</T>
      <T soft>
        Your photos, chats and posts are held by a dozen companies. Selfkeeper puts them together into your digital self:
        everything about you in one place.
      </T>
      <Point icon="person" tint="people" title="It gathers what's yours">
        The day and place of each photo, and the copies of your data that companies give you when you ask.
      </Point>
      <Point icon="lock" tint="book" title="It stays on this phone">
        No account and no cloud. Nothing about you is sent anywhere.
      </Point>
      <Point icon="note" tint="note" title="You correct it">
        Fix what it gets wrong and add what only you know: a move, a job, a person, a plan.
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

/** What happens inside the phone, for anyone who wants to know before trusting it with their life. Each line is what the
 * code does: photos.ts, towns.ts, imports.ts, store.ts, ask.ts with modules/on-device-model, and the tests that compare
 * the phone with the computer app. */
function UnderTheHood() {
  return (
    <>
      <T kind="display">Under the hood</T>
      <T soft>There&apos;s no Selfkeeper server. Your digital self and its AI answers are made inside this phone.</T>
      <Point icon="camera" tint="photo" title="Photos: when and where">
        It reads only the date and place saved with each photo. The pictures stay in your photo library, never copied or
        changed.
      </Point>
      <Point icon="map" tint="place" title="Places: worked out offline">
        From a list of towns inside the app. Home is where your photos keep coming back to; shorter stays are trips.
      </Point>
      <Point icon="download" tint="post" title="Downloads: only the text">
        It takes only the text out of each download (chats, posts, lists), never the photos or videos, and keeps it to
        read again after an update.
      </Point>
      <Point icon="archive" tint="work" title="Kept in its own folder">
        Small files in Selfkeeper&apos;s folder, backed up with the rest of your phone. A save never leaves a
        half-written file.
      </Point>
      <Point icon="code" tint="plain" title="Open rules">
        The same rules as the Selfkeeper computer app, with tests that compare the two. The code is open on GitHub.
      </Point>
    </>
  );
}

/** How your digital self grows: today from the photos, over the next weeks from the copies, then on its own. */
function HowLong() {
  return (
    <>
      <T kind="display">How long it takes</T>
      <T soft>Your digital self starts today and fills in over the next few weeks.</T>
      <Point icon="camera" tint="photo" title="Today">
        Your photos give it your months, where you lived and your trips, in a minute or two.
      </Point>
      <Point icon="download" tint="post" title="Over the next weeks">
        Ask each company for a copy of your data. Most email you when it&apos;s ready:
      </Point>
      <Waits />
      <Point icon="refresh" tint="time" title="After that">
        It keeps growing: new photos join each time you open Selfkeeper, and you add notes and plans as life goes on.
      </Point>
    </>
  );
}

/** What a digital self is good for, in the phone app as it is today, and the twin it will be one day. */
function WhatItGives() {
  return (
    <>
      <T kind="display">What it gives you</T>
      <Point icon="book" tint="book" title="Your story, month by month">
        Open any year or month to see where you were, who you talked to, and what you listened to and posted.
      </Point>
      <Point icon="past" tint="time" title="Help remembering">
        On this day brings back today&apos;s date in other years. People and Places show who you talked to most, where you
        lived and every trip.
      </Point>
      <Point icon="search" tint="search" title="Answers about your life">
        Ask &quot;When did I meet Leo?&quot; and see what your notes and chats say. Phones with their own AI write the
        answer too.
      </Point>
      <Point icon="sun" tint="trip" title="A look ahead">
        Who you&apos;ve been in touch with lately, anniversaries coming up, and the plans you write down.
      </Point>
      <Point icon="heart" tint="mood" title="Yours to keep">
        What it holds stays on this phone, even if you leave a service or lose an account.
      </Point>
      <Point icon="person" tint="people" title="Later, a twin">
        One day it will be a twin that sounds like you.
      </Point>
    </>
  );
}

export type Page = { name: string; body: ReactNode };

/** Your digital self, under the hood, how long it takes, what it gives you: the pages before Where to start, and in My
 * data. */
export const INTRO: Page[] = [
  { name: 'Your digital self', body: <DigitalSelf /> },
  { name: 'Under the hood', body: <UnderTheHood /> },
  { name: 'How long it takes', body: <HowLong /> },
  { name: 'What it gives you', body: <WhatItGives /> },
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
  prints: { alignItems: 'center', justifyContent: 'center', marginTop: space.gap, marginBottom: 6 },
  print: { position: 'absolute', padding: 8, paddingBottom: 8, borderRadius: 4 },
  point: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 5 },
  pip: { height: 8, borderRadius: 4 },
  // as tall as the Next button, so the dots stay put on the last page, where there's no button
  side: { flex: 1, minHeight: 52, justifyContent: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.gutter, paddingTop: 10 },
});
