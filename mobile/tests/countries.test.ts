// The countries I've been to are one number in Ask and on My life so far (src/core/countries.ts), with the made-up life.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { countriesOf, withHome } from '../src/core/countries.ts';
import type { Reply } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey } from '../src/core/mine.ts';
import { lifeSoFar } from '../src/core/moments.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const at = lifeToAsk({ life, files, notes: [], mine: {}, today: '2026-12-24', name: 'Irene Brooks', records: records(files, life, []), pairs: pairs(files) });
const say = async (question: string) => {
  const { reply } = await firstAnswer(question, at);
  return reply.kind === 'answer' ? reply.say : reply.kind;
};

test('Ask and My life so far count the same countries', async () => {
  assert.equal(lifeSoFar(life, new Map())?.countries.length, 5);
  assert.equal(await say('How many countries have I been to?'), 'I went to 4 countries on my trips: Poland, Portugal, Turkey and Japan. With home, in Germany, that makes 5.');
  assert.equal(await say('Сколько стран я посетила?'), 'В моих поездках 4 страны: Польша, Португалия, Турция и Япония. Вместе с домом (Германия) их 5.');
  assert.equal(await say('How many countries did I visit in 2025?'), 'I went to 1 country on my trips in 2025: Japan.', 'one year is only its trips');
});

test('a trip that was none still leaves its country on my list, and both numbers are the list', async () => {
  const trip = life.trips.find((one) => one.countries.includes('Turkey'))!;
  const mine = { [mineKey.notSo('trip', trip.start)]: 'Istanbul' };
  const less = buildLife(photos, [], [], towns, files, { homes: [], trips: life.trips.filter((one) => one.countries.includes('Turkey')).map((one) => one.start) });
  assert.ok(!less.trips.some((one) => one.countries.includes('Turkey')));
  assert.deepEqual([...countriesOf(less, mine).all].sort(), ['Germany', 'Japan', 'Poland', 'Portugal', 'Turkey']);
  assert.equal(lifeSoFar(less, new Map(), mine)?.countries.length, 5);
});

test('home is added once, and only when the count is exact', () => {
  const answer = (text: string): Reply => ({ kind: 'answer', say: text, from: 'counted', lines: [], rest: [] });
  const said = (text: string, home: string[], trips: string[]) => {
    const reply = withHome(answer(text), () => ({ home, trips, all: [...new Set([...home, ...trips])] }));
    return reply.kind === 'answer' ? reply.say.slice(text.length) : null;
  };
  const two = 'I went to 2 countries on my trips: Poland and Germany.';
  assert.equal(said(two, ['Germany'], ['Poland', 'Germany']), '', 'I went around my own country too');
  assert.equal(said(two, ['Norway', 'Germany', 'Spain'], ['Poland', 'Germany']), ' With my homes, in Norway and Spain, that makes 4.');
  assert.equal(said(two, [], ['Poland', 'Germany']), '');
  assert.equal(said('I went to at least 2 countries on my trips: Poland and Germany.', ['Spain'], ['Poland', 'Germany']), '');
  assert.equal(said(two, ['Spain'], ['Poland', 'Germany', 'Japan']), '', 'a trip Ask left out: no count that does not add up');
  const none = countriesOf({ homes: new Map(), trips: [], towns: [], countryOf: () => '' });
  assert.deepEqual([none.home, none.trips, none.all, none.towns?.()], [[], [], [], []]);
});
