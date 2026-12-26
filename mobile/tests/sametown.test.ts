// A home typed in my own spelling is the town my photos have, and a few holidays are no home.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife } from '../src/core/life.ts';
import { homes, Towns, type DaysByPlace } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { townAmong } from '../src/core/words.ts';

const towns = new Towns(gunzipSync(readFileSync(new URL('../assets/towns.tsv.gz', import.meta.url))).toString('utf8'));
const pad = (n: number) => String(n).padStart(2, '0');

/** Ten photos a month at home for four years, and one week in Lisbon each summer. */
function lifeIn(at: string, said: string): ReturnType<typeof buildLife> {
  const files = new FileLife();
  const days = new Map<string, number>();
  const lisbon = new Map<string, number>();
  for (let y = 2012; y < 2016; y++) for (let m = 1; m <= 12; m++) for (const d of [1, 9, 17, 25]) (m === 7 && d < 9 ? lisbon : days).set(`${y}-${pad(m)}-${pad(d)}`, 2);
  files.located = new Map([[at, days], ['Lisbon', lisbon]]);
  return buildLife([], [], said ? [{ id: 'a', place: said, from: '2012', until: '2015' }] : [], towns, files);
}

test('a home I type is the town my photos have, in any spelling', () => {
  for (const [at, said] of [
    ['Saint Petersburg', 'Питер'], ['Saint Petersburg', 'Санкт-Петербург'], ['Saint Petersburg', 'санкт петербург'], ['Saint Petersburg', 'СПб'], ['Saint Petersburg', 'St Petersburg'],
    ['Saint Petersburg', 'St. Petersburg'], ['Tbilisi', 'Тбилиси'], ['Belgrade', 'Белград'], ['Köln', 'Cologne'], ['Munich', 'München'], ['Kraków', 'krakow'], ['Kyiv', 'Kiev'], ['Zürich', 'Zurich'],
    ['New York City', 'NYC'], ['New York City', 'New York'], ['St. Louis', 'St Louis'], ['Berlin', 'Berlin, Germany'], ['Tver', 'деревня Заречье'],
  ]) {
    const life = lifeIn(at, said);
    assert.equal(life.trips.length, 4, `${said}: the four weeks in Lisbon`);
  }
  assert.equal(lifeIn('Saint Petersburg', 'Питер').homes.get('2014-05'), 'Saint Petersburg');
  assert.equal(lifeIn('New York City', 'New York').homes.get('2014-05'), 'New York', 'my own name for it, when it is known');
  assert.equal(lifeIn('Tver', 'деревня Заречье').homes.get('2014-05'), 'деревня Заречье');
});

test('another town is another town', () => {
  assert.equal(townAmong('Potsdam', ['Berlin', 'Lisbon']), undefined);
  assert.equal(townAmong('Георгий', ['Berlin']), undefined);
  assert.equal(townAmong('', ['Berlin']), undefined);
});

test('a few days of holidays are no home', () => {
  const byPlace: DaysByPlace = new Map([
    ['Lisbon', new Map([['2021-08-14', 3], ['2021-08-15', 2], ['2022-07-03', 1]])],
    ['Kyoto', new Map([['2025-04-05', 1], ['2025-04-06', 1]])],
  ]);
  assert.equal(homes(byPlace).size, 0);
  assert.deepEqual([...homes(byPlace, [{ place: 'Berlin', from: '2021', until: '2021-02' }]).values()], ['Berlin', 'Berlin']);
  byPlace.set('Berlin', new Map(['2021-01-02', '2021-03-02', '2021-05-02', '2021-10-01', '2022-08-01'].map((day) => [day, 1])));
  assert.equal(homes(byPlace).get('2021-05'), 'Berlin');
});
