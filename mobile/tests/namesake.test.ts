// One Walter has died and another one writes to me: the living one keeps his birthday, and only a birthday that nothing tells apart is left out.
// Invented lives.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { small, type Made } from './small.ts';

/** Every name in the answer to "whose birthday is next", and beside it. */
async function born(made: Made, question: string): Promise<string> {
  const reply = await small(made)(question);
  assert.ok(reply.kind === 'answer' || reply.kind === 'unknown');
  return [reply.kind === 'answer' ? reply.say : reply.why, ...(reply.kind === 'answer' ? reply.lines : []).map(({ text }) => text), ...reply.rest.map(({ text }) => text)].join('\n');
}
const NEXT = ['whose birthday is next', 'upcoming birthdays'];
const NEXT_RU = ['у кого скоро день рождения', 'ближайшие дни рождения'];

const lives = { people: ['Walter Price', 'Priya Nair'], lasts: { 'Walter Price': '2026-12-20', 'Priya Nair': '2026-12-21' } };
const priya: [string, string] = ['2026-04-02', "Priya's birthday"];
const uncle: Made = { ...lives, said: [['2024-05-03', 'Priya Nair', '', 'uncle walter passed last night']] };
const bare: Made = { ...lives, notes: [['2024-05-03', 'Walter died', 'The dog waits at the door.']] };

test('uncle Walter has died, and Walter who writes to me keeps his birthday', async () => {
  for (const question of NEXT) {
    assert.match(await born({ ...uncle, calendar: [["2026-01-20", "Walter's birthday"], priya] }, question), /Walter/, question);
    assert.match(await born({ ...uncle, calendar: [["2026-01-20", "Walter Price's birthday"], priya] }, question), /Walter/, question);
    assert.doesNotMatch(await born({ ...uncle, calendar: [["2026-01-20", "Uncle Walter's birthday"], priya] }, question), /Walter/, question);
  }
});
test('two called only Walter: the full name or my wishes tell them apart, else it is left out', async () => {
  for (const question of NEXT) {
    assert.match(await born({ ...bare, calendar: [["2026-01-20", "Walter Price's birthday"], priya] }, question), /Walter/, question);
    assert.match(await born({ ...bare, calendar: [["2026-01-20", "Walter's birthday"], priya], said: [['2025-01-20', 'Walter Price', '', 'happy birthday old friend']] }, question), /Walter/, question);
    assert.doesNotMatch(await born({ ...bare, calendar: [["2026-01-20", "Walter's birthday"], priya] }, question), /Walter's/, question);
    // whoever died has the very same name
    assert.doesNotMatch(await born({ ...bare, notes: [['2024-05-03', 'Walter Price died']], calendar: [["2026-01-20", "Walter Price's birthday"], priya] }, question), /Walter Price's/, question);
  }
});
test('nobody else is called so: the birthday of whoever died stays out', async () => {
  for (const question of NEXT) assert.doesNotMatch(await born({ ...bare, people: ['Priya Nair'], calendar: [["2026-01-20", "Walter's birthday"], priya] }, question), /Walter's/, question);
});

test('the days to come keep to the same rule', async () => {
  const calendar: Made['calendar'] = [['2026-01-20', "Walter's birthday"], ['2026-01-25', "Priya's birthday"]];
  const coming = (made: Made) => born({ ...made, calendar }, 'what dates are coming up');
  assert.match(await coming(uncle), /Walter's birthday is on January 20/);
  assert.match(await coming({ ...bare, replies: [['2025-01-20', 'Walter Price', 'thanks!', 'happy birthday old friend']] }), /Walter's birthday is on January 20/);
  assert.doesNotMatch(await coming(bare), /Walter's birthday/);
  assert.match(await coming(bare), /Priya's birthday is on January 25/);
});

const vera: Made = { people: ['Вера Лунина', 'Олег Дымов'], lasts: { 'Вера Лунина': '2026-12-20', 'Олег Дымов': '2026-12-21' }, posts: [['2022-03-03', 'Вера Павловна Громова, моя жена. 2 марта. Прощание в пятницу в 11, ритуальный зал на Речной.']], notes: [['2022-03-02', 'Вера', 'Под утро.']] };
const oleg: [string, string] = ['2026-04-02', 'День рождения Олега'];
test('the same in Russian', async () => {
  for (const question of NEXT_RU) {
    assert.match(await born({ ...vera, calendar: [['2026-01-20', 'День рождения Веры Луниной'], oleg] }, question), /Вер/, question);
    assert.match(await born({ ...vera, calendar: [['2026-01-20', 'День рождения Веры'], oleg], said: [['2025-01-20', 'Вера Лунина', '', 'с днём рождения!!']] }, question), /Вер/, question);
    assert.doesNotMatch(await born({ ...vera, calendar: [['2026-01-20', 'День рождения Веры'], oleg] }, question), /Веры/, question);
    assert.match(await born({ ...vera, posts: [], notes: [], said: [['2022-03-02', 'Олег Дымов', '', 'тётя вера умерла ночью']], calendar: [['2026-01-20', 'День рождения Веры'], oleg] }, question), /Вер/, question);
  }
});
