// One person has one place in my family (src/core/oneplace.ts): what my own words say of somebody stands above a guess from a chat, and
// a word said in fun makes nobody my child. Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lifeOf, say, small, type Made } from './small.ts';
import { marksOf } from '../src/core/mywords.ts';
import { mayBe, type Place } from '../src/core/oneplace.ts';
import { whosIn } from '../src/core/relatives.ts';

const today = '2026-12-27';
type Talk = [day: string, person: string, theirs: string, mine: string][];
const day = (i: number) => `20${18 + (i % 8)}-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 27)).padStart(2, '0')}`;
const chat = (who: string, n: number): Talk => Array.from({ length: n }, (_, i) => [day(i), who, `the ferry is late again, number ${i}`, 'ok']);
const STRAY: Talk = [['2021-03-02', 'Hugo Lind', 'Mom where did she say they park', 'by the pier'], ['2022-05-09', 'Hugo Lind', 'mom what a hat', 'straw'], ['2024-08-11', 'Hugo Lind', 'mom what a voice', 'she is'], ['2023-02-10', 'Hugo Lind', 'who was that', "thats my girl"]];
const child = (who: string): Talk => [...chat(who, 40), ['2020-01-02', who, 'mom can you pick me up', 'yes my girl'], ['2020-02-02', who, 'mom where is my jacket', 'closet'], ['2021-03-02', who, 'mom, i passed', 'thats my girl']];
/** Who a family word is, as every rule and the check hear it. */
const known = (made: Made, word: string): string | null => { const at = lifeOf({ today, ...made }); const [who] = whosIn([word], at, marksOf(at.mine)); return who?.name ?? null; };
const ask = async (made: Made, question: string) => say(await small({ today, ...made })(question));
const NOBODY = /^\? /u;

test('my husband is not my daughter', async () => {
  for (const made of [
    { notes: [['2015-07-18', 'Hugo and I got married', 'A small registry office, pancakes after.']] }, { diary: [['2016-07-18', 'A year since Hugo and I got married.']] }, { mine: { 'person:Hugo Lind:is': 'my husband' } },
    { calendar: [['2026-04-09', "Hugo's birthday (husband)"]] }, { notes: [['2026-10-02', 'My answer to “Who is Hugo to me?”', 'my husband']] }, { posts: [['2019-10-02', 'Soup with my husband Hugo at the pier.']] },
  ] as Made[]) {
    // by the chat alone she could be meant: they call me "mom" often enough
    const talk = [...child('Hugo Lind'), ...STRAY];
    assert.equal(known({ ...made, replies: talk }, 'daughter'), null, JSON.stringify(made));
    assert.equal(known({ ...made, replies: talk }, 'child'), null);
    assert.match(await ask({ ...made, replies: talk }, 'Who is my daughter?'), NOBODY);
  }
  // nor by a few stray lines, with no note at all
  assert.equal(known({ replies: [...chat('Hugo Lind', 3000), ...STRAY] }, 'daughter'), null);
});

test('who calls me mom or dad is my child, and stays it beside a husband', async () => {
  assert.equal(known({ replies: child('Vera Holm') }, 'daughter'), 'Vera Holm');
  // a grown one, who writes of her own baby all the time
  assert.equal(known({ replies: [...child('Vera Holm'), ...chat('Vera Holm', 30).map(([on, who], i): Talk[number] => [on, who, `the baby slept, day ${i}`, 'good'])] }, 'daughter'), 'Vera Holm');
  assert.equal(known({ notes: [['2015-07-18', 'Hugo and I got married', 'Pancakes.']], replies: [...chat('Hugo Lind', 3000), ...STRAY, ...child('Vera Holm')] }, 'daughter'), 'Vera Holm');
  assert.equal(known({ replies: [...chat('Лёва', 40), ['2020-01-02', 'Лёва', 'пап, я дома', 'молодец, сынок'], ['2020-02-02', 'Лёва', 'пап, купи клей', 'куплю'], ['2021-03-02', 'Лёва', 'папа, где ключи', 'сынок, на крючке']] }, 'сын'), 'Лёва');
  assert.match(await ask({ replies: child('Vera Holm') }, 'Who is my daughter?'), /it’s Vera Holm\.$/u);
  const both: Made = { replies: [...child('Vera Holm'), ...chat('Leo Brooks', 40), ['2020-01-02', 'Leo Brooks', 'mom can you pick me up', 'yes my boy'], ['2020-02-02', 'Leo Brooks', 'mom where is my jacket', 'closet'], ['2021-03-02', 'Leo Brooks', 'mom, i passed', 'thats my boy'], ['2021-05-02', 'Omar Reyes', 'the kids ate all the plums', 'whose kids?']] };
  assert.match(await ask(both, 'Who are my kids?'), /it’s Leo Brooks and Vera Holm\.$/u);
  assert.match(await ask({ replies: [...chat('Omar Reyes', 40), ['2021-05-02', 'Omar Reyes', 'the kids ate all the plums', 'whose kids?']] }, 'who are my kids'), NOBODY);
  // two of them, and nobody can be meant
  assert.equal(known({ replies: [...child('Vera Holm'), ...child('Kate Moss')] }, 'daughter'), null);
  // a note names my daughter: another one by the chats alone is a guess against it
  assert.equal(known({ notes: [['2021-03-03', 'Band', 'My daughter Kate plays the drums.']], replies: [...child('Vera Holm'), ...chat('Kate Moss', 20)] }, 'daughter'), null);
});

test('said in fun or tenderly, it makes nobody my child', () => {
  const fun = (lines: [string, string][], more: Made = {}) => known({ ...more, replies: [...chat('Omar Reyes', 60), ...lines.map(([theirs, mine], i): Talk[number] => [`202${i}-04-0${i + 1}`, 'Omar Reyes', theirs, mine])] }, 'son');
  assert.equal(fun([['ok mom', 'wear the scarf'], ['yes mom', 'I mean it'], ['ok, mom', 'eat something'], ['ok mom', 'thats my boy']]), null);
  assert.equal(fun([['mom, i ate it all lol', 'thats my boy'], ['mom look at me haha', 'thats my boy'], ['mom, can i go 😂', 'my boy']]), null);
  assert.equal(fun([['I am 50 today', 'happy birthday son 😂']]), null);
  assert.equal(fun([['daddy, come home', 'my boy'], ['daddy, i miss you babe', 'my boy'], ['daddy, can you call', 'my boy'], ['night babe', 'night babe'], ['babe?', 'here']]), null);
  // my own words leave no room
  const plain: [string, string][] = [['mom, can i go', 'go, my boy'], ['mom, i am late', 'run'], ['mom, where are the keys', 'my boy, on the hook']];
  assert.equal(fun(plain), 'Omar Reyes');
  for (const more of [{ mine: { 'person:Omar Reyes:is': 'a friend from school' } }, { notes: [['2026-10-02', 'My answer to “Do I have children?”', 'No, none.']] }, { diary: [['2025-10-02', "We don't have kids and we like it that way."]] }, { notes: [['2022-10-02', 'Row', 'My brother Omar rows on Sundays.']] }] as Made[]) assert.equal(fun(plain, more), null, JSON.stringify(more));
  // "no children yet" from long before
  assert.equal(fun(plain, { diary: [['2004-10-02', "We don't have kids yet."]] }), 'Omar Reyes');
});

test('my mother, who tells of hers, is not my child', () => {
  const replies: Talk = [...chat('Нина Линд', 40), ['2020-01-02', 'Нина Линд', 'мамуля всегда солила огурцы сама', 'мам, а рецепт есть?'], ['2020-02-02', 'Нина Линд', 'мамочка моя так говорила', 'мам, позвоню вечером'], ['2021-03-02', 'Нина Линд', 'мама, я помню, не любила гостей', 'мам, ты дома?'], ['2021-04-02', 'Нина Линд', 'красиво получилось', 'мам, а у соседки дочь рисует']];
  assert.equal(known({ replies }, 'дочь'), null);
});

test('a chat I call Daddy or Bro is what my own words say', () => {
  assert.equal(known({ mine: { 'person:Daddy:is': 'my husband' }, replies: chat('Daddy', 20) }, 'dad'), null);
  assert.equal(known({ mine: { 'person:Bro:is': 'a friend from rowing' }, replies: chat('Bro', 20) }, 'brother'), null);
  assert.equal(known({ replies: chat('Dad', 20) }, 'dad'), 'Dad');
  assert.equal(known({ mine: { 'person:Dad:is': 'my best friend and my father' }, replies: chat('Dad', 20) }, 'dad'), 'Dad');
});

test('a cat is no daughter', async () => {
  assert.match(await ask({ posts: [['2022-05-02', 'We adopted a cat, Pixel, from the harbor shelter.'], ['2023-05-02', 'My daughter Pixel knocked the vase over again.']] }, 'Who is my daughter?'), NOBODY);
  assert.match(await ask({ diary: [['2022-05-02', 'Взяли из приюта кошку, назвали Плюша.'], ['2023-05-02', 'Моя дочка Плюша опять спит на клавиатуре.']] }, 'Кто моя дочка?'), NOBODY);
  assert.match(await ask({ posts: [['2022-05-02', 'We adopted a cat, Pixel, from the harbor shelter.'], ['2023-05-02', 'My daughter Kate won the regatta.']] }, 'Who is my daughter?'), /My daughter Kate won the regatta/u);
  assert.match(await ask({ posts: [['2023-05-02', 'My daughter Kate brought home a dog. The dog Kate found is huge. Kate is our dog walker now.']] }, 'Who is my daughter?'), /My daughter Kate brought home a dog/u);
});

test('whose father, whose teacher: a word for somebody through another is read to its end', () => {
  const place = (who: string, page: string, one: Place): boolean => mayBe(one, who, lifeOf({ today, replies: chat(who, 5), mine: { [`person:${who}:is`]: page } }));
  for (const page of ["my mother's father, born in 1933", 'папа мамы', 'мамин папа', 'отец моей мамы']) {
    assert.ok(place('Omar Reyes', page, 'grandpa'), page);
    assert.ok(!place('Omar Reyes', page, 'dad') && !place('Omar Reyes', page, 'son'), page);
  }
  for (const page of ["my daughter's teacher", "my husband's sister", 'учительница дочери', 'сестра мужа', "my son's wife", 'жена брата']) assert.ok(!place('Vera Holm', page, 'daughter') && !place('Vera Holm', page, 'child'), page);
  for (const page of ['my daughter', "my daughter, a teacher", 'моя дочь, учится на врача', 'дочь']) assert.ok(place('Vera Holm', page, 'daughter') && !place('Vera Holm', page, 'sister'), page);
  // the teacher of my daughter is not the daughter my notes name, so a daughter by the chats stays one
  assert.equal(known({ replies: [...child('Vera Holm'), ...chat('Priya Nair', 5)], mine: { 'person:Priya Nair:is': "my daughter's teacher" } }, 'daughter'), 'Vera Holm');
  assert.equal(known({ replies: chat('Hugo Lind', 5), calendar: [['2026-04-09', "My husband's birthday, Hugo"]] }, 'daughter'), null);
});
