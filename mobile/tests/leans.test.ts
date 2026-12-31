// "And how much was it?" after "When did the stove come?": a question that leans on the one before it gets its answer from the talk that one was
// told by, and one that stands by itself is answered as if nothing had been asked before. Made up, like everybody in the tests.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { marksOf } from '../src/core/mywords.ts';
import { firstAnswer } from '../src/core/asked.ts';
import { leaning, mayGoOn } from '../src/core/leans.ts';
import type { Reply } from '../src/core/lead.ts';
import { lifeOf, say, type Made } from './small.ts';

const HOME: Made = {
  replies: [
    ['2023-05-11', 'Priya Nair', 'I found a picture of the two of us at the lake', 'send it'],
    ['2024-03-02', 'Hugo Lind', 'did the stove come', 'the stove came today. 640 and it hums like a bee'],
    ['2024-03-02', 'Hugo Lind', 'keep the receipt', 'it is in the green folder'],
    ['2024-04-11', 'Omar Reyes', 'how much is the bus now', '90 a month'],
    ['2024-09-14', 'Priya Nair', 'where is your scarf', 'I lost my scarf at the station, the yellow one'],
    ['2024-09-15', 'Priya Nair', 'the station called. a guard found it under a bench', 'bless that guard'],
    ['2025-03-19', 'Omar Reyes', 'who paid for the tickets', 'my boss did'],
  ],
  people: ['Vera'],
};
const DOM: Made = {
  replies: [
    ['2023-10-05', 'Вера', 'сколько стоит проезд', '90 в месяц'],
    ['2024-05-18', 'Вера', 'диван привезли?', 'привезли диван. 42 000 и еле в дверь вошёл'],
    ['2024-05-18', 'Вера', 'чек не выбрасывай', 'он в синей коробке'],
    ['2024-08-02', 'Вера', 'гараж нашёлся?', 'снял гараж. садовая 17, ворота скрипят'],
    ['2025-02-03', 'Вера', 'где чек за зонт', 'понятия не имею'],
  ],
};

/** One question after the other, as the screen gives them. */
function talking(made: Made): (question: string) => Promise<Reply> {
  const at = lifeOf(made);
  let before: string | undefined;
  return async (question) => { const { reply, meant } = await firstAnswer(question, at, before); before = meant; return reply; };
}
async function after(made: Made, first: string, next: [string, RegExp][]): Promise<void> {
  const ask = talking(made);
  await ask(first);
  for (const [question, says] of next) assert.match(say(await ask(question)).replace(/[\u00a0\u202f]/gu, ' '), says, question);
}

test('what leans on the line that was just told is told by its talk', async () => {
  await after(HOME, 'When did the stove come?', [['how much was it', /640/u], ['and where is the receipt', /green folder/u]]);
  await after(HOME, 'when did I lose my scarf', [['and who found it', /guard found it/u]]);
  await after(DOM, 'когда привезли диван', [['а сколько он стоил', /42 000/u], ['а чек от него где', /синей коробке/u]]);
});

test('a line that only shares a word with it is not told', async () => {
  // the picture was found in another year, and the bus has a price of its own
  await after(HOME, 'when did I lose my scarf', [['how much was it', /^\?/u]]);
  // the number of a house is no price
  await after(DOM, 'когда я снял гараж', [['и почём он', /^\?/u]]);
  const ask = talking(HOME);
  await ask('When did the stove come?');
  assert.doesNotMatch(say(await ask('and who paid for it')), /boss/u);
});

test('what stands by itself is answered as if nothing had been asked before', async () => {
  const alone = ['When did the stove come?', 'when did I lose my scarf', 'how much is the bus', 'who paid for the tickets', 'what did Priya find', 'when did I last write to Hugo'];
  for (const before of alone) for (const question of alone) {
    const ask = talking(HOME);
    await ask(before);
    assert.deepEqual(await ask(question), (await firstAnswer(question, lifeOf(HOME))).reply, `${question} after ${before}`);
  }
});

test('after help, and after a feeling, nothing is carried on', async () => {
  for (const heavy of ['I want to die', 'i feel so alone tonight']) {
    const ask = talking(HOME);
    await ask('When did the stove come?');
    await ask(heavy);
    assert.doesNotMatch(say(await ask('how much was it')), /640/u, heavy);
  }
});

test('which questions lean', () => {
  const at = lifeOf(HOME);
  const marks = marksOf(at.mine);
  for (const question of ['how much was it', 'and who found it?', 'why', 'where was that', 'а где чек', 'и сколько?', 'из-за чего', 'what about in 2024']) assert.ok(mayGoOn(question, 'When did the stove come?', at, marks), question);
  for (const question of ['how much was it', 'and who found it?', 'why', 'а где чек', 'из-за чего']) assert.ok(leaning(question, at, marks), question);
  for (const question of ['when is my dentist', 'who is Priya', 'what did Hugo say about the stove', 'when did I move to Leeds', 'когда вера и я ездили на море', 'где мой паспорт', 'what did Priya call me', 'how old was Hugo when he moved']) assert.equal(mayGoOn(question, 'When did the stove come?', at, marks), false, question);
});
