// The rows of My 2027 (core/coming.ts): a date on its little calendar page, what it is, and a picture of it when I have one:
// the person, or a photo of the day or the trip it is about. Under it one line from the last time (core/lasttime.ts): what I
// wrote that day, or on that birthday a year ago. A tap opens the row in place: what it comes from, those times with my words
// and photos of them, and what I can do with it, which is to plan something for that day, or to go and see where it began.

import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { badge, mostOf, onDay, weekdayOf, type Kind, type Sure } from '../../core/coming.ts';
import { count, span, when } from '../../core/dates.ts';
import type { Memory, MonthLine, Then } from '../../core/lasttime.ts';
import type { Life } from '../../core/life.ts';
import { shortName } from '../../core/person.ts';
import { remindId } from '../../core/remind.ts';
import { shorten, tripCover } from '../../core/story.ts';
import { RemovedRow } from '../ahead/parts';
import { goTo } from '../go';
import { asLine, Avatar, Button, DateBadge, Group, Icon, IconTile, T, Thumb, type IconName } from '../kit';
import { useLife } from '../LifeContext';
import { Strip } from '../parts';
import { useColors, type Hue } from '../theme';
import { RemindMe, useReminderLine } from './remind';

const ICON: Record<Kind, [IconName, Hue]> = {
  birthday: ['cake', 'calendar'], yearly: ['heart', 'mood'], since: ['heart', 'people'], friend: ['message', 'post'], days: ['star', 'trip'], trip: ['trip', 'trip'],
  work: ['work', 'work'], home: ['home', 'home'], plan: ['note', 'note'], calendar: ['calendar', 'place'], letter: ['mail', 'note'],
};
const SIZE = 44;

/** The photo of what a date is about: one of the trip's own, or of that very day. */
function useCoverOf(): (date: Sure) => string | null {
  const { life, photos } = useLife();
  return (date) => {
    if (!life || date.birthday || date.plan || !date.from) return null;
    const trip = date.trip ? life.trips.find(({ start }) => start === date.trip) : null;
    if (trip) return tripCover(trip, life.months, (id) => photos.get(id));
    const ids = life.photosByDay.get(date.from) ?? [];
    return ids[Math.floor(ids.length / 2)] ?? null;
  };
}

type Dated = {
  dates: Sure[];
  year: string;
  /** which dates, in "Show all 14 dates in March" */
  name: string;
  /** the line of each closed row, by the date's key */
  memories: Map<string, Memory>;
  /** the times before, for a row that is open */
  before: (date: Sure) => Then[];
  /** whether I took it off just now: its row says so, with Undo */
  isOff: (date: Sure) => boolean;
  onOff: (date: Sure, off: boolean) => void;
  /** the date a reminder led here for (core/remind.ts: remindId): its row is open */
  first?: string;
};

/** The dates of one month, or the plans for the whole year. */
export function Dates({ dates: every, year, name, memories, before, isOff, onOff, first }: Dated) {
  const most = mostOf(every);
  const came = first ? every.find(({ key }) => remindId(key) === first) : undefined;
  const [open, setOpen] = useState<string | null>(came?.key ?? null);
  const [all, setAll] = useState(!!came && !most.includes(came));
  const folds = most.length < every.length;
  const dates = all ? every : most;
  const { life, today } = useLife();
  const coverOf = useCoverOf();
  const reminded = useReminderLine();
  const c = useColors();
  return (
    <Group>
      {dates.map((date, i) => {
        const on = open === date.key;
        const memory = memories.get(date.key);
        const times = on ? before(date) : [];
        const last = i === dates.length - 1 && !folds;
        const reminder = reminded(date);
        if (isOff(date)) return <RemovedRow key={date.key} title="This date doesn’t show anymore" detail={date.text} last={last} onUndo={() => onOff(date, false)} />;
        return (
          <View key={date.key} style={{ borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${date.text}. ${onDay(date, year)}${reminder ? `. ${reminder}` : ''}${memory ? `. ${memory.whole}` : ''}`}
              accessibilityHint={on ? undefined : 'Shows where it comes from, and a way to plan something'}
              accessibilityState={{ expanded: on }}
              aria-expanded={on}
              onPress={() => setOpen(on ? null : date.key)}
              style={({ pressed }) => ({ backgroundColor: pressed ? c.field : 'transparent' })}
            >
              <Line date={date} year={year} cover={coverOf(date)} memory={on ? undefined : memory} reminder={reminder} open={on} />
            </Pressable>
            {on ? (
              <View style={styles.more}>
                {date.why ? <T kind="small" soft>{asLine(date.why)}</T> : null}
                {times.length ? <View style={styles.times}>{times.map((then) => <Before key={then.day} then={then} known={date.why} />)}</View> : null}
                <RemindMe date={date} />
                {date.plan ? (
                  <Button title="Change my plan" icon="note" kind="outline" onPress={() => goTo({ pathname: '/note', params: { id: date.note! } })} />
                ) : date.kind === 'letter' ? null : (
                  <Button title={date.day ? 'Plan something for this day' : 'Plan something for it'} icon="note" kind="outline" onPress={() => goTo({ pathname: '/note', params: { date: (date.day && date.day > today ? date.day : date.day ? today : date.month) ?? year } })} />
                )}
                {life ? <Where date={date} life={life} /> : null}
                {/* a plan of mine is changed or deleted instead */}
                {date.plan ? null : <Button title="Hide this date" label={`Hide this date: ${date.text}`} icon="close" kind="quiet" onPress={() => (setOpen(null), onOff(date, true))} />}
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
function Where({ date: { kind, person, trip, from }, life }: { date: Sure; life: Life }) {
  if (kind === 'letter') return <Button title="My letters to myself" icon="mail" kind="quiet" onPress={() => goTo('/letters')} />;
  if (person) return <Button title={`My page about ${shortName({ name: person, group: false }, life.people)}`} icon="person" kind="quiet" onPress={() => goTo({ pathname: '/person/[name]', params: { name: person } })} />;
  if (trip) return <Button title="See that trip" icon="trip" kind="quiet" onPress={() => goTo({ pathname: '/trip/[id]', params: { id: trip } })} />;
  if (from) return <Button title="See that day" icon="calendar" kind="quiet" onPress={() => goTo({ pathname: '/day/[day]', params: { day: from } })} />;
  return null;
}

const LONG = 260; // letters of one line of mine here; the day's page has all of it
/** One time before: its date, what I wrote then and where, and a few photos. A tap opens that day, or that trip. `known` is
 * what the row says it comes from: a date it begins with isn't said again. */
function Before({ then: { day, until, lines, photoIds }, known }: { then: Then; known: string }) {
  const c = useColors();
  const at = until ? span(day, until) : when(day);
  const said = known.startsWith(at);
  const open = () => goTo(until ? { pathname: '/trip/[id]', params: { id: day } } : { pathname: '/day/[day]', params: { day } });
  return (
    <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityHint={until ? 'Opens that trip' : 'Opens that day'} onPress={open} style={({ pressed }) => ({ gap: 6, minHeight: said ? 0 : 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
        {said ? null : <T kind="small" style={{ fontWeight: '600', color: c.accent }}>{at}</T>}
        {lines.map((line) => (
          <View key={line.key} style={{ gap: 1 }}>
            <T kind="small">{`“${shorten(line.text, LONG)}”`}</T>
            <T kind="tiny" soft>{line.day === day && !until ? line.from : `${line.from}, ${when(line.day)}`}</T>
          </View>
        ))}
      </Pressable>
      <Strip ids={photoIds} set={until ? `trip:${day}` : `day:${day}`} />
    </View>
  );
}

/** A month with no date in it: one line from the same month of an earlier year. It has happened, so it has no calendar page and
 * no card, and it says its day first, the year with it. A tap opens that day. */
export function Once({ line: { day, short, whole, photoId } }: { line: MonthLine }) {
  const c = useColors();
  const { photos, source } = useLife();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${when(day)}. ${whole}`}
      accessibilityHint="Opens that day"
      onPress={() => goTo({ pathname: '/day/[day]', params: { day } })}
      style={({ pressed }) => [styles.once, { opacity: pressed ? 0.6 : 1 }]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <T kind="tiny" style={{ fontWeight: '600', color: c.accent }}>{when(day)}</T>
        <T kind="small" soft>{short}</T>
      </View>
      {photoId ? <Thumb id={photoId} size={SIZE} radius={11} sample={source === 'sample'} place={photos.get(photoId)?.place} /> : null}
      <Icon name="chevron" size={13} color={c.faint} />
    </Pressable>
  );
}

const LARGE_TEXT = 1.2; // from here on the words stand under the date, and so does the line from the last time
function Line({ date, year, cover, memory, reminder, open }: { date: Sure; year: string; cover: string | null; memory?: Memory; reminder: string; open: boolean }) {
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
          {reminder && !open ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Icon name="bell" size={11} color={c.accent} />
              <T kind="tiny" style={{ color: c.accent, flexShrink: 1 }}>{reminder}</T>
            </View>
          ) : null}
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
      {memory ? <T kind="small" soft style={{ flexBasis: '100%', paddingLeft: fontScale < LARGE_TEXT ? styles.date.width + styles.row.columnGap : 0 }}>{memory.short}</T> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 8, paddingHorizontal: 14, paddingVertical: 11 },
  date: { width: 48 },
  words: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: SIZE },
  more: { paddingHorizontal: 16, paddingBottom: 14, gap: 10 },
  times: { gap: 14, paddingBottom: 6 },
  once: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingRight: 14 },
  all: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14 },
});
