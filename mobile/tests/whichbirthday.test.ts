// Which year a numbered birthday of mine was (src/core/whichbirthday.ts). Everybody here is made up, and was born in 1980.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { whichBirthday } from '../src/core/whichbirthday.ts';
import { say, small } from './small.ts';

const its = (question: string, born: string | null = '1980') => whichBirthday(question, born, '2026-12-26');

test('a numbered birthday is said with its year', () => {
  for (const [asked, meant] of [
    ['where was i on my 40th birthday?', 'where was i on my birthday in 2020?'], ['where did I celebrate my 40th', 'where did I celebrate my birthday in 2020'],
    ['who came to my 30th birthday party', 'who came to my birthday party in 2010'], ['how did i spend my fortieth birthday', 'what did i do on my birthday in 2020'],
    ['где я отмечала сорокалетие', 'где я была на день рождения в 2020'], ['как я отметил свое 30-летие?', 'что я делал на день рождения в 2010?'],
    ['что мы делали на мой 40-й день рождения', 'что мы делали на день рождения в 2020'], ['что я делала на 40 лет', 'что я делала на день рождения в 2020'], ['где мы праздновали моё тридцатилетие', 'где мы были на день рождения в 2010'],
  ]) assert.equal(its(asked), meant);
});
test('«как я отметила день рождения» asks what I did that day', () => {
  assert.equal(its('где я отмечала день рождения в 2022', null), 'где я была на день рождения в 2022');
  assert.equal(its('как я отметил день рождения?', null), 'что я делал на день рождения?');
});
test('somebody else’s, a flight, a day to come, a year that was said and a birth year nobody told change nothing', () => {
  for (const same of ["where was leo's 40th birthday", 'what was my 40th', 'where was my 25th flight to', 'how will i celebrate my 50th birthday', 'when was my 40th birthday', 'where was i on my 40th birthday in 2020', 'где мы отмечали сорокалетие Лео',
    'где я отмечала день рождения мамы', 'сколько мне было лет', 'что я писала 40 лет назад', 'where did i live in 2020']) assert.equal(its(same), same);
  assert.equal(its('where was i on my 40th birthday', null), 'where was i on my 40th birthday');
});
test('New Year is told by the note of that night, with my home when the note names no place', async () => {
  const ask_ = small({ today: '2026-12-26', homes: [['Vienna', '2021-01', '2026-12']], notes: [
    ['2021-12-28', 'We put up the tree', 'The tree stands by the stove at home in Vienna.'], ['2021-12-31', 'New Year with a deck of cards', 'We lost count of the games.'],
  ] });
  const said = say(await ask_("where was i on new year's eve 2021"));
  assert.match(said, /New Year with a deck of cards/u);
  assert.match(said, /Vienna/u);
  assert.doesNotMatch(said, /put up the tree/u);
});
