// What made me well on the phone against well.py on the computer (fixture demo-well.json): the same good and hard
// months for Mira, and the same things set beside them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { line, NOTHING, plainly, well, type Well } from '../src/core/well.ts';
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
  assert.deepEqual(plainly(found!.sides), ['My hard months more often had less walking.']);
});

test('the plain sentences name a side only when the difference is clear (the same cases as test_well.py)', () => {
  const sides: Well['sides'] = [
    { what: 'Trips', sides: [['Months with a trip', 6, 4, 0], ['Months without one', 30, 8, 10]] },
    { what: 'Steps', sides: [['Months I walked more', 9, 4, 3], ['Months I walked less', 9, 1, 4]] },
    { what: 'People', sides: [['Months I wrote most with Anna', 4, 4, 0]] },
    { what: 'Work', sides: [['Months at Kran', 6, 0, 2]] },
  ];
  assert.deepEqual(plainly(sides), ['My good months more often had a trip.', 'My hard months more often had less walking and my job at Kran.']);
  // a gap of 2 in 30 months, 4 months on a side, or a gap of 1 isn't clear
  assert.deepEqual(plainly([...sides.slice(0, 1), { what: 'Sleep', sides: [['Months I slept more', 9, 3, 2]] }]), ['My good months more often had a trip.']);
  assert.deepEqual(plainly([{ what: 'Trips', sides: [['Months without one', 30, 8, 10]] }]), [NOTHING]);
  assert.deepEqual(plainly([]), ['Nothing stood out between my good and hard months yet.']);
  assert.deepEqual(plainly([{ what: 'Homes', sides: [['Months in Porto', 6, 3, 0], ['Months I slept more', 5, 3, 1]] }]), [
    'My good months more often had my home in Porto and more sleep.',
  ]);
  for (const words of [plainly(sides), plainly([])]) assert.ok(!words.join(' ').includes('because'));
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
