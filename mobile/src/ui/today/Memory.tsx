// The one memory Today tells: a talk with both sides, words of mine, or a photo with its place, under how long ago it
// was. It opens that day, and "Another year" shows the next one for this date right here. Once I asked for another, the
// whole list of years is one tap away. A photo and words are never on one card (thisday.ts).

import { useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { MemoryCard } from '../../core/thisday.ts';
import { shorten } from '../../core/story.ts';
import { goTo } from '../go';
import { Avatar, Card, Label, T, Thumb } from '../kit';
import { useLargeText } from '../me/parts';
import { space, useColors } from '../theme';

/** The most characters of one side of a talk or of a note: the whole of it is on its day's page. */
const LONGEST = 280;
const ANOTHER = { title: 'Another year', hint: 'Shows this time in another year' };

export function Memory({ cards, sample, placeOf, onAll, another: next = ANOTHER }: {
  cards: MemoryCard[];
  sample: boolean;
  placeOf: (id: string) => string | null | undefined;
  /** shows the list of years; null when there is nothing more in it, or it is open */
  onAll: (() => void) | null;
  /** the link that shows the next card: its words, and what it does */
  another?: { title: string; hint: string };
}) {
  const c = useColors();
  const { width } = useWindowDimensions();
  const [at, setAt] = useState(0);
  const card = cards[at % cards.length];
  const another = () => {
    setAt(at + 1);
    AccessibilityInfo.announceForAccessibility(cards[(at + 1) % cards.length].label);
  };
  const wide = Math.min(width, 700) - space.gutter * 2 - 36;
  return (
    <Card style={{ gap: 14, paddingBottom: 6 }}>
      <View accessible accessibilityLabel={card.theirs || card.photoId ? card.label : undefined} style={{ gap: 14 }}>
        <View style={{ gap: 2 }}>
          <Label>{card.over}</Label>
          {card.date ? (
            <T kind="tiny" soft>
              {card.date}
            </T>
          ) : null}
        </View>
        {card.kind === 'reply' ? (
          <Talk card={card} />
        ) : (
          <>
            {card.photoId ? <Thumb id={card.photoId} size={wide} height={Math.round(wide * 0.62)} radius={14} sample={sample} place={placeOf(card.photoId)} /> : null}
            <Words card={card} />
          </>
        )}
      </View>
      <View style={[styles.foot, { borderTopColor: c.line }]}>
        <Link title="See that day" hint={`Opens ${card.label.split('. ')[0]}`} onPress={() => goTo({ pathname: '/day/[day]', params: { day: card.day } })} />
        {cards.length > 1 ? <Link title={next.title} hint={next.hint} onPress={another} /> : null}
        {at > 0 && onAll ? <Link title="All the years" hint="Shows one line for each year" onPress={onAll} /> : null}
      </View>
    </Card>
  );
}

/** Both sides of a talk. With large text the words get the whole width, and grow a little less: "sweetheart" stays whole. */
function Talk({ card }: { card: MemoryCard }) {
  const c = useColors();
  const large = useLargeText();
  return (
    <>
      <View style={{ gap: 4 }}>
        <T kind="tiny" soft style={{ marginLeft: large ? 4 : 54 }}>{`${card.called} wrote${card.wroteOn}`}</T>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          {large ? null : <Avatar name={card.who} size={40} />}
          <View style={[styles.bubble, { backgroundColor: c.field, borderBottomLeftRadius: 6 }]}>
            <T style={styles.big} most={2.2}>
              {shorten(card.theirs, LONGEST)}
            </T>
          </View>
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <T kind="tiny" soft style={{ marginRight: 4 }}>
          I answered
        </T>
        <View style={[styles.bubble, { backgroundColor: c.accentSoft, borderBottomRightRadius: 6, marginLeft: large ? 0 : 40 }]}>
          <T style={styles.big} most={2.2}>
            {shorten(card.title, LONGEST)}
          </T>
        </View>
      </View>
    </>
  );
}

/** Where words come from is under them; a diary line is told by its words, not by "From my diary". */
function Words({ card }: { card: MemoryCard }) {
  const diary = card.kind === 'diary';
  const from = card.date ? card.detail.split(' · ').slice(1).join(' · ') : card.detail; // its date is on top already
  return (
    <View style={{ gap: 6 }}>
      <T style={styles.big}>{shorten(diary ? card.body : card.title, LONGEST)}</T>
      {card.body && !diary ? <T>{shorten(card.body, LONGEST)}</T> : null}
      {from ? (
        <T kind="tiny" soft>
          {from[0].toUpperCase() + from.slice(1)}
        </T>
      ) : null}
    </View>
  );
}

/** A small link in the accent color, a fingertip tall. */
export function Link({ title, hint, onPress }: { title: string; hint?: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <T kind="subheading" style={{ color: c.accent }}>
        {title}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  foot: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 20, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 4 },
  bubble: { flexShrink: 1, borderRadius: 20, borderCurve: 'continuous', paddingHorizontal: 16, paddingVertical: 12 },
  big: { fontSize: 20, lineHeight: 27 },
});
