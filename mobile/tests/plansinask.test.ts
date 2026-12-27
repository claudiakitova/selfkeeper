// Plans in Ask (src/core/planned.ts: toCome, lived): on its own day a plan is named as today's, a month's stays all month, and it is
// never told as something that happened. "When was I at the exhibition?" gets what was before, or that it is planned.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Note } from '../src/core/life.ts';
import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { buildLife } from '../src/core/life.ts';
import { lived } from '../src/core/planned.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { each, say } from './small.ts';

const idOn = (year: number, month: number, day: number) => `${new Date(year, month - 1, day, 12).getTime().toString(36)}abcdef`;
const note = (id: string, date: string, title: string): Note => ({ id, date, title, note: '' });
const NOTES = [
  note('noday-2026-11-24:exhibition:Mom', '2027-01-09', 'The exhibition with Mom'),
  note('place-Tallinn', '2027-02', 'A trip to Tallinn'),
  note(idOn(2027, 1, 5), '2027-01-09', 'Стоматолог в полдень'),
  note(idOn(2026, 12, 20), '2027-01-20', 'Dinner with Leo'),
  note(idOn(2025, 3, 1), '2025-03-01', 'Dinner with Leo at the harbor'),
];
const SNOW = note(idOn(2027, 1, 9), '2027-01-09', 'First snow');
const towns = new Towns('');
/** Ask on that day, with the notes the app has then; `kept` as the screen gives them, with what is over still among them. */
function on(today: string, more: Note[] = []) {
  const [notes, files] = [[...NOTES, ...more], new FileLife()];
  const life = buildLife([], lived(notes, today), [], towns, files);
  const at = lifeToAsk({ life, files, notes, mine: {}, today, name: 'Irene Brooks', records: records(files, life, notes), pairs: [] });
  return async (question: string) => (await firstAnswer(question, at)).reply;
}

test('a plan is named as today’s on its own day, and a month’s all month', async () => {
  await each(on('2027-01-08'), [['What are my plans?', 'This is what I wrote down for later.'], ['Какие у меня планы?', 'Вот что записано на потом.'], ['What are my plans for today?', /^\? I haven't written anything down for today\./]]);
  await each(on('2027-01-09', [SNOW]), [
    ['What are my plans?', 'Today: “The exhibition with Mom” and “Стоматолог в полдень”. And this is what I wrote down for later.'],
    ['Какие у меня планы?', 'Сегодня: «The exhibition with Mom» и «Стоматолог в полдень». А вот что записано на потом.'],
    ['What are my plans for today?', 'This is what I wrote down for today.'], ['What am I doing today?', 'This is what I wrote down for today.'], ['What’s on today?', 'This is what I wrote down for today.'],
    ['Что у меня сегодня?', 'Вот что записано на сегодня.'], ['Какие у меня планы на сегодня?', 'Вот что записано на сегодня.'],
  ]);
  const reply = await on('2027-01-09', [SNOW])('What are my plans for today?');
  assert.ok(reply.kind === 'answer');
  assert.deepEqual(reply.lines.map(({ text }) => text), ['The exhibition with Mom', 'Стоматолог в полдень'], 'what I wrote today about today is no plan');
  for (const day of ['2027-02-01', '2027-02-14', '2027-02-28']) await each(on(day), [['What are my plans?', 'This month: “A trip to Tallinn”.'], ['Какие у меня планы?', 'В этом месяце: «A trip to Tallinn».']]);
  assert.match(say(await on('2027-03-01')('What are my plans?')), /^\? I haven't written anything down for later\./);
});

test('a plan is never told as something that happened', async () => {
  await each(on('2027-01-08'), [
    ['When was I at the exhibition?', 'It is planned for Saturday, January 9, 2027: “The exhibition with Mom”.'],
    ['When did I go to Tallinn?', 'It is planned for February 2027: “A trip to Tallinn”.'],
    ['Когда я была у стоматолога?', 'Это запланировано на 9 января 2027 года: «Стоматолог в полдень».'],
  ]);
  await each(on('2027-01-09', [SNOW]), [
    ['When was I at the exhibition?', 'It is planned for today: “The exhibition with Mom”.'], ['Was I at the exhibition?', 'It is planned for today: “The exhibition with Mom”.'], ['Did I go to the exhibition with Mom?', 'It is planned for today: “The exhibition with Mom”.'],
    ['Когда я была у стоматолога?', 'Это запланировано на сегодня: «Стоматолог в полдень».'],
    ['When did I have dinner with Leo?', /2025/],
  ]);
  for (const question of ['What did I do today?', 'Что я делала сегодня?', 'What happened this year?', 'What did I do this week?', 'What did I do this month?']) {
    const said = say(await on('2027-01-09', [SNOW])(question));
    assert.doesNotMatch(said, /exhibition|Стоматолог|Tallinn/u, `${question}: ${said}`);
  }
  // nothing but the plan: the day has nothing yet, and no day still to come is named for it
  for (const [question, words] of [['What did I do today?', '? Nothing here is from today yet.'], ['Что я делала сегодня?', '? За сегодня здесь пока ничего нет.']]) assert.equal(say(await on('2027-01-09')(question)), words);
});

test('once its day is over, a plan of these pages is not in Ask at all, and a note of mine is told as my note', async () => {
  for (const question of ['When was I at the exhibition?', 'exhibition', 'What did I do yesterday?', 'What did I do on January 9, 2027?']) assert.doesNotMatch(JSON.stringify(await on('2027-01-10')(question)), /exhibition/u, question);
  assert.match(say(await on('2027-01-10')('Когда я была у стоматолога?')), /9 января 2027.*Стоматолог в полдень/u);
  assert.doesNotMatch(JSON.stringify(await on('2027-03-02')('When did I go to Tallinn?')), /Tallinn/u);
});
