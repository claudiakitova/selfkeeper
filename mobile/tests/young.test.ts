// A child of mine who goes to school is never offered as the one to call or to write to when I can't go on (young.ts), and a grown one is.

import assert from 'node:assert/strict';
import test from 'node:test';

import { lastWords } from '../src/core/lastwords.ts';
import { help, writeTo } from '../src/core/lead.ts';
import { marksOf } from '../src/core/mywords.ts';
import type { FileLife } from '../src/core/readers.ts';
import { young } from '../src/core/young.ts';

const TODAY = '2026-12-01';
const says = (name: string, ...lines: string[]): FileLife['replies'] => lines.map((text, i) => [`2026-1${i % 2}-0${1 + (i % 9)}`, name, text, 'ok']);
const files = (...replies: FileLife['replies'][]) => ({ replies: replies.flat().sort((a, b) => (a[0] < b[0] ? -1 : 1)), said: [], talk: new Map() }) as unknown as FileLife;

const KID = says('Owen', 'mom can i stay at sams', 'Mom where are you', 'mommy', 'i have so much homework', 'no school tomorrow!!', 'ok');
const TIMKA = says('Тимка', 'мам а что на ужин', 'мам', 'мама я дома', 'мам учительница сказала ты должна прийти', 'получил пятерку', 'ладно');
const GROWN = says('Nora', 'Mom can you talk', 'Mom, the baby is sleeping', 'mom!!', 'work was long', 'love you');
const SISTER = says('Оля', 'мама звонила', 'мама опять про давление', 'мама приедет', 'уроки с детьми до ночи', 'в школу бежим', 'люблю');

test('who calls me "Mom" and writes about homework is a child', () => {
  const all = files(KID, TIMKA, GROWN, SISTER);
  assert.deepEqual(['Owen', 'Тимка', 'Nora', 'Оля', 'Nobody'].filter((name) => young(all, name)), ['Owen', 'Тимка']);
});

test('a card for a hard moment offers the grown ones only', () => {
  const all = files(KID, TIMKA, GROWN, SISTER);
  const people = ['Owen', 'Тимка', 'Nora', 'Оля'].map((name, i) => ({ name, group: false, first: '2026-01-01', last: `2026-11-0${9 - i}`, messages: 100 - i }));
  const life = { people, mine: {}, today: TODAY, months: new Map(), ...lastWords({ people, months: new Map() } as never, all, {}, TODAY, {} as never) };
  assert.deepEqual(writeTo(life, marksOf({})), ['Nora', 'Оля']);
  assert.deepEqual(help(life, marksOf({})).near, ['Nora', 'Оля']);
  // what the child wrote worried me: they come first
  const close = { 'person:Owen:close': 'yes' };
  assert.equal(help({ ...life, mine: close }, marksOf(close), false, 'Owen').near[0], 'Owen');
  assert.ok(!help({ ...life, mine: close }, marksOf(close)).near.includes('Owen'));
});
