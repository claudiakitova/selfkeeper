// The pieces of a day: that day's photos as a calm grid, a line I wrote with where it's from, my reply in a chat, and
// for a month the lists of my own words whose days open on a tap (a note, a diary line, a post).

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { count, when } from '../../core/dates.ts';
import type { Note } from '../../core/life.ts';
import { Icon, T, Thumb, type IconName } from '../kit';
import { useLife } from '../LifeContext';
import { BigPicture } from '../story/rows';
import { hue, useColors, type Hue } from '../theme';

const COLUMNS = 3;
const GAP = 3;
const FIRST = 12; // photos shown before "Show all"

const openDay = (day: string) => router.push({ pathname: '/day/[day]', params: { day } });

/** A day's photos: one alone as a big picture, more as a grid of three across, the first twelve until asked. */
export function DayPhotos({ ids }: { ids: string[] }) {
  const { photos, source } = useLife();
  const [width, setWidth] = useState(0);
  const [all, setAll] = useState(false);
  if (ids.length === 1) return <BigPicture id={ids[0]} />;
  const size = width ? Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS) : 0;
  const shown = all ? ids : ids.slice(0, FIRST);
  return (
    <View style={{ gap: 6 }}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
        {size
          ? shown.map((id) => (
              <Thumb
                key={id}
                id={id}
                size={size}
                radius={6}
                sample={source === 'sample'}
                place={photos.get(id)?.place}
                onPress={() => router.push({ pathname: '/photo/[id]', params: { id } })}
              />
            ))
          : null}
      </View>
      {ids.length > FIRST ? (
        <Pressable accessibilityRole="button" onPress={() => setAll(!all)} hitSlop={8} style={{ paddingVertical: 6 }}>
          <AccentWords>{all ? 'Show fewer' : `Show all ${count(ids.length, 'photo')}`}</AccentWords>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Words in the accent color, for a small link. */
export function AccentWords({ children }: { children: string }) {
  const c = useColors();
  return (
    <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
      {children}
    </T>
  );
}

/** A line I wrote that day: where it's from on top, then the words. A note can be changed from here. */
export function WroteLine({ from, title, text, note }: { from: string; title: string; text: string; note: Note | null }) {
  const c = useColors();
  const body = (
    <View style={{ gap: 3 }}>
      <T kind="tiny" soft style={{ fontWeight: '700', letterSpacing: 0.5 }}>
        {from.toUpperCase()}
      </T>
      <T kind="body">
        {title ? <T kind="body" style={{ fontWeight: '700' }}>{text ? `${title}: ` : title}</T> : null}
        {text}
      </T>
    </View>
  );
  if (!note) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Change this note"
      onPress={() => router.push({ pathname: '/note', params: { id: note.id } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: pressed ? 0.6 : 1 })}
    >
      <View style={{ flex: 1 }}>{body}</View>
      <Icon name="note" size={15} color={c.faint} />
    </Pressable>
  );
}

/** One of my replies in a chat: what they wrote, then what I answered. */
export function ReplyLine({ name, said, reply }: { name: string; said: string; reply: string }) {
  return (
    <View style={{ gap: 4 }}>
      <T kind="small" soft>{`${name} wrote: ${said}`}</T>
      <T kind="small">{`I answered: ${reply}`}</T>
    </View>
  );
}

/** A note of a month. One with a whole date opens its day; one known only by its month opens to be changed. */
export function NoteOfMonth({ note }: { note: Note }) {
  const c = useColors();
  const day = note.date.length === 10;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={day ? 'Opens that day' : 'Change this note'}
      onPress={() => (day ? openDay(note.date) : router.push({ pathname: '/note', params: { id: note.id } }))}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 10,
        backgroundColor: c.note,
        borderRadius: 14,
        borderCurve: 'continuous',
        padding: 12,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ paddingTop: 2 }}>
        <Icon name="note" size={15} color={hue.note} />
      </View>
      <T kind="small" style={{ flex: 1 }}>
        <T kind="small" style={{ fontWeight: '700' }}>
          {note.title}
        </T>
        {note.note ? `: ${note.note}` : ''}
        {note.date.length > 4 ? <T kind="small" soft>{`  ${when(note.date)}`}</T> : null}
      </T>
      {day ? <Icon name="chevron" size={14} color={c.faint} /> : null}
    </Pressable>
  );
}

/**
 * A list of my own words in a month that opens on a tap, with a glimpse of the first one, like the month's other
 * folded lists. Open, each line has its day and opens that day.
 */
export function DayFolded({
  icon,
  tint,
  noun,
  items,
  glimpse,
}: {
  icon: IconName;
  tint: Hue;
  noun: [string, string];
  items: { key: string; day: string; when: string; text: string }[];
  glimpse: string;
}) {
  const [open, setOpen] = useState(false);
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} hitSlop={6}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ width: 20, alignItems: 'center', paddingTop: 2 }}>
            <Icon name={icon} size={15} color={hue[tint]} />
          </View>
          <T kind="small" style={{ flex: 1 }} lines={open ? undefined : 1}>
            {count(items.length, noun[0], noun[1])}
            <T kind="small" soft>
              {open ? '' : `  ${glimpse}`}
            </T>
          </T>
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            {open ? 'less' : 'more'}
          </T>
        </View>
      </Pressable>
      {open
        ? items.map((item) => (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityHint="Opens that day"
              onPress={() => openDay(item.day)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 30, opacity: pressed ? 0.6 : 1 })}
            >
              <T kind="small" style={{ flex: 1 }}>
                <T kind="small" soft>{`${item.when}  `}</T>
                {item.text}
              </T>
              <Icon name="chevron" size={14} color={c.faint} />
            </Pressable>
          ))
        : null}
    </View>
  );
}
