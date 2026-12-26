// "When did I search for a cello for the first time?": the words of the question aren't the words of the search.

import { test } from 'node:test';

import { each, irene, none, small } from './small.ts';

const lines: [string, string][] = [['2021-03-04', 'how to repair a zither'], ['2022-05-06', 'zither strings'], ['2023-07-08', 'zither lessons near me'], ['2023-08-08', 'the first time i cooked'], ['2022-01-02', 'цитра уроки'], ['2024-01-02', 'купить струны для цитры']];
const ask = small({ searches: lines });

test('first, last, ever and at all', async () => {
  const [first, last] = [/“how to repair a zither” in March 2021/u, /“zither lessons near me” in July 2023/u];
  await each(ask, [
    ['When did I first search for a zither?', first],
    ['When did I search for a zither for the first time?', first],
    ['When was the first time I searched for a zither?', first],
    ['When did I last search for a zither?', last],
    ['When did I search for a zither for the last time?', last],
    ['Did I ever search for a zither?', /zither/u],
    ['Did I search for a zither at all?', /zither/u],
    ['How many times did I search for a zither?', /^3 times, first in March 2021 and last in July 2023\.$/u],
    ['Когда я впервые искала цитру?', /«цитра уроки»/u],
    ['Когда я искала цитру в последний раз?', /«купить струны для цитры»/u],
    ['Искала ли я вообще цитру?', /цитр/u],
  ]);
  await each(irene(), [
    ['When did I search for a cello for the first time?', 'I searched for “cello leise üben” in July 2024.'],
    ['When did I search for tennis for the last time?', 'I searched for “tennis for beginners” in January 2026.'],
  ]);
});

test('what I never searched for stays that', async () => {
  await each(ask, [
    ['When did I search for golf for the first time?', '? No search of mine here has these words.'],
    ['Did I ever search for golf?', '? No search of mine here has these words.'],
    ['How many times did I search for golf?', /^\? /u],
    ['Когда я впервые искала гольф?', '? Таких слов в моих запросах здесь нет.'],
  ]);
  await none(ask, ['When did I play a zither for the first time?', 'When did I hear a zither for the last time?', 'Did I ever buy a zither?', 'How many times did I play the zither?'], /^\d+ times/u);
});
