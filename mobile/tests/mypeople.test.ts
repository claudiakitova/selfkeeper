// My people, finding someone and when someone died (src/core/mypeople.ts), with the made-up life (Irene, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { firstName, peopleLine } from '../src/core/about.ts';
import { buildLife, type Person } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { closeWords, FIRST_PEOPLE, firstPart, goneProblem, guessWords, myPeopleNow, myPeopleWords, namesToRemember, ofMineLine, searchPeople, takenOff } from '../src/core/mypeople.ts';
import { nameless } from '../src/core/names.ts';
import { isClose, isOff, isQuiet, offPeople, offWords } from '../src/core/people.ts';
import { calledHere, mentions } from '../src/core/person.ts';
import { joining, namesKey } from '../src/core/same.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const today = '2026-12-22';
const now = (mine: Mine) => myPeopleNow(life, mine, today);
const names = (mine: Mine) => now(mine).map((one) => one.person.name);

test('my people on People are the ones Me names, in its order, whatever I chose or marked', () => {
  const stores: Mine[] = [
    {},
    withMine({}, mineKey.personClose('Sofia Lind'), 'yes'),
    withMine({}, mineKey.personGone('Grandpa'), 'March 2026'),
    withMine(withMine({}, mineKey.personClose('Mom'), 'yes'), mineKey.personGone('Mom'), 'yes'),
    withMine({}, mineKey.personQuiet('Leo Hart'), 'yes'),
  ];
  for (const mine of stores) {
    assert.deepEqual(names(mine), peopleLine(life, mine, today)?.people);
    for (const one of now(mine)) assert.ok(peopleLine(life, mine, today)?.text.includes(firstName(one.person.name)));
  }
  assert.deepEqual(myPeopleNow({ months: new Map(), people: [] }, {}, today), []);
});

test("my choice and the app's guess are told apart in words", () => {
  const guessed = now({});
  assert.ok(guessed.length === 3 && guessed.every((one) => !one.chosen));
  assert.equal(ofMineLine(guessed[0], {}, 'Last in Aug 2025'), 'Last in Aug 2025');
  assert.match(guessWords(guessed) as string, /^Selfkeeper guessed these from my last year of chats/);
  const mine = withMine({}, mineKey.personClose('Sofia Lind'), 'yes');
  const sofia = now(mine).find((one) => one.person.name === 'Sofia Lind');
  assert.ok(sofia?.chosen);
  assert.equal(ofMineLine(sofia, mine, 'Last in Aug 2025'), 'Last in Aug 2025');
  assert.equal(guessWords([sofia]), null);
  assert.match(guessWords([sofia, guessed[0]]) as string, /^Selfkeeper guessed the one with “Yes, mine”/);
  assert.match(guessWords([sofia, ...guessed]) as string, /^Selfkeeper guessed the ones with “Yes, mine”/);
  // her own page says the same; nothing for someone who is not one of them
  assert.equal(closeWords(guessed, guessed[0].person.name, false), undefined); // a guess asks one question instead
  assert.equal(closeWords(now(mine), 'Sofia Lind', false), undefined);
  assert.equal(closeWords(guessed, 'Daniel Ross', false), undefined);
  assert.equal(myPeopleWords(withMine({}, mineKey.about('people'), 'My people: Leo and Pixel.')), 'My people: Leo and Pixel.');
});

test('someone among my people who died stays, as someone I remember', () => {
  // Milo and Dana: Grandpa was swapped for Mom without a word
  const mine = withMine({}, mineKey.personGone('Grandpa'), 'March 2026');
  assert.deepEqual(names(mine), names({}));
  const grandpa = now(mine).find((one) => one.person.name === 'Grandpa');
  assert.ok(grandpa);
  assert.match(ofMineLine(grandpa, mine, 'Last in Aug 2025'), /^Someone I remember/);
  assert.match(ofMineLine(grandpa, withMine(mine, mineKey.personIs('Grandpa'), 'my grandfather'), ''), /^my grandfather/);
  const chosen = withMine(mine, mineKey.personClose('Grandpa'), 'yes');
  assert.ok(names(chosen).includes('Grandpa'));
  assert.equal(closeWords(now(chosen), 'Grandpa', true), 'Stays here as someone I remember.');
});

test('People finds someone by any name I call them, by who they are to me, and by a name I joined', () => {
  const found = (query: string, mine: Mine) => searchPeople(life.people, query, 'name', mine).people.map((p) => p.name);
  let mine: Mine = withMine({}, mineKey.personIs('Grandpa'), 'мой дед, Иван Петрович');
  assert.deepEqual(found('Петрович', {}), []);
  assert.deepEqual(found('Петрович', mine), ['Grandpa']);
  mine = withMine(mine, namesKey('Grandpa'), 'Gramps, Old Ivan');
  assert.deepEqual(found('gramps', mine), ['Grandpa']);
  assert.deepEqual(found('old iv', mine), ['Grandpa']);
  for (const [key, words] of joining(mine, 'pixel_and_me', 'Sofia Lind')) mine = withMine(mine, key, words);
  assert.deepEqual(found('pixel', mine), ['Sofia Lind']);
  assert.deepEqual(found('leo', mine), ['Leo Hart']);
  // by another word for the same one of my family
  for (const word of ['granddad', 'Grampa', 'дедушка']) assert.deepEqual(found(word, {}), ['Grandpa'], word);
  assert.deepEqual(found('boss', {}), []);
  // in the order the list is in, each once
  assert.deepEqual(searchPeople(life.people, 'an', 'name', mine).people, [...searchPeople(life.people, 'an', 'name', mine).people].sort((a, b) => a.name.localeCompare(b.name)));
});

test('whoever I take off People is in no list there, is found by typing, and comes back as they were', () => {
  const put = (mine: Mine, writes: [string, string | null][]) => writes.reduce((all, [key, words]) => withMine(all, key, words), mine);
  const listed = (mine: Mine, query = '') => { const found = searchPeople(life.people, query, 'name', mine); return [...found.people, ...found.groups].map(({ name }) => name); };
  const [mom] = names({});
  const everyone = listed({});
  for (const name of [mom, life.people.find((person) => person.group)!.name]) {
    const off = put({}, offPeople({}, name, true));
    assert.deepEqual(listed(off), everyone.filter((one) => one !== name));
    assert.ok(!names(off).includes(name), 'not among my people either');
    assert.ok(listed(off, name.replace(' (group)', '')).includes(name), 'typing finds them');
    assert.deepEqual(takenOff(life.people, off).map((person) => person.name), [name]);
    assert.ok(isOff(off, name) && isQuiet(off, name));
    assert.deepEqual(put(off, offPeople(off, name, false)), {});
  }
  // chosen as mine, kept out of what comes up: both are there again after I put them back
  const marked = withMine(withMine({}, mineKey.personClose(mom), 'yes'), mineKey.personQuiet(mom), 'yes');
  const off = put(marked, offPeople(marked, mom, true));
  assert.equal(isClose(off, mom), false);
  assert.ok(!names(off).includes(mom));
  assert.deepEqual(put(off, offPeople(off, mom, false)), marked);
});

test('a name that is only dashes comes last, and its page says "this person"', () => {
  const dashes: Person = { ...life.people[0], name: '-------------------', group: false };
  assert.equal(searchPeople([dashes, ...life.people.filter((person) => !person.group)], '', 'name', {}).people.at(-1)?.name, dashes.name);
  assert.deepEqual(['---', '...', '🦊', 'Аня', '7'].map(nameless), [true, true, false, false, false]);
  assert.equal(calledHere(dashes, life.people), 'this person');
  assert.equal(calledHere({ name: '... (group)', group: true }, life.people), 'this group');
  assert.equal(calledHere({ name: 'Zoe Miller', group: false }, []), 'Zoe');
  const line = { day: '2026-01-02', kind: 'my note', text: 'To do\n-------------------\nThis person called' } as Parameters<typeof mentions>[0][number];
  assert.deepEqual(mentions([line], { ...dashes, short: 'this person' }), []);
  assert.deepEqual(offWords('this person'), {
    take: 'Take this person off People',
    title: 'This person is off People.',
    detail: 'Nothing is deleted. I can still find this person there by typing the name, and the app won’t bring this person up by itself.',
  });
});

test('one letter over 1,350 people draws a first part; Show all is for that search only', () => {
  const many: Person[] = Array.from({ length: 1350 }, (_, i) => ({ name: `Anna ${i}`, first: '2010-01-01', last: '2025-08-01', messages: i, mine: 0, busiest: '2020', group: false }));
  const { people } = searchPeople(many, 'a', 'name', {});
  assert.equal(people.length, 1350);
  assert.equal(firstPart(people, 'a', null).length, FIRST_PEOPLE);
  assert.equal(firstPart(people, 'a ', 'a').length, 1350);
  assert.equal(firstPart(people, 'an', 'a').length, FIRST_PEOPLE);
  assert.equal(firstPart(people, '', '').length, 1350);
});

test('when someone died: only a time that has not come is refused', () => {
  for (const no of ['March 2030', '2030', 'spring 2030', '2027-01', '2026-12-23', 'December 23, 2026', '25 декабря 2026', 'в марте 2030', '25.12.2026', '12/25/2026', 'tomorrow', 'next week', 'завтра']) {
    assert.match(goneProblem(no, today) as string, /hasn't come yet/, no);
  }
  // before our first message, in this very month, after our last message in a group, or no date at all: only I know
  for (const yes of ['', 'March 2026', '2026', 'December 2026', 'December 22, 2026', '1998', '2019', 'last spring', 'on March 3', 'yesterday', '05/12/2026', '3.12.2026', 'в марте 2024', 'when I was ten']) {
    assert.equal(goneProblem(yes, today), null, yes);
  }
});

test('Add and the tick boxes on People go through the one rule, so adding one person never drops another', () => {
  const parts = readFileSync('src/ui/people/parts.tsx', 'utf8');
  assert.doesNotMatch(parts, /setMine\(mineKey\.personClose/);
  assert.match(parts, /addToMyPeople\(life, mine, today, name\)/);
  assert.match(parts, /takeOffMyPeople\(name\)/);
});

test('a field I never typed in keeps nothing: saying someone died hides their number, and undoing it must not reopen the field', () => {
  const typing = readFileSync('src/ui/me/typing.ts', 'utf8');
  assert.match(typing, /finished\.current \|\| !touched\.current\) return;/);
  assert.match(typing, /else if \(!touched\.current\) \{\s*now\.current = saved;/);
});

test('someone who has died is never a guess to confirm, and stands after the living', () => {
  const anna = myPeopleNow(life, withMine({}, mineKey.personGone('Anna Berg'), 'yes'), today).map((one) => [one.person.name, one.chosen]);
  assert.deepEqual(anna[anna.length - 1], ['Anna Berg', true]);
  assert.equal(guessWords([{ person: { ...life.people[0] }, chosen: true }]), null);
});

test('People I remember finds the name I typed and nobody else', () => {
  assert.deepEqual(namesToRemember(life.people, ['Anna', 'Aunt Annie'], 'Ann', {}), ['Anna Berg', 'Aunt Annie']); // not Daniel, not Grandpa, not Anna twice
  assert.deepEqual(namesToRemember(life.people, [], 'a', {}), []);
  assert.deepEqual(namesToRemember(life.people, [], 'Uncle Bob', {}), []);
  assert.deepEqual(namesToRemember(life.people, [], '\u0410\u043d\u044f', {}), ['Anna Berg']); // the same name in Russian letters
});
