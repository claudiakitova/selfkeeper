// My list of countries and towns, put right by me (src/core/been.ts), with the made-up life.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { addBeen, before, changeLand, changeTown, landsOn, listChanged, myCountries, offTheList, partTowns, takeLandOff, takeTownOff, townsOf, type BeenForm, type Writes, type Wrong } from '../src/core/been.ts';
import { townsOutOfCare, tripsOutOfCare } from '../src/core/chapters.ts';
import { buildLife, homeRuns } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { lifeSoFar } from '../src/core/moments.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { countriesBeen, sooner } from '../src/core/story.ts';
import { pairs } from '../src/core/twin.ts';
import { typedFile } from '../src/core/typed.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const runs = homeRuns(life.homes);
const TODAY = '2026-12-25';
const FORM: BeenForm = { country: '', town: '', year: '', month: '' };

const list = (mine: Mine) => myCountries(life, runs, mine);
const names = (mine: Mine) => list(mine).map(({ country }) => country);
const of = (mine: Mine, country: string) => list(mine).find((one) => one.country === country);
const put = (mine: Mine, writes: Writes) => writes.reduce((now, [key, words]) => withMine(now, key, words), mine);
const fine = (said: { writes: Writes; country: string } | Wrong) => {
  assert.ok(!('problem' in said), JSON.stringify(said));
  return said as { writes: Writes; country: string };
};
const add = (mine: Mine, form: Partial<BeenForm>) => put(mine, fine(addBeen({ ...FORM, ...form }, list(mine), life, mine, TODAY)).writes);
const wrong = (mine: Mine, form: Partial<BeenForm>) => {
  const said = addBeen({ ...FORM, ...form }, list(mine), life, mine, TODAY);
  return 'problem' in said ? said : null;
};
const town = (mine: Mine, country: string, name: string) => {
  const one = townsOf(of(mine, country)!, life, runs, mine).find((each) => each.town === name);
  assert.ok(one, `${name} in ${country}`);
  return one;
};
const say = async (question: string, mine: Mine) => {
  const { reply } = await firstAnswer(question, lifeToAsk({ life, files, notes: [], mine, today: TODAY, name: 'Irene Brooks', records: records(files, life, []), pairs: pairs(files) }));
  return reply.kind === 'answer' ? reply.say : reply.kind;
};

test('nothing changes until I change something', () => {
  assert.equal(listChanged({}), false);
  assert.deepEqual(list({}), countriesBeen(life, runs, life.countryOf));
  assert.deepEqual(names({}).toSorted(), ['Germany', 'Japan', 'Poland', 'Portugal', 'Turkey']);
});

test('a country I take off goes from the list, My life so far and Ask, and comes back', async () => {
  const mine = put({}, takeLandOff('Turkey', true));
  assert.ok(!names(mine).includes('Turkey'));
  assert.deepEqual(offTheList(life, mine).lands, ['Turkey']);
  assert.equal(lifeSoFar(life, new Map(), {}, mine)?.countries.length, 4);
  const said = await say('How many countries have I been to?', mine);
  assert.match(said, /^I've been to 4 countries: /);
  assert.ok(!said.includes('Turkey'), said);
  assert.match(await say('Сколько стран я посетила?', mine), /^В моём списке 4 страны: /);
  // the trip itself is as it was
  assert.match(await say('When was I in Turkey?', mine), /Turkey|Istanbul|Antalya|Izmir/);
  const back = put(mine, takeLandOff('Turkey', false));
  assert.deepEqual(back, {});
  assert.deepEqual(list(back), list({}));
});

test('a town I take off goes, and its country with it when it was the only one', () => {
  const before_ = of({}, 'Japan')!;
  let mine = put({}, takeTownOff(town({}, 'Japan', before_.towns[0]).names, true));
  assert.ok(!of(mine, 'Japan')?.towns.includes(before_.towns[0]));
  for (const name of before_.towns.slice(1)) mine = put(mine, takeTownOff(town(mine, 'Japan', name).names, true));
  assert.equal(of(mine, 'Japan'), undefined);
  assert.deepEqual(offTheList(life, mine).towns.map((one) => one.country), before_.towns.map(() => 'Japan'));
  for (const { town: name } of offTheList(life, mine).towns) mine = put(mine, takeTownOff([name], false));
  assert.deepEqual(mine, {});
});

test('a country I add: alone, with a town, with a year, by any name it has', async () => {
  let mine = add({}, { country: ' france ' });
  assert.deepEqual(of(mine, 'France'), { country: 'France', towns: [], first: '', trips: 0, homes: [] });
  assert.equal(landsOn(life, mine).length, 6);
  assert.match(await say('How many countries have I been to?', mine), /^I've been to 6 countries: .*France/);
  mine = add(mine, { country: 'Франция', town: 'lyon', year: '2009' });
  assert.deepEqual(of(mine, 'France'), { country: 'France', towns: ['Lyon'], first: '2009', trips: 0, homes: [] });
  assert.equal(names(mine)[0], 'France', 'the first one I went to');
  mine = add(mine, { country: 'USA', town: 'Boston', year: '2015', month: '6' });
  assert.equal(of(mine, 'United States')?.first, '2015-06');
  // what I typed is in my own file too
  const file = typedFile({ mine, notes: [], homes: [] }, [], null, TODAY);
  assert.match(file, /Countries and towns I added/);
  assert.match(file, /Boston, United States/);
});

test('what is there already, or makes no sense, is said and not written', () => {
  assert.deepEqual(wrong({}, {}), { at: 'country', problem: 'Write the country.' });
  assert.equal(wrong({}, { country: 'japan' })?.at, 'country');
  const [one] = of({}, 'Japan')!.towns;
  assert.equal(wrong({}, { country: 'Japan', town: one.toUpperCase() })?.problem, `${one} is on my list already.`);
  assert.equal(wrong({}, { country: 'France', town: one })?.problem, `${one} is on my list already, in Japan.`);
  assert.equal(wrong({}, { country: 'France', year: '2030' })?.at, 'year');
  assert.equal(wrong({}, { country: 'France', year: '20' })?.at, 'year');
  assert.equal(wrong({}, { country: 'France', month: '3' })?.at, 'year');
});

test('one taken off comes back when I add it again', () => {
  const [one] = of({}, 'Japan')!.towns;
  const mine = add(put({}, takeTownOff([one], true)), { country: 'Japan', town: one });
  assert.ok(of(mine, 'Japan')?.towns.includes(one));
  assert.ok(names(add(put({}, takeLandOff('Turkey', true)), { country: 'turkey' })).includes('Turkey'));
});

test('another name for a town, and two names that are one town', () => {
  const { country: land, towns: [a, b] } = list({}).toSorted((x, y) => y.towns.length - x.towns.length)[0];
  assert.ok(b, 'a country with two towns');
  let mine = put({}, fine(changeTown(town({}, land, a), { town: 'Old Harbor', country: land }, list({}))).writes);
  assert.ok(of(mine, land)?.towns.includes('Old Harbor') && !of(mine, land)?.towns.includes(a));
  assert.equal(of(mine, land)?.trips, of({}, land)?.trips);
  assert.equal(of(mine, land)?.first, of({}, land)?.first);
  // back to its own name
  mine = put(mine, fine(changeTown(town(mine, land, 'Old Harbor'), { town: a, country: land }, list(mine))).writes);
  assert.deepEqual(of(mine, land)?.towns, of({}, land)?.towns);
  // one town under the other's name, and apart again
  mine = put(mine, fine(changeTown(town(mine, land, a), { town: b.toLowerCase(), country: land }, list(mine))).writes);
  const both = town(mine, land, b);
  assert.deepEqual(both.names.toSorted(), [a, b].toSorted());
  assert.equal(of(mine, land)?.towns.length, of({}, land)!.towns.length - 1);
  assert.deepEqual(of(put(mine, partTowns(both)), land)?.towns, of({}, land)?.towns);
});

test('a town moves to another country, and a whole country gets another name', () => {
  const [one] = of({}, 'Japan')!.towns;
  let mine = put({}, fine(changeTown(town({}, 'Japan', one), { town: one, country: 'korea' }, list({}))).writes);
  assert.deepEqual(of(mine, 'Korea')?.towns, [one]);
  mine = add({}, { country: 'Holland', year: '2011' });
  mine = add(mine, { country: 'Holland', town: 'Delft' });
  const said = fine(changeLand(of(mine, 'Holland')!, townsOf(of(mine, 'Holland')!, life, runs, mine), 'Netherlands', list(mine), mine));
  assert.equal(said.country, 'Netherlands');
  const now = put(mine, said.writes);
  assert.equal(of(now, 'Holland'), undefined);
  assert.deepEqual(of(now, 'Netherlands'), { country: 'Netherlands', towns: ['Delft'], first: '2011', trips: 0, homes: [] });
  assert.deepEqual(put(now, before(said.writes, mine)), mine, 'Undo');
  // one from my photos, with its trips
  const poland = of({}, 'Poland')!;
  const moved = put({}, fine(changeLand(poland, townsOf(poland, life, runs, {}), 'Polska', list({}), {})).writes);
  assert.deepEqual(of(moved, 'Polska'), { ...poland, country: 'Polska' });
  assert.equal(landsOn(life, moved).length, 5);
});

test('a town with the name of one in another country is not mixed with it', () => {
  const [one] = of({}, 'Japan')!.towns;
  const [other] = of({}, 'Poland')!.towns;
  const said = changeTown(town({}, 'Japan', one), { town: other, country: 'Japan' }, list({}));
  assert.ok('problem' in said && said.at === 'town');
});

test('a town from a time in care stays unnamed, also when I had changed its name', () => {
  const trip = life.trips.find(({ countries }) => countries.includes('Japan'))!;
  let mine = put({}, fine(changeTown(town({}, 'Japan', trip.places[0]), { town: 'Edo', country: 'Japan' }, list({}))).writes);
  mine = withMine(mine, mineKey.care(trip.start.slice(0, 4)), 'yes');
  const places = { trips: tripsOutOfCare(life.trips, mine), towns: townsOutOfCare(life.towns, life.townMonths, mine), countryOf: life.countryOf };
  assert.equal(myCountries(places, runs, mine).find(({ country }) => country === 'Japan'), undefined);
});

test('the earlier of two times, the month over its year', () => {
  assert.deepEqual([sooner('2015', '2015-06'), sooner('2015-06', '2015'), sooner('', '2015'), sooner('2014', '2015-06'), sooner('2015-07', '2015-06')], ['2015-06', '2015-06', '2015', '2014', '2015-06']);
});
