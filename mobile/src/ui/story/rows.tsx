// The pieces My story, a year, a month and a trip are made of: a row with one picture, a labeled section, one big
// picture, the trips as rows, and the way on to the time before and after.

import { router } from 'expo-router';
import { useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { tripRow } from '../../core/chapters.ts';
import { when } from '../../core/dates.ts';
import { tripPlaces } from '../../core/life.ts';
import type { Trip } from '../../core/places.ts';
import { tripCover, tripWhen } from '../../core/story.ts';
import { tripStep } from '../../core/trip.ts';
import { Card, Icon, Label, T, Thumb, type IconName } from '../kit';
import { useLife } from '../LifeContext';
import { space, useColors } from '../theme';

/** True when rows should stack their parts: a narrow screen, or text made large. */
export function useNarrow(): boolean {
  const { width, fontScale } = useWindowDimensions();
  return width < 340 || fontScale >= 1.6;
}

/** Marks what's inside as a heading, so a screen reader can jump between the parts of a screen. */
export function Head({ children }: { children: ReactNode }) {
  return (
    <View accessible accessibilityRole="header">
      {children}
    </View>
  );
}

/** What a screen reader says for a photo: "Photo, Dec 15, 2021, Berlin". */
export function photoName(photo: { day: string; place?: string | null } | undefined): string {
  return ['Photo', photo ? when(photo.day) : '', photo?.place ?? ''].filter(Boolean).join(', ');
}

/** A photo that opens on its own, as a real button named for what it is. `set` is where it was opened from
 * ("month:2021-12", "trip:2025-04-05", "day:2021-12-15"), so the viewer can go to the photo before and after. */
export function PhotoButton({ id, set, size, height, radius }: { id: string; set?: string; size: number; height?: number; radius?: number }) {
  const { photos, source } = useLife();
  const photo = photos.get(id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={photoName(photo)}
      accessibilityHint="Opens the photo"
      onPress={() => router.push({ pathname: '/photo/[id]', params: set ? { id, set } : { id } })}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
    >
      <Thumb id={id} size={size} height={height} radius={radius} sample={source === 'sample'} place={photo?.place} />
    </Pressable>
  );
}

/** A small square picture for a row: a photo, or a quiet tile with an icon when there's no photo. */
export function Cover({ id, size = 56, icon = 'note' }: { id: string | null; size?: number; icon?: IconName }) {
  const { photos, source } = useLife();
  const c = useColors();
  if (id) return <Thumb id={id} size={size} radius={14} sample={source === 'sample'} place={photos.get(id)?.place} />;
  return (
    <View style={[styles.blank, { width: size, height: size, backgroundColor: c.field }]}>
      <Icon name={icon} size={size * 0.38} color={c.faint} />
    </View>
  );
}

/**
 * One row on a card: a picture, a title, a short line under it, and an arrow. The whole row opens what it shows.
 * A quiet row (nothing to say about it) is shorter, with a smaller picture. Text wraps, never cut; on a narrow screen or
 * with large text the picture sits above the words.
 */
export function PictureRow({
  cover,
  icon,
  title,
  line,
  extra,
  label,
  hint,
  onPress,
  first,
  quiet,
  expanded,
  bare,
}: {
  cover: string | null;
  icon?: IconName;
  title: string;
  line?: string;
  extra?: string;
  label?: string;
  hint?: string;
  onPress: () => void;
  first?: boolean;
  quiet?: boolean;
  /** a row that opens in place: whether it is open, said to a screen reader */
  expanded?: boolean;
  /** no picture at all: a time I handle with care shows only its words */
  bare?: boolean;
}) {
  const c = useColors();
  const narrow = useNarrow();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? [title, line, extra].filter(Boolean).join('. ')}
      accessibilityHint={hint}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        narrow ? { flexDirection: 'column', alignItems: 'flex-start', paddingTop: first ? 12 : 0 } : null,
        { backgroundColor: pressed ? c.field : 'transparent' },
      ]}
    >
      {narrow && !first ? <View style={{ alignSelf: 'stretch', height: StyleSheet.hairlineWidth, backgroundColor: c.line, marginBottom: 12 }} /> : null}
      {bare ? null : <Cover id={cover} icon={icon} size={quiet ? 40 : 56} />}
      <View
        style={[
          styles.rowText,
          { minHeight: quiet ? 56 : 80, paddingVertical: quiet ? 8 : 12 },
          narrow ? { alignSelf: 'stretch', minHeight: 0, paddingTop: 6 } : { borderTopColor: c.line, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth },
        ]}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="subheading" style={quiet ? { fontSize: 17, lineHeight: 22, fontWeight: '600' } : { fontSize: 19, lineHeight: 24, fontWeight: '700' }}>
            {title}
          </T>
          {line ? (
            <T kind="small" soft>
              {line}
            </T>
          ) : null}
          {extra ? <T kind="small">{extra}</T> : null}
        </View>
        <Icon name="chevron" size={14} color={c.faint} />
      </View>
    </Pressable>
  );
}

/** Rows together on one white card, like Settings. */
export function RowCard({ children }: { children: ReactNode }) {
  return <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>{children}</Card>;
}

/** A small heading over a group, like "MONTH BY MONTH", told to a screen reader as a heading. */
export function SectionLabel({ label }: { label: string }) {
  return (
    <View style={{ paddingHorizontal: 4 }}>
      <Head>
        <Label>{label}</Label>
      </Head>
    </View>
  );
}

/** A labeled part of a screen: a small heading over a card. */
export function Section({ label, detail, children, tint }: { label: string; detail?: string; children: ReactNode; tint?: 'note' }) {
  const c = useColors();
  return (
    <View style={{ gap: 8, marginTop: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8, paddingHorizontal: 4 }}>
        <View style={{ flexGrow: 1 }}>
          <Head>
            <Label>{label}</Label>
          </Head>
        </View>
        {detail ? (
          <T kind="tiny" style={{ color: c.soft }}>
            {detail}
          </T>
        ) : null}
      </View>
      <Card tint={tint} style={{ gap: 12 }}>
        {children}
      </Card>
    </View>
  );
}

/** One big picture across the screen, with what and where under it. Tap it to see the photo on its own, and the
 * others of `set` beside it. */
export function BigPicture({ id, caption, set }: { id: string; caption?: string; set?: string }) {
  const window = useWindowDimensions();
  const c = useColors();
  const width = Math.min(window.width, 700) - space.gutter * 2;
  return (
    <View style={{ gap: 6 }}>
      <PhotoButton id={id} set={set} size={width} height={Math.round(width * 0.62)} radius={space.radius} />
      {caption ? (
        <T kind="tiny" style={{ color: c.soft, paddingHorizontal: 4 }}>
          {caption}
        </T>
      ) : null}
    </View>
  );
}

/** The way on: the time before and after, as two buttons, and one more line under them (the whole year). */
export function StepLinks({
  before,
  after,
  up,
}: {
  before?: { title: string; go: () => void };
  after?: { title: string; go: () => void };
  up?: { title: string; go: () => void };
}) {
  const c = useColors();
  // with large text the two steps go under each other instead of shrinking to a letter each
  const basis = 130 * Math.max(1, useWindowDimensions().fontScale);
  const step = (item: { title: string; go: () => void } | undefined, side: 'before' | 'after') =>
    item ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${side === 'before' ? 'Before' : 'After'}: ${item.title}`}
        onPress={item.go}
        style={({ pressed }) => [styles.step, { flexBasis: basis, backgroundColor: c.card, boxShadow: c.shadow, borderColor: c.border, opacity: pressed ? 0.8 : 1 }]}
      >
        {side === 'before' ? (
          <View style={{ transform: [{ scaleX: -1 }] }}>
            <Icon name="chevron" size={14} color={c.accent} />
          </View>
        ) : null}
        <T kind="subheading" style={{ color: c.accent, flexShrink: 1, textAlign: side === 'before' ? 'left' : 'right' }}>
          {item.title}
        </T>
        {side === 'after' ? <Icon name="chevron" size={14} color={c.accent} /> : null}
      </Pressable>
    ) : (
      <View style={{ flex: 1 }} />
    );
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {step(before, 'before')}
        {step(after, 'after')}
      </View>
      {up ? (
        <Pressable accessibilityRole="button" onPress={up.go} style={{ alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 12, minHeight: 44 }}>
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            {up.title}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Trips as rows, each opening its own page: the places, the days, and my name for it when I gave one. `opened` is the
 * time I handle with care that the page around them is, when I chose to open it: its own trips show as they are. */
export function TripRows({ trips, label, opened }: { trips: Trip[]; label?: string; opened?: string }) {
  const { life, photos, mine } = useLife();
  const covers = useMemo(() => {
    const photoOf = (id: string) => photos.get(id);
    return new Map(trips.map((trip) => [trip.start, life ? tripCover(trip, life.months, photoOf) : null]));
  }, [trips, life, photos]);
  if (!trips.length) return null;
  return (
    <View style={{ gap: 8, marginTop: 6 }}>
      {label ? <SectionLabel label={label} /> : null}
      <RowCard>
        {trips.map((trip, i) => {
          // a trip that touches a time I handle with care on any of its days shows no picture, no town, no dates and no
          // words of mine, only its year, as on a step to it (tripStep); its own page asks before it opens
          const { hidden: care, asks } = tripRow(mine, trip, opened);
          return (
            <PictureRow
              key={trip.start}
              first={i === 0}
              bare={care}
              cover={covers.get(trip.start) ?? null}
              icon="trip"
              title={care ? tripStep(trip, true) : tripPlaces(trip)}
              line={care ? '' : tripWhen(trip)}
              extra={care ? undefined : trip.note || undefined}
              hint={asks ? 'Opens the trip. It asks me first.' : 'Opens the trip'}
              onPress={() => router.push({ pathname: '/trip/[id]', params: { id: trip.start } })}
            />
          );
        })}
      </RowCard>
    </View>
  );
}

const styles = StyleSheet.create({
  blank: { borderRadius: 14, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 14 },
  rowText: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 14 },
  step: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
});
