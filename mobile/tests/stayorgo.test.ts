// "Will I stay at my job?", "Will I go to Porto?": what there is to say when nobody can know. How long I've been there and stayed before,
// whether I've been to the place, and how often I travel. A plan I wrote down comes first, a job I lost and a time in care get no count.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, ireneWithPages, none, say, small } from './small.ts';

const JOB = 'Nobody can know that yet. I’ve been at Lumen Studio for two years and seven months, since June 3, 2024. Before that I stayed three years and six months at Studio Kran and one year and nine months at Corner Books.';
const NOTHING = '? That hasn’t happened yet. Nothing here can tell.';
const HABIT = 'I took a trip in 6 of the last 8 years, the latest to Kraków in May 2026.';

test('will I stay at my job, asked in many ways', async () => {
  const ask = ireneWithPages();
  const asked = ['Will I stay at my job?', 'will i still work at lumen studio next year', 'Will I still be at my job in a year?', 'How long will I stay at my job?', 'Will I leave my job?', 'Will I quit?', 'Will I quit my job this year?', 'Will I change jobs?', 'Will I get a new job?', 'Will I find a new job in 2027?', 'Am I going to stay at Lumen?', 'When will I change jobs?', 'Will I keep my job?', 'Will I have the same job next year?'];
  await each(ask, asked.map((question) => [question, JOB]));
  const russian = 'Этого пока никто не знает. Я работаю в Lumen Studio два года и семь месяцев, с 3 июня 2024. До этого: в Studio Kran три года и шесть месяцев, в Corner Books один год и девять месяцев.';
  await each(ask, ['Останусь ли я на этой работе?', 'Я останусь на работе?', 'Я уволюсь?', 'Сменю ли я работу?', 'Найду ли я новую работу?', 'Уволюсь ли я в этом году?'].map((question) => [question, russian]));
});

test('no count for being fired, for what is mine to decide, and for other things one stays at or leaves', async () => {
  const ask = ireneWithPages();
  await each(ask, [['Will I lose my job?', NOTHING], ['Will I get fired?', NOTHING], ['Will I be laid off?', NOTHING], ['Should I quit?', '? That one is mine to decide. Nothing here answers it.']]);
  await none(ask, ['Will I quit smoking?', 'Will I leave Leo?', 'Will I stay at home tonight?', 'Will I stay with Leo?', 'Will I change?', 'Will I get a dog?', 'Will I keep my cat?', 'Меня уволят?', 'Я уйду от него?'], /Lumen Studio for|Lumen Studio два/u);
});

test('a job I lost, a new one, one in care and one known only by its year', async () => {
  const work: [string, string][] = [['2019-03', 'Started as Cook at Harbor Kitchen'], ['2021-03', 'Left Harbor Kitchen'], ['2021-04', 'Started as Cook at Mill Bakery']];
  await each(small({ work }), [['Will I stay at my job?', 'Nobody can know that yet. I’ve been at Mill Bakery for five years and nine months, since April 2021. Before that I stayed two years and one month at Harbor Kitchen.']]);
  // the one before is in a time I handle with care
  await each(small({ work, mine: { 'care:2020': 'yes' } }), [['Will I stay at my job?', 'Nobody can know that yet. I’ve been at Mill Bakery for five years and nine months, since April 2021.']]);
  await each(small({ work, notes: [['2026-11-20', 'I lost my job']] }), [['Will I stay at my job?', /^\? /u]]);
  await each(small({ work, notes: [['2026-11-20', 'I got laid off today']] }), [['Will I find a new job?', /^\? /u]]);
  await each(small({ work: [['2019', 'Started as Cook at Harbor Kitchen']] }), [['Will I stay at my job?', 'Nobody can know that yet. I started at Harbor Kitchen in 2019.']]);
  await each(small({ work: work.slice(0, 2) }), [['Will I stay at my job?', /^\? /u]]);
  await each(small({ notes: [['2026-12-01', 'A walk']] }), [['Will I stay at my job?', /^\? /u], ['Will I quit?', /^\? /u]]);
});

test('a last day I wrote down comes first', async () => {
  const work: [string, string][] = [['2021-04', 'Started as Cook at Mill Bakery']];
  await each(small({ work, notes: [['2027-03-03', 'Last day at Mill Bakery']] }), [
    ['Will I stay at my job?', 'It is planned for Wednesday, March 3, 2027: “Last day at Mill Bakery”.'],
    ['Will I quit?', 'It is planned for Wednesday, March 3, 2027: “Last day at Mill Bakery”.'],
  ]);
  // a party there says nothing of staying
  await each(small({ work, notes: [['2027-03-03', 'Party at Mill Bakery']] }), [['Will I quit my job?', /^Nobody can know that yet\./u]]);
});

test('will I go to a place', async () => {
  const ask = ireneWithPages();
  const porto = `No trip to Porto is written down yet. Nothing here says I’ve been there. ${HABIT}`;
  await each(ask, ['Will I go to Porto?', 'will i go to porto this year', 'Will I ever go to Porto?', 'Am I going to Porto?', 'When will I go to Porto?', 'Will I visit Porto next summer?', 'Will I fly to Porto with Leo?', 'Will I make it to Porto in 2027?'].map((question) => [question, porto]));
  const lisbon = `No trip to Lisbon is written down yet. I’ve been there twice, in August 2021 and July 2022. It keeps coming up in what I look up and write: in November, December and January. ${HABIT}`;
  await each(ask, ['Will I go back to Lisbon?', 'Will I ever see Lisbon again?', 'Will I return to Lisbon?'].map((question) => [question, lisbon]));
  await each(ask, [
    ['Will we go to Japan?', `No trip to Japan is written down yet. I’ve been there once, in April 2025. ${HABIT}`],
    ['Will I go to Kraków again?', /^No trip to Kraków is written down yet\. I’ve been there twice, in October 2019 and May 2026\./u],
    ['Will I travel to Portugal?', /^No trip to Portugal is written down yet\. I’ve been there twice/u],
    ['Will I go to the US?', /^No trip to United States|^No trip to the United States/u],
    ['Will I go to Berlin?', 'Berlin is my home now.'],
    ['Поеду ли я в Порту?', 'Поездка пока не записана: Порту. Прежних поездок туда здесь не видно. Из последних 8 лет поездки были в 6, последняя: Краков, май 2026.'],
    ['Вернусь ли я в Лиссабон?', /^Поездка пока не записана: Лиссабон\. Поездки туда были 2 раза: август 2021 и июль 2022\. В запросах/u],
    ['Мы поедем в Японию?', /^Поездка пока не записана: Япония\. Поездка туда была: апрель 2025\./u],
    ['Побываю ли я в Париже?', /^Поездка пока не записана: Париж\./u],
  ]);
  const reply = await ask('Will I go to Porto?');
  assert.ok(reply.kind === 'answer' && reply.planned === 'A trip to Porto' && reply.plan === '2027-01-06' && reply.open === undefined, JSON.stringify(reply));
  const again = await ask('Will I go back to Lisbon?');
  assert.ok(again.kind === 'answer' && again.open === 'wanted', JSON.stringify(again));
});

test('what is no place, and a person with a name of one', async () => {
  const ask = ireneWithPages();
  await each(ask, ['Will I go to the gym?', 'Will I go to heaven?', 'Will I go to university?', 'Will I go to bed early?', "Will I go to Grandpa's?", 'Will I go to nice places?'].map((question) => [question, /^\? /u]));
  await none(small({ people: ['Victoria Hale', 'Paris Lane'], notes: [['2026-12-01', 'A walk']] }), ['Will I see Victoria again?', 'Will I see Paris again?'], /No trip/u);
});

test('a trip I wrote down comes first, and one in care is not told', async () => {
  await each(small({ notes: [['2027-05-04', 'Trip to Porto']] }), [['Will I go to Porto?', 'It is planned for Tuesday, May 4, 2027: “Trip to Porto”.'], ['Поеду ли я в Порту?', /^Это запланировано на .*«Trip to Porto»\.$/u]]);
  const ask = ireneWithPages({ 'care:2025': 'yes' });
  const japan = say(await ask('Will we go to Japan?'));
  assert.ok(japan.startsWith('No trip to Japan is written down yet. I took a trip') && !/2025|been there/u.test(japan), japan);
});
