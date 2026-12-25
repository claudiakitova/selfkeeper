// A year: the year in short as its lead, one picture, my own notes, its trips, then each month as a row that says what
// happened in words (a quiet short row when nothing did), with no counts. A month or a trip opens on a tap; the year
// before and after are at the bottom.

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { careOf, chapterWords, openYear } from '../../../../core/chapters.ts';
import { MONTH_NAMES, when } from '../../../../core/dates.ts';
import { homeRuns, type MonthView } from '../../../../core/life.ts';
import {
  firstsByMonth,
  monthCover,
  monthLine,
  monthsSpan,
  mostTalked,
  movesIn,
  personYear,
  quietRuns,
  yearCover,
  yearHome,
  yearLead,
} from '../../../../core/story.ts';
import { goTo } from '../../../../ui/go';
import { Button, Screen, T } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { NoteLine } from '../../../../ui/parts';
import { useChapterKeys, useStory } from '../../../../ui/story/book';
import { More } from '../../../../ui/story/more';
import { OwnRow } from '../../../../ui/story/own';
import { TellIt } from '../../../../ui/story/remember';
import { CareGate, CareMark } from '../../../../ui/story/care';
import { BigPicture, Head, PictureRow, RowCard, Section, SectionLabel, StepLinks, TripRows } from '../../../../ui/story/rows';
import { space } from '../../../../ui/theme';

/** A month with its line, or a run of quiet months shown as one row until it is opened. */
type MonthItem = { month: MonthView; line: string } | { run: { month: MonthView; line: string }[]; key: string };

export default function Year() {
  // ?person=Daniel%20Ross: opened from a person's "When we talked", the year with them says itself at the top
  const { year: key, person } = useLocalSearchParams<{ year: string; person?: string }>();
  const { life: whole, photos, mine } = useLife();
  const story = useStory();
  const book = story?.book;
  const life = story?.life;
  const keys = useChapterKeys();
  // the year as My story has it, with what I typed; a year that holds only when I was born, or only plans, isn't a year of
  // the story but still opens
  const year = life?.years.find((y) => y.year === key) ?? whole?.years.find((y) => y.year === key);
  const chapter = book?.ofYear.get(key);
  const words = chapter ? chapterWords(chapter, mine, keys) : { name: null, text: null };
  const photoOf = useMemo(() => (id: string) => photos.get(id), [photos]);
  // a month I handle with care keeps everything off the year's page: its picture, notes and trips, and its share of the
  // lead, the home and who I talked with most; so does a trip that runs into it, and someone I keep quiet. The year's
  // own mark closes the whole page until I open it (core/chapters.ts: openYear)
  const closedMonth = useMemo(() => (month: string) => careOf(mine, month)?.time === month, [mine]);
  const shown = useMemo(() => (year && life ? openYear(year, mine, life.homes) : undefined), [year, life, mine]);
  const cover = useMemo(() => (shown && life ? yearCover(shown, life.months, photoOf) : null), [shown, life, photoOf]);
  const [open, setOpen] = useState(false);
  // everyone I first wrote to that month, someone I keep out of Today too: I came here to look (Dec 21, 2026)
  const met = useMemo(() => firstsByMonth(life?.people ?? []), [life]);
  const top = useMemo(() => (shown ? mostTalked(shown) : ''), [shown]);
  // each month's line in words (or where home was when it isn't the year's own), and quiet months in runs; a month in
  // care stays a row of its own that says only my line for it
  const groups = useMemo(() => {
    if (!year || !life || !shown) return [];
    const openMonths = new Map(shown.months.map((month) => [month.month, month]));
    const lines = year.months.map((all) => {
      const month = openMonths.get(all.month);
      if (!month) return { month: all, line: '' };
      const home = life.homes.get(month.month);
      const line = monthLine(month, home, { top, met: met.get(month.month) }) || (home && shown.home && home !== shown.home ? `At home in ${home}` : '');
      return { month, line };
    });
    return quietRuns(lines, (item) => !item.line && !closedMonth(item.month.month));
  }, [year, life, shown, top, met, closedMonth]);
  const [opened, setOpened] = useState<string[]>([]);
  if (!life || !year) {
    return (
      <Screen padTop={false}>
        <T soft>Nothing here yet.</T>
      </Screen>
    );
  }
  const before = life.years.filter((other) => other.year < year.year).pop();
  const after = life.years.find((other) => other.year > year.year);
  const view = shown ?? year;
  const trips = view.months.flatMap((month) => month.trips);
  const moves = movesIn(year.year, homeRuns(life.homes), closedMonth);
  const notes = [...year.yearNotes, ...view.months.flatMap((month) => month.notes)];
  const lines = view.months.flatMap((month) => (month.own ?? []).filter((own) => own.kind === 'line'));
  const told = [...(view.own ?? []), ...view.months.flatMap((month) => (month.own ?? []).filter((own) => own.kind !== 'line'))];
  const coverPhoto = cover ? photos.get(cover) : undefined;
  const lead = yearLead(view);
  // opened from a person's page, I asked about them by name: the year with them, without the months in care
  const withThem = person ? personYear({ ...year, months: year.months.filter((month) => !closedMonth(month.month)) }, person) : null;
  const home = yearHome(view, lead);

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
        <More items={notes}>{(note) => <NoteLine key={note.id} note={note} />}</More>
        <More items={lines}>{(own) => <OwnRow key={own.key} own={own} />}</More>
        {moves.map((run) => (
          <T key={run.from} kind="small">
            {`Moved to ${run.place}, ${when(run.from)}`}
          </T>
        ))}
        {!notes.length && !lines.length && !told.length && !moves.length ? (
          <>
            <T kind="small" soft>
              Nothing in my own words for {year.year} yet.
            </T>
            <TellIt />
          </>
        ) : null}
        <Button
          title={`Add a note for ${year.year}`}
          icon="note"
          kind="quiet"
          onPress={() => goTo({ pathname: '/note', params: { date: year.year } })}
        />
      </Section>

      {told.length ? (
        <Section label="What I watched and read">
          <More items={told}>{(own) => <OwnRow key={own.key} own={own} />}</More>
        </Section>
      ) : null}

      <TripRows trips={trips} label={trips.length === 1 ? 'Trip' : 'Trips'} opened={careOf(mine, year.year)?.time} />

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
                    onPress={() => goTo(`/month/${month.month}`)}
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
                  onPress={() => goTo(`/month/${month.month}`)}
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
