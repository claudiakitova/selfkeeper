// Questions the way people type them on a phone (src/core/hasty.ts). `node --test`

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { typedOut } from '../src/core/hasty.ts';

const PEOPLE = [{ name: 'Anna Berg' }, { name: 'Leo Hart' }, { name: 'Mom' }, { name: 'James Lind' }, { name: 'Til Weber' }];
const said = (question: string) => typedOut(question, PEOPLE);

test('letters and apostrophes people leave out are put back', () => {
  for (const [typed, written] of [
    ['whats comin up in 2027', "what's coming up in 2027"],
    ['whats on tmrw', "what's on tomorrow"],
    ['Whens the last time i talked to leo', "When's the last time i talked to leo"],
    ['wher did i go in japan', 'where did i go in japan'],
    ['what am i doing on new years eve', "what am i doing on new year's eve"],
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
  ]) assert.equal(said(typed), written, typed);
  for (const typed of ["What did I do on Mom's birthday?", "on Mom's birthday", 'My birthday', "How many days until Anna's birthday?", "Shakespeare's birthday"]) assert.equal(said(typed), typed);
});

test('a name, a word of its own and another language stay as they are', () => {
  for (const typed of ['What did Til write?', 'til', 'When was I ill?', 'chris birthday', 'Was habe ich im Mai gemacht?', 'Photos of the UR exhibition', 'Когда день рождения мамы?', 'What did the boss say?', 'R Kelly songs', "What's next?"]) {
    assert.equal(said(typed), typed, typed);
  }
});
