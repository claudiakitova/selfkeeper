// Every plain object of the language has a "constructor" of its own, so a table that is looked up with a word somebody typed must know its own
// words only: "Where is the lego constructor?" was once read as a piece of the program. The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { doingAsked, didAsked } from '../src/core/oncemore.ts';
import { unescapeHtml } from '../src/core/text.ts';
import { saysDone } from '../src/core/wholeenglish.ts';
import { plainly } from '../src/core/whowhat.ts';
import { small, type Made } from './small.ts';

const MADE: Made = {
  notes: [['2026-03-02', 'Toys', 'the lego constructor is on the top shelf'], ['2026-04-05', 'Bought a constructor for Leo']],
  diary: [['2026-05-01', 'Собрали конструктор с Лео, constructor из коробки почти целый.']],
  replies: [['2026-02-11', 'Priya Nair', 'is the constructor yours', 'yes, from the flea market']],
};
const PIECE = /\[native code\]|function |\[object|undefined|NaN/u;

test('a word that is also a piece of the language is a word like any other', async () => {
  const ask = small(MADE);
  for (const question of ['Where is the lego constructor?', 'constructor', 'when did i buy the constructor', 'did i ever constructor', 'how old is constructor', 'who is my constructor', "my constructor's birthday", 'how many constructors do i have', 'have i been to constructor', 'что с constructor', 'где constructor', 'сколько лет constructor', 'constructor лет', 'я была в constructor']) {
    const reply = await ask(question);
    assert.ok(!PIECE.test(JSON.stringify(reply)), `${question}: ${JSON.stringify(reply).slice(0, 200)}`);
  }
  const where = await ask('Where is the lego constructor?');
  assert.ok(where.kind === 'answer' && where.say.includes('top shelf'), JSON.stringify(where).slice(0, 200));
});

test('and the tables answer for their own words only', () => {
  assert.equal(plainly('where is the lego constructor'), 'where is the lego constructor');
  assert.equal(unescapeHtml('&constructor; &amp;'), '&constructor; &');
  assert.ok(!saysDone('constructor', 'I went home'));
  for (const question of ['when did i constructor the shed', 'when did i last constructor', 'did i constructor']) assert.ok(!PIECE.test(String(doingAsked(question)?.did ?? didAsked(question)?.did ?? '')), question);
});
