// A trip's own page, and the photo viewer's way to the photo before and after. Irene's life; a made-up long trip.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { photoBack, photoSet, photoStep } from '../src/core/story.ts';
import { dayName, stretches, tripPage, tripStep } from '../src/core/trip.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const byId = new Map(photos.map((p) => [p.id, p]));
const photoOf = (id: string) => {
  const photo = byId.get(id);
  return photo ? { day: photo.day, place: photo.place ?? towns.placeName(photo.lat, photo.lon) } : undefined;
};

test('Irene: the Japan trip has its own page, words first', () => {
  const page = tripPage(life, files, '2025-04-05', photoOf);
  assert.ok(page);
  assert.equal(page.title, 'Tokyo, Kyoto');
  assert.equal(page.line, 'Apr 5–18, 2025 · 14 days · Japan');
  assert.deepEqual(page.months, ['2025-04']);
  // day by day, from my photos and location history
  assert.equal(page.stretches[0].days[0], '2025-04-05');
  assert.equal(page.stretches.flatMap((s) => s.days).length, 14, 'every day of the trip, once');
  assert.ok(page.stretches.some((s) => s.towns.includes('Kyoto') && s.days.includes('2025-04-12')), 'the day in Kyoto');
  assert.match(page.stretches[0].line, /^Apr 5 to \d+: Tokyo$/);
  // its photos, all taken on its days
  assert.equal(page.photoIds.length, page.trip.photos);
  for (const id of page.photoIds) assert.ok(page.trip.start <= (photoOf(id)?.day ?? '') && (photoOf(id)?.day ?? '') <= page.trip.end);
  // what I wrote while away: my replies in chats on those days, in order, and the people I wrote to
  assert.deepEqual(page.replies.map((r) => r.day), ['2025-04-08', '2025-04-10', '2025-04-16']);
  assert.equal(page.replies[1].text, 'the green one. always the green one');
  assert.deepEqual(page.people, ['Anna Berg', 'Leo Hart']);
  // someone I keep quiet is not ranked among who I wrote to
  assert.deepEqual(tripPage(life, files, '2025-04-05', photoOf, (name) => name === 'Anna Berg')?.people, ['Leo Hart']);
  for (const w of page.wrote) assert.ok(page.trip.start <= w.day && w.day <= page.trip.end, w.day);
  // the trips before and after, for the steps at the bottom
  assert.equal(page.before?.places[0], 'Istanbul');
  assert.equal(page.after, null);
  assert.equal(tripStep(page.before as NonNullable<typeof page.before>), 'Istanbul, 2023');
  // a trip in a time I handle with care is named on the step by its year only; its page asks first
  assert.equal(tripStep(page.before as NonNullable<typeof page.before>, true), 'A trip in 2023');
  // no em dash anywhere on the page
  assert.ok(!JSON.stringify(page).includes('—'));
});

test('a photo from home in the middle of a trip is not where I was that day, unless my location history was home too', () => {
  const lines = (from: typeof files) => tripPage(life, from, '2021-08-13', photoOf)?.stretches.map((stretch) => stretch.line) ?? [];
  assert.ok(photos.some((photo) => photo.day === '2021-08-18' && photoOf(photo.id)?.place === 'Berlin'), 'the made-up life has one');
  assert.ok(lines(files).length && !lines(files).some((line) => line.includes('Berlin')), lines(files).join('; '));
  const berlin = (taken: number) => Object.assign(Object.create(Object.getPrototypeOf(files)) as typeof files, files, { located: new Map([...files.located, ['Berlin', new Map([['2021-08-18', taken]])]]) });
  assert.ok(lines(berlin(0)).includes('Aug 18: Lisbon and Berlin'), 'the location history, which counts no photos');
  assert.ok(!lines(berlin(1)).some((line) => line.includes('Berlin')), 'a photo the computer counted');
});

test('Irene: my own name for a trip shows once', () => {
  const page = tripPage(life, files, '2025-04-05', photoOf);
  assert.ok(page);
  const said = page.wrote.some((w) => w.title === 'Two weeks in Japan' || w.text === 'Two weeks in Japan');
  assert.equal(page.name, said ? '' : 'Two weeks in Japan');
});

test('every trip of Irene has a page, and an unknown one has none', () => {
  for (const trip of life.trips) assert.ok(tripPage(life, files, trip.start, photoOf), trip.start);
  assert.equal(tripPage(life, files, '2025-04-06', photoOf), null);
});

test('a long trip across months and a year: stretches join days in the same towns', () => {
  const where: Record<string, string[]> = {};
  for (let d = 20; d <= 31; d++) where[`2021-12-${d}`] = ['Lima'];
  where['2022-01-01'] = ['Lima', 'Cusco'];
  for (let d = 2; d <= 5; d++) where[`2022-01-0${d}`] = [];
  const out = stretches({ start: '2021-12-20', end: '2022-01-05' }, (day) => where[day] ?? []);
  assert.deepEqual(out.map((s) => s.line), ['Dec 20 to 31: Lima', 'Jan 1, 2022: Lima and Cusco', 'Jan 2 to 5, 2022: no places kept']);
  assert.equal(dayName('2025-04-05'), 'Saturday, April 5');
});

test('the photo viewer goes through the set the photo was opened from', () => {
  const april = life.months.get('2025-04')?.photoIds ?? [];
  const id = april[3];
  assert.deepEqual(photoSet('month:2025-04', id, life, photoOf), april);
  const trip = photoSet('trip:2025-04-05', id, life, photoOf);
  assert.ok(trip.includes(id) && trip.length <= april.length);
  const day = photoOf(id)?.day as string;
  assert.deepEqual(photoSet('day:' + day, id, life, photoOf), life.photosByDay.get(day));
  // opened with no set, or a set it isn't in: the photos of its own day
  assert.deepEqual(photoSet(undefined, id, life, photoOf), life.photosByDay.get(day));
  assert.deepEqual(photoSet('month:2019-01', id, life, photoOf), life.photosByDay.get(day));
  const step = photoStep(april, april[0]);
  assert.equal(step.before, null);
  assert.equal(step.after, april[1]);
  assert.equal(step.place, `1 of ${april.length}`);
  assert.equal(photoStep(april, april[april.length - 1]).after, null);
  assert.equal(photoStep(['x'], 'x').place, '', 'one photo: no "1 of 1"');
  assert.equal(photoBack('month:2021-12', life.trips), 'Back to December 2021');
  assert.equal(photoBack('trip:2025-04-05', life.trips), 'Back to Tokyo, Kyoto');
  assert.equal(photoBack('day:2021-12-15', life.trips), 'Back to Dec 15, 2021');
  assert.equal(photoBack(undefined, life.trips), 'Back');
});
