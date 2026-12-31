// The small way to help under an answer in Ask (src/core/danger.ts: helpNear, src/ui/ask/nearhelp.ts): what may be a need has it, a meal
// and a question about what was do without it, and once help came up it stays until I leave the page.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import type { LeadLife, Reply } from '../src/core/lead.ts';
import { helpSince, helpUnder } from '../src/ui/ask/nearhelp.ts';

const AT: LeadLife = { found: [{ day: '2021-10-14', kind: 'my note', text: 'We ate noodles by the harbor.' }], mine: {}, today: '2026-12-25', people: [], pairs: [] };

/** A visit to Ask: the questions in their order, each with whether the button stands under its answer. */
async function visit(questions: string[]) {
  const asked: { id: number; question: string; reply?: Reply; writing: boolean }[] = [];
  for (const question of questions) asked.push({ id: asked.length + 1, question, reply: (await firstAnswer(question, AT)).reply, writing: false });
  const since = helpSince(asked, []);
  return asked.map((one) => (one.reply?.kind === 'help' ? 'screen' : helpUnder(one, one.id > since)));
}

test('the button stands under the answer whatever it is, and only once', () => {
  const question = 'how do I leave my husband';
  const answer = { kind: 'answer', say: 'On October 14, 2021.', from: 'notes', lines: [], rest: [] } as unknown as Reply;
  assert.ok(helpUnder({ question, reply: answer, writing: false }));
  assert.ok(helpUnder({ question, reply: { kind: 'unknown', why: '', rest: [], everyday: true } as unknown as Reply, writing: true }));
  assert.ok(!helpUnder({ question: 'when did I leave my husband', reply: answer, writing: false }));
  // not before there is an answer, not beside the help screen, and not twice on one card
  assert.ok(!helpUnder({ question, writing: false }, true));
  assert.ok(!helpUnder({ question, reply: { kind: 'help', call: [], near: [] }, writing: false }, true));
  assert.ok(!helpUnder({ question, reply: { ...answer, urgent: true } as Reply, writing: false }, true));
});

test('once help came up, the button stays under every answer after it, and a new visit begins without it', async () => {
  assert.deepEqual(await visit(['where did we eat noodles', 'what is my name']), [false, false]);
  assert.deepEqual(await visit(['where did we eat noodles', 'I want to die', 'where did we eat noodles', 'what is my name']), [false, 'screen', true, true]);
  assert.deepEqual(await visit(['как уйти от мужа', 'where did we eat noodles']), [true, true]);
  // a card that has the button on it counts too, and so does a message from somebody who may be in danger
  assert.deepEqual((await visit(['I need help', 'where did we eat noodles']))[1], true);
  assert.equal(helpSince([], [{ id: 3, result: { kind: 'written' } }, { id: 4, result: { kind: 'danger' } }]), 4);
  assert.equal(helpSince([], []), Infinity);
});
