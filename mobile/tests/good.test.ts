// Something good (src/core/good.ts), with the made-up life (Mira, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { allowed, GONE_WORDS, goodOrder, goodThings, warm, type Good } from '../src/core/good.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const photoMap = new Map(photos.map((p) => [p.id, p]));
const OWN = [
  { day: '2024-02-11', text: 'I want to make things, not just sell them.' },
  { day: '2023-05-02', text: 'We wanted a home with room for both our desks.' },
];
const goods = goodThings(life, files.replies, photoMap, OWN);
const words = (list: Good[]) => list.flatMap((g) => (g.kind === 'words' ? [`${g.person}: ${g.said}`] : []));

test('kind words, in English and Russian; not a "not", not a word that only starts the same', () => {
  for (const text of ['Proud of you, kid', 'Loved your story!', 'Love you, sweetheart', 'I miss you', 'Thanks for today', 'Горжусь тобой', 'Скучаю', 'Спасибо, родная']) {
    assert.ok(warm(text), text);
  }
  for (const text of ["I don't love it", 'Я не люблю такое', 'The glove is lost', 'Is the poster ready?', 'Did you get home safely?', 'huge news']) {
    assert.ok(!warm(text), text);
  }
});

test("Mira's kind words: each said once, the newest time, with who wrote it", () => {
  const found = words(goods);
  assert.ok(found.includes('Grandpa: Come visit soon'));
  assert.ok(found.includes('Grandpa: Love you, sweetheart'));
  assert.ok(found.includes('Sofia Lind: Loved your story!'));
  assert.ok(found.includes('Daniel Ross: Nice work on the layout'));
  assert.ok(!found.some((line) => line.includes('Movie tonight')));
  assert.equal(found.length, new Set(found).size);
  const visit = goods.find((g) => g.kind === 'words' && g.said === 'Come visit soon');
  const newest = files.replies.filter(([, person, said]) => person === 'Grandpa' && said === 'Come visit soon').map(([day]) => day).sort().pop();
  assert.equal(visit?.kind === 'words' && visit.day, newest);
});

test('one photo a month with its day and place, and my own lines that say what matters', () => {
  const months = new Set(photos.map((p) => p.day.slice(0, 7)));
  const shown = goods.filter((g) => g.kind === 'photo');
  assert.equal(shown.length, months.size);
  assert.ok(shown.every((g) => g.kind === 'photo' && g.day.length === 10 && g.place));
  assert.deepEqual(goods.filter((g) => g.kind === 'mine').map((g) => g.kind === 'mine' && g.text), ['I want to make things, not just sell them.']);
});

test('never from someone kept quiet or a time marked care; someone gone only where the screen asks for their words', () => {
  let mine: Mine = withMine({}, mineKey.personQuiet('Sofia Lind'), 'yes');
  mine = withMine(mine, mineKey.personGone('Grandpa'), 'March 2026');
  mine = withMine(mine, mineKey.care('2023'), 'yes');
  mine = withMine(mine, mineKey.care('2024-05'), 'yes');
  const order = goodOrder(goods, mine, '2026-12-13');
  assert.ok(!words(order).some((line) => line.startsWith('Sofia Lind')));
  // from Me and the hard-day page (GONE_WORDS): no words of someone who has died, with nothing saying so
  assert.equal(GONE_WORDS, false);
  assert.ok(!words(order).some((line) => line.startsWith('Grandpa')));
  assert.ok(words(goodOrder(goods, mine, '2026-12-13', true)).some((line) => line.startsWith('Grandpa')));
  assert.ok(order.every((g) => !g.day.startsWith('2023') && !g.day.startsWith('2024-05')));
  mine = withMine(mine, mineKey.personQuiet('Grandpa'), 'yes');
  assert.ok(!words(goodOrder(goods, mine, '2026-12-13', true)).some((line) => line.startsWith('Grandpa')));
  assert.equal(allowed({ kind: 'mine', key: 'm', text: 'x', day: '2025-01-02' }, mine), true);
  // a line of my own from a time in care stays there
  assert.equal(allowed({ kind: 'mine', key: 'm', text: 'x', day: '2023-06' }, mine), false);
  assert.ok(!goodOrder(goods, withMine({}, mineKey.care('2024'), 'yes'), '2026-12-13').some((g) => g.kind === 'mine'));
});

test('every good thing once, kinds in turn, nothing twice in a row, and another order another day', () => {
  const today = goodOrder(goods, {}, '2026-12-13');
  assert.equal(today.length, goods.length);
  assert.equal(new Set(today.map((g) => g.key)).size, today.length);
  assert.deepEqual(today.slice(0, 3).map((g) => g.kind), ['words', 'photo', 'mine']);
  for (let i = 1; i < today.length; i++) assert.notEqual(today[i].key, today[i - 1].key);
  assert.deepEqual(goodOrder(goods, {}, '2026-12-13').map((g) => g.key), today.map((g) => g.key)); // the same all day
  assert.notDeepEqual(goodOrder(goods, {}, '2026-12-14').map((g) => g.key), today.map((g) => g.key));
});

test('a life with nothing has nothing good to show, and says so instead of failing', () => {
  assert.deepEqual(goodThings(null, [], new Map()), []);
  assert.deepEqual(goodOrder([], {}, '2026-12-13'), []);
});
