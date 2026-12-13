// The three ways to look at My story: years in chapters by where I lived, every trip, and the places I lived and went.

import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { when } from '../../core/dates.ts';
import { homeRuns, tripPlaces, type Life } from '../../core/life.ts';
import {
  chapters,
  chapterSpan,
  chapterTitle,
  countriesBeen,
  countryLine,
  tripCover,
  tripsByYear,
  tripWhen,
  yearCover,
  yearLine,
} from '../../core/story.ts';
import { Button, Card, Icon, Label, Segmented, T } from '../kit';
import { useLife } from '../LifeContext';
import { hue, useColors } from '../theme';
import { PictureRow, RowCard } from './rows';

/** Years, in chapters by where I lived: one picture, the year and one line each. */
export function YearsView({ life }: { life: Life }) {
  const { photos, newestFirst, changePrefs, today } = useLife();
  const c = useColors();
  const runs = useMemo(() => homeRuns(life.homes), [life]);
  const story = useMemo(() => chapters(life.years, runs, newestFirst, today), [life, runs, newestFirst, today]);
  const rows = useMemo(() => {
    const photoOf = (id: string) => photos.get(id);
    return new Map(life.years.map((year) => [year.year, { cover: yearCover(year, life.months, photoOf), line: yearLine(year, runs), year }]));
  }, [life, photos, runs]);
  const only = story.length === 1;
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
      {story.map((chapter) => (
        <View key={`${chapter.place}${chapter.from}`} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 10, paddingHorizontal: 4 }}>
            <T kind="heading" style={{ fontSize: 23, lineHeight: 29 }}>
              {chapterTitle(chapter, only)}
            </T>
            <T kind="small" soft>
              {`${chapterSpan(chapter)} · ${chapter.length}${chapter.asOf ? ` by ${chapter.asOf}` : ''}`}
            </T>
          </View>
          <RowCard>
            {chapter.years.map((key, i) => {
              const row = rows.get(key);
              if (!row) return null;
              return (
                <PictureRow
                  key={key}
                  first={i === 0}
                  cover={row.cover}
                  title={key}
                  line={row.line}
                  hint="Opens the year"
                  onPress={() => router.push(`/year/${key}`)}
                />
              );
            })}
          </RowCard>
          {!chapter.place ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/homes')} hitSlop={8} style={{ paddingHorizontal: 4 }}>
              <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
                {only ? 'Say where I lived, to see my years in chapters' : 'Say where I lived then'}
              </T>
            </Pressable>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** Every trip, newest first, under the year it started. A trip opens the month it started in. */
export function TripsView({ life }: { life: Life }) {
  const { photos, newestFirst, changePrefs } = useLife();
  const groups = useMemo(() => tripsByYear(life.trips, newestFirst), [life, newestFirst]);
  const covers = useMemo(() => {
    const photoOf = (id: string) => photos.get(id);
    return new Map(life.trips.map((trip) => [trip.start, tripCover(trip, life.months, photoOf)]));
  }, [life, photos]);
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
      {groups.map((group) => (
        <View key={group.year} style={{ gap: 8 }}>
          <View style={{ paddingHorizontal: 4 }}>
            <Label>{group.year}</Label>
          </View>
          <RowCard>
            {group.trips.map((trip, i) => (
              <PictureRow
                key={trip.start}
                first={i === 0}
                cover={covers.get(trip.start) ?? null}
                icon="trip"
                title={tripPlaces(trip)}
                line={[tripWhen(trip), trip.countries.slice(0, 3).join(', ')].filter(Boolean).join(' · ')}
                extra={trip.note || undefined}
                hint="Opens the month it started"
                onPress={() => router.push(`/month/${trip.start.slice(0, 7)}`)}
              />
            ))}
          </RowCard>
        </View>
      ))}
      <T kind="tiny" soft style={{ paddingHorizontal: 4 }}>
        A trip is days away from home, worked out from where my photos were taken. If home is wrong, the trips are too: say
        where I lived under Places.
      </T>
    </View>
  );
}

/** Where I lived, with the way to correct it, then the countries and towns I've been to in the order I first went. */
export function PlacesView({ life }: { life: Life }) {
  const { homes } = useLife();
  const c = useColors();
  const runs = useMemo(() => homeRuns(life.homes), [life]);
  const countries = useMemo(() => countriesBeen(life, runs, life.countryOf), [life, runs]);
  const lastMonth = runs.length ? runs[runs.length - 1].until : '';
  // the last home is "now" by the same rule as the chapters: no years with an unknown home after it
  const stillThere = useMemo(() => chapters(life.years, runs).pop()?.now ?? false, [life, runs]);
  return (
    <View style={{ gap: 18 }}>
      <View style={{ gap: 8 }}>
        <View style={{ paddingHorizontal: 4 }}>
          <Label>Where I lived</Label>
        </View>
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
                      {stay(run.from, run.until, now)}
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
            <Button title={homes.length ? 'Change where I lived' : 'Say where I lived'} icon="home" kind="plain" onPress={() => router.push('/homes')} />
          </View>
        </Card>
      </View>

      {countries.length ? (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: 4, gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Label>Countries and towns</Label>
            </View>
            <T kind="tiny" soft>
              in the order I first went
            </T>
          </View>
          <Card style={{ padding: 0, gap: 0 }}>
            {countries.map((country, i) => {
              const line = countryLine(country, stillThere ? lastMonth : '');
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

/** "Jan 2019 to now", "Mar 2012 to Feb 2016", or one month. */
function stay(from: string, until: string, now: boolean): string {
  if (now) return `${when(from)} to now`;
  return from === until ? when(from) : `${when(from)} to ${when(until)}`;
}
