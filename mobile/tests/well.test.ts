// What made me well on the phone against well.py on the computer (fixture demo-well.json): the same good and hard
// months for Mira, and the same things set beside them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { line, well } from '../src/core/well.ts';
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
