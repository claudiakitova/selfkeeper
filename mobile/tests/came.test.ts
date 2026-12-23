// What came in with a file, in one honest line (core/came.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { stretch, whatCame } from '../src/core/came.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { folderFiles } from './walk.ts';

const towns = new Towns('');
const text = (words: string) => () => new TextEncoder().encode(words);
const chat = (who: string, days: string[]) => ({ name: `WhatsApp Chat with ${who}.txt`, read: text(days.map((day) => `${day}, 10:00 - ${who}: Hello\n${day}, 10:01 - Mira: Hi\n`).join('')) });
const read = (...files: { name: string; read: () => Uint8Array }[]) => readFiles(files, ['Mira'], towns);
const months = (from: number, to: number) => Array.from({ length: (to - from + 1) * 12 }, (_, i) => `15/${(i % 12) + 1}/${from + Math.floor(i / 12)}`);

const anna = chat('Anna', months(2019, 2022));
const leo = chat('Leo', months(2020, 2021));

test('years of chats, with whom, and where to see them', async () => {
  const none = new FileLife();
  assert.deepEqual(whatCame(none, await read(anna, leo)), { line: 'In: 4 years of chats with 2 people.', see: { to: 'people' }, button: 'See them' });
  assert.deepEqual(whatCame(none, await read(leo)), { line: 'In: 2 years of chats with Leo.', see: { to: 'person', name: 'Leo' }, button: 'See Leo' });
});

test('only what this file added counts, not what was there', async () => {
  assert.equal(whatCame(await read(anna), await read(anna, leo)).line, 'In: 2 years of chats with Leo.');
});

test('a newer copy says only what is new in it, and a repeat never passes for news', async () => {
  const longer = { ...chat('Leo', [...months(2020, 2021), '15/1/2022', '15/2/2022']), name: 'new/WhatsApp Chat with Leo.txt' };
  assert.equal(whatCame(await read(leo), await read(leo, longer)).line, 'In: 2 months of chats with Leo.');
  const repeat = { ...leo, name: 'again/WhatsApp Chat with Leo.txt' };
  assert.equal(whatCame(await read(leo), await read(leo, repeat)).line, 'The file is in, but Selfkeeper found nothing new in it.');
  const [first, more] = [chat('Leo', ['15/1/2022']), { ...chat('Leo', ['15/1/2022', '16/1/2022']), name: 'new/WhatsApp Chat with Leo.txt' }];
  assert.equal(whatCame(await read(first), await read(first, more)).line, 'In: 1 month of chats with Leo.', 'more messages in a month I had');
  const books = { name: 'goodreads_library_export.csv', read: text('Title,Author,Date Read\nMomo,Michael Ende,2024/02/03\n') };
  assert.deepEqual(whatCame(await read(books), await read(books, { ...books, name: 'b/goodreads_library_export.csv' })), {
    line: 'The file is in, but Selfkeeper found nothing new in it.',
    see: null,
    button: null,
  });
  assert.equal(whatCame(await read(books), await read(books), true).line, 'The newer file is in. It has nothing new since the last one.');
});

test('a kind at a time, three at most, and a word for the rest', async () => {
  const events = { name: 'my_events.csv', read: text('date,title\n2020-01-05,Moved\n') };
  const books = { name: 'goodreads_library_export.csv', read: text('Title,Author,Date Read,Exclusive Shelf\nMomo,Michael Ende,2024/02/03,read\nLost,,,read\n') };
  const came = whatCame(new FileLife(), await read(books, events));
  assert.deepEqual(came, { line: 'In: 1 note of my own, 1 book I read and 1 title without a date.', see: { to: 'story' }, button: 'See my story' });
  const mira = await readFiles([...folderFiles(new URL('../../demo/exports', import.meta.url))].map(([name, bytes]) => ({ name, read: () => bytes })), [], towns);
  assert.match(whatCame(new FileLife(), mira).line, /^In: \d+ years of chats with \d+ people, .+, .+ and more\.$/);
});

test('how long: never more than there is, and no years where most of them are empty', () => {
  assert.equal(stretch(['2024-03'], 'chats'), '1 month of chats');
  assert.equal(stretch(months(2020, 2020).map((_, i) => `202${i < 6 ? 0 : 1}-${i < 6 ? '0' + (i + 1) : String(i - 5).padStart(2, '0')}`), 'music'), '18 months of music');
  assert.equal(stretch(Array.from({ length: 47 }, (_, i) => `${2019 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`), 'chats'), '3 years of chats');
  assert.equal(stretch(['2012-05', '2020-01'], 'chats'), 'chats from 2012 to 2020');
});
