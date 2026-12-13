// Memories from this day in other years, as big cards to swipe, one thing on each: words of mine (a note, a post, my
// reply in a chat with what they wrote over it, a trip) on a calm card, or that day's photos filling the card with the place over them. A photo and my words are never
// on one card, so a picture is never read as a picture of what I wrote. Dots under the pages show where I am and take
// me to a page. A tap on a card opens that day.

import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';

import type { MemoryCard } from '../../core/today.ts';
import { IconTile, Label, T, Thumb, type IconName } from '../kit';
import { space, useColors, type Hue } from '../theme';

const HEIGHT = 264;
/** The shade under the words on a photo: bands that darken toward the bottom, so white words read on any photo. */
const SHADE = Array.from({ length: 48 }, (_, i) => 0.74 * ((i + 1) / 48) ** 1.4);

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
  const [page, setPage] = useState(0);
  const pager = useRef<ScrollViewInstance>(null);
  const pageWidth = width + space.gutter * 2;
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!pageWidth) return;
    const at = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    if (at !== page) setPage(Math.max(0, Math.min(cards.length - 1, at)));
  };
  return (
    <View style={{ gap: 10, marginTop: 8 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Label>{near ? 'Around this day' : 'On this day'}</Label>
      {width ? (
        <ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={32}
          style={{ marginHorizontal: -space.gutter }}
        >
          {cards.map((card) => (
            <View key={card.day + card.kind} style={{ width: pageWidth, paddingHorizontal: space.gutter, paddingBottom: 6 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={card.label}
                accessibilityHint="Opens that day"
                onPress={() => router.push({ pathname: '/day/[day]', params: { day: card.day } })}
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
            <Pressable
              key={card.day + card.kind}
              accessibilityRole="button"
              accessibilityLabel={`Memory ${i + 1} of ${cards.length}`}
              accessibilityState={{ selected: i === page }}
              hitSlop={6}
              onPress={() => {
                pager.current?.scrollTo({ x: i * pageWidth, animated: true });
                setPage(i);
              }}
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
  dots: { flexDirection: 'row', justifyContent: 'center' },
  dotTap: { paddingHorizontal: 5, paddingVertical: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
