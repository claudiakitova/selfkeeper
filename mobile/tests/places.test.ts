// The phone's places code against what toolkit/selfkeeper/places.py says (fixtures from scripts/make_fixtures.py).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife, type PhotoRecord } from '../src/core/life.ts';
import { fixed1, homes, trips, Towns, visits, type DaysByPlace } from '../src/core/places.ts';
import { FileLife, lifeFromJson, lifeToJson, locationHistory } from '../src/core/readers.ts';

const here = new URL('.', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, here));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));

test('the town list is the same file as the toolkit', () => {
  assert.deepEqual(read('../assets/towns.tsv.gz'), read('../../toolkit/selfkeeper/cities.tsv.gz'));
});

test('locations are named as the toolkit names them', () => {
  const cases = JSON.parse(read('fixtures/towns.json').toString());
  assert.ok(cases.length > 2000);
  for (const { lat, lon, found, label, name } of cases) {
    const mine = towns.townAt(lat, lon);
    const where = `at ${lat}, ${lon}`;
    if (found === null) assert.equal(mine, null, where);
    else {
      assert.ok(mine, where);
      assert.equal(mine.name, found.name, where);
      assert.equal(mine.country, found.country, where);
      assert.ok(Math.abs(mine.km - found.km) < 1e-9, where);
    }
    assert.equal(towns.placeLabel(lat, lon), label, where);
    assert.equal(towns.placeName(lat, lon), name, where);
  }
});

test('coordinates round like Python', () => {
  for (const [x, want] of [[0.15, '0.1'], [12.25, '12.2'], [-12.25, '-12.2'], [0.75, '0.8'], [-0.25, '-0.2'], [2.65, '2.6'], [1.05, '1.1']] as const) {
    assert.equal(fixed1(x), want, String(x));
  }
});

test('visits, homes and trips come out as in the toolkit', () => {
  const cases = JSON.parse(read('fixtures/journeys.json').toString());
  assert.ok(cases.length >= 20);
  for (const [n, c] of cases.entries()) {
    const byPlace: DaysByPlace = new Map(c.daysByPlace.map(([place, days]: [string, [string, number][]]) => [place, new Map(days)]));
    assert.deepEqual(visits(byPlace), c.visits, `visits in case ${n}`);
    assert.deepEqual([...homes(byPlace, c.told).entries()], c.homes, `homes in case ${n}`);
    assert.deepEqual(trips(byPlace, towns, c.told, c.notes, c.told_trips), c.trips, `trips in case ${n}`);
  }
});

test('an airport on the way names no trip', () => {
  // as in test_page.py
  const berlin = new Map(Array.from({ length: 12 }, (_, m) => ['03', '17'].map((day) => [`2021-${String(m + 1).padStart(2, '0')}-${day}`, 1] as [string, number])).flat());
  const stay = new Map(Array.from({ length: 7 }, (_, n) => [`2021-04-${String(n + 6).padStart(2, '0')}`, 4] as [string, number]));
  const there = (away: Record<string, Map<string, number>>) => trips(new Map([['Berlin', berlin], ...Object.entries(away)]), towns).map((trip) => trip.places);
  assert.deepEqual(there({ Doha: new Map([['2021-04-05', 2]]), Phuket: stay }), [['Phuket', 'Doha']]);
  assert.deepEqual(there({ Doha: new Map([['2021-04-05', 1], ['2021-04-13', 2]]), Phuket: stay }), [['Phuket', 'Doha']]);
  assert.deepEqual(there({ Doha: new Map([['2021-04-05', 9]]), Phuket: stay }), [['Doha', 'Phuket']]);
  assert.deepEqual(there({ Lisbon: new Map([['2021-04-05', 1]]), Porto: stay }), [['Lisbon', 'Porto']]);
  assert.deepEqual(there({ Doha: new Map([['2021-04-05', 1]]), Vienna: new Map([['2021-04-06', 2]]) }), [['Doha', 'Vienna']]);
  // a photo from the plane, in the same country but far from where I stayed; a town I looked around in keeps its place
  assert.deepEqual(there({ Pittsburgh: new Map([['2021-04-05', 2]]), 'Las Vegas': stay }), [['Las Vegas', 'Pittsburgh']]);
  assert.deepEqual(there({ Pittsburgh: new Map([['2021-04-05', 9]]), 'Las Vegas': stay }), [['Pittsburgh', 'Las Vegas']]);
});

test('a home I said counts for every month of its time, with photos or without', () => {
  // a childhood home has no photos with a place, and is home all the same
  const photos: DaysByPlace = new Map([['Berlin', new Map([['2021-05-02', 3]])]]);
  const home = homes(photos, [{ place: 'Brno', from: '1990', until: '1990-03' }]);
  assert.deepEqual([...home.entries()].filter(([, town]) => town === 'Brno').map(([month]) => month), ['1990-01', '1990-02', '1990-03']);
  assert.deepEqual([...home.keys()], [...home.keys()].sort());
  assert.deepEqual([...homes(new Map(), [{ place: 'Brno', from: '1990', until: '1990-02' }]).entries()], [['1990-01', 'Brno'], ['1990-02', 'Brno']]);
});

test('home is worked out month by month', () => {
  const day = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const berlin = new Map<string, number>();
  for (const y of [2020, 2021]) for (let m = 1; m <= 12; m++) for (const d of [3, 17]) if (!(y === 2021 && m >= 3 && m <= 5)) berlin.set(day(y, m, d), 1);
  const porto = new Map<string, number>();
  for (const m of [3, 4, 5]) for (const d of [5, 12, 20]) porto.set(day(2021, m, d), 1);
  const byPlace: DaysByPlace = new Map([['Berlin', berlin], ['Porto', porto]]);
  const home = homes(byPlace);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((m) => home.get(day(2021, m, 1).slice(0, 7))), ['Berlin', 'Berlin', 'Porto', 'Porto', 'Porto', 'Berlin', 'Berlin']);
  assert.deepEqual(trips(byPlace, towns), []); // three months is a home, not a trip
  byPlace.set('Oslo', new Map([['2022-01-10', 1], ['2022-02-10', 1], ['2022-02-20', 1]]));
  assert.equal(homes(byPlace).get('2022-01'), 'Oslo'); // two months at the end of the photos: you moved
});

test('a town is the one I was in, not the biggest one of its name', () => {
  // the biggest Valencia is in Venezuela, and the biggest Cambridge in England
  const photos: PhotoRecord[] = [];
  const at = (day: string, lat: number, lon: number) => photos.push({ id: `p${photos.length}`, day, lat, lon });
  for (let m = 1; m <= 12; m++) {
    const month = `2025-${String(m).padStart(2, '0')}`;
    for (const day of ['03', '10', '17']) at(`${month}-${day}`, 42.3736, -71.1097); // home: Cambridge, Massachusetts
    at(`${month}-24`, 42.3601, -71.0589); // Boston, 5 km away
  }
  for (const day of ['12', '13', '14']) at(`2025-06-${day}`, 39.4699, -0.3763);
  photos.sort((a, b) => (a.day < b.day ? -1 : 1));
  const life = buildLife(photos, [], [], towns);
  assert.deepEqual(['Cambridge', 'Valencia', 'Boston'].map(life.countryOf), ['United States', 'Spain', 'United States']);
  assert.deepEqual(['Cambridge', 'Valencia'].map((town) => towns.countryOf(town)), ['United Kingdom', 'Venezuela'], 'by the name alone');
  assert.deepEqual(life.trips.map((trip) => [trip.places, trip.countries]), [[['Valencia'], ['Spain']]], 'Boston is no trip');
  assert.equal(Math.round(life.whereIs('Cambridge')?.[0] ?? 0), 42);
});

test('the same from the location history, after it was kept and read again, and from a computer that named the country', () => {
  const files = new FileLife();
  const visit = (day: string, latLng: string) => ({ startTime: `${day}T10:00:00Z`, visit: { topCandidate: { placeLocation: { latLng } } } });
  locationHistory(files, { semanticSegments: [visit('2024-06-12', '39.4699°, -0.3763°'), visit('2024-06-13', '39.4699°, -0.3763°')] }, towns);
  const again = lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(files))));
  for (const one of [files, again]) assert.equal(buildLife([], [], [], towns, one).countryOf('Valencia'), 'Spain');
  const snapshot = new FileLife();
  snapshot.locate('2024-06-12', 'Valencia');
  snapshot.countries.set('Valencia', 'Spain');
  const life = buildLife([], [], [], towns, snapshot);
  assert.equal(life.countryOf('Valencia'), 'Spain');
  assert.equal(Math.round(life.whereIs('Valencia')?.[0] ?? 0), 39, 'the Valencia in that country');
  assert.equal(life.whereIs('No such town'), null);
});
