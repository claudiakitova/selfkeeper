// A note that only asks is no answer (src/core/onlyasked.ts), a question about a year still to come is not offered (ask.ts: examples), and the
// day I wrote to somebody last, long after their own last words, is no day of ours (known.ts). The people and their lines are made up.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { examples, NO_MARKS } from '../src/core/ask.ts';
import { firstAnswer } from '../src/core/asked.ts';
import { linesToChoose } from '../src/core/choose.ts';
import { seenToAsk } from '../src/core/onlyasked.ts';
import { lifeOf, say, small, type Made } from './small.ts';

const today = '2026-12-30';
const LIFE: Made = {
  today,
  replies: [['2024-05-04', 'Hugo Lind', 'who mends your sink', 'Marek does, the plumber, 000 14 22'], ['2024-06-04', 'Вера Холм', 'кран починили?', 'да, приходил сантехник Марек']],
};
const asks = [['The plumber. I would like to call him'], ['кран течёт кому звонить'], ['The drill. Who has it now'], ['очки какие заказывать']].map(([title]) => title);

test('a question kept as a note is not its own answer, on that day or later, in both languages', async () => {
  const none = small(LIFE);
  for (const day of [today, '2026-11-02']) {
    const ask = small({ ...LIFE, notes: asks.map((title) => [day, title]) });
    for (const question of asks.flatMap((title) => [title, title.toLowerCase().replace(/ё/gu, 'е').replace('.', '')])) {
      const reply = await ask(question);
      assert.equal(say(reply), say(await none(question)), `${day}: ${question}`);
      if (reply.kind === 'unknown') assert.ok(!reply.rest.some(({ kind }) => kind === 'my note'), question);
    }
  }
});

test('nor the answer to another question, where my life has one', async () => {
  const ask = small({ ...LIFE, notes: asks.map((title) => [today, title]) });
  assert.match(say(await ask('plumber')), /Marek does/u);
  const life = lifeOf({ ...LIFE, notes: [[today, 'кран течёт кому звонить']] });
  for (const { entry } of linesToChoose('кран течет кому звонить', life, NO_MARKS)) assert.notEqual(entry.kind, 'my note');
});

test('what happened stays the answer, and so does an answer written under the question', async () => {
  const ask = small({ today, notes: [['2019-03-03', 'Moved to Oslo'], ['2026-11-02', 'Vera learned to swim'], ['2016', 'When did I adopt my cat'], ['2026-11-02', 'Where is the spare key', 'Under the blue pot'], ['2026-11-02', 'Вера научилась плавать']] });
  assert.match(say(await ask('moved to Oslo')), /Mar 3, 2019/u);
  assert.match(say(await ask('Vera learned to swim')), /Nov 2, 2026/u);
  assert.match(say(await ask('Вера научилась плавать')), /2 ноября 2026/u);
  assert.equal(say(await ask('When did I adopt my cat?')), 'In 2016.');
  assert.match(say(await ask('Where is the spare key?')), /Under the blue pot/u);
});

test('what I wrote is told as I wrote it, and what I want to do is told when nothing else is', async () => {
  const ask = small({ today, notes: [[today, 'The plumber. I would like to call him']] });
  assert.match(say(await ask('what did I write today')), /The plumber/u);
  assert.match(say(await ask('plumber')), /The plumber/u);
});

test('a note that asks is told from one that tells', () => {
  for (const text of ['The drill. Who has it now', 'she married who', 'The boat, who has it now', 'Лодка. У кого она сейчас', 'Is the shed locked?', 'ключ от сарая где', 'How much is the rent', 'The ferry. What time does it leave', 'сколько стоил забор', 'The bill for March. Has it been paid', 'Счёт за март. Оплачен или нет']) assert.ok(seenToAsk(text), text);
  for (const text of ['Vera learned to swim', 'What a day!', 'What I learned this year', 'Where I grew up', 'How I met Hugo', 'Наконец знаю, кому верить', 'Как мы ездили на озеро', 'I met the man who fixed my bike', 'Нашла где купить краску', 'I know what I want', 'Told Hugo how much I miss him', 'Не знаю, что делать дальше', 'Есть с кем поговорить', 'Quit sugar, how hard it was', 'When did I adopt my cat', 'Closed the books for the year', 'Lambs came early, seven of them', 'Первая зима в Канаде']) assert.ok(!seenToAsk(text), text);
});

test('the page of such a note asks for the answer, and never under a feeling', () => {
  const card = readFileSync(new URL('../src/ui/ask/reply.tsx', import.meta.url), 'utf8');
  assert.match(card, /plainlyTold && seenToAsk\(reply\.write!\) \? \{ asked: '1' \}/u);
  assert.match(card, /const plainlyTold = Object\.values\(TOLD_ME\)\.includes\(reply\.say \?\? ''\);/u);
});

test('no question is offered about a year still to come', () => {
  const year = (name: string, notes = 0) => ({ year: name, notes });
  const life = { people: [], trips: [], years: [year('2024'), year('2026'), year('2027')] } as unknown as Parameters<typeof examples>[0];
  assert.deepEqual(examples(life, undefined, [], NO_MARKS, today), ['What happened in 2026?']);
  assert.deepEqual(examples(life, undefined, [], NO_MARKS, '2027-01-01'), ['What happened in 2027?']);
  assert.deepEqual(examples({ ...life, years: [year('2027')] } as typeof life, undefined, [], NO_MARKS, today), []);
  assert.match(readFileSync(new URL('../src/app/(tabs)/(me,people,story)/ask.tsx', import.meta.url), 'utf8'), /examples\(.+, found, marks, today\)/u);
});

test('whether somebody passed away: the last day is told when they wrote on it, and not when only I did', async () => {
  const chat = (last: [string, string, string, string]): Made => ({ today, replies: [['2026-03-02', 'Omar Reyes', 'soup is on', 'coming']], said: [last], lasts: { 'Omar Reyes': last[0] } });
  const at = (made: Made, question: string) => firstAnswer(question, lifeOf(made)).then(({ reply }) => say(reply));
  assert.equal(await at(chat(['2026-05-08', 'Omar Reyes', 'Omar Reyes', 'the roses are out']), 'When did Omar die?'), '? Nothing here says that Omar passed away. Our last message is from May 8, 2026.');
  assert.equal(await at(chat(['2026-05-08', 'Omar Reyes', '', 'the roses are out today']), 'When did Omar die?'), '? Nothing here says that Omar passed away.');
  assert.doesNotMatch(await at(chat(['2026-05-08', 'Omar Reyes', '', 'the roses are out today']), 'когда умер Омар?'), /Последнее сообщение/u);
});
