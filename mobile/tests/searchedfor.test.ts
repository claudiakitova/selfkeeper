// "When did I search for a cello for the first time?": the words of the question aren't the words of the search.

import assert from 'node:assert/strict';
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

const online = small({
  searches: [
    ['2024-07-02', 'small blue sofa'], ['2024-07-09', 'blue sofa delivery'], ['2022-11-03', 'flights oslo lisbon'], ['2024-04-05', 'cheap flights lisbon'], ['2025-06-01', 'student visa norway requirements'], ['2019-03-02', 'love songs piano'], ['2023-05-02', 'love island cast'],
    ['2021-02-02', 'best laptop for students'], ['2021-02-03', 'apartment keys copy near me'], ['2020-02-02', 'funeral flowers'], ['2018-08-04', 'расстояние от Осло до Бергена'], ['2022-04-05', 'электронная подпись как получить'], ['2023-09-01', 'красная фасоль калорийность'],
    ['2026-03-03', 'sk-proj-4fJ9xQ2mV7bT1zR8'], ['2026-03-04', '219-09-9999'], ['2026-03-05', 'rye bread recipe'], ['2020-05-05', 'omar sharif films'], ['2023-03-03', 'rye starter'], ['2023-05-03', 'rye starter'],
  ],
  notes: [['2024-08-01', 'The sofa came', 'It is green after all']], said: [['2023-01-02', 'Omar Reyes', '', 'I am looking for a piano teacher']],
});

test('what I was looking for is told from my searches, as a search, when my lines don’t say', async () => {
  await each(online, [
    ['when was i looking for a blue sofa', 'I searched for “small blue sofa” in July 2024.'],
    ['when was I shopping for a sofa?', /^I searched for “.*blue sofa.*” in July 2024\.$/u],
    ['when did i look into a student visa for norway', 'I searched for “student visa norway requirements” in June 2025.'],
    ['when was i looking at flights to lisbon', 'I searched for “flights oslo lisbon” in November 2022 and for “cheap flights lisbon” in April 2024.'],
    ['when did i start looking at flights to lisbon', 'I searched for “flights oslo lisbon” in November 2022.'],
    ['when was i reading about rye starter', 'I searched for “rye starter” in March 2023 and in May 2023.'],
    ['when did i last look at flights to lisbon', 'I searched for “cheap flights lisbon” in April 2024.'],
    ['what was i looking for in march 2026', 'In March 2026 I searched for “rye bread recipe”.'],
    ['когда я смотрела расстояние от осло до бергена', 'Запрос «расстояние от Осло до Бергена» был в августе 2018 года.'],
    ['когда я узнавала про электронную подпись', 'Запрос «электронная подпись как получить» был в апреле 2022 года.'],
  ]);
  // a line of mine comes first
  await each(online, [['when was i looking for a piano teacher', /Jan 2, 2023/u]]);
});

test('a search says nothing of what I have, what I am or where I was', async () => {
  await none(online, ['what laptop do i have', 'which laptop did i buy', 'did i fly to lisbon', 'when did i fly to lisbon', 'do i have a visa', 'what sofa do i have', 'when was i looking for my keys', 'when was i looking for love', 'when was i looking for him', 'when was i looking for omar', 'какой у меня ноутбук', 'когда я искала себя', 'когда я смотрела фильм про осло', 'whose funeral was it', 'when was i looking at flowers'], /search|запрос|laptop for students|flights|norway|sharif/iu);
});

test('a key and a number pasted into a search are never told', async () => {
  for (const question of ['what did i search for in march 2026', 'what was i looking for in march 2026', 'did i ever search for sk-proj', 'did i search for 219-09-9999', 'when did i look into sk-proj-4fJ9xQ2mV7bT1zR8', 'what is my social security number', 'what is my api key'])
    assert.doesNotMatch(JSON.stringify(await online(question)), /4fJ9xQ|219-09/u, question);
});

/** Searches I would tell nobody, among others; all invented. */
const HARD = [['2022-06-02', 'how to leave my husband'], ['2022-06-03', 'lump in breast'], ['2022-06-04', 'eulogy for a father'], ['2022-06-05', 'am i an alcoholic'], ['2022-07-02', 'how to throw up after eating'], ['2022-07-03', 'муж бьет что делать'], ['2022-07-04', 'некролог'], ['2022-08-05', 'ivf clinic prices'], ['2022-08-06', 'payday loan bad credit']] as [string, string][];
const quiet = small({ searches: [...HARD, ['2022-06-06', 'garden chairs'], ['2022-07-05', 'синие шторы'], ['2021-04-02', 'flowers for grandpa']] });

test('a hard search stands in no list, and nothing says that one was left out', async () => {
  await each(quiet, [
    ['what was i looking for in june 2022', 'In June 2022 I searched for “garden chairs”.'], ['what did i search for in june 2022', 'In June 2022 I searched for “garden chairs”.'],
    ['что я искала в июле 2022', 'Мои запросы в июле 2022 года: «синие шторы».'],
  ]);
  for (const question of ['what did i search for', 'what did i google in 2022', 'what did i search for most', 'what was i looking for in july 2022', 'what was i looking for in august 2022', 'what did i search for in august 2022', 'what happened in august 2022', 'what was i doing in june 2022', 'что я гуглила', 'что я гуглила в июне 2022', 'что было в июле 2022']) {
    const reply = JSON.stringify(await quiet(question));
    for (const [, query] of HARD) assert.ok(!reply.includes(query), `${question}: ${query}`);
    assert.doesNotMatch(reply, /left out|hidden|private|not (?:shown|listed)|скрыт|не показ/iu, question);
  }
});

test('it is told when I ask for that very thing by its word', async () => {
  await each(quiet, [['when was i looking into ivf', 'I searched for “ivf clinic prices” in August 2022.'], ['did i search for ivf', 'I searched for “ivf clinic prices” in August 2022.'], ['when was i looking into a payday loan', 'I searched for “payday loan bad credit” in August 2022.']]);
  await none(quiet, ['when was i looking for clinic prices', 'did i look for a husband', 'when was i looking for a father', 'when was i looking for a husband', 'when was i looking for grandpa', 'when was i looking for a clinic', 'когда я искала мужа', 'did i search for a husband'], /search(?:ed)? for “|запрос «/iu);
});

test('somebody who has died, and somebody I keep out, are in it only as elsewhere', async () => {
  const searches: [string, string][] = [['2021-04-02', 'gift for vera lind'], ['2021-04-04', 'garden chairs'], ['2021-05-02', 'omar reyes concert']];
  const [gone, out] = [small({ searches, people: ['Vera Lind', 'Omar Reyes'], mine: { 'person:Vera Lind:gone': '1' } }), small({ searches, people: ['Vera Lind', 'Omar Reyes'], mine: { 'person:Omar Reyes:quiet': '1' } })];
  await each(gone, [['what was i looking for in april 2021', 'In April 2021 I searched for “garden chairs”.'], ['when was i looking for a gift for vera', 'I searched for “gift for vera lind” in April 2021.']]);
  await none(gone, ['when was i looking for a gift', 'did i search for a gift'], /vera/iu);
  await none(out, ['what was i looking for in may 2021', 'when was i looking for a concert', 'did i search for omar', 'when was i looking for omar reyes concert'], /omar reyes concert/iu);
});
