// Something good: one good thing at a time, the whole screen for it, and a button for the next one. A photo of mine
// with its day and place, kind words someone wrote me with who and when, or a line of my own (core/good.ts). Nothing to
// type, no counts. The good things are gathered once, after the screen shows (it reads every reply), and kept while the
// life is the same; my marks (quiet, care) are applied each time.

import { Stack } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { firstName } from '../../../core/about.ts';
import { when } from '../../../core/dates.ts';
import { goodOrder, goodThings, type Good } from '../../../core/good.ts';
import type { Life } from '../../../core/life.ts';
import { Button, Screen, T, Thumb } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { useOwnWords } from '../../../ui/me/about';
import { space, useColors } from '../../../ui/theme';

/** What was gathered from a life, kept while that life is the one in use. */
const gathered = new WeakMap<Life, Good[]>();
const BIG = { fontSize: 26, lineHeight: 35 };

export default function SomethingGood() {
  const { life, files, photos, mine, today, source } = useLife();
  const { all: ownWords } = useOwnWords();
  const c = useColors();
  const { width } = useWindowDimensions();
  const [, readNow] = useState(0);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!life || gathered.has(life)) return;
    const later = setTimeout(() => {
      gathered.set(life, goodThings(life, files.replies, photos, ownWords));
      readNow((n) => n + 1);
    }, 60);
    return () => clearTimeout(later);
  }, [life, files, photos, ownWords]);
  const goods = life ? gathered.get(life) : undefined;
  const order = useMemo(() => (goods ? goodOrder(goods, mine, today) : null), [goods, mine, today]);

  const title = <Stack.Screen options={{ title: 'Something good' }} />;
  if (!order) {
    return (
      <Screen padTop={false}>
        {title}
        <T soft>Finding something good…</T>
      </Screen>
    );
  }
  if (!order.length) {
    return (
      <Screen padTop={false}>
        {title}
        <T style={BIG}>Nothing here yet.</T>
        <T soft>When my photos or my chats are in, a good one from them shows here, one at a time.</T>
      </Screen>
    );
  }
  const good = order[at % order.length];
  const size = width - space.gutter * 2;
  const photo = (id: string) => <Thumb id={id} size={size} height={Math.round(size * 0.8)} place={photos.get(id)?.place} sample={source === 'sample'} radius={20} />;

  return (
    <Screen padTop={false}>
      {title}
      <View accessibilityLiveRegion="polite" style={{ gap: 14 }}>
        {good.kind === 'photo' ? (
          <>
            {photo(good.photoId)}
            <T style={BIG}>{good.place ? `${good.place}, ${when(good.day)}` : when(good.day)}</T>
          </>
        ) : good.kind === 'words' ? (
          <>
            {good.photoId ? photo(good.photoId) : null}
            <T kind="heading">{`${firstName(good.person)} wrote:`}</T>
            <T style={BIG}>{`“${good.said}”`}</T>
            <T style={{ color: c.soft, fontSize: 19, lineHeight: 26 }}>{when(good.day)}</T>
          </>
        ) : (
          <>
            <T kind="heading">I wrote:</T>
            <T style={BIG}>{`“${good.text}”`}</T>
          </>
        )}
      </View>
      {order.length > 1 ? <Button title="Show me another" onPress={() => setAt(at + 1)} /> : null}
    </Screen>
  );
}
