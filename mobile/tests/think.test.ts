// How I think on the phone against think.py on the computer (fixture demo-think.json): the same big choices, the same
// words about why, and the same sentences about what matters, from Irene's made-up life.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records, type Entry } from '../src/core/ask.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { mattering, notThisQuoteKey, outsideCare, quotesOut, thinking, withoutOut } from '../src/core/think.ts';
import { inCare } from '../src/core/chapters.ts';
import { mineKey, withMine } from '../src/core/mine.ts';
import { exportEntries, irene2025 } from './walk.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const want = JSON.parse(read('fixtures/demo-think.json').toString());
const photos = JSON.parse(read('fixtures/demo-photos.json').toString()).photos;

async function irene(): Promise<Entry[]> {
  const files = new FileLife();
  await readFiles(await exportEntries(await irene2025(), files.skipped), [], towns, files);
  return records(files, buildLife(photos, [], [], towns, files));
}

test('the same choices and the same words about them as the computer', async () => {
  const mind = thinking(await irene());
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
    { day: '2022-04-01', kind: 'my note', text: 'Moved in with Leo: The apartment near the park.' },
    { day: '2022-04-02', kind: 'Facebook post', text: 'Boxes everywhere. We wanted a home with room for both our desks.' },
    { day: '2022-04', kind: 'my note', text: 'Started pottery class' },
  ]);
  const why = new Map(mind.choices.map((choice) => [choice.text, choice.why.map((quote) => quote.text)]));
  assert.deepEqual(why.get('Moved in with Leo: The apartment near the park.'), ['We wanted a home with room for both our desks.']);
  assert.deepEqual(why.get('Started pottery class'), []); // the reason for the move isn't the reason for the class
});

test('nothing from a time in care: no choice made then, no reason or value written then', async () => {
  const mind = thinking(await irene());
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

test('a line I took out is gone from there, also as a reason, and comes back when I say so', async () => {
  const mind = thinking(await irene());
  const choice = mind.choices.find((one) => one.why.length > 0)!;
  const reason = choice.why[0];
  let mine = withMine({}, notThisQuoteKey(reason), 'yes');
  const left = withoutOut(mind, mine).choices.find((one) => one.text === choice.text)!;
  assert.deepEqual(left.why, choice.why.slice(1));
  assert.ok(!withoutOut(mind, mine).values.some((one) => one.day === reason.day && one.text === reason.text));
  mine = withMine(mine, notThisQuoteKey(choice), 'yes');
  assert.equal(withoutOut(mind, mine).choices.length, mind.choices.length - 1);
  assert.deepEqual(quotesOut(mine, mind).map(([, line]) => line), [choice.text, reason.text]);
  assert.ok(!JSON.stringify(mine).includes(reason.text), 'the line stays only where I wrote it');
  assert.match(quotesOut(mine)[0][1], /^A line of \w{3} /u, 'the note is gone');
  for (const [key] of quotesOut(mine)) mine = withMine(mine, key, null);
  assert.equal(withoutOut(mind, mine), mind);
});

test('a line is found by any of its words, in capitals, in Russian and at both ends of my lines', () => {
  const line = (day: string, text: string): Entry => ({ day, kind: 'diary', text });
  const mind = thinking([line('2024-01-01', 'I WANT a garden.'), line('2024-02-01', 'Rain. Rain again.'), line('2024-02-02', 'Я решила уйти. Потому что устала.'), line('2024-02-03', 'Мне важно быть дома.')]);
  assert.deepEqual(mind.values.map((one) => one.text), ['I WANT a garden.', 'Мне важно быть дома.']);
  assert.deepEqual(mind.choices.map((one) => one.day), ['2024-02-02']);
});

test('a step is a step in Russian too, as a noun or with "we" before it (test_think.py has the same)', () => {
  const titles = (text: string) => thinking([{ day: '2024-02-02', kind: 'my note', text }]).choices.map((one) => one.text);
  for (const line of ['Переезд в Тбилиси', 'Мы переехали в Белград', 'Взяли кошку Варежку: Серая', 'Завели собаку', 'Я уволилась', 'Поженились']) assert.deepEqual(titles(line), [line]);
  for (const line of ['Переезд: список коробок', 'Взяла такси', 'Завела будильник', 'Аня переехала в Берлин']) assert.deepEqual(titles(line), [], line);
});

test('a small thing is no big choice, whatever its first word is (test_think.py has the same)', () => {
  const chosen = (texts: string[]) => thinking(texts.map((text, i) => ({ day: `2020-01-${String(i + 10)}`, kind: 'my note', text }))).choices.length;
  assert.equal(chosen(['Moved a shelf: The flat looks bigger now.', 'Bought a kettle', 'Left my keys at home', 'Started reading War and Peace', 'Signed for the parcel', 'Купила новый чайник']), 0);
  const big = ['Moved in with Leo', 'Moved to Berlin', 'Moved the whole family to a new country', 'Bought a flat', 'Bought our first couch', 'Left the studio', 'Started at the bookshop', 'Купили квартиру'];
  assert.equal(chosen(big), big.length);
});

test('a job that was taken away is no choice of mine (test_think.py has the same)', () => {
  const entry = (day: string, kind: string, text: string): Entry => ({ day, kind, text });
  const titles = (...found: Entry[]) => thinking(found).choices.map((one) => one.text);
  for (const line of ['Lost my job.', 'We were laid off today', 'They closed the studio', 'Меня уволили', 'Мы попали под сокращение']) {
    assert.deepEqual(titles(entry('2026-10-02', 'my note', line), entry('2026-10', 'LinkedIn', 'Left Lumen Studio'), entry('2022-03', 'LinkedIn', 'Left Studio Kran')), ['I left Studio Kran'], line);
  }
  assert.deepEqual(titles(entry('2026-10-02', 'my note', 'Fired up the old oven, and closed the curtains'), entry('2026-10', 'LinkedIn', 'Left Lumen Studio')), ['I left Lumen Studio']);
});
