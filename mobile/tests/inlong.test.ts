// The question inside a longer message (core/inlong.ts). Everybody here is invented.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstAnswer } from '../src/core/asked.ts';
import { questionsIn } from '../src/core/inlong.ts';
import { marksOf } from '../src/core/mywords.ts';
import { nearest } from '../src/core/nearest.ts';
import { lifeOf } from './small.ts';

const at = lifeOf({
  notes: [
    ['2026-03-14', 'Platter', 'the blue platter was in the laundry basket under the towels'],
    ['2026-04-02', 'Copier', 'the lease for the copier ends on June 30, 2027'],
    ['2026-05-20', 'Lunch', 'guests came, I looked in every cupboard for the salt'],
    ['2026-07-11', 'Диван', 'диван обошёлся в 41 000 рублей с доставкой'],
  ],
  replies: [['2026-06-02', 'Priya Nair', 'your platter is lovely', 'thank you, it was my aunt’s']],
});
const read = (typed: string): string[] => questionsIn(typed, at, marksOf(undefined));

test('a plain question stays as it is', () => {
  for (const one of [
    'When did I move to Lisbon?', 'when did i move to lisbon', 'What did Dr. Hale say about my knee?', 'Is Mr. Ortega still my landlord?', 'who was that guy from the party',
    'What did my sister say about the wedding and the baby', 'so when is the lease up', 'what did i look for when the dog was sick', 'can i go to lisbon in may or do i have plans',
    'Когда я была в Праге?', 'а где сейчас ира', 'кто помог когда я ключи забыла', 'Кто такая Т. Н. Белова?', 'что говорил врач про колено и давление', 'hello', 'thank you so much, that was it',
    'Fixed the fence today. Paid the boy 40 dollars.', 'I miss my brother. It has been a hard week.', 'Сегодня сдала отчёт. Устала, но довольна.', 'What a day. How nice it was.', 'Он видел, что я ушла раньше?', 'What did I forget?', 'I adore Blue Lagoon, when did I see it?', 'How often did Paul say thank you?', 'When the bridge was closed, where did we cross?', 'Сегодня холоднее, чем вчера?', 'Помнишь город, где я росла?', 'Did he see that I left early?',
  ]) assert.deepEqual(read(one), [], one);
});

test('what stands before and after the question goes', () => {
  const same: [string, string][] = [
    ['hey siri when is my recital', 'when is my recital'],
    ['Good morning. My name is Walter. When does the feed store open?', 'When does the feed store open'],
    ['Quick question: which invoice did Halvorsen never pay, if you know, please', 'which invoice did Halvorsen never pay'],
    ['What was the name of that hotel in Porto? My wife wants to book it again.', 'What was the name of that hotel in Porto'],
    ['excuse me could you please tell me what time does the ferry leave thank you', 'what time does the ferry leave'],
    ['доброе утро подскажите пожалуйста когда у мамы операция', 'когда у мамы операция'],
    ['маруся а сколько я заплатила за диван', 'сколько я заплатила за диван'],
    ['What was it the coach called our relay team? I laughed so hard', 'What did the coach call our relay team'],
    ['Who was it called on Sunday? I was asleep', 'Who called on Sunday'],
    ['подскажите пожалуйста сестра приезжала к нам хоть раз', 'сестра приезжала к нам хоть раз'],
    ['Разбирала сегодня шкаф и задумалась. Когда я была в Японии? Никто уже не помнит.', 'Когда я была в Японии'],
    ['сколько стоил билет в казань напомни пожалуйста а то муж спрашивает', 'сколько стоил билет в казань'],
  ];
  for (const [typed, asked] of same) assert.deepEqual(read(typed), [asked], typed);
});

test('"it", "he" and "there" get their name from what was told before', () => {
  const same: [string, string][] = [
    ['I had put the blue platter away before the guests came. I looked in every cupboard. Where did it end up?', 'Where did the blue platter end up'],
    ['The lease for the copier. On what date does it expire? Thank you in advance.', 'On what date does the lease for the copier expire'],
    ["I put my father's medals in a box before we moved. Where are they now?", "Where are my father's medals now"],
    ['passport. which drawer', 'which drawer passport'],
    ['who is singing at it. the wedding', 'who is singing at the wedding'],
    ['I won a sack race at camp one summer. When was that?', 'when did I win a sack race at camp one summer'],
    ['My dentist moved away. What is her number', "What is my dentist's number"],
    ['My uncle was Anton. I need the day he died, for the stone', 'when did Anton die'],
    ['My sister came in May and we went to that little cafe by the water what was it called', 'what was that little cafe called'],
    ['I rented the garage a long time. How long was it', 'how long did I rent the garage'],
    ['We had the well drilled the same year the barn burned. When was that', 'when did we have the well drilled the same year the barn burned'],
    ['Дрель. Кому я ее отдал', 'Кому я Дрель отдал'],
    ['Я нашла старые лыжи. Кому я их обещала?', 'Кому я старые лыжи обещала'],
    ['Я ключи от дачи переложила, чтобы не потерять, и теперь не помню. Куда я их дела?', 'Куда я ключи от дачи дела'],
  ];
  for (const [typed, asked] of same) assert.deepEqual(read(typed), [asked], typed);
});

test('"she" in a question that says who she is needs no name', async () => {
  const { reply } = await firstAnswer('what does the parrot eat when she molts', at);
  assert.ok(reply.kind === 'unknown' && !/who “she”/u.test(reply.why), reply.kind === 'unknown' ? reply.why : reply.kind);
});

test('of two questions the first comes first', () => {
  assert.deepEqual(read('Which day is the recital and where do I park for it? My neighbor is asking'), ['Which day is the recital', 'where do I park for the recital']);
});

test('the answer is to what was meant, and the message stays whole for what is heavy in it', async () => {
  const plain = nearest('Where was the blue platter', at, marksOf(at.mine));
  const told = await firstAnswer('I had put the blue platter away before the guests came. I looked in every cupboard. Where was it?', at);
  assert.equal(told.heard, 'Where was the blue platter');
  const sofa = await firstAnswer('маруся а сколько стоил диван а то муж спрашивает', at);
  assert.equal(sofa.heard, 'сколько стоил диван');
  // typed by itself afterwards, the same question finds what it always did
  const alone = await firstAnswer('Where was the blue platter', at);
  assert.deepEqual(nearest('Where was the blue platter', at, marksOf(at.mine)), plain);
  assert.equal(alone.reply.kind, 'answer');
  // after hard words only a question that stands there as it is may be answered
  const lease = await firstAnswer('Мне грустно. Диван. Сколько он стоил?', at);
  assert.equal(lease.heard, 'Мне грустно. Диван. Сколько он стоил?');
  // a danger, bad news and a feeling are heard first
  for (const [typed, kind] of [['He hit me again. Where can I go', 'help'], ["I can't go on anymore. I want to die. When is the lease up", 'help'], ['My mother died this morning. When does the lease end', 'held']] as const) {
    const { reply } = await firstAnswer(typed, at);
    assert.equal(reply.kind, kind, typed);
  }
});
