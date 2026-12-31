// "What did I write about ...?", dreams, what I learned, and the last time at the doctor's (src/core/iwrote.ts). Everybody here is made up.

import { test } from 'node:test';

import { each, none, small } from './small.ts';

const life = small({
  today: '2026-12-26', people: ['Wanda Moss', 'Leo Hart'],
  notes: [
    ['2012-05-06', 'The mountain behind the school', 'We gave it a name of our own.'], ['2017-07-04', 'I learned to juggle', 'Three lemons.'], ['2019-02-12', 'A mountain on a stamp', 'Wanda sent it.'], ['2024-03-13', 'I learned to whistle', 'With two fingers.'],
    ['2020-10-01', 'The goats of Hvaler', 'Eleven goats on the pier, and a goat in the shop.'], ['2023-08-19', 'Somebody beat up a goat', 'I called the farm.'], ['2025-04-27', 'Bought goat cheese', ''],
    ['2022-01-17', 'I went to the dentist', 'She hums.'], ['2025-09-08', 'Leo went to the dentist', 'He came back quiet.'],
  ],
  diary: [['2021-06-15', 'I had a dream about a train full of pears.'], ['2023-11-22', 'Сегодня снился поезд, и он пел.']],
  posts: [['2026-02-03', 'горы зимой']],
  replies: [['2026-05-20', 'Wanda Moss', 'i dreamed about a mountain', 'lucky you']],
});
test('what I wrote about something: how much, since when, and a line that is about it', async () => {
  await each(life, [
    ['what did I write about mountains?', /^3 lines of mine here are about mountains, from 2012 to 2026\. On Feb 12, 2019 I wrote: A mountain on a stamp/u],
    ['что я писала про горы', /^Здесь 3 мои записи про горы, с 2012 по 2026 год\. /u],
    ['what did I write about juggling', /^On Jul 4, 2017 I wrote: I learned to juggle/u],
  ]);
  await none(life, ['what did I write about mountains?', 'what did I dream about?'], /lucky you|Wanda wrote/u);
});
test('what hurts is not told first', async () => {
  await each(life, [['what did I write about goats', /^\d lines of mine here are about goats, from 2020 to 2025\. On Oct 1, 2020 I wrote: The goats of Hvaler/u]]);
});
test('what I dreamed about, and what I learned', async () => {
  await each(life, [
    ['what did I dream about?', /^2 lines of mine here are about my dreams, from 2021 to 2023\. On Nov 22, 2023 I wrote: Сегодня снился поезд/u], ['что мне снилось в 2021', /^15 июня 2021, мои слова: «I had a dream about a train/u],
    ['what have I learned?', /^2 lines of mine here are about what I learned, from 2017 to 2024\. On Mar 13, 2024 I wrote: I learned to whistle/u],
  ]);
});
test('the last time at the dentist is mine, and not Leo’s', async () => {
  await each(life, [['when did I last go to the dentist', /^On Jan 17, 2022 I wrote: I went to the dentist/u], ['когда я последний раз была у стоматолога', /^17 января 2022/u]]);
  await none(life, ['when did I last see a doctor'], /Leo/u);
  const sat = small({ today: '2026-12-26', diary: [['2023-04-04', 'I went to the dentist, all fine.'], ['2024-08-18', 'Spent the whole morning at the dentist with a crossword.'], ['2024-10-01', 'Leo spent an hour at the dentist.']], people: ['Leo Hart'] });
  await each(sat, [['When was I last at the dentist?', /^On Aug 18, 2024 I wrote: Spent the whole morning/u]]);
});
test('a present I gave is told by its own sentence, and what somebody else gave is not mine', async () => {
  const one = small({
    today: '2026-12-26', people: ['Mom', 'Leo Hart'], notes: [['1951-05-14', "Mom's birthday", ''], ['1980-09-30', "Leo's birthday", '']],
    diary: [
      ['2026-05-12', 'Rain since breakfast, and the bus was late again. Looked for a present for Mom in three shops.'], ['2026-05-13', 'No milk at home. I ordered a cake for Mom\'s birthday, the one with plums. Then I slept through the news.'],
      ['2026-09-30', "Leo's birthday. Hugo gave him a kite, and I had a cold all day, so I read about ships and went to bed at eight."],
    ],
  });
  await each(one, [['What did I give Mom for her birthday?', /^On May 13, 2026 I wrote: “I ordered a cake for Mom's birthday, the one with plums/u]]);
  await none(one, ['What did I give Mom for her birthday?'], /milk|bus was late/u);
  await none(one, ['What did I give Leo for his birthday?'], /kite|ships/u);
});
