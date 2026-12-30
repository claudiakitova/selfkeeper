// What I thought of something (src/core/opinion.ts), whose mom is asked about (whosekin.ts), and what counts as my own words (kinds.ts).
// Everybody here is made up.

import assert from 'node:assert/strict';
import test from 'node:test';

import { kindsIn, kindsOf } from '../src/core/kinds.ts';
import { marksOf } from '../src/core/mywords.ts';
import { isName } from '../src/core/names.ts';
import { byOpinion, opinionOf } from '../src/core/opinion.ts';
import { whoseKin } from '../src/core/whosekin.ts';
import { each, lifeOf, small, type Made } from './small.ts';

const WANDA: Made = {
  today: '2026-12-26',
  people: ['Otis', 'Marta', 'Lima tour guide'],
  notes: [
    ['2023-05-04', 'We went to Bergen', 'Rain for four days. I loved Bergen all the same.'],
    ['2024-02-11', 'I hope to see Lisbon', 'I want to go to Lisbon, it will be beautiful.'],
    ['2024-06-01', 'The pottery course began', 'Six of us and one wheel.'],
    ['2025-03-09', 'Ferry to Oslo', 'Mom loved Oslo. I counted gulls.'],
  ],
  posts: [
    ['2024-08-01', 'marshmallow spread on toast is disgusting, who eats that', 'Threads'],
    ['2022-07-10', 'прогулочный катер: скууучно, и ноги замерзли', 'Instagram'],
    ['2025-01-15', 'сходила на последний спектакль про кита, ужасно длинно'],
  ],
  replies: [
    ['2025-09-02', 'Otis', 'how was the planetarium', 'boring, we left early'],
    ['2025-09-20', 'Marta', 'you should try the ramen place, the ramen is amazing', 'ok will do'],
  ],
};
const NOTHING = { kind: 'unknown', why: 'Nothing here says so.', rest: [] } as const;
const said = (question: string): string => { const life = lifeOf(WANDA); const its = byOpinion(question, { ...NOTHING, rest: [] }, life, marksOf(life.mine)); return !its ? '-' : its.reply.kind === 'answer' ? its.reply.say : '?'; };

test('how it was is told by my own words beside it', () => {
  for (const [question, says] of [
    ['how was bergen', /I loved Bergen/u], ['did i like bergen', /I loved Bergen/u], ['what do i think of marshmallow spread', /disgusting/u],
    ['how was the planetarium', /boring, we left early/u], ['понравилось ли мне на прогулке', /скууучно/u], ['как мне последний спектакль', /ужасно длинно/u],
  ] as [string, RegExp][]) assert.match(said(question), says, question);
});
test('what I only hoped for, what somebody else thought, and a line without a word of how it was are not told', () => {
  for (const question of ['how was lisbon', 'did i like oslo', 'how was the pottery course', 'how was the ramen']) assert.equal(said(question), '-', question);
});
test('a week, a sleep and how a thing is done are no opinions', () => {
  for (const question of ['how was my week', 'how was my sleep last month', 'как мне доехать до озера', 'how was i in 2020', 'when was the play']) assert.equal(opinionOf(question), null, question);
});
test('"otis mom" typed without its signs is his mom', () => {
  const people = [{ name: 'Tom Reed' }, { name: 'Chris Lowe' }, { name: 'Otis' }];
  for (const [typed, meant] of [
    ['when is toms moms birthday', "when is tom's mom's birthday"], ['when did toms dad call', "when did tom's dad call"], ["when is toms mom's birthday", "when is tom's mom's birthday"],
    ['chris mom called', 'chris mom called'], ['when is moms birthday', 'when is moms birthday'], ['whats moms name', 'whats moms name'], ['cats dog', 'cats dog'],
  ]) assert.equal(whoseKin(typed, people), meant);
});
test('a chat called by what somebody does is nobody of that name', () => {
  for (const [name, is] of [['Lima tour guide', false], ['Pottery class (Oslo)', false], ['Hotel Vista | Bergen', false], ['Otis', true], ['Otis Lane', true], ['Vincent van Dam', true], ['Aunt Bea', true]] as [string, boolean][]) assert.equal(isName(name), is, name);
});
test('a post anywhere is my own words', () => {
  const [list, set] = [kindsIn(['diary', 'X post']), kindsOf(['diary', 'X post'])];
  for (const [kind, is] of [['Threads post', true], ['LinkedIn post', true], ['X post', true], ['diary', true], ['chat', false]] as [string, boolean][]) { assert.equal(list.includes(kind), is, kind); assert.equal(set.has(kind), is, kind); }
  assert.equal(kindsOf(['diary']).has('Threads post'), false);
});
test('on the page: a post on Threads is found, and a hotel by its street is nobody', async () => {
  await each(small(WANDA), [
    ['what do i think of marshmallow spread', /^On Aug 1, 2024 I wrote: marshmallow spread on toast is disgusting/u],
    ['did otis pass his driving test', /^\? Nothing here says so/u],
  ]);
});
