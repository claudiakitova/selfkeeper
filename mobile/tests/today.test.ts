// Today, the first screen (src/core/today.ts), with the made-up life (Mira, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { buildLife } from '../src/core/life.ts';
import type { Day } from '../src/core/moments.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { chips, dateLabel, greeting, howSoon, memories, memoryCard, nextStep, ordered, upcoming, yearAgoQuestion } from '../src/core/today.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const placeOf = (id: string) => photos.find((p) => p.id === id)?.place;

test('the date and a greeting by the clock', () => {
  assert.equal(dateLabel('2026-12-12'), 'Saturday, December 12');
  assert.equal(dateLabel('2026-03-01'), 'Sunday, March 1');
  assert.equal(greeting(4), 'Good evening');
  assert.equal(greeting(5), 'Good morning');
  assert.equal(greeting(11, 'Mira'), 'Good morning, Mira');
  assert.equal(greeting(12), 'Good afternoon');
  assert.equal(greeting(16), 'Good afternoon');
  assert.equal(greeting(17, 'Mira'), 'Good evening, Mira');
  assert.equal(greeting(23), 'Good evening');
});

test('on this exact day: every year with something, my own words first', () => {
  const { days, shift } = memories(life, '2026-03-14');
  assert.equal(shift, 0);
  assert.deepEqual(days.map((d) => d.year), ['2021', '2020']);
  const met = memoryCard(days[0], shift, placeOf);
  assert.equal(met.ago, '5 years ago');
  assert.equal(met.title, 'Met Leo'); // the note's title, not its whole text
  assert.equal(met.detail, 'my note');
  assert.equal(met.body, "At Anna's birthday party.");
  assert.equal(met.month, '2021-03');
});

test('a photo with my note: the photo keeps its own line, apart from my words', () => {
  const { days } = memories(life, '2026-04-05');
  const card = memoryCard(days[0], 0, placeOf);
  assert.ok(card.photoId);
  assert.equal(card.title, 'Two weeks in Japan');
  assert.equal(card.detail, 'my note');
  assert.equal(card.photoLine, 'Tokyo · 1 photo');
});

test('nothing on this day: the nearest day within three days, labeled with its date', () => {
  const { days, shift } = memories(life, '2026-12-13');
  assert.equal(shift, 2);
  assert.equal(days[0].day, '2021-12-15');
  const card = memoryCard(days[0], shift, placeOf);
  assert.equal(card.ago, '5 years ago · Dec 15');
  assert.equal(card.title, 'Berlin'); // only photos: the place is the main line
  assert.equal(card.detail, '2 photos');
  assert.equal(card.photoLine, '');
});

test('the day before wins a tie, and nothing further than three days away', () => {
  const day = (date: string, kind: string): Day => ({ year: date.slice(0, 4), yearsAgo: 1, day: date, moments: [{ kind, text: 'x' }] });
  assert.deepEqual(memories(buildLife([], [], [], towns), '2026-12-13'), { days: [], shift: 0 });
  // one note two days before and one two days after: the one before
  const withNotes = buildLife([], [{ id: 'a', date: '2024-06-08', title: 'Before', note: '' }, { id: 'b', date: '2024-06-12', title: 'After', note: '' }], [], towns);
  const near = memories(withNotes, '2026-06-10');
  assert.equal(near.shift, -2);
  assert.equal(memoryCard(near.days[0], near.shift, placeOf).title, 'Before');
  assert.equal(memories(withNotes, '2026-06-16').days.length, 0, 'four days away is not this day');
  // pages with words come before pages with only photos, then the latest year
  assert.deepEqual(ordered([day('2024-01-01', 'photos'), day('2020-01-01', 'note'), day('2022-01-01', 'note')]).map((d) => d.year), ['2022', '2020', '2024']);
});

test('across new year: a memory from the next days keeps its years right', () => {
  const life2 = buildLife([], [{ id: 'a', date: '2025-01-01', title: 'New year in Kraków', note: '' }], [], towns);
  const { days, shift } = memories(life2, '2026-12-31');
  assert.equal(shift, 1);
  assert.equal(days[0].day, '2025-01-01');
  assert.equal(days[0].yearsAgo, 2);
  const lastYear = memories(life2, '2025-12-31');
  assert.equal(memoryCard(lastYear.days[0], lastYear.shift, placeOf).ago, '1 year ago · Jan 1');
  assert.equal(memories(life2, '2025-01-02').days.length, 0, 'yesterday is not a memory yet');
});

test('a diary line stays folded', () => {
  const day: Day = { year: '2022', yearsAgo: 4, day: '2022-05-02', moments: [{ kind: 'diary', text: 'A long and private day' }] };
  const card = memoryCard(day, 0, placeOf);
  assert.equal(card.title, 'From my diary');
  assert.equal(card.detail, 'my diary');
  assert.ok(!card.label.includes('private'));
});

test('a question about a year ago names a month my records have', () => {
  const found = records(files, life, []);
  assert.equal(yearAgoQuestion(found, '2026-12-13'), 'What did I do in December 2024?'); // the made-up life ends in 2025
  assert.equal(yearAgoQuestion(found, '2026-03-02'), 'What did I do in March 2025?');
  assert.equal(yearAgoQuestion([], '2026-03-02'), null);
  assert.deepEqual(chips('A', ['A', 'B', 'C']), ['A', 'B']);
  assert.deepEqual(chips(null, ['B', 'C', 'D']), ['B', 'C']);
});

test('coming up: at most three, ahead of today, in my words', () => {
  const soon = upcoming(life, '2026-03-14');
  assert.equal(soon.length, 2);
  assert.deepEqual(soon.map((c) => c.when), ['in 18 days', 'in 22 days']);
  assert.deepEqual(soon.map((c) => c.text), ['4 years since: Moved in with Leo', '1 year since: Two weeks in Japan']); // today's is in On this day
  assert.ok(upcoming(life, '2026-06-18').some((c) => c.text === '4 years since I set off for Lisbon, Cascais'));
  const withPlans = buildLife(
    photos,
    [
      { id: 'p', date: '2026-03-20', title: 'Visit Grandpa', note: '' },
      { id: 'q', date: '2027', title: 'Japan again', note: '' },
    ],
    [],
    towns,
    files,
  );
  const items = upcoming(withPlans, '2026-03-14');
  assert.equal(items.length, 3);
  assert.deepEqual(items[0], { key: 'plan2026-03-20Visit Grandpa', day: '2026-03-20', text: 'Visit Grandpa', when: 'plan · in 6 days', plan: true });
  assert.equal(upcoming(withPlans, '2026-12-13').find((c) => c.text === 'Japan again')?.when, 'plan · 2027');
  assert.deepEqual(upcoming(life, '2026-12-13'), []);
  assert.equal(howSoon('2026-12-14', '2026-12-13'), 'tomorrow');
  assert.equal(howSoon('2027-03-01', '2026-12-13'), 'Mar 1, 2027');
});

test('the next step in building my digital self, in a sentence', () => {
  assert.equal(nextStep({ id: 'photos', name: 'Photos', why: 'photos' }).button, 'Use my photos');
  assert.equal(nextStep({ id: 'whatsapp', name: 'WhatsApp', why: 'quick' }).text, 'Next: WhatsApp. I can make this file myself in two minutes.');
  assert.match(nextStep({ id: 'google', name: 'Google', why: 'waiting' }).text, /may have arrived/);
  assert.match(nextStep({ id: 'google', name: 'Google', why: 'ask' }).text, /hours or days/);
  assert.match(nextStep({ id: 'telegram', name: 'Telegram', why: 'computer' }).text, /needs a computer/);
  for (const why of ['waiting', 'photos', 'quick', 'ask', 'computer'] as const) assert.ok(!nextStep({ id: 'x', name: 'X', why }).text.includes('\u2014'));
});
