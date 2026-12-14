// How I think on the phone against think.py on the computer (fixture demo-think.json): the same big choices, the same
// words about why, and the same sentences about what matters, from Mira's made-up life.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records, type Entry } from '../src/core/ask.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { mattering, outsideCare, thinking } from '../src/core/think.ts';
import { inCare } from '../src/core/chapters.ts';
import { mineKey, withMine } from '../src/core/mine.ts';
import { exportEntries, folderFiles } from './walk.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const want = JSON.parse(read('fixtures/demo-think.json').toString());
const photos = JSON.parse(read('fixtures/demo-photos.json').toString()).photos;

async function mira(): Promise<Entry[]> {
  const files = new FileLife();
  await readFiles(await exportEntries(folderFiles(new URL('../../demo/exports', import.meta.url)), files.skipped), [], towns, files);
  return records(files, buildLife(photos, [], [], towns, files));
}

test('the same choices and the same words about them as the computer', async () => {
  const mind = thinking(await mira());
  assert.deepEqual(mind, want);
  const kran = mind.choices.find((choice) => choice.text === 'I left Studio Kran');
  assert.deepEqual(kran?.why.map((quote) => quote.text), ['I want to lead projects of my own, and Lumen lets me.']);
  // a sentence in my voice, not a shop's name; and one line about Japan isn't shown as what matters to me
  assert.ok(mind.choices.some((choice) => choice.text === 'I left Corner Books'));
  assert.deepEqual(mattering(mind), []);
});

test('what matters to me needs more than one line (the same case as test_think.py)', () => {
  const mind = thinking([
    { day: '2022-03-01', kind: 'my note', text: 'Moved to Porto: I want to live by the sea.' },
    { day: '2023-05-01', kind: 'Facebook post', text: 'Two weeks in Japan, and I want to stay forever.' },
  ]);
  assert.deepEqual(mattering(mind), []);
  mind.values.push({ day: '2024-01-02', kind: 'diary', text: 'I value quiet mornings.' });
  assert.deepEqual(
    mattering(mind).map((quote) => quote.text),
    ['Two weeks in Japan, and I want to stay forever.', 'I value quiet mornings.'],
  );
});

test("what someone else said in quotes isn't mine, and a note's step needs a verb", () => {
  const entry = (day: string, kind: string, text: string): Entry => ({ day, kind, text });
  const mind = thinking([
    entry('2021-01-15', 'X post', 'First real client feedback: "we love it, change everything". Welcome to design.'),
    entry('2022-03-01', 'my note', 'Quit my job: I need more time for drawing.'),
    entry('2022-03-02', 'diary', 'Я решила уйти, потому что устала.'),
    entry('2022-03-05', 'my note', 'Grandpa turned 90'),
  ]);
  assert.deepEqual(mind.values.map((quote) => quote.text), ['Quit my job: I need more time for drawing.']);
  assert.deepEqual(mind.choices.map((choice) => choice.text), ['Quit my job: I need more time for drawing.', 'Я решила уйти, потому что устала.']);
  assert.deepEqual(mind.choices[0].why.map((quote) => quote.text), ['Я решила уйти, потому что устала.']);
});

test('a reason goes to the nearest choice only', () => {
  const mind = thinking([
    { day: '2022-04-01', kind: 'my note', text: 'Moved in with Leo: The flat near the park.' },
    { day: '2022-04-02', kind: 'Facebook post', text: 'Boxes everywhere. We wanted a home with room for both our desks.' },
    { day: '2022-04', kind: 'my note', text: 'Started pottery class' },
  ]);
  const why = new Map(mind.choices.map((choice) => [choice.text, choice.why.map((quote) => quote.text)]));
  assert.deepEqual(why.get('Moved in with Leo: The flat near the park.'), ['We wanted a home with room for both our desks.']);
  assert.deepEqual(why.get('Started pottery class'), []); // the reason for the move isn't the reason for the class
});

test('nothing from a time in care: no choice made then, no reason or value written then', async () => {
  const mind = thinking(await mira());
  const kran = mind.choices.find((choice) => choice.text === 'I left Studio Kran');
  assert.ok(kran);
  const year = kran.day.slice(0, 4);
  const mine = withMine({}, mineKey.care(year), 'yes');
  const held = outsideCare(mind, (day) => inCare(mine, day));
  const days = [...held.choices.flatMap((choice) => [choice, ...choice.why]), ...held.values].map((quote) => quote.day);
  assert.ok(days.length);
  assert.ok(days.every((day) => !day.startsWith(year)));
  assert.ok(held.left > 0);
  // no marks: all of it, and nothing said as held back
  const all = outsideCare(mind, () => false);
  assert.deepEqual({ choices: all.choices, values: all.values }, mind);
  assert.equal(all.left, 0);
});
