// A year: one picture, my own notes, its trips, then each month as a row of the same shape (its picture, what happened
// in words, and its small counts), and the year in short with its totals in one line. A month opens on a tap; the year
// before and after are at the bottom.

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { MONTH_NAMES, when } from '../../../../core/dates.ts';
import { homeRuns, tripPlaces } from '../../../../core/life.ts';
import { monthCounts, monthCover, monthLine, tripCover, tripWhen, yearCover } from '../../../../core/story.ts';
import { Button, Label, Screen, T } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { NoteLine, yearFacts } from '../../../../ui/parts';
import { BigPicture, PictureRow, RowCard, Section, StepLinks } from '../../../../ui/story/rows';
import { space } from '../../../../ui/theme';

export default function Year() {
  const { year: key } = useLocalSearchParams<{ year: string }>();
  const { life, photos } = useLife();
  const year = life?.years.find((y) => y.year === key);
  const photoOf = useMemo(() => (id: string) => photos.get(id), [photos]);
  const cover = useMemo(() => (year && life ? yearCover(year, life.months, photoOf) : null), [year, life, photoOf]);
  if (!life || !year) {
    return (
      <Screen padTop={false}>
        <T soft>Nothing here yet.</T>
      </Screen>
    );
  }
  const index = life.years.indexOf(year);
  const before = index > 0 ? life.years[index - 1] : undefined;
  const after = index < life.years.length - 1 ? life.years[index + 1] : undefined;
  const trips = year.months.flatMap((month) => month.trips);
  const moves = homeRuns(life.homes).filter((run, i, runs) => i > 0 && run.from.startsWith(year.year) && run.place !== runs[i - 1].place);
  const monthNotes = year.months.flatMap((month) => month.notes);
  const coverPhoto = cover ? photos.get(cover) : undefined;

  return (
    <Screen padTop={false}>
      <View style={{ gap: 2 }}>
        <T kind="title">{year.year}</T>
        {year.home ? <T soft>{`Home: ${year.home}`}</T> : null}
      </View>

      {cover ? (
        <BigPicture id={cover} caption={[coverPhoto ? when(coverPhoto.day) : '', coverPhoto?.place ?? ''].filter(Boolean).join(' · ')} />
      ) : null}

      <Section label="My notes" tint="note">
        {year.yearNotes.map((note) => (
          <NoteLine key={note.id} note={note} showDate={false} />
        ))}
        {monthNotes.map((note) => (
          <NoteLine key={note.id} note={note} />
        ))}
        {moves.map((run) => (
          <T key={run.from} kind="small">
            {`Moved to ${run.place}, ${when(run.from)}`}
          </T>
        ))}
        {!year.yearNotes.length && !monthNotes.length && !moves.length ? (
          <T kind="small" soft>
            Nothing in my own words for {year.year} yet.
          </T>
        ) : null}
        <Button
          title={`Add a note for ${year.year}`}
          icon="note"
          kind="quiet"
          onPress={() => router.push({ pathname: '/note', params: { date: year.year } })}
        />
      </Section>

      {trips.length ? (
        <View style={{ gap: 8, marginTop: 6 }}>
          <View style={{ paddingHorizontal: 4 }}>
            <Label>{trips.length === 1 ? 'Trip' : 'Trips'}</Label>
          </View>
          <RowCard>
            {trips.map((trip, i) => {
              return (
                <PictureRow
                  key={trip.start}
                  first={i === 0}
                  cover={tripCover(trip, life.months, photoOf)}
                  icon="trip"
                  title={tripPlaces(trip)}
                  line={tripWhen(trip)}
                  extra={trip.note || undefined}
                  hint="Opens the month it started"
                  onPress={() => router.push(`/month/${trip.start.slice(0, 7)}`)}
                />
              );
            })}
          </RowCard>
        </View>
      ) : null}

      {year.months.length ? (
        <View style={{ gap: 8, marginTop: 6 }}>
          <View style={{ paddingHorizontal: 4 }}>
            <Label>Month by month</Label>
          </View>
          <RowCard>
            {year.months.map((month, i) => {
              const name = MONTH_NAMES[Number(month.month.slice(5)) - 1];
              const home = life.homes.get(month.month);
              // every row alike: what happened in words (or where home was, when it isn't the year's home the title
              // already names), then the same small counts
              const line = monthLine(month, home) || (home && home !== year.home ? `At home in ${home}` : '');
              return (
                <PictureRow
                  key={month.month}
                  first={i === 0}
                  cover={monthCover(month, photoOf)}
                  icon="calendar"
                  title={name}
                  extra={line || undefined}
                  counts={monthCounts(month) || undefined}
                  hint="Opens the month"
                  onPress={() => router.push(`/month/${month.month}`)}
                />
              );
            })}
          </RowCard>
        </View>
      ) : null}

      {year.line || year.photos || year.messages ? (
        <Section label={`${year.year} in short`}>
          {year.line ? <T kind="small">{year.line}</T> : null}
          {/* the totals in one line, not chips that repeat the rows */}
          {yearFacts(year) ? (
            <T kind="small" soft>
              {yearFacts(year)}
            </T>
          ) : null}
        </Section>
      ) : null}

      <StepLinks
        before={before ? { title: before.year, go: () => router.replace(`/year/${before.year}`) } : undefined}
        after={after ? { title: after.year, go: () => router.replace(`/year/${after.year}`) } : undefined}
        up={{ title: 'All my years', go: () => router.navigate('/(story)/story') }}
      />
      <View style={{ height: space.gap }} />
    </Screen>
  );
}
