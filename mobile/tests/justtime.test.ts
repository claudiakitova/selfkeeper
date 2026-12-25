// A question about a time and nothing else, in a life full of AI chats and searches (src/core/justtime.ts, lead.ts, asked.ts): what I wrote,
// whom I wrote with and where I was come before their titles. Irene and everyone here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { justTime } from '../src/core/justtime.ts';
import { each, irene, none, small } from './small.ts';

test('a question that asks what was then, and nothing else', () => {
  for (const one of ['What happened a year ago in April?', 'what was i doing in october last year', 'And in February?', 'in late May', 'What was going on two years ago?', 'Tell me everything about June 2025', "what's happened since 2024", 'How was my summer?', 'april 2026',
    'Что было год назад в апреле?', 'что происходило в октябре', 'А в мае?', 'Чем я занималась прошлым летом?', 'Как было в 2021 году?', 'расскажи про март 2021', 'что у меня было в начале декабря'])
    assert.ok(justTime(one), one);
  for (const one of ['Did I write more in 2021 and 2022?', 'What did I write to May in 2025?', 'What did May write to me in 2025?', 'How much did I sleep in April?', 'How many photos did I take in June?', 'Where was I in April 2026?', 'Who was I with in April?', 'What did I buy a year ago?',
    'Was I happy in 2021?', 'What happened with Leo in April?', 'What happened at work in June?', 'When did April happen to call?', 'What did I draw last summer?', '', '?',
    'Что я ела в апреле?', 'Кто мне писал в мае?', 'Где я была в июне 2025?', 'Сколько я спала в апреле?', 'Что было с Лео в апреле?', 'Что писала Майя в 2025 году?', 'Что было на работе в июне?', 'Почему в мае было так?'])
    assert.ok(!justTime(one), one);
});

test('a month is told by where I was, whom I wrote with and my photos when no line of it may lead', async () => {
  await each(irene(), [
    ...['What happened a year ago in April?', 'what happend a year ago in april', 'What was going on in April last year?', 'and in april 2026'].map((q): [string, string] => [q, 'In April 2026 I lived in Berlin, wrote with Grandpa, Mom, Leo and 2 more people and took 4 photos.']),
    ['Что было год назад в апреле?', 'В апреле 2026: дом: Берлин; в переписке: дедушка, мама, Leo и ещё 2; фото: 4.'], ['что происходило в октябре', /^В октябре 2026: дом: Берлин; в переписке: /],
    ['what hapened in febuary 2024', /^In February 2024 I lived in Berlin/], ['What happened in February 2024?', /^In February 2024 I lived in Berlin, wrote with Anna, Leo, Grandpa and 3 more people/],
    // my own words of that time still come first
    ['What happened in November 2026?', /First frost|November 2026/], ['What did I do recently?', /^On Nov 27, 2026 I wrote: First frost/],
  ]);
  // another question about the same month isn't answered with it
  await none(irene(), ['Did I write more in 2021 and 2022?', 'What did I write to May in 2025?', 'What did May write to me in 2025?', 'How much did I sleep in April?', 'What did I buy in April 2026?', 'What happened with Bob in April 2026?', 'Что я ела в апреле 2026?', 'Что было с Борисом в апреле 2026?'], /I lived in Berlin, wrote|дом: Берлин/u);
});

test('the title of an AI chat or a search never comes before what somebody wrote, and is not told as what I did', async () => {
  const asked: [string, string][] = [['2026-04-03', 'Names for a cat'], ['2026-04-09', 'Rewrite my intro'], ['2026-04-20', 'Pasta for two']];
  const searches: [string, string][] = [['2026-04', 'how to grow cat grass'], ['2026-03', 'red shoes']];
  const full = small({ asked, searches, people: ['Anna Berg'], replies: [['2026-04-05', 'Anna Berg', 'Are you at the lake?', 'yes, come over']], said: [['2026-04-05', 'Anna Berg', 'Anna Berg', 'Are you at the lake?']] });
  for (const one of ['What happened a year ago in April?', 'What did I do in April 2026?', 'April 2026', 'Что было год назад в апреле?']) {
    const reply = await full(one);
    assert.equal(reply.kind, 'answer', one);
    if (reply.kind !== 'answer') continue;
    assert.doesNotMatch(reply.say, /Names for a cat|Rewrite my intro|Pasta for two|cat grass/u, one);
    const kinds = [...reply.lines, ...reply.rest].map((entry) => entry.kind);
    const title = kinds.findIndex((kind) => kind === 'AI chat' || kind === 'searches');
    assert.ok(title < 0 || !kinds.slice(title).includes('chat'), `${one} ${kinds}`);
  }
  // my own line of that month leads, however many titles there are
  await each(small({ asked, searches, diary: [['2026-04-12', 'We painted the kitchen green.']] }), [['What happened a year ago in April?', /We painted the kitchen green/], ['Что было год назад в апреле?', /We painted the kitchen green/]]);
  // a time I handle with care stays closed
  await none(small({ asked, searches, mine: { 'care:2026-04': 'yes' }, people: ['Anna Berg'], replies: [['2026-04-05', 'Anna Berg', 'Are you at the lake?', 'yes, come over']] }), ['What happened a year ago?', 'What happened last spring?', 'What happened a year ago in April?', 'Что было прошлой весной?'], /lake|come over|cat|Pasta/iu);
  // where I ask for the titles themselves they are here
  await each(full, [['What did I search for in April 2026?', 'In April 2026 I searched for “how to grow cat grass”.']]);
});
