// "How much money did I make last year" told by a month's pay from two years before: a line of another time than the question names is only shown,
// and only where none of that time is there (src/core/thattime.ts, timeasked.ts). The people and all they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { say, small, type Made } from './small.ts';

const notes = (...lines: [day: string, text: string][]): Made => ({ notes: [...lines, ['2024-12-02', 'Made soup']] });
const under = async (made: Made, question: string): Promise<string[]> => {
  const reply = await small(made)(question);
  assert.equal(reply.kind, 'unknown', `${question}: ${say(reply)}`);
  return reply.kind === 'unknown' ? reply.rest.map(({ text }) => text) : [];
};
const tells = async (made: Made, question: string, says: RegExp) => {
  const reply = await small(made)(question);
  assert.equal(reply.kind, 'answer', `${question}: ${say(reply)}`);
  assert.match(say(reply).replace(/[\u00a0\u202f]/gu, ' '), says, question);
};

test('a line of another year is no answer, and stands back where that year has one', async () => {
  const paid: Made = { ...notes(['2023-08-08', 'My salary went up to 3400']), replies: [['2025-10-18', 'Priya Nair', 'did they pay you', 'salary came on friday']] };
  const [first, ...more] = await under(paid, 'how much did I earn in 2025');
  assert.match(first, /salary came/u);
  assert.doesNotMatch(more.join(' '), /3400/u);
  const gifts: Made = { ...notes(['2026-07-15', 'Omar came by with melons']), replies: [['2024-07-02', 'Omar Reyes', 'i got you a kite', 'best present ever']] };
  assert.deepEqual(await under(gifts, 'what did Omar give me last summer'), ['Omar came by with melons']);
  const ru: Made = { ...notes(['2022-08-08', 'Подняли зарплату до 120 тысяч']), replies: [['2025-10-18', 'Аня Лунина', 'тебе заплатили', 'да зарплата пришла в пятницу']] };
  assert.match((await under(ru, 'сколько я заработал в 2025'))[0], /пришла/u);
});

test('with nothing of that year the line of another one is only shown', async () => {
  assert.deepEqual(await under(notes(['2021-02-02', 'My salary is 1900']), 'how much did I earn in 2023'), ['My salary is 1900']);
});

test('a month of pay, an hour of it or one piece of work is not what I made in a year', async () => {
  assert.match((await under(notes(['2026-06-30', 'I earn 55 an hour at the library now']), 'how much did I earn last year'))[0], /55 an hour/u);
  assert.match((await under(notes(['2026-10-21', 'Salary 2600 a month from now on']), 'how much did I make in 2026'))[0], /2600/u);
  assert.match((await under(notes(['2026-10-21', 'Зарплата теперь 80 тысяч в месяц']), 'сколько я заработала за 2026 год'))[0], /80 тысяч/u);
  // the pay itself may be a month's
  await tells(notes(['2025-10-21', 'Salary is 3100 a month now']), 'what was my salary in 2025', /3100/u);
  await tells(notes(['2025-10-21', 'Зарплата теперь 95 тысяч в месяц']), 'какая у меня была зарплата в 2025', /95 тысяч/u);
});

test('a line written at another time that speaks of the one asked for is told', async () => {
  await tells(notes(['2026-12-20', 'In 2027 I want to learn the cello']), 'what do I want to do in 2027', /cello/u);
  await tells(notes(['2025-12-31', 'За 2025 заработала 900 тысяч']), 'сколько я заработала в 2025', /900 тысяч/u);
});

test('before a year is not that year, last summer is one summer, and what lasts is told by the day it began', async () => {
  await tells(notes(['2017-05-05', 'Bought my first car, a green one']), 'did I have a car before 2020', /green/u);
  await tells(notes(['2017-05-05', 'Купила первую машину, зелёную']), 'была ли у меня машина до 2020', /зелёную/u);
  assert.doesNotMatch((await under(notes(['2023-07-20', 'Swimming at the quarry with Priya'], ['2026-07-09', 'Bought swimming goggles and never used them']), 'where did I go swimming last summer')).join(' '), /quarry/u);
});

test('June may be somebody, and a pay lasts until the next one', async () => {
  await tells({ ...notes(['2022-07-19', 'June broke her wrist']), people: ['June Park'] }, 'when did june break her wrist', /Jul 19, 2022/u);
  await tells({ ...notes(), replies: [['2021-06-01', 'Vera Holm', 'how is the pay', '14 an hour at the print shop']] }, 'how much was i making in 2022', /14 an hour/u);
});

test('"Nothing here from then says so" is told alone, with a line of another time under it only when it is about that', async () => {
  const reply = await small(notes(['2024-05-05', 'The regrets came with the bill for the boat']))('what are my regrets about the boat in 2026');
  assert.match(say(reply), /^\? Nothing here from 2026 says so\.$/u);
  assert.equal(reply.kind === 'unknown' && reply.otherTime && reply.rest.length, 1);
  const none = await small(notes(['2024-05-05', 'Sold the boat, zero regrets']))('what are my regrets about the boat in 2026');
  assert.doesNotMatch(`${say(none)} ${none.kind === 'unknown' ? none.rest.map(({ text }) => text).join(' ') : ''}`, /zero/u);
});
