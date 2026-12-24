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
  for (const name of ['Simon B.', 'Dr. Smith', 'Mary Ann Lee', "Liam O'Neil", 'D’Angelo']) assert.equal(who(`${name}'s birthday`), name);
  for (const text of ["Anna's mom's birthday", "My best friend's birthday", "The old cat's birthday", "First day of Leo's birthday"]) assert.equal(who(text), null, text);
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

test('in a chat with one person a greeting is theirs, whatever I call them', () => {
  const chat = (text: string, person = 'Leo Hart', day = '2024-04-05'): BirthdayLine => ({ day, kind: 'chat', text, person });
  const whose = (text: string, person?: string) => {
    const told = birthdayIn(chat(text, person), known);
    return told ? told.who ?? 'theirs, when it comes back' : null;
  };
  const back = 'theirs, when it comes back';
  // with their name in it, once is enough
  for (const text of ['Happy birthday, Leo!', 'happy bday leo', 'Hey, happy birthday Leo!!', 'С днём рождения, Leo!']) assert.equal(whose(text), 'Leo Hart', text);
  assert.equal(whose('Happy birthday, Dan! See you tonight', 'Daniel Ross'), 'Daniel Ross');
  assert.equal(whose('С др, Маш!', 'Маша Кузнецова'), 'Маша Кузнецова');
  // with a pet name or nothing, when it comes back: never "My brother's birthday" or "Beautiful's birthday"
  for (const text of ['Happy birthday!', 'happy bday bro', 'Happy Birthday Beautiful!!', 'Happy birthday, sis', 'HBD!!', 'happy b-day 🎂', 'omg happy birthday', 'Leo, happy birthday!!', '🎉🎉 Happy birthday my dear friend', 'happy birthday to you',
    'Happy birthday to the best roommate', 'Happy birthday and have fun tonight', 'С днём рождения, солнышко!', 'Поздравляю тебя с днём рождения!', 'с др, братан', 'Привет! С днюхой']) assert.equal(whose(text), back, text);
  // someone else's
  assert.equal(whose('Happy birthday to Anna!'), 'Anna');
  assert.equal(whose('Happy birthday, Grandpa!'), 'Grandpa');
  assert.equal(whose('Happy birthday to my sister'), 'Sister');
  for (const text of ['Happy birthday to me', 'happy birthday to your mom', 'Did you say happy birthday to him?', 'We sang “Happy birthday” all night', 'Happy birthday party on Friday?', 'С днём рождения сына!', 'Is it your birthday?']) assert.equal(whose(text), null, text);
  // in a group only a name I know, and an unknown number is nobody
  assert.equal(whose('Happy birthday, Anna!', 'Book club (group)'), 'Anna');
  for (const text of ['Happy birthday!', 'Happy Birthday Beautiful!', 'Happy birthday, Kim!']) assert.equal(whose(text, 'Book club (group)'), null, text);
  assert.equal(whose('Happy birthday!', '+1 (555) 010-7788'), null);
});

test('lines without a birthday word are skipped before any pattern, and the calendar is trusted first', () => {
  assert.equal(maybeBirthday('Lunch with Leo'), false);
  assert.equal(maybeBirthday("Anna's Birthday"), true);
  const [post, cal] = birthdaysIn([line('Happy birthday, Mom.', 'Facebook post', '2023-05-09'), line("Mom's birthday", 'calendar', '2020-05-08')], known);
  assert.equal([post, cal].sort(byTrust)[0], cal);
});
