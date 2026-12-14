// A year: the year in short as its lead, one picture, my own notes, its trips, then each month as a row that says what
// happened in words (a quiet short row when nothing did), with no counts. A month or a trip opens on a tap; the year
// before and after are at the bottom.

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { careOf, chapterWords } from '../../../../core/chapters.ts';
import { MONTH_NAMES, when } from '../../../../core/dates.ts';
import { homeRuns, type MonthView } from '../../../../core/life.ts';
import {
  firstsByMonth,
  monthCover,
  monthLine,
  monthsSpan,
  mostTalked,
  personYear,
  quietRuns,
  yearCover,
  yearHome,
  yearLead,
} from '../../../../core/story.ts';
import { Button, Screen, T } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { NoteLine } from '../../../../ui/parts';
import { useBook, useChapterKeys } from '../../../../ui/story/book';
import { CareGate, CareMark } from '../../../../ui/story/care';
import { BigPicture, Head, PictureRow, RowCard, Section, SectionLabel, StepLinks, TripRows } from '../../../../ui/story/rows';
import { space } from '../../../../ui/theme';

/** A month with its line, or a run of quiet months shown as one row until it is opened. */
type MonthItem = { month: MonthView; line: string } | { run: { month: MonthView; line: string }[]; key: string };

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
  // a month I handle with care keeps its picture, notes and trips off the year's page; the year's own mark closes the whole page
  const closedMonth = useMemo(() => (month: string) => careOf(mine, month)?.time === month, [mine]);
  const shown = useMemo(() => (year ? { ...year, months: year.months.filter((m) => !closedMonth(m.month)) } : undefined), [year, closedMonth]);
  const cover = useMemo(() => (shown && life ? yearCover(shown, life.months, photoOf) : null), [shown, life, photoOf]);
  const [open, setOpen] = useState(false);
  const met = useMemo(() => firstsByMonth(life?.people ?? []), [life]);
  const top = useMemo(() => (year ? mostTalked(year) : ''), [year]);
  // each month's line in words (or where home was when it isn't the year's own), and quiet months in runs
  const groups = useMemo(() => {
    if (!year || !life) return [];
    const lines = year.months.map((month) => {
      const home = life.homes.get(month.month);
      const line = monthLine(month, home, { top, met: met.get(month.month) }) || (home && year.home && home !== year.home ? `At home in ${home}` : '');
      return { month, line };
    });
    return quietRuns(lines, (item) => !item.line);
  }, [year, life, top, met]);
  const [opened, setOpened] = useState<string[]>([]);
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
  const trips = (shown ?? year).months.flatMap((month) => month.trips);
  const moves = homeRuns(life.homes).filter((run, i, runs) => i > 0 && run.from.startsWith(year.year) && run.place !== runs[i - 1].place);
  const monthNotes = (shown ?? year).months.flatMap((month) => month.notes);
  const coverPhoto = cover ? photos.get(cover) : undefined;
  const lead = yearLead(year);
  const withThem = person ? personYear(year, person) : null;
  const home = yearHome(year, lead);

  if (careOf(mine, year.year) && !open) {
    return (
      <Screen padTop={false}>
        <CareGate title={year.year} time={year.year} onOpen={() => setOpen(true)} />
      </Screen>
    );
  }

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
            {groups.flatMap<MonthItem>((group) => {
              if ('one' in group) return [group.one];
              const key = group.quiet[0].month.month;
              if (opened.includes(key)) return group.quiet;
              return [{ run: group.quiet, key }];
            }).map((item, i) => {
              if ('run' in item) {
                const span = monthsSpan(item.run.map((m) => m.month.month));
                return (
                  <PictureRow
                    key={item.key}
                    first={i === 0}
                    quiet
                    cover={null}
                    icon="calendar"
                    title={span}
                    label={`${span}, quiet months`}
                    hint="Shows these months one by one"
                    expanded={false}
                    onPress={() => setOpened([...opened, item.key])}
                  />
                );
              }
              const { month, line } = item;
              if (closedMonth(month.month)) {
                return (
                  <PictureRow
                    key={month.month}
                    first={i === 0}
                    quiet
                    bare
                    cover={null}
                    title={MONTH_NAMES[Number(month.month.slice(5)) - 1]}
                    extra={careOf(mine, month.month)?.line || undefined}
                    hint="Opens the month. It asks me first."
                    onPress={() => router.push(`/month/${month.month}`)}
                  />
                );
              }
              return (
                <PictureRow
                  key={month.month}
                  first={i === 0}
                  quiet={!line}
                  cover={monthCover(month, photoOf)}
                  icon="calendar"
                  title={MONTH_NAMES[Number(month.month.slice(5)) - 1]}
                  extra={line || undefined}
                  hint="Opens the month"
                  onPress={() => router.push(`/month/${month.month}`)}
                />
              );
            })}
          </RowCard>
        </View>
      ) : null}

      <View style={{ marginTop: 12 }}>
        <CareMark time={year.year} onMarked={() => setOpen(true)} />
      </View>

      <StepLinks
        before={before ? { title: before.year, go: () => router.replace({ pathname: '/year/[year]', params: { year: before.year, ...(person ? { person } : {}) } }) } : undefined}
        after={after ? { title: after.year, go: () => router.replace({ pathname: '/year/[year]', params: { year: after.year, ...(person ? { person } : {}) } }) } : undefined}
        up={{ title: 'All my years', go: () => router.navigate('/(story)/story') }}
      />
      <View style={{ height: space.gap }} />
    </Screen>
  );
}
