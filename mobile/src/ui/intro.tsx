// The pages about the digital self Selfkeeper makes. Before anything is read there are two short ones (FIRST): what it
// is, on one screen without scrolling, and that it stays true and mine. They lead to Where to start (start.tsx). The
// three say each thing once: answers with their sources on the first, my word and nothing leaving on the second, the
// photos on the third. The full pages (INTRO: what it knows, what it gives you, what's under the hood, how long it
// takes) are for whoever wants to read more: What's kept, and privacy opens them again (app/intro.tsx), with Close on
// every page. They speak to the reader ("you"), as an introduction does. Swipe or press Next.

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

/** What a digital self is: the whole of it, as Selfkeeper makes it. */
function DigitalSelf() {
  return (
    <>
      <Prints size={104} />
      <T kind="display">Your digital self</T>
      <T soft>
        Your life is spread across a dozen companies: your photos in one, your chats in another, your posts, music and
        searches in the rest. Selfkeeper brings them home and puts them together into your digital self: everything about
        you, in one place that you own.
      </T>
      <Point icon="past" tint="time" title="It remembers">
        Every month of your life: where you were, who you talked to, what you did and what you said. It&apos;s there
        whenever you need it, even on a day when remembering is hard.
      </Point>
      <Point icon="person" tint="people" title="It knows you">
        Your people, your places, your habits, and how you think: what you value and how you made your big decisions, in
        your own words.
      </Point>
      <Point icon="search" tint="search" title="It answers">
        Ask anything about your life. Each answer shows the messages, notes and photos it comes from.
      </Point>
      <Point icon="message" tint="post" title="It sounds like you">
        Your twin learns how you write from your own messages. Talk with it, or let it draft a reply the way you would.
      </Point>
      <Point icon="lock" tint="book" title={"It's yours for good"}>
        It lives on your phone, with no account and no cloud. It stays yours even if a company closes or you lose an
        account.
      </Point>
    </>
  );
}

/** The first page someone sees: what Selfkeeper is, in three points, on one screen. It also says what "your twin" is,
 * the one word of the app that needs saying. */
function InShort() {
  return (
    <>
      <Prints size={104} />
      <T kind="display">Your digital self</T>
      <T soft>Selfkeeper puts your life together from what you already have: your photos, chats, posts and notes.</T>
      <Point icon="past" tint="time" title="It remembers">
        Every year and month: where you were, who you talked to, what happened.
      </Point>
      <Point icon="search" tint="search" title="It answers">
        Ask it about your life. Each answer shows the notes, messages and photos it comes from.
      </Point>
      <Point icon="message" tint="post" title="It can write like you">
        It learns how you write from your own messages and drafts a reply your way. That part is called your twin.
      </Point>
    </>
  );
}

/** What your digital self is made of: what you've already left behind. */
function WhatItKnows() {
  return (
    <>
      <T kind="display">What it knows</T>
      <T soft>
        Your digital self is made from what you&apos;ve already left behind, so you don&apos;t have to write your life
        down.
      </T>
      <Point icon="book" tint="book" title="Your story">
        Your years and months, from your first photo to today: where you lived, every trip, what happened, and the notes
        you add.
      </Point>
      <Point icon="people" tint="people" title="Your people">
        Everyone you&apos;ve written to, how much and when, from the first message to the last, and the years you were
        closest.
      </Point>
      <Point icon="place" tint="place" title="Your places">
        Your homes and trips, worked out from the date and place of each photo, and every town you&apos;ve been to.
      </Point>
      <Point icon="post" tint="post" title="Your words">
        Your chats, posts, comments, notes and diary, and what you searched for, read, watched and listened to.
      </Point>
      <Point icon="mood" tint="mood" title="Your days">
        Your sleep, steps, moods and cycle from the apps you already use, side by side with the rest of your life.
      </Point>
      <Point icon="diary" tint="note" title="How you think">
        What you value and how you made your big choices, drawn from your own words, with the quotes they come from.
      </Point>
    </>
  );
}

/** What a digital self is for: looking back and planning ahead. */
function WhatItGives() {
  return (
    <>
      <T kind="display">What it gives you</T>
      <T soft>Your digital self is for looking back and for planning ahead.</T>
      <Point icon="past" tint="time" title="Help remembering">
        On this day brings back today&apos;s date in other years. People and My story show who you were close to and where
        you&apos;ve been.
      </Point>
      <Point icon="search" tint="search" title="Answers you can check">
        Ask &quot;When did I meet Leo?&quot; or &quot;Why did I leave that job?&quot; Every sentence points to the lines it
        comes from, with their dates.
      </Point>
      <Point icon="message" tint="post" title="Your twin">
        Talk with your digital self about your life, or let it draft a message in your voice. The facts it uses always
        come from your life.
      </Point>
      <Point icon="heart" tint="mood" title="What made you well">
        It sets your moods and health beside your work, homes and people, so you can see what your good stretches had in
        common. It doesn&apos;t diagnose anything.
      </Point>
      <Point icon="sun" tint="trip" title="A look ahead">
        Who you&apos;ve drifted from, anniversaries coming up, and the plans you write down.
      </Point>
      <Point icon="archive" tint="work" title="Yours to keep">
        If you leave a service or lose an account, your life stays on your phone.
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

/** How it's built, for anyone who wants to know before trusting it with their life. */
function UnderTheHood() {
  return (
    <>
      <T kind="display">Under the hood</T>
      <T soft>
        There&apos;s no Selfkeeper server and no account. Your digital self is built and kept on your phone, and its AI
        runs there too.
      </T>
      <Point icon="camera" tint="photo" title="Photos">
        It reads only the date and place saved with each photo. The pictures stay in your photo library, never copied,
        changed or uploaded.
      </Point>
      <Point icon="download" tint="post" title="Copies of your data">
        Every company lets you download a copy of your data. Selfkeeper reads the text in it (chats, posts, lists and
        places) and leaves the photos and videos out.
      </Point>
      <Point icon="map" tint="place" title="Places, offline">
        Towns come from a list inside the app. Home is where your photos keep coming back to, month after month; shorter
        stays are trips.
      </Point>
      <Point icon="people" tint="people" title="People">
        Counted from your messages: who wrote, how often and when. Group chats are kept apart from one-to-one talks.
      </Point>
      <Point icon="ai" tint="time" title="AI on the phone">
        Answers are written by the phone&apos;s own AI, such as Apple Intelligence or Gemini Nano. A sentence stays only
        if it points to your lines and its dates and numbers match them.
      </Point>
      <Point icon="message" tint="post" title="Your twin">
        It keeps each reply you wrote with the message before it. For a new message, the phone&apos;s own AI reads what
        you answered to messages like it and writes the next reply your way. The facts in it come from your life.
      </Point>
      <Point icon="archive" tint="work" title="Open files">
        Everything is kept in plain files in Selfkeeper&apos;s folder, and in your phone&apos;s backup too. A save never
        leaves a half-written file.
      </Point>
      <Point icon="code" tint="plain" title="Open rules">
        The phone and computer apps follow the same rules, and tests check that they agree. All the code is open on
        GitHub.
      </Point>
    </>
  );
}

/** Truth and control: your word wins, every answer has a source, and nothing leaves. The short one, before anything is
 * read, leaves out guesses and sources (the first page already says each answer shows where it comes from). */
function InYourHands({ short = false }: { short?: boolean }) {
  return (
    <>
      <T kind="display">In your hands</T>
      <T soft>Your digital self says only what your own life says, and you decide what stays.</T>
      <Point icon="note" tint="note" title="Your word wins">
        When your notes and a guess disagree, your notes win. Fix anything it gets wrong, and add what only you know.
      </Point>
      {short ? null : (
        <Point icon="search" tint="search" title="Every answer has a source">
          Each answer shows the lines it comes from, with their dates, so you can check it.
        </Point>
      )}
      {short ? null : (
        <Point icon="info" tint="plain" title="Guesses are marked">
          Where Selfkeeper works something out, like your home in a given year, it says it&apos;s a guess.
        </Point>
      )}
      <Point icon="lock" tint="book" title="Nothing leaves">
        No account, no cloud, no ads and no tracking. Nothing about you is sent anywhere.
      </Point>
      <Point icon="restart" tint="watch" title="Gone when you say">
        Delete everything and start over, under Me, removes all that Selfkeeper kept. Your photos and files stay where
        they were.
      </Point>
    </>
  );
}

/** How your digital self grows: today from the photos, over the next weeks from the copies, then for years. */
function HowLong() {
  return (
    <>
      <T kind="display">How long it takes</T>
      <T soft>Your digital self starts today and keeps growing with you.</T>
      <Point icon="camera" tint="photo" title="Today">
        Your photos give it your months, homes and trips in a minute or two.
      </Point>
      <Point icon="download" tint="post" title="Over the next weeks">
        Ask each company for a copy of your data. Most email you when it&apos;s ready:
      </Point>
      <Waits />
      <Point icon="message" tint="people" title="Once your chats are in">
        Your twin learns how you write, and your answers draw on everything you&apos;ve said.
      </Point>
      <Point icon="refresh" tint="time" title="For years">
        New photos join each time you open Selfkeeper, and you add notes and plans as life goes on.
      </Point>
    </>
  );
}

export type Page = { name: string; body: ReactNode };

/** The two pages before Where to start: short, because someone who just opened the app wants to get in. */
export const FIRST: Page[] = [
  { name: 'Your digital self', body: <InShort /> },
  { name: 'In your hands', body: <InYourHands short /> },
];

/** The full pages, under Me: the digital self as a whole, what it knows, what it gives you, under the hood, in your
 * hands, how long it takes. */
export const INTRO: Page[] = [
  { name: 'Your digital self', body: <DigitalSelf /> },
  { name: 'What it knows', body: <WhatItKnows /> },
  { name: 'What it gives you', body: <WhatItGives /> },
  { name: 'Under the hood', body: <UnderTheHood /> },
  { name: 'In your hands', body: <InYourHands /> },
  { name: 'How long it takes', body: <HowLong /> },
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
 * Pages side by side: swipe, or press Next. Skip goes to the last page, and there Back goes to the one before. With a
 * `done` (opened again from What's kept) every page has Close on the left, so the way back is always in sight, and the
 * last page has Done.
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
          {skip && last && page > 0 ? <Button title="Back" kind="quiet" onPress={() => go(page - 1)} /> : null}
          {done && !skip && !last ? <Button title="Close" kind="quiet" onPress={done} /> : null}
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
