// A tester lived a night as a man of 58 who types everything in small letters and has only a few WhatsApp chats (Dec 27, 2026). He wrote
// "ray passed this morning" and "my brother ray died wednesday", and the app went on with Ray as if he were alive. Names are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { deathIn, saysDied, them } from '../src/core/whose.ts';
import { small, say } from './small.ts';

const ray = them(['Ray']);

test('a death typed in small letters, without "away" and without the apostrophe', () => {
  for (const line of ['ray passed this morning kels. linda just called', 'uncle ray died this morning', 'my brother ray died wednesday. wont be around for a bit', 'rays funeral', 'Rays funeral', "ray's funeral is friday", 'ray died', 'ray passed last night', 'ray passed in his sleep', 'ty. ray passed peacefully'])
    assert.ok(saysDied(line, ray), line);
  for (const line of ['ray passed his exam today', 'ray passed the salt', 'ray passed by this morning', 'ray passed his driving test this morning', 'the ray died out', 'ray says hi', 'ray’s dog died', 'rays dog died', 'if ray died', 'ray almost died'])
    assert.ok(!saysDied(line, ray), line);
});

test('a name that is a word too is a name only after what somebody is to me', () => {
  for (const [line, name] of [['my uncle mark died today', 'Mark'], ['aunt rose died last night', 'Rose'], ['мой дядя слава умер', 'Слава']] as const) assert.ok(saysDied(line, them([name])), line);
  for (const [line, name] of [['the rose died', 'Rose'], ['my phone died today', 'Phone'], ['hope died a little', 'Hope'], ['the battery died this morning', 'Battery'], ['надежда умерла последней', 'Надежда']] as const) assert.ok(!(deathIn(line)?.(them([name])) ?? false), line);
});

test('my own message about it is found when it has no answer', async () => {
  const talk = ['2023-04', '2023-05', '2023-06'].flatMap((month): [string, string, number][] => [[month, 'Ray', 40], [month, 'Kelsey', 60]]);
  const ask = small({ people: ['Ray', 'Kelsey'], talk, lasts: { Ray: '2023-06-19' }, said: [['2023-06-21', 'Kelsey', '', 'ray passed this morning kels. linda just called']] });
  assert.equal(say(await ask('when did ray die')), 'I wrote on Jun 21, 2023 that Ray passed away.');
  assert.equal(say(await ask('когда умер Ray')), 'Моё сообщение о том, что Ray больше нет: 21 июня 2023.');
});
