// My story: chapters by where I lived, one line and one picture a year, trips and places in order. Mira's life (one
// home, Berlin) and made-up lives with several homes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife, homeRuns, type MonthView, type YearView } from '../src/core/life.ts';
import { Towns, type Trip } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import {
  chapters,
  chapterSpan,
  chapterTitle,
  countriesBeen,
  countryLine,
  monthCover,
  monthCounts,
  monthLine,
  shorten,
  stayLength,
  tripsByYear,
  tripWhen,
  yearCover,
  yearLine,
} from '../src/core/story.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const runs = homeRuns(life.homes);
const byId = new Map(photos.map((p) => [p.id, p]));
const photoOf = (id: string) => byId.get(id);
const dayOf = (id: string) => byId.get(id)?.day;

test("Mira: one chapter, Berlin, 2019 to now", () => {
  const story = chapters(life.years, runs);
  assert.equal(story.length, 1);
  const [berlin] = story;
  assert.equal(chapterTitle(berlin, true), 'Berlin');
  assert.equal(chapterSpan(berlin), '2019 to now');
  // opened long after the data stops: the stay isn't counted to a day the data doesn't reach
  const later = chapters(life.years, runs, false, '2026-12-13')[0];
  assert.equal(chapterSpan(later), 'since 2019');
  assert.equal(later.asOf, 'Aug 2025');
  assert.equal(chapters(life.years, runs, false, '2025-10-01')[0].asOf, '', 'two months on, it is still now');
  assert.equal(berlin.length, '7 years');
  assert.deepEqual(berlin.years, ['2019', '2020', '2021', '2022', '2023', '2024', '2025']);
  assert.deepEqual(chapters(life.years, runs, true)[0].years, ['2025', '2024', '2023', '2022', '2021', '2020', '2019']);
});

test('Mira: each year says what it was, my own notes first', () => {
  const lines = Object.fromEntries(life.years.map((year) => [year.year, yearLine(year, runs)]));
  assert.equal(lines['2021'], 'Met Leo · Lisbon and Sintra');
  assert.equal(lines['2025'], 'Two weeks in Japan'); // the note and the trip say the same: once
  assert.equal(lines['2020'], 'First design job');
  for (const line of Object.values(lines)) {
    assert.ok(line.length <= 64, line);
    assert.ok(!line.includes('—'), line);
  }
});

test('Mira: a year with no notes or trips falls back to where I mostly was', () => {
  const year = { ...life.years[1], yearNotes: [], months: life.years[1].months.map((m) => ({ ...m, notes: [], trips: [] })) };
  assert.equal(yearLine(year), 'Mostly in Berlin');
});

test('Mira: the cover is from the longest trip, or the busiest month', () => {
  for (const year of life.years) {
    const id = yearCover(year, life.months, photoOf);
    const trip = year.months.flatMap((m) => m.trips).sort((a, b) => b.days - a.days)[0];
    assert.ok(id, year.year);
    const day = dayOf(id) as string;
    assert.ok(day.startsWith(year.year), year.year);
    if (trip?.photos) {
      assert.ok(trip.start <= day && day <= trip.end, `${year.year}: ${day} on ${trip.start}..${trip.end}`);
      assert.ok(trip.places.includes(byId.get(id)?.place ?? ''), `${year.year}: taken away, not at home`);
    }
  }
  // 2024 had no trip: its busiest month
  const y2024 = life.years.find((y) => y.year === '2024') as YearView;
  const busiest = Math.max(...y2024.months.map((m) => m.photos));
  const cover = yearCover(y2024, life.months, photoOf) as string;
  assert.equal(life.months.get((dayOf(cover) as string).slice(0, 7))?.photos, busiest);
  assert.equal(yearCover({ months: [] }, life.months, photoOf), null);
});

test('Mira: a month has a cover and a short line', () => {
  const april = life.months.get('2025-04') as MonthView;
  const cover = monthCover(april, photoOf) as string;
  assert.ok(april.photoIds.includes(cover));
  assert.equal(monthLine(april), 'Two weeks in Japan');
  const quiet = life.months.get('2024-05') as MonthView;
  assert.equal(monthLine(quiet, 'Berlin'), ''); // a quiet month at home: only its counts
  assert.match(monthCounts(quiet), /^1 photo · \d+ messages$/);
  assert.equal(monthLine(life.months.get('2021-08') as MonthView, 'Berlin'), 'Lisbon and Sintra');
});

test('Mira: trips newest first under their years, and the countries in the order I first went', () => {
  const byYear = tripsByYear(life.trips);
  assert.deepEqual(byYear.map((g) => g.year), ['2025', '2023', '2022', '2021', '2019']);
  assert.equal(byYear[0].trips[0].places[0], 'Tokyo');
  assert.match(tripWhen(life.trips[0]), /^\w{3} \d+.* · \d+ days$/);
  const countries = countriesBeen(life, runs, life.countryOf);
  assert.deepEqual(countries.map((c) => c.country), ['Germany', 'Poland', 'Portugal', 'Turkey', 'Japan']);
  assert.equal(countries[0].towns[0], 'Berlin');
  assert.equal(countryLine(countries[0], runs[runs.length - 1].until), 'Home in Berlin, 2019 to now');
  assert.equal(countryLine(countries[2], runs[runs.length - 1].until), '2 trips · first Aug 2021');
});

// Made-up lives with several homes, written as years and runs.
const y = (year: string, home: string | null) => ({ year, home });

test('several homes: a chapter for each, in order, and a town that comes back is a new chapter', () => {
  const homes: { place: string; from: string; until: string }[] = [
    { place: 'Porto', from: '2008-09', until: '2012-06' },
    { place: 'Vienna', from: '2012-07', until: '2016-02' },
    { place: 'Porto', from: '2016-03', until: '2026-11' },
  ];
  const years = [
    y('2008', 'Porto'), y('2009', 'Porto'), y('2010', 'Porto'), y('2011', 'Porto'), y('2012', 'Vienna'),
    y('2013', 'Vienna'), y('2014', 'Vienna'), y('2015', 'Vienna'), y('2016', 'Porto'), y('2017', 'Porto'), y('2026', 'Porto'),
  ];
  const story = chapters(years, homes);
  assert.deepEqual(story.map((c) => chapterTitle(c, story.length === 1)), ['Porto', 'Vienna', 'Porto again']);
  assert.deepEqual(story.map(chapterSpan), ['2008 to 2012', '2012 to 2016', '2016 to now']);
  assert.deepEqual(story.map((c) => c.length), ['4 years', '4 years', '11 years']);
  assert.deepEqual(story[2].years, ['2016', '2017', '2026']);
  const newest = chapters(years, homes, true);
  assert.deepEqual(newest.map((c) => c.place), ['Porto', 'Vienna', 'Porto']);
  assert.deepEqual(newest[0].years, ['2026', '2017', '2016']);
  assert.equal(newest[0].now, true);
  assert.equal(newest[2].again, false);
});

test('years before any home is known make their own chapter; a quiet year inside a home stays in it', () => {
  const homes = [
    { place: 'Oslo', from: '2010-01', until: '2014-12' },
    { place: 'Riga', from: '2015-01', until: '2020-05' },
  ];
  const years = [
    y('1998', null), y('1999', null), y('2003', null),
    y('2010', 'Oslo'), y('2011', null), y('2012', 'Oslo'), y('2013', 'Oslo'), y('2014', 'Oslo'),
    y('2015', 'Riga'), y('2016', 'Riga'),
  ];
  const story = chapters(years, homes);
  assert.deepEqual(story.map((c) => chapterTitle(c, false)), ['Home not known', 'Oslo', 'Riga']);
  assert.deepEqual(story[0].years, ['1998', '1999', '2003']);
  assert.equal(chapterSpan(story[0]), '1998 to 2003');
  assert.deepEqual(story[1].years, ['2010', '2011', '2012', '2013', '2014']); // 2011 had no places, and stays in Oslo
  assert.equal(chapterSpan(story[2]), '2015 to now');
});

test('a gap between homes is its own chapter, and an old home is not "now"', () => {
  const homes = [
    { place: 'Lyon', from: '2001-01', until: '2003-12' },
    { place: 'Nantes', from: '2009-01', until: '2011-04' },
  ];
  const years = [y('2001', 'Lyon'), y('2002', 'Lyon'), y('2003', 'Lyon'), y('2005', null), y('2009', 'Nantes'), y('2011', 'Nantes'), y('2013', null)];
  const story = chapters(years, homes);
  assert.deepEqual(story.map((c) => c.place), ['Lyon', null, 'Nantes', null]);
  assert.equal(chapterSpan(story[0]), '2001 to 2003');
  assert.equal(chapterSpan(story[1]), '2005');
  assert.equal(chapterSpan(story[2]), '2009 to 2011'); // later years with no home: I don't know I'm still there
  assert.equal(story[2].length, '2 years');
  assert.equal(chapterSpan(story[3]), '2013');
});

test('photos only, nothing known about home: one chapter called My years', () => {
  const story = chapters([y('2020', null), y('2021', null)], []);
  assert.equal(story.length, 1);
  assert.equal(chapterTitle(story[0], true), 'My years');
  assert.equal(chapterSpan(story[0]), '2020 to 2021');
  assert.deepEqual(chapters([], []), []);
});

test('a short first home and a move in the middle of a year', () => {
  const homes = [
    { place: 'Gdańsk', from: '2018-01', until: '2018-04' },
    { place: 'Toruń', from: '2018-05', until: '2019-12' },
  ];
  const story = chapters([y('2018', 'Toruń'), y('2019', 'Toruń')], homes);
  assert.deepEqual(story.map((c) => c.place), ['Toruń']);
  assert.equal(story[0].length, '2 years');
  const year: YearView = {
    year: '2018', photos: 0, places: [], line: '', yearNotes: [], months: [], trips: 0, notes: 0, messages: 0, posts: 0, home: 'Toruń',
  };
  assert.equal(yearLine(year, homes), 'Moved to Toruń');
});

test('lines are short and cut at a word', () => {
  assert.equal(stayLength(1), '1 month');
  assert.equal(stayLength(8), '8 months');
  assert.equal(stayLength(17), '1 year');
  const long = shorten('Spent the whole summer restoring the old boat with Grandpa at the lake house near Tampere', 40);
  assert.ok(long.length <= 40 && long.endsWith('…') && !long.includes(' …'), long);
  const trip = (start: string, days: number, note = ''): Trip => ({ start, end: start, visits: [], places: ['Bergen'], countries: [], photos: 0, days, note });
  const year: YearView = {
    year: '2020', photos: 0, places: [], line: 'Mostly in Oslo. Talked most with Ana.', yearNotes: [], trips: 2, notes: 0, messages: 0, posts: 0, home: 'Oslo',
    months: [
      { ...(life.months.get('2024-05') as MonthView), month: '2020-02', notes: [], trips: [trip('2020-02-01', 3)] },
      { ...(life.months.get('2024-05') as MonthView), month: '2020-07', notes: [], trips: [trip('2020-07-01', 12, 'Fjords with Ana')] },
    ],
  };
  assert.equal(yearLine(year), 'Fjords with Ana · Bergen'); // the longest trip first
});
