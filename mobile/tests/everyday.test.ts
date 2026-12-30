// The questions people ask first: what is mine, whom I quarreled with, when I learned something, my own birthday, whom I lost touch with, my best year,
// what I made (src/core/have.ts, losttouch.ts, bestyear.ts, whenhad.ts, whichbirthday.ts, saidplainly.ts). Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { byYearFelt } from '../src/core/bestyear.ts';
import type { LeadLife } from '../src/core/lead.ts';
import { byLostTouch } from '../src/core/losttouch.ts';
import { marksOf } from '../src/core/mywords.ts';
import { saidPlainly } from '../src/core/saidplainly.ts';
import { whichBirthday } from '../src/core/whichbirthday.ts';
import { each, irene, lifeOf, none, say, small } from './small.ts';

const life = small({
  today: '2026-12-26', homes: [['Oslo', '2012-01', '2026-12']], people: ['Wanda Moss', 'Leo Hart', 'Hugo Lind'],
  notes: [
    ['2013-05-06', 'I bought a rowing boat', 'It leaks at the back.'], ['2015-02-17', 'The neighbors got a dog', 'It sings at noon.'], ['2016-07-04', 'I learned to juggle', 'Three lemons.'],
    ['2017-10-12', 'I bought a used Nikon', 'The strap was green.'], ['2018-03-09', 'I fought with Leo', 'About the ladder.'], ['2020-08-23', 'Hugo and I had an argument', 'About chess.'], ['2021-01-30', 'I argued with Leo again', 'The same ladder.'],
    ['2022-04-15', 'I built a birdhouse', 'For wrens.'], ['2023-09-02', 'I sewed a tent', 'It held one storm.'], ['2024-06-11', 'I made a decision about the shed', 'It stays.'],
    ['2024-11-19', 'A heart attack on the ferry', 'I counted the lifebelts until we landed.'],
  ],
  replies: [['2025-03-05', 'Wanda Moss', 'my dog ate the map', 'which map'], ['2025-07-21', 'Hugo Lind', 'my uncle had a heart attack', 'oh no']],
});
test('what I have is mine, and not a neighbor’s', async () => {
  await each(life, [
    ['do I have a boat', /^On May 6, 2013 I wrote: I bought a rowing boat/u], ['do I have a dog', '? Nothing here says I have a dog.'], ['did I ever have a dog?', '? Nothing here says I had a dog.'],
    ['у меня есть лодка', /^6 мая 2013/u], ['у меня есть собака?', '? Здесь об этом ничего не сказано.'], ['what camera do I have', /^The last I have about it is 9 years old\. On Oct 12, 2017 I wrote: I bought a used Nikon/u], ['what phone do I have', '? Nothing here says which phone is mine.'],
  ]);
});
test('whom I quarreled with, and when I learned something', async () => {
  await each(life, [
    ['who did I fight with', 'By my notes: Leo (Mar 2018, Jan 2021) and Hugo (Aug 2020).'], ['с кем я ссорилась', 'По моим записям: Leo (март 2018, январь 2021) и Hugo (август 2020).'],
    ['when did I learn to juggle', /^On Jul 4, 2016 I wrote: I learned to juggle/u], ['когда я научилась жонглировать', /^4 июля 2016/u],
  ]);
});
test('what I made with my own hands, without what was only decided', async () => {
  await each(life, [['what have I made with my own hands', 'By my notes: I sewed a tent (Sep 2023); I built a birdhouse (Apr 2022).'], ['what did I sew', /^On Sep 2, 2023 I wrote: I sewed a tent/u]]);
  await none(life, ['what have I made', 'what have I created'], /decision/u);
});
test('an attack is mine, and not the one somebody wrote about', async () => {
  await each(life, [['when was my last heart attack', /^On Nov 19, 2024 I wrote: A heart attack on the ferry/u], ['did I ever have an asthma attack', '? Nothing here says that I had one.']]);
});
test('whom I lost touch with: those I wrote with a lot, and not lately', () => {
  const at = lifeOf({ today: '2026-12-26' });
  const them = (name: string, messages: number, last: string) => ({ name, group: false, first: '2018-01-01', last, messages });
  const people = [them('Hugo Lind', 400, '2021-06-14'), them('Wanda Moss', 1900, '2019-03-08'), them('Priya Nair', 12, '2020-05-02'), them('Leo Hart', 700, '2026-12-11'), them('Omar Reyes', 800, '2022-02-03'), them('Agnes Bell', 210, '2022-10-05')];
  const told = (q: string, more: Partial<LeadLife> = {}, marks = marksOf({})) => { const reply = byLostTouch(q, { ...at, people, cut: (name) => name === 'Omar Reyes', ...more }, marks); return reply && say(reply); };
  assert.equal(told('who did I lose touch with?'), 'The ones I wrote with a lot, and not for over a year: Wanda Moss (1,900 messages, the last in Mar 2019), Hugo Lind (400 messages, the last in Jun 2021) and Agnes Bell (210 messages, the last in Oct 2022).');
  assert.match(told('с кем я перестала общаться') ?? '', /^Больше года нет переписки .*Wanda Moss \(1 900 сообщений, последнее: март 2019\)/u);
  const kept = lifeOf({ today: '2026-12-26', people: ['Wanda Moss', 'Hugo Lind'], mine: { 'person:Wanda Moss:gone': '2020', 'person:Hugo Lind:quiet': '1' } as never });
  assert.equal(told('who stopped writing to me', {}, marksOf(kept.mine)), null);
});
test('the best year and the hardest one, by the marks of the days', () => {
  const at = lifeOf({ today: '2026-12-26' });
  const mood = (day: string, text: string) => ({ day, kind: 'mood', text }) as LeadLife['found'][number];
  const told = (found: LeadLife['found'], q: string) => { const reply = byYearFelt(q, { ...at, found }); return reply && say(reply); };
  const three = [mood('2021-02', 'Mood 2.1 on average (28 days)'), mood('2021-03', 'Mood 2.5 on average (31 days)'), mood('2021-04', 'Mood 2.3 on average (30 days)'), mood('2022-05', 'Mood 4.4 on average (31 days)'), mood('2022-06', 'Mood 4.6 on average (30 days)'), mood('2023-01', 'Mood 5 on average (3 days)')];
  assert.equal(told(three, 'which year was the hardest?'), 'By my mood diary, 2021 was my hardest year: 2.3 on average. Next comes 2022, 4.5. It knows only 2021 to 2022.');
  assert.equal(told(three, 'какой год был самым счастливым'), 'По дневнику настроения лучшим был 2022 год: в среднем 4,5. Дальше 2021: 2,3. Настроение здесь с 2021 по 2022 год.');
  assert.match(told([...three.slice(3, 5), mood('2023-01', 'Mood 4.3 on average (31 days)'), mood('2023-02', 'Mood 4.3 on average (29 days)')], 'what was the best year of my life') ?? '', /The years are close to each other/u);
  assert.equal(told(three.slice(0, 3), 'which year was the best'), null);
});
test('the same asked another way', () => {
  const at = lifeOf({ today: '2026-12-26' });
  const same: [string, string][] = [['who wished me happy birthday', 'who wished me a happy birthday'], ['what did I tweet about bees', 'what did I post about bees'], ['how do I know Wanda?', 'How did I meet Wanda?'], ['what was I doing a year ago', 'what was I doing a year ago today'], ['что я делала ровно год назад?', 'что я делала в этот день год назад?']];
  for (const [asked, read] of same) assert.equal(saidPlainly(asked, at).toLowerCase(), read.toLowerCase());
  assert.equal(whichBirthday('How did I spend my birthday in 2019?', '1980', '2026-12-26'), 'what did I do on my birthday in 2019?');
  assert.equal(whichBirthday('what did I do for my 40th birthday', '1980', '2026-12-26'), 'what did I do on my birthday in 2020');
  assert.equal(whichBirthday("what did I do for my birthday girl's cake", '1980', '2026-12-26'), "what did I do for my birthday girl's cake");
});
test('the books and shows of a year by their names, and how many only when that is asked', async () => {
  const ask = irene();
  const some = say(await ask('what did I watch in 2025?'));
  assert.match(some, /^In 2025 I watched /u);
  if (/\d+ shows/u.test(some)) assert.match(some, /the latest of them /u);
  assert.doesNotMatch(say(await ask('how many shows did I watch in 2025?')), /the latest of them/u);
});
test('a code stands in a line that never says the word', async () => {
  const one = small({ today: '2026-12-26', people: ['Wanda Moss', 'Leo Hart'], replies: [['2025-02-08', 'Wanda Moss', 'the shed gate is 7719 since monday', 'noted'], ['2025-04-16', 'Leo Hart', 'the shed smells of paint', 'open a window']] });
  assert.match(say(await one("what's the code for the shed gate?")), /7719/u);
});
