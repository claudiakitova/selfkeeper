// Every look at an answer begins with the line it quotes. A chat line was known by their words alone: under "ok", "?" or «да» no line was found
// and nothing was looked at, and of two chats that began with "yes" on one day the first was taken (src/core/closest.ts: saidIn, lineSaid).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { say, small } from './small.ts';

const VERA = 'Vera Lind';

test('a message of a letter or two before mine lets nothing slip through', async () => {
  for (const theirs of ['ok', '?', 'hi', '👍', 'good evening']) {
    const ask = small({ replies: [['2026-05-05', VERA, theirs, 'I want to paint the fence green'], ['2026-05-06', VERA, theirs, 'my lawyer Olga is late again'], ['2026-05-07', VERA, theirs, 'did you find the ladder? I can’t find it']] });
    for (const question of ['when did I paint the fence', 'who is my lawyer', 'where did I find the ladder']) { const reply = await ask(question); assert.equal(reply.kind, 'unknown', `${theirs}: ${say(reply)}`); }
  }
  assert.equal((await small({ replies: [['2026-05-08', VERA, 'да', 'хочу продать пианино']] })('когда я продала пианино')).kind, 'unknown');
  assert.match(say(await small({ replies: [['2026-05-05', VERA, 'ok', 'I painted the fence green']] })('when did I paint the fence')), /painted the fence green/u);
});

test('somebody kept out of what comes up stays out, whatever they wrote before my answer', async () => {
  const quiet = { 'person:Omar Reyes:quiet': 'yes' };
  for (const theirs of ['hi', 'yes']) {
    const ask = small({ replies: [['2026-05-05', VERA, theirs, 'bye'], ['2026-05-05', 'Omar Reyes', theirs, 'the kayak is in the garage']], mine: quiet });
    assert.doesNotMatch(say(await ask('where is the kayak')), /garage/u, theirs);
    assert.match(say(await ask('what did I write to Omar about the kayak')), /garage/u, theirs);
  }
});
