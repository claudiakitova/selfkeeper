// What Ask says on January 5 about the year that has just begun, and later in it: the dates still to come, never a word about "this
// year" as if it were over. In English and Russian.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, irene, none, small } from './small.ts';

const YEAR = /^I already know 12 dates in the rest of 2027\. On March 9 it's three years since I adopted Pixel the cat\. Anna's birthday is on March 13\. On March 14 it's six years since I met Leo\./u;
const YEAR_RU = /^До конца 2027 года я уже знаю 12 дат\. 9 марта будет 3 года: «Adopted Pixel the cat»\. 13 марта день рождения: Anna\. 14 марта будет 6 лет: «Met Leo»\./u;

test('"this year" finds the same dates as the year by its number', async () => {
  await each(irene(), [
    ['What is coming up in 2027?', YEAR],
    ['What is coming up this year?', YEAR],
    ['whats coming up this year', YEAR],
    ['what do I have ahead this year', YEAR],
    ['What is still to come this year?', YEAR],
    ['What is yet to come this year?', YEAR],
    ['What is left of this year?', YEAR],
    ['What will happen this year?', YEAR],
    ['Что впереди в 2027 году?', YEAR_RU],
    ['Что впереди в этом году?', YEAR_RU],
    ['Что ещё впереди в этом году?', YEAR_RU],
    ['Что ждёт меня в этом году?', YEAR_RU],
    ['Что осталось до конца года?', YEAR_RU],
  ]);
});

test('and in June only what is still ahead', async () => {
  await each(irene({}, '2027-06-15'), [
    ['What is coming up this year?', /^I already know 4 dates in the rest of 2027\. Grandpa turns 94 on June 18\./u],
    ['Что впереди в этом году?', /^До конца 2027 года я уже знаю 4 даты\. 18 июня день рождения: дедушка, 94 года\./u],
  ]);
});

test('the birthdays of this year', async () => {
  const [en, rus] = ["Anna's birthday is on March 13. Mom's birthday is on May 9. Grandpa turns 94 on June 18.", '13 марта день рождения: Anna. 9 мая день рождения: мама. 18 июня день рождения: дедушка, 94 года.'];
  await each(irene(), [
    ['What birthdays are this year?', en],
    ['Whose birthdays are this year?', en],
    ['Who has a birthday this year?', en],
    ['birthdays this year', en],
    ['Какие дни рождения в этом году?', rus],
    ['Чьи дни рождения в этом году?', rus],
  ]);
  // in June some of them are over
  await each(irene({}, '2027-06-15'), [
    ['What birthdays are this year?', /^Still to come in 2027: .*Grandpa turns 94 on June 18/u],
    ['Чьи дни рождения в этом году?', /^В 2027 году ещё впереди: .*дедушка/u],
  ]);
});

test('the year after it has all its dates too', async () => {
  await each(irene(), [
    ['What is coming up in 2028?', /^I already know 10 dates in my 2028\./u],
    ['What is coming up next year?', /2027|2028/u],
    ['Что у меня впереди в 2028 году?', /^В моём 2028 я уже знаю 10 дат\./u],
  ]);
});

test('the rest of the year begins with its dates', async () => {
  await each(irene(), [
    ['What is coming up in the rest of the year?', /^On March 9 it's three years/u],
    ['What will the rest of the year be like?', /^On March 9 it's three years/u],
  ]);
});

test('what was, what I want and what I should do this year is another question', async () => {
  const others = ['What did I do this year?', 'What happened this year?', 'How was this year?', 'What should I do this year?', 'What are my goals for this year?', 'What books did I read this year?', 'Who did I write to most this year?', 'How many trips did I take this year?', 'Что было в этом году?', 'Что я делала в этом году?', 'Кому я писала больше всего в этом году?', 'Какие у меня цели на этот год?'];
  await none(irene(), others, /already know|уже знаю|turns 94|94 года/u);
});

test('with nothing ahead nothing is made up', async () => {
  const ask = small({ notes: [['2024-05-02', 'The blue kettle']], today: '2027-01-05' });
  for (const question of ['What is coming up this year?', 'What birthdays are this year?', 'Что впереди в этом году?', 'Чьи дни рождения в этом году?']) assert.equal((await ask(question)).kind, 'unknown', question);
});
