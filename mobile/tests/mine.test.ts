// My own words, kept by key (src/core/mine.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { marked, mineKey, said, saidUnder, withMine, type Mine } from '../src/core/mine.ts';

test('my words are kept by key, trimmed, and removed when emptied', () => {
  let mine: Mine = {};
  mine = withMine(mine, mineKey.personIs('Grandpa'), '  my grandfather ');
  assert.equal(said(mine, mineKey.personIs('Grandpa')), 'my grandfather');
  assert.equal(said(mine, mineKey.personIs('Anna Berg')), null);
  assert.equal(marked(mine, mineKey.personGone('Grandpa')), false);
  mine = withMine(mine, mineKey.personGone('Grandpa'), 'March 2026');
  assert.equal(marked(mine, mineKey.personGone('Grandpa')), true);
  const before = mine;
  mine = withMine(mine, mineKey.personIs('Grandpa'), '   ');
  assert.equal(said(mine, mineKey.personIs('Grandpa')), null);
  assert.equal(said(before, mineKey.personIs('Grandpa')), 'my grandfather'); // the store given is never changed
});

test('a name from the data is never mistaken for something every object has', () => {
  const mine: Mine = {};
  assert.equal(said(mine, 'constructor'), null);
  assert.equal(said(mine, mineKey.personIs('__proto__')), null);
  assert.equal(marked(mine, 'toString'), false);
});

test('everything said under one kind comes back in the order kept', () => {
  let mine: Mine = {};
  mine = withMine(mine, mineKey.self('1'), 'If I feel lost, I ask Leo.');
  mine = withMine(mine, mineKey.answer('born'), 'In Brno');
  mine = withMine(mine, mineKey.self('2'), 'Pixel is fed twice a day.');
  assert.deepEqual(saidUnder(mine, 'self:'), [['1', 'If I feel lost, I ask Leo.'], ['2', 'Pixel is fed twice a day.']]);
});
