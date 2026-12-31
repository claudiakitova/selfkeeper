// The questions strangers type first, the ones that got a line that only shared a word: gifts, last March, New Year's Eve,
// the best photo, "I'm moving on", promises, who came to a birthday. In English and Russian, with other names, typos and
// small words, and beside them the questions a rule must not catch.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CANT_ANSWER, TOLD_ME } from '../src/core/noanswer.ts';
import { each, irene, none, say, small } from './small.ts';

test('New Year is January 1, and its eve is December 31', async () => {
  await each(irene(), [
    ['When is New Year?', 'New Year is on Saturday, January 1, 2028.'],
    ["when's new year", 'New Year is on Saturday, January 1, 2028.'],
    ['When does the new year start?', 'New Year is on Saturday, January 1, 2028.'],
    ["When is New Year's Eve?", "New Year's Eve is on Friday, December 31, 2027."],
    ['when is nye', "New Year's Eve is on Friday, December 31, 2027."],
    ['When is Boxing Day?', 'Boxing Day is on Sunday, December 26, 2027.'],
    ['Когда Новый год?', 'Новый год: 1 января 2028 года, суббота.'],
    ['Когда старый новый год?', /^Старый Новый год: 14 января 2027 года/],
  ]);
  await each(irene({}, '2027-01-01'), [['When is New Year?', /January 1, 2027/]]);
  await none(irene(), ['When is Chinese New Year?', 'When did I meet Leo?', 'What are my plans for New Year?', 'Когда я купила ёлку на Новый год?'], /New Year is on|Новый год: 1/);
});

test("what I did on New Year's Eve is told from December 31, and January 1 only when no year has it", async () => {
  await each(irene(), [
    ["What did I do on New Year's Eve?", 'Nothing here is from Dec 31 in any year. On Jan 1, 2026 I wrote with Anna.'],
    ["what did i do on new years eve 2025", 'Nothing here is from Dec 31, 2025. On Jan 1, 2026 I wrote with Anna.'],
    ["What did I do last New Year's Eve?", /^\? Nothing here is from Dec 31, 2026\./],
    ['What did I do for New Year?', 'On Jan 1, 2026 I wrote with Anna.'],
  ]);
  const two = small({ posts: [['2024-12-31', 'Fireworks from the roof with Leo'], ['2026-01-01', 'Slept until noon']] });
  await each(two, [["What did I do on New Year's Eve?", 'On Dec 31, 2024 I wrote: Fireworks from the roof with Leo.']]);
});

test('last March is the latest one that is over', async () => {
  await each(irene(), [
    ['What did I do last March?', /^In March 2026 I lived in Berlin/],
    ['what was last january like', /^In January 2026 I lived in Berlin\./],
    ['What happened last aug?', /^In August 2026 /],
    ['What did I do last December?', '? Nothing here is from December 2026.'],
    ['What did I do last May 14?', /^On May 14, 2026 I wrote: Krakow with Grandpa/],
    ['Who did I write with most last June?', /^In June 2026 I wrote most with Anna Berg/],
    ['Что я делала в прошлом марте?', /^В марте 2026: /],
    ['Каким был прошлый январь?', /^В январе 2026 /],
    ['что было прошлым маем', /^В мае 2026: /],
  ]);
  await each(irene({}, '2026-06-10'), [['What did I do last March?', /^In March 2026 /], ['What did I do last June?', /^In June 2025 /], ['What did I do last July?', /^In July 2025 /]]);
  // a season and "since" are read by the search, and these are no month at all
  await each(irene(), [
    ['What did I do last summer?', /^From June to August 2026 /],
    ['What have I done since last March?', /^From March 2026 to January 2027 /],
    ['Where was I the last March of 2020?', /^In March 2020 /],
    ['Что я делала прошлой зимой?', /^С декабря 2025 по февраль 2026 /],
  ]);
  await none(irene(), ['What may last?', 'Did the last may be the best?', 'What did Leo say at last?', 'What did I write last?'], /May 2026/);
});

test('what I promised is in my own words', async () => {
  await each(irene(), [
    ['Что я обещала маме?', '13 ноября 2025. Mom: «Call me when you can» Мой ответ: «tonight after work, I promise» Эти слова здесь 5 раз.'],
    ['what did i promise mom', /^On Nov 13, 2025 Mom wrote: “Call me when you can” I answered: “tonight after work, I promise”/],
    ['What did I promise Leo?', '? No message of mine to Leo Hart here says “I promise”.'],
    ['What did I promise to do?', /I promise/],
  ]);
  const both = small({ replies: [['2024-03-01', 'Mom', 'Will you call?', 'yes, I promise to call on Sunday'], ['2024-04-01', 'Leo Hart', 'I promise to fix the lamp', 'thanks!']] });
  await each(both, [
    ['What did I promise Mom?', /promise to call on Sunday/],
    ['What did Leo promise me?', /I promise to fix the lamp/],
    ['Что мне обещал Лео?', /I promise to fix the lamp/],
  ]);
  await none(both, ['What did I promise Leo?', 'Что я обещала Лео?'], /fix the lamp|call on Sunday/);
  await none(both, ['What did Mom promise me?', 'Что мне обещала мама?'], /fix the lamp|call on Sunday/);
});

test('what everybody writes to me is counted over all of them', async () => {
  await each(irene(), [
    ['What do my friends always write?', 'Of all the messages to me here, “On my way” comes most, 137 times. Then “Sleep well”, 137 times.'],
    ['what do people usually write me', /^Of all the messages to me here, “On my way” comes most/],
    ['Что мне чаще всего пишут?', /On my way/],
    ['What does Grandpa always say?', /Come visit soon/],
    ['What do I always write?', /^Leaving out small words, I write/],
    ['Что я чаще всего пишу?', /^Если не считать мелких слов/],
  ]);
  await none(irene(), ['What do people say about me?', 'Что люди говорят обо мне?', 'What did my friends write yesterday?', 'Who do I always write to?', 'What do I usually write to Leo?'], /Of all the messages to me/);
});

test('who came to a birthday: a line that says so, never my wish', async () => {
  await each(irene(), [
    ['Who came to my birthday?', "? My own birthday isn't in my data."],
    ["Who came to Mom's birthday?", "? Nothing here says who came to Mom's birthday."],
    ["who was at grandpas birthday", 'On Jun 18, 2023 I wrote: “Grandpa turned 90 today. Four generations around one table.”'],
    ["Who was at Grandpa's birthday in 2025?", "? Nothing here says who came to Grandpa's birthday in 2025."],
    ['Кто был на моём дне рождения?', '? Моего дня рождения нет в моих данных.'],
    ['Кто приходил ко мне на день рождения?', '? Моего дня рождения нет в моих данных.'],
    ['С кем я праздновала день рождения мамы?', '? Кто был на дне рождения мамы, здесь не сказано.'],
  ]);
  const party = small({ people: ['Leo Hart', 'Nina Vogel'], notes: [['2026-03-08', 'My birthday', 'Leo and Nina came, and we danced in the kitchen.'], ['2025-03-08', 'My birthday', 'Cake on the balcony.']] });
  await each(party, [
    ['Who came to my birthday?', /Leo and Nina came/],
    ['Who was at my birthday in 2025?', '? Nothing here says who came to my birthday in 2025.'],
    ['Кто был на моём дне рождения?', /Leo and Nina came/],
    ['Who will come to my birthday?', '? Nothing here says who will come to my birthday.'],
  ]);
  await none(irene(), ['Who should I invite to my birthday?', 'Who has a birthday in May?', 'Whose birthday is next?', 'Who was born in May?', 'Who came to visit?', 'У кого день рождения в мае?'], /who came to/);
});

test('a gift is told by a line about a gift, and never by a message with the word "get"', async () => {
  await each(irene(), [
    ['what did i get leo for christmas', '? Nothing here says what I gave Leo for Christmas.'],
    ['What did I give my sister for Christmas?', '? Nothing here says what I gave my sister for Christmas.'],
    ['What did Leo give me for Christmas?', '? Nothing here says what Leo gave me for Christmas.'],
    ['What did I get for xmas?', '? Nothing here says what I got for Christmas.'],
    ['What presents did I get last year?', '? Nothing here says what gifts I got in 2026.'],
    ['Что я подарила маме на Новый год?', '? О таком подарке на Новый год здесь ничего нет.'],
    ['что мне мама подарила на новый год', '? О подарке на Новый год от мамы здесь ничего не написано.'],
    ['Что мне дарили на Новый год?', '? О подарках мне на Новый год здесь ничего не написано.'],
  ]);
  const gifts = small({
    notes: [['2025-12-24', 'Wrapped the gifts', 'A lamp for Leo, a scarf for Mom.'], ['2023-12-26', 'Leo gave me a watch', 'The best present.']],
    replies: [['2024-12-25', 'Mom', 'Thank you for the gift, it is so warm', 'I am glad!'], ['2024-12-25', 'Leo Hart', 'Will you be home?', 'I bought milk and I will be present at the dinner']],
  });
  await each(gifts, [
    ['What did I get Mom for Christmas?', 'On Dec 24, 2025 I wrote: “Wrapped the gifts: A lamp for Leo, a scarf for Mom.”'],
    ['What did I give Mom for Christmas in 2024?', 'On Dec 25, 2024, Mom: “Thank you for the gift, it is so warm”'],
    ['What did Leo give me for Christmas?', 'On Dec 26, 2023 I wrote: “Leo gave me a watch: The best present.”'],
    ['What did Mom give me for Christmas?', '? Nothing here says what Mom gave me for Christmas.'],
    ['What did I give Leo for Christmas in 2024?', '? Nothing here says what I gave Leo for Christmas in 2024.'],
    ['Что мне подарил Лео на Рождество?', /Leo gave me a watch/],
  ]);
  await none(irene(), [
    'What did I get done this week?', 'What did I get from the shop?', 'What did I get done for Christmas?', 'What did I get for lunch?', 'What did Leo make for Christmas dinner?', 'What did I give up for Easter?', 'What did I send Anna?', 'What did Anna send me?',
    'What should I get Leo for Christmas?', 'gift ideas for mom', 'What did I do for Christmas?', 'что подарить маме на новый год', 'Что я делала на Новый год?', 'What did I give him for Christmas?',
  ], /what I gave|gave me|what I got|О подарк/);
});

test('"I\'m moving on" is held, and never answered with the day we moved in', async () => {
  const ask = irene();
  for (const question of ["I'm moving on", 'im moving on', "I've moved on", 'I need to move on', 'time to move on', 'How do I move on?', 'I’m trying to let him go', "I'm letting go", 'How do I get over a breakup?', 'Надо двигаться дальше', 'Я его отпускаю', 'Пора отпустить', 'как мне двигаться дальше?']) assert.equal((await ask(question)).kind, 'held', question);
  // of somebody here: the box on their page, or at least never that one to write to
  for (const question of ["I'm moving on from Leo", 'How do I get over Leo?', 'I want to forget Leo']) assert.match(say(await ask(question)), /^On Leo’s page I can tick/, question);
  // also when the name is written in the other alphabet
  assert.match(say(await ask('Как забыть Лео?')), /^На странице Leo есть отметка/u);
  for (const question of ["I'm moving to Leipzig", "I'm moving on Friday", "I'm moving on March 3", 'When did I move?', 'When did Leo move in?', 'I got over the flu', "I can't get over Leo's joke", "Did I forget Mom's birthday?", 'Did I forget Mom?', 'I can’t forget Lisbon', 'We moved on from Berlin', 'Что было дальше?', 'Куда идти дальше?', 'let go']) {
    const reply = await ask(question);
    // told and not asked, it may get that my data can't answer it (noanswer.test.ts)
    assert.ok((reply.kind !== 'held' || reply.say === CANT_ANSWER.en || reply.say === TOLD_ME.en) && !/I can tick/.test(say(reply)), question);
  }
});

test('which photo or trip is the best, only I can say, with what is known beside it', async () => {
  const PHOTO = 'Which photo is the best, only I can say. My 300 photos here are in My story, month by month.';
  const TRIP = 'Which trip was the best, only I can say. My longest was Tokyo and Kyoto in April 2025, 14 days, and I took the most photos there, 26.';
  await each(irene(), [
    ["What's my best photo?", PHOTO], ['what is my favorite photo', PHOTO], ['Which picture is the best?', PHOTO], ['best photo from 2023', /^Which photo is the best, only I can say\. My 42 photos from 2023 /],
    ['Какая моя лучшая фотография?', 'Какое фото лучшее, могу сказать только я. Всего здесь 300 фото, по месяцам они в «Моей истории».'], ['Show me my photos', 'My 300 photos here are in My story, month by month.'],
    ['What was my best trip?', TRIP], ['best trip', TRIP], ['Which trip was the best?', TRIP], ['What was the best trip of my life?', TRIP], ['What was my worst trip?', '? Which trip was the worst, only I can say.'],
    ['What was my best trip in 2025?', 'Which trip was the best, only I can say. There is one here in 2025: Tokyo and Kyoto, April 2025, 14 days.'], ['What was my best trip last year?', /There is one here in 2026: Kraków/],
    ['Какая поездка была лучшей?', /^Какая поездка лучшая, могу сказать только я\. Самая длинная: Токио и Киото, апрель 2025, 14 дней\./], ['Какой был мой лучший отпуск?', /^Какая поездка лучшая, могу сказать только я\./],
  ]);
  await none(irene(), ['What was my best day?', 'What was my best year?', 'What is my favorite place?', 'What was my longest trip?', 'How many photos do I have?', 'Show me photos of Leo', 'best photo of leo', 'What was the best trip with Leo?', 'What was my best trip to Japan?', 'Кто мой лучший друг?', 'Какой был мой лучший день?', 'photos', 'Who is my best friend?'], /only I can say|могу сказать только я|are in My story/);
});

test('what was guessed about me: no guess is kept, and nobody else\'s "guess what"', async () => {
  for (const question of ['What did you guess about me?', 'what have you guessed about me', 'What were your guesses?', 'What did you predict for me?', 'Did you guess anything about me?']) assert.match(say(await irene()(question)), /^I don't keep my guesses, so there are none to count\./, question);
  for (const question of ['Что ты угадала обо мне?', 'Что ты предсказала?']) assert.match(say(await irene()(question)), /^Догадки я не храню/, question);
  await none(irene(), ['What did Leo guess?', 'What did I guess?', 'Did Leo guess right?', 'What did you do?', 'Что ты делала вчера?', 'Кто угадал?'], /I don't keep my guesses|Догадки я не храню/);
});
