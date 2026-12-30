// Small parts a month, a year and a day are made of: a row of photos, a note of mine, one fact with its colored icon,
// a list that opens on a tap, and a stay from one month to another.

import { useState, type ReactNode } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { count, when } from '../core/dates.ts';
import type { Note } from '../core/life.ts';
import { coveredNote } from '../core/secret.ts';
import { spokenFact } from '../core/spoken.ts';
import { goTo } from './go';
import { Icon, T, type IconName } from './kit';
import { More } from './story/more';
import { PhotoButton } from './story/rows';
import { hue, space, useColors, type Hue } from './theme';

/** A row of photos that fills the width it's given: the same size in every card, however many there are. Each is a
 * button named for what it is ("Photo, Dec 15, 2021, Berlin") that opens it, with the others of `set` beside it. */
export function Strip({ ids, n = 4, set }: { ids: string[]; n?: number; set?: string }) {
  const window = useWindowDimensions();
  const [width, setWidth] = useState(Math.min(window.width, 700) - space.gutter * 2 - 38); // a card's inside, until measured
  const gap = 6;
  const size = Math.max(0, Math.floor((width - gap * (n - 1)) / n));
  if (!ids.length) return null;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', gap }}>
      {ids.slice(0, n).map((id) => (
        <PhotoButton key={id} id={id} set={set} size={size} radius={10} />
      ))}
    </View>
  );
}

export function NoteLine({ note, showDate = true }: { note: Note; showDate?: boolean }) {
  const c = useColors();
  const open = () => goTo({ pathname: '/note', params: { id: note.id } });
  const [title, words] = coveredNote(note.title, note.note);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Change this note"
      onPress={open}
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
        <T kind="small" style={{ fontWeight: '600' }}>
          {title}
        </T>
        {words ? `: ${words}` : ''}
        {showDate && note.date.length > 4 ? <T kind="small" soft>{`  ${when(note.date)}`}</T> : null}
      </T>
    </Pressable>
  );
}

/** One fact of a month: a small colored icon, then the fact ("Berlin (12 photos)"). The label is what the icon says, for screen readers. */
export function Fact({ label, icon, tint, children }: { label: string; icon: IconName; tint: Hue; children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }} accessible accessibilityLabel={spokenFact(label, children)}>
      <View style={{ width: 20, alignItems: 'center', paddingTop: 2 }}>
        <Icon name={icon} size={15} color={hue[tint]} />
      </View>
      <T kind="small" style={{ flex: 1 }}>
        {children}
      </T>
    </View>
  );
}

/** A list that opens on a tap: long or personal lists stay closed until asked for, with a glimpse of the first one. */
export function Folded({
  icon,
  tint,
  noun,
  items,
  glimpse,
}: {
  icon: IconName;
  tint: Hue;
  noun: [string, string];
  items: { key: string; when?: string; text: string }[];
  glimpse: string;
}) {
  const [open, setOpen] = useState(false);
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ minHeight: 44, justifyContent: 'center' }}
      >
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
      {open ? (
        <More items={items} first={40}>
          {(item) => (
            <View key={item.key} style={{ flexDirection: 'row', gap: 10, paddingLeft: 30 }}>
              <T kind="small" style={{ flex: 1 }}>
                {item.when ? <T kind="small" soft>{`${item.when}  `}</T> : null}
                {item.text}
              </T>
            </View>
          )}
        </More>
      ) : null}
    </View>
  );
}

/** "Jan 2019 to Aug 2025", or "Jan 2019 to now" while it lasts. */
export function period(from: string, until: string): string {
  const a = when(from);
  const b = until ? when(until) : 'now';
  return a === b ? a : `${a} to ${b}`;
}
