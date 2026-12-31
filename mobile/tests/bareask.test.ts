// "Wifi pw", «код», "vet bill how much": a bare ask is put in full and asked once more where nothing was told (src/core/bareask.ts), a code is
// told by the newest line that has it (src/core/codeasked.ts), and "she" said earlier in the question isn't asked back (src/core/saidwho.ts).
// The people and everything they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { askedInFull } from '../src/core/bareask.ts';
import { saidWho } from '../src/core/saidwho.ts';
import { say, small, type Made } from './small.ts';

const LIFE: Made = {
  said: [
    ['2023-04-02', 'Hugo Lind', 'Hugo Lind', 'the wifi password is otter4471'],
    ['2025-03-11', 'Hugo Lind', 'Hugo Lind', 'changed the wifi, now its plumtree88'],
    ['2024-06-01', 'Omar Reyes', 'Omar Reyes', 'whats the garage code again'],
    ['2024-08-19', 'Priya Nair', '', 'the dentist wanted 380 dollars for the crown, i paid it'],
    ['2022-05-07', 'Vera', 'Vera', 'Милое, домофон починили, код 6612'],
    ['2023-02-09', 'Vera', 'Vera', 'код от чемодана 4405'],
  ],
  replies: [['2025-01-15', 'Priya Nair', 'did you pass the first aid exam', 'yes!! passed']],
};
const ask = small(LIFE);

test('a bare ask for a code finds what the whole question finds', async () => {
  for (const question of ['what is the wifi password', 'wifi pw', 'wifi', 'pw for the wifi pls']) assert.match(say(await ask(question)), /plumtree88/u, question);
  assert.match(say(await ask('код от чемодана')), /4405/u);
});

test('of two codes the newest is told, and the old one only when it is asked for', async () => {
  assert.doesNotMatch(say(await ask('whats the wifi password')), /otter4471/u);
  assert.match(say(await ask('newest wifi password, not the old one')), /plumtree88/u);
  assert.doesNotMatch(say(await ask('what was the old wifi password')), /^[^“]*“[^”]*plumtree88/u);
});

test('the code of the front door is found by whatever the door is called', async () => {
  for (const question of ['какой код у входной двери', 'код внизу']) assert.match(say(await ask(question)), /6612/u, question);
});

test('a line that only asks for the code is not told as the answer', async () => {
  const reply = await ask('garage code');
  assert.notEqual(reply.kind, 'answer', say(reply));
  assert.notEqual((await ask('what is the code for the safe')).kind, 'answer');
  assert.notEqual((await ask('код от сейфа')).kind, 'answer');
});

test('a bare ask is put in full by the kind of thing it wants', () => {
  assert.equal(askedInFull('crown price'), 'How much was the crown?');
  assert.equal(askedInFull('ok how much the crown'), 'How much was the crown?');
  assert.equal(askedInFull('omar bday??'), 'When was omar born?');
  assert.equal(askedInFull('graduation what day'), 'When was the graduation?');
  assert.equal(askedInFull('my rent price'), 'How much was my rent?');
  assert.equal(askedInFull('Пароль'), 'Какой пароль?');
  assert.equal(askedInFull('почем коронка'), 'Сколько стоит коронка?');
  assert.equal(askedInFull('дата свадьба'), 'Когда была свадьба?');
  assert.equal(askedInFull('собрание какого числа'), 'Когда было собрание?');
});

test('a thing alone, a whole question and a sentence that tells something stay as they are', () => {
  for (const question of ['crown', 'how much is my rent', 'my bday', 'where is the wifi box', 'i changed the wifi password', 'the wifi password changed', 'omar left what day', 'what a day', 'a good day', 'коронка', 'код поменяли', 'я забыл пароль', 'какой сегодня день', 'boat name']) {
    assert.equal(askedInFull(question), null, question);
  }
});

test('"she" is known where somebody stands before it in the same question', () => {
  for (const question of ['where does the parrot keep his bell', 'дача Веры, кто её купил', 'who runs the bakery without her. vera']) assert.equal(saidWho(question), true, question);
  for (const question of ['when did he leave', 'when did he leave, please', 'who paid the rent before he left', 'почему она молчит', 'did she say why he is sad', 'сказала ли она что придет']) assert.equal(saidWho(question), false, question);
});

test('to pass out is not to pass an exam', async () => {
  const faint = small({ replies: [['2024-11-20', 'Priya Nair', 'you passed out at the gym??', 'im ok, i skipped breakfast']] });
  assert.match(say(await faint('when did i pass out')), /gym/u);
});
