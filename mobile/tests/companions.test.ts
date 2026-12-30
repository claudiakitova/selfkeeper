// Who I travel with, where somebody and I went, and when (src/core/companions.ts), by the words of my trips and by the notes of their days.
// Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, none, say, small } from './small.ts';

const life = small({
  today: '2026-12-26', homes: [['Oslo', '2012-01', '2026-12']], people: ['Wanda Moss', 'Leo Hart', 'Mom', 'Hugo Lind', 'Priya Nair'],
  notes: [
    ['2014-07-03', 'Three days in Bergen with Wanda', 'Rain on all of them.'], ['2016-09-21', 'Wanda and I drove to Stockholm', 'The radio had one station.'], ['2018-02-11', 'A week in Lisbon with Mom', 'She counted the trams.'],
    ['2019-05-29', 'The puffin year', 'Leo and I went on a trip to a lighthouse near Hvaler.'], ['2020-03-14', 'I moved in with Leo', 'His plants moved in with us.'], ['2021-08-08', 'I talked with Hugo in Bergen', 'About bees.'],
    ['2022-10-02', 'A quarrel with Leo', 'About soup.'], ['2023-06-17', 'Leo and I flew to Lisbon', 'Eleven rows apart.'], ['2024-04-04', 'Priya saw a whale', 'From the ferry to Bergen.'],
  ],
  replies: [['2025-01-20', 'Hugo Lind', 'i am with my sister in Stockholm', 'say hi']],
});
test('who I travel with', async () => {
  await each(life, [
    ['who did I travel with the most', 'By my notes: Leo (2 trips), Wanda (2 trips) and Mom (1 trip).'], ['с кем я больше всего путешествовала', 'По моим записям: Leo (2 поездки), Wanda (2 поездки) и мама (1 поездка).'],
    ['who did I go to Stockholm with', /^On Sep 21, 2016 I wrote: Wanda and I drove to Stockholm/u], ['who was I in Lisbon with', 'By my notes: Leo (Jun 2023) and Mom (Feb 2018).'], ['с кем я была в Лиссабоне', 'По моим записям: Leo (июнь 2023) и мама (февраль 2018).'],
    ['who did I travel with in 2018', 'By my notes: Mom (Lisbon).'], ['who did i travel with in 2015', '? Nothing here says who I traveled with then.'],
  ]);
  await none(life, ['who did I travel with', 'who was I in Bergen with'], /Hugo|Priya/u);
});
test('where somebody and I went', async () => {
  await each(life, [
    ['where did Leo and I go', 'By my notes: Lisbon (Jun 2023) and Hvaler (May 2019).'], ['куда мы ездили с Вандой', 'По моим записям: Стокгольм (сентябрь 2016) и Берген (июль 2014).'], ['what trips did I take with mom', /^On Feb 11, 2018 I wrote: A week in Lisbon with Mom/u],
    ['when did I last travel with Leo', /^On Jun 17, 2023 I wrote/u], ['when did Wanda and I first travel together', /^On Jul 3, 2014 I wrote/u], ['how many trips did I take with Wanda', 'At least twice: Stockholm (Sep 2016) and Bergen (Jul 2014).'],
    ['have I ever been to Lisbon with my mom', /^Yes\. On Feb 11, 2018 I wrote/u], ['я была с мамой в Лиссабоне?', /^Да\. 11 февраля 2018/u],
  ]);
  assert.doesNotMatch(say(await life('did I go to Stockholm with Leo')), /^Yes/u);
});
test('somebody who has died or whom I keep out is not brought up', async () => {
  const notes: [string, string, string][] = [['2014-07-03', 'Three days in Bergen with Wanda', 'Rain on all of them.'], ['2016-09-21', 'Leo and I drove to Stockholm', 'The radio had one station.'], ['2018-02-11', 'Hugo came to see me', 'With a kite.'], ['2019-02-11', 'Wanda came to see me', 'With a cake.']];
  const one = small({ today: '2026-12-26', homes: [['Oslo', '2012-01', '2026-12']], people: ['Wanda Moss', 'Leo Hart', 'Hugo Lind'], notes, mine: { 'person:Wanda Moss:gone': '2020', 'person:Hugo Lind:quiet': '1' } as never });
  assert.equal(say(await one('who did I travel with')), 'By my notes: Leo (1 trip).');
  await none(one, ['who came to see me', 'who visited me'], /Wanda|Hugo/u);
  assert.match(say(await one('where did Wanda and I go')), /Bergen/u);
});
