// A line is held against the question in the same words the search found it by (src/core/holds.ts with lookedfor.ts): in the other language,
// with a slip, or with what the next message adds. And what is only near stays untold. The people and everything they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { linesToChoose } from '../src/core/choose.ts';
import { marksOf } from '../src/core/mywords.ts';
import { lifeOf, say, small, type Made } from './small.ts';

const MARKS = marksOf(undefined);
const NOISE: Made['replies'] = [
  ['2022-01-05', 'Omar Reyes', 'bus is late again', 'take the next one'], ['2022-02-06', 'Omar Reyes', 'soup or pizza', 'pizza'], ['2022-03-07', 'Вера', 'ты дома?', 'да, пью чай'],
  ['2022-04-08', 'Вера', 'во сколько завтра', 'в семь у входа'], ['2022-05-09', 'Priya Nair', 'you up', 'barely'], ['2022-06-10', 'Priya Nair', 'send the pdf', 'sent'],
];
const made = (more: Made): Made => ({ ...more, replies: [...(NOISE ?? []), ...(more.replies ?? [])] });
const ask = (life: Made) => { const its = small(made(life)); return async (question: string) => say(await its(question)); };
const passed = (life: Made, question: string): string => linesToChoose(question, lifeOf(made(life)), MARKS).map(({ reply }) => reply.say).join('\n');

test('a line in the other language is told when it has everything that was asked', async () => {
  const told = ask({ notes: [['2024-01-06', 'Rink', 'I broke my arm on the skating rink, the left one'], ['2023-10-02', 'Зонт', 'забыла зонт в поезде, третий за осень']] });
  assert.match(await told('когда я сломала руку'), /broke my arm on the skating rink/u);
  assert.match(await told('where did i forget my umbrella'), /забыла зонт в поезде/u);
});

test('the town that is asked about is no name that answers, in either alphabet', async () => {
  const told = ask({ diary: [['2024-07-02', 'В Осло поезд пришел ночью, а в отеле пахло хвоей и мокрыми зонтами.']] });
  assert.doesNotMatch(await told('what was the hotel in oslo called'), /пахло хвоей/u);
});

test('what a line lacks may stand in the next message, whoever wrote it', async () => {
  const life: Made = {
    said: [
      ['2025-03-19', 'Hugo Lind', '', 'did i leave my keys at yours. i cant find them anywhere'],
      ['2026-09-16', 'Omar Reyes', 'Omar Reyes', 'the fire inspector is HERE'], ['2026-09-16', 'Omar Reyes', '', 'we passed. 94'],
    ],
    replies: [['2025-03-20', 'Hugo Lind', 'nope, looked twice', 'found them, they were in the bread box']],
  };
  assert.match(await ask(life)('where were my keys that time'), /cant find them anywhere” Then Hugo Lind wrote: “nope, looked twice” I answered: “found them, they were in the bread box”/u);
  assert.match(passed(life, 'how many points did the fire inspector give us'), /fire inspector is HERE” Then I wrote: “we passed\. 94”/u);
});

test('what a rule said nothing to stays unsaid, and the nearest lines are shown under it', async () => {
  const its = small(made({ replies: [['2025-06-10', 'Priya Nair', 'my aunt had a kidney stone, i am at the hospital with her', 'oh no. call me']] }));
  const reply = await its('when did my aunt have a kidney stone');
  assert.equal(reply.kind, 'unknown', say(reply));
  const price = small(made({ said: [['2025-05-01', 'Omar Reyes', '', 'the tent is here!'], ['2025-05-01', 'Omar Reyes', '', '30 dollars']] }));
  assert.doesNotMatch(say(await price('how much was the tent')), /30 dollars/u);
});

test('what something is, and what it cost, are told by the line that says so', async () => {
  const told = ask({ posts: [['2018-02-28', 'Выучила слово на рынке. Бурлянка – это суп из крапивы с яйцом'], ['2019-08-11', 'мечтаю о байдарке. самая простая 45000 рублей, копилка смеется']] });
  assert.match(await told('что такое бурлянка'), /суп из крапивы/u);
  assert.match(await told('сколько стоила байдарка'), /45000/u);
});

test('who came is not told by somebody who only wants to come', async () => {
  const told = ask({ replies: [['2026-12-15', 'Вера', 'Хочу к вам в мае приехать, если отпустят', 'приезжай!! я все оплачу']], said: [['2023-05-04', 'Омар', '', 'нина приехала!!! сидим на балконе и едим вишню']] });
  assert.doesNotMatch(await told('кто приезжал ко мне в гости'), /Хочу к вам/u);
});

test('whom I keep out and who has died don’t come in with a next message or another language', async () => {
  const life: Made = {
    said: [['2024-03-01', 'Cole Marsh', '', 'i cant find my compass'], ['2024-06-01', 'Boat club', '', 'i cant find my compass, the brass one'], ['2024-06-01', 'Boat club', 'Cole Marsh', 'your compass was in my truck']],
    replies: [['2024-03-01', 'Cole Marsh', 'found it', 'it was in the locked drawer'], ['2024-04-02', 'Ada Finch', 'компас лежал у меня в шкафу', 'спасибо']],
    mine: { 'person:Cole Marsh:quiet': 'yes', 'person:Ada Finch:gone': 'yes' },
  };
  const all = `${await ask(life)('where was my compass')}\n${linesToChoose('where was my compass', lifeOf(made(life)), marksOf(life.mine)).map(({ reply }) => reply.say).join('\n')}`;
  assert.doesNotMatch(all, /truck|locked drawer|шкафу/u);
});

test('any number is no size, a friend is no cafe, and one word in the other language is not enough to tell by', async () => {
  const told = ask({
    notes: [['2024-01-05', 'Tent', 'pitched the new tent, 3 by 4 meters and no holes'], ['2024-02-05', 'Kiln', 'the kiln came with 88 bricks'], ['2024-06-25', 'Ужин', 'уха в кафе с Омаром у порта Осло'], ['2024-07-25', 'Bergen', 'breakfast at the Cafe Aurora in Bergen'], ['2023-05-05', 'Match', 'Priya got a yellow card for arguing']],
    replies: [['2022-04-08', 'Омар', 'во сколько завтра', 'в семь у входа']],
  });
  assert.match(await told('how big is the tent'), /3 by 4 meters/u);
  assert.doesNotMatch(await told('how big is the kiln'), /88/u);
  assert.match(await told('как называется кафе в бергене'), /Aurora/u);
  assert.doesNotMatch(await told('whats the cafe in oslo called'), /с Омаром/u);
  assert.doesNotMatch(await told('где моя карта'), /yellow/u);
});
