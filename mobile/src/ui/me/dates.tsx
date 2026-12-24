// The rows of My 2027 (core/coming.ts): a date on its little calendar page, what it is, and a picture of it when I have one:
// the person, or a photo of the day or the trip it is about. A tap opens the row in place: what it comes from, and what I
// can do with it, which is to plan something for that day, or to go and see where it began.

import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { badge, mostOf, onDay, weekdayOf, type Kind, type Sure } from '../../core/coming.ts';
import { count } from '../../core/dates.ts';
import type { Life } from '../../core/life.ts';
import { shortName } from '../../core/person.ts';
import { tripCover, tripPhotoIds } from '../../core/story.ts';
import { goTo } from '../go';
import { Avatar, Button, DateBadge, Group, Icon, IconTile, T, Thumb, type IconName } from '../kit';
import { useLife } from '../LifeContext';
import { Strip } from '../parts';
import { useColors, type Hue } from '../theme';

const ICON: Record<Kind, [IconName, Hue]> = {
  birthday: ['cake', 'calendar'], yearly: ['heart', 'mood'], since: ['heart', 'people'], friend: ['message', 'post'], days: ['star', 'trip'], trip: ['trip', 'trip'],
  work: ['work', 'work'], home: ['home', 'home'], plan: ['note', 'note'], calendar: ['calendar', 'place'],
};
const SIZE = 44;

/** The photos of what a date is about: the trip's own, or the ones of that very day. */
function usePhotosOf(): (date: Sure) => { cover: string | null; ids: string[]; set?: string } {
  const { life, photos } = useLife();
  return (date) => {
    if (!life || date.birthday || date.plan || !date.from) return { cover: null, ids: [] };
    const trip = date.trip ? life.trips.find(({ start }) => start === date.trip) : null;
    if (trip) {
      const photoOf = (id: string) => photos.get(id);
      return { cover: tripCover(trip, life.months, photoOf), ids: spread(tripPhotoIds(trip, life.months, photoOf)), set: `trip:${trip.start}` };
    }
    const ids = life.photosByDay.get(date.from) ?? [];
    return { cover: ids[Math.floor(ids.length / 2)] ?? null, ids: spread(ids), set: `day:${date.from}` };
  };
}
/** Four of many, from the first to the last. */
const spread = (ids: string[]) => (ids.length <= 4 ? ids : [0, 1, 2, 3].map((n) => ids[Math.round((n * (ids.length - 1)) / 3)]));

/** The dates of one month, or the plans for the whole year. `name` says which in "Show all 14 dates in March". */
export function Dates({ dates: every, year, name }: { dates: Sure[]; year: string; name: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const most = mostOf(every);
  const folds = most.length < every.length;
  const dates = all ? every : most;
  const { life, today } = useLife();
  const photosOf = usePhotosOf();
  const c = useColors();
  return (
    <Group>
      {dates.map((date, i) => {
        const on = open === date.key;
        const { cover, ids, set } = photosOf(date);
        return (
          <View key={date.key} style={{ borderBottomWidth: i === dates.length - 1 && !folds ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${date.text}. ${onDay(date, year)}`}
              accessibilityHint={on ? undefined : 'Shows where it comes from, and a way to plan something'}
              accessibilityState={{ expanded: on }}
              aria-expanded={on}
              onPress={() => setOpen(on ? null : date.key)}
              style={({ pressed }) => ({ backgroundColor: pressed ? c.field : 'transparent' })}
            >
              <Line date={date} year={year} cover={cover} open={on} />
            </Pressable>
            {on ? (
              <View style={styles.more}>
                {date.why ? <T kind="small" soft>{date.why}</T> : null}
                <Strip ids={ids} set={set} />
                {date.plan ? (
                  <Button title="Change my plan" icon="note" kind="outline" onPress={() => goTo({ pathname: '/note', params: { id: date.note! } })} />
                ) : (
                  <Button title={date.day ? 'Plan something for this day' : 'Plan something for it'} icon="note" kind="outline" onPress={() => goTo({ pathname: '/note', params: { date: (date.day && date.day > today ? date.day : date.day ? today : date.month) ?? year } })} />
                )}
                {life ? <Where date={date} life={life} /> : null}
              </View>
            ) : null}
          </View>
        );
      })}
      {folds ? (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: all }} onPress={() => setAll(!all)} style={({ pressed }) => [styles.all, { opacity: pressed ? 0.6 : 1 }]}>
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>{all ? 'Show fewer dates' : `Show all ${count(every.length, 'date')} in ${name}`}</T>
        </Pressable>
      ) : null}
    </Group>
  );
}

/** The way to where a date comes from: the person, the trip, or the day itself. */
function Where({ date: { person, trip, from }, life }: { date: Sure; life: Life }) {
  if (person) return <Button title={`My page about ${shortName({ name: person, group: false }, life.people)}`} icon="person" kind="quiet" onPress={() => goTo({ pathname: '/person/[name]', params: { name: person } })} />;
  if (trip) return <Button title="See that trip" icon="trip" kind="quiet" onPress={() => goTo({ pathname: '/trip/[id]', params: { id: trip } })} />;
  if (from) return <Button title="See that day" icon="calendar" kind="quiet" onPress={() => goTo({ pathname: '/day/[day]', params: { day: from } })} />;
  return null;
}

function Line({ date, year, cover, open }: { date: Sure; year: string; cover: string | null; open: boolean }) {
  const c = useColors();
  const { fontScale } = useWindowDimensions();
  const { photos, source } = useLife();
  const [icon, tint] = ICON[date.kind];
  const on = badge(date);
  return (
    <View style={styles.row}>
      {on ? <DateBadge month={on.month} day={on.day} /> : <IconTile name="calendar" tint="calendar" size={SIZE} />}
      {/* the words take the rest of the line, or a line of their own under the date when they're large */}
      <View style={[styles.words, { flexBasis: 200 * Math.max(1, fontScale) }]}>
        <View style={{ flex: 1, gap: 1 }}>
          <T style={{ fontWeight: '600' }}>{date.text}</T>
          <T kind="tiny" soft>
            {date.plan ? `My plan. ${weekdayOf(date, year)}` : weekdayOf(date, year)}
          </T>
        </View>
        {date.birthday && date.person ? (
          <Avatar name={date.person} size={SIZE} />
        ) : cover ? (
          <Thumb id={cover} size={SIZE} radius={11} sample={source === 'sample'} place={photos.get(cover)?.place} />
        ) : (
          <IconTile name={icon} tint={tint} size={SIZE} />
        )}
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron" size={13} color={c.faint} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 8, paddingHorizontal: 14, paddingVertical: 11 },
  words: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: SIZE },
  more: { paddingHorizontal: 16, paddingBottom: 14, gap: 10 },
  all: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14 },
});
