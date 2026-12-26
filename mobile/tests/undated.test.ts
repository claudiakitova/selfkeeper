// The shows and books no one knows the date of: read, kept, listed, and found by a question.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { keptKinds } from '../src/core/me.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, goodreads, lifeFromJson, lifeToJson, mergeSnapshot, readFiles } from '../src/core/readers.ts';
import { mineKey } from '../src/core/mine.ts';
import { dontKnow, findUndated, namedUndated, NOT_KNOWN, undatedFor, undatedItems, undatedLine } from '../src/core/undated.ts';

const CSV = 'Title,Author,Date Read,Exclusive Shelf\nKitchen,Banana Yoshimoto,2025/04/16,read\nMomo,Michael Ende,,read\nLater,Someone,,to-read\n';
const snapshot = () => ({
  lifekeeper: 'snapshot',
  version: 1,
  undated_shows: [['Friends', 236], ['The Office', 202], ['Lost', 121], ['Santa Barbara', 50], ['Mad Men', 52], ['The Big Bang Theory', 209], ['1984', 1]],
  undated_books: [['Momo', 'Michael Ende'], ['The Little Prince', 'Antoine de Saint-Exupéry'], ['1984', 'George Orwell']],
  read: [['shows watched without a date', 7], ['books read without a date', 3]],
});
function life(): FileLife {
  const files = new FileLife();
  mergeSnapshot(files, snapshot() as never);
  return files;
}
const named = (question: string) => namedUndated(life(), question).map((item) => `${item.kind} ${item.title}`);

test('a read book without a day is kept apart, and an unread one is left out', () => {
  const files = new FileLife();
  goodreads(files, CSV);
  goodreads(files, CSV.replace('Kitchen', 'Other')); // the same export added again
  assert.deepEqual(files.undatedBooks, [['Momo', 'Michael Ende']]);
  assert.equal(files.read.get('books read without a date'), 1);
});

test('a snapshot and a download with the same title count it once, and keeping it loses nothing', () => {
  const files = new FileLife();
  goodreads(files, CSV);
  mergeSnapshot(files, snapshot() as never);
  mergeSnapshot(files, snapshot() as never);
  assert.equal(files.undatedBooks.length, 3);
  assert.equal(files.read.get('books read without a date'), 3);
  assert.equal(files.read.get('shows watched without a date'), 7);
  assert.equal(files.undatedShows.get('Friends'), 236, 'the same episodes, not twice as many');
  const kept = lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(files))));
  assert.deepEqual([...kept.undatedShows], [...files.undatedShows]);
  assert.deepEqual(kept.undatedBooks, files.undatedBooks);
  assert.equal(undatedLine(lifeFromJson({})), '', 'a life kept before this has none');
});

test('they belong to no month', () => {
  const built = buildLife([], [], [], new Towns(''), life());
  assert.equal(built.months.size, 0);
  assert.equal(built.years.length, 0);
  assert.ok(keptKinds(built).some((kind) => kind.line === '7 shows watched, date unknown'));
});

test('the list: shows with the most episodes first, then books by title, found by title or author', () => {
  const items = undatedItems(life());
  assert.deepEqual(items.slice(0, 2).map((item) => [item.title, item.detail]), [['Friends', '236 episodes'], ['The Big Bang Theory', '209 episodes']]);
  assert.equal(items.find((item) => item.title === '1984')?.detail, '1 episode');
  assert.equal(undatedLine(life()), '7 shows and 3 books');
  assert.deepEqual(findUndated(items, 'ende').map((item) => item.title), ['Momo']);
  assert.deepEqual(findUndated(items, 'office').map((item) => item.title), ['The Office']);
});

test('one I don’t remember leaves the count on My story and stays on its page', () => {
  const mine = { [mineKey.when('book', 'Momo')]: NOT_KNOWN, [mineKey.when('show', 'Friends')]: NOT_KNOWN };
  assert.equal(undatedLine(life(), mine), '6 shows and 2 books');
  const items = undatedItems(life(), mine);
  assert.deepEqual(items.filter((item) => dontKnow(mine, item)).map((item) => item.title).sort(), ['Friends', 'Momo']);
  assert.ok(!dontKnow({}, { kind: 'book', title: 'Momo' }));
});

test('a question that names a title finds it', () => {
  assert.deepEqual(named('Did I watch Lost?'), ['show Lost']);
  assert.deepEqual(named('when did i watch friends'), ['show Friends']);
  assert.deepEqual(named('Santa Barbara'), ['show Santa Barbara']);
  assert.deepEqual(named('the big bang theory'), ['show The Big Bang Theory']);
  assert.deepEqual(named('Have I seen The Office?'), ['show The Office']);
  assert.deepEqual(named('Did I read The Little Prince or Momo?'), ['book Momo', 'book The Little Prince']);
  assert.deepEqual(named('Did I read 1984?'), ['book 1984']);
  assert.deepEqual(named('Смотрела ли я Friends?'), ['show Friends']);
});

test('everyday words are not titles', () => {
  for (const question of ['When did I see my friends?', 'Who are my friends?', 'I lost my keys, when?', 'What did I read in 1984?', 'Did I like the office?', 'why was I mad, men or work?'])
    assert.deepEqual(named(question), [], question);
});

test('a title that is also an everyday word waits to be named', () => {
  const files = new FileLife();
  mergeSnapshot(files, {
    lifekeeper: 'snapshot',
    version: 1,
    undated_shows: [['Friends', 9], ['Home', 9], ['May', 9], ['24', 9], ['1984', 9], ['It', 9], ['You', 9], ['Leo', 9], ['Us', 9], ['The Good Place', 9], ['Lost', 9]],
    undated_books: [['It', 'Stephen King'], ['May', ''], ['Love', 'Toni Morrison'], ['On the Road', 'Jack Kerouac'], ['Winter', 'Ali Smith']],
  } as never);
  const of = (question: string) => namedUndated(files, question).map((item) => item.title);
  for (const question of [
    'what did I watch in May 2024', 'What did I watch May 2024?', 'what did I read last May', 'what did I watch with friends', 'What did I watch with Friends?', 'what did I watch at home',
    'did I read it', 'when did I read it', 'what did I watch on Jan 24', 'what did I read in May 1984', 'what did I read in winter', 'which book did I read about love',
    'when did I last see Leo', 'did you tell us what I watched', 'is Lisbon a good place', 'did I put it on the road', 'was I on the road in 2019', 'I lost my phone, what was I watching', 'did I watch it at home with friends',
  ])
    assert.deepEqual(of(question), [], question);
  assert.deepEqual(of('Did I read It?'), ['It']);
  assert.deepEqual(of('did I watch home'), ['Home']);
  assert.deepEqual(of('What year did I watch Lost?'), ['Lost']);
  assert.deepEqual(of('Did I read On the Road?'), ['On the Road']);
  assert.deepEqual(of('did I watch the good place'), ['The Good Place']);
  assert.deepEqual(of('May'), ['May', 'May']); // the whole question: the show and the book
  assert.deepEqual(undatedFor(files, 'what books by Toni Morrison have I read'), [], 'a count of all books is not of hers');
});

test('a book one file has a day for is not undated because another file has none, whatever order they come in', async () => {
  const bytes = (words: string) => () => new TextEncoder().encode(words);
  const dated = { name: 'a/goodreads_library_export.csv', read: bytes(CSV.replace('Momo,Michael Ende,,read', 'Momo,Michael Ende,2024/02/03,read')) };
  const undated = { name: 'b/goodreads_library_export.csv', read: bytes(CSV) };
  const computer = { name: 'my-life.selfkeeper.json', read: bytes(JSON.stringify(snapshot())) };
  for (const files of [[dated, undated], [undated, dated]]) {
    const read = await readFiles(files, [], new Towns(''));
    assert.deepEqual(read.undatedBooks, []);
    assert.equal(read.read.get('books read without a date'), undefined);
  }
  for (const files of [[dated, computer], [computer, dated], [undated, computer, dated], [computer, undated, dated]]) {
    const read = await readFiles(files, [], new Towns(''));
    assert.deepEqual(read.undatedBooks.map(([title]) => title), ['The Little Prince', '1984']);
    assert.equal(read.read.get('books read without a date'), 2);
  }
});

test('what Ask adds: the title, or how many more there are when no time is named', () => {
  assert.deepEqual(undatedFor(life(), 'Did I watch Lost?'), [{ kind: 'show', title: 'Lost', detail: 'I watched 121 episodes with no date', find: 'Lost' }]);
  assert.deepEqual(undatedFor(life(), 'What shows have I watched?').map((one) => one.title), ['7 shows I watched']);
  assert.deepEqual(undatedFor(life(), 'How many books did I read?').map((one) => one.title), ['3 more books I read']);
  assert.deepEqual(undatedFor(life(), 'How many books did I read in 2023?'), []);
  assert.deepEqual(undatedFor(life(), 'Show me my photos'), []);
  assert.deepEqual(undatedFor(life(), 'Какие сериалы я смотрела?', true).map((one) => one.title), ['Ещё сериалов без даты: 7']);
  assert.deepEqual(undatedFor(new FileLife(), 'What shows have I watched?'), []);
});
