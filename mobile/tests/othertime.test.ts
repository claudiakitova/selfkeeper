// Nothing from the time that was asked for, and a line from another time: it stands under "Nothing here from 2022 says so" only when it
// has all that was asked for, is never told in that sentence, and never as a reason. The people and everything they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { say, small } from './small.ts';

const ask = small({
  notes: [['2021-06-14', 'Kite', 'Bought a red kite for Owen at the pier'], ['2020-07-02', 'Бергамо', 'Приехала в Бергамо, дождь и пироги с тыквой']],
  replies: [['2023-02-02', 'Owen Marsh', 'did you buy milk', 'yes and bread']],
  said: [],
});

test('a line from another year is shown when it has all that was asked for', async () => {
  const reply = await ask('did i buy a kite for owen in 2022');
  assert.equal(say(reply), '? Nothing here from 2022 says so.');
  assert.ok(reply.kind === 'unknown' && reply.otherTime && reply.rest.length === 1 && /red kite/u.test(reply.rest[0].text));
});

test('a line from another year with a part of it is no answer', async () => {
  const said = say(await ask('what did i buy for owen in may 2022'));
  assert.doesNotMatch(said, /milk|bread/u);
  assert.doesNotMatch(say(await ask('зачем я приезжала в бергамо в конце 2023')), /пироги/u);
});
