// What a second look at Ask found (src/core/since.ts, theday.ts, occasions.ts, mypages.ts, birthdays.ts): days between two trips, how old
// I was when something happened, a plan on its own day, the coming Saturday, birthdays that are over. Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey } from '../src/core/mine.ts';
import { each, irene, ireneWithPages, none, say, small } from './small.ts';

test('the days between two things: each end by its own words, the earlier one first', async () => {
  await each(irene(), [
    ['How many days between Lisbon and Japan?', '1,003 days, from July 7, 2022 to April 5, 2025.'],
    ['How many days between Japan and Lisbon?', '1,003 days, from July 7, 2022 to April 5, 2025.'],
    ['how many days from istanbul to japan', '683 days, from May 23, 2023 to April 5, 2025.'],
    ['How many weeks between Krakow and Lisbon?', '201 weeks, from July 7, 2022 to May 14, 2026.'],
    ['How many days between meeting Leo and moving in?', '383 days, from March 14, 2021 to April 1, 2022.'],
    ['How many days between meeting Leo and Japan?', '1,483 days, from March 14, 2021 to April 5, 2025.'],
    ['Сколько дней между Лиссабоном и Японией?', '1 003 дня, с 7 июля 2022 по 5 апреля 2025.'],
    ['Сколько дней прошло между Стамбулом и Японией?', '683 дня, с 23 мая 2023 по 5 апреля 2025.'],
    ['Сколько времени прошло между Лиссабоном и Стамбулом?', 'Десять месяцев, с 7 июля 2022 по 19 мая 2023.'],
    // one of the two isn't understood, or both are the same trip
    ['How many days between Japan and Tokyo?', '? I can’t count that yet.'],
    ['How many days between Anna’s birthday and Leo’s?', '? I can’t count that yet.'],
    ['Сколько дней между днём рождения Анны и Лео?', '? Это я пока не могу посчитать.'],
  ]);
  await none(irene(), ['How many days between Lisbon and the marathon?', 'how many days between Lisbon and Anna', 'Сколько дней между Лиссабоном и марафоном?', 'How long between breakfast and lunch?'], /\b0 days|Zero|^0 |\d days, from/u);
});

test('days since a birthday are counted from the last one, and a move by the town it names', async () => {
  await each(irene(), [
    ['How many days since Anna’s birthday?', '298 days, since March 13, 2026.'],
    ['How many days since my first trip to Krakow?', /since October 14, 2019\.$/u],
    ['How many days since Krakow?', /since May 18, 2026\.$/u],
    ['How long since I moved to Berlin?', /^At least .*my data begins in January 2019\.$/u],
    ['How many days since I moved?', /since April 1, 2022\.$/u],
  ]);
});

test('how old I was when something happened: from the day it happened, and never from a line about somebody else', async () => {
  const born = irene({ [mineKey.about('born')]: 'I was born in 1997.' });
  await each(born, [
    ['How old was I when I met Leo?', /^I turned 24 in 2021\. .*Met Leo/u],
    ['How old was I when I met Anna?', '? Nothing here says when I met Anna. Our first message here is from January 7, 2019.'],
    ['how old was i when i met nina', '? Nothing here says when I met Nina. Our first message here is from April 7, 2019.'],
    ['How old was I when I got Pixel?', /^I turned 27 in 2024\. .*Adopted Pixel the cat/u],
    ['how old was i when i got the cat', /^I turned 27 in 2024\. .*Adopted Pixel the cat/u],
    ['How old was I when I got the cello?', /^I turned 27 in 2024\. .*I rented a cello/u],
    ['How old was I when I adopted Pixel?', /^I turned 27 in 2024\. .*Adopted Pixel the cat/u],
    ['How old was I when I moved in with Leo?', /^I turned 25 in 2022\. /u],
    ['How old was I when I went to Japan?', /^I turned 28 in 2025\. /u],
    ['How old was I when I first went to Krakow?', /^I turned 22 in 2019\. /u],
    ['How old was I when I started at Studio Kran?', /^I turned 23 in 2020\. /u],
    ['How old was I when Grandpa turned 90?', /^I turned 26 in 2023\. /u],
    ['How old was I in 2021?', 'I was born in 1997. I turned 24 in 2021.'],
    ['Сколько мне было лет, когда я познакомилась с Лео?', /^В 2021 году мне исполнилось 24 года\. /u],
    ['Сколько мне было лет, когда я познакомилась с Анной?', '? О знакомстве здесь ничего не записано. Первое сообщение: 7 января 2019.'],
    ['Сколько мне было, когда я завела Пикселя?', /^В 2024 году мне исполнилось 27 лет\. /u],
    ['Сколько мне было лет, когда я ездила в Японию?', /^В 2025 году мне исполнилось 28 лет\. /u],
  ]);
  // nothing here says it: no age
  await none(born, ['How old was I when I bought the cello?', 'How old was I when I started the cello?', 'how old was i when i got a dog', 'How old was I when I moved to Berlin?', 'How old was I when I bought the flat?', 'how old was i when i got married', 'How old was I when I ran a marathon?', 'Сколько мне было, когда я купила виолончель?', 'Сколько мне было лет, когда я вышла замуж?'], /I turned|исполнилось/u);
});

test('my plans for today are named on their day, also when the note was kept today', async () => {
  const ask = small({ today: '2027-01-20', notes: [['2027-01-20', 'Dinner with Sofia'], ['2027-01-23', 'Theater']] });
  for (const one of ['What are my plans for today?', 'plans today', 'am i busy today', 'What should I do today?', 'Do I have plans tonight?', 'Какие у меня планы на сегодня?', 'Я сегодня занята?', 'занята ли я сегодня?']) {
    const reply = await ask(one);
    assert.ok(reply.kind === 'answer' && reply.lines.some(({ text }) => text === 'Dinner with Sofia'), `${one}: ${say(reply)}`);
    assert.ok(!reply.lines.some(({ text }) => text === 'Theater'), one);
  }
  await each(ask, [
    ['How many days until dinner with Sofia?', 'It is planned for today: “Dinner with Sofia”.'],
    ['How many days until the theater?', /^3 days until Saturday, January 23, 2027: “Theater”\.$/u],
    ['How many weeks until the theater?', /^3 days until /u],
  ]);
  await each(small({ today: '2027-01-20', notes: [['2027-01-23', 'Theater']] }), [['What are my plans for today?', '? I haven\'t written anything down for today.']]);
});

test('"What is on Saturday?" is the coming one, with an apostrophe or without, and "was" is the last one', async () => {
  const ask = small({ today: '2027-01-20', notes: [['2027-01-16', 'Long walk'], ['2027-01-23', 'Theater'], ['2027-01-22', 'Dentist']] });
  for (const one of ['What is on Saturday?', 'What’s on Saturday?', 'whats on saturday', 'What is happening on Saturday?', 'what is planned on saturday', 'where am i going on saturday', 'что в субботу', 'что в эту субботу?', 'куда я иду в субботу', 'что у нас в субботу', 'что будет в субботу']) {
    const reply = await ask(one);
    assert.ok(reply.kind === 'answer' && reply.lines.some(({ text }) => text === 'Theater'), `${one}: ${say(reply)}`);
  }
  for (const one of ['что в пятницу', 'What is on Friday?']) {
    const reply = await ask(one);
    assert.ok(reply.kind === 'answer' && reply.lines.some(({ text }) => text === 'Dentist'), `${one}: ${say(reply)}`);
  }
  for (const one of ['What did I do on Saturday?', 'What happened on Saturday?', 'что было в субботу', 'что я делала в субботу']) assert.match(say(await ask(one)), /Long walk/u, one);
  for (const one of ['where did i go on saturday', 'куда я ходила в субботу']) assert.doesNotMatch(say(await ask(one)), /Theater|23/u, one);
});

test('birthdays of this year that are over are named as over', async () => {
  const over = 'All birthdays of 2027 are over: Anna’s (March 13), Mom’s (May 9) and Grandpa’s (June 18).';
  await each(irene({}, '2027-06-20'), [
    ['What birthdays are this year?', over], ['Whose birthdays are this year?', over], ['any birthdays left this year?', over], ['birthdays this year', over],
    ['Какие дни рождения в этом году?', 'Все дни рождения 2027 года уже прошли: Anna (13 марта), мама (9 мая) и дедушка (18 июня).'],
  ]);
  await each(irene({}, '2026-12-31'), [['What birthdays are this year?', /^All birthdays of 2026 are over: /u]]);
  await each(irene({}, '2027-05-20'), [['What birthdays are this year?', /^Still to come in 2027: Grandpa turns 94 on June 18\.$/u]]);
  await each(irene({}, '2027-01-20'), [['What birthdays are this year?', /^Anna's birthday is on March 13\. /u]]);
  await each(small({ today: '2027-06-20' }), [['What birthdays are this year?', /^\? No birthday is written down here for 2027\./u]]);
  // someone kept out of Today isn't named by this either
  assert.doesNotMatch(say(await irene({ [mineKey.personGone('Grandpa')]: 'yes' }, '2027-06-20')('What birthdays are this year?')), /Grandpa/u);
});

test('weeks and months until a day end on the same day as the days do', async () => {
  await each(irene({}, '2027-01-20'), [
    ['How many days until Mom’s birthday?', '109 days until Mom\'s birthday, Sunday, May 9, 2027.'],
    ['How many weeks until Mom’s birthday?', '15 weeks and 4 days until Mom\'s birthday, Sunday, May 9, 2027.'],
    ['How many months until Mom’s birthday?', '3 months and 19 days until Mom\'s birthday, Sunday, May 9, 2027.'],
    ['how many weeks until christmas', /^48 weeks and 3 days until Christmas, Saturday, December 25, 2027\.$/u],
    ['How many weeks until June 18?', /^21 weeks and 2 days until Friday, June 18, 2027\.$/u],
    ['How many months until 2028?', /^11 months and 12 days until Saturday, January 1, 2028\.$/u],
    ['Сколько недель до дня рождения мамы?', /^Осталось 15 недель и 4 дня\. /u],
    ['Сколько месяцев до Рождества?', /^Осталось 11 месяцев и 18 дней\. /u],
    ['Через сколько недель др мамы', /^Осталось 15 недель и 4 дня\. /u],
  ]);
  await each(irene({}, '2027-05-02'), [['How many weeks until Mom’s birthday?', /^1 week until /u], ['Сколько недель до дня рождения мамы?', /^Осталось: 1 неделя\. /u]]);
  await each(irene({}, '2027-05-05'), [['How many weeks until Mom’s birthday?', /^4 days until /u]]);
});

test('what I dread: the one that opened today comes first, and the closed ones after it', async () => {
  await each(ireneWithPages(), [
    ['What am I dreading?', 'One is open again. One more is closed until January 14.'],
    ['Чего я боюсь?', 'Одно открылось. Ещё одно закрыто до 14 января.'],
  ]);
});

test('a Russian calendar says whose birthday it is in the genitive, and both questions know it', async () => {
  const ask = small({ people: ['Катя Орлова', 'Оля', 'Мама'], calendar: [['2026-03-10', 'День рождения Кати'], ['2026-03-20', 'День рождения мамы'], ['2026-03-25', 'др Оли'], ['2026-05-02', 'ДР Антона']] });
  await each(ask, [
    ['когда день рождения кати', 'Катя Орлова: день рождения 10 марта, это из моего календаря.'],
    ['когда день рождения мамы', 'У мамы день рождения 20 марта, это из моего календаря.'],
    ['когда др оли', 'Оля: день рождения 25 марта, это из моего календаря.'],
    ['Когда день рождения Антона?', 'Антон: день рождения 2 мая, это из моего календаря.'],
    ['когда у антона др', 'Антон: день рождения 2 мая, это из моего календаря.'],
    ['у кого скоро день рождения', 'Ближайшие дни рождения: Катя 10 марта, мама 20 марта и Оля 25 марта.'],
    ['Сколько дней до дня рождения Кати?', 'Осталось 64 дня. День рождения (Катя): 10 марта 2027 года, среда.'],
  ]);
  await none(ask, ['Когда день рождения Иры?', 'Когда день рождения Светы?'], /\d/u);
});
