// The demo person's photos, read as the phone reads them, against the page the toolkit makes from the same photos.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { addDays } from '../src/core/dates.ts';
import { buildLife, findNote, homeRuns, noteKey, shownNotes, withoutChanged } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const demo = JSON.parse(read('fixtures/demo-photos.json').toString());
const notes = demo.notes.map((note: object, n: number) => ({ id: String(n), ...note }));

test('months, places and trips match the page', () => {
  const life = buildLife(demo.photos, notes, [], towns);
  for (const [month, want] of Object.entries<{ photos: number; places: [string, number][] }>(demo.months)) {
    const mine = life.months.get(month);
    assert.ok(mine, month);
    assert.equal(mine.photos, want.photos, month);
    assert.deepEqual(mine.places, [...want.places].sort((a, b) => b[1] - a[1]), month);
  }
  assert.deepEqual(life.trips, demo.trips);
  assert.deepEqual([...life.homes.entries()], demo.homes);
});

test('the year line and summary', () => {
  const life = buildLife(demo.photos, notes, [], towns);
  assert.equal(life.summary, '2019–2025 · 242 photos · 5 trips · 8 notes of my own');
  const y2021 = life.years.find((year) => year.year === '2021');
  assert.ok(y2021);
  assert.match(y2021.line, /^At home in Berlin\. A trip to Lisbon, 9 days\./);
  assert.equal(y2021.home, 'Berlin');
  assert.equal(y2021.trips, 1);
  assert.deepEqual(homeRuns(life.homes), [{ place: 'Berlin', from: '2019-01', until: '2025-08' }]);
});

test('what someone says about home wins', () => {
  const life = buildLife(demo.photos, notes, [{ id: 'h', place: 'Lisbon', from: '2021-08', until: '2021-08' }], towns);
  assert.ok(!life.trips.some((trip) => trip.start === '2021-08-13'), 'August 2021 in Lisbon is home, not a trip');
});

test('a trip I said was none stays so when its days are told by another clock, and no other one goes with it', () => {
  const [first, ...others] = buildLife(demo.photos, notes, [], towns).trips;
  const left = (day: string) => buildLife(demo.photos, notes, [], towns, undefined, { trips: [day] }).trips.map(({ start }) => start);
  assert.deepEqual(left(first.start), others.map(({ start }) => start));
  assert.deepEqual(left(addDays(first.start, -1)), others.map(({ start }) => start));
  assert.equal(left(addDays(first.start, -2)).length, others.length + 1);
  assert.equal(left(addDays(first.end, 1)).length, others.length + (first.start === first.end ? 0 : 1));
});

test('the made-up sample life is her whole demo, and up to date', async () => {
  const { makeSample } = await import('../scripts/make_sample.ts');
  const committed = read('../src/data/sample-life.json').toString();
  assert.equal(await makeSample(), committed, 'run npm run sample');
  const { photos, files } = sampleFromJson(JSON.parse(committed));
  const life = buildLife(photos, [], [], towns, files);
  assert.equal(life.years[0].year, '2019');
  assert.deepEqual(life.trips.map((trip) => trip.places[0]), ['Kraków', 'Lisbon', 'Lisbon', 'Istanbul', 'Tokyo', 'Kraków']);
  assert.equal(life.years[life.years.length - 1].year, '2026');
  assert.equal(life.trips[4].note, 'Two weeks in Japan');
  assert.ok(life.people.length > 3 && life.posts > 10);
});

test("the demo person's photos and downloads together: the toolkit's trips, months and people", async () => {
  const { FileLife, readFiles } = await import('../src/core/readers.ts');
  const { exportEntries, irene2025 } = await import('./walk.ts');
  const full = JSON.parse(read('fixtures/demo-life.json').toString());
  const files = new FileLife();
  await readFiles(await exportEntries(await irene2025(), files.skipped), [], towns, files);
  const life = buildLife(demo.photos, [], [], towns, files);
  assert.deepEqual(life.trips, full.trips);
  for (const [month, want] of Object.entries<{ photos: number; places: [string, number][] }>(full.months)) {
    assert.equal(life.months.get(month)?.photos, want.photos, month);
  }
  assert.equal(life.people.length, 7);
  assert.equal(life.messages, 4514);
  assert.equal(life.posts, 22);
  assert.equal(life.notes, 8); // her my_events.csv
  assert.ok(life.months.get('2021-03')?.notes.some((n) => n.title === 'Met Leo' && n.fromFile));
  const y2021 = life.years.find((y) => y.year === '2021');
  assert.match(y2021?.line ?? '', /Talked most with .+\. Listened most to .+\./);
  assert.equal(life.summary, '2019–2025 · 242 photos · 4,514 messages with 6 people and in 1 group chat · 5 trips · 22 posts · 8 notes of my own');

  // a note from the file, changed on the phone: my version shows instead, and the file's own object is left as it was
  const met = findNote(life, life.months.get('2021-03')!.notes.find((n) => n.title === 'Met Leo')!.id)!;
  const changed = { id: 'a', date: met.date, title: 'Met Leo at the market', note: '', instead: noteKey(met) };
  const after = buildLife(demo.photos, shownNotes([changed]), [], towns, withoutChanged(files, [changed]));
  assert.equal(after.notes, 8);
  assert.deepEqual(after.months.get('2021-03')?.notes.filter((n) => n.title.startsWith('Met Leo')).map((n) => [n.title, !!n.fromFile]), [['Met Leo at the market', false]]);
  assert.equal(buildLife(demo.photos, [], [], towns, files).notes, 8);
  assert.equal(withoutChanged(files, []), files);
  assert.ok(withoutChanged(files, [changed]).people.size); // the rest of the downloads comes along
  // deleted on the phone: neither shows
  const gone = [{ ...changed, removed: true }];
  assert.equal(buildLife(demo.photos, shownNotes(gone), [], towns, withoutChanged(files, gone)).notes, 7);
});

test('the mood line and the list of what was read, as on the page', async () => {
  const { moodLine, counted } = await import('../src/core/life.ts');
  assert.equal(moodLine([['a', '4'], ['b', '3,5'], ['c', '2']]), '3.2 on average (3 days)');
  assert.equal(moodLine([['a', 'good'], ['b', 'rad'], ['c', 'good']]), 'mostly good (3 days)');
  assert.equal(moodLine([['a', '3.25']]), '3.2 on average (1 day)');
  const read = new Map([['songs played (Spotify)', 1], ['WhatsApp chats', 1], ['photos', 242], ['retweets left out', 2], ['unknown thing', 3], ['X posts', 0]]);
  assert.equal(counted(read), '242 photos, 1 WhatsApp chat, 2 retweets left out, 1 song played (Spotify), 3 unknown thing');
  // each line of Netflix's file is one viewing: seven evenings with one show are not seven shows (selfkeeper.py says the same)
  assert.equal(counted(new Map([['Netflix titles watched', 7]])), '7 episodes and films watched on Netflix');
  assert.equal(counted(new Map([['Netflix titles watched', 1]])), '1 episode or film watched on Netflix');
});
