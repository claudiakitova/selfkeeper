// A letter to myself (src/core/letters.ts): closed until its day, open on Me until I read it, and never a word of it before.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apartIn, inDanger, rowsOf } from '../src/core/ahead-me.ts';
import { untilWords } from '../src/core/coming.ts';
import { letters, lettersLine, openings, opensOn, sampleLetters, sealed, sealing, unread } from '../src/core/letters.ts';
import { meCard, mePages } from '../src/core/me-ahead.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { FileLife } from '../src/core/readers.ts';
import { typedFile, typedFrom } from '../src/core/typed.ts';
import { findWrote, wroteHere } from '../src/core/wrote.ts';
import { askLife } from '../src/core/questions.ts';
import { ireneWithPages, say, small } from './small.ts';

const TODAY = '2026-12-26';
const WORDS = 'I hope the bicycle still has its bell.';
const letter = (id: string, on: string, opens: string, more: Mine = {}): Mine => ({
  ...Object.fromEntries(sealing(WORDS, opens, on).map(([part, words]) => [mineKey.part('toself', id, part), words as string])),
  ...Object.fromEntries(Object.entries(more).map(([part, words]) => [mineKey.part('toself', id, part), words])),
});
const files = new FileLife();
const at = (mine: Mine, today = TODAY) => letters(mine, today, apartIn({ life: null, files, mine, today }));
const me = (mine: Mine, today = TODAY) => {
  const has = { letters: at(mine, today), dreads: [], moves: [], chores: [], mine, today };
  return { card: meCard({ ...has, things: [] }), row: rowsOf(mePages({ ...has, wishes: [], places: null, born: null }), today).rows.find(({ key }) => key === 'letters')?.detail };
};

test('it opens in half a year, in a year or in five, on the same day of the month', () => {
  assert.deepEqual([opensOn('half', TODAY), opensOn('year', TODAY), opensOn('five', TODAY)], ['2027-06-26', '2027-12-26', '2031-12-26']);
  assert.deepEqual([opensOn('half', '2027-08-31'), opensOn('year', '2028-02-29'), opensOn('five', '2028-02-29')], ['2028-02-29', '2029-02-28', '2033-02-28']);
});

test('closed until its day, then open on Me until I have read it', () => {
  const mine = letter('a', TODAY, '2027-12-26');
  assert.deepEqual([at(mine)[0].closed, lettersLine(at(mine), TODAY), me(mine).card, me(mine).row], [true, 'Closed until December 26, 2027', null, 'Closed until December 26, 2027']);
  assert.equal(at(mine, '2027-12-25')[0].closed, true);
  const then = me(mine, '2027-12-26');
  assert.deepEqual([then.card?.label, then.card?.title, then.card?.detail, then.card?.to, then.card?.params, then.row], ['Opened today', 'A letter from me is open', 'I wrote it on December 26, 2026', '/letters', { id: 'a' }, 'One is open']);
  assert.doesNotMatch(JSON.stringify([me(mine), then]), /bicycle/);
  // I didn't open the app that week
  assert.equal(me(mine, '2028-01-03').card?.label, 'Opened on December 26');
  const read = { ...mine, 'toself:a:seen': '2028-01-03' };
  assert.deepEqual([me(read, '2028-01-04').card, me(read, '2028-01-04').row], [null, undefined], 'with none closed the page waits behind the last row');
  assert.deepEqual([untilWords({ text: 'My letter to myself opens' }), openings(mine, TODAY)], ['until my letter to myself opens', [{ id: 'a', day: '2027-12-26', why: 'I wrote it on Dec 26, 2026' }]]);
});

test('soon after a death, in a time with care, and what was kept after the ways to get help: Me says nothing', () => {
  const mine = letter('a', '2025-12-26', TODAY);
  assert.equal(me(mine).card?.to, '/letters');
  for (const more of [{ [mineKey.personGone('Rosa')]: '2026-12-01' }, { [mineKey.care('2026-12')]: 'yes' }] as Mine[]) assert.equal(me({ ...mine, ...more }).card, null, JSON.stringify(more));
  const risky = letter('a', TODAY, '2027-12-26', { apart: 'yes' });
  assert.deepEqual([at(risky)[0].closed, at(risky)[0].risky, me(risky).card, unread(at(risky)).length, sealed(at(risky)).length, openings(risky, TODAY).length], [false, true, null, 0, 0, 0]);
});

test('ordinary letters are kept as they are, and one that may mean I am in danger asks first', () => {
  for (const words of [WORDS, 'I hope I finished the course and that Mom is well.', 'Dear me, are you still afraid of the phone? I was so tired this year.', 'Remember how happy we were at the lake. Did you learn to swim?', 'Надеюсь, мы переехали и у нас есть собака. Не забудь позвонить бабушке.', 'This was a hard year, and I got through it.']) assert.equal(inDanger(words, 'dread'), false, words);
  for (const words of ["I won't be here when this opens.", "I don't want to live anymore.", 'Я не хочу жить.']) assert.equal(inDanger(words, 'dread'), true, words);
});

test('everything I wrote has it closed, a search finds it by its date only, and the file brings it back', () => {
  const mine = letter('a', TODAY, '2027-12-26');
  const all = wroteHere({ mine, notes: [], homes: [], files, asks: askLife(null), today: TODAY });
  assert.deepEqual(all.map(({ part, under, instead, closed }) => [part, under, instead, closed]), [['letters', 'I wrote it on Dec 26, 2026. Closed until Dec 26, 2027', 'A letter to myself', 'Closed until Dec 26, 2027']]);
  assert.deepEqual([findWrote(all, 'bicycle').length, findWrote(all, 'letters 2027').length], [0, 1]);
  const file = typedFile({ mine, notes: [], homes: [] }, [], null, TODAY);
  assert.match(file, /<h2>Letters to myself<\/h2>\n<p><small>Dec 26, 2026<\/small><br><span class="words">I hope the bicycle/);
  assert.deepEqual(typedFrom(file)?.mine, mine);
});

test('Ask says until when it is closed, never a word of it', async () => {
  const ask = ireneWithPages({}, TODAY);
  for (const question of ['When does my letter to myself open?', 'letters to myself', 'When can I read my letter?', 'Show me my letters to myself', 'What did I write to myself a year ago?']) {
    const reply = await ask(question);
    assert.equal(say(reply), 'My letter to myself is closed until November 30, 2027. The last one I read is from November 23, 2025.', question);
    assert.ok(reply.kind === 'answer' && reply.open === 'letters');
  }
  assert.equal(say(await ask('Когда откроется моё письмо себе?')), 'Моё письмо себе закрыто до 30 ноября 2027. Последнее прочитанное написано 23 ноября 2025.');
  assert.equal(say(await ask('What is coming in November 2027?')), 'On November 30 my letter to myself opens.');
  assert.equal(say(await ask('Что будет в ноябре 2027?')), '30 ноября откроется моё письмо себе.');
  assert.doesNotMatch(JSON.stringify([await ask('pigeons'), await ask('What did I write about pigeons?')]), /laughed at the pigeons/);
  const none = small({ notes: [['2026-05-01', 'Planted beans']] });
  assert.equal(say(await none('Can I write a letter to my future self?')), 'There is none yet. One that I write now opens in a year.');
  assert.equal(say(await none('Хочу написать письмо себе')), 'Здесь пока нет ни одного. Письмо, написанное сейчас, откроется через год.');
  // letters from others are something else
  for (const question of ['When does the letter from Anna come?', 'Who wrote me a letter?']) { const reply = await ask(question); assert.ok(reply.kind !== 'answer' || reply.open !== 'letters', question); }
});

test("Irene has one closed and one she has read", () => {
  const all = letters(sampleLetters(TODAY), TODAY);
  assert.deepEqual(all.map(({ on, opens, closed, seen }) => [on, opens, closed, seen]), [['2026-11-30', '2027-11-30', true, null], ['2025-11-23', '2026-11-23', false, '2026-11-23']]);
});
