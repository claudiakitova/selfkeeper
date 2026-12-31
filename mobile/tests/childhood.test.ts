// Where I grew up (src/core/lived.ts), the languages I write in (mytongues.ts), presents I gave and not got (gifts.ts), pierced ears that are no
// ear infection. Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey, withMine } from '../src/core/mine.ts';
import { say, small } from './small.ts';

const BORN = withMine({}, mineKey.answer('born'), 'in April 1988, in Graz');

test('where I grew up is told by my homes from three to sixteen', async () => {
  const one = small({ today: '2026-12-26', mine: BORN, homes: [['Graz', '1988-04', '2006-08'], ['Vienna', '2006-09', '2026-12']] });
  for (const question of ['where did i grow up', 'Where did I live as a child?', 'where was my childhood home']) assert.equal(say(await one(question)), 'I grew up in Graz: my home was there from April 1988 to August 2006.', question);
  assert.match(say(await one('где я выросла')), /^Город детства: Гра[цз]|^Город детства: Graz/u);
  const two = small({ today: '2026-12-26', mine: BORN, homes: [['Graz', '1988-04', '1996-08'], ['Linz', '1996-09', '2006-08'], ['Vienna', '2006-09', '2026-12']] });
  assert.match(say(await two('where did i grow up')), /^As a child I lived in Graz \(.+\) and Linz \(.+\)\.$/u);
});
test('which languages I speak is told by what I write in', async () => {
  const lines: [string, string, string, string][] = [];
  for (let i = 0; i < 60; i++) lines.push([`2026-0${1 + (i % 9)}-1${i % 9}`, 'Leo Hart', 'ok', i % 3 ? 'I will be there after the morning train' : 'Ich komme nach dem Regen mit dem Zug nach Hause']);
  const said = say(await small({ today: '2026-12-26', people: ['Leo Hart'], replies: lines })('which languages do i speak'));
  assert.match(said, /^Going by my own lines, I write in English and German\. Of every hundred, 6\d are in English and 3\d are in German\.$/u);
});
test('a present I gave is no present I got', async () => {
  const ask_ = small({ today: '2026-12-26', mine: BORN, people: ['Leo Hart', 'Priya Nair'], replies: [['2026-09-02', 'Leo Hart', 'I wear the scarf every day, you gave me such a warm present', 'good'], ['2026-08-31', 'Priya Nair', 'I got you a present, a blue teapot', 'wow']] });
  const said = say(await ask_('what did i get for my birthday'));
  assert.doesNotMatch(said, /scarf/u);
});
