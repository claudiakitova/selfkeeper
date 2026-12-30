// What somebody does for a living is not my own job told in a line that also has them (src/core/ofthem.ts, saying.ts), and a pill a nurse gave
// them is no present to me (src/core/gifts.ts). Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, none, say, small } from './small.ts';

const life = small({
  today: '2026-12-26', people: ['Leo Hart', 'Wanda Moss', 'Omar Reyes'], mine: { 'birthday:me': '1990-06-14' } as never,
  notes: [['2017-02-13', 'I was hired at the lighthouse', 'They wanted a keeper who can swim, and Leo had just lost his keys.'], ['2018-10-05', 'I met Omar', 'At the ferry, in the fog: a tall carpenter who hums.'], ['2026-04-03', 'Omar signed a job contract for two years', 'With a boatyard.']],
  replies: [['2025-11-20', 'Wanda Moss', 'I am a composer, so I sleep late', 'lucky'], ['2026-06-15', 'Leo Hart', 'the nurse was kind. She gave me a pill', 'rest now']],
});
test('what they do for a living', async () => {
  await each(life, [['what does wanda do for a living', /I am a composer/u], ['what does omar do for a living', /Omar signed a job contract/u], ['кем работает ванда', /composer/u]]);
  await none(life, ['what does leo do for a living', 'what does leo do for work'], /lighthouse/u);
});
test('a pill is no present', async () => {
  assert.doesNotMatch(say(await life('what did leo give me for my birthday')), /pill/u);
});
test('a day of mine with somebody else in it tells nothing of their work', async () => {
  const one = small({ today: '2026-12-26', people: ['Mom', 'Hugo Lind'], notes: [['2016-04-12', 'Hugo painted the fence', 'It was the week I got my job at the bakery, and Mom held the ladder.']] });
  await none(one, ['what does mom do for work', 'what does mom do for a living', 'где работает мама'], /bakery/u);
});
