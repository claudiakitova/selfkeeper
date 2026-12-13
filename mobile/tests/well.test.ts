// What made me well on the phone against well.py on the computer (fixture demo-well.json): the same best and lowest
// months for Mira, and the same things set beside them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { fewer, line, NOTHING, plainly, ranked, well, type Beside, type Well } from '../src/core/well.ts';
import { exportEntries, folderFiles } from './walk.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const want = JSON.parse(read('fixtures/demo-well.json').toString());
const photos = JSON.parse(read('fixtures/demo-photos.json').toString()).photos;

test("Mira's good and hard months, and what they're set beside, as on the computer", async () => {
  const files = new FileLife();
  await readFiles(await exportEntries(folderFiles(new URL('../../demo/exports', import.meta.url)), files.skipped), [], towns, files);
  const found = well(files, buildLife(photos, [], [], towns, files));
  assert.deepEqual(found, want.demo);
  assert.equal(found?.months.length, 32);
  assert.equal(line(found!.sides[0].sides[0]), 'Months with a trip: 2 of 2 were good, 0 hard');
  assert.deepEqual(plainly(found!.sides), ['Months I walked more were more often among my best months: 4 of 9, against 1 of 9 for months I walked less.']);
  assert.deepEqual(fewer(found!), [
    'Sleep and steps are known for only 18 of my 32 months, from Jan 2024 to Jun 2025, so those counts rest on fewer months.',
  ]);
  // Apr 2024 and May 2025 are mostly good days, yet in my lowest third: the list says lowest, never hard
  assert.deepEqual(ranked(found!.months, 'hard').slice(-2), ['2025-05', '2024-04']);
});

const beside = (what: string, sides: Beside['sides']): Beside => ({ what, from: '', to: '', sides });

test('the sentence names only the clearest pattern, with its numbers (the same cases as test_well.py)', () => {
  const sides = [
    beside('Trips', [['Months with a trip', 6, 4, 0], ['Months without one', 30, 6, 10]]),
    beside('Steps', [['Months I walked more', 9, 4, 3], ['Months I walked less', 9, 1, 4]]),
    beside('People', [['Months I wrote most with Anna', 4, 4, 0], ['Months I wrote most with Leo', 9, 1, 1]]),
    beside('Work', [['Months at Kran', 6, 0, 5], ['Months at Lumen', 8, 4, 1], ['Months at Pine', 6, 3, 1]]),
  ];
  assert.deepEqual(plainly(sides), ['Months at Kran were more often among my lowest months: 5 of 6, against 2 of 14 for my other months.']);
  assert.deepEqual(plainly(sides.slice(0, 2)), ['Months I walked more were more often among my best months: 4 of 9, against 1 of 9 for months I walked less.']);
  // a month apart is never named
  assert.deepEqual(plainly([beside('Steps', [['Months I walked more', 9, 2, 3], ['Months I walked less', 9, 1, 4]])]), [NOTHING]);
  // two months with a trip are too few to name
  assert.deepEqual(plainly([beside('Trips', [['Months with a trip', 2, 2, 0], ['Months without one', 30, 8, 10]])]), [NOTHING]);
  // a lead of 3 that isn't twice the others' share
  assert.deepEqual(plainly([beside('Homes', [['Months in Porto', 12, 9, 1], ['Months in Lyon', 12, 6, 2]])]), [NOTHING]);
  assert.deepEqual(plainly([beside('Trips', [['Months without one', 8, 0, 5], ['Months with a trip', 8, 4, 1]])]), [
    'Months without a trip were more often among my lowest months: 5 of 8, against 1 of 8 for months with a trip.',
  ]);
  assert.deepEqual(plainly([]), ['Nothing stands out clearly yet.']);
  for (const words of [plainly(sides), plainly([])]) assert.ok(!words.join(' ').includes('because'));
});

test('the months, the clearest first, and a line for what covers fewer months', () => {
  const found: Well = {
    months: [
      ['2024-01', 2.0, 7, 'hard'],
      ['2024-02', 4.5, 7, 'good'],
      ['2024-03', 1.5, 7, 'hard'],
      ['2024-04', 5.0, 7, 'good'],
      ['2024-05', 3.0, 7, ''],
      ['2024-06', 3.1, 7, ''],
    ],
    sides: [
      { what: 'Trips', from: '2024-01', to: '2024-06', sides: [] },
      { what: 'Sleep', from: '2024-02', to: '2024-05', sides: [] },
      { what: 'Steps', from: '2024-02', to: '2024-05', sides: [] },
      { what: 'Work', from: '2024-01', to: '2024-03', sides: [] },
    ],
  };
  assert.deepEqual(ranked(found.months, 'good'), ['2024-04', '2024-02']);
  assert.deepEqual(ranked(found.months, 'hard'), ['2024-03', '2024-01']);
  assert.deepEqual(fewer(found), [
    'Sleep and steps are known for only 4 of my 6 months, from Feb 2024 to May 2024, so those counts rest on fewer months.',
    'Work is known for only 3 of my 6 months, from Jan 2024 to Mar 2024, so those counts rest on fewer months.',
  ]);
});

test('too short a diary says nothing; numbers and words both count', () => {
  assert.equal(want.cases.length, 3);
  for (const { moods, well: wanted } of want.cases) {
    const files = new FileLife();
    files.moods = new Map(moods);
    assert.deepEqual(well(files, { trips: [], homes: new Map() }), wanted);
  }
  assert.equal(want.cases[0].well, null);
  assert.ok(want.cases[1].well && want.cases[2].well);
});
