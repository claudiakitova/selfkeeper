// Something good: one good thing at a time, the whole screen for it, and a button for the next one. Kind words someone
// wrote me, a photo of mine, a trip, or a line of my own, and each card says which (core/good.ts). It begins with another
// card each time I open it. "Hide this" takes a thing out for good; what I hid, and whether the words of someone
// who has died may come up, are in one place at the bottom. The space for the card is as tall as the tallest one, so the
// buttons stay under my thumb. Nothing to type, no counts. The good things are gathered once, after the screen shows (it
// reads every reply), and kept while the life is the same; my marks (quiet, care, died) are applied each time.

import { Stack } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, StyleSheet, useWindowDimensions, View } from 'react-native';

import { firstName } from '../../../core/about.ts';
import { count, span, when } from '../../../core/dates.ts';
import { goneWithWords, goneWordsKey, goodKindWords, goodOrder, goodThings, notThisKey, takenOut, type Good } from '../../../core/good.ts';
import type { Life } from '../../../core/life.ts';
import { theirDaySaid } from '../../../core/theirday.ts';
import { Button, Group, Label, Row, Screen, T, Thumb } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { useOwnWords } from '../../../ui/me/about';
import { Fold } from '../../../ui/me/parts';
import { goTo } from '../../../ui/go';
import { space, useColors } from '../../../ui/theme';

/** What was gathered from a life, kept while that life is the one in use. */
const gathered = new WeakMap<Life, Good[]>();
/** The card I saw last, so the next opening doesn't begin with it. */
let lastSeen: string | null = null;
const LINE = 30;
const BIG = { fontSize: 22, lineHeight: LINE };

export default function SomethingGood() {
  const { life, files, photos, mine, setMine, today, source } = useLife();
  const { all: ownWords } = useOwnWords();
  const c = useColors();
  const { width, fontScale } = useWindowDimensions();
  const [, readNow] = useState(0);
  const [at, setAt] = useState(0);
  // another order each time the screen opens
  const [opening] = useState(() => ({ turn: Math.floor(Date.now() / 1000) % 1_000_000, last: lastSeen }));
  useEffect(() => {
    if (!life || gathered.has(life)) return;
    const later = setTimeout(() => {
      gathered.set(life, goodThings({ life, replies: files.replies, photos, moods: files.moods, ownWords }));
      readNow((n) => n + 1);
    }, 60);
    return () => clearTimeout(later);
  }, [life, files, photos, ownWords]);
  const goods = life ? gathered.get(life) : undefined;
  const order = useMemo(() => (goods ? goodOrder(goods, mine, today, opening.turn, opening.last) : null), [goods, mine, today, opening]);
  const good = order?.length ? order[at % order.length] : null;
  useEffect(() => {
    if (good) lastSeen = good.key;
  }, [good]);

  const title = <Stack.Screen options={{ title: 'Something good' }} />;
  if (!order || !goods) {
    return (
      <Screen padTop={false}>
        {title}
        <T soft>Finding something good…</T>
      </Screen>
    );
  }
  const choices = <WhatShows goods={goods} />;
  if (!good) {
    return (
      <Screen padTop={false}>
        {title}
        <T style={BIG}>I can write myself a few kind words, for a day like this one.</T>
        <Button title="Write a note to myself" icon="note" onPress={() => goTo('/self')} />
        <T soft>When my photos or my chats are in, a good one from them shows here, one at a time.</T>
        {choices}
      </Screen>
    );
  }
  const size = width - space.gutter * 2;
  const tall = Math.round(size * 0.8);
  // room for the tallest card: a picture with two lines under it, or the longest words. A letter is about half as wide
  // as it is tall.
  const text = (words: string, room: number) => Math.ceil(words.length / Math.max(6, room / (BIG.fontSize * fontScale * 0.52))) + 1;
  const longest = Math.max(0, ...order.map((one) => (one.kind === 'words' ? text(one.said, size - 40) : one.kind === 'mine' ? text(one.text, size - 40) : 0)));
  const height = Math.max(tall + 14 + (2 * LINE + 24) * fontScale, 40 + (longest * LINE + 27 + 26 + 19) * fontScale + 36);
  const photo = (id: string, place: string | null) => <Thumb id={id} size={size} height={tall} place={photos.get(id)?.place ?? place} sample={source === 'sample'} radius={20} />;
  const next = () => setAt(at + 1);
  const notThis = () => {
    // the next card takes this one's place in the order, so the count stays where it is
    setMine(notThisKey(good), good.day);
    AccessibilityInfo.announceForAccessibility('Hidden. It won’t come up again.');
    setAt(at % order.length);
  };

  return (
    <Screen padTop={false}>
      {title}
      <View accessibilityLiveRegion="polite" style={{ minHeight: height, gap: 14 }}>
        {good.kind === 'photo' ? (
          <>
            {photo(good.photoId, good.place)}
            <View style={{ gap: 4 }}>
              <Label>{goodKindWords(good)}</Label>
              <T style={BIG}>{good.place ? `${good.place}, ${when(good.day)}` : when(good.day)}</T>
            </View>
          </>
        ) : good.kind === 'trip' ? (
          <>
            {good.photoId ? photo(good.photoId, good.place) : null}
            <View style={{ gap: 4 }}>
              <Label>{goodKindWords(good)}</Label>
              <T style={BIG}>{good.place}</T>
              <T soft style={styles.small}>{`${span(good.day, good.until)}, ${count(good.days, 'day')}`}</T>
            </View>
          </>
        ) : (
          <View style={[styles.words, { backgroundColor: c.note }]}>
            <Label>{goodKindWords(good)}</Label>
            <T kind="heading">{good.kind === 'words' ? `${firstName(good.person)} wrote:` : 'I wrote:'}</T>
            <T style={BIG}>{`“${good.kind === 'words' ? good.said : good.text}”`}</T>
            <T soft style={styles.small}>
              {good.kind === 'words' ? theirDaySaid(good) : when(good.day)}
            </T>
          </View>
        )}
      </View>
      {order.length > 1 ? <Button title="Show me another" onPress={next} /> : null}
      <Button title="Hide this" kind="quiet" onPress={notThis} />
      {choices}
    </Screen>
  );
}

/** The one place for what I decided about this screen: the things I took out, each a tap from coming back, and whether
 * the kind words of someone who has died may come up. Nothing until there is something to decide. */
function WhatShows({ goods }: { goods: Good[] }) {
  const { mine, setMine } = useLife();
  const out = useMemo(() => takenOut(mine, goods), [mine, goods]);
  const gone = useMemo(() => goneWithWords(goods, mine), [goods, mine]);
  if (!out.length && !gone.length) return null;
  return (
    <Fold icon="heart" tint="plain" title="What shows here" detail={out.length ? 'What I hid, to bring back' : 'What I can let in'}>
      {out.length ? (
        <Group>
          {out.map(([key, name], i) => (
            <Row key={key} title={name} detail="Let it come up again" onPress={() => setMine(key, null)} last={i === out.length - 1} />
          ))}
        </Group>
      ) : null}
      {gone.length ? (
        <>
          <T kind="small" soft>
            The words of someone who has passed away come up here only if I choose it.
          </T>
          <Group>
            {gone.map((person, i) => (
              <Row
                key={person.name}
                title={person.chosen ? `${person.shown}'s kind words can come up` : `${person.shown}'s words don't come up`}
                detail={person.chosen ? 'Leave them out again' : `Let ${person.shown}'s kind words come up`}
                onPress={() => setMine(goneWordsKey(person.name), person.chosen ? null : 'yes')}
                last={i === gone.length - 1}
              />
            ))}
          </Group>
        </>
      ) : null}
    </Fold>
  );
}

const styles = StyleSheet.create({
  words: { flexGrow: 1, borderRadius: 20, borderCurve: 'continuous', padding: 20, gap: 8, justifyContent: 'center' },
  small: { fontSize: 19, lineHeight: 26 },
});
