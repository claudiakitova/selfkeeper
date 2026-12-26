// The hard-day page (src/core/hardday.ts), with the made-up life (Irene, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { addToMyPeople, draftAbout, hiddenKey, withAll } from '../src/core/about.ts';
import { hardDay, namedAt } from '../src/core/hardday.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import type { Phones } from '../src/core/people.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const TODAY = '2026-12-22';

const page = (mine: Mine, contacts?: Phones) => hardDay(life, mine, TODAY, draftAbout({ life, work: files.work, mine, today: TODAY }), contacts);
const words = (...pairs: [string, string][]) => pairs.reduce((mine, [key, text]) => withMine(mine, key, text), {} as Mine);
const call = (mine: Mine) => {
  const { first, others } = page(mine);
  return [first, ...others].map((person) => person?.shown);
};
const note = (id: string) => mineKey.self(id);
const phone = mineKey.personPhone;

test('with nothing written: where I lived with its time, the closest person, and nothing about work', () => {
  const shown = page({});
  assert.equal(shown.home, 'In August 2025 I lived in Berlin.');
  assert.equal(shown.note, null);
  assert.deepEqual(call({}), ['Anna', 'Leo', 'Grandpa']);
  assert.equal(shown.first?.phone, null);
  assert.equal(shown.addNumber?.name, 'Anna Berg', 'one number to add, on a good day');
  assert.deepEqual(shown.more, []);
  assert.ok(!/Lumen|work|matters/i.test(JSON.stringify(shown)));
});

test('what I wrote is said as I wrote it; the lines about work and what matters stay on Me', () => {
  const shown = page(words(
    [mineKey.about('home'), 'I live in Berlin, near the park.'],
    [mineKey.about('work'), 'I work at Lumen Studio.'],
    [mineKey.about('matters'), 'What matters to me: making things.'],
    [mineKey.about('own-a'), 'Pixel the cat waits for me.'],
  ));
  assert.equal(shown.home, 'I live in Berlin, near the park.');
  assert.deepEqual(shown.more, ['Pixel the cat waits for me.']);
  assert.equal(page(words([hiddenKey('home'), 'yes'])).home, null);
});

test('one number: that person comes first, and nothing asks for another', () => {
  const shown = page(words([phone('Leo Hart'), '+49 30 1234567']));
  assert.equal(shown.first?.name, 'Leo Hart');
  assert.equal(shown.first?.phone, '+49 30 1234567');
  assert.equal(shown.addNumber, null);
  // words that are no number can't be called, and never make a button that does nothing
  assert.equal(page(words([phone('Leo Hart'), 'ask Mom'])).first?.phone ?? null, null);
});

test('the person my note names comes first, over my choice and over a number', () => {
  const mine = words(
    [phone('Anna Berg'), '+49 30 1111111'],
    [phone('Grandpa'), '+49 30 2222222'],
    [phone('Leo Hart'), '+49 30 3333333'],
    [mineKey.personClose('Anna Berg'), 'yes'],
    [note('n1'), 'If I feel lost, I call Leo.'],
  );
  const shown = page(mine);
  assert.equal(shown.note, 'If I feel lost, I call Leo.');
  assert.deepEqual(call(mine), ['Leo', 'Anna', 'Grandpa']);
  // a newer note that names nobody waits below: the one that says whom to call stays at the top
  const newer = withMine(mine, note('n2'), 'Pixel eats at eight.');
  assert.equal(page(newer).note, 'If I feel lost, I call Leo.');
  assert.deepEqual(page(newer).more, ['Pixel eats at eight.']);
});

test('my choice comes before a guess, and adding one person keeps the others', () => {
  const mine = withAll({}, addToMyPeople(life, {}, TODAY, 'Sofia Lind'));
  assert.equal(call(mine)[0], 'Sofia');
  for (const name of ['Anna', 'Leo', 'Grandpa']) assert.ok(call(mine).includes(name), name);
});

test('someone who died is never offered for a call, also when my note names them; they stay as someone I remember', () => {
  const mine = words(
    [phone('Grandpa'), '+49 30 2222222'],
    [mineKey.personGone('Grandpa'), 'March 2026'],
    [note('n1'), 'Grandpa said: one thing at a time.'],
  );
  const shown = page(mine);
  assert.ok(!call(mine).includes('Grandpa'));
  assert.deepEqual(shown.remembered.map((person) => person.shown), ['Grandpa']);
  assert.equal(shown.note, 'Grandpa said: one thing at a time.');
});

test('someone I keep out of Today is on this page only when my own note names them', () => {
  const mine = words([mineKey.personQuiet('Leo Hart'), 'yes']);
  assert.ok(!call(mine).includes('Leo'));
  assert.equal(call(withMine(mine, note('n1'), 'I can always call Leo.'))[0], 'Leo');
});

test('a number in my contacts calls when I typed none; the one I typed is the one it calls, and that person comes first', () => {
  const contacts = new Map([['Anna Berg', ['+49 30 1111111', '+49 30 9999999']], ['Leo Hart', ['+49 30 3333333']], ['Grandpa', ['+49 30 2222222']]]);
  const shown = page({}, contacts);
  assert.deepEqual([shown.first, ...shown.others].map((person) => [person?.shown, person?.phone]), [['Anna', '+49 30 1111111'], ['Leo', '+49 30 3333333'], ['Grandpa', '+49 30 2222222']]);
  assert.equal(shown.addNumber, null, 'the phone has a number for them already');
  const typed = page(words([phone('Leo Hart'), '+49 30 4444444']), contacts);
  assert.deepEqual([typed.first?.shown, typed.first?.phone], ['Leo', '+49 30 4444444']);
  assert.deepEqual(typed.others.map((person) => person.shown), ['Anna', 'Grandpa']);
  // words that are no number leave the one in my contacts, and a code that could change the phone's settings is never called
  assert.equal(page(words([phone('Anna Berg'), 'ask Mom']), contacts).first?.phone, '+49 30 1111111');
  assert.equal(page({}, new Map([['Anna Berg', ['*#21#', '+49 30 1111111']]])).first?.phone, '+49 30 1111111');
  assert.equal(page({}, new Map([['Anna Berg', ['*#21#']]])).first?.phone, null);
  // whom my note names, then whom I chose, still come before a number
  assert.equal(page(words([note('n1'), 'If I feel lost, I call Grandpa.']), new Map([['Leo Hart', ['+49 30 3333333']]])).first?.shown, 'Grandpa');
  assert.equal(page(words([mineKey.personClose('Grandpa'), 'yes']), new Map([['Leo Hart', ['+49 30 3333333']]])).first?.shown, 'Grandpa');
});

test('a number in my contacts brings back nobody who has died or whom I keep out of Today', () => {
  const contacts = new Map([['Grandpa', ['+49 30 2222222']], ['Leo Hart', ['+49 30 3333333']]]);
  const shown = page(words([mineKey.personGone('Grandpa'), 'March 2026'], [mineKey.personQuiet('Leo Hart'), 'yes']), contacts);
  assert.deepEqual([shown.first?.shown, shown.first?.phone, shown.others.length], ['Anna', null, 0]);
  assert.deepEqual(shown.remembered.map((person) => person.shown), ['Grandpa']);
  assert.ok(!JSON.stringify(shown).includes('+49'));
});

test('a note names someone by their first name, a short or Russian form, or who they are to me', () => {
  const anna = { name: 'Anna Berg', shown: 'Anna', is: 'my oldest friend' };
  const mom = { name: 'Mom', shown: 'Mom', is: null };
  for (const text of ['Call Anna.', 'Позвони Ане']) assert.ok(namedAt(text, anna) >= 0, text);
  assert.ok(namedAt('Анна всегда ответит.', anna) >= 0);
  assert.ok(namedAt('My oldest friend picks up at night.', anna) >= 0);
  assert.ok(namedAt('call mom', mom) >= 0);
  for (const text of ['Savannah is far', 'A moment is enough']) assert.equal(namedAt(text, anna) + namedAt(text, mom), -2, text);
  // two people share the first name: only the whole name says which
  assert.equal(namedAt('Call Anna.', { ...anna, shown: 'Anna Berg' }), -1);
});

test('a note can name someone who is not one of my people yet; a word that only looks like a name names nobody', () => {
  assert.equal(call(words([note('n1'), 'When it is bad, call Sofia.']))[0], 'Sofia');
  assert.equal(call(words([note('n1'), 'It will pass. In May it did.']))[0], 'Anna');
});

test('a life with nothing in it still has a page', () => {
  const shown = hardDay(null, {}, TODAY, {});
  assert.deepEqual(shown, { home: null, note: null, first: null, others: [], remembered: [], more: [], addNumber: null });
  const empty = buildLife([], [], [], towns, new FileLife());
  assert.equal(hardDay(empty, words([note('n1'), 'Drink some water.']), TODAY, {}).note, 'Drink some water.');
});

test('a note that may mean I am in danger is never read back to me on a hard day', () => {
  const mine = { [mineKey.self('a')]: 'I drink some water and call Anna.', [mineKey.self('b')]: "I don't want to live anymore" };
  const shown = page(mine);
  assert.equal(shown.note, 'I drink some water and call Anna.');
  assert.ok(!JSON.stringify(shown).includes('anymore'));
  assert.equal(page({ [mineKey.self('b')]: 'I want to die' }).note, null);
});
