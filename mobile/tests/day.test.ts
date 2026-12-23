// One day of my life (src/core/day.ts), with the made-up life (Mira, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { agoWords, careToAsk, carriedOpen, dayHeading, daysWithSomething, dayView, longDate, neighbors, realDay } from '../src/core/day.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const placeOf = (id: string) => photos.find((p) => p.id === id)?.place;
const TODAY = '2026-12-13';

test('the date in full, and how long ago in plain words', () => {
  assert.equal(longDate('2021-12-15'), 'Wednesday, December 15, 2021');
  assert.equal(agoWords('2021-12-15', TODAY), '5 years ago');
  assert.equal(agoWords('2025-04-05', TODAY), '1 year ago');
  assert.equal(agoWords('2026-09-13', TODAY), '3 months ago');
  assert.equal(agoWords('2026-11-29', TODAY), '2 weeks ago');
  assert.equal(agoWords('2026-12-12', TODAY), 'yesterday');
  assert.equal(agoWords(TODAY, TODAY), 'today');
  assert.equal(realDay('2021-02-30'), null);
  assert.equal(realDay('2021-12-15'), '2021-12-15');
  assert.equal(realDay(undefined), null);
  // the title holds no long word to split at large text; the weekday and how long ago go under it
  assert.deepEqual(dayHeading('2021-12-15', TODAY), {
    title: 'December 15, 2021',
    under: 'Wednesday · 5 years ago',
    spoken: 'Wednesday, December 15, 2021, 5 years ago',
  });
});

test('a day with photos at home and a reply: where, the photos, what I answered', () => {
  const day = dayView(life, files, '2021-12-15', TODAY, placeOf);
  assert.equal(day.title, 'Wednesday, December 15, 2021 · 5 years ago');
  assert.deepEqual(day.places, [['Berlin', 2]]);
  assert.equal(day.photoIds.length, 2); // that day's photos, not the month's 3
  assert.equal(day.trip, null);
  assert.deepEqual(day.wrote, []);
  assert.deepEqual(
    day.replies.map((r) => [r.name, r.person, r.said, r.reply, r.answeredOn]),
    [['Leo', 'Leo Hart', 'What do you want for dinner?', "pasta. it's always pasta", ''], ['Leo', 'Leo Hart', 'Movie tonight?', 'yes, you pick this time', ' on Dec 16']], // each opens Leo Hart's page
  );
  assert.equal(day.empty, false);
});

test('a day of a trip with my note and my calendar', () => {
  const day = dayView(life, files, '2025-04-05', TODAY, placeOf);
  assert.equal(day.tripLine, 'Part of my trip to Tokyo, Kyoto, Apr 5–18, 2025');
  assert.equal(day.trip?.start, '2025-04-05');
  assert.deepEqual(day.wrote.map((w) => [w.from, w.title, w.text]), [['my note', 'Two weeks in Japan', 'Tokyo and a day in Kyoto.']]);
  assert.ok(day.wrote[0].note, 'my note can still be changed from the day');
  assert.deepEqual(day.calendar, ['Flight to Tokyo']);
});

test('posts, diary lines, a first message and a book, each with where it is from', () => {
  const pixel = dayView(life, files, '2024-03-09', TODAY, placeOf);
  assert.deepEqual(pixel.wrote.map((w) => w.from), ['my note', 'my diary']);
  assert.deepEqual(dayView(life, files, '2024-03-10', TODAY, placeOf).wrote.map((w) => [w.from, w.text]), [['my Facebook post', 'Meet Pixel. She owns us now.']]);
  const met = dayView(life, files, '2021-03-14', TODAY, placeOf);
  assert.deepEqual(met.also.map((a) => [a.text, a.person]), [['My first message with Leo Hart', 'Leo Hart']]);
  assert.deepEqual(dayView(life, files, '2021-04-11', TODAY, placeOf).also.map((a) => a.text), ['Finished Klara and the Sun by Kazuo Ishiguro']);
  assert.ok(met.replies.length <= 3);
});

test('a day with nothing, and the days before and after that have something', () => {
  const empty = dayView(buildLife([], [], [], towns), new FileLife(), '2021-12-15', TODAY, placeOf);
  assert.equal(empty.empty, true);
  const days = daysWithSomething(life, files, TODAY);
  assert.ok(days.every((d, i) => i === 0 || days[i - 1] < d), 'oldest first, each once');
  assert.ok(days.includes('2021-12-15') && days.includes('2025-04-10')); // a day inside a trip counts
  assert.ok(days[days.length - 1] <= TODAY);
  assert.deepEqual(neighbors(['2021-01-01', '2021-01-05', '2021-01-09'], '2021-01-05'), { before: '2021-01-01', after: '2021-01-09' });
  assert.deepEqual(neighbors(['2021-01-01', '2021-01-09'], '2021-01-05'), { before: '2021-01-01', after: '2021-01-09' });
  assert.deepEqual(neighbors(['2021-01-01'], '2021-01-01'), { before: null, after: null });
  assert.deepEqual(neighbors([], '2021-01-01'), { before: null, after: null });
});

test('a day in a year or month I handle with care asks first, from anywhere, and the day before or after asks on the way in (checker, round 5)', () => {
  const mine = { [mineKey.care('2021')]: 'The year in Brno', [mineKey.care('2023-08')]: 'yes' };
  // Coming up, Ask, a memory: all open the day page, and it asks first
  assert.equal(careToAsk(mine, '2021-03-14', []), '2021');
  assert.equal(careToAsk(mine, '2023-08-02', []), '2023-08');
  assert.equal(careToAsk(mine, '2023-07-31', []), null);
  assert.equal(careToAsk({}, '2021-03-14', []), null);
  // once I open it, it stays open while I am in it
  assert.equal(careToAsk(mine, '2021-03-14', ['2021']), null);
  assert.equal(careToAsk(mine, '2023-08-02', ['2021']), '2023-08', 'opening one time opens no other');
  // walking day by day: from Jul 31 into August asks; inside an August I opened it doesn't; from 2020 into 2021 asks
  assert.equal(carriedOpen(mine, '2023-07-31', '2023-08-01', []), undefined);
  assert.equal(careToAsk(mine, '2023-08-01', [carriedOpen(mine, '2023-07-31', '2023-08-01', []) ?? '']), '2023-08');
  assert.equal(carriedOpen(mine, '2023-08-01', '2023-08-02', ['2023-08']), '2023-08');
  assert.equal(carriedOpen(mine, '2023-08-01', '2023-08-02', []), undefined, 'not opened: nothing to carry');
  assert.equal(carriedOpen(mine, '2023-08-31', '2023-09-01', ['2023-08']), undefined);
  assert.equal(carriedOpen(mine, '2020-12-31', '2021-01-01', []), undefined);
  assert.equal(carriedOpen(mine, '2021-12-31', '2022-01-01', ['2021']), undefined);
  // every day of Mira's life in a time in care asks, with nothing opened
  for (const day of daysWithSomething(life, files, TODAY)) {
    const cared = day.startsWith('2021') || day.startsWith('2023-08');
    assert.equal(careToAsk(mine, day, []) !== null, cared, day);
  }
});

test('my line about a day makes it a day with something: the arrows stop there, and today is one once I wrote it', () => {
  const mine = { 'day:2025-10-05': 'Baked bread', [`day:${TODAY}`]: 'Snow' };
  const days = daysWithSomething(life, files, TODAY, mine);
  assert.ok(days.includes('2025-10-05') && days.includes(TODAY));
  assert.equal(neighbors(days, '2025-10-05').after, TODAY);
  assert.ok(!daysWithSomething(life, files, TODAY).includes('2025-10-05'));
  assert.deepEqual(days, [...days].sort());
});
