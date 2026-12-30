// Which line is told, and when none is (src/core/nearest.ts, holds.ts): in a long life every common word is in hundreds of lines, so a line
// is weighed before it is told. It has what was asked, by words rarer than chance; it has the kind of answer that was asked for, a sum, a
// reason, a name, a place, how long; and it is about whom and when was asked. The people and everything they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rootOf, whomIn } from '../src/core/closest.ts';
import { marksOf } from '../src/core/mywords.ts';
import { nearest } from '../src/core/nearest.ts';
import { each, lifeOf, none, say, small, type Made } from './small.ts';

const MARKS = marksOf(undefined);

test('forms of a word are one word, and words that only begin alike are not', () => {
  for (const [a, b] of [['lost', 'los'], ['chose', 'choos'], ['bought', 'buy'], ['paid', 'pay'], ['stopped', 'stop']]) assert.equal(rootOf(a), rootOf(b), `${a} ${b}`);
  for (const [a, b] of [['marry', 'mar'], ['завест', 'перевест'], ['приехал', 'переехал']]) assert.notEqual(rootOf(a), rootOf(b), `${a} ${b}`);
});

test('a word of every day is nobody’s name, though many a post begins with it', () => {
  const posts: Made['posts'] = Array.from({ length: 80 }, (_, i) => [`20${10 + (i % 15)}-0${1 + (i % 9)}-11`, i % 2 ? `Первый снег был ${i}, я шла пешком и была первый раз без шапки` : `Купила была не была ${i} тетрадей, потом купила и ручку`] as [string, string]);
  const life = lifeOf({ posts, replies: [['2024-02-02', 'Зоя Лапина', 'ты где', 'дома']] });
  const named = (question: string) => whomIn(question.split(' '), life, MARKS).filter(({ me }) => !me).map(({ said }) => said);
  assert.deepEqual(named('когда я первый раз купила тетрадь'), []);
  assert.deepEqual(named('что писала зоя'), ['зоя']);
});

test('a line that lacks a word of what was asked isn’t told, and stands under the answer', async () => {
  const ask = small({
    posts: [['2016-03-04', 'The ceramics fair was packed, I sold two bowls'], ['2021-08-01', 'Fair weather at last']],
    replies: [['2023-05-06', 'Omar Pell', 'how was the fair', 'loud. the bowls broke on the way']],
  });
  for (const question of ['who drove me to the ceramics fair in march', 'what did the glaze for the bowls cost']) {
    const reply = await ask(question);
    assert.equal(reply.kind, 'unknown', `${question}: ${say(reply)}`);
  }
});

test('how long, how much, why and who are told by a line that says that', async () => {
  const ask = small({
    notes: [
      ['2020-02-01', 'Studio', 'Left the pottery studio after 26 months, on the 3rd of the month'],
      ['2019-06-09', 'Rowing', 'Missed the rowing final: the bridge was up and the bus stood for an hour'],
      ['2022-09-10', 'Kiln', 'The kiln came on September 10, a big day'],
    ],
    replies: [
      ['2021-04-04', 'Tilda Voss', 'who fixed the kiln door', 'Mr Abara did, he took 85 for it'],
      ['2024-01-08', 'Tilda Voss', 'did you quit the choir', 'yes because the bus stopped running at night'],
      ['2024-07-01', 'Зоя Лапина', 'почему ты ушла с танцев', 'потому что колено'],
      ['2024-08-02', 'Зоя Лапина', 'сколько стоили туфли', 'отдала 3200'],
    ],
  });
  await each(ask, [
    ['who fixed the kiln door', /Mr Abara/u],
    ['why did i quit the choir', /bus stopped running/u],
    ['why did i miss the rowing final', /bridge was up/u],
    ['почему я ушла с танцев', /колено/u],
    ['сколько стоили туфли', /3200/u],
  ]);
  // the tenth of the month is no price
  await none(ask, ['how much was the kiln', 'how much did i pay for the kiln'], /September 10, a big day/u);
});

test('what they asked of one thing doesn’t answer another question about it', async () => {
  const ask = small({
    replies: [['2025-03-03', 'Tilda Voss', 'I looked all over the hall. Where are your snow boots?', 'under the bench']],
    said: [['2024-11-20', 'Tilda Voss', '', 'got my snow boots today, finally warm']],
  });
  await each(ask, [['when did i get my snow boots', /Nov 20, 2024/u], ['where are my snow boots', /under the bench/u]]);
});

test('who, when and what of somebody else isn’t told as mine', async () => {
  const ask = small({
    said: [
      ['2023-10-05', 'Rowing crew', 'Bruno Kade', 'I tore my shoulder last night'],
      ['2023-11-05', 'Rowing crew', 'Bruno Kade', 'the shoulder is better, back at the oars'],
    ],
    notes: [['2024-05-05', 'Scarf', 'I finished a scarf from leftover wool']],
    people: ['Nina Orlova'],
  });
  await none(ask, ['when did i tear my shoulder', "when did i finish Nina's scarf"], /tore my shoulder|leftover wool/u);
});

test('the first of a kind isn’t told by the second', async () => {
  const ask = small({
    said: [['2023-09-04', 'Omar Pell', '', 'Lev started second grade today, new backpack and all'], ['2024-03-02', 'Omar Pell', '', 'сдала второй экзамен, осталось чуть-чуть']],
  });
  await none(ask, ['when did Lev start first grade', 'когда я сдала первый экзамен'], /second grade|второй экзамен/u);
  await each(ask, [['when did Lev start second grade', /Sep 4, 2023/u]]);
});

test('my first one of a kind isn’t told by the first of something else, and a price is quoted though it stands far away', async () => {
  const ask = small({
    notes: [['2017-02-06', 'Pell Hall', 'I started as a teacher at Pell Hall and the first bell was broken.']],
    replies: [['2025-02-03', 'Omar Pell', 'did you find a lamp', 'https://shop.example/d/0512 Harbor Floor Lamp with Three Shelves, Reading Lamp for Hall and Kitchen, Black, Foot Switch Included, Easy to Put Together in Minutes. took it for 45 bucks']],
  });
  await none(ask, ['what is my first teachers name'], /Pell Hall/u);
  await each(ask, [['how much was the floor lamp', /45 bucks/u]]);
});

test('the day I got something is told by getting it, and a dose by a number', async () => {
  const ask = small({
    calendar: [['2022-06-20', 'Biscuit rabies shot']],
    said: [['2022-05-02', 'Tilda Voss', '', 'we got a dog!! his name is Biscuit and he ate a shoe'], ['2023-03-03', 'Tilda Voss', '', 'they changed my asthma medicine, i have to breathe it in every night'], ['2022-07-04', 'Tilda Voss', '', 'gave Biscuit his first dose of the worm stuff']],
  });
  await each(ask, [['when did i get Biscuit', /May 2, 2022/u]]);
  await none(ask, ['whats my asthma medicine dose'], /breathe it in/u);
});

test('how many isn’t told by what they cost, nor how long by how far it is', async () => {
  const ask = small({
    replies: [['2024-02-02', 'Omar Pell', 'and the windows?', '260 euros for the windows, 90 for the door']],
    notes: [['2021-05-01', 'Moved to Elm Lake', 'The cabin on Elm Lake is two hours from town, and quiet.']],
  });
  await none(ask, ['how many windows did we order', 'how long did i live on Elm Lake'], /260|two hours/u);
});

test('a note that is about it as a whole comes before a line with one word of it', async () => {
  const ask = small({
    notes: [
      ['2018-01-09', 'I lost my wallet', 'I left it on the tram and never saw it again.'],
      ['2015-05-20', 'The market in the rain', 'I bought plums, and the man who sold them had a wallet made of fish skin.'],
    ],
  });
  await each(ask, [['when did i lose my wallet', /Jan 9, 2018/u]]);
});

test('of a long day only the part that answers is told', async () => {
  const day = '1. Slept until ten and cleaned the stove. 2. Answered all the letters that had been waiting since the fair, which took the whole morning and most of my patience. 3. Tilda brought back the ladder and stayed for soup. 4. Paid 140 for the new saddle, because the old one was split. 5. Read in the bath.';
  const ask = small({ diary: [['2025-02-14', day]] });
  for (const [question, has] of [['how much was the saddle', /140 for the new saddle/u], ['who brought back the ladder', /Tilda brought back the ladder/u]] as const) {
    const told = say(await ask(question));
    assert.match(told, has, question);
    assert.ok(told.length < 330, told);
  }
});

test('the same thing said every week is one line among the nearest', () => {
  const life = lifeOf({
    said: [...Array.from({ length: 12 }, (_, i): [string, string, string, string] => [`2024-${String(i + 1).padStart(2, '0')}-07`, 'Omar Pell', '', `dont forget the recycling its the ${i + 1}th`]), ['2024-06-20', 'Omar Pell', '', 'the recycling truck knocked over our fence']],
  });
  const near = nearest('what did the recycling truck do', life, MARKS, 10);
  assert.match(near[0].entry.text, /knocked over/u);
  assert.equal(near.filter(({ entry }) => /dont forget/u.test(entry.text)).length, 1);
});

test('a two-figure year after a season or a month is a year', () => {
  const life = lifeOf({ posts: [['2019-07-02', 'Сплавлялись по реке на байдарках'], ['2024-07-02', 'Сплавлялись по реке, байдарки текут']] });
  assert.equal(nearest('где мы сплавлялись летом 19', life, MARKS, 3)[0].entry.day, '2019-07-02');
});
