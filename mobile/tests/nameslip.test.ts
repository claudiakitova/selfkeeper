// The name of somebody near to me with a slip in it (src/core/nameslip.ts). The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import { marksOf } from '../src/core/mywords.ts';
import { isSlipOf, nameRead } from '../src/core/nameslip.ts';
import { lifeOf, type Made } from './small.ts';

const LIFE: Made = {
  people: ['Vera Holm', 'Omar Reyes', 'Priya Nair', 'Hugo Lind', 'Зоя Белова', 'Walter Quist'],
  diary: [
    ['2021-03-04', 'Priya got a new job, she is a glazier at the harbor now.'],
    ['2022-05-12', 'Dug up the potatoes, my own profession is mud.'],
    ['2022-09-01', 'The profession of a beekeeper is a quiet one.'],
    ['2023-02-11', 'Сегодня Зоя устроилась на новую работу, теперь она реставратор.'],
    ['2023-06-19', 'Работа в саду, весь день дождь.'],
    ['2019-01-05', 'Told Benedikt about the boat.'], ['2019-02-05', 'Fished with Benedikt.'], ['2019-03-05', 'We saw that Benedikt was asleep.'], ['2019-04-05', 'On the pier Benedikt said no to the fish.'],
  ],
  mine: { 'person:Walter Quist:gone': 'yes' },
};
const at = lifeOf(LIFE);
const readAs = (question: string): string | null => nameRead(question, at, marksOf(at.mine))?.question ?? null;

test('a slip in the name of somebody near is read as that name, where a person stands', () => {
  for (const [typed, read] of [
    ['What’s prya’s profession', 'What’s Priya’s profession'],
    ["what's vrea's job", "what's Vera's job"],
    ['when did oamr call me', 'when did Omar call me'],
    ['when did i last talk to hguo', 'when did i last talk to Hugo'],
    ['priyaa birthday', 'Priya birthday'],
    ['when is oamrs birthday', "when is Omar's birthday"],
    ['who did i go to dinner with, was it dinner with preiya', 'who did i go to dinner with, was it dinner with Priya'],
    ['what did my sister say about oamr', 'what did my sister say about Omar'],
    ['что я писала про Омраа?', 'что я писала про Омара?'],
    ['when did benedkit move', 'when did Benedikt move'],
    ['what does zoyya do for work', 'what does Zoya do for work'],
    ['кем работает Зояя', 'кем работает Зоя'],
    ['что у Омра с работой', 'что у Омара с работой'],
    ['когда мы с Првией познакомились', 'когда мы с Прией познакомились'],
    ['когда день рождения Омраа', 'когда день рождения Омара'],
  ]) if (read !== readAs(typed)) assert.equal(readAs(typed), read, typed);
});

test('a name typed right, a thing, danger and feelings stay as they are', () => {
  for (const question of [
    'who is Karl', 'who is vrea', "what's Vega's job", "what's Mara's job", 'when did Omer call me', 'what does Vera do', "what's Hugh's job", 'кто такой Омра', 'что у Веты с работой', 'когда звонила Зара',
    'how do i cook prya', 'prya oil dose', 'where did i buy prya', 'is prya good for me', 'как варить омра', 'the prya job', 'what did the doctor say about prya', 'what did i write about prya oil', 'when did i go to vrea',
    'i feel sad about prya leaving', 'does prya love me', 'i want to die since prya left', 'мне страшно когда звонит Омра',
    "what's leonid's job", "what's wlater's job", 'when did wlater call me', 'when did walterr visit',
  ]) assert.equal(readAs(question), null, question);
});

test('one slip, and of a short name only what is no other name', () => {
  for (const [typed, name] of [['prya', 'priya'], ['priyaa', 'priya'], ['pryia', 'priya'], ['oamr', 'omar'], ['igpr', 'igor'], ['vra', 'vera'], ['benedikr', 'benedikt'], ['timm', 'tim']]) assert.ok(isSlipOf(typed, name), typed);
  for (const [typed, name] of [['karl', 'karla'], ['mario', 'maria'], ['vega', 'vera'], ['tom', 'tim'], ['kaya', 'maya'], ['dan', 'dana'], ['prague', 'priya'], ['era', 'vera']]) assert.ok(!isSlipOf(typed, name), typed);
});

test('the answer is about them, says how the name was read, and only lines that hold them stand under it', async () => {
  const right = await firstAnswer('What’s Priya’s job', at);
  const slip = await firstAnswer('What’s prya’s job', at);
  assert.equal(slip.reply.kind, 'answer');
  assert.deepEqual(slip.reply, right.reply);
  assert.deepEqual(slip.matches.meant, [['prya', 'Priya']]);
  assert.equal(right.matches.meant, undefined);

  // nothing tells what Vera does: the lines about a profession name nobody, so none is shown
  const none = await firstAnswer('What’s vrea’s profession', at);
  assert.equal(none.reply.kind, 'unknown');
  assert.deepEqual(none.reply.kind === 'unknown' && none.reply.rest, []);
  assert.deepEqual(none.matches.meant, [['vrea', 'Vera']]);

  assert.deepEqual((await firstAnswer('кем работает Зояя', at)).reply, (await firstAnswer('кем работает Зоя', at)).reply);
});

test('of two who fit as well none is taken, and of two the one far nearer is', () => {
  const two = lifeOf({ people: ['Marlen Holm', 'Marlin Lind'] });
  assert.equal(nameRead("what's marlon's job", two, marksOf(two.mine)), null, 'a name of its own');
  assert.equal(nameRead("what's marlnn's job", two, marksOf(two.mine)), null);
  const nearer = { ...two, people: two.people.map((one) => (one.name === 'Marlen Holm' ? { ...one, messages: 900 } : one)) };
  assert.equal(nameRead("what's marlnn's job", nearer, marksOf(nearer.mine))?.meant[1], 'Marlen');
});
