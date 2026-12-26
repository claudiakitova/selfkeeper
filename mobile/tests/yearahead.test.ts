// "Predict my 2027": what happened before, counted, each line as its page counts it, then the dates that are sure.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { afterGuess, asksForecast } from '../src/core/future.ts';
import { timesWords, shareWords } from '../src/core/ahead-me.ts';
import { sampleMine } from '../src/core/sample.ts';
import type { Reply } from '../src/core/lead.ts';
import { about, type Forecast } from '../src/core/yearahead.ts';
import { ireneWithPages, TODAY } from './small.ts';

const told = (reply: Reply): Forecast => {
  assert.ok(reply.kind === 'answer' && reply.from === 'guess' && reply.sure && reply.forecast, JSON.stringify(reply).slice(0, 300));
  return reply.forecast;
};
const lines = ({ first, rows }: Forecast) => [first, ...rows].map(({ title, detail, count, often, open }) => [title, detail, count ? `${count.yes}/${count.all}` : '', often ?? '', open]);

const EN = [
  ["I'll probably go to Lisbon", 'It came up in November, December and January. Places like that became a trip within half a year.', '4/5', 'about 4 of 5 times', 'wanted'],
  ['What worries me will go better', 'It went better than I wrote', '6/9', '6 of 9 times', 'dread'],
  ['An old friend will write back', 'The same day, if I write first', '8/14', '8 of 14 times', 'silence'],
  ['Some of my wishes will come true', '“A garden of my own”, “See the northern lights” and 5 more', '3/5', 'about 3 of 5 in two years', 'wishes'],
  ['13 dates are sure', 'Grandpa turns 94 on June 18', '', '', 'ahead'],
];
const RU = [
  ['Скорее всего, впереди поездка: Лиссабон', 'Это место повторялось в ноябре, декабре и январе. Такие места становились поездкой за полгода.', '4/5', 'примерно 4 раза из 5', 'wanted'],
  ['То, что меня пугает, пройдёт лучше', 'Выходило лучше, чем мне казалось', '6/9', '6 раз из 9', 'dread'],
  ['Давний друг ответит', 'В тот же день, если первое сообщение моё', '8/14', '8 раз из 14', 'silence'],
  ['Часть моих желаний сбудется', '«A garden of my own», «See the northern lights» и ещё 5', '3/5', 'примерно 3 из 5 за два года', 'wishes'],
  ['13 дат я уже знаю', '18 июня день рождения: дедушка, 94 года', '', '', 'ahead'],
];

test('the prediction, however I ask for it, has nothing about how many messages', async () => {
  const ask = ireneWithPages();
  for (const question of ['Predict my 2027', 'Predict my next year', 'Predict me', 'What do you predict?', 'What are your predictions?', 'Can you predict the future?', 'What can you predict?', 'Predict my future', 'Make a prediction', 'Predict something about me', 'Give me a guess', 'Another prediction', 'Tell my fortune']) {
    const reply = await ask(question);
    assert.deepEqual(lines(told(reply)), EN, question);
    assert.ok(!/message|of the \d+ people|—/.test(JSON.stringify(reply)), question);
    assert.ok(asksForecast(question, TODAY), question);
  }
  for (const question of ['Предскажи мой 2027', 'Предскажи моё будущее', 'Прогноз на 2027', 'Предскажи что-нибудь', 'Погадай мне']) assert.deepEqual(lines(told(await ask(question))), RU, question);
  const said = await ask('Predict my 2027');
  assert.ok(said.kind === 'answer' && said.say === "I'll probably go to Lisbon. It came up in November, December and January. Places like that became a trip within half a year, about 4 of 5 times.");
  for (const question of ["What's coming in 2027?", 'My 2027', 'Predict my January', 'Will I move?']) assert.ok(!asksForecast(question, TODAY), question);
});

test('a line with too few cases stays away, and with none the dates come first', async () => {
  const mine = sampleMine(TODAY);
  const without = (...kinds: RegExp[]) => Object.fromEntries(Object.keys(mine).filter((key) => kinds.some((kind) => kind.test(key))).map((key): [string, null] => [key, null]));
  const noDread = told(await ireneWithPages(without(/^dread/))('Predict my 2027'));
  assert.deepEqual(lines(noDread), EN.filter(([, , , , open]) => open !== 'dread'));
  // off the list: the next thing with a count comes first
  const [first] = lines(told(await ireneWithPages({ 'want:lisbon': 'out', 'want:Lisbon': 'out' })('Predict my 2027')));
  assert.ok(first[0] !== '', first.join());
  const plain = await ireneWithPages(without(/^dread/, /^wish/))('Predict my 2027');
  assert.deepEqual(lines(told(plain)).map(([, , , , open]) => open), ['wanted', 'silence', 'ahead']);
});

test('a few dots say the same share as the words on its page', () => {
  assert.deepEqual([[11, 14], [10, 17], [1, 2], [13, 14], [14, 14], [2, 14], [5, 20]].map(([yes, all]) => { const n = about({ yes, all }); return `${n.yes}/${n.all}`; }), ['4/5', '3/5', '1/2', '9/10', '5/5', '1/7', '1/4']);
  assert.equal(timesWords({ yes: 11, all: 14 }), 'about four times in five');
  assert.equal(shareWords({ yes: 10, all: 17 }), 'About three in five');
});

test('after it one question about what it leaves out, and then the others', () => {
  const ahead = { year: '2027', dates: [], unusual: true };
  assert.deepEqual(afterGuess('Predict my 2027', ahead, ['Predict my 2027'], true), ['Will I move?']);
  assert.deepEqual(afterGuess('Предскажи мой 2027', ahead, ['Предскажи мой 2027'], true), ['Перееду ли я?']);
  assert.deepEqual(afterGuess('Predict my 2027', ahead, ['Will I move?', 'Predict my 2027'], true), ['What was my most unusual month?']);
});
