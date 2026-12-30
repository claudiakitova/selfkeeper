// Who came to see me, how many times and when (src/core/visits.ts), by the titles of my notes. Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, none, say, small } from './small.ts';

const life = small({
  today: '2026-12-26', homes: [['Oslo', '2012-01', '2018-04'], ['Bergen', '2018-05', '2026-12']], people: ['Wanda Moss', 'Leo Hart', 'Mom', 'Hugo Lind'],
  notes: [
    ['2013-06-22', 'Wanda and Hugo came to see me', 'We rowed to the island.'], ['2016-01-09', 'Wanda stayed with me for the winter fair', 'She sold two hats.'], ['2019-08-14', 'Mom visited me in Bergen', 'It rained on all four days.'],
    ['2019-08-16', 'Mom stayed with us', 'Still raining.'], ['2021-12-03', 'My mom came over for the lights', 'She brought her own candle.'], ['2020-02-20', 'Leo came to Oslo', 'He sent me a card from there.'],
    ['2022-09-30', 'I visited the herring museum in Bergen', 'The herring looked surprised.'], ['2023-04-01', 'Leo came home from the hospital', 'His own, with a cane.'], ['2024-10-11', 'Ванда приехала ко мне в гости', 'Пили чай на крыше.'],
  ],
  replies: [['2025-03-03', 'Leo Hart', 'i came by the bakery, closed', 'on Mondays it is']],
});
test('who came to see me, by person', async () => {
  await each(life, [
    ['who came to visit me', /^By my notes: Wanda \(Jun 2013, Jan 2016, Oct 2024\), Mom \(Aug 2019, Dec 2021\) and Hugo \(Jun 2013\)\.$/u], ['who visited me in oslo', /^By my notes: Wanda \(Jun 2013, Jan 2016\) and Hugo \(Jun 2013\)\.$/u],
    ['кто приезжал ко мне в берген', /^По моим записям: мама \(август 2019, декабрь 2021\) и Wanda \(октябрь 2024\)\.$/u], ['who came to see me in 2019', 'By my notes: Mom (Aug 2019).'],
  ]);
  await none(life, ['who came to visit me', 'who visited me in bergen'], /Leo|herring/u);
});
test('how many times and when somebody came', async () => {
  await each(life, [
    ['how many times did mom visit me', 'At least twice: Aug 14, 2019 and Dec 3, 2021.'], ['сколько раз мама приезжала ко мне', 'Как минимум 2 раза: 14 августа 2019 и 3 декабря 2021.'],
    ['when did wanda come to see me', 'At least 3 times: Jun 22, 2013; Jan 9, 2016 and Oct 11, 2024.'], ['how many times did hugo visit me', /^At least once\. On Jun 22, 2013 I wrote/u], ['when did wanda first visit me', /Jun 22, 2013/u],
    ['сколько раз ванда приезжала ко мне', /^Как минимум 3 раза/u],
  ]);
  assert.doesNotMatch(say(await life('how many times did leo visit me')), /At least/u);
});
