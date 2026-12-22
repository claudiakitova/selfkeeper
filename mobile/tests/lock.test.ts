import assert from 'node:assert/strict';
import { test } from 'node:test';

import { asksAgain, AWAY } from '../src/core/lock.ts';

test('the lock asks again after a minute away, not after a glance at the share sheet', () => {
  assert.equal(asksAgain(null, 5), false, 'I never left');
  assert.equal(asksAgain(1000, 1000 + AWAY - 1), false);
  assert.equal(asksAgain(1000, 1000 + AWAY), true);
  assert.equal(asksAgain(1000, 500), true, 'the clock was set back');
});
