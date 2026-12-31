// "How much was the piano" told by a line that says nothing of money, "when did I leave the choir" by the pros and cons of leaving it: the last
// question put to an answer is whether it has the kind of thing that was asked for (src/core/rightkind.ts). What doesn't is still shown.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { say, small, type Made } from './small.ts';

const shows = async (made: Made, question: string, text: string) => {
  const reply = await small(made)(question);
  assert.equal(reply.kind, 'unknown', `${question}: ${say(reply)}`);
  assert.equal(reply.kind === 'unknown' && reply.rest.some((line) => line.text.includes(text)), true, `${question}: "${text}" is still among the closest`);
};
const tells = async (made: Made, question: string, says: RegExp) => {
  const reply = await small(made)(question);
  assert.equal(reply.kind, 'answer', `${question}: ${say(reply)}`);
  assert.match(say(reply).replace(/[\u00a0\u202f]/gu, ' '), says, question);
};
const notes = (...lines: [day: string, text: string][]): Made => ({ notes: [...lines, ['2024-12-02', 'Made soup']] });

test('how much is told by a sum of that very thing', async () => {
  await shows(notes(['2021-03-03', 'Аренда меня доконает']), 'какая у меня была аренда', 'доконает');
  await shows({ replies: [['2021-10-01', 'Ray Holm', 'the deposit for the house is 640', 'last year they took 590']], notes: [['2025-04-14', 'The house is ours, 12 keys and no idea which is which']] }, 'how much did I pay for the house', 'The house is ours');
  await tells(notes(['2023-07-11', 'Bought a kayak for $380 at the outlet'], ['2023-08-01', 'Took the kayak out on the lake']), 'how much did I pay for the kayak', /\$380/u);
  await tells({ replies: [['2023-10-02', 'Ray Holm', 'what did the roof cost you in the end', '8 thousand, all of our savings']] }, 'how much did we spend on the roof', /8 thousand/u);
  await tells(notes(['2023-06-06', 'Купил гараж за 350 тысяч'], ['2023-07-01', 'Гараж красил весь день']), 'сколько я заплатил за гараж', /350 тысяч/u);
});

test('my next appointment is told by a day still to come, and never by one that is over', async () => {
  await shows(notes(['2023-05-05', 'The dermatologist froze the spot off, it stung']), 'when do I see the dermatologist', 'froze the spot');
  await shows(notes(['2023-04-04', 'Окулист сказал, что зрение падает']), 'когда мне к окулисту', 'зрение падает');
  await tells({ ...notes(['2023-05-05', 'The dermatologist froze the spot off']), calendar: [['2027-02-02', 'Dermatologist']] }, 'when do I see the dermatologist', /February 2, 2027/u);
  await tells(notes(['2025-01-15', 'Physical therapy is every Tuesday at 8']), 'when do I have physical therapy', /every Tuesday/u);
  await tells({ ...notes(['2023-04-04', 'Окулист сказал, что зрение падает']), calendar: [['2027-01-22', 'Окулист']] }, 'когда мне к окулисту', /22 января/u);
});

test('when it began is told by the line that tells of it, and not by one that only names it', async () => {
  await shows({ posts: [['2024-08-08', 'This is Pepper, already the boss of the house']], notes: [['2024-10-10', 'Pepper ate a sock']] }, 'when did we get Pepper', 'Pepper');
  await shows(notes(['2024-07-07', 'Slept in the van by the river'], ['2024-08-08', 'The van needs new tires']), 'when did I buy the van', 'van');
  await shows(notes(['2025-04-04', 'Попугай научился свистеть']), 'когда я взяла попугая', 'свистеть');
  await tells({ replies: [['2024-07-30', 'Tess Moody', 'any news', 'we got a puppy, Pepper!']], notes: [['2024-10-10', 'Pepper ate a sock']] }, 'when did we get Pepper', /Jul 30, 2024/u);
  await tells(notes(['2024-10-04', 'Взяла попугая, кусается'], ['2025-12-30', 'Все в колпаках, даже попугай']), 'когда я взяла попугая', /4 октября 2024/u);
});

test('weighing it is not doing it', async () => {
  await shows(notes(['2023-03-03', 'Should I leave the bakery? The hours and my back say yes, the smell of bread says no']), 'when did I leave the bakery', 'Should I leave');
  await shows(notes(['2023-03-03', 'Увольняться из банка или терпеть? Деньги хорошие']), 'когда я уволилась из банка', 'Увольняться');
  await tells({ ...notes(['2023-03-03', 'Should I leave the bakery? The hours and my back say yes, the smell of bread says no']), posts: [['2023-06-30', 'Last day at the bakery. Thank you, everybody']] }, 'when did I leave the bakery', /Last day at the bakery/u);
});

test('the last time is mine, and a diary that stopped years ago knows nothing of it', async () => {
  await shows(notes(['2025-06-06', 'Жанна смеялась до слёз, я искал шапку']), 'когда я последний раз смеялся', 'Жанна');
  const moods: Made = { moods: [['2021-05-05', 'good'], ['2021-06-06', 'very good']], diary: [['2021-06-06', 'Swam to the buoy and back']], notes: [['2026-10-10', 'Work, soup, bed']] };
  assert.equal(say(await small(moods)('when was I last happy')), '? My mood diary ends in June 2021, so it doesn’t say what came after.');
  assert.match(say(await small(moods)('когда мне последний раз было хорошо')), /^\? Мой дневник настроения заканчивается в июне 2021 года/u);
  await tells({ ...moods, moods: [['2021-06-06', 'very good'], ['2026-12-12', 'good']] }, 'when was I last happy', /Dec 12, 2026/u);
});

test('what somebody said when it happened is told by a line about that', async () => {
  const early: Made['replies'] = [['2023-02-02', 'Keith Moss', 'my job is killing me', 'hang in there']];
  await shows({ replies: early, notes: [['2024-04-04', 'I got the job at the museum!']] }, 'what did Keith say when I got the job', 'killing me');
  await tells({ replies: [...early, ['2024-04-04', 'Keith Moss', 'YOU GOT THE JOB! drinks on me', 'I can’t believe it']] }, 'what did Keith say when I got the job', /drinks on me/u);
});

test('of two people with one name neither is picked in silence', async () => {
  const replies: Made['replies'] = [['2024-04-04', 'Tess Harlow', 'the trip was awful', 'oh no'], ['2025-05-05', 'Tess Moody', 'the trip was the best week of my life', 'yay']];
  const both = await small({ replies })('what did Tess say about the trip');
  assert.equal(both.kind === 'unknown' && both.rest.length, 2, say(both));
  await tells({ replies }, 'what did Tess Harlow say about the trip', /awful/u);
  await tells({ replies: replies.slice(0, 1) }, 'what did Tess say about the trip', /awful/u);
});

test('my birthday is not somebody else’s', async () => {
  await shows({ posts: [['2022-10-10', 'Родился племянник, назвали Елисей!']] }, 'в каком году я родился', 'племянник');
  await shows({ calendar: [['2027-01-28', 'Otis birthday 9']] }, 'when is my birthday', 'Otis');
  await tells(notes(['2024-06-17', 'My birthday, the cake burned']), 'when is my birthday', /June 17|Jun 17/u);
});

test('told as before: in other words, by the talk about it, and the last time by my own line', async () => {
  await tells(notes(['2022-09-09', 'Rented a harp, the cat hid']), 'when did I get the harp', /Sep 9, 2022/u);
  await tells(notes(['2024-05-05', 'Always wanted to buy a sidecar, finally did it']), 'when did I buy the sidecar', /May 5, 2024/u);
  await tells({ said: [['2024-04-19', 'Ola Quist', '', 'the fence blew over in the storm']], replies: [['2024-04-20', 'Ola Quist', 'oh no, how much do they want', '640, and it rained']] }, 'how much was the fence', /640/u);
  await tells({ replies: [['2024-07-02', 'Ola Quist', 'do they pay more there', '27 an hour, so yes']] }, 'what was my pay in 2024', /27 an hour/u);
  await tells(notes(['2024-07-11', 'Lost my umbrella'], ['2025-09-12', 'Lost my umbrella again']), 'when did I last lose my umbrella', /Sep 12, 2025/u);
});
