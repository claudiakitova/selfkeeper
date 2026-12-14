// Whose birthday a line tells (src/core/birthdays.ts): one rule for Ask, a person's page and Today.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { birthdayIn, birthdaysIn, byTrust, greeted, maybeBirthday, type BirthdayLine } from '../src/core/birthdays.ts';

const known = (name: string) => ['Anna', 'Anna Berg', 'Leo', 'Mom', 'Grandpa'].includes(name);
const line = (text: string, kind = 'calendar', day = '2021-03-13'): BirthdayLine => ({ day, kind, text });
const who = (text: string, kind = 'calendar') => birthdayIn(line(text, kind), known)?.who ?? null;

test("my calendar's \"X's birthday\" and \"X's birthday party\", in English and Russian", () => {
  assert.equal(who("Anna's birthday"), 'Anna');
  assert.equal(who("Anna's birthday party"), 'Anna');
  assert.equal(who("Kim's bday"), 'Kim');
  assert.equal(who("mom's birthday"), 'Mom');
  assert.equal(who('День рождения Маши'), 'Маши');
  assert.equal(who('др мамы'), 'Mom');
  assert.equal(who('My birthday'), 'me');
  assert.equal(who("Met Leo: At Anna's birthday party.", 'my note'), null, 'a note about a party, not the day');
});

test('a note or post that wishes a named person', () => {
  assert.equal(who('С днём рождения, мама! Happy birthday, Mom.', 'Facebook post'), 'Mom');
  assert.equal(who('Happy birthday, Leo!', 'my note'), 'Leo');
  assert.equal(who('Happy birthday!!', 'Facebook post'), null);
  assert.equal(who('Happy birthday to me', 'Facebook post'), null, 'my own birthday is never guessed');
  assert.deepEqual(greeted('Happy birthday!!'), { name: null, bare: true });
});

test('"X turned N" only for a person I talk to or family (checker, round 4)', () => {
  assert.equal(who('Grandpa turned 90: The whole family came.', 'my note'), 'Grandpa');
  assert.equal(who('Anna turned 30', 'my note'), 'Anna');
  assert.equal(who('Дедушке исполнилось 90', 'my note'), 'Grandpa');
  assert.equal(who('The company turned 10', 'my note'), null);
  assert.equal(who('Kim turned 40', 'my note'), null, 'nobody in my chats');
  assert.equal(who("toString's birthday"), null);
  assert.equal(who("__proto__'s birthday"), null);
  assert.equal(who('constructor turned 3', 'my note'), null);
});

test("a greeting somebody sent me never counts; my own bare one counts when it comes back on the same day", () => {
  // only my own words reach this: a chat line is my reply
  const chat = (day: string, text: string, person = 'Anna Berg'): BirthdayLine => ({ day, kind: 'chat', text, person });
  assert.deepEqual(birthdaysIn([chat('2022-10-02', 'Happy birthday!!')], known), []);
  const twice = birthdaysIn([chat('2022-10-02', 'Happy birthday!!'), chat('2023-10-02', 'happy bday')], known);
  assert.deepEqual(twice.map((b) => [b.who, b.month, b.day]), [['Anna Berg', 10, 2]]);
  assert.deepEqual(birthdaysIn([chat('2022-10-02', 'Happy birthday!!', 'Book club (group)'), chat('2023-10-02', 'Happy birthday!!', 'Book club (group)')], known), []);
});

test('lines without a birthday word are skipped before any pattern, and the calendar is trusted first', () => {
  assert.equal(maybeBirthday('Lunch with Leo'), false);
  assert.equal(maybeBirthday("Anna's Birthday"), true);
  const [post, cal] = birthdaysIn([line('Happy birthday, Mom.', 'Facebook post', '2023-05-09'), line("Mom's birthday", 'calendar', '2020-05-08')], known);
  assert.equal([post, cal].sort(byTrust)[0], cal);
});
