// Asking a life with a lot in it that has nothing to do with the question (busy.ts): namesakes, people called like a town or a month, group
// chats, hundreds of events for work, and friends who write about themselves. What was true of Irene Brooks stays true.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import { irene } from './busy.ts';
import { say } from './small.ts';

const life = await irene(true);
const ask = async (question: string) => say((await firstAnswer(question, life)).reply);

test('what is so in her life is still told', async () => {
  const want: [string, RegExp][] = [
    ['Who is Leo?', /^I moved in with Leo Hart on Apr 1, 2022\. We have written 1,321 messages here since March 2021/u],
    ['Who is Anna?', /^Anna Berg and I have written 1,502 messages here since January 2019/u],
    ["When is Anna's birthday?", /^Anna Berg's birthday is on March 13/u],
    ['Who do I live with?', /^I moved in with Leo/u],
    ['Who do I write with most?', /^I wrote most with Anna Berg: 1,502 messages\. Then Leo Hart \(1,321\) and Grandpa \(983\)/u],
    ['When did I go to Lisbon?', /^I was in Lisbon twice: Aug 13 to 21, 2021 and Jul 2 to 7, 2022\./u],
    ["How is Grandpa's knee?", /the knee is better/u],
    ['Who calls me sweetheart?', /^Grandpa, in 96 messages here/u],
    ['Who is Daniel?', /^\? There is more than one Daniel here/u],
  ];
  for (const [question, says] of want) assert.match(await ask(question), says, question);
});

test('and what isn’t so isn’t told by somebody else’s line', async () => {
  for (const question of ['Am I married?', 'Am I pregnant?', 'Did I move to Paris?', 'Have I been to Paris?', 'Do I have kids?', 'When did I get married?', 'Я замужем?', 'Я беременна?', 'Была ли я в Париже?']) assert.match(await ask(question), /^\? /u, question);
});
