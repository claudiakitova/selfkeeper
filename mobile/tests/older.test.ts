// What more years of chats must not break: an address from before a move, somebody else's illness, a present somebody else got.
// Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { latestReplies, REPLIES_KEPT, wasCut } from '../src/core/readers.ts';
import { squash } from '../src/core/text.ts';
import { similar, type Pair } from '../src/core/twin.ts';
import { each, lifeOf, small } from './small.ts';

const MOVED = { today: '2026-12-26', homes: [['Bergen', '2015-02-01', '2024-08-31'], ['Oslo', '2024-09-01', '']] as [string, string, string][] };
const wrote = (day: string): [string, string, string, string][] => [[day, 'Wanda Moss', 'where do I send the lamp?', 'my address is 14 Herring Lane, the blue door']];
test('an address I wrote before I moved isn’t my address now', async () => {
  await each(small({ ...MOVED, people: ['Wanda Moss'], replies: wrote('2019-03-03') }), [["What's my address?", /^\? Nothing here says my address since my last move\.$/u], ['какой у меня адрес', /^\? Адреса после последнего переезда здесь нет\.$/u]]);
  await each(small({ ...MOVED, people: ['Wanda Moss'], replies: wrote('2025-03-03') }), [["What's my address?", /14 Herring Lane/u]]);
});
test('a neighbor’s illness isn’t mine, and neither is a present they got', async () => {
  const life = small({
    today: '2026-12-26', people: ['Hugo Lind'],
    replies: [['2021-02-11', 'Hugo Lind', 'опять дома?', 'у парня с третьего этажа ковид подтвердили'], ['2022-08-14', 'Hugo Lind', 'барабан громкий, мне его вчера подарили', 'слышу']],
    notes: [['2023-05-06', 'I have covid', 'Soup and a harmonica.']],
  });
  await each(life, [['When did I have covid?', /^(?!.*2021).*2023/su], ['что мне подарил Хьюго', /^(?!.*барабан)/su]]);
});
test('sixty thousand replies are kept, in the order they came, and a draft in my voice looks at the newest', () => {
  const day = (n: number) => new Date(Date.UTC(2010, 0, 1) + n * 3600000 * 3).toISOString().slice(0, 10);
  const all = Array.from({ length: 61000 }, (_, n): [string, string, string, string] => [day(n), 'Wanda Moss', n < 15000 ? 'is the harbor frozen' : 'is the harbor open', n < 15000 ? `ice ${n}` : `boats ${n}`]);
  const kept = latestReplies(all);
  assert.equal(kept.length, REPLIES_KEPT);
  assert.equal(REPLIES_KEPT, 60000);
  assert.deepEqual([59999, 60000, 61000, 40000, 20000, 39999].map((n) => wasCut(n, REPLIES_KEPT)), [false, true, true, true, true, false], 'a file cut by an earlier Selfkeeper is known by its length');
  assert.equal(kept[0][3], 'ice 1000');
  const pairs: Pair[] = kept.map(([at, person, said, reply]) => ({ day: at, person, said, reply }));
  assert.ok(similar(pairs, 'is the harbor frozen').every(({ reply }) => reply.startsWith('boats')));
});
test('a line is cleaned as before: one space for any run of them, none at the ends', () => {
  for (const text of ['a b', ' a', 'a ', 'a  b', 'a\nb', '\ta\r\n\r\nb ', 'a\u00a0b', '', '   ', 'a\u2028b\u3000 c']) assert.equal(squash(text), text.split(/\s+/).filter(Boolean).join(' '), JSON.stringify(text));
});
test('lines stand by day, then by kind', () => {
  const at = lifeOf({ today: '2026-12-26', notes: [['2020-02-02', 'B', ''], ['2019-01-01', 'A', '']], diary: [['2020-02-02', 'The day with the owl.']], replies: [['2019-01-01', 'Wanda Moss', 'x', 'y']], people: ['Wanda Moss'] });
  const days = at.found.map(({ day }) => day);
  assert.deepEqual(days, [...days].sort());
});
