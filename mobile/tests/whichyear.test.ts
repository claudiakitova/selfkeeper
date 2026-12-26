// A month or a season with no year is the last one (core/whichyear.ts), and where I worked at a time (core/workedat.ts).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { withYear } from '../src/core/whichyear.ts';
import { each, irene, none, small, type Made } from './small.ts';

const read = (question: string, today = '2027-01-05', days: string[] = []) => withYear(question, { today, people: [{ name: 'June Marsh' }], mine: {}, found: days.map((day) => ({ day, kind: 'my note', text: '' })) } as never, () => ({ place: false, names: new Set<string>() }));

test('the last one that is over, or the one going on when it has something here', () => {
  assert.equal(read('Where was I in May?'), 'Where was I in May 2026?');
  assert.equal(read('Where was I in January?'), 'Where was I in January 2026?');
  assert.equal(read('Where was I in January?', '2027-01-25', ['2027-01-03']), 'Where was I in January 2027?');
  assert.equal(read('How did I sleep in the winter?'), 'How did I sleep in the winter 2026?'); // December 2025 to February 2026
  assert.equal(read('How did I sleep in the winter?', '2027-01-25', ['2026-12-20']), 'How did I sleep in the winter 2027?');
  assert.equal(read('How was summer?', '2026-07-10', ['2026-07-01']), 'How was summer 2026?');
  assert.equal(read('How was summer?', '2026-05-10'), 'How was summer 2025?');
  assert.equal(read('Где я была в мае?'), 'Где я была в мае 2026?');
  assert.equal(read('как я спала зимой'), 'как я спала зимой 2026');
  assert.equal(read('моё настроение в октябре'), 'моё настроение в октябре 2026');
  assert.equal(read('What did I do from April to June?'), 'What did I do from April to June 2026?');
  assert.equal(read('Что я делала с ноября по февраль?'), 'Что я делала с ноября по февраль 2026?'); // from November 2025
});

test('a question about every year, another time or something else keeps its words', () => {
  for (const question of [
    'When was I in Lisbon in summer?', 'How do I usually sleep in winter?', 'Do I travel in summer?', 'Which birthdays are in May?', "What's coming up in May?", 'What will I do in May?', 'Which year did I move in May?', 'Where was I in May 2023?', 'Where was I in the summer of 2021?',
    'What happened with the canoe in July?', 'I may have been in Berlin', 'Did I sleep better in summer than in winter?', 'What did I do every May?', 'How was June?', 'What did I cook in May?', 'What did I do last May?', 'Where was I before June?', 'What did I do from April to June 2024?', 'How was work in May?',
    'когда я была в Лиссабоне летом', 'как я обычно сплю зимой', 'у кого день рождения в мае', 'что будет в мае', 'что у меня в мае', 'где я была в мае 2023', 'что я делала каждым летом', 'что случилось с каноэ в июле', 'как я спала прошлым летом', 'что я делала до мая',
  ]) assert.equal(read(question), question);
});

test('where I was, how I slept, what I read and searched for', async () => {
  await each(irene(), [
    ['Where was I in May?', 'In May 2026 I went to Kraków (Poland), May 14 to 18, 2026, 5 days.'],
    ['где я была в мае', 'В мае 2026 у меня была поездка: Краков (Польша), 14–18 мая 2026, 5 дней.'],
    ['где я была летом', 'С июня по август 2026 поездок не было, мой дом был в Берлине.'],
    ['How did I sleep in November?', 'In November 2026 I slept 7 h 23 min a night on average.'],
    ['как я спала в ноябре', 'В ноябре 2026 я спала в среднем 7 ч 23 мин за ночь.'],
    ['какое у меня было настроение в октябре', 'В октябре 2026 настроение отмечено 14 дней, в основном «хорошо».'],
    ['сколько шагов я прошла в ноябре', 'В ноябре 2026 в среднем 6 393 шага в день.'],
    ['что я искала в ноябре', /^Мои запросы в ноябре 2026 года/u],
    ['What did I read in August?', 'In August 2026 I read The Housekeeper and the Professor.'],
    ['What did Leo write in May?', /^Leo Hart wrote to me on May \d+, 2026/u],
    ['Что я делала с апреля по июнь?', /^С апреля по июнь 2026 мой дом был в Берлине\. Поездка: Краков \(май\)/u],
    ['Who did I text in May?', /^In May 2026 I wrote with 5 people/u],
  ]);
});

test('with nothing from the last one, that is said first', async () => {
  await each(irene(), [
    ['What did I do in December?', /^Nothing here is from December 2026\. In December 2025 I lived in Berlin/u],
    ['где я была в декабре', 'За декабрь 2026 здесь ничего нет. В декабре 2025 поездок не было, мой дом был в Берлине.'],
    ['What did Sofia write to me in 2019?', /^This phone keeps no words of Sofia’s from 2019\. Sofia Lind wrote to me on Nov 29, 2026/u],
    ['что Лео писал в 2019 году', /^Слов от Leo Hart за 2019 год здесь нет\. Leo Hart, 29 ноября 2026/u],
    ['What did I write to Leo in 2019?', /^This phone keeps no words of mine to Leo from 2019\. I wrote to Leo Hart/u],
    ['What did I do in December 2026?', '? Nothing here is from December 2026.'],
  ]);
});

test('«как прошло лето 2025» is that summer, and winter is the one that ended in the year', async () => {
  await each(irene(), [
    ['как прошло лето 2025', /^С июня по август 2025 (?!.*2026)/u],
    ['как прошла весна 2025 года', /^С марта по май 2025 (?!.*2026)/u],
    ['как прошла осень 2024', /^С сентября по ноябрь 2024 (?!.*2026)/u],
    ['как прошла зима 2025', /^С декабря 2024 по февраль 2025 (?!.*2026)/u],
    ['How was winter 2025?', /^From December 2024 to February 2025 /u],
    ['как прошло лето', /^С июня по август 2026 /u],
    ['How was the summer?', /^From June to August 2026 /u],
    ['как прошло прошлое лето', /^С июня по август 2026 /u],
  ]);
});

test('a time I handle with care is not asked for by a month alone', async () => {
  const care = irene({ 'care:2026-05': 'yes' });
  await none(care, ['What did I do in May?', 'Where was I in May?', 'What did Leo write in May?', 'How was May?', 'How was the spring?', 'где я была в мае', 'что я делала весной'], /May \d+(?: to \d+)?, 2026|мая 2026|In May 2026|В мае 2026|March to May 2026|марта по май 2026/u);
  await each(care, [['How did I sleep in November?', 'In November 2026 I slept 7 h 23 min a night on average.']]);
});

const KRAN = 'In 2022 I worked at Studio Kran as Designer (December 2020 to May 2024).';
test('where I worked at a time', async () => {
  await each(irene(), [
    ['Where did I work in 2022?', KRAN], ['Where was I working in 2022', KRAN], ['what was my job in 2022', KRAN], ['who did i work for in 2022', KRAN], ['where i worked in 2022', KRAN],
    ['Where did I work in 2024?', 'In 2024 I worked at Studio Kran as Designer (until May 2024) and Lumen Studio as Senior Designer (from June 2024).'],
    ['Where did I work in May?', 'In May 2026 I worked at Lumen Studio as Senior Designer (since June 2024).'],
    ['Where did I work in 2018?', '? My first job here began later: Corner Books, March 2019.'],
    ['где я работала в 2022', 'В 2022 году моя работа: Studio Kran, Designer (декабрь 2020 – май 2024).'],
    ['кем я работал в 2024 году', 'В 2024 году моя работа: Studio Kran, Designer (по май 2024); Lumen Studio, Senior Designer (с июня 2024).'],
  ]);
  await none(irene(), ['Where do I work?', 'Where did I work before Lumen?', 'How was work in 2022?', 'Where did Leo work in 2022?', 'Where did I work with Anna?', 'Did I work a lot in 2022?', 'где я работаю', 'где работал Лео в 2022', 'сколько я работала в 2022', 'What did I do in 2022?'], /^In 2022 I worked at|моя работа: Studio Kran, Designer \(/u);
});

test('a gap between two jobs', async () => {
  const work: Made['work'] = [['2015-02', 'Started as Cook at Blue Door'], ['2016-03', 'Left Blue Door'], ['2018-01', 'Started at Green Lamp']];
  await each(small({ work }), [
    ['Where did I work in 2017?', '? No job is written down here in 2017.'],
    ['где я работала в 2017', '? Работы в 2017 году здесь не записано.'],
    ['Where did I work in 2020?', 'In 2020 I worked at Green Lamp (since January 2018).'],
  ]);
});
