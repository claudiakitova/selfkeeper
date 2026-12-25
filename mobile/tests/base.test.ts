// The base the pages about what is ahead of me stand on: things with parts, counts and their dots, one thing for today,
// reminders without a day, and the file with what I typed.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey, thingsOf, withMine, fromReminders } from '../src/core/mine.ts';
import { dotsOf, ENOUGH, often } from '../src/core/often.ts';
import { todaysThing, type OneThing } from '../src/core/onething.ts';
import { remindersWaiting } from '../src/core/phone.ts';
import { typedFile, typedFrom } from '../src/core/typed.ts';

test('a thing of mine is found again with its parts, also under a name with a colon', () => {
  let mine = {};
  mine = withMine(mine, mineKey.part('dread', 'a1', 'text'), 'The talk on Thursday');
  mine = withMine(mine, mineKey.part('dread', 'a1', 'opens'), '2027-01-15');
  mine = withMine(mine, mineKey.part('place', 'Lisbon: old town', 'plan'), '2027-05');
  mine = withMine(mine, mineKey.day('2027-01-01'), 'Snow');
  assert.deepEqual(thingsOf(mine, 'dread'), [{ id: 'a1', parts: { text: 'The talk on Thursday', opens: '2027-01-15' } }]);
  assert.deepEqual(thingsOf(mine, 'place'), [{ id: 'Lisbon: old town', parts: { plan: '2027-05' } }]);
  assert.deepEqual(thingsOf(mine, 'wish'), []);
});

test('nothing is counted with too few cases, and dots never say all or none when it is not so', () => {
  assert.equal(often(3, ENOUGH - 1), null);
  assert.deepEqual(often(6, 9), { yes: 6, all: 9 });
  assert.equal(often(10, 9), null);
  assert.deepEqual(dotsOf({ yes: 6, all: 9 }), { yes: 6, all: 9 });
  assert.deepEqual(dotsOf({ yes: 40, all: 60 }), { yes: 13, all: 20 });
  assert.deepEqual(dotsOf({ yes: 199, all: 200 }), { yes: 19, all: 20 });
  assert.deepEqual(dotsOf({ yes: 1, all: 200 }), { yes: 1, all: 20 });
  assert.deepEqual(dotsOf({ yes: 0, all: 200 }), { yes: 0, all: 20 });
  assert.deepEqual(dotsOf({ yes: 200, all: 200 }), { yes: 20, all: 20 });
});

test('one thing for today is another one tomorrow, and the next when I ask for something else', () => {
  const thing = (key: string): OneThing => ({ key, title: key, detail: '', button: '', to: '/' });
  const things = ['a', 'b', 'c'].map(thing);
  const first = todaysThing(things, '2027-01-08');
  assert.notEqual(todaysThing(things, '2027-01-09')?.key, first?.key);
  assert.equal(todaysThing(things, '2027-01-08', 1)?.key, todaysThing(things, '2027-01-09')?.key);
  assert.equal(todaysThing(things, '2027-01-08', 3)?.key, first?.key);
  assert.equal(todaysThing([], '2027-01-08'), null);
});

test('reminders that wait come oldest first, once each, with the day I wrote them down', () => {
  const at = (day: string) => Date.parse(`${day}T12:00:00`);
  const raw = [
    { id: '2', title: 'Two buttons on the blue coat', made: at('2026-10-18') },
    { id: '1', title: 'Fix the lamp', made: at('2026-09-02') },
    { id: '3', title: 'fix  the lamp', made: at('2026-11-01') },
    { id: '4', title: '  ', made: at('2026-11-01') },
    { id: '5', title: 'From tomorrow', made: at('2027-01-09') },
  ];
  assert.deepEqual(remindersWaiting(raw, '2027-01-08'), [
    { id: '1', title: 'Fix the lamp', since: '2026-09-02' },
    { id: '2', title: 'Two buttons on the blue coat', since: '2026-10-18' },
  ]);
});

test('what is on a list of things to buy, to pack or to watch is nothing that has been waiting to be done', () => {
  const on = (list: string | undefined) => remindersWaiting([{ id: '1', title: 'Milk', made: Date.parse('2026-09-02T12:00:00'), list }], '2027-01-08').length;
  for (const list of ['Groceries', 'Shopping', 'Shopping list', 'To buy', 'Things to buy', 'Movies to watch', 'Books', 'Packing list', 'Gift ideas', 'Wishlist', 'Recipes', 'Покупки', 'Продукты', 'Что купить', 'Фильмы', 'Книги почитать', 'Einkaufsliste', 'Compras']) assert.equal(on(list), 0, list);
  for (const list of ['Reminders', 'Home', 'Work', 'Family', 'Bookshop', 'Bookkeeping', 'Studio', 'Workshop', 'To do', 'Напоминания', 'Дом', 'Работа', 'Дела', '', undefined]) assert.equal(on(list), 1, String(list));
});

test('the file with what I typed has the new things in plain words, and brings them back', () => {
  let mine = {};
  mine = withMine(mine, mineKey.part('wish', 'w', 'text'), 'A garden of my own');
  mine = withMine(mine, mineKey.part('wish', 'w', 'step'), 'Ask for prices');
  mine = withMine(mine, mineKey.part('wish', 'w', 'on'), '2026-03-14');
  const page = typedFile({ mine, notes: [], homes: [] }, [], 'Irene Brooks', '2027-01-08');
  assert.match(page, /<h2>Big things I want<\/h2>\n<p><small>Mar 14, 2026<\/small><br><span class="words">A garden of my own\nAsk for prices/);
  assert.deepEqual(typedFrom(page)?.mine, mine);
});

test('taking my reminders out takes their words off my list too, and nothing I wrote myself', () => {
  const mine = { 'chore:A-1:text': 'Return the kit', 'chore:A-1:from': 'reminders', 'chore:A-1:done': '2027-01-02', 'chore:A-12:text': 'Sew two buttons', 'chore:b:text': 'reminders', 'dread:x:from': 'reminders' };
  assert.deepEqual(fromReminders(mine).sort(), ['chore:A-1:done', 'chore:A-1:from', 'chore:A-1:text']);
  assert.deepEqual(fromReminders({}), []);
});
