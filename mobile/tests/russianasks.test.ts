// A question typed in Russian as people type it to each other (src/core/russianasks.ts): short forms, slang, any order of the words, a line
// that tells it in other words or in English, a feeling said in slang, and questions about the app. The people and everything they write here
// are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { appTopic } from '../src/core/apptopic.ts';
import { feltRu, straight } from '../src/core/russianasks.ts';
import { each, none, small, type Made } from './small.ts';

const LIFE: Made = {
  notes: [
    ['2022-05-14', 'I quit Rosneva', 'I resigned after three years and slept for a week.'],
    ['2023-08-20', 'We moved to Riga', 'Two suitcases and the piano.'],
    ['2024-03-02', 'Gleb broke his arm', 'He fell off the swing.'],
  ],
  replies: [
    ['2021-10-05', 'Вера Лунина', 'чем занят малой', 'глеб боится пауков, сидим на диване'],
    ['2023-02-14', 'Вера Лунина', 'ну что подарил', 'егор подарил наушники и пион'],
    ['2024-06-11', 'Вера Лунина', 'как ремонт', 'ремонт обошелся в 90 тысяч, я в шоке'],
    ['2025-01-20', 'Папа', 'как ты', 'с работы вернулась, пью чай'],
    ['2025-04-03', 'Тетя Зоя', 'дедушку забрали на скорой, инфаркт', 'еду'],
    ['2025-09-09', 'Вера Лунина', 'мы были на озере вдвоем с егором', 'завидую'],
  ],
  said: [
    ['2024-07-19', 'Вера Лунина', '', 'купила голубую вазу на барахолке'],
    ['2025-05-01', 'Вера Лунина', '', 'познакомилась с егором на крыше у лизы'],
  ],
  calendar: [['2027-01-19', 'Техосмотр машины', '10:00']],
};
const ask = small(LIFE);

test('a question is read straight: short forms, small words around it, and the word that asks it first', () => {
  for (const [typed, read] of [
    ['слушай а када мы вазу купили', 'когда мы вазу купили'],
    ['блин забыла скок стоил ремонт', 'сколько стоил ремонт'],
    ['вазу я када купила', 'когда я купила вазу'],
    ['почем был ремонт', 'сколько стоил ремонт'],
    ['мне для анкеты надо дату когда я уволилась', 'когда я уволилась'],
  ]) assert.equal(straight(typed).toLowerCase().replace(/\?$/u, ''), read, typed);
  // a hello is told as it goes on, «привет передает», so this one keeps its order
  assert.equal(straight('зое привет кто передавал'), 'зое привет кто передавал');
  // what tells stays as it was typed
  // and so does what I miss in someone who is gone: it is met kindly (feeling.ts), in the words it was said in
  assert.equal(straight('я забыла, как звучит ее голос'), 'я забыла, как звучит ее голос');
  for (const told of ['я купила вазу когда шел дождь', 'мне нравится когда тихо', 'папа рад что я приехала']) assert.equal(straight(told), told);
});

test('slang, another order and small words get to the same line', async () => {
  await each(ask, [
    ['слушай а вазу я када купила', /19 июля 2024.*голубую вазу/u],
    ['че глеб боится', /пауков/u],
    ['чего боится глеб', /пауков/u],
    ['когда дедушке стало плохо с сердцем', /3 апреля 2025.*инфаркт/u],
    ['есть че-нибудь на 19 января', /Техосмотр/u],
  ]);
});

test('a line of mine in English answers a question asked in Russian', async () => {
  await each(ask, [
    ['када я уволилась из росневы', /14 мая 2022.*quit Rosneva/u],
    ['когда мы переехали в ригу', /20 августа 2023.*Riga/u],
    ['когда глеб сломал руку', /2 марта 2024.*broke his arm/u],
  ]);
  // nothing here says so, in either language
  await none(ask, ['когда глеб сломал ногу', 'когда мы переехали в бергамо', 'когда я продала пианино', 'сколько стоила ваза'], /quit|moved|broke|голубую вазу на/u);
});

test('somebody whose chat is in Latin letters is found by the name in any case', async () => {
  const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
  const life: Made = { said: months.flatMap((month) => Array.from({ length: 10 }, (_, i): [string, string, string, string] => [`2025-${month}-${10 + i}`, 'Rodion', '', `${10 + i}, ключи под ковриком`])) };
  await each(small(life), [['с родионом када последний раз списывались', /^Последнее сообщение между мной и Rodion/u]]);
});

test('how I feel, said in slang, is met kindly and never as a question', async () => {
  await each(ask, [['настроение дно', 'held'], ['тревога какая то с утра', 'held'], ['че то мне хреново сегодня', 'held']]);
  for (const asks of ['когда у глеба было плохое настроение?', 'настроение дно океана', 'тревога в школе у глеба была когда']) assert.equal(feltRu(asks), null, asks);
});

test('about the app, in Russian and in English', () => {
  const on = (question: string) => appTopic(question)?.say ?? '';
  assert.match(on('ты мои голосовые слушаешь'), /только написанное/u);
  assert.match(on('do you listen to my voice notes'), /what is written/u);
  assert.match(on('как обновить чаты из телеги'), /Добавить мои данные/u);
  assert.match(on('how do i refresh my telegram'), /newer copy/u);
  assert.match(on('хочу убрать отсюда глеба'), /Внизу страницы человека/u);
  assert.match(on('remove gleb from this app'), /bottom of a person/u);
  assert.match(on('а избранное из телеги ты видишь'), /Избранное/u);
  for (const life of ['кто прислал голосовое про вазу', 'когда я удалила глеба из друзей', 'как обновить приложение', 'что у меня в избранном']) assert.equal(on(life), '', life);
});

test('a year in two digits is a year, and an hour or an age is none', async () => {
  await each(ask, [['что подарил егор в 23', /наушники/u], ['что подарил егор в 25', /^(?:\? )?(?:За 2025 год здесь об этом ничего нет|О таком подарке в 2025 году здесь ничего нет)/u]]);
  const { fullYears } = await import('../src/core/shortyear.ts');
  for (const [typed, read] of [['где я была в конце 24', 'где я была в конце 2024'], ['что ели на новый год в 23', 'что ели на новый год в 2023'], ['созвон завтра в 23', 'созвон завтра в 23'], ['я вышла замуж в 26 лет', 'я вышла замуж в 26 лет'], ['сидели в 20 километрах от города', 'сидели в 20 километрах от города']]) assert.equal(fullYears(typed, '2026-12-27'), read);
});
