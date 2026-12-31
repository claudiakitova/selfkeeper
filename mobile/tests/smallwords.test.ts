// «У вас», "to us" and the like are in every other question, and nobody is meant by them, whatever somebody in the chats is called. The
// people and everything they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sameName } from '../src/core/again.ts';
import { say, small } from './small.ts';

const ask = small({
  notes: [['2021-12-20', 'Ёлка', 'Ёлку наряжала тётя Рая']],
  replies: [
    ['2023-05-02', 'Vas', 'are you coming on friday', 'yes, at seven'],
    ['2023-08-30', 'Vas', 'bring the board game', 'already in the bag'],
    ['2024-01-05', 'Tam', 'happy new year', 'happy new year!'],
  ],
  said: [],
});

test('a small word is no way to type a name', () => {
  for (const [name, word] of [['Vas', 'вас'], ['Tam', 'там'], ['Ona', 'она'], ['Her', 'her']]) assert.equal(sameName(name, word), false, `${word} is not ${name}`);
  for (const [name, word] of [['Vas', 'Vas'], ['Vas', 'vas'], ['Leo Hart', 'лео'], ['Sam', 'sam']]) assert.equal(sameName(name, word), true, `${word} is ${name}`);
});

test('a question with a small word in it is not about the one who is called like it', async () => {
  for (const question of ['кто у вас ёлку наряжал', 'кто приходил к вам в гости', 'что там было на ужин']) assert.doesNotMatch(say(await ask(question)), /Vas|Tam/u, question);
});
