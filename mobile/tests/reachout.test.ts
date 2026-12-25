// A message to someone close, ready to send (src/core/reachout.ts). Run with npm test.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { danger } from '../src/core/danger.ts';
import { reachOut } from '../src/core/reachout.ts';

test('the ready message says the day is hard, asks for a word back, and frightens nobody', () => {
  for (const russian of [false, true]) {
    const { words, under, title } = reachOut(russian);
    assert.equal(danger(words), false);
    assert.match(words, /\?$/u);
    assert.equal(/[\u0400-\u04FF]/u.test(words + under + title), russian);
    assert.equal(/[\u2013\u2014]/u.test(words + under + title), false);
  }
});
