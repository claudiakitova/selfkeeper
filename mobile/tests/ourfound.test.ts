// «Нашёл» and «нашла» are "found", and no form of «наш», "our", though they begin like one: "found a house" says nothing of our house, and "found
// my son at the lake" names nobody of ours. No rule in src/core may read them so.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const core = new URL('../src/core/', import.meta.url);

test('no rule reads "found" as "our"', () => {
  const wide = readdirSync(core).filter((name) => name.endsWith('.ts')).filter((name) => /наш\\{1,2}p\{L\}(?:\*|\+|\{\d,[3-9]\})/u.test(readFileSync(new URL(name, core), 'utf8')));
  assert.deepEqual(wide, []);
  const our = /^наш(?![её]?л)\p{L}*$/u;
  for (const word of ['наш', 'наша', 'наше', 'наши', 'нашу', 'нашей', 'нашего', 'нашему', 'нашем', 'нашим', 'нашими', 'наших']) assert.ok(our.test(word), word);
  for (const word of ['нашёл', 'нашел', 'нашла', 'нашли', 'нашло', 'нашёлся', 'нашлась', 'нашлись']) assert.ok(!our.test(word), word);
});
