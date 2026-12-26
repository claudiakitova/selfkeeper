// My years as numbers made of my photos : which photos a year's number is made of, and the line beside it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { chapterLine, yearCover, yearPictures, oftenTitled, yearSaid } from '../src/core/story.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8')), files);
const by = new Map(photos.map((photo) => [photo.id, photo]));
const photoOf = (id: string) => by.get(id);

test('each year gets four photos of its own, its cover among them, in the order they were taken', () => {
  for (const year of life.years) {
    const four = yearPictures(year, life.months, photoOf);
    const days = four.map((id) => photoOf(id)!.day);
    assert.equal(four.length, 4, year.year);
    assert.equal(new Set(four).size, 4, year.year);
    assert.ok(four.includes(yearCover(year, life.months, photoOf)!), year.year);
    assert.deepEqual(days, [...days].sort(), year.year);
    assert.ok(days.every((day) => day.startsWith(year.year)), year.year);
  }
});

test('a year with one month, one photo or none', () => {
  const month = (ids: string[]) => ({ months: [{ month: '2020-01', photoIds: ids, trips: [] }] }) as never;
  const of = (ids: string[]) => yearPictures(month(ids), new Map(), (id) => ({ day: `2020-01-0${id}` }));
  assert.deepEqual(of([]), []);
  assert.deepEqual(of(['1']), ['1']);
  assert.deepEqual(of(['1', '2', '3']), ['1', '2', '3']);
  assert.equal(new Set(of(['1', '2', '3', '4', '5', '6', '7', '8', '9'])).size, 4);
});

test('a year is said in one line, and a move in it is never left out', () => {
  const runs = [{ place: 'Krakow', from: '2019-01', until: '2021-12' }, { place: 'Berlin', from: '2022-01', until: '2026-12' }] as never;
  const year = (key: string) => life.years.find((one) => one.year === key)!;
  assert.deepEqual(yearSaid(year('2022'), runs), { say: 'Moved in with Leo', moved: 'Moved to Berlin' });
  assert.deepEqual(yearSaid(year('2025'), runs), { say: 'Two weeks in Japan', moved: null });
  // the move itself is the line when nothing of mine comes before it, and isn't said twice
  const quiet = { ...year('2022'), yearNotes: [], months: year('2022').months.map((month) => ({ ...month, notes: [] })) };
  assert.deepEqual(yearSaid(quiet, runs), { say: 'Moved to Berlin', moved: null });
  // a month I handle with care never brings its move up
  assert.equal(yearSaid(year('2022'), runs, (month) => month === '2022-01').moved, null);
});

test('a year is not called by an everyday note, or by a change the app counted', () => {
  const note = (date: string, title: string, id = date + title) => ({ id, date, title, note: '' });
  const of = (year: string, titles: [string, string, string?][]) => ({ ...life.years[0], year, line: 'At home in Berlin.', yearNotes: [], months: titles.map(([date, title, id]) => ({ ...life.years[0].months[0], month: date.slice(0, 7), notes: [note(date, title, id)], trips: [], work: [], posts: [], own: [] })) });
  const years = [
    of('2022', [['2022-01-05', 'Rent and bills'], ['2022-03-02', 'Rent and bills'], ['2022-04-02', 'Met Tom']]), of('2023', [['2023-01-05', 'Rent and bills'], ['2023-06-01', 'Learned to swim']]),
    of('2024', [['2024-01-05', 'Rent and bills']]), of('2025', [['2025-02-01', 'I look things up in German now', 'shifted:searches:de:2025'], ['2025-03-01', 'Krakow with Grandpa']]),
    // a year with many notes is told by what was big in it
    of('2026', [...Array.from({ length: 14 }, (_, i): [string, string] => [`2026-01-${String(i + 1).padStart(2, '0')}`, `Moved a shelf, day ${i + 1}`]), ['2026-06-20', 'Leo and I got married']]),
  ];
  const often = oftenTitled(years);
  assert.deepEqual([...often], ['rent and bills']);
  assert.deepEqual(years.map((year) => yearSaid(year, [], undefined, often).say), ['Met Tom', 'Learned to swim', 'Rent and bills', 'Krakow with Grandpa', 'Leo and I got married']);
});

test('years with no known home say from when to when, never a count of the years that hold something', () => {
  const years = { from: '1996-01', until: '2017-12', now: false, asOf: '', length: '4 years', before: false };
  assert.equal(chapterLine({ ...years, place: '' }), '1996 to 2017');
  assert.equal(chapterLine({ ...years, place: 'Berlin', length: '22 years' }), '1996 to 2017 · 22 years');
});
