// Every way a line can name somebody I keep out or who has passed away (src/core/allnames.ts, src/core/thisday.ts): a short or a tender name, a
// Russian form, small letters, the other alphabet, their last name alone. Today and Ask both go by it. The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey, type Mine } from '../src/core/mine.ts';
import { calm, mayMention, namesGone } from '../src/core/thisday.ts';

const marks = (name: string): Mine[] => [{ [mineKey.personGone(name)]: 'yes' }, { [mineKey.personQuiet(name)]: 'yes' }];
const named = (name: string, line: string): boolean[] => marks(name).map((mine) => !mayMention(mine, line, line));

test('a line that names them is left out, however it does', () => {
  const lines: [string, ...string[]][] = [
    ['Vera Holm', 'Lunch with Vera', 'lunch with vera', 'VERA!!', 'Vera’s coat', 'Обедали с Верой', 'Верочка пришла', 'у веры новый стол', 'Mrs. Holm brought a cake', 'Dr Holm called'],
    ['William', 'Billy and I fixed it', 'Bill knows about the shed', 'With Will at the lake', 'Вильям приехал', 'Билли звонил'],
    ['Elizabeth Quill', 'Liz has the key', 'tea with lizzie', 'Beth sent a card', 'Ms. Quill called'],
    ['Vladimir', 'vova called', 'Volodya brought plums', 'Вова принёс сливы'],
    ['Анна', 'Аня принесла пирог', 'гуляли с аней', 'У Анечки концерт', 'Anna called', 'With Anya by the river'],
    ['Александр', 'Саша привёз доски', 'был у саши', 'Сашенька нарисовал дом', 'Sasha brought the boards', 'Alexander wrote'],
    ['Anna', 'Аня принесла пирог', 'Обед с Анной'],
    ['Grandma', 'grandma sang', 'Grandma’s recipe'],
    ['Бабушка', 'бабушке привет', 'у бабушки в саду'],
  ];
  for (const [name, ...its] of lines) for (const line of its) assert.deepEqual(named(name, line), [true, true], `${name}: ${line}`);
});

test('a word that only looks like their name stays, and so does somebody else', () => {
  const lines: [string, ...string[]][] = [
    ['Vera Holm', 'The veranda is wet', 'Верю в лучшее', 'верный друг', 'Hugo Lind called', 'Вечером дождь'],
    ['Will', 'We will see', 'it will rain', 'The will to go on'],
    ['Mark', 'a mark on the wall', 'Отметка на стене'],
    ['May', 'we may go', 'in may'],
    ['Любовь', 'любовь к чаю', 'с любовью'],
    ['Марта', 'билеты на 8 марта', 'в марте тепло'],
    ['Hope', 'I hope so'],
    ['Priya Nair', 'Priyanka called'],
  ];
  for (const [name, ...its] of lines) for (const line of its) assert.deepEqual(named(name, line), [false, false], `${name}: ${line}`);
});

test('somebody else with the same last name stays, by their own first name', () => {
  assert.deepEqual(named('Vera Holm', 'Lunch with Nora Holm'), [false, false]);
  assert.deepEqual(named('Vera Holm', 'Lunch with Vera Holm'), [true, true]);
});

test('without a mark nobody is left out, and what is said of a mark holds for who has passed away', () => {
  assert.ok(mayMention({}, 'Lunch with Vera', 'Lunch with Vera'));
  assert.ok(namesGone({ [mineKey.personGone('Vera Holm')]: 'yes' }, 'с Верой у реки'));
  assert.ok(!namesGone({ [mineKey.personQuiet('Vera Holm')]: 'yes' }, 'с Верой у реки'));
});

test('a hundred thousand lines are read in a moment', () => {
  const mine: Mine = Object.fromEntries(['Vera Holm', 'William', 'Анна', 'Omar Reyes', 'Grandma'].map((name) => [mineKey.personQuiet(name), 'yes']));
  const words = ['kettle', 'лодка', 'Hugo', 'тихо', 'window', 'very', 'завтра', 'soup', 'Лена', 'bread', 'вечером', 'Will', 'станция', 'nothing'];
  const lines = Array.from({ length: 100_000 }, (_, i) => Array.from({ length: 8 }, (_, n) => words[(i * 7 + n * n * 3) % words.length] + (n === 3 ? i % 5000 : '')).join(' '));
  const began = performance.now();
  for (const line of lines) mayMention(mine, line, line);
  const took = performance.now() - began;
  assert.ok(took < 6000, `${Math.round(took)} ms`);
});

test('hard words keep a line from coming up by itself, plain ones do not', () => {
  for (const line of ['We lost her this morning.', 'We lost him today', 'He hit me again and I locked the door.', 'Мы его потеряли сегодня утром.', 'Он меня ударил']) assert.ok(!calm(line), line);
  for (const line of ['We lost the match', 'He hit the ball over the fence', 'I hit the road at six', 'Потеряли ключи от дачи', 'Гром ударил где-то за лесом', 'She left her umbrella here', 'We lost the way twice']) assert.ok(calm(line), line);
});
