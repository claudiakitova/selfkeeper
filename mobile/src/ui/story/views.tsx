// Where I've been, two ways: every trip, and the places I lived and went. My years are in numbers.tsx.

import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { homeRuns, type Life } from '../../core/life.ts';
import {
  countryLine,
  dataEnds,
  homeStay,
  tripsInOrder,
} from '../../core/story.ts';
import { goTo } from '../go';
import { Button, Card, Icon, Label, Segmented, T } from '../kit';
import { useLife } from '../LifeContext';
import { hue, useColors } from '../theme';
import { NO_COUNTRY, useBeen } from './been';
import { useStory } from './book';
import { Head, PictureRow, SectionLabel, TripRows } from './rows';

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
  const { homes, today } = useLife();
  const c = useColors();
  const runs = useMemo(() => homeRuns(life.homes), [life]);
  const { list: countries } = useBeen(life);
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

      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', paddingHorizontal: 4, columnGap: 8 }}>
          <View style={{ flexGrow: 1 }}>
            <Head>
              <Label>Countries and towns</Label>
            </Head>
          </View>
          {countries.length > 1 ? (
            <T kind="tiny" soft>
              in the order I first went
            </T>
          ) : null}
        </View>
        {countries.length ? (
          <Card style={{ padding: 0, gap: 0 }}>
            {countries.map((country, i) => {
              const name = country.country || 'Other places';
              const towns = country.towns.slice(0, 8).join(', ') + (country.towns.length > 8 ? ` and ${country.towns.length - 8} more` : '');
              const line = countryLine(country);
              return (
                <Pressable
                  key={country.country || NO_COUNTRY}
                  accessibilityRole="button"
                  accessibilityLabel={[name, towns, line].filter(Boolean).join('. ')}
                  accessibilityHint="Opens its towns, to change them"
                  onPress={() => goTo({ pathname: '/countries', params: { name: country.country || NO_COUNTRY } })}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    gap: 14,
                    paddingHorizontal: 16,
                    paddingVertical: 13,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: c.line,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <View style={{ paddingTop: 3 }}>
                    <Icon name={country.homes.length ? 'home' : 'globe'} size={17} color={hue.place} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T kind="subheading">{name}</T>
                    {towns ? <T kind="small">{towns}</T> : null}
                    {line ? (
                      <T kind="small" soft>
                        {line}
                      </T>
                    ) : null}
                  </View>
                  <View style={{ justifyContent: 'center' }}>
                    <Icon name="chevron" size={14} color={c.faint} />
                  </View>
                </Pressable>
              );
            })}
          </Card>
        ) : null}
        <Button title="Add a country or a town" icon="place" kind="plain" onPress={() => goTo('/countries')} />
        {countries.length ? (
          <T kind="tiny" soft style={{ paddingHorizontal: 4 }}>
            Tap a country to change a town, or to take it off the list.
          </T>
        ) : null}
      </View>
    </View>
  );
}
