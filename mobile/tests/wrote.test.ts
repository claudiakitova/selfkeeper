// Everything I wrote on one page: each thing once, with its date, and gone for good when I remove it. What I dread stays closed there too,
// and a search never opens it.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey, saidUnder, withMine, type Mine } from '../src/core/mine.ts';
import { askKey, askLife } from '../src/core/questions.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleMine } from '../src/core/sample.ts';
import { findWrote, PARTS, rowWords, wroteHere, type Own } from '../src/core/wrote.ts';

const TODAY = '2026-12-26';
const files = new FileLife();
files.undatedBooks.push(['The Hobbit', 'J. R. R. Tolkien']);
const MINE: Mine = {
  [mineKey.day('2026-12-20')]: 'Snow, and soup on the stove.',
  [mineKey.answer('born')]: 'Bristol',
  [askKey.home('born')]: 'h1',
  [mineKey.self('a')]: 'Call Anna first.',
  [mineKey.personIs('Leo Hart')]: 'my boyfriend',
  [mineKey.personPhone('Leo Hart')]: '+1 555 0100',
  [mineKey.personGone('Grandma')]: '2019-03',
  [mineKey.about('work')]: 'I draw posters.',
  [mineKey.part('town', 'Sopot', 'add')]: 'yes',
  [mineKey.part('town', 'Sopot', 'on')]: '1994',
  [mineKey.part('town', 'Kyiv', 'off')]: 'yes',
  [mineKey.chapterName('2019-03')]: 'The bookshop years',
  [mineKey.care('2021')]: 'The year Dad died.',
  [mineKey.care('2017')]: 'yes',
  [mineKey.part('dread', 'd1', 'text')]: 'The exam will go wrong',
  [mineKey.part('dread', 'd1', 'on')]: '2026-12-24',
  [mineKey.part('dread', 'd1', 'day')]: '2027-01-04',
  [mineKey.part('dread', 'd1', 'opens')]: '2027-01-05',
  [mineKey.part('wish', 'w1', 'text')]: 'Learn the cello',
  [mineKey.part('wish', 'w1', 'on')]: '2022-01-10',
  [mineKey.part('wish', 'w1', 'step')]: 'Rent one',
  [mineKey.part('chore', 'c1', 'text')]: 'Renew my passport',
  [mineKey.part('chore', 'r1', 'text')]: 'From my phone',
  [mineKey.part('chore', 'r1', 'from')]: 'reminders',
  [mineKey.part('story', 's1', 'name')]: 'How we met',
  [mineKey.part('move', 'm1', 'said')]: 'unsure',
  [mineKey.part('move', 'me', 'born')]: '1990',
  [mineKey.when('book', 'The Hobbit')]: '2004|On the train',
  'up:not:memory:2020-01-01': 'yes',
};
const notes = [
  { id: 'n1', date: '2026-05-04', title: 'Trip to Porto', note: 'With a map' },
  { id: 'n2', date: '2021-06', title: 'The funeral', note: '' },
  { id: 'n3', date: '2020-01-01', title: 'Taken out', note: '', removed: true },
];
const homes = [{ id: 'h1', place: 'Bristol', from: '1990', until: '2007' }, { id: 'h2', place: 'Berlin', from: '2019-01', until: '' }];
const wrote = (mine = MINE) => wroteHere({ mine, notes, homes, files, asks: askLife(null, notes), today: TODAY });
const words = (all: Own[]) => all.map((own) => `${own.part}: ${rowWords(own, MINE)} / ${own.under}`);

test('each thing once, part by part, with when it was', () => {
  assert.deepEqual(words(wrote()), [
    'notes: Trip to Porto / May 4, 2026',
    'notes: From a time I handle with care / Jun 2021',
    'days: Snow, and soup on the stove. / Dec 20, 2026',
    'answers: Bristol / Where was I born?',
    'self: Call Anna first. / ',
    'people: my boyfriend / Who Leo Hart is to me',
    'people: +1 555 0100 / Leo Hart, phone',
    'people: Grandma, Mar 2019 / I said they passed away',
    'about: I draw posters. / ',
    'homes: Berlin / Since Jan 2019',
    'places: Sopot / I added it, there in 1994',
    'times: A time I handle with care / 2021, with care',
    'times: The bookshop years / My name for the time from Mar 2019',
    "dread: Something I'm worried about / Closed until Jan 5, 2027",
    'wish: Learn the cello / I wrote it on Jan 10, 2022',
    'chore: Renew my passport / ',
    'story: How we met / ',
    'move: I don’t know / ',
    'when: The Hobbit / I read it: 2004',
  ]);
  assert.equal(new Set(wrote().map(({ id }) => id)).size, wrote().length);
});

test('what I remove is gone with all its parts, and nothing else goes with it', () => {
  for (const own of wrote().filter(({ gone }) => gone.length)) {
    const mine = own.gone.reduce((now, [key, value]) => withMine(now, key, value), MINE);
    const left = wrote(mine).map(({ id }) => id);
    assert.deepEqual(left, wrote().map(({ id }) => id).filter((id) => id !== own.id), own.id);
    if (own.part === 'wish') assert.deepEqual(saidUnder(mine, 'wish:'), []);
    // the time stays one I handle with care
    if (own.id.includes('care:')) assert.equal(mine[mineKey.care('2021')], 'yes');
  }
});

test('put right in place under its own key, or on a form of its own', () => {
  for (const own of wrote()) {
    if (own.key) assert.equal(MINE[own.key], own.words, own.id);
    else assert.ok(own.note || own.home || own.told || own.page, own.id);
    assert.ok(own.gone.length || own.note || own.home || own.told || own.part === 'people', own.id);
  }
});

test('a search looks in my words, in what stands under them and in the title of their part', () => {
  const found = (query: string) => findWrote(wrote(), query).map(({ part, words: one }) => `${part}: ${one}`);
  assert.deepEqual(found('porto'), ['notes: Trip to Porto']);
  assert.deepEqual(found('MAP trip'), ['notes: Trip to Porto']);
  assert.deepEqual(found('rent'), ['wish: Learn the cello']);
  assert.deepEqual(found('leo phone'), ['people: +1 555 0100']);
  assert.deepEqual(found('stories'), ['story: How we met']);
  assert.deepEqual(found('2026-05'), ['notes: Trip to Porto']);
  assert.deepEqual(found('nothing like it'), []);
  assert.equal(findWrote(wrote(), '  ').length, wrote().length);
  // closed: neither found by its words nor shown by a search for its date
  assert.deepEqual(found('exam'), []);
  assert.ok(findWrote(wrote(), 'closed until').every((own) => rowWords(own, MINE) === "Something I'm worried about"));
});

test('words that may mean danger say nothing on their row', () => {
  const mine = { [mineKey.day('2024-02-02')]: 'I want to die' };
  const [own] = wroteHere({ mine, notes: [], homes: [], files, asks: askLife(null, []), today: TODAY });
  assert.equal(rowWords(own, mine), 'Something hard I wrote');
});

test('the made-up Irene has some of most parts', () => {
  const mine = sampleMine(TODAY);
  const parts = new Set(wroteHere({ mine, notes: [], homes: [], files, asks: askLife(null, []), today: TODAY }).map(({ part }) => part));
  assert.ok(['dread', 'wish', 'chore', 'story', 'move'].every((part) => parts.has(part as Own['part'])));
  assert.ok([...parts].every((part) => PARTS.includes(part)));
});

test('a line I corrected whose service I took out is not said again: its day stays, and I can take my word away', () => {
  const key = mineKey.fix('Keep note', '2026-03-02', 'Paint for the kitchen: green');
  const mine: Mine = { [key]: '|Paint for the kitchen: blue' };
  const without = new FileLife();
  without.lostFixes.add(key);
  const row = (of: FileLife) => wroteHere({ mine, notes: [], homes: [], files: of, asks: askLife(null, []), today: TODAY }).find(({ part }) => part === 'fix') as Own;
  assert.equal(rowWords(row(new FileLife()), mine), 'Paint for the kitchen: blue');
  const gone = row(without);
  assert.deepEqual([rowWords(gone, mine), gone.under, gone.page, gone.back ?? null, gone.gone], ['A line I corrected', 'Mar 2, 2026. No file has it anymore', null, null, [[key, null]]]);
  assert.deepEqual(findWrote([gone], 'kitchen'), []);
});
