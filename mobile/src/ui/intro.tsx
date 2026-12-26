// The pages that introduce Selfkeeper. They say "you": somebody new is told what the app is by somebody else, and only inside is it
// theirs and says "I". What they ask it and what they press says "I" and "my" here too. All six people who looked at both on
// December 26, 2026 chose it this way; with "I" everywhere, nobody knew whether they, the app or Irene was speaking.
//
// The examples are Irene's, who is made up, and it is said before the first one. Each is what the app says of her life
// (src/data/sample-life.json), and tests/intro.test.ts asks it.
//
// At first launch there are five short pages (FIRST): reclaim it, what it's for, ask it, what it predicts, you decide. They lead to
// Where to start (start.tsx). The full pages (INTRO) are for whoever wants to read more: What's kept, and privacy opens them again (app/intro.tsx),
// with Close on every page. Swipe or press Next.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { staysWords } from '../core/me.ts';
import { byWait } from '../core/sources.ts';
import { android } from './device';
import { Button, Icon, IconTile, T, Thumb, type IconName } from './kit';
import { hue, space, useColors, type Hue } from './theme';

/** Three made-up photos as prints on a table, over the reading of my photos (start.tsx). `size` is a print's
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

/** One thing to know: a colored icon, a few words in bold, a line or two under them, and a count (`share`) as dots with the
 * words beside them. Whose counts they are is said once, on top of the page. */
function Point({ icon, tint, title, share, children }: { icon: IconName; tint: Hue; title: string; share?: [yes: number, of: number, words: string]; children: ReactNode }) {
  return (
    <View accessible style={styles.point}>
      <IconTile name={icon} tint={tint} size={36} />
      <View style={{ flex: 1, gap: 2 }}>
        <T kind="subheading">{title}</T>
        <T kind="small" soft>
          {children}
        </T>
        {share ? <Share yes={share[0]} of={share[1]} words={share[2]} /> : null}
      </View>
    </View>
  );
}

/** A heading and what stands under it. */
function Top({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <T kind="display" header>
        {title}
      </T>
      <T soft>{children}</T>
    </>
  );
}

/** One thing a company or the phone has of her, on a slip of paper that lies a little crooked. */
function Slip({ icon, from, words, turn }: { icon: IconName; from: string; words: string; turn: number }) {
  const c = useColors();
  return (
    <View accessible style={[styles.slip, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow, transform: [{ rotate: `${turn}deg` }] }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name={icon} size={15} color={c.soft} />
        <T kind="tiny" soft style={{ flexShrink: 1 }}>
          {from}
        </T>
      </View>
      <T kind="small">{words}</T>
    </View>
  );
}

/** From the companies to one page about her: what reclaiming a digital self means, in one picture. */
function Reclaim() {
  const c = useColors();
  // two slips side by side, or one under the other when the phone's text is large
  const wide = useWindowDimensions().fontScale < 1.4;
  const row = { flexDirection: wide ? ('row' as const) : ('column' as const), gap: 12 };
  return (
    <>
      <Top title="Reclaim your digital self">
        Companies have known for years where you went and who you wrote to, and they use it to predict what you&apos;ll do next. Take
        a copy back. On your phone it becomes your digital self, and the predictions are for you.
      </Top>
      <T kind="tiny" soft style={{ marginTop: 4 }}>
        An example: Irene Brooks, who is made up
      </T>
      <View style={{ gap: 12 }}>
        <View style={row}>
          <Slip icon="camera" from="Photos" words="Lisbon, August 2021" turn={-2} />
          <Slip icon="message" from="WhatsApp" words="“Love you, sweetheart”" turn={1.5} />
        </View>
        <View style={row}>
          <Slip icon="search" from="Google" words="flights berlin lisbon" turn={1.5} />
          <Slip icon="music" from="Spotify" words="Radiohead, April 2019" turn={-2} />
        </View>
      </View>
      <View style={{ alignItems: 'center', transform: [{ rotate: '90deg' }] }}>
        <Icon name="chevron" size={20} color={c.accent} />
      </View>
      <View accessible style={[styles.her, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}>
        <T kind="display">I&apos;m Irene</T>
        <T kind="small" soft>
          It&apos;s my digital self
        </T>
        {['I live in Berlin', 'My people: Anna, Leo and Grandpa', 'Coming in June: Grandpa turns 94'].map((line, i) => (
          <View key={line} style={{ paddingTop: 9, marginTop: i ? 0 : 5, borderTopWidth: 1, borderColor: c.line }}>
            <T kind="small">{line}</T>
          </View>
        ))}
      </View>
    </>
  );
}

/** One reason to have it, larger than a Point: there are three on the page and nothing else. */
function Reason({ icon, tint, title, children }: { icon: IconName; tint: Hue; title: string; children: ReactNode }) {
  return (
    <View accessible style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
      <IconTile name={icon} tint={tint} size={52} />
      <View style={{ flex: 1, gap: 4 }}>
        <T kind="heading">{title}</T>
        <T soft>{children}</T>
      </View>
    </View>
  );
}

/** What it is for. Each reason says what the app does and promises no more: a lost phone without a backup is still a lost copy,
 * and worry is not something an app cures. */
function Reasons() {
  return (
    <>
      <T kind="display" header>
        What it&apos;s for
      </T>
      <View style={{ gap: 32, marginTop: 20 }}>
        <Reason icon="archive" tint="work" title="Keep your data">
          If you leave a service or lose an account, your copy stays on your phone.
        </Reason>
        <Reason icon="mood" tint="mood" title="Worry less">
          When you dread something, it shows how often things went better than you thought.
        </Reason>
        <Reason icon="diary" tint="note" title="Trust yourself">
          When you have a big choice to make, it shows how you chose before and what mattered to you.
        </Reason>
      </View>
      <T kind="tiny" soft style={{ marginTop: 14 }}>
        An example from Irene, who is made up
      </T>
      <Then was="What Irene dreaded" first="Nobody will come to the studio opening" now="How it went" then="Forty people" />
    </>
  );
}

/** A question of hers and its answer, with where it comes from, as Ask shows them. */
function Talk({ when, ask, answer, from }: { when: string; ask: string; answer: string; from: string }) {
  const c = useColors();
  return (
    <View accessible style={{ gap: 6 }}>
      <T kind="tiny" soft style={{ fontWeight: '600' }}>
        {when}
      </T>
      <View style={[styles.mine, { backgroundColor: c.accentSoft }]}>
        <T kind="small">{ask}</T>
      </View>
      <View style={[styles.its, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}>
        <T kind="small">{answer}</T>
        <T kind="tiny" soft>
          {from}
        </T>
      </View>
    </View>
  );
}

function Asked() {
  return (
    <>
      <Top title="Ask it about your life">
        It answers from your own photos, messages and notes. If the answer isn&apos;t there, it says it doesn&apos;t know.
      </Top>
      <T kind="tiny" soft>
        Questions from Irene, the made-up example
      </T>
      <Talk when="About the past" ask="When did I meet Leo?" answer="On March 14, 2021, at Anna's birthday party." from="from my own words" />
      <Talk when="About now" ask="Who am I losing touch with?" answer="Maybe Daniel. We last wrote in June 2024." from="counted from my data" />
      <Talk
        when="About the future"
        ask="How will a new job go?"
        answer="Last time, the first month was one of my best. July was low, and by August I was back up."
        from="from my moods and what I wrote"
      />
    </>
  );
}

/** A count as small dots, the times it came true filled, and the same in words beside them. */
function Share({ yes, of, words }: { yes: number; of: number; words: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 4, paddingTop: 3 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: of }, (_, i) => (
          <View key={i} style={[styles.share, { backgroundColor: i < yes ? c.accent : c.line }]} />
        ))}
      </View>
      <T kind="tiny" soft>
        {words}
      </T>
    </View>
  );
}

/** What it predicts: each question, what is counted for it, and Irene's count from its page on Me or People. Her name isn't in the list,
 * the line on top says that the numbers are an example. The full page has two more. */
function Predicts({ full = false }: { full?: boolean }) {
  return (
    <>
      <Top title="What it predicts">It counts how things went in your life before. The numbers here are an example from a made-up life.</Top>
      <Point icon="trip" tint="trip" title="Where will I go next?" share={[4, 5, '4 of 5 times']}>
        A place you keep looking up, and how often places like that became a trip.
      </Point>
      <Point icon="star" tint="note" title="Will my wishes come true?" share={[3, 5, '3 of 5 wishes']}>
        How many of your big wishes came true within two years.
      </Point>
      <Point icon="mood" tint="mood" title="Will it be as bad as I think?" share={[6, 9, '6 of 9 times']}>
        How often the things you dreaded went better than you thought.
      </Point>
      <Point icon="message" tint="post" title="Will an old friend write back?" share={[8, 14, '8 of 14 times']}>
        How often friends answered the same day when you wrote after a long silence.
      </Point>
      {full ? (
        <Point icon="check" tint="book" title="How long will this chore take?" share={[10, 12, '10 of 12 chores']}>
          How many chores you had put off for a month or longer took under an hour.
        </Point>
      ) : null}
      <Point icon="home" tint="place" title="Will I move?" share={[7, 10, '7 of 10 times']}>
        You say if you think you&apos;ll move, and it shows how likely that is.
      </Point>
      {full ? (
        <Point icon="calendar" tint="calendar" title="What&apos;s coming in 2027?">
          The dates you already know: birthdays, plans, how long it has been since you met someone or moved. If you wrote something back
          then, it stands under the date.
        </Point>
      ) : null}
      <T kind="tiny" soft>
        Photos alone don&apos;t give your own numbers. They come as you add chats and searches, and write things down.
      </T>
    </>
  );
}

/** Two lines, one that became the other: a dread and how it went, a guess and the words that corrected it. */
function Then({ was, first, now, then }: { was: string; first: string; now: string; then: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 6, marginTop: 6 }}>
      <View accessible style={{ gap: 6 }}>
        <T kind="tiny" soft style={{ fontWeight: '600' }}>
          {was}
        </T>
        <View style={[styles.line, { backgroundColor: c.field, borderColor: c.line }]}>
          <T soft>{first}</T>
        </View>
      </View>
      <View style={{ alignItems: 'center', transform: [{ rotate: '90deg' }] }}>
        <Icon name="chevron" size={20} color={c.accent} />
      </View>
      <View accessible style={{ gap: 6 }}>
        <T kind="tiny" soft style={{ fontWeight: '600' }}>
          {now}
        </T>
        <View style={[styles.line, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}>
          <T style={{ fontWeight: '600' }}>{then}</T>
        </View>
      </View>
    </View>
  );
}

/** Truth and control: your word wins, every answer has a source, and it stays on this phone (the backup said in the same sentence,
 * core/me.ts: staysWords). The short one, before anything is read, leaves out the sources and the guesses. */
function YouDecide({ short = false }: { short?: boolean }) {
  return (
    <>
      <Top title="You decide what it says">It&apos;s about you, so you have the last word</Top>
      <Point icon="note" tint="note" title="You can correct it">
        If your home, a trip or a person is wrong, you change it, and your version stays.
      </Point>
      <Point icon="heart" tint="mood" title="You choose what comes up">
        You can hide a person, a date or a question, and bring it back in Settings.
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
      <Point icon="lock" tint="book" title="Where your life is kept">
        {staysWords(android, 'your')} The app is free, with no account, no ads and no tracking.
      </Point>
      <Point icon="trash" tint="watch" title="You can delete everything">
        One button in Settings empties the app. Your data stays on the phone.
      </Point>
      <Then was="What it guessed" first="I live in Potsdam" now="After you correct it" then="I live in Berlin" />
    </>
  );
}

/** One moment on the line of her life. */
function Moment({ icon, tint, when, words, small, last }: { icon: IconName; tint: Hue; when: string; words: string; small: string; last?: boolean }) {
  const c = useColors();
  return (
    <View accessible style={{ flexDirection: 'row', gap: 14 }}>
      <View style={{ alignItems: 'center' }}>
        <IconTile name={icon} tint={tint} size={36} />
        {last ? null : <View style={{ flex: 1, width: 2, marginVertical: 4, backgroundColor: c.line }} />}
      </View>
      <View style={{ flex: 1, gap: 1, paddingBottom: last ? 0 : 18 }}>
        <T kind="tiny" soft>
          {when}
        </T>
        <T kind="subheading">{words}</T>
        <T kind="small" soft>
          {small}
        </T>
      </View>
    </View>
  );
}

/** What a digital self is: one life on one line, from what was to what is coming. */
function InTime() {
  return (
    <>
      <Top title="Your digital self">
        Selfkeeper puts your life together on your phone, from what you already have. It remembers what was, knows who you are now, and
        shows what&apos;s coming.
      </Top>
      <T kind="tiny" soft>
        An example: Irene Brooks, who is made up
      </T>
      <View>
        <Moment icon="past" tint="time" when="March 14, 2021" words="Irene met Leo" small="At Anna's birthday party. Irene wrote it down back then." />
        <Moment icon="trip" tint="trip" when="August 2021" words="Nine days in Lisbon" small="Found from the day and place of the photos." />
        <Moment icon="person" tint="people" when="Today" words="Irene lives in Berlin" small="The closest people are Anna, Leo and Grandpa. If a line is wrong, Irene can change it." />
        <Moment icon="cake" tint="mood" when="June 18" words="Grandpa turns 94" small="What Irene wrote about it before stands under the date." />
        <Moment icon="note" tint="note" when="A day Irene dreads" words="Irene writes it down" small="The note stays closed until the day after. Then the app asks how it really was." last />
      </View>
    </>
  );
}

/** What a digital self is made of: what is already there. */
function WhatItKnows() {
  return (
    <>
      <Top title="What it knows">It&apos;s made from what you already have, so you don&apos;t need to write your life down</Top>
      <Point icon="book" tint="book" title="Your story">
        Your years and months, from your first photo to today: where you lived, every trip, and what happened.
      </Point>
      <Point icon="people" tint="people" title="Your people">
        Everyone you&apos;ve written to: since when, how much, and where you stopped.
      </Point>
      <Point icon="place" tint="place" title="Your places">
        Your homes and trips, worked out from the day and place of each photo, and the countries and towns you&apos;ve been to.
      </Point>
      <Point icon="post" tint="post" title="Your words">
        Your chats, posts, notes and diary, and what you searched for, read, watched and listened to.
      </Point>
      <Point icon="moon" tint="time" title="Your days">
        Your sleep, steps, moods and cycle from the apps you already use, beside the rest of your life.
      </Point>
      <Point icon="diary" tint="note" title="How you think">
        What you value and how you made your big choices, with the quotes they come from.
      </Point>
    </>
  );
}

/** What a digital self is for, now that it's there. */
function WhatItGives() {
  return (
    <>
      <Top title="What it gives you">Something to ask, on an ordinary day and on a hard one</Top>
      <Point icon="search" tint="search" title="Answers you can check">
        Ask &quot;When did I meet Leo?&quot;, &quot;How did I sleep last month?&quot; or &quot;How will a new job go?&quot; Each answer
        shows what it comes from.
      </Point>
      <Point icon="past" tint="time" title="Something you forgot">
        Tap &quot;Tell me something I forgot&quot;, and it shows something you once wrote.
      </Point>
      <Point icon="message" tint="people" title="Someone to write to">
        It shows who you haven&apos;t written to in a long while, and where you stopped. You send everything yourself.
      </Point>
      <Point icon="post" tint="post" title="Help writing back">
        Paste a message, and see how you answered one like it before. On a phone with its own AI, it also drafts a reply the way
        you&apos;d write it.
      </Point>
      <Point icon="heart" tint="mood" title="A page for a hard day">
        Large type, your people one tap away, a note you left yourself on a better day, and numbers to call.
      </Point>
      <Point icon="sun" tint="trip" title="What made you well">
        Your moods beside your work, homes and people, so you see what your good stretches had in common. It doesn&apos;t diagnose
        anything.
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
  // Telegram is left out here on purpose; how to bring it in stands on the Add page
  const groups = byWait().map(({ when, names }) => ({ when, names: names.filter((name) => name !== 'Telegram') })).filter((group) => group.names.length);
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
                {group.names.map((name) => name.replace(/ (?=\()/g, '\u00a0')).join(', ')}
              </T>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** How it's built, for anyone who wants to know before trusting it with their life. */
function HowItWorks() {
  return (
    <>
      <Top title="How it works">Your digital self is built and kept on your phone, and the AI that writes for it runs there too</Top>
      <Point icon="camera" tint="photo" title="Photos">
        It reads only the date and place saved with each photo. The pictures stay in your photo library, never copied, changed or
        uploaded.
      </Point>
      <Point icon="download" tint="post" title="Copies of your data">
        Every company lets you download a copy of your data. Selfkeeper reads the text in it (chats, posts, lists and places) and
        leaves the photos and videos out.
      </Point>
      <Point icon="map" tint="place" title="Places, offline">
        Towns come from a list inside the app. Home is where your photos keep coming back to, month after month; shorter stays are
        trips.
      </Point>
      <Point icon="people" tint="people" title="People">
        Counted from your messages: who wrote, how often and when. Group chats are kept apart from one-to-one talks.
      </Point>
      <Point icon="star" tint="trip" title="Predictions">
        Counted from how things went for you before, once there are eight or more to count. The one about moving is counted from other
        people&apos;s answers, and nothing about you is sent.
      </Point>
      <Point icon="ai" tint="time" title="AI on the phone">
        Most answers are counted or found, with no AI. Where the phone has its own, such as Apple Intelligence or Gemini Nano, it can
        write one. A sentence stays only if it points to your lines and its dates and numbers match them.
      </Point>
      <Point icon="message" tint="post" title="Replies in your words">
        It keeps each reply you wrote with the message before it. For a new message, it looks at your replies to messages like it. The
        facts in a draft come from your life.
      </Point>
      <Point icon="archive" tint="work" title="Open files">
        Everything is kept in plain files in Selfkeeper&apos;s folder. A save never leaves a half-written file.
      </Point>
      <Point icon="code" tint="plain" title="Open rules">
        The phone and computer apps follow the same rules, and tests check that they agree. All the code is open on GitHub.
      </Point>
    </>
  );
}

/** How my digital self grows: today from the photos, next from the copies, then for years. */
function HowLong() {
  return (
    <>
      <Top title="How long it takes">It starts today and keeps growing with you</Top>
      <Point icon="camera" tint="photo" title="Today">
        Your photos give it your months, homes and trips in a minute or two.{' '}
        {android ? 'A WhatsApp chat can come in today too.' : 'Health, your calendar, contacts and a WhatsApp chat can come in today too.'}
      </Point>
      <Point icon="download" tint="post" title="Next">
        You ask each company for a copy of your data, and Selfkeeper shows you how. Most email you when it&apos;s ready:
      </Point>
      <Waits />
      <Point icon="message" tint="people" title="Once your chats are in">
        You can ask about people, and it learns how you write.
      </Point>
      <Point icon="refresh" tint="time" title="For years">
        New photos join each time you open Selfkeeper, and you add notes and plans as life goes on.
      </Point>
    </>
  );
}

export type Page = { name: string; body: ReactNode };

/** The five pages before Where to start: short, because someone who just opened the app wants to get in. */
export const FIRST: Page[] = [
  { name: 'Reclaim your digital self', body: <Reclaim /> },
  { name: "What it's for", body: <Reasons /> },
  { name: 'Ask it about your life', body: <Asked /> },
  { name: 'What it predicts', body: <Predicts /> },
  { name: 'You decide what it says', body: <YouDecide short /> },
];

/** The full pages: the digital self as a whole, what it knows, gives and predicts, how it works, that you decide, how long it takes. */
export const INTRO: Page[] = [
  { name: 'Your digital self', body: <InTime /> },
  { name: 'What it knows', body: <WhatItKnows /> },
  { name: 'What it gives you', body: <WhatItGives /> },
  { name: 'What it predicts', body: <Predicts full /> },
  { name: 'How it works', body: <HowItWorks /> },
  { name: 'You decide what it says', body: <YouDecide /> },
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
  slip: { flex: 1, borderWidth: 1, borderRadius: 12, borderCurve: 'continuous', paddingHorizontal: 13, paddingVertical: 10, gap: 3 },
  her: { borderWidth: 1, borderRadius: space.radius, borderCurve: 'continuous', paddingHorizontal: 18, paddingVertical: 14, gap: 4 },
  line: { borderWidth: 1, borderRadius: 14, borderCurve: 'continuous', paddingHorizontal: 16, paddingVertical: 12, gap: 1 },
  mine: { alignSelf: 'flex-end', maxWidth: '86%', borderRadius: 18, borderCurve: 'continuous', borderBottomRightRadius: 6, paddingHorizontal: 14, paddingVertical: 9 },
  its: { alignSelf: 'flex-start', maxWidth: '92%', borderWidth: 1, borderRadius: 18, borderCurve: 'continuous', borderBottomLeftRadius: 6, paddingHorizontal: 14, paddingVertical: 10, gap: 3 },
  share: { width: 10, height: 10, borderRadius: 5 },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 5 },
  pip: { height: 8, borderRadius: 4 },
  // as tall as the Next button, so the dots stay put on the last page, where there's no button
  side: { flex: 1, minHeight: 52, justifyContent: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.gutter, paddingTop: 10 },
});
