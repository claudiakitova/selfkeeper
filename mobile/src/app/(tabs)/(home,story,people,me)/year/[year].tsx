// A year: the year in short as its lead, one picture, my own notes, its trips, then each month as a row that says what
// happened in words (a quiet short row when nothing did), with no counts. A month or a trip opens on a tap; the year
// before and after are at the bottom.

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { chapterWords } from '../../../../core/chapters.ts';
import { MONTH_NAMES, when } from '../../../../core/dates.ts';
import { homeRuns } from '../../../../core/life.ts';
import { firstsByMonth, monthCover, monthLine, mostTalked, personYear, yearCover, yearHome, yearLead } from '../../../../core/story.ts';
import { Button, Screen, T } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { NoteLine } from '../../../../ui/parts';
import { useBook, useChapterKeys } from '../../../../ui/story/book';
import { BigPicture, Head, PictureRow, RowCard, Section, SectionLabel, StepLinks, TripRows } from '../../../../ui/story/rows';
import { space } from '../../../../ui/theme';

export default function Year() {
  // ?person=Daniel%20Ross: opened from a person's "When we talked", the year with them says itself at the top
  const { year: key, person } = useLocalSearchParams<{ year: string; person?: string }>();
  const { life, photos, mine } = useLife();
  const book = useBook();
  const keys = useChapterKeys();
  const year = life?.years.find((y) => y.year === key);
  const chapter = book?.ofYear.get(key);
  const words = chapter ? chapterWords(chapter, mine, keys) : { name: null, text: null };
  const photoOf = useMemo(() => (id: string) => photos.get(id), [photos]);
  const cover = useMemo(() => (year && life ? yearCover(year, life.months, photoOf) : null), [year, life, photoOf]);
  const met = useMemo(() => firstsByMonth(life?.people ?? []), [life]);
  const top = useMemo(() => (year ? mostTalked(year) : ''), [year]);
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
  const lead = yearLead(year);
  const withThem = person ? personYear(year, person) : null;
  const home = yearHome(year, lead);

  return (
    <Screen padTop={false}>
      <View style={{ gap: 6 }}>
        <Head>
          <T kind="title">{year.year}</T>
        </Head>
        {/* my own lines about the chapter come before anything the app says */}
        {words.name || words.text ? (
          <View style={{ gap: 4, marginTop: 4, marginBottom: 6 }}>
            {words.name ? <T kind="subheading">{words.name}</T> : null}
            {words.text ? <T>{words.text}</T> : null}
          </View>
        ) : null}
        {home ? <T soft>{home}</T> : null}
        {/* the year in short leads the page, in words; the rows below say what each part was */}
        {lead ? <T>{lead}</T> : null}
      </View>

      {withThem && person ? (
        <Section label={withThem.title}>
          <T kind="small">{withThem.line}</T>
          <Button
            title={`Back to ${person.replace(' (group)', '')}`}
            kind="quiet"
            onPress={() => router.navigate({ pathname: '/person/[name]', params: { name: person } })}
          />
        </Section>
      ) : null}

      {cover ? (
        <BigPicture
          id={cover}
          set={`month:${coverPhoto?.day.slice(0, 7) ?? ''}`}
          caption={[coverPhoto ? when(coverPhoto.day) : '', coverPhoto?.place ?? ''].filter(Boolean).join(' · ')}
        />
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

      <TripRows trips={trips} label={trips.length === 1 ? 'Trip' : 'Trips'} />

      {year.months.length ? (
        <View style={{ gap: 8, marginTop: 6 }}>
          <SectionLabel label="Month by month" />
          <RowCard>
            {year.months.map((month, i) => {
              const name = MONTH_NAMES[Number(month.month.slice(5)) - 1];
              const home = life.homes.get(month.month);
              // what happened in words, or where home was when it isn't the year's own; a month with nothing is quiet
              const line = monthLine(month, home, { top, met: met.get(month.month) }) || (home && year.home && home !== year.home ? `At home in ${home}` : '');
              return (
                <PictureRow
                  key={month.month}
                  first={i === 0}
                  quiet={!line}
                  cover={monthCover(month, photoOf)}
                  icon="calendar"
                  title={name}
                  extra={line || undefined}
                  hint="Opens the month"
                  onPress={() => router.push(`/month/${month.month}`)}
                />
              );
            })}
          </RowCard>
        </View>
      ) : null}

      <StepLinks
        before={before ? { title: before.year, go: () => router.replace({ pathname: '/year/[year]', params: { year: before.year, ...(person ? { person } : {}) } }) } : undefined}
        after={after ? { title: after.year, go: () => router.replace({ pathname: '/year/[year]', params: { year: after.year, ...(person ? { person } : {}) } }) } : undefined}
        up={{ title: 'All my years', go: () => router.navigate('/(story)/story') }}
      />
      <View style={{ height: space.gap }} />
    </Screen>
  );
}
