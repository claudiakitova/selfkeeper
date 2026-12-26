// "Last book I read" in every word order, and the words of a line in a Russian answer (core/latest.ts, core/linesru.ts).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lineRu } from '../src/core/linesru.ts';
import { each, irene, none, say, small } from './small.ts';

const LAST_BOOK = 'The last book here is The Housekeeper and the Professor by Yoko Ogawa, Aug 9, 2026. 3 more have no date.';
const LAST_BOOK_RU = 'Последняя книга здесь: «The Housekeeper and the Professor», Yoko Ogawa, 9 августа 2026. Без даты ещё 3.';

test('the last book is the last one in every word order', async () => {
  await each(irene(), [['When did I last write in my diary?', /^The last diary entry here is from Jun 3, 2024/u], ['When was the last time I wrote in my journal?', /Jun 3, 2024/u], ['When did I last post?', /^The last post here is from Nov 27, 2026/u], ['When did I last read a book?', LAST_BOOK], ['Когда я последний раз писала в дневник?', /3 июня 2024/u]]);
  await each(irene(), ['what book did i read last', 'last book i read', "What's the last book I read?", 'my last book', 'latest book', 'most recent book I read', 'What did I read last?', 'which book did I finish last', 'when was my last book'].map((q) => [q, LAST_BOOK]));
  await each(irene(), ['какую книгу я читала последней', 'какую последнюю книгу я прочитала', 'какая последняя книга', 'Моя последняя прочитанная книга', 'что я читал последним', 'последняя книга, которую я прочитала'].map((q) => [q, LAST_BOOK_RU]));
});

test('the first one is only the first that has a date', async () => {
  await each(irene(), [
    ['What book did I read first?', 'The first book with a date here is The Design of Everyday Things by Don Norman, Oct 2, 2019. 3 more have no date.'],
    ['какую книгу я прочитала первой', 'Первая книга с датой здесь: «The Design of Everyday Things», Don Norman, 2 октября 2019. Без даты ещё 3.'],
  ]);
});

test('several, and the ones of a year', async () => {
  await each(irene(), [
    ['last books I read', /^The last books here are The Housekeeper and the Professor, Aug 9, 2026; Piranesi, Jan 18, 2026; and Kitchen, Apr 16, 2025\.$/u],
    ['my last two books', /^The last books here are The Housekeeper and the Professor, Aug 9, 2026; and Piranesi, Jan 18, 2026\.$/u],
    ['последние 2 книги', 'Последние книги здесь: «The Housekeeper and the Professor», 9 августа 2026; «Piranesi», 18 января 2026.'],
    ['What was the last book I read in 2023?', 'The last book in 2023 was Pachinko by Min Jin Lee, Feb 26, 2023.'],
    ['последняя книга 2025', 'Последняя книга в 2025 году: «Kitchen», Banana Yoshimoto, 16 апреля 2025.'],
  ]);
});

test('films and shows, photos, notes, posts, places and searches', async () => {
  await each(irene(), [
    ['last film i watched', 'The last show or movie here is Dark, January 2026.'],
    ['какой фильм я смотрела последним', 'Последний сериал или фильм здесь: «Dark», январь 2026.'],
    ['last photo i took', 'The last photos here are from November 2026, taken in Berlin.'],
    ['последнее фото', 'Последние фото здесь: ноябрь 2026, Берлин.'],
    ['last note i wrote', 'The last note here is from May 14, 2026. “Krakow with Grandpa: He showed me the street he grew up on.”'],
    ['моя последняя заметка', /^Последняя заметка здесь: 14 мая 2026\. «Krakow with Grandpa/u],
    ['what did i post last', /^The last post here is from Nov 27, 2026\. “First frost/u],
    ['last country i visited', /^My last trip was to Kraków/u],
    ['в какой стране я была последний раз', /^Моя последняя поездка: Краков/u],
    ['last thing i googled', /^My latest searches here are from November 2026/u],
    ['мой последний запрос', /^Мои последние запросы, в ноябре 2026 года/u],
  ]);
});

test('another question is not the last book', async () => {
  await none(irene(), [
    'the last book Leo read', 'the last book Anna gave me', 'last book about Japan', 'last book I bought', 'last book club', 'my last job', 'last summer', 'last year', 'the last thing I did', 'What things did I do?', 'first time I read a book',
    'последняя книга Лео', 'последнее время', 'что было в последний раз', 'последние новости', 'мой последний день на работе', 'первый раз в Лиссабоне', 'какая книга мне понравилась', 'what book should I read', 'last night', 'at last', 'What did Leo say last?',
  ], /^The (?:last|first) (?:book|show)|^(?:Последн|Перв)\p{L}+ (?:книг|сериал)|Everyday Things/u);
});

test('what I keep out does not come up, and with nothing there the rule says nothing', async () => {
  const notes: [string, string][] = [['2025-03-01', 'Planted the tomatoes'], ['2026-02-02', 'The funeral was on Monday']];
  assert.match(say(await small({ notes })('my last note')), /Planted the tomatoes/u);
  assert.match(say(await small({ notes: notes.slice(0, 1) })('my last book')), /^\?/u);
});

test('what the app says in a line is said in Russian', () => {
  for (const [kind, text, want, by] of [
    ['photos', '21 photos, taken in Istanbul (18), Berlin (3)', '21 фото: Стамбул (18), Берлин (3)'],
    ['photos', '1 photo', '1 фото'],
    ['book read', 'Kitchen by Banana Yoshimoto', '«Kitchen», Banana Yoshimoto', 'Banana Yoshimoto'],
    ['book read', 'Gone by Morning', '«Gone by Morning»'],
    ['chat', 'Me to Мама: “Спасибо”', 'Мои слова (Мама): «Спасибо»'],
    ['chat', 'Мама: “Ты дома?” Me: “Да”', 'Мама: «Ты дома?» Мой ответ: «Да»'],
    ['chat', 'Me in Book club: “Loved it”', 'Мои слова (Book club): «Loved it»'],
    ['sleep', 'Slept 7 h 1 min a night on average (21 nights)', 'Сон: 7 ч 1 мин за ночь в среднем (21 ночь)'],
    ['steps', '6,436 steps a day on average (31 days)', '6 436 шагов в день в среднем (31 день)'],
    ['trip', 'Trip to Kraków (Poland), May 14–18, 2026, 5 days, 18 photos: With Grandpa', 'Поездка: Краков (Польша), 14–18 мая 2026, 5 дней, 18 фото. With Grandpa'],
    ['my note', 'Me to myself: be brave', 'Me to myself: be brave'],
    ['diary', '21 photos, taken in Istanbul (18)', '21 photos, taken in Istanbul (18)'],
  ] as [string, string, string, string?][]) assert.equal(lineRu({ kind, text, by }).replace(/\u00a0/gu, ' '), want);
});
