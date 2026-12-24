// The three ways to look at My story: years in chapters by where I lived, every trip, and the places I lived and went.

import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { careOf, chapterKey, ownOf, chapterParts, inCare, openYear, townsOutOfCare, tripsOutOfCare, turned, yearsSpan } from '../../core/chapters.ts';
import { homeRuns, type Life } from '../../core/life.ts';
import {
  countriesBeen,
  countryLine,
  dataEnds,
  homeStay,
  ownSaid,
  shorten,
  tripsInOrder,
  yearCover,
  yearLine,
} from '../../core/story.ts';
import { undatedLine } from '../../core/undated.ts';
import { goTo } from '../go';
import { Button, Card, Icon, Label, Segmented, T } from '../kit';
import { useLife } from '../LifeContext';
import { hue, useColors } from '../theme';
import { useChapterKeys, useStory } from './book';
import { ChapterHead } from './chapter';
import { BornRow } from './own';
import { Head, PictureRow, RowCard, SectionLabel, TripRows } from './rows';

/** Years, in chapters by where I lived: one picture, the year and one line each. */
export function YearsView({ life }: { life: Life }) {
  const { photos, files, newestFirst, changePrefs, mine } = useLife();
  const undated = useMemo(() => undatedLine(files, mine), [files, mine]);
  const c = useColors();
  const told = useStory();
  const book = told?.book;
  const keys = useChapterKeys();
  const runs = useMemo(() => homeRuns(life.homes), [life]);
  const story = useMemo(() => (book ? (newestFirst ? turned(book.chapters) : book.chapters) : []), [book, newestFirst]);
  // a year's picture and line leave out the months I handle with care; a year I handle with care shows only my line
  // (worked out once per life; only the few years touched by a care mark are worked out again when my words change)
  const photoOf = useMemo(() => (id: string) => photos.get(id), [photos]);
  const plain = useMemo(
    () => new Map(life.years.map((year) => [year.year, { cover: yearCover(year, life.months, photoOf), line: yearLine(year, runs), closed: false }])),
    [life, photoOf, runs],
  );
  const rows = useMemo(() => {
    const out = new Map(plain);
    for (const year of life.years) {
      const care = careOf(mine, year.year);
      if (care?.time === year.year) {
        out.set(year.year, { cover: null, line: care.line, closed: true });
        continue;
      }
      // the months, trips and people I asked to keep out are left out of the picture and the line (core/chapters.ts: openYear)
      const shown = openYear(year, mine, life.homes);
      const hidden = (month: string) => inCare(mine, month);
      if (shown === year && !runs.some((run) => run.from.startsWith(year.year) && hidden(run.from))) continue;
      out.set(year.year, { cover: yearCover(shown, life.months, photoOf), line: yearLine(shown, runs, hidden), closed: false });
    }
    return out;
  }, [plain, life, mine, photoOf, runs]);
  // each chapter's years as rows, with runs of years I only remember as one card: once per book and order
  const parts = useMemo(() => new Map(story.map((chapter) => [chapter.from, book ? chapterParts(chapter.years, book.remembered) : []])), [story, book]);
  /** The first thing I wrote in a run of years I remember, oldest first: the card's glimpse, in my words. */
  const firstNote = (years: string[]) => {
    for (const key of [...years].sort()) {
      if (careOf(mine, key)) continue; // never a line from a time I handle with care
      const year = book?.years.get(key);
      const title = year?.yearNotes[0]?.title ?? year?.months.find((month) => month.notes.length && !careOf(mine, month.month))?.notes[0]?.title;
      const own = year ? ownOf(year).find((one) => !careOf(mine, one.date)) : undefined;
      if (title || own) return title || ownSaid(own!);
    }
    return '';
  };
  const only = story.length === 1;
  // that I was born, said once at the start of the story, when its year has nothing else to be a year of; never when I
  // handle that year with care
  const born = told?.born && !life.years.some((year) => year.year === told.born?.year) && !careOf(mine, told.born.year || '0000') ? told.born : null;
  const bornCard = born ? (
    <RowCard>
      <BornRow born={born} next={life.years.find((year) => year.year > born.year)?.year ?? ''} />
    </RowCard>
  ) : null;
  return (
    <View style={{ gap: 22 }}>
      {life.years.length > 1 ? (
        <View style={{ alignSelf: 'flex-end' }}>
          <Segmented
            value={newestFirst}
            onChange={(value) => changePrefs({ newestFirst: value })}
            options={[
              { title: 'Oldest first', value: false },
              { title: 'Newest first', value: true },
            ]}
          />
        </View>
      ) : null}
      {newestFirst ? null : bornCard}
      {story.map((chapter) => (
        <View key={`${chapter.place}${chapter.from}`} style={{ gap: 10 }}>
          <ChapterHead chapter={chapter} only={only} keys={keys} />
          <RowCard>
            {(parts.get(chapter.from) ?? []).map((part, i) => {
              if ('remembered' in part) {
                const span = yearsSpan(part.remembered);
                const firstWords = firstNote(part.remembered);
                return (
                  <PictureRow
                    key={span}
                    first={i === 0}
                    cover={null}
                    icon="note"
                    title={span}
                    line="The years I remember"
                    extra={firstWords ? shorten(firstWords) : undefined}
                    hint="Opens what I wrote about these years"
                    onPress={() => goTo({ pathname: '/chapter/[from]', params: { from: chapterKey(chapter, keys) } })}
                  />
                );
              }
              const row = rows.get(part.year);
              if (!row) return null;
              return (
                <PictureRow
                  key={part.year}
                  first={i === 0}
                  bare={row.closed}
                  cover={row.cover}
                  title={part.year}
                  line={row.line}
                  hint={row.closed ? 'Opens the year. It asks me first.' : 'Opens the year'}
                  onPress={() => goTo(`/year/${part.year}`)}
                />
              );
            })}
          </RowCard>
          {!chapter.place && !chapter.before ? (
            <Pressable accessibilityRole="button" onPress={() => goTo('/homes?say=1')} style={{ paddingHorizontal: 4, paddingVertical: 12, minHeight: 44 }}>
              <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
                {only ? 'Say where I lived, to see my years in chapters' : 'Say where I lived then'}
              </T>
            </Pressable>
          ) : null}
        </View>
      ))}
      {newestFirst ? bornCard : null}
      {/* the firsts and the numbers, one quiet row after the story itself */}
      <RowCard>
        <PictureRow
          first
          quiet
          cover={null}
          icon="star"
          title="My life so far"
          line="Firsts and numbers"
          hint="Opens my firsts and numbers"
          onPress={() => goTo('/sofar')}
        />
        {/* what I watched and read when nothing says which year: a quiet row, only when there is some */}
        {undated ? (
          <DateUnknownRow line={undated} />
        ) : null}
      </RowCard>
    </View>
  );
}

/** The way to the shows and books without a date: under the years, or alone when nothing of mine has a date yet. */
export function DateUnknownRow({ line, first }: { line: string; first?: boolean }) {
  return (
    <PictureRow
      first={first}
      quiet
      cover={null}
      icon="book"
      title="Date unknown"
      line={line}
      hint="Opens the shows and books without a date, to say when"
      onPress={() => goTo('/undated')}
    />
  );
}

const TRIPS = 20; // trips shown before "Show all"

/** Every trip in one list, newest first (or oldest): each card already says its year, so there are no year headings.
 * A trip opens its own page. A long list shows the first 20 and "Show all". */
export function TripsView({ life }: { life: Life }) {
  const { newestFirst, changePrefs } = useLife();
  const [all, setAll] = useState(false);
  const trips = useMemo(() => tripsInOrder(life.trips, newestFirst), [life, newestFirst]);
  if (!life.trips.length) {
    return (
      <Card>
        <T kind="subheading">No trips yet</T>
        <T kind="small" soft>
          A trip is days away from home, worked out from where my photos were taken. Trips appear when my photos have places.
        </T>
      </Card>
    );
  }
  return (
    <View style={{ gap: 18 }}>
      {life.trips.length > 1 ? (
        <View style={{ alignSelf: 'flex-end' }}>
          <Segmented
            value={newestFirst}
            onChange={(value) => changePrefs({ newestFirst: value })}
            options={[
              { title: 'Oldest first', value: false },
              { title: 'Newest first', value: true },
            ]}
          />
        </View>
      ) : null}
      <TripRows trips={all ? trips : trips.slice(0, TRIPS)} />
      {trips.length > TRIPS ? (
        <Button title={all ? 'Show fewer' : `Show all ${trips.length} trips`} kind="quiet" onPress={() => setAll(!all)} />
      ) : null}
      <T kind="tiny" soft style={{ paddingHorizontal: 4 }}>
        A trip is days away from home, worked out from where my photos were taken. If home is wrong, the trips are too: say
        where I lived under Places.
      </T>
    </View>
  );
}

/** Where I lived, with the way to correct it, then the countries and towns I've been to in the order I first went. */
export function PlacesView({ life }: { life: Life }) {
  const { homes, today, mine } = useLife();
  const c = useColors();
  const runs = useMemo(() => homeRuns(life.homes), [life]);
  // a trip in a time I handle with care gives no "first Aug 2021" and no count here: its page asks first; a town I
  // was in only during such a time isn't named
  const countries = useMemo(
    () => countriesBeen({ trips: tripsOutOfCare(life.trips, mine), towns: townsOutOfCare(life.towns, life.townMonths, mine) }, runs, life.countryOf),
    [life, runs, mine],
  );
  const lastMonth = runs.length ? runs[runs.length - 1].until : '';
  const asOf = dataEnds(lastMonth, today);
  // the last home is "now" by the same rule as the chapters: no years with an unknown home after it
  const book = useStory()?.book;
  const stillThere = !!book?.chapters[book.chapters.length - 1]?.now;
  return (
    <View style={{ gap: 18 }}>
      <View style={{ gap: 8 }}>
        <SectionLabel label="Where I lived" />
        <Card style={{ gap: 0 }}>
          {runs.length ? (
            runs.map((run, i) => {
              const now = stillThere && i === runs.length - 1;
              return (
                <View key={`${run.place}${run.from}`} style={{ flexDirection: 'row', gap: 14 }}>
                  <View style={{ alignItems: 'center', width: 14 }}>
                    <View
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 6,
                        marginTop: 6,
                        backgroundColor: now ? hue.home : c.card,
                        borderWidth: 2,
                        borderColor: hue.home,
                      }}
                    />
                    {i < runs.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: c.line, marginVertical: 2 }} /> : null}
                  </View>
                  <View style={{ flex: 1, paddingBottom: i < runs.length - 1 ? 16 : 4 }}>
                    <T kind="subheading">{run.place}</T>
                    <T kind="small" soft>
                      {homeStay(run, now, asOf)}
                    </T>
                  </View>
                </View>
              );
            })
          ) : (
            <T kind="small" soft>
              No guess yet: it needs photos with places.
            </T>
          )}
          <T kind="tiny" soft style={{ marginTop: 10 }}>
            {homes.length
              ? 'What I said, and Selfkeeper’s guess for the rest.'
              : 'Selfkeeper’s guess: the town my photos keep coming back to, month after month.'}
          </T>
          <View style={{ marginTop: 12 }}>
            <Button title={homes.length ? 'Change where I lived' : 'Say where I lived'} icon="home" kind="plain" onPress={() => goTo(homes.length ? '/homes' : '/homes?say=1')} />
          </View>
        </Card>
      </View>

      {countries.length ? (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', paddingHorizontal: 4, columnGap: 8 }}>
            <View style={{ flexGrow: 1 }}>
              <Head>
                <Label>Countries and towns</Label>
              </Head>
            </View>
            <T kind="tiny" soft>
              in the order I first went
            </T>
          </View>
          <Card style={{ padding: 0, gap: 0 }}>
            {countries.map((country, i) => {
              const line = countryLine(country);
              return (
                <View
                  key={country.country || 'other'}
                  accessible
                  style={{
                    flexDirection: 'row',
                    gap: 14,
                    paddingHorizontal: 16,
                    paddingVertical: 13,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: c.line,
                  }}
                >
                  <View style={{ paddingTop: 3 }}>
                    <Icon name={country.homes.length ? 'home' : 'globe'} size={17} color={hue.place} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T kind="subheading">{country.country || 'Other places'}</T>
                    <T kind="small">{country.towns.slice(0, 8).join(', ') + (country.towns.length > 8 ? ` and ${country.towns.length - 8} more` : '')}</T>
                    {line ? (
                      <T kind="small" soft>
                        {line}
                      </T>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </Card>
        </View>
      ) : null}
    </View>
  );
}
