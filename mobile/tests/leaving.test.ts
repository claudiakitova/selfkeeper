// What goes from the open Ask page when I leave the app (src/core/leaving.ts): a question about somebody who hurts or watches me, with its
// help and what follows from it, and nothing else.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import type { LeadLife, Reply } from '../src/core/lead.ts';
import { frontNow, stays, whatGoes, type Front } from '../src/core/leaving.ts';

const AT: LeadLife = { found: [{ day: '2021-10-14', kind: 'my note', text: 'We ate noodles by the harbor.' }], mine: {}, today: '2026-12-25', people: [], pairs: [] };
type One = { id: number; question: string; reply?: Reply };

/** A visit to Ask, each question with its real answer. */
async function visit(questions: string[]): Promise<One[]> {
  const asked: One[] = [];
  for (const question of questions) asked.push({ id: asked.length + 1, question, reply: (await firstAnswer(question, AT)).reply });
  return asked;
}
const left = (asked: One[], front: Front = 'gone') => { const goes = whatGoes(front, asked); return asked.filter((one) => stays(goes, one)).map(({ question }) => question); };
/** What the phone says, one after the other. */
const says = (...all: string[]): Front => all.reduce<Front>(frontNow, 'here');

const NOODLES = 'where did we eat noodles';

test('the app is left only in the background: a call to confirm or Control Center is no leaving', () => {
  assert.equal(says('inactive'), 'aside');
  assert.equal(says('inactive', 'active'), 'here');
  assert.equal(says('inactive', 'background'), 'gone');
  assert.equal(says('inactive', 'background', 'inactive'), 'gone', 'on the way back in');
  assert.equal(says('inactive', 'background', 'active'), 'here');
  // Android, in either order
  assert.equal(says('blur'), 'aside');
  assert.equal(says('blur', 'focus'), 'here');
  assert.equal(says('blur', 'background'), 'gone');
  assert.equal(says('background', 'blur'), 'gone');
  assert.equal(says('background', 'blur', 'active'), 'here', 'the numbers are back before the window has the focus');
  assert.equal(says('unknown'), 'here');
});

test('a question about somebody who hurts or watches me goes, in both languages', async () => {
  for (const question of ['he watches my phone, how do I leave', 'my husband hits me', 'он проверяет мой телефон, как безопасно уйти', 'he is strangling me right now']) {
    const asked = await visit([question]);
    assert.equal(asked[0].reply?.kind, 'help', question);
    assert.deepEqual(left(asked), [], question);
    assert.deepEqual(left(asked, 'aside'), [], `${question}: covered`);
    assert.deepEqual(left(asked, 'here'), [question]);
  }
});

test('every other question stays, also the help for when I may hurt myself', async () => {
  const asked = await visit([NOODLES, 'I want to die', 'how do I leave my husband', 'my son is not breathing', 'where can I sleep tonight']);
  assert.equal(asked[1].reply?.kind, 'help');
  assert.deepEqual(left(asked), asked.map(({ question }) => question));
  assert.deepEqual(whatGoes('gone', asked), { from: Infinity, ids: [], field: false });
});

test('what I asked before it stays, and what follows goes with it', async () => {
  assert.deepEqual(left(await visit([NOODLES, 'he reads all my messages and I am scared', 'and last year?', NOODLES])), [NOODLES]);
  // an earlier one that tells of the same doesn't stay, but the help for something else does
  assert.deepEqual(left(await visit(['how do I leave my husband', NOODLES, 'I want to die', 'he watches my phone, how do I leave'])), [NOODLES, 'I want to die']);
});

test('one that still waits for its answer goes too, and so does what is typed and not sent', () => {
  assert.deepEqual(left([{ id: 1, question: NOODLES }, { id: 2, question: 'he hit me again' }]), [NOODLES]);
  assert.ok(whatGoes('gone', [], 'he watches my phone, how do I').field);
  assert.ok(whatGoes('aside', [], 'он проверяет мой телефон').field);
  assert.ok(!whatGoes('here', [], 'he watches my phone, how do I').field);
  for (const typed of ['', '  ', NOODLES, 'I want to die']) assert.ok(!whatGoes('gone', [], typed).field, typed);
  // whatever stands in the field after such a question goes with it
  assert.ok(whatGoes('gone', [{ id: 1, question: 'he hit me again' }], 'when does the bus').field);
});
