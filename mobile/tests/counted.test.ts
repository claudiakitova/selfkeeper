// The lists behind the numbers on My life so far have exactly as many as the numbers say.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { COUNTED, countedYears, isListed } from '../src/core/counted.ts';
import { count } from '../src/core/dates.ts';
import { lifeSoFar } from '../src/core/moments.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const { photos: all, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const notes = [{ id: 'mine', date: '2026-03-02', title: 'Bought a lamp', note: '' }, { id: 'year', date: '2024', title: 'Learned to swim', note: '' }];
const sampleLife = () => ({ life: buildLife(all, notes, [], new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8')), files), photos: new Map(all.map((photo) => [photo.id, photo])) });

test('each list has as many as its number says, the newest first', () => {
  const { life, photos } = sampleLife();
  const facts = lifeSoFar(life, photos)!.facts;
  for (const what of COUNTED) {
    const years = countedYears(life, what, {});
    assert.equal(years.reduce((sum, { n }) => sum + n, 0), life[what], what);
    assert.ok(facts.some((fact) => fact.startsWith(count(life[what], what.slice(0, -1)))), what);
    assert.deepEqual(years.map(({ year }) => year), years.map(({ year }) => year).sort().reverse());
    for (const { n, all, year } of years) {
      if (what === 'photos') continue;
      const list = all();
      assert.equal(list.length, n, `${what} ${year}`);
      assert.ok(list.every(({ words, under, to }) => words && under.includes(year) && /^\/(?:day|month|year|note)/.test(to)), `${what} ${year}`);
      assert.equal(new Set(list.map(({ id }) => id)).size, n);
    }
  }
  assert.ok(isListed('posts') && !isListed('chats') && !isListed(undefined));
});

test('of a time I handle with care only the day shows', () => {
  const { life } = sampleLife();
  const [year] = countedYears(life, 'posts', {});
  const [first] = year.all();
  const cared = countedYears(life, 'posts', { [`care:${first.to.slice(5, 12)}`]: 'yes' })[0].all();
  assert.equal(cared[0].words, 'From a time I handle with care');
  assert.equal(cared.length, year.n);
});
