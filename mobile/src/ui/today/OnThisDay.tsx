// Memories from this day in other years, as big cards to swipe, one thing on each: words of mine (a note, a post, my
// reply in a chat with what they wrote over it, a trip) on a calm card, or that day's photos filling the card with the
// place over them. A photo and my words are never on one card, so a picture is never read as a picture of what I wrote.
// Dots under the pages show where I am and take me to a page. A tap on a card opens that day; a drag across it only
// turns the page.

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import { gesture, pagesKey, pageShown, type MemoryCard } from '../../core/today.ts';
import { IconTile, T, Thumb, type IconName } from '../kit';
import { space, useColors, type Hue } from '../theme';
import { SectionLabel } from './SectionLabel';

const HEIGHT = 264;
/** The shade under the words on a photo: bands that darken toward the bottom, so white words read on any photo. */
const SHADE = Array.from({ length: 48 }, (_, i) => 0.74 * ((i + 1) / 48) ** 1.4);
const keyOf = (card: MemoryCard) => `${card.day}:${card.kind}`;

export function OnThisDay({
  cards,
  near,
  sample,
  placeOf,
}: {
  cards: MemoryCard[];
  /** the memories are from a day near this one, not this exact day */
  near: boolean;
  sample: boolean;
  placeOf: (id: string) => string | null | undefined;
}) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const pageWidth = width + space.gutter * 2;
  // The page lives with the cards and the width it was measured for: new cards (a note saved, a new day) or a new width
  // start again on page 1, the same moment the pages are drawn again from the start, so dot and card always agree.
  const pages = pagesKey(cards, pageWidth);
  const [at, setAt] = useState({ pages, page: 0 });
  const page = pageShown(at, pages, cards.length);
  const pager = useRef<ScrollViewInstance>(null);
  const show = (to: number) => {
    const next = Math.max(0, Math.min(cards.length - 1, to));
    pager.current?.scrollTo({ x: next * pageWidth, animated: true });
    setAt({ pages, page: next });
  };
  // back on Today, the first memory again with the first dot (a browser may have put the pages back at the start)
  useFocusEffect(
    useCallback(() => {
      pager.current?.scrollTo({ x: 0, animated: false });
      setAt((now) => (now.page ? { ...now, page: 0 } : now));
    }, [setAt]),
  );
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!pageWidth) return;
    const to = Math.max(0, Math.min(cards.length - 1, Math.round(e.nativeEvent.contentOffset.x / pageWidth)));
    if (to !== page) setAt({ pages, page: to });
  };
  // a tap opens the day; a drag never does
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const scrolling = useRef(false);
  const down = (e: GestureResponderEvent) => {
    start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    dragged.current = false;
  };
  const up = (e: GestureResponderEvent) => {
    const from = start.current;
    if (!from) return;
    const was = gesture(e.nativeEvent.pageX - from.x, e.nativeEvent.pageY - from.y);
    dragged.current = was !== 'tap';
    // a mouse drag across the card turns the page, as a finger does
    if (!scrolling.current && (was === 'next' || was === 'before')) show(page + (was === 'next' ? 1 : -1));
  };
  const open = (card: MemoryCard) => {
    if (dragged.current || scrolling.current) return;
    router.push({ pathname: '/day/[day]', params: { day: card.day } });
  };
  return (
    <View style={{ gap: 10, marginTop: 8 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <SectionLabel>{near ? 'Around this day' : 'On this day'}</SectionLabel>
      {width ? (
        <ScrollView
          key={pages}
          ref={pager}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={settle}
          onMomentumScrollEnd={settle}
          onScrollBeginDrag={() => {
            scrolling.current = true;
          }}
          onScrollEndDrag={(e) => {
            settle(e);
            // the press that ends a drag comes just after it: let it pass first
            setTimeout(() => {
              scrolling.current = false;
            }, 120);
          }}
          scrollEventThrottle={32}
          style={{ marginHorizontal: -space.gutter }}
        >
          {cards.map((card) => (
            <View key={keyOf(card)} style={{ width: pageWidth, paddingHorizontal: space.gutter, paddingBottom: 6 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={card.label}
                accessibilityHint="Opens that day"
                onPressIn={down}
                onPressOut={up}
                onPress={() => open(card)}
                style={({ pressed }) => [
                  styles.card,
                  { backgroundColor: card.photoId ? c.field : c.note, transform: [{ scale: pressed ? 0.985 : 1 }] },
                ]}
              >
                {card.photoId ? (
                  <PhotoMemory card={card} width={width} sample={sample} place={placeOf(card.photoId)} />
                ) : (
                  <WordsMemory card={card} />
                )}
              </Pressable>
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={{ height: HEIGHT + 6 }} />
      )}
      {cards.length > 1 ? (
        <View style={styles.dots}>
          {cards.map((card, i) => (
            // the dot is small; the place to tap around it is a fingertip wide
            <Pressable
              key={keyOf(card)}
              accessibilityRole="button"
              accessibilityLabel={`Memory ${i + 1} of ${cards.length}`}
              accessibilityState={{ selected: i === page }}
              onPress={() => show(i)}
              style={styles.dotTap}
            >
              <View style={[styles.dot, { backgroundColor: i === page ? c.accent : c.line }]} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function PhotoMemory({ card, width, sample, place }: { card: MemoryCard; width: number; sample: boolean; place?: string | null }) {
  return (
    <View style={{ width, height: HEIGHT }}>
      <Thumb id={card.photoId as string} size={width} height={HEIGHT} radius={0} sample={sample} place={place} />
      <View style={[StyleSheet.absoluteFill, { top: HEIGHT * 0.3 }]} pointerEvents="none">
        {SHADE.map((alpha) => (
          <View key={alpha} style={{ flex: 1, backgroundColor: `rgba(20, 14, 10, ${alpha.toFixed(3)})` }} />
        ))}
      </View>
      <View style={styles.words} pointerEvents="none">
        <T kind="tiny" style={[styles.ago, { color: '#FFFFFF', opacity: 0.92 }]}>
          {card.ago.toUpperCase()}
        </T>
        <T kind="display" lines={2} style={{ color: '#FFFFFF' }}>
          {card.title}
        </T>
        <T kind="small" lines={1} style={{ color: '#FFFFFF', opacity: 0.92 }}>
          {card.detail}
        </T>
      </View>
    </View>
  );
}

const ICONS: Record<string, [IconName, Hue]> = {
  note: ['note', 'note'],
  trip: ['trip', 'trip'],
  first: ['message', 'people'],
  reply: ['message', 'people'],
  post: ['post', 'post'],
  diary: ['diary', 'note'],
  calendar: ['calendar', 'calendar'],
  kept: ['note', 'note'],
  book: ['book', 'book'],
};

function WordsMemory({ card }: { card: MemoryCard }) {
  const [icon, tint] = ICONS[card.kind] ?? ['past', 'plain'];
  return (
    <View style={{ height: HEIGHT, padding: 20, justifyContent: 'space-between' }}>
      <IconTile name={icon} tint={tint} size={40} />
      <View style={{ gap: 4 }}>
        <T kind="tiny" soft style={styles.ago}>
          {card.ago.toUpperCase()}
        </T>
        {card.before ? (
          <T kind="small" soft lines={2}>
            {card.before}
          </T>
        ) : null}
        <T kind="display" lines={card.before ? 2 : 3}>
          {card.title}
        </T>
        {card.body ? (
          <T kind="small" lines={2}>
            {card.body}
          </T>
        ) : null}
        <T kind="small" soft lines={1}>
          {card.detail}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: HEIGHT, borderRadius: space.radius, borderCurve: 'continuous', overflow: 'hidden' },
  words: { position: 'absolute', left: 18, right: 18, bottom: 16, gap: 2 },
  ago: { fontWeight: '700', letterSpacing: 0.7 },
  dots: { flexDirection: 'row', justifyContent: 'center', marginTop: -10 },
  dotTap: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
