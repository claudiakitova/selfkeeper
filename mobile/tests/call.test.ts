import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { telLink } from '../src/core/call.ts';

test('a number I typed opens the dialer, and nothing else does', () => {
  assert.equal(telLink('+49 (30) 123-45-67'), 'tel:+49301234567');
  assert.equal(telLink(' 112 '), 'tel:112');
  for (const no of ['', null, undefined, 'Leo', '12', '*21*123#', '555 ext 4', '1234567890123456', '+']) assert.equal(telLink(no), null, String(no));
});

test('every screen opens through goTo, so a double tap opens it once', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/[\\/]go\.ts$/.test(f));
  assert.deepEqual(files.filter((f) => readFileSync(join('src', f), 'utf8').includes('router.push(')), []);
});
