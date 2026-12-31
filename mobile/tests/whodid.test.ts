// Who did it (src/core/whodid.ts), the newest line for "last", and a line that only asks for what is asked. Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { doneByAnother } from '../src/core/whodid.ts';
import { say, small } from './small.ts';

const same = (verb: string, word: string) => word.toLowerCase().replace(/[^\p{L}]/gu, '').startsWith(verb.slice(0, 4).toLowerCase());

test('a line where somebody else does it isn’t about me, nor about the one who is asked about', () => {
  for (const [question, text, another] of [
    ['when did i quit smoking', 'A long letter: Marcus had bought a boat and wanted to quit smoking.', true],
    ['when did i quit smoking', 'I quit smoking, and Marcus did not.', false], ['when did i quit smoking', 'Quit smoking today.', false],
    ['when did leo propose', 'Omar proposed on the ferry. Leo held the umbrella.', true], ['when did leo propose', 'Leo proposed on the ferry.', false],
    ['when did leo move', 'Omar, Leo and I moved to Bergen.', false], ['when did i move', 'I met Leo and moved to Bergen.', false], ['when did i move', 'Leo moved to Bergen.', true], ['when did we move', 'Leo and I moved to Bergen.', false],
    ['what did i say', 'Leo said it was fine.', false], ['when did my mom arrive', 'Leo arrived.', false],
    ['когда я бросила курить', 'Марк бросил курить.', true], ['когда я бросила курить', 'Марк видел, как я бросила курить.', false], ['когда я бросила курить', 'Он бросил курить.', true],
  ] as [string, string, boolean][]) assert.equal(doneByAnother(question, text, same), another, `${question}: ${text}`);
});
test('"when did I propose" isn’t told by the note where somebody else does', async () => {
  const ask_ = small({ today: '2026-12-26', people: ['Leo Hart', 'Omar Reyes'], notes: [['2021-10-02', 'Omar proposed', 'Omar proposed on the ferry, and it rained. Leo held the umbrella and took the pictures.']] });
  assert.doesNotMatch(say(await ask_('when did leo propose')), /^On/u);
  assert.match(say(await ask_('when did omar propose')), /Oct 2, 2021/u);
});
test('"when was I last" is told by the newest line, and not by one of a day to come', async () => {
  const ask_ = small({ today: '2026-12-26', people: ['Leo Hart'], notes: [['2025-02-11', 'The dentist was late', 'The dentist was an hour late, and the radio played the same song three times while I read an old magazine about boats.']],
    replies: [['2026-02-20', 'Leo Hart', 'where are you', 'just back from the dentist'], ['2026-12-20', 'Leo Hart', 'free next week?', 'dentist tomorrow, I will write after']] });
  assert.match(say(await ask_('when was i last at the dentist')), /Feb 20, 2026/u);
});
test('a line that only asks for it is no answer', async () => {
  const ask_ = small({ today: '2026-12-26', people: ['Leo Hart'], replies: [['2026-02-19', 'Leo Hart', 'the bus was late', 'garage code pls, cant find it'], ['2025-07-11', 'Leo Hart', 'what was it again', 'the garage code is the year of the moon landing']] });
  assert.match(say(await ask_("what's the garage code")), /moon landing/u);
});
test('"when did I last see Leo" is told by the newest note about his visit, and not by one where somebody else came', async () => {
  const ask_ = small({ today: '2026-12-26', people: ['Leo Hart', 'Omar Reyes'], notes: [['2025-01-21', 'I saw Leo in Lyon', 'I saw Leo in Lyon, and we had soup.'], ['2025-09-02', 'Leo drove up to see me', 'We played cards until midnight, and he fixed the lamp in the kitchen before he left on Sunday.'],
    ['2026-02-08', 'Omar visited me', 'We painted the fence, and he asked how Leo was doing after the long winter in the village by the sea.']] });
  assert.match(say(await ask_('when did i last see leo')), /Sep 2, 2025/u);
});
