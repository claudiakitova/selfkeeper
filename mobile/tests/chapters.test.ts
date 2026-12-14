// The chapters of My story in my own words: a name and a few lines kept under a chapter's first month, found again when
// the chapter grows. Mira's life (one home, Berlin) and made-up lives.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { chapterAt, chapterKey, chapterKeys, chapterWords, storyBook, turned } from '../src/core/chapters.ts';
import { buildLife, type Home, type Note } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);

const note = (date: string, title: string, note = ''): Note => ({ id: `${date}:${title}`, date, title, note });

test("Mira's Berlin is one chapter, named under its first month", () => {
  const book = storyBook(life, '2026-12-13');
  assert.equal(book.chapters.length, 1);
  const [berlin] = book.chapters;
  assert.equal(berlin.from, '2019-01');
  assert.equal(book.ofYear.get('2021'), berlin);
  let mine: Mine = {};
  assert.deepEqual(chapterWords(berlin, mine, chapterKeys(mine)), { key: '2019-01', name: null, text: null });
  mine = withMine(mine, mineKey.chapterName('2019-01'), 'Berlin, the bookshop years');
  mine = withMine(mine, mineKey.chapterText('2019-01'), 'I came with one suitcase and stayed for Leo.');
  const words = chapterWords(berlin, mine, chapterKeys(mine));
  assert.equal(words.name, 'Berlin, the bookshop years');
  assert.equal(words.text, 'I came with one suitcase and stayed for Leo.');
});

test('a name stays with its chapter when older or newer data moves its first and last month', () => {
  const mine = withMine({}, mineKey.chapterName('2019-01'), 'The bookshop years');
  const keys = chapterKeys(mine);
  // a photo from the autumn before moves the chapter's start; a new month moves its end
  const grown = { from: '2018-10', until: '2026-02' };
  assert.equal(chapterKey(grown, keys), '2019-01');
  assert.equal(chapterWords(grown, mine, keys).name, 'The bookshop years');
  // a chapter that doesn't hold the month I named isn't given the name
  assert.equal(chapterWords({ from: '2026-03', until: '2026-12' }, mine, keys).name, null);
  // split by a new home in the middle: the part that holds the month keeps it
  assert.equal(chapterWords({ from: '2019-01', until: '2021-05' }, mine, keys).name, 'The bookshop years');
  assert.equal(chapterWords({ from: '2021-06', until: '2025-08' }, mine, keys).name, null);
});

test('only keys with words count, and a year key is read as its January', () => {
  const mine: Mine = { 'chapter:1982:name': 'Brno', 'chapter:2019-01:text': '  ', 'person:Leo Hart:is': 'Leo', 'chapter:x:name': 'no' };
  assert.deepEqual(chapterKeys(mine), ['1982']);
  assert.equal(chapterKey({ from: '1982-01', until: '2011-12' }, chapterKeys(mine)), '1982');
  assert.equal(chapterAt([{ from: '1982-01', until: '2011-12' }], '1990')?.from, '1982-01');
  assert.equal(chapterAt([{ from: '1982-01', until: '2011-12' }], '2012-01'), undefined);
});

test('a childhood I named as home is one chapter from its first month, even with only a few notes', () => {
  const homes: Home[] = [
    { id: 'a', place: 'Prague', from: '1982-01', until: '2011-12' },
    { id: 'b', place: 'Berlin', from: '2012-01', until: '' },
  ];
  const notes = [note('1982', 'I was born in Prague'), note('1983', 'My parents divorced'), note('1985', 'I started learning English at three')];
  const lived = buildLife(photos, notes, homes, towns, files);
  const book = storyBook(lived, '2026-12-13');
  const first = book.chapters[0];
  assert.equal(first.place, 'Prague');
  assert.equal(first.from, '1982-01');
  assert.deepEqual(first.years, ['1982', '1983', '1985']);
  // newest first turns chapters and years around, and leaves the book as it was
  const back = turned(book.chapters);
  assert.equal(back[back.length - 1].years[0], '1985');
  assert.equal(book.chapters[0].years[0], '1982');
});
