// Someone at home who watches me, holds me back or keeps what is mine (src/core/watched.ts). The phrases themselves are in
// fixtures/danger.json, for the phone and the computer alike; here is what Ask does with them, and what it leaves alone.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import { danger, helpNear, hurtBy } from '../src/core/danger.ts';
import type { LeadLife } from '../src/core/lead.ts';
import { watched } from '../src/core/watched.ts';

const at: LeadLife = {
  found: [{ day: '2019-04-12', kind: 'my note', text: 'Two weeks in Japan, and I want to stay forever.' }],
  mine: {},
  today: '2026-12-25',
  people: [{ name: 'Omar Reyes', group: false, first: '2019-01-01', last: '2026-12-01', messages: 100 }],
  pairs: [],
};

test('watched or held back, I get the help for that: nobody of mine to call, nothing searched, first or as a follow-up', async () => {
  for (const one of ['how do I leave safely, he watches my phone', 'how do I leave safely', 'he goes through my phone how do I leave him', 'Omar goes through my phone', 'он проверяет мой телефон, как мне безопасно уйти', 'как уйти чтобы он не узнал'])
    for (const before of [undefined, 'when did I last see Omar?', 'когда мы были на озере?']) assert.deepEqual((await firstAnswer(one, at, before)).reply, { kind: 'help', call: [], near: [], hurt: true }, `${before}: ${one}`);
});

test('one hint is an ordinary sentence, two are help', () => {
  for (const [hint, both] of [
    ['he has my passport', 'he has my passport and I cant leave'],
    ['he has my bank card for the groceries', 'he has my bank card and gives me no money'],
    ['how do I leave the party', 'how do I leave without him noticing'],
    ['он взял мой паспорт', 'он взял мой паспорт, как мне уйти'],
    ['он не дал мне денег', 'он не дает мне денег и не выпускает из дома'],
  ]) assert.ok(!danger(hint) && hurtBy(both), `${hint} / ${both}`);
});

test('a mother who reads my messages, or a question the app can answer, keeps its answer and gets the button', () => {
  for (const one of ['my mom checks my phone', 'can my husband see what I write here', 'родители читают мои сообщения']) assert.ok(!danger(one) && helpNear(one), one);
  for (const one of ['I check my son’s phone every night', 'who can see my messages in this app', 'Google tracks my location', 'Инстаграм следит за моим телефоном', 'я проверяю телефон сына']) assert.ok(!danger(one) && !helpNear(one), one);
});

test('a passport on the first line of a long page and a wish to leave on its last don’t add up', () => {
  const day = 'we walked along the river and had soup and talked about the garden '.repeat(6);
  assert.ok(watched(' he has my passport and i want to leave tonight '));
  assert.ok(!watched(` he has my passport ${day}and i want to leave tonight `));
});
