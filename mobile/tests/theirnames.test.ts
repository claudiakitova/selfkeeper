// People whose names I keep in Russian letters, asked about in English, and the other way round (src/core/meant.ts, direct.ts); and a death
// whose name stands in the words under the title (known.ts). Every person here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey } from '../src/core/mine.ts';
import { say, small, type Made } from './small.ts';

const life: Made = {
  talk: [['2026-05', 'Илья Берёзкин', 300], ['2026-12', 'Илья Берёзкин', 200], ['2026-12', 'Мама', 150], ['2026-10', 'Мама', 90]],
  replies: [['2026-12-18', 'Илья Берёзкин', 'Встретимся в семь?', 'Да, буду'], ['2026-12-20', 'Мама', 'Позвони вечером', 'Позвоню']],
  mine: { [mineKey.personIs('Илья Берёзкин')]: 'my husband' },
};

test('an English question finds the people of Russian contacts', async () => {
  const ask = small(life);
  for (const one of ['When did I last write to Ilya?', 'When did I last write to Mama?', 'Who is Ilya?', "What is my husband's name?", 'What did Ilya write to me?']) {
    const reply = await ask(one);
    assert.notEqual(reply.kind, 'unknown', `${one}: ${say(reply)}`);
  }
  assert.match(say(await ask('When did I last write to Ilya?')), /Илья Берёзкин/u);
  assert.match(say(await ask('When did I last write to Mama?')), /Мама/u);
});

test('«Кто такой», «Кто такая» and «Как зовут» ask who somebody is', async () => {
  const ask = small(life);
  const who = say(await ask('Кто Илья?'));
  assert.doesNotMatch(who, /^\?/u);
  for (const one of ['Кто такой Илья?', 'Как зовут моего мужа?']) assert.equal(say(await ask(one)), who, one);
});

test('a death with the name under the title', async () => {
  const ask = small({ notes: [['2019-02-11', 'Grandma died', 'Grandma Zoya. We were all there.'], ['2021-05-01', 'Grandma’s recipe', 'Plum cake.']] });
  assert.match(say(await ask('When did Grandma Zoya die?')), /Feb 11, 2019/u);
  assert.doesNotMatch(say(await ask('When did Grandma Vera die?')), /2019/u);
});

test('after I changed Anna Berg to Annie, both names find her, and her birthday in my notes', async () => {
  const anna: Made = {
    talk: [['2024-05', 'Annie', 300], ['2026-11', 'Annie', 200], ['2026-12', 'Leo Hart', 90]],
    replies: [['2026-11-18', 'Annie', 'Are you free tonight?', 'Yes!']],
    notes: [['2021-03-13', 'Anna’s birthday'], ['2025-07-01', 'Swam in the river with Anna']],
    mine: { 'same:Anna Berg': 'Annie', [mineKey.personIs('Annie')]: 'my oldest friend' },
  };
  const ask = small(anna);
  const who = say(await ask('Who is Annie?'));
  assert.match(who, /my oldest friend/u);
  for (const one of ['Who is Anna?', 'Who is Anna Berg?']) assert.equal(say(await ask(one)), who, one);
  assert.match(say(await ask('When is Annie’s birthday?')), /^Annie’?'?s birthday is on March 13/u);
  assert.match(say(await ask('What did Anna write to me?')), /Annie/u);
  // another Anna in my chats keeps her name
  const two = small({ ...anna, talk: [...(anna.talk ?? []), ['2026-12', 'Anna Weiss', 400]], replies: [...(anna.replies ?? []), ['2026-12-02', 'Anna Weiss', 'The report is ready', 'Thanks!']] });
  assert.match(say(await two('When did I last write to Anna?')), /Anna Weiss/u);
});
