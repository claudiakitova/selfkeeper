// Questions the way people type them on a phone (src/core/hasty.ts). `node --test`

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { begins, goingOn, typedOut } from '../src/core/hasty.ts';

const PEOPLE = [{ name: 'Anna Berg' }, { name: 'Leo Hart' }, { name: 'Mom' }, { name: 'James Lind' }, { name: 'Til Weber' }];
const said = (question: string) => typedOut(question, PEOPLE);

test('letters and apostrophes people leave out are put back', () => {
  for (const [typed, written] of [
    ['whats comin up in 2027', "what's coming up in 2027"],
    ['whats on tmrw', "what's on tomorrow"],
    ['Whens the last time i talked to leo', "When's the last time i talked to leo"],
    ['wher did i go in japan', 'where did i go in japan'],
    ['what did i do on new years eve', "what did i do on new year's eve"],
    ['What am I doing on new years eve?', "What will I do on new year's eve?"],
    ['When was I last in Lisbon?', 'When did I last go to Lisbon?'],
    ['When was the last time I was in Lisbon?', 'When did I last go to Lisbon?'],
    ['when was our aniversary', 'when was our anniversary'],
    ['how many days till grandpas birthday', "how many days until grandpa's birthday"],
    ['who came to annas party', "who came to anna's party"],
    ['when is james birthday', "when is james's birthday"],
    ['whens gramps bday', "when's grandpa's birthday"],
  ]) assert.equal(said(typed), written, typed);
});

test('a birthday with nothing asked of it asks when it is', () => {
  for (const [typed, written] of [
    ["Mom's birthday", "When is Mom's birthday?"],
    ['moms birthday', "When is mom's birthday?"],
    ["Anna Berg's bday?", "When is Anna Berg's birthday?"],
    ["Remind me about Grandpa's birthday", "When is Grandpa's birthday"],
    ['birthdays this month', 'Whose birthday is this month?'],
    ['Any birthdays next month?', 'Whose birthday is next month?'],
    ['Any birthdays in December?', 'Whose birthday is in December?'],
  ]) assert.equal(said(typed), written, typed);
  for (const typed of ["What did I do on Mom's birthday?", "on Mom's birthday", 'My birthday', "How many days until Anna's birthday?", "Shakespeare's birthday"]) assert.equal(said(typed), typed);
});

test('a name, a word of its own and another language stay as they are', () => {
  for (const typed of ['What did Til write?', 'til', 'When was I ill?', 'chris birthday', 'Was habe ich im Mai gemacht?', 'Photos of the UR exhibition', 'Когда день рождения мамы?', 'What did the boss say?', 'R Kelly songs', "What's next?"]) {
    assert.equal(said(typed), typed, typed);
  }
});

test('"And in June?" after a question about a year to come is about that June', () => {
  for (const [typed, written] of [
    ['And in June?', "What's coming up in June 2027?"], ['What about March?', "What's coming up in March 2027?"], ['and in the summer', "What's coming up in summer 2027?"],
    ['А в июне?', 'Что будет в июне 2027?'], ['а в мае', 'Что будет в мае 2027?'], ['А летом?', 'Что будет летом 2027?'],
  ]) assert.equal(goingOn(typed, 2027), written, typed);
  for (const typed of ['And in June?', 'А летом?']) assert.equal(goingOn(typed, null), typed); // after a question about my past
  for (const typed of ['What did I do in June?', 'And Leo?', 'Where was I in March?', 'А мама?', 'A march in June']) assert.equal(goingOn(typed, 2027), typed);
});

test('something about to begin, said and not asked, gets how it went last time', () => {
  assert.equal(begins("I'm scared of my new job"), 'How will my new job go?');
  assert.equal(begins('I start a new job on Monday!'), 'How will a new job go?');
  assert.equal(begins("We're moving to Lisbon in March"), 'How will moving go?');
  assert.equal(begins('im nervous about the move'), 'How will the move go?');
  assert.equal(begins("I'm adopting a cat tomorrow"), 'How will getting a cat go?');
  assert.equal(begins('Боюсь переезда'), 'Как пройдёт переезд?');
  assert.equal(begins('Я выхожу на новую работу'), 'Как пойдёт новая работа?');
  for (const other of ["I'm scared", "I'm scared of dying", "I'm worried about Grandpa", "I'm moving on", 'When did I start my new job?', 'I got a new phone', 'Боюсь темноты', 'Мне страшно']) assert.equal(begins(other), null, other);
});

test('how long ago someone died, however it is asked', () => {
  for (const question of ['How long since Grandma died?', 'How long has it been since Grandma passed away?', 'How many years since Grandma died']) assert.equal(said(question), 'How long ago did Grandma die?', question);
  assert.equal(said('Сколько лет назад умер дедушка?'), 'Когда умер дедушка?');
  assert.equal(said('How long since I moved?'), 'How long since I moved?');
});
