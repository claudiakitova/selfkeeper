// A plan is said, and then said again: the newest word on it is told, and not the first line that has the words of the question. And a line that
// has the words and doesn't say what was asked for isn't told. The people here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { daysSaid } from '../src/core/dayssaid.ts';
import { each, none, small } from './small.ts';

const today = '2027-03-10';
const farm = () => small({
  today,
  calendar: [
    ['2027-03-20', 'Vera lands 4pm'], ['2027-03-24', 'dentist'], ['2027-04-02', 'Flight to Vera'], ['2027-04-09', 'Flight home from Vera'], ['2027-03-18', 'Omar flies to Leeds'], ['2027-03-30', 'choir concert'], ['2027-05-05', 'rent'],
    ['2024-06-01', 'baking contest'],
  ],
  replies: [
    ['2027-02-20', 'Priya Nair', 'off to my mother tomorrow. back on the 14th', 'safe drive'], ['2027-03-08', 'Priya Nair', 'they canceled my train, new one is tuesday the 16th', 'I will be there'],
    ['2027-02-11', 'Vera Lind', 'I come on the 20th of March', 'yes!!'], ['2027-03-07', 'Vera Lind', 'my boss needs me, I am coming on the 27th instead', 'fine by me'],
    ['2027-02-01', 'Hugo Lind', 'staying till the 3rd of April if you let me', 'as long as you want'], ['2027-03-02', 'Hugo Lind', 'I am leaving March 21 after all', 'so soon'],
    ['2027-02-15', 'Elm Street Dental', 'You are booked for March 24 at 9:00', 'thank you'], ['2027-03-09', 'Elm Street Dental', 'The doctor is out that day, we moved you to March 31, 9:00', 'ok'],
    ['2027-02-02', 'Irene Brooks', 'the choir concert is on March 30', 'I have a ticket'], ['2027-03-05', 'Irene Brooks', 'heads up, concert moved to April 13, the hall flooded', 'oh no'],
    ['2026-07-02', 'Omar Reyes', 'did you take your drops', 'yes'], ['2026-08-02', 'Omar Reyes', 'I sold the canoe', 'did you get your price'], ['2026-09-09', 'Omar Reyes', 'my nephew paints houses', 'send him over'],
    ['2027-02-27', 'Omar Reyes', 'maybe I come in the summer', 'please do'], ['2027-03-04', 'Omar Reyes', 'my dentist put me on the 28th', 'good luck'],
    ['2027-03-06', 'Priya Nair', 'not back yet, the roads are ice', 'stay warm'], ['2027-03-06', 'Hugo Lind', 'mom comes back on the 18th', 'say hi'],
  ],
});

test('a message names a day by its number or its weekday, counted from the day it was written', () => {
  const days = (text: string, written: string, asked = '') => daysSaid(text, written, asked).map(({ day }) => day).join(' ');
  assert.equal(days('the ferry is off, so sunday the 10th', '2026-12-29'), '2027-01-10');
  assert.equal(days('I land on the 21st and leave the 2nd', '2026-12-02'), '2026-12-21 2027-01-02');
  assert.equal(days('back February 15, not March 1', '2026-12-19'), '2027-02-15');
  assert.equal(days('moved from the 12th to the 15th', '2026-12-29'), '2027-01-15');
  assert.equal(days('теперь приеду 3го', '2026-12-27'), '2027-01-03');
  assert.equal(days('да, девятого', '2026-11-05', 'в январе заглянешь?'), '2027-01-09');
  assert.equal(days('перенесли с 12го на 15е января', '2026-12-29'), '2027-01-15');
  assert.equal(days('I lost my keys for the 3rd time', '2026-07-02'), '');
  assert.equal(days('it was on December 3', '2026-12-29'), '');
});

test('somebody comes, is back or leaves by the newest word on it', async () => {
  await each(farm(), [
    ['when is priya back', /^Tuesday, March 16, 2027, in 6 days\. On Mar 8, 2027 Priya Nair wrote/u], ['priya back when', /March 16/u], ['when does vera get here', /^Saturday, March 27/u], ['vera coming when', /March 27/u],
    ['when does hugo leave', /^Sunday, March 21/u], ['hugo leaves when', /March 21/u], ['when does omar come', /^No day for it is written down here\. On Feb 27, 2027 Omar/u],
  ]);
});

test('a day in my calendar gives way to the message that moved it, and stays where nothing did', async () => {
  await each(farm(), [['when is the dentist', /^Wednesday, March 31/u], ['when is the choir concert', /^Tuesday, April 13/u], ['when does omar fly', /March 18/u]]);
});

test('one message may give up the old day and name the new one, and a word on something else moves nothing', async () => {
  const life = small({
    today,
    calendar: [['2027-03-17', 'pottery class'], ['2027-03-23', 'eye doctor'], ['2027-03-19', 'seedling fair']],
    replies: [
      ['2027-03-01', 'Irene Brooks', 'pottery class is March 17 as always', 'see you'], ['2027-03-08', 'Irene Brooks', 'no pottery class on the 17th, the kiln broke. It is on March 25 instead', 'good to know'],
      ['2027-03-09', 'Irene Brooks', 'my eye doctor moved me to the 15th, could you give me a lift', 'gladly'],
    ],
  });
  await each(life, [['when is pottery class', /^Thursday, March 25, 2027.*March 25 instead/u], ['when is my eye doctor', /March 23/u], ['when is the seedling fair', /March 19/u], ['since when is there a seedling fair', /^\? /u]]);
});

test('my flight to somebody is mine, and theirs is theirs', async () => {
  await each(farm(), [['when do i fly', /April 2.*Flight to Vera/u], ['when do i fly to vera', /April 2/u], ['when do i fly home', /April 9/u]]);
  await none(farm(), ['when do i fly', 'when does vera get here'], /No flight of mine|April 2, .*Flight home/u);
});

test('a line that has the words and not what was asked for isn’t told', async () => {
  await each(farm(), [['what did omar sell the canoe for', /^\? /u], ['what are my drops for', /^\? /u], ['whats omars nephews name', /^\? /u], ['my rent now', /^\? /u], ['who did i go to the baking contest with', /^\? /u]]);
  // … and a message that is a question is still what somebody wrote
  await each(farm(), [['what did omar write to me about my drops', /did you take your drops/u]]);
  await each(farm(), [['when did omar sell the canoe', /Aug 2, 2026/u], ['what do i have on may 5', /rent/u]]);
});

const домой = () => small({
  today,
  calendar: [['2027-03-19', 'Вера приезжает'], ['2027-03-25', 'зубной'], ['2027-04-02', 'рейс к Вере'], ['2027-04-08', 'рейс домой от Веры']],
  replies: [
    ['2027-02-12', 'Вера Линд', 'приеду 19 марта', 'ура'], ['2027-03-08', 'Вера Линд', 'билетов нет, теперь приеду 26го', 'ну что ж'], ['2027-03-09', 'Вера Линд', 'уеду 2 апреля', 'мало'],
    ['2027-02-15', 'Зубная клиника', 'Вы записаны на 25 марта, 10:00', 'спасибо'], ['2027-03-09', 'Зубная клиника', 'Врач заболел, перенесли вас на 1 апреля, 10:00', 'хорошо'],
    ['2026-07-02', 'Омар Рейес', 'ты выпила капли?', 'да'], ['2026-08-02', 'Омар Рейес', 'продал лодку', 'поздравляю'],
  ],
});
test('то же по-русски', async () => {
  await each(домой(), [
    ['когда вера приедет', /^26 марта 2027 года, через 16 дней\. 8 марта 2027/u], ['вера приезжает когда', /^26 марта/u], ['когда вера уезжает', /^2 апреля/u], ['когда у меня зубной', /^1 апреля/u],
    ['когда я лечу к вере', /^2 апреля.*рейс к Вере/u], ['когда я лечу домой', /^8 апреля/u], ['за сколько омар продал лодку', /^\? /u], ['от чего мои капли', /^\? /u],
  ]);
});
