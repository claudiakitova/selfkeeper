// How long I lived in a country, the first trip to one I moved to later, and countries typed in small letters (src/core/lived.ts).
// The life is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { aboutLived, bigLetters } from '../src/core/lived.ts';
import { say, small } from './small.ts';

const HOMES: [string, string, string][] = [['Oslo', '2018-01', '2021-02'], ['Vienna', '2021-03', '2021-05'], ['Oslo', '2021-06', '2022-01'], ['Vienna', '2022-02', '2025-10'], ['Boston', '2025-11', '2026-12']];

test('"the us" is a country, and "us" is me and somebody', () => {
  for (const [typed, meant] of [
    ['how long have i lived in the us', 'how long have i lived in the USA'], ['when did ann move to the u.s.?', 'when did ann move to the USA?'], ['when did i get my us visa', 'when did i get my US visa'], ['сколько я живу в сша', 'сколько я живу в США'], ['was i in the uk', 'was i in the UK'],
    ['who gave us the key', 'who gave us the key'], ['the usual place', 'the usual place'], ['what did she tell us about', 'what did she tell us about'],
  ]) assert.equal(bigLetters(typed), meant);
});
test('a country has the months of all its towns, each stay with its own', async () => {
  const ask_ = small({ today: '2026-12-26', homes: HOMES });
  assert.match(say(await ask_('how long did i live in austria')), /^About four years: March to May 2021 and February 2022 to October 2025\.$/u);
  assert.match(say(await ask_('сколько я прожила в австрии')), /^Примерно четыре года: март – май 2021 и февраль 2022 – октябрь 2025\.$/u);
  assert.match(say(await ask_('how long have i lived in the us')), /^One year and one month, since November 2025/u);
  assert.match(say(await ask_('сколько я живу в сша')), /^Один год и один месяц, с ноября 2025/u);
});
test('it is quiet about a town, a place I never lived in and where I was born', () => {
  const life = { homes: new Map([['2018-01', 'Oslo'], ['2018-02', 'Vienna']]), trips: [], today: '2026-12-26', found: [], countryOf: (town: string) => (town === 'Oslo' ? 'Norway' : 'Austria'), mine: {} } as unknown as Parameters<typeof aboutLived>[1];
  for (const question of ['how long did i live in vienna', 'how long did i live in norway', 'how long did i live in Portugal', 'how long did i live with ann', 'when did i first go to Portugal']) assert.equal(aboutLived(question, life), null, question);
});
