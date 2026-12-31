// A greeting asked of both of us, and the first words of my messages (src/core/eachother.ts). Everybody here is made up.

import assert from 'node:assert/strict';
import test from 'node:test';

import { asWords } from '../src/core/closest.ts';
import { addDays } from '../src/core/dates.ts';
import { bothAsked } from '../src/core/eachother.ts';
import { each, none, small, type Made } from './small.ts';

/** Days of a chat, each with what I wrote and what they did. */
const chat = (name: string, from: string, days: number, mine: string[], theirs: string[], aside: string[]): NonNullable<Made['said']> =>
  Array.from({ length: days }, (_, n) => { const day = addDays(from, n); const some = [aside[n % aside.length], aside[(n + 2) % aside.length]]; const [first, ...last] = mine; const [hers, ...later] = theirs;
    return [...[first, ...some, ...last].filter(Boolean).map((text) => [day, name, '', text] as [string, string, string, string]), ...[hers, ...some, ...later].filter(Boolean).map((text) => [day, name, name, text] as [string, string, string, string])]; }).flat();
const ASIDE = ['the ferry was late', 'did you feed the geese', 'ok', 'my kettle sings', 'the shed is painted'];

const LIFE: Made = {
  today: '2026-12-26',
  people: ['Mom', 'Omar Reyes', 'Vera', 'Hugo Lind', 'Irene Brooks', 'Priya Nair'],
  mine: { 'person:Irene Brooks:is': 'my daughter' },
  said: [
    ...chat('Mom', '2025-03-01', 20, ['hey mom', 'good night mama'], ['good morning pumpkin', 'sweet dreams'], ASIDE),
    ['2025-04-10', 'Mom', 'Mom', 'a goat got into the garden last night'],
    ...chat('Omar Reyes', '2025-05-01', 15, ['yo Omar'], ['hello hello'], ASIDE), ['2025-06-02', 'Omar Reyes', 'Omar Reyes', 'the boiler broke last night'],
    ...chat('Vera', '2025-09-01', 12, [''], ['hi hi', 'good night'], ASIDE),
    ['2025-02-02', 'Hugo Lind', '', 'the ladder is in the shed'], ['2025-02-03', 'Hugo Lind', 'Hugo Lind', 'the band played all night'],
    ...chat('Irene Brooks', '2025-10-01', 14, ['hello bunny'], ['heya'], ASIDE),
    ['2025-02-04', 'Priya Nair', '', 'the tickets are in the drawer'], ['2025-02-05', 'Priya Nair', 'Priya Nair', 'thanks, found them'],
  ],
  diary: [['2025-08-19', 'Priya and I always say good night by flashing our porch lights twice.']],
};
const NIGHT = /^In our messages I say good night to Mom with “good night, mama” \(20 times\)\. On .+ I wrote to Mom: “good night mama” In our messages Mom says good night to me with “sweet dreams” \(20 times\)\. On .+ Mom wrote: “sweet dreams”$/u;
const HELLO = /^In our messages I greet Omar with “yo, omar” \(15 times\)\. On .+ “yo Omar” In our messages Omar greets me with “hello” \(15 times\)\. On .+ “hello hello”$/u;

test('both sides are told, mine first, in the two sentences of one side', async () => {
  await each(small(LIFE), [
    ['How do Mom and I say good night?', NIGHT], ['how do me and mommy say goodnight to each other', NIGHT], ['how do we say good night to each other, my mom and I', NIGHT],
    ['how do we greet each other, me and Omar', HELLO], ['How do Omar and I say hi?', HELLO], ['how do Omar and I usually start our messages', HELLO], ['what is our usual greeting with Omar', HELLO],
  ]);
});

test('one side alone, and nothing when neither says it: "last night" is no good night', async () => {
  const ask = small(LIFE);
  await each(ask, [
    ['How do Vera and I say good night', /^In our messages Vera says good night to me with “good night” \(12 times\)\. On .+ Vera wrote: “good night”$/u],
    ['How do Mom and I say good morning', /^In our messages Mom greets me with “good morning, pumpkin” \(20 times\)\. On /u],
    ['How do Omar and I say good night to each other?', '? Nothing here says so.'], ['how do hugo and i say good night', '? Nothing here says so.'],
    // a line that tells how it is done stays
    ['How do Priya and I say good night', /porch lights/u],
  ]);
  await none(ask, ['how do we say good night to mom', 'How do Mom and I greet guests', 'How do Mom and Omar say good night to each other', 'How did Mom and I say goodbye', 'How do Mom and I say good night in Spanish', 'How often do Mom and I say good night'], /In our messages/u);
});

test('"how do I start my messages to my daughter" asks for the words, and when it began stays a day', async () => {
  const ask = small(LIFE);
  const bunny = /^In our messages I greet Irene with “hello, bunny” \(14 times\)/u;
  await each(ask, [
    ['How do I greet my daughter', bunny], ['How do I start my messages to my daughter', bunny], ['how do I begin my texts to my daughter', bunny], ['How do I start my messages to Hugo', '? Nothing here says so.'],
    ['When did I start writing to my daughter', /^The first message between Irene Brooks and me was on /u], ['how did my chat with my daughter start', /^The first message between Irene Brooks and me was on /u],
    ['What was my first message to Omar', /^The first messages I wrote to Omar Reyes here are from May 1, 2025/u],
  ]);
});

const RU: Made = {
  today: '2026-12-26', people: ['Мама', 'Омар', 'Вера', 'Гриша', 'Ирина'], mine: { 'person:Ирина:is': 'моя дочка' },
  said: [
    ...chat('Мама', '2025-03-01', 20, ['привет мам', 'спокойной ночи мамуль'], ['доброе утро солнышко', 'сладких снов'], ['паром опоздал', 'чайник поёт', 'ага', 'сарай покрасили']),
    ['2025-04-10', 'Мама', 'Мама', 'прошлой ночью в огород забралась коза'],
    ...chat('Омар', '2025-05-01', 15, ['здарова'], ['салют'], ['паром опоздал', 'ага', 'чайник поёт']),
    ...chat('Вера', '2025-09-01', 12, [''], ['приветик', 'спокойной ночи'], ['паром опоздал', 'ага', 'чайник поёт']),
    ['2025-02-02', 'Гриша', '', 'лестница в сарае'], ['2025-02-03', 'Гриша', 'Гриша', 'оркестр играл всю ночь'],
    ...chat('Ирина', '2025-10-01', 14, ['привет зайка'], ['хай'], ['паром опоздал', 'ага', 'чайник поёт']),
  ],
};
test('the same in Russian', async () => {
  const night = /^Мои слова маме на ночь в сообщениях: «спокойной ночи, мамуль» \(20 раз\)\. .+ \(Мама\): «спокойной ночи мамуль»\. Слова мамы на ночь в сообщениях: «сладких снов» \(20 раз\)\. .+ Мама: «сладких снов»$/u;
  const bunny = /^Мои приветствия Ирине в сообщениях: «привет, зайка» \(14 раз\)/u;
  await each(small(RU), [
    ['Как мы с мамой желаем друг другу спокойной ночи?', night], ['как мы желаем друг другу спокойной ночи с мамочкой', night],
    ['как мы с Омаром здороваемся', /^Мои приветствия Омару в сообщениях: «здарова» \(15 раз\)\. .+ Приветствия от Омара в сообщениях: «салют» \(15 раз\)/u],
    ['как мы с Верой прощаемся на ночь', /^Слова Веры на ночь в сообщениях: «спокойной ночи» \(12 раз\)/u],
    ['как мы с Гришей желаем друг другу спокойной ночи', '? Здесь об этом ничего не сказано.'], ['как мы желаем маме спокойной ночи', '? Здесь об этом ничего не сказано.'],
    ['Как я приветствую дочку', bunny], ['Как я начинаю сообщения дочке', bunny],
  ]);
});

test('who is meant by "we"', () => {
  const asks = (question: string) => bothAsked(asWords(question), /[а-я]/iu.test(question));
  for (const [question, who, kind] of [['how do mom and i say good night', 'mom', 'night'], ['how do i and omar greet each other', 'omar', 'hi'], ['how do we say goodbye with vera', 'vera', 'bye'], ['как вера и я здороваемся', 'вера', 'hi'], ['как мы с моей мамой прощаемся на ночь', 'моей мамой', 'night']] as const) assert.deepEqual([asks(question)?.who, asks(question)?.kind], [who, kind], question);
  for (const question of ['how do i greet mom', 'how does mom greet me', 'how do mom and i greet omar', 'how did omar and i start our chats', 'how do omar and i start our day', 'when do mom and i say good night', 'how do we greet each other', 'как я здороваюсь с мамой', 'как мы с мамой поздоровались', 'как мы здороваемся', 'как мы с мамой начинаем день']) assert.equal(asks(question), null, question);
});
