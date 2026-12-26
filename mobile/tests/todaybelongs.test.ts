// Today belongs to this week, this month and this year (src/core/future.ts), a weekday with "next" is the coming one (theday.ts),
// birthdays that were, and whether it is one today (hadbirthday.ts), a birthday known from "Grandpa turned 90" (lead.ts), days until
// somebody turns 94 (withthem.ts), and since when I have something (since.ts). Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, irene, say, small } from './small.ts';

const lines = async (ask: ReturnType<typeof irene>, question: string): Promise<string[]> => {
  const reply = await ask(question);
  return reply.kind === 'answer' ? reply.lines.map(({ text }) => text) : [`(${reply.kind})`];
};

test('what I wrote down for today is there when I ask about this week, this month and this year', async () => {
  const one = small({ notes: [['2027-01-20', 'Dinner with Sofia']], today: '2027-01-20' });
  await each(one, [
    ['what is on this week', 'This is what I wrote down for this week.'],
    ['What are my plans this week?', 'This is what I wrote down for this week.'],
    ['what is on this month', 'This is what I wrote down for January 2027.'],
    ['Что у меня на этой неделе?', 'Вот что записано на эту неделю.'],
    ['какие планы на этот месяц', 'Вот что записано на январь 2027.'],
    ['What is on next week?', /^\? I haven't written anything down for next week\./u],
  ]);
  const two = small({ notes: [['2027-01-20', 'Dinner with Sofia'], ['2027-01-23', 'Theater'], ['2027-01-19', 'Bought new shoes']], today: '2027-01-20' });
  for (const question of ['what is on this week', 'Any plans for this month?', 'What are my plans for this year?', 'что запланировано на этой неделе', 'планы на неделю']) assert.deepEqual(await lines(two, question), ['Dinner with Sofia', 'Theater'], question);
  // a note from today that hurts isn't put in a list of plans, and a visit that is over is no trip to come
  const hard = small({ notes: [['2027-01-20', 'I hate myself'], ['2027-01-23', 'Theater']], today: '2027-01-20' });
  assert.deepEqual(await lines(hard, 'what is on this week'), ['Theater']);
  await each(small({ notes: [['2027-01-20', 'Visited the museum']], today: '2027-01-20' }), [['Will I travel this year?', /No trip is written down/u]]);
});

test('next Tuesday, on Saturday and "am I free" mean the coming one, with its date; last Tuesday looks back', async () => {
  const ask = small({ notes: [['2027-01-09', 'Concert in the evening'], ['2027-01-12', 'Dentist'], ['2027-01-14', 'Library']], today: '2027-01-05' }); // a Tuesday
  await each(ask, [
    ...["what's next tuesday", 'Next Tuesday', 'on Tuesday', 'What is on Tuesday?', 'Am I free next Tuesday?', 'free on tuesday?', "what's on tuesday next week"].map((q): [string, string] => [q, 'This is what I wrote down for Jan 12, 2027.']),
    ...['what about saturday', 'is anything on Saturday', 'am I free on Saturday?', "what's happening next saturday"].map((q): [string, string] => [q, 'This is what I wrote down for Jan 9, 2027.']),
    ...['что в следующий вторник', 'в следующий вторник', 'я занята во вторник?', 'что во вторник на следующей неделе'].map((q): [string, string] => [q, 'Вот что записано на 12 января 2027.']),
    ...['что в следующую субботу', 'в субботу', 'свободна ли я в субботу', 'свободен ли я в субботу?', 'какие планы на субботу', 'что я делаю в субботу', 'что у меня в субботу', 'а в субботу?', 'что планирую на субботу'].map((q): [string, string] => [q, 'Вот что записано на 9 января 2027.']),
    ["what's next friday", /^\? I haven't written anything down for Jan 8, 2027\./u],
    ['что в следующую пятницу', /^\? На 8 января 2027 пока ничего не записано\./u],
    ["What's on Saturday and Sunday?", 'This is what I wrote down for this weekend.'], ['что в субботу и воскресенье', /^Вот что записано на выходные/u],
    ["What's on Saturday next week?", /^\? I haven't written anything down for Jan 16, 2027\./u], ['что в следующее воскресенье', /^\? На 10 января 2027/u], ['что на следующей неделе в воскресенье', /^\? На 17 января 2027/u],
    ['What day is next Tuesday?', 'Jan 12, 2027 is a Tuesday.'],
  ]);
  assert.deepEqual(await lines(ask, 'какие планы на субботу'), ['Concert in the evening']);
  // what is over
  await each(irene(), [
    ['What did I do last Tuesday?', /Dec 29, 2026/u], ['last tuesday', /Dec 29, 2026/u], ['What did I do on Saturday?', /Jan 2, 2027/u], ['What happened on Saturday?', /Jan 2, 2027/u],
    ['в прошлый вторник', /29 декабря 2026/u], ['что было в прошлый вторник', /29 декабря 2026/u], ['что я делала во вторник', /29 декабря 2026/u], ['где я была в субботу', /2 января 2027/u],
    ['What did I do last week on Tuesday?', /Dec 29, 2026/u], ['Is Selfkeeper free?', /^Selfkeeper is free/u],
    // a weekday inside a longer time is no question of its own
    ['What did I do since Monday?', /^\? Nothing here is from Jan 4 to 5, 2027 yet/u], ['Что я делала со среды?', /^\? За 30 декабря 2026 – 5 января 2027/u], ['Как я спала в ночь на субботу?', /^(?!.*9 января)/u],
    ['What did I do on Saturday and Sunday?', /^(?!.*Jan (?:9|10),)/u], ['Что было в субботу и воскресенье?', /^(?!.*(?:9|10) января)/u], ['What did I do the week before Friday?', /^(?!.*Jan 8)/u],
    ['How are my Saturdays?', /^(?!.*wrote down)/u],
  ]);
});

test('"what about Saturday?" looks back or ahead as the question before it did', async () => {
  const talk = irene();
  for (const [before, question, says] of [
    ['What did I do on Friday?', 'what about Saturday?', /Jan 2, 2027/u], ['What did I do yesterday?', 'and on Saturday?', /Jan 2, 2027/u], ['What did I do on Friday?', 'what about next Saturday?', /Jan 9, 2027/u],
    ['How many steps did I walk on Friday?', 'and Saturday?', /^\? My step counts .* from Jan 2, 2027/u], ["What's on Friday?", 'and Saturday?', /Jan 9, 2027/u], ['Am I free on Friday?', 'and Saturday?', /Jan 9, 2027/u],
    ['What did I do on Friday and Saturday?', 'and Sunday?', /Jan 3, 2027/u], ['Who is Leo?', 'what about Saturday?', /Jan 9, 2027/u],
    ['Что я делала в пятницу?', 'а в субботу?', /2 января 2027/u], ['Что я делала вчера?', 'а во вторник', /29 декабря 2026/u], ['Как я спала в пятницу?', 'а в субботу?', /^\? Мой сон .* за 2 января 2027/u],
    ['Свободна ли я в пятницу?', 'а в субботу?', /9 января 2027/u], ['Какие у меня планы на сегодня?', 'а на субботу?', /9 января 2027/u], ['Что было в пятницу и субботу?', 'а в воскресенье?', /3 января 2027/u],
  ] as [string, string, RegExp][]) assert.match(say(await talk(question, before)).replace(/[\u00a0\u202f]/gu, ' '), says, `${before} ${question}`);
});

test('whose birthday is in a month, also when the line says only "turned 90"', async () => {
  const june = "The birthday in June is Grandpa's on June 18.";
  await each(irene(), [
    ['Who has a birthday in June?', june], ['What birthdays are in June?', june], ['birthdays in june', june], ['Who was born in June?', june],
    ['Who has a birthday in May?', "The birthday in May is Mom's on May 9."],
    ['Who has a birthday in August?', /^No birthday comes up in August\./u],
    ['У кого день рождения в июне?', 'День рождения в июне: у дедушки 18 июня.'],
    ['Who came to my birthday in June?', /^(?!The birthday in)/u],
  ]);
});

test('which birthdays were this year or another', async () => {
  const all = 'All birthdays of 2027 are over: Anna’s (March 13), Mom’s (May 9) and Grandpa’s (June 18).';
  await each(irene({}, '2027-09-01'), [
    ['Which birthdays were this year?', all], ['Whose birthdays were this year?', all], ['Who had a birthday this year?', all], ['which birthdays have there been in 2027', all],
    ['Which birthdays were last year?', 'Birthdays in 2026: Anna’s (March 13), Mom’s (May 9) and Grandpa’s (June 18).'],
    ['Какие дни рождения были в этом году?', 'Все дни рождения 2027 года уже прошли: Anna (13 марта), мама (9 мая) и дедушка (18 июня).'],
    ['У кого был день рождения в этом году?', /^Все дни рождения 2027 года уже прошли/u],
  ]);
  await each(irene({}, '2027-04-20'), [
    ['Which birthdays were this year?', 'Birthdays so far in 2027: Anna’s (March 13).'],
    ['Какие дни рождения были в этом году?', 'Дни рождения в 2027 году, которые уже прошли: Anna (13 марта).'],
    ['Which birthdays are this year?', /^(?!Birthdays so far)/u],
  ]);
  await each(irene(), [
    ['Which birthdays were this year?', "No birthday of 2027 is over yet. Anna's birthday is on March 13."],
    ['Who was at my birthday party this year?', /^(?!No birthday of|Birthdays)/u], ['What did I do on my birthday last year?', /^(?!Birthdays in)/u],
  ]);
});

test('whether it is somebody’s birthday today', async () => {
  await each(irene({}, '2027-03-13'), [
    ["Is it Anna's birthday today?", 'Yes, Anna’s birthday is today, March 13.'], ['is today annas birthday', 'Yes, Anna’s birthday is today, March 13.'],
    ['Сегодня день рождения Ани?', 'Да. Anna: день рождения сегодня, 13 марта.'], ['у ани сегодня день рождения?', 'Да. Anna: день рождения сегодня, 13 марта.'],
    ["Is it Leo's birthday today?", "? Leo's birthday isn't in my data."],
  ]);
  await each(irene({}, '2027-03-12'), [["Is it Anna's birthday tomorrow?", 'Yes, Anna’s birthday is tomorrow, March 13.'], ['Завтра день рождения Ани?', 'Да. Anna: день рождения завтра, 13 марта.']]);
  await each(irene(), [
    ["Is it Anna's birthday today?", 'No, Anna’s birthday is on March 13.'], ['Сегодня день рождения мамы?', 'Нет. Мама: день рождения 9 мая.'],
    ['Is it my birthday today?', /^\? My own birthday isn’t in my data\./u],
    ['Whose birthday is it today?', "No birthday is written down here for today. Anna's birthday is on March 13. Mom's birthday is on May 9."],
    ['кого сегодня поздравить', /^На сегодня дней рождения здесь не записано\. 13 марта/u],
  ]);
});

test('until somebody turns 94, and since when I have the cello', async () => {
  await each(irene(), [
    ['How many weeks until Grandpa turns 94?', '23 weeks and 3 days until Friday, June 18, 2027.'], ['how many days until grandpa turns 94', '164 days until Friday, June 18, 2027.'],
    ['How long until Grandpa is 95?', '530 days until Sunday, June 18, 2028.'], ['через сколько дней дедушке исполнится 94', 'Осталось: 164 дня, до 18 июня 2027 года.'],
    ['How many days until Grandpa turns 90?', '? I have no date ahead for it here.'], ['How many days until Mom turns 70?', '? I have no date ahead for it here.'],
    ['how many months between pixel and the cello', '4 months, from March 9, 2024 to July 14, 2024.'], ['сколько месяцев между Pixel и cello', '4 месяца, с 9 марта 2024 по 14 июля 2024.'],
    ['How long since I got the cello?', /since July 14, 2024\.$/u], ['How long have I had the cello?', /since July 14, 2024\.$/u], // rented is not bought
    ['How many months since I bought the cello?', '? Nothing here says so.'], ['How long have I owned the cello?', '? Nothing here says so.'], ['How long have I had Pixel?', /since March 9, 2024\.$/u],
    ['what is my next trip', /6 of the last 8 years/u], ['Куда я поеду?', /Из последних 8 лет поездки были в 6/u],
  ]);
  await each(irene({}, '2027-10-05'), [['what is my next trip', /6 of the last 9 years/u]]);
});
