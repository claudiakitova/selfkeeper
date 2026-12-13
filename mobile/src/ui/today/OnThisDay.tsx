// One memory from this day in other years, as a big card. Photos alone fill the card, with the place over them. Words
// of mine alone (a note, a post) sit on a calm card. A day with both shows them as two things: the photo on top with its
// own line ("Istanbul · 7 photos"), and under it what I wrote, named for what it is ("my note"), so the picture is
// never taken for a picture of the words. Other years are pages to swipe, with dots under them. A tap opens that month.

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import type { MemoryCard } from '../../core/today.ts';
import { Icon, IconTile, Label, T, Thumb, type IconName } from '../kit';
import { hue, space, useColors, type Hue } from '../theme';

const HEIGHT = 264;
/** how much of a card with both a photo and words is the photo */
const PHOTO = 152;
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
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={32}
          style={{ marginHorizontal: -space.gutter }}
        >
          {cards.map((card) => (
            <View key={card.month + card.ago} style={{ width: pageWidth, paddingHorizontal: space.gutter, paddingBottom: 6 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={card.label}
                accessibilityHint="Opens that month"
                onPress={() => router.push(`/month/${card.month}`)}
                style={({ pressed }) => [
                  styles.card,
                  { backgroundColor: card.photoId && !card.photoLine ? c.field : c.note, transform: [{ scale: pressed ? 0.985 : 1 }] },
                ]}
              >
                {!card.photoId ? (
                  <WordsMemory card={card} />
                ) : card.photoLine ? (
                  <BothMemory card={card} width={width} sample={sample} place={placeOf(card.photoId)} />
                ) : (
                  <PhotoMemory card={card} width={width} sample={sample} place={placeOf(card.photoId)} />
                )}
              </Pressable>
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={{ height: HEIGHT + 6 }} />
      )}
      {cards.length > 1 ? (
        <View style={styles.dots} accessibilityLabel={`${page + 1} of ${cards.length}`}>
          {cards.map((card, i) => (
            <View key={card.month + card.ago} style={[styles.dot, { backgroundColor: i === page ? c.accent : c.line }]} />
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
  post: ['post', 'post'],
  diary: ['diary', 'note'],
  calendar: ['calendar', 'calendar'],
  kept: ['note', 'note'],
  book: ['book', 'book'],
};

/** A day with photos and words of mine: the photo with what it is, then what I wrote with where it's from. */
function BothMemory({ card, width, sample, place }: { card: MemoryCard; width: number; sample: boolean; place?: string | null }) {
  const [icon, tint] = ICONS[card.kind] ?? ['past', 'plain'];
  return (
    <View style={{ width, height: HEIGHT }}>
      <View style={{ width, height: PHOTO }}>
        <Thumb id={card.photoId as string} size={width} height={PHOTO} radius={0} sample={sample} place={place} />
        <View style={[StyleSheet.absoluteFill, { top: PHOTO * 0.35 }]} pointerEvents="none">
          {SHADE.map((alpha) => (
            <View key={alpha} style={{ flex: 1, backgroundColor: `rgba(20, 14, 10, ${alpha.toFixed(3)})` }} />
          ))}
        </View>
        <View style={[styles.words, { bottom: 10 }]} pointerEvents="none">
          <T kind="tiny" style={[styles.ago, { color: '#FFFFFF', opacity: 0.92 }]}>
            {card.ago.toUpperCase()}
          </T>
          <T kind="small" lines={1} style={{ color: '#FFFFFF', fontWeight: '600' }}>
            {card.photoLine}
          </T>
        </View>
      </View>
      <View style={styles.wrote}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Icon name={icon} size={14} color={hue[tint]} />
          <T kind="tiny" soft style={styles.ago}>
            {`${card.detail.toUpperCase()} THAT DAY`}
          </T>
        </View>
        <T kind="subheading" lines={2}>
          {card.title}
        </T>
        {card.body ? (
          <T kind="small" soft lines={1}>
            {card.body}
          </T>
        ) : null}
      </View>
    </View>
  );
}

function WordsMemory({ card }: { card: MemoryCard }) {
  const [icon, tint] = ICONS[card.kind] ?? ['past', 'plain'];
  return (
    <View style={{ height: HEIGHT, padding: 20, justifyContent: 'space-between' }}>
      <IconTile name={icon} tint={tint} size={40} />
      <View style={{ gap: 4 }}>
        <T kind="tiny" soft style={styles.ago}>
          {card.ago.toUpperCase()}
        </T>
        <T kind="display" lines={3}>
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
  wrote: { flex: 1, paddingHorizontal: 18, paddingVertical: 12, gap: 4, justifyContent: 'center' },
  ago: { fontWeight: '700', letterSpacing: 0.7 },
  dots: { flexDirection: 'row', gap: 7, justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
