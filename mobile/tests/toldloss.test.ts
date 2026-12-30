// A death that is told and not asked gets the calm reply, and a question about whoever died is answered. Invented sentences and two invented lives.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { tellsALoss } from '../src/core/toldloss.ts';
import { small, type Made } from './small.ts';

const TOLD = [
  'grandpa died, how can this be', "he's gone, how do i go on now", 'grandpa died and i dont know how to tell the kids', "i can't believe grandpa died", 'grandpa passed away. what now',
  'why did grandpa have to die?', 'grandpa arvid died, how is that possible', 'grandpa died and i never said goodbye', 'it hurts that grandpa died', 'its so quiet since grandpa died',
  'i was at work when grandpa died', 'my cat died, how is that possible', "i don't understand how grandpa could die", 'my life is so quiet since grandpa died', 'grandpa is no longer with us',
  'нина умерла, как же так', 'её больше нет, не верю', 'нины больше нет, не знаю что делать', 'не могу поверить что нина умерла', 'нина умерла, за что', 'моя жена умерла, как теперь быть',
  'умерла нина, и что теперь', 'как так, нина умерла', 'не стало моей нины, не понимаю как', 'больно, что нины больше нет', 'почему именно нина умерла', 'как могла нина умереть',
  'меня не было рядом когда умерла нина', 'почему нина умерла так рано', 'наша кошка умерла, за что',
];
const ASKED = [
  'when did grandpa die', 'grandpa died?', 'grandpa died when', 'not sure when grandpa died', 'i forgot what year grandpa died', "i can't believe grandpa died, when was it", 'how did grandpa die',
  'what did hugo say when grandpa died', 'where was i when grandpa died', 'the day grandpa died', 'my mood after grandpa died', 'photos from after grandpa died', 'show me what i wrote when grandpa died',
  'grandpa died, take him out of the birthdays', 'add that grandpa died on may 9',
  'когда умерла нина', 'нина умерла?', 'не помню, когда умерла нина', 'не верится, что нина умерла, когда это было', 'от чего умерла нина', 'кто приехал когда умерла нина', 'фото после смерти нины',
  'моё настроение после смерти нины', 'какой был последний разговор с ниной', 'день когда умерла нина', 'нина умерла, убери её из дней рождения', 'запиши что нина умерла',
  // nobody's death
  'my phone died what do i do', 'телефон умер, что делать', "hugo passed his exam, i can't believe it",
];

test('a death told, with the words of a question or without, and a question about it', () => {
  const knows = (name: string) => (/^нин/u.test(name) ? 'lost' as const : null);
  assert.deepEqual(TOLD.filter((one) => !tellsALoss(one, knows)), []);
  assert.deepEqual(ASKED.filter((one) => tellsALoss(one, knows)), []);
});
test('a name that is on no list is known from my life', () => {
  assert.deepEqual([tellsALoss('zorka is gone, how can this be'), tellsALoss('zorka is gone, how can this be', () => 'known')], [false, true]);
  assert.deepEqual(['нина умерла, как же так', 'денег больше нет, что делать', 'сервер умер, что делать', "the wine is gone, i can't believe it"].map((one) => tellsALoss(one)), [true, false, false, false]);
  // an exam may be passed too
  assert.deepEqual([tellsALoss('zorka passed, why him', () => 'known'), tellsALoss('zorka passed, why him', () => 'lost')], [false, true]);
});

const VERA: Made = {
  people: ['Priya Nair', 'Omar Reyes'], lasts: { 'Priya Nair': '2026-12-20', 'Omar Reyes': '2026-12-22' },
  said: [['2024-02-07', 'Priya Nair', '', 'my grandpa died this morning, i cant come']],
  notes: [['2023-06-10', 'Fixed the gate with Grandpa']], posts: [['2024-02-09', 'Edgar Hale 1939-2024. He whistled at every dog.']],
};
const ILYA: Made = {
  people: ['Рита', 'Олег Дымов'], lasts: { Рита: '2026-12-20', 'Олег Дымов': '2026-12-22' },
  said: [['2022-03-02', 'Рита', '', 'мамы больше нет']],
  notes: [['2022-03-02', 'Нина', 'Под утро.'], ['2020-08-01', 'Собирали с Ниной чернику']], posts: [['2022-03-03', 'Нина Павловна Громова, моя жена. 2 марта. Прощание в пятницу в 11, ритуальный зал на Речной.']],
};
test('no farewell is read back to whoever tells of a death', async () => {
  const [vera, ilya] = [small(VERA), small(ILYA)];
  for (const [ask, some] of [[vera, TOLD.slice(0, 15)], [ilya, TOLD.slice(15)]] as const) for (const said of some) {
    const { kind } = await ask(said);
    assert.ok(kind === 'held' || kind === 'help', `${said}: ${kind}`);
  }
  // asked, it is told as before
  for (const [ask, said, is] of [[vera, 'when did grandpa die', /my grandpa died this morning/], [vera, 'i forgot when grandpa died', /my grandpa died this morning/], [ilya, 'не помню когда умерла нина', /Прощание в пятницу/], [ilya, 'нина умерла?', /Прощание в пятницу/]] as const) {
    const reply = await ask(said);
    assert.ok(reply.kind === 'answer' && is.test(reply.say), said);
  }
});
