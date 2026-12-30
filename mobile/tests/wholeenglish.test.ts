// A Russian question read as a whole English one, for the notes I wrote in English (src/core/wholeenglish.ts), and my own line that names a
// favorite, in either language (src/core/favorites.ts). Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { favoriteAsked } from '../src/core/favorites.ts';
import { wholeEnglish } from '../src/core/wholeenglish.ts';
import { each, none, small } from './small.ts';

const people = ['Wanda Moss', 'Leo Hart', 'Mom'];
test('a Russian question as somebody would ask it in English', async () => {
  const at = { people: people.map((name) => ({ name, group: false, messages: 500 })), found: [] } as unknown as Parameters<typeof wholeEnglish>[1];
  for (const [question, said] of [
    ['когда я красила волосы', 'When did I dye my hair?'], ['когда было наводнение', null], ['когда было землетрясение?', 'When was the earthquake?'], ['когда мы с Лео поженились', 'When did Leo and I get married?'],
    ['когда мама приезжала в Осло', 'When did my mom come to Oslo?'], ['когда приезжала мама', 'When did my mom come?'], ['Когда я последний раз ходила на концерт?', 'When did I last go to concert?'], ['когда я познакомился с Вандой', 'When did I meet Wanda?'],
    ['о чем была моя диссертация', 'What was my dissertation about?'], ['кто мой любимый писатель', 'Who is my favorite writer?'], ['когда началась война', 'When did the war start?'], ['когда я бросил курить', 'When did I quit smoking?'],
    ['когда я крокозябрил шушпанчик', null], ['сколько стоит хлеб', null], ['when did I move', null],
  ] as const) assert.equal(wholeEnglish(question, at)?.said ?? null, said, question);
});
test('a note in English is found by a question in Russian, when its title has all that was asked', async () => {
  const life = small({
    today: '2026-12-26', people,
    notes: [
      ['2009-10-02', 'I quit smoking on the night ferry', 'The lighter went to the gulls.'], ['2017-08-23', 'Mom came to see me in Oslo', 'She brought a jar of cherries.'],
      ['2014-06-11', 'The earthquake woke the whole street', 'The cups rang.'], ['2019-09-19', 'A long week', 'I read about a horse on the train and lost my scarf.'],
    ],
    posts: [['2021-02-08', 'Маме бы понравилось в Осло зимой, сижу и думаю об этом']],
  });
  await each(life, [
    ['когда я бросил курить', /^2 октября 2009, мои слова: «I quit smoking on the night ferry/u], ['когда мама приезжала в осло', /^23 августа 2017, мои слова: «Mom came to see me in Oslo/u], ['когда было землетрясение', /^11 июня 2014/u],
  ]);
  await none(life, ['когда я каталась на лошади', 'когда я потеряла телефон'], /scarf|horse/u);
});
test('which questions ask for a favorite', () => {
  for (const question of ['what is my favorite movie', "who's my favorite writer?", 'какой мой любимый фильм', 'Кто мой самый любимый писатель?', 'what is my all-time favorite song']) assert.ok(favoriteAsked(question), question);
  for (const question of ["what is Leo's favorite movie", 'какой любимый фильм у лео', 'my favorite', 'what is my favorite emoji', 'when did i see my favorite movie']) assert.equal(favoriteAsked(question), null, question);
});
test('a favorite is told by my line that names it, in either language', async () => {
  const life = small({
    today: '2026-12-26', people,
    posts: [
      ['2016-03-29', 'мой любимый фильм это "Маяк на краю", с ледоколом'], ['2018-07-30', 'Ромашки - мои любимые цветы, и точка'], ['2020-05-06', 'Leo says his favorite song is the one about the ferry'],
      ['2015-12-01', 'my favorite book, and I will argue about it with everybody here, is "The Lantern Keeper", from the first page to the last one with the burned corner'],
    ],
    notes: [['1998', 'My favorite writer was Astrid Holm', 'Her books smelled of the school cellar.']],
    replies: [['2024-01-03', 'Wanda Moss', 'твой любимый фильм опять идет, про пчел', 'бегу']],
  });
  await each(life, [
    ['what is my favorite movie', /Маяк на краю/u], ['какой мой любимый фильм', /^29 марта 2016, мои слова: «мой любимый фильм это "Маяк на краю", с ледоколом»$/u], ['what is my favorite book', /The Lantern Keeper/u], ['какая моя любимая книга', /The Lantern Keeper/u],
    ['кто мой любимый писатель', /Astrid Holm/u], ['what is my favorite flower', /Ромашки/u],
  ]);
  await none(life, ['what is my favorite color', 'какой мой любимый цвет', 'what is my favorite song'], /Ромашки|ferry/u);
});
