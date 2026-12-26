// My list of countries and towns, put right by me (src/core/been.ts), with the made-up life.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { addBeen, asMyData, before, changeFirst, changeLand, changeTown, firstOnList, landsOn, listChanged, myCountries, myTowns, offTheList, partTowns, placesOf, saidFirst, takeLandOff, takeTownsOff, townsOf, yearsThere, type BeenForm, type BeenLife, type Done, type Writes, type Wrong } from '../src/core/been.ts';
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

const list = (mine: Mine, of_: BeenLife = life) => myCountries(placesOf(of_, mine), mine);
const names = (mine: Mine, of_: BeenLife = life) => list(mine, of_).map(({ country }) => country);
const of = (mine: Mine, country: string) => list(mine).find((one) => one.country === country);
const put = (mine: Mine, writes: Writes) => writes.reduce((now, [key, words]) => withMine(now, key, words), mine);
const fine = (said: Done | Wrong) => {
  assert.ok(!('problem' in said), JSON.stringify(said));
  return said as Done;
};
const at = (mine: Mine) => placesOf(life, mine);
const tryAdd = (mine: Mine, form: Partial<BeenForm>) => addBeen({ ...FORM, ...form }, at(mine), mine, TODAY);
// sure: made-up countries are asked about otherwise
const add = (mine: Mine, form: Partial<BeenForm>) => put(mine, fine(addBeen({ ...FORM, ...form }, at(mine), mine, TODAY, true)).writes);
const wrong = (mine: Mine, form: Partial<BeenForm>) => {
  const said = tryAdd(mine, form);
  return 'problem' in said ? said : null;
};
const town = (mine: Mine, country: string, name: string) => {
  const one = townsOf(of(mine, country)!, at(mine), mine).find((each) => each.town === name);
  assert.ok(one, `${name} in ${country}`);
  return one;
};
const off = (mine: Mine, country: string, name: string) => put(mine, takeTownsOff([town(mine, country, name)], at(mine), mine));
const landOff = (mine: Mine, country: string) => put(mine, takeLandOff(of(mine, country)!, at(mine), mine));
const rename = (mine: Mine, country: string, name: string, form: { town: string; country: string }) => put(mine, fine(changeTown(town(mine, country, name), form, at(mine), mine)).writes);
const renameLand = (mine: Mine, country: string, name: string) => put(mine, fine(changeLand(country, name, at(mine), mine)).writes);
const taken = (mine: Mine) => offTheList(at(mine), mine, list(mine));
const say = async (question: string, mine: Mine) => {
  const { reply } = await firstAnswer(question, lifeToAsk({ life, files, notes: [], mine, today: TODAY, name: 'Irene Brooks', records: records(files, life, []), pairs: pairs(files) }));
  return reply.kind === 'answer' ? reply.say : reply.kind;
};
const JAPAN = of({}, 'Japan')!.towns;

test('nothing changes until I change something', () => {
  assert.equal(listChanged({}), false);
  assert.deepEqual(list({}), countriesBeen(life, runs, life.countryOf));
  assert.deepEqual(names({}).toSorted(), ['Germany', 'Japan', 'Poland', 'Portugal', 'Turkey']);
});

test('a change that changes nothing gives the same list', () => {
  const mine = { [mineKey.part('land', 'Nowhere', 'as')]: 'Somewhere' };
  assert.equal(listChanged(mine), true);
  assert.deepEqual(list(mine), list({}));
  // Save with the same words writes nothing
  assert.deepEqual(fine(changeTown(town({}, 'Portugal', 'Lisbon'), { town: ' Lisbon ', country: 'portugal' }, at({}), {})).writes, []);
  assert.deepEqual(fine(changeLand('Portugal', 'Portugal', at({}), {})).writes, []);
});

test('a country I take off goes from the list, My life so far and Ask, and comes back', async () => {
  const mine = landOff({}, 'Turkey');
  assert.ok(!names(mine).includes('Turkey'));
  assert.deepEqual(taken(mine).map(({ title, detail }) => [title, detail]), [['Turkey', 'Istanbul']]);
  assert.equal(lifeSoFar(life, new Map(), {}, mine)?.countries.length, 4);
  const said = await say('How many countries have I been to?', mine);
  assert.match(said, /^I've been to 4 countries: /);
  assert.ok(!said.includes('Turkey'), said);
  assert.match(await say('Сколько стран я посетила?', mine), /^В моём списке 4 страны: /);
  // the trip itself is as it was
  assert.match(await say('When was I in Turkey?', mine), /May 19 to 23, 2023/);
  assert.deepEqual(put(mine, taken(mine)[0].writes), {});
});

test('a town I take off goes, and its country with it when it was the only one', () => {
  let mine = off({}, 'Japan', JAPAN[0]);
  assert.ok(!of(mine, 'Japan')?.towns.includes(JAPAN[0]));
  assert.deepEqual(taken(mine).map(({ title, detail }) => [title, detail]), [[JAPAN[0], 'Japan']]);
  for (const name of JAPAN.slice(1)) mine = off(mine, 'Japan', name);
  assert.equal(of(mine, 'Japan'), undefined);
  const [row, ...more] = taken(mine);
  assert.deepEqual([row.title, more.length], ['Japan', 0]);
  assert.deepEqual(put(mine, row.writes), {});
});

test('a country I add: alone, with a town, with a year, by any name it has', async () => {
  let mine = add({}, { country: ' france ' });
  assert.deepEqual(of(mine, 'France'), { country: 'France', towns: [], first: '', trips: 0, homes: [] });
  assert.equal(landsOn(life, mine).length, 6);
  assert.match(await say('How many countries have I been to?', mine), /^I've been to 6 countries: .*France/);
  const said = fine(tryAdd(mine, { country: 'Франция', town: 'lyon', year: '2009' }));
  assert.deepEqual([said.town, said.country], ['Lyon', 'France']);
  mine = put(mine, said.writes);
  assert.deepEqual(of(mine, 'France'), { country: 'France', towns: ['Lyon'], first: '2009', trips: 0, homes: [] });
  assert.equal(names(mine)[0], 'France', 'the first one I went to');
  mine = add(mine, { country: 'USA', town: 'Boston', year: '2015', month: '6' });
  assert.equal(of(mine, 'United States')?.first, '2015-06');
  // what I typed is in my own file too
  const file = typedFile({ mine, notes: [], homes: [] }, [], null, TODAY);
  assert.match(file, /Countries and towns I added/);
  assert.match(file, /Boston, United States/);
});

test('one country and one town, however I spell them, also when they are not on the list yet', () => {
  const only = (typed: string, name: string) => assert.deepEqual(names(add({}, { country: typed })).filter((one) => !names({}).includes(one)), [name], typed);
  only('Usa', 'United States');
  only('uk', 'United Kingdom');
  only('netherlands', 'The Netherlands');
  only('Holland', 'The Netherlands');
  only('Франция', 'France');
  only('сша', 'United States');
  only('Neverland', 'Neverland');
  const mine = add({}, { country: 'USA', town: 'Boston' });
  assert.equal(wrong(mine, { country: 'Usa' })?.at, 'country');
  assert.equal(wrong({}, { country: 'poland', town: 'krakow' })?.problem, 'Kraków is on my list already.');
  // written down before I went: the photos' name for it is the one that stands
  const before_: BeenLife = { ...life, towns: life.towns.filter((one) => one !== 'Kraków'), trips: life.trips.filter(({ places }) => !places.includes('Kraków')) };
  const early = put({}, fine(addBeen({ ...FORM, country: 'Poland', town: 'Krakow', year: '2016' }, placesOf(before_, {}), {}, TODAY)).writes);
  assert.deepEqual(list(early, before_).find(({ country }) => country === 'Poland')?.towns, ['Krakow']);
  assert.deepEqual([of(early, 'Poland')?.towns, of(early, 'Poland')?.first], [['Kraków'], '2016']);
});

test('what is there already, or makes no sense, is said and not written', () => {
  assert.deepEqual(wrong({}, {}), { at: 'country', problem: 'Write the country.' });
  assert.equal(wrong({}, { country: 'japan' })?.at, 'country');
  assert.equal(wrong({}, { country: 'Japan', town: JAPAN[0].toUpperCase() })?.problem, `${JAPAN[0]} is on my list already.`);
  assert.equal(wrong({}, { country: 'France', year: '2030' })?.at, 'year');
  assert.equal(wrong({}, { country: 'France', year: '20' })?.at, 'year');
  assert.equal(wrong({}, { country: 'France', month: '3' })?.at, 'year');
});

test('one taken off comes back when I add it again, and one only I had written down is gone for good', () => {
  assert.deepEqual(add(off({}, 'Japan', JAPAN[0]), { country: 'Japan', town: JAPAN[0] }), {});
  const typed = add({}, { country: 'France', town: 'Lyn', year: '2009' });
  assert.deepEqual(off(typed, 'France', 'Lyn'), {});
  assert.deepEqual(landOff(add(typed, { country: 'France' + '', town: 'Lyon' }), 'France'), {});
  assert.deepEqual(landOff(add({}, { country: 'France', year: '2009' }), 'France'), {});
});

test('two towns of one name are two, each in its country', () => {
  let mine = add({}, { country: 'UK', town: 'Cambridge' });
  mine = add(mine, { country: 'USA', town: 'Cambridge', year: '2011' });
  assert.deepEqual([of(mine, 'United Kingdom')?.towns, of(mine, 'United States')?.towns], [['Cambridge'], ['Cambridge']]);
  assert.deepEqual([of(mine, 'United Kingdom')?.first, of(mine, 'United States')?.first], ['', '2011']);
  assert.equal(town(mine, 'United States', 'Cambridge').apart, false);
  mine = off(mine, 'United Kingdom', 'Cambridge');
  assert.deepEqual([of(mine, 'United Kingdom'), of(mine, 'United States')?.towns], [undefined, ['Cambridge']]);
});

test('another name for a town, and two names that are one town', () => {
  const { country: land, towns: [a, b] } = list({}).toSorted((x, y) => y.towns.length - x.towns.length)[0];
  assert.ok(b, 'a country with two towns');
  let mine = rename({}, land, a, { town: 'Old Harbor', country: land });
  assert.ok(of(mine, land)?.towns.includes('Old Harbor') && !of(mine, land)?.towns.includes(a));
  assert.deepEqual([of(mine, land)?.trips, of(mine, land)?.first], [of({}, land)?.trips, of({}, land)?.first]);
  const renamed = town(mine, land, 'Old Harbor');
  assert.deepEqual([renamed.also, renamed.apart], [[a], false], 'one town with a new name is not two');
  assert.deepEqual(rename(mine, land, 'Old Harbor', { town: a, country: land }), {});
  // one town under the other's name, taken off and put back together, and apart again
  mine = rename({}, land, a, { town: b.toLowerCase(), country: land });
  const both = town(mine, land, b);
  assert.deepEqual([both.ids.toSorted(), both.apart], [[a, b].toSorted(), true]);
  assert.equal(of(mine, land)?.towns.length, of({}, land)!.towns.length - 1);
  const gone = off(mine, land, b);
  assert.deepEqual(taken(gone).map(({ title }) => title), [b]);
  assert.deepEqual(put(gone, taken(gone)[0].writes), mine);
  assert.deepEqual(put(mine, partTowns(both, mine)), {});
});

test('a town moves to another country, also to one I took off, and nothing else comes back with it', () => {
  assert.deepEqual(of(rename({}, 'Japan', JAPAN[0], { town: JAPAN[0], country: 'korea' }), 'South Korea')?.towns, [JAPAN[0]]);
  const mine = rename(landOff({}, 'Turkey'), 'Portugal', 'Cascais', { town: 'Cascais', country: 'Turkey' });
  assert.deepEqual(of(mine, 'Turkey')?.towns, ['Cascais']);
  assert.deepEqual(taken(mine).map(({ title }) => title), ['Istanbul']);
  const turkey = renameLand(landOff({}, 'Turkey'), 'Poland', 'turkey');
  assert.deepEqual(of(turkey, 'Turkey')?.towns, of({}, 'Poland')?.towns);
});

test('a country gets another name, and keeps it for a trip to come', () => {
  let mine = add({}, { country: 'Ruritania', year: '2011' });
  mine = add(mine, { country: 'Ruritania', town: 'Strelsau' });
  const now = renameLand(mine, 'Ruritania', 'Zenda');
  assert.equal(of(now, 'Ruritania'), undefined);
  assert.deepEqual(of(now, 'Zenda'), { country: 'Zenda', towns: ['Strelsau'], first: '2011', trips: 0, homes: [] });
  assert.deepEqual(put(now, before(fine(changeLand('Ruritania', 'Zenda', at(mine), mine)).writes, mine)), mine, 'Undo');
  // one from my photos, with its trips, and a town I see there later
  const poland = of({}, 'Poland')!;
  const polska = renameLand({}, 'Poland', 'Polska');
  assert.deepEqual(of(polska, 'Polska'), { ...poland, country: 'Polska' });
  const later: BeenLife = { ...life, towns: [...life.towns, 'Warsaw'] };
  assert.deepEqual(names(polska, later).toSorted(), ['Germany', 'Japan', 'Polska', 'Portugal', 'Turkey']);
  assert.deepEqual(add(polska, { country: 'Poland', town: 'Gdansk' })[mineKey.part('land', 'Poland', 'as')], 'Polska');
  assert.ok(of(add(polska, { country: 'Poland', town: 'Gdansk' }), 'Polska')?.towns.includes('Gdansk'));
  assert.deepEqual(renameLand(polska, 'Polska', 'Poland'), {});
  assert.equal(of(renameLand({}, 'Poland', 'Germany'), 'Germany')?.towns.length, poland.towns.length + of({}, 'Germany')!.towns.length);
});

test('when I was first in a country is my word, earlier or later, until I take it back', () => {
  const first = (mine: Mine, year: string, month = '') => put(mine, fine(changeFirst('Japan', { year, month }, at(mine), mine, TODAY)).writes);
  const mine = first({}, '2026');
  assert.deepEqual([of(mine, 'Japan')?.first, saidFirst('Japan', at(mine), mine)], ['2026', '2026']);
  assert.equal(names(mine).at(-1), 'Japan');
  assert.equal(of(first(mine, '1999', '3'), 'Japan')?.first, '1999-03');
  assert.deepEqual(first(mine, ''), {});
  assert.equal(of(add({}, { country: 'Japan', year: '2024' }), 'Japan')?.first, '2024');
});

test('Ask knows a place only I wrote down', async () => {
  const mine = add(add(add({}, { country: 'France', town: 'Lyon', year: '2009' }), { country: 'Norway' }), { country: 'Greece', town: 'Athens', year: '2012', month: '7' });
  assert.equal(await say('Have I been to France?', mine), 'Yes. I was first in France in 2009, by my own list.');
  assert.equal(await say('When was I in Lyon?', mine), 'I was first in Lyon in 2009, by my own list.');
  assert.equal(await say('When was I first in Greece?', mine), 'I was first in Greece in July 2012, by my own list.');
  assert.equal(await say('Have I ever been to Norway?', mine), 'Yes, Norway is on my list.');
  assert.equal(await say('When did I go to Norway?', mine), "Norway is on my list, but I didn't write down when I was there.");
  assert.equal(await say('Была ли я во Франции?', mine), 'Да. Франция есть в моём списке стран, первый раз в 2009 году.');
  assert.equal(await say('Когда я была в Греции?', mine), 'Греция есть в моём списке стран, первый раз в июле 2012 года.');
  assert.equal(await say('Я была в Норвегии?', mine), 'Да, Норвегия есть в моём списке стран.');
  assert.equal(await say('Have I been to Sweden?', mine), 'unknown');
  // where my photos have trips, they answer
  assert.equal(await say('When was I in Portugal?', mine), await say('When was I in Portugal?', {}));
});

test('a time in care: the same number everywhere, and nothing from it is named', async () => {
  const trip = life.trips.find(({ countries }) => countries.includes('Japan'))!;
  let mine = rename({}, 'Japan', trip.places[0], { town: 'Edo', country: 'Japan' });
  mine = renameLand(add(mine, { country: 'France' }), 'Japan', 'Nihon');
  mine = withMine(mine, mineKey.care(trip.start.slice(0, 4)), 'yes');
  assert.ok(!names(mine).some((one) => one === 'Japan' || one === 'Nihon'));
  const said = await say('How many countries have I been to?', mine);
  assert.ok(!/Japan|Nihon/.test(said), said);
  assert.equal(lifeSoFar(life, new Map(), {}, mine)?.countries.length, names(mine).length);
  // a month I typed that is in care now is not said either
  assert.equal(of(withMine(add({}, { country: 'France', town: 'Lyon', year: '2009', month: '5' }), mineKey.care('2009-05'), 'yes'), 'France')?.first, '');
});

test('a town whose country nobody knows can get a name alone', () => {
  const lost: BeenLife = { ...life, towns: [...life.towns, 'Pine Hollow Mill'] };
  const places = placesOf(lost, {});
  const other = list({}, lost).find(({ country }) => !country)!;
  const [one] = townsOf(other, places, {});
  const mine = put({}, fine(changeTown(one, { town: 'The mill', country: '' }, places, {})).writes);
  assert.deepEqual(list(mine, lost).find(({ country }) => !country)?.towns, ['The mill']);
});

test('the earlier of two times, the month over its year', () => {
  assert.deepEqual([sooner('2015', '2015-06'), sooner('2015-06', '2015'), sooner('', '2015'), sooner('2014', '2015-06'), sooner('2015-07', '2015-06')], ['2015-06', '2015-06', '2015', '2014', '2015-06']);
});

test('a town where the country belongs is put under its country, and a word nobody knows is asked about', () => {
  for (const [typed, country] of [['Rome', 'Italy'], ['Рим', 'Italy'], ['Питер', 'Russia'], ['Cologne', 'Germany'], ['prague', 'Czechia']] as const) {
    const done = fine(tryAdd({}, { country: typed }));
    assert.equal(done.country, country, typed);
    assert.ok(done.town, typed);
  }
  assert.equal(fine(tryAdd({}, { town: 'Rome' })).country, 'Italy', 'the country can stay empty when the town is known');
  for (const land of ['Italy', 'Италия', 'франция', 'USA', 'Scotland', 'Singapore', 'Черногория']) assert.equal(fine(tryAdd({}, { country: land })).town, '', land);
  const wrong = tryAdd({}, { country: 'Narnia' });
  assert.ok('problem' in wrong && wrong.sure);
  assert.equal(fine(addBeen({ ...FORM, country: 'Narnia' }, at({}), {}, TODAY, true)).country, 'Narnia');
  assert.ok('problem' in tryAdd({}, { country: 'Rome', town: 'Ostia' }));
});

test('Ask knows a place by the name I gave it, and says my first country and all my towns from my list', async () => {
  const named = renameLand(rename({}, 'Japan', 'Kyoto', { town: 'Old capital', country: 'Japan' }), 'Portugal', 'Portugalia');
  assert.equal(await say('When was I in Portugalia?', named), await say('When was I in Portugal?', {}));
  assert.equal(await say('When was I in old capital?', named), await say('When was I in Kyoto?', {}));
  assert.equal(asMyData('When was I in Portugalia?', life, {}), 'When was I in Portugalia?');
  // a name something else in my data has already stays what I typed
  assert.equal(asMyData('When was I in Berlin?', life, { [mineKey.part('town', 'Kyoto', 'as')]: 'Berlin' }), 'When was I in Berlin?');
  // the first one, by the list I put right
  const paris = add({}, { country: 'France', town: 'Paris', year: '2009' });
  for (const question of ['What was the first country I went to?', 'Which was the first country I visited?', 'What was my first country?']) assert.equal(await say(question, paris), 'The first country on my list is France, in 2009.', question);
  assert.equal(await say('Первая страна, где я была?', paris), 'Первая страна в моём списке: Франция, 2009.');
  assert.match(await say('What was the first country I went to?', {}), /first trip/u, 'as before, when I changed nothing');
  assert.equal(firstOnList(life, paris)?.country, 'France');
  // the towns: with home when I changed nothing, and the ones on my list when I did
  assert.match(await say('How many towns have I been to?', {}), /^I went to (\d+) places on my trips: .+\. With home, in Berlin, that makes \d+\.$/u);
  const said = /^I've been to (\d+) towns: (.+)\.$/u.exec(await say('How many towns have I been to?', paris));
  assert.ok(said && Number(said[1]) === myTowns(life, paris).length && /Paris/u.test(said[2]), String(said));
});

test('a town says the years I was there, so a wrong one can be told', () => {
  const when = (mine: Mine, country: string, name: string) => yearsThere(town(mine, country, name), life, mine);
  assert.equal(when({}, 'Portugal', 'Lisbon'), '2021 and 2022');
  assert.equal(when({}, 'Japan', 'Kyoto'), '2025');
  assert.equal(when(add({}, { country: 'France', town: 'Paris', year: '2009' }), 'France', 'Paris'), '2009');
  assert.equal(yearsThere({ ids: ['Berlin'] }, life, {}), `${life.years[0].year} to 2026`);
  // a time I handle with care says nothing
  assert.equal(yearsThere({ ids: ['Lisbon'] }, life, { [mineKey.care('2021')]: 'yes' }), '2022');
});
