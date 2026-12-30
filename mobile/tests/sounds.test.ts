// Lines that only sound like the answer (src/core/sounds.ts). Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ofAnotherOne, onlySounds } from '../src/core/sounds.ts';
import { say, small } from './small.ts';

test('a turn of speech, a cry for help, another country’s paper and old news aren’t the answer', () => {
  for (const [question, line, day, sounds] of [
    ['who helped me when I was sick', 'I am so sick of this mud, help me', '2024-02-01', true], ['who helped me when I was sick', 'Wanda helped, I was sick for a week', '2024-02-01', false],
    ['when was I sick', 'sick of the rain', '2024-02-01', true], ['when was I sick', 'sick of the rain, and sick in bed', '2024-02-01', false], ['what am I sick of', 'sick of the rain', '2024-02-01', false],
    ['when did my dog die', 'my phone died on the bus', '2024-02-01', true], ['when did my dog die', 'Biscuit died this morning', '2024-02-01', false],
    ['кто мне помог с переездом', 'Помогите с переездом!', '2024-02-01', true], ['кто мне помог с переездом', 'Ванда помогла с переездом', '2024-02-01', false],
    ['when did I get my boat', 'I’d sell the bike after getting my boat: once I get it, I won’t need one', '2024-02-01', true], ['when did I get my boat', 'I got my boat, after waiting for it since May', '2024-02-01', false],
    ['when did I get my US visa', 'My Portuguese visa came today', '2024-02-01', true], ['when did I get my US visa', 'They gave us a Portuguese visa', '2024-02-01', true], ['when did I get my US visa', 'The visa came today', '2024-02-01', false], ['when did I get my US visa', 'US visa in my passport!', '2024-02-01', false],
    ['когда я получила визу в сша', 'Получила испанскую визу', '2024-02-01', true], ['когда я получила визу в сша', 'Виза в США есть!', '2024-02-01', false],
    ['what is Leo working on', 'Leo and I built a shed', '2017-09-09', true], ['what is Leo working on', 'Leo is working on a bridge', '2026-10-01', false], ['what was Leo working on in 2017', 'Leo and I built a shed', '2017-09-09', false],
  ] as [string, string, string, boolean][]) assert.equal(onlySounds(question, line, day, '2026-12-26'), sounds, `${question}: ${line}`);
});
test('his visa isn’t mine', () => {
  for (const [question, line, another] of [['when did I get my US visa', 'Omar has his US visa', true], ['when did I get my US visa', 'Picked up my US visa', false], ['when did I get my US visa', 'Omar has his US visa, a week after my US visa', false], ['how much is my rent', 'her rent is 1400', true], ['how much is my rent', 'rent is 1400', false],
    ['сколько стоит моя новая машина', 'его новая машина стоит миллион', true]] as [string, string, boolean][]) assert.equal(ofAnotherOne(question, line), another, `${question}: ${line}`);
});
test('"when did I get my US visa" is told by the note about it', async () => {
  const ask_ = small({ today: '2026-12-26', people: ['Omar Reyes'], notes: [['2018-02-06', 'I picked up my US visa', 'It rained, and the guard lent me his umbrella.'], ['2022-05-19', 'Omar has his US visa', 'It came with the mail on a Thursday.'], ['2025-10-09', 'I asked for a Portuguese student visa', 'The school sent the papers.']] });
  assert.match(say(await ask_('when did i get my us visa')), /Feb 6, 2018/u);
});
