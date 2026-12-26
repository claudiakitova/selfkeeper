// Three birthdays when my life here begins (src/core/firstdays.ts). Everyone here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Found } from '../src/core/birthdays.ts';
import { ASKED, birthdayFrom, dayOfMonth, FOR_GOOD, knownBirthdays, mayAsk, namesToTap } from '../src/core/firstdays.ts';
import type { Person } from '../src/core/life.ts';
import { mineKey } from '../src/core/mine.ts';

const TODAY = '2026-12-26';
const person = (name: string): Person => ({ name, first: '2020-01-01', last: '2026-12-01', messages: 100, mine: 50, busiest: '2024', group: name.endsWith(' (group)') });
const PEOPLE = ['Leo Hart', 'Anna Berg', 'Mom', 'Nina Ode', 'Book club (group)'].map(person);
const found = (who: string): Found => ({ who, month: 3, day: 14, line: { day: '2024-03-14', kind: 'my note', text: `${who}'s birthday` }, how: 'named' });

test('a name, a day and a month become a note that is read as that birthday', () => {
  assert.deepEqual(birthdayFrom('leo', '3', '14', TODAY, PEOPLE), { title: "Leo's birthday", date: '2026-03-14' });
  assert.deepEqual(birthdayFrom('Mom', '2', '29', TODAY, PEOPLE), { title: "Mom's birthday", date: '2024-02-29' });
  assert.deepEqual(birthdayFrom('День рождения бабушки', '6', '1', TODAY, PEOPLE), { title: 'День рождения бабушки', date: '2026-06-01' });
  assert.equal(dayOfMonth('2026-03-14'), 'March 14');
});

test('what is missing is said, and nothing is kept', () => {
  assert.deepEqual(birthdayFrom('', '3', '14', TODAY, PEOPLE), { at: 'name', words: 'Write whose birthday it is, just the name, like: Leo.' });
  assert.deepEqual(birthdayFrom('Leo', '3', '', TODAY, PEOPLE), { at: 'date', words: 'A birthday needs its day and its month.' });
  assert.deepEqual(birthdayFrom('Leo', '', '14', TODAY, PEOPLE), { at: 'date', words: 'A birthday needs its day and its month.' });
  assert.deepEqual(birthdayFrom('Leo', '2', '30', TODAY, PEOPLE), { at: 'date', words: 'That day isn’t in that month.' });
});

test('it asks once: not when three are known, and never again after "Not now"', () => {
  assert.equal(knownBirthdays([found('Leo'), found('leo'), found('me'), found('Mom')]), 2);
  assert.equal(mayAsk({}, TODAY), true);
  assert.equal(mayAsk({ [ASKED]: FOR_GOOD }, '2031-01-01'), false);
});

test('names to tap: my people without a birthday here, nobody who has died and no group', () => {
  assert.deepEqual(namesToTap(PEOPLE, PEOPLE, {}, [found('Leo')], []), ['Anna', 'Mom', 'Nina']);
  assert.deepEqual(namesToTap(PEOPLE, PEOPLE, { [mineKey.personGone('Mom')]: 'yes' }, [], ["Anna's birthday"]), ['Leo', 'Nina']);
  assert.deepEqual(namesToTap(PEOPLE, PEOPLE, {}, [found('Leo Hart'), found('Anna'), found('Mom'), found('Nina')], []), []);
});
