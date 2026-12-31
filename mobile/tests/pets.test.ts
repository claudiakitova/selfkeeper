// Pet names in Russian questions, read as my chats have them (pets.ts).

import assert from 'node:assert/strict';
import test from 'node:test';

import { asMyChats } from '../src/core/pets.ts';

const people = (...names: [string, number][]) => names.map(([name, messages]) => ({ name, messages, group: false, first: '2020-01-01', last: '2026-01-01' }));

test('a pet name is read as the name my chats have, in the same case', () => {
  const all = people(['Тимка', 400], ['Аня Левина', 900], ['Оля сестра', 800], ['Сергей', 300], ['Мама', 1000], ['Катя мама Лёвы', 200]);
  const cases: [string, string][] = [
    ['сколько сообщений с тимой', 'сколько сообщений с Тимкой'], ['кто такой тимоша', 'кто такой Тимка'], ['что я писала аньке в мае 2022', 'что я писала Ане в мае 2022'],
    ['анюта когда прилетает', 'Аня когда прилетает'], ['Когда я писала Оленьке?', 'Когда я писала Оле?'], ['что пишет серёжа', 'что пишет Сергей'], ['звонил ли Серёге', 'звонил ли Сергею'],
    ['что пишет катюша', 'что пишет Катя'],
    // as my chats have them already
    ['что пишет Тимка', 'что пишет Тимка'], ['что писала маме', 'что писала маме'], ['когда день рождения ани', 'когда день рождения ани'], ['что с олей', 'что с олей'],
    // no names
    ['где мои часы', 'где мои часы'], ['сколько стоит майка', 'сколько стоит майка'], ['кто такая Анна Павловна', 'кто такая Анна Павловна'], ['who is Tim', 'who is Tim'],
  ];
  for (const [asked, read] of cases) assert.equal(asMyChats(asked, all), read);
});

test('two who fit are nobody, unless I write with one of them far more', () => {
  assert.equal(asMyChats('что пишет сашка', people(['Саша Белый', 100], ['Александр', 90])), 'что пишет сашка');
  assert.equal(asMyChats('что пишет сашка', people(['Саша Белый', 1000], ['Александр', 90])), 'что пишет Саша');
  assert.equal(asMyChats('видела мишку', people(['Миша', 100])), 'видела мишку');
  assert.equal(asMyChats('видела Мишку', people(['Миша', 100])), 'видела Мишу');
});
