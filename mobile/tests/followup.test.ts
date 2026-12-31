// "And in 2024?", "and to Anna?" keep the question before them (src/core/followup.ts), a search with a time counts that time
// (searched.ts), the next trip and the steps of a trip (future.ts, ontrip.ts), and the nearest dates of the year (coming.ts). Everybody
// here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { goesOnFrom } from '../src/core/followup.ts';
import { each, irene, ireneTalks } from './small.ts';

const talk = (pairs: [string, string | RegExp][]) => each(ireneTalks(), pairs);

test('a time or a person after "and" keeps the question before', async () => {
  await talk([
    ['how many messages to leo in 2025', 'In 2025 Leo Hart and I wrote 160 messages to each other.'],
    ['and in 2024?', 'In 2024 Leo Hart and I wrote 173 messages to each other.'],
    ['and to anna', 'In 2024 Anna Berg and I wrote 187 messages to each other.'],
    ['and in march?', 'In March 2024 Anna Berg and I wrote 13 messages to each other.'],
  ]);
  await talk([['How many books did I read in 2023?', 'In 2023 I read Pachinko.'], ['And in 2024?', 'In 2024 I read Tomorrow and Tomorrow and Tomorrow.']]);
  await talk([['How did I sleep in 2024?', /^In 2024 I slept 7 h 7 min/u], ['What about 2025?', /^In 2025 I slept 7 h 18 min/u]]);
  await talk([['What music did I listen to in 2024?', /^In 2024 I listened most to/u], ['and in 2025?', /^In 2025 I listened most to/u]]);
  await talk([['How many steps in Tokyo?', /190,132 steps/u], ['and in Krakow?', /60,495 steps/u]]);
  await talk([['When did I meet Leo?', /Met Leo/u], ['And Anna?', /when I met Anna/u]]);
  await talk([['Сколько сообщений Лео в 2025?', /160 сообщений/u], ['а в 2024?', /^В 2024 году мы с Leo Hart .*173 сообщения/u], ['а Ане?', /^В 2024 году мы с Anna Berg .*187 сообщений/u]]);
  await talk([['Сколько шагов в апреле 2025?', /^В апреле 2025 .*9 514/u], ['а в мае?', /^В мае 2025 .*6 769/u]]);
});

test('what is put into the question before, and what is a question of its own', () => {
  const about = (text: string) => ({ place: /tokyo/iu.test(text) ? 'tokyo' : /lisbon/iu.test(text) ? 'lisbon' : null, person: /\bleo\b/iu.test(text) && /\banna\b/iu.test(text) ? null : /\bleo\b/iu.test(text) ? 'Leo Hart' : /\banna\b/iu.test(text) ? 'Anna Berg' : null });
  const from = (question: string, before: string) => goesOnFrom(question, before, '2027-01-05', about);
  assert.equal(from('and in 2025?', 'How many messages since 2024?'), 'How many messages in 2025?');
  assert.equal(from('What about last year?', 'How many books in 2023?'), 'How many books last year?');
  assert.equal(from('and to Anna?', 'How many messages from Leo in 2025?'), 'How many messages to Anna in 2025?');
  assert.equal(from('and to Anna in 2024?', 'How many messages to Leo in 2025?'), 'How many messages to Anna in 2024?');
  assert.equal(from('and in Lisbon?', 'How many photos in Tokyo?'), 'How many photos in Lisbon?');
  assert.equal(from('and in 2024?', 'How many books did I read?'), 'How many books did I read in 2024?');
  for (const [question, before] of [
    ['and what did I read in 2024?', 'What did I do in 2023?'], ['and then?', 'What did I do in 2023?'], ['and you?', 'What did I do in 2023?'], ['and Anna?', 'What did I do in 2023?'],
    ['in 2024', 'What did I do in 2023?'], ['and in 2024?', 'Who is Anna?'], ['and in 2024?', 'What did I read from 2021 to 2023?'], ['and in 2024?', 'Is 2023 or 2022 my best year?'],
    ['and from Anna?', 'Did I write to Leo in 2025?'], ['and Anna?', 'When did Leo die?'], ['and Anna?', 'I miss Leo'], ['and Anna?', 'Leo'], ['а в 2024?', 'What did I read in 2023?'],
  ]) assert.equal(from(question, before), null, `${before} ${question}`);
});

test('a search asked with a time is looked for in that time, and the first one ever is the first one ever', async () => {
  await each(irene(), [
    ['How many times did I search for the cello in 2024?', '6 times, first in July 2024 and last in December 2024.'],
    ['How many times did I search for the cello?', '18 times, first in July 2024 and last in May 2026.'],
    ['how many times have i searched for the cello since 2025', '12 times, first in February 2025 and last in May 2026.'],
    ['Did I search for the cello for the first time in 2024?', 'I searched for “cello leise üben” in July 2024.'],
    ['When did I search for the cello in 2025?', 'I searched for “easy cello pieces” in February 2025.'],
    ['Did I search for the cello in 2023?', '? No search of mine from 2023 has these words.'],
    ['Сколько раз я искала cello в 2024?', '6 раз: первый в июле 2024 года, последний в декабре 2024 года.'],
    ['Искала ли я cello в 2023 году?', '? В 2023 году таких слов в моих запросах нет.'],
    ['Искала ли я cello впервые в 2024 году?', 'Запрос «cello leise üben» был в июле 2024 года.'],
  ]);
});

test('the next trip: that none is written down, and never an old line with "next" in it', async () => {
  const none = 'No trip is written down yet. I took a trip in 6 of the last 8 years, the latest to Kraków in May 2026.';
  await each(irene(), [
    ['what is my next trip', none], ['When is my next trip?', none], ['next trip', none], ['Where am I going next?', none], ['How many trips are planned?', none],
    ['Какая у меня следующая поездка?', /^Поездка пока не записана\. /u], ['когда следующая поездка', /^Поездка пока не записана\. /u], ['Куда я еду дальше?', /^Поездка пока не записана\. /u],
    ['When is the next holiday?', /^Valentine’s Day: February 14, 2027/u],
    ['What did I do on my last trip?', /^My last trip was to Kraków/u],
  ]);
});

test('steps and sleep in a place are those of the days of that trip, not of all my years', async () => {
  await each(irene(), [
    ['how many steps in tokyo', 'My trip to Tokyo and Kyoto: from Apr 5 to 18, 2025 I walked 190,132 steps, 13,580 a day on average.'],
    ['how much did i walk in japan', 'My trip to Tokyo and Kyoto: from Apr 5 to 18, 2025 I walked 190,132 steps, 13,580 a day on average.'],
    ['How did I sleep in Japan?', 'My trip to Tokyo and Kyoto: from Apr 5 to 18, 2025 I slept 7 h 7 min a night on average.'],
    ['how many steps on my last trip', /^My trip to Kraków: from May 14 to 18, 2026 I walked 60,495 steps/u],
    ['How many steps did I take in Lisbon?', /^\? My step counts here start on Jan 1, 2024/u],
    ['how many steps in paris', '? Nothing here says so.'],
    ['сколько шагов в токио', 'Поездка: Токио и Киото. 5–18 апреля 2025: 190 132 шага, в среднем 13 580 в день.'],
    ['Сколько я спал в Токио?', 'Поездка: Токио и Киото. 5–18 апреля 2025 я спал в среднем 7 ч 7 мин за ночь.'],
    ['Как я спала в Кракове?', /^Поездка: Краков\. 14–18 мая 2026 я спала в среднем 7 ч 20 мин/u],
    // no trip is asked for
    ['How many steps did I walk in April 2025?', 'In April 2025 I walked 9,514 steps a day on average.'],
    ['How long did I stay in Tokyo?', /^I was in Tokyo for 14 days/u],
    ['How many photos in Tokyo?', /^I took 26 photos in Tokyo/u],
  ]);
});

test('the rest of this year begins with its nearest dates', async () => {
  await each(irene(), [
    ['What is coming up this year?', /^I already know 12 dates in the rest of 2027\. On March 9 .*Pixel.*Anna’?'?s birthday is on March 13\. .*met Leo.*moved in with Leo.*Mom.*Grandpa.*And 6 more dates\.$/u],
    ['What dates are ahead this year?', /^On March 9 .*Anna’?'?s birthday is on March 13\./u],
    ["What's coming in the next few months?", /^On March 9 .*since Japan\.$/u],
    ['What is coming up in 2028?', /^I already know 10 dates in my 2028\. On March 9 .*And 6 more dates\.$/u],
    ['Что впереди в этом году?', /9 марта .*13 марта/u],
  ]);
});
