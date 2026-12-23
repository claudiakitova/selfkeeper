// A guess in livelier words (src/core/lively.ts): what the phone's AI may change, and what it may not. No test here can
// run the phone's AI itself; these are the ways a small model goes wrong, and each must fall back to the plain sentence.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lively, livelySaid } from '../src/core/lively.ts';

const SAY = "In 2027 I'll probably still be writing to 5 of the 6 people I write with now. Around July I'll probably write my 3,000th message.";

test('the same guess in better words is kept', () => {
  for (const good of [
    "5 of my 6 people will probably still be around in 2027, and around July I'll likely hit message 3000.",
    "Rewritten: Come 2027, I'll probably still be writing to 5 of my 6 people. My 3,000th message should land around July!",
    '"By July I\'ll likely write message number 3,000, and in 2027 I\'ll probably still have 5 of my 6 people."',
  ]) assert.ok(livelySaid(good, SAY), good);
  assert.equal(livelySaid('Maybe Nina \u2014 there\'s a 44% chance we still write in 2027.', "There's a 44% chance that Nina and I will still be writing at the end of 2027."), "Maybe Nina, there's a 44% chance we still write in 2027.");
});

test('anything else falls back to the plain sentence', () => {
  for (const bad of [
    '',
    SAY,
    "In 2027 I'll probably still be writing to 4 of my 6 people, and around July I'll write my 3,000th message.", // another number
    "In 2027 I'll probably still be writing to 5 of my 6 people.", // left something out
    "In 2027 I'll probably write to 5 of my 6 people, and around July send Leo my 3,000th message.", // a new name
    "In 2027 I will be writing to 5 of my 6 people, and around July comes my 3,000th message.", // a fact, not a guess
    "In 2027 you'll probably still write to 5 of your 6 people. Around July comes the 3,000th message.", // to me, not by me
    "In 2027 I'll probably not be writing to 5 of my 6 people, and around July comes my 3,000th message.", // the opposite
    "In 2027 I'll probably be happy and write to 5 of my 6 people, and around July comes my 3,000th message.", // a feeling
    "In 2027 I'll probably still love 5 of my 6 people, and around July comes my 3,000th message.",
    "In 2027 I'll probably still be writing to 5 of the 6 people. Around July, my 3,000th message. Two new friends too.", // new
    "Will I still write to 5 of my 6 people in 2027? Probably! And around July my 3,000th message.", // a question
    "- 2027: 5 of 6 people, probably\n- July: 3,000th message",
    `${"I'll probably still be writing to 5 of the 6 people in 2027, around July my 3,000th message, ".repeat(4)}and so on.`,
  ]) assert.equal(livelySaid(bad, SAY), null, bad);
  assert.equal(livelySaid("I'll probably walk less than last January, when it was 6,457 steps.", "I'll probably walk more than last January, when it was 6,457 steps."), null);
});

test('an AI that refuses, is late, or is asked in Russian leaves the plain sentence', async () => {
  const good = "5 of my 6 people will probably still be around in 2027, and around July I'll likely hit message 3000.";
  assert.equal(await lively(SAY, async () => good), good);
  assert.equal(await lively(SAY, async () => Promise.reject(new Error('no'))), null);
  assert.equal(await lively(SAY, () => new Promise(() => undefined), 20), null);
  assert.equal(await lively('В 2027 году, скорее всего, 5 из 6.', async () => good), null);
});
