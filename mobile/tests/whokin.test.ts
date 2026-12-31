// "Who is my brother?", "What's my grandmother's name?", "Who is my husband?" (src/core/whokin.ts, whois.ts), and "What's Leo's phone number?",
// "What's my address?" (src/core/contacts.ts): told by the line that says whose it is, and by no line that only has the word. Everybody here
// is made up, and so are the numbers.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { contactAsked } from '../src/core/contacts.ts';
import { kinAsked } from '../src/core/whokin.ts';
import { each, none, say, small } from './small.ts';

test('which questions ask who one of my family is', () => {
  for (const [question, kins] of [['who is my brother', 'brother'], ["what's my grandmother's name?", 'grandma'], ['do i have siblings', 'brother sister'], ['как звали мою бабушку', 'grandma'], ['есть ли у меня дети', 'son daughter'], ['кто мой дядя', 'uncle']]) assert.equal(kinAsked(question)?.kins.join(' '), kins, question);
  for (const question of ['who is my dentist', 'when did my brother call', 'who is my brother seeing', 'what is my name', 'кто мой врач']) assert.equal(kinAsked(question), null, question);
});
test('one of my family is told by the line that says who they are', async () => {
  const life = small({
    today: '2026-12-26', people: ['Wanda Moss', 'Agnes Bell'],
    notes: [
      ['1990-05-05', 'My brother Hugo was born', 'It snowed that night.'], ['2021-03-03', 'I found an old letter', 'It says my grandmother was called Rosalind after a ship, which nobody had told me. I read it twice on the stairs and then once more in the kitchen.'],
      ['2019-04-04', 'A dream about my grandmother', 'She was rowing a boat.'], ['2020-02-02', 'A walk along the river', 'I thought for a long time about the summers by the lake and about the boats of my uncle Ferdinand.'],
      ['2022-06-06', 'My husband\'s cousin came to lunch', 'We sang until four.'],
    ],
    posts: [['2024-01-01', 'Father Christmas was late this year, and so was everybody else'], ['2023-02-02', 'соседа моей бабушки звали Кузьмой, представляете']],
  });
  await each(life, [
    ['who is my brother', /My brother Hugo was born/u], ['do i have a brother', /My brother Hugo/u], ["what is my brother's name", /Hugo/u], ['есть ли у меня брат', /My brother Hugo/u],
    ["what's my grandmother's name", /my grandmother was called Rosalind/u], ['who is my uncle', /my uncle Ferdinand/u],
  ]);
  await none(life, ['who is my father', 'who is my cousin', 'do i have a sister', 'who is my son', 'who is my aunt'], /Christmas|sang|Ferdinand|Hugo/u);
  await none(life, ['как звали мою бабушку'], /Кузьмой/u);
});
test('my husband is the one a note of mine has the wedding with', async () => {
  const life = small({ today: '2026-12-26', people: ['Leo Hart', 'Omar (not my cousin)', 'Wanda Moss'], notes: [['2015-06-20', 'Leo and I got married', 'Eleven guests and rain.']], posts: [['2024-01-01', 'My neighbor and her husband sang in the yard all night']] });
  await each(life, [['who is my husband', /^Leo(?: Hart)? and I got married on Jun 20, 2015\./u], ['кто мой муж', /поженились 20 июня 2015/u], ['когда я вышла замуж', /20 июня 2015/u]]);
  assert.doesNotMatch(say(await life('who was my boyfriend before leo')), /Leo(?: Hart)? and I got married/u);
});
test('which questions ask for a number or an address', () => {
  for (const [question, what, mine] of [["what's leo's phone number", 'phone', false], ['whats my address', 'address', true], ['my email', 'email', true], ['телефон вани', 'phone', false], ['какой у меня адрес', 'address', true], ['какая у меня почта', 'email', true]] as const) assert.deepEqual(contactAsked(question), { what, mine }, question);
  for (const question of ['what was my address in graz', 'what is the address of the bakery', 'when did i change my number', 'my lucky number', 'who emailed me', 'почта россии закрыта']) assert.equal(contactAsked(question), null, question);
});
test('a number is told by the one who says it is theirs', async () => {
  const life = small({
    today: '2026-12-26', people: ['Leo Hart', 'Wanda Moss', 'Priya Nair'],
    replies: [
      ['2026-05-05', 'Leo Hart', 'my new number is 555 010 4477 save it', 'Saved!'], ['2026-06-06', 'Leo Hart', 'The plumber: 555 010 9921', 'Thanks'],
      ['2026-07-07', 'Wanda Moss', 'the taxi is 555 010 3355', 'ok, on my way'], ['2026-04-04', 'Priya Nair', 'What is your email?', 'irene@example.com, write any time'],
      ['2026-08-08', 'Wanda Moss', 'did you find the proof of address?', 'Not yet, still looking'], ['2026-03-03', 'Priya Nair', 'hi', 'My number is 555 010 2288 now'],
    ],
  });
  await each(life, [["what's leo's phone number", /555 010 4477/u], ['телефон лео', /555 010 4477/u], ['what is my email', /irene@example\.com/u], ['whats my phone number', /555 010 2288/u]]);
  await none(life, ["what's wanda's phone number", 'whats my address', 'какой у меня адрес'], /555|proof/u);
});
