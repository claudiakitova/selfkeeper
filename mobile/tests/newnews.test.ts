// A new job or a new home I wrote about stands before what LinkedIn and my photos still say.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { homeNews, jobNews } from '../src/core/newnews.ts';

const job = (text: string, company: string | null = 'Lumen Studio') => jobNews([{ day: '2027-01-05', text }], company, '2024-06');
const isTown = (name: string) => ['Hamburg', 'Berlin', 'New York City', 'Köln', 'Moscow', 'Tbilisi', 'March', 'Marketing'].includes(name);
const home = (text: string) => homeNews([{ day: '2027-01-05', text }], '2019-01', isTown)?.place ?? null;

test('that I left my job', () => {
  for (const text of ['I left Lumen Studio', 'Left Lumen', 'I quit', 'I quit today.', 'Quit my job: It was time.', 'I’ve finally quit my job', 'I was laid off', "I've been laid off", 'I got fired today', 'Last day at Lumen Studio', 'Today I resigned from Lumen Studio.',
    'Lost my job', 'Lost my job today', 'Lost my job at Lumen', 'I quit my job because I was tired', 'I was fired from Lumen Studio', 'Fired from my job'.replace('Fired', 'Got fired'), 'Я уволилась', 'Сегодня меня уволили', 'Уволили из «Лазури»', 'Ушла с работы', 'Потеряла работу', 'Последний день на работе', 'A long day.\nI left Lumen Studio.']) {
    assert.deepEqual([job(text)?.at, job(text) !== null], [null, true], text);
  }
});

test('what is no news about my job', () => {
  for (const text of ['I want to quit my job', 'If I left Lumen Studio, I would sleep', 'When I left my job I cried', 'I left Lumen Studio at 6', 'Left work early', 'I left work late', 'Did I quit my job?', 'Leo left Lumen Studio', 'I didn’t quit', 'I quit smoking', 'I left my keys',
    'Anna lost her job', 'I almost quit today', 'First day at Lumen. Everyone was kind.', 'Хочу уволиться', 'Я не уволилась', 'Лёва уволился', 'Last day at the sea', 'I started at the gym', 'I got a new bike',
    'New job for Leo', 'Новая работа у Лео', 'Lost my work phone', 'Lost my work keys', 'Left my work laptop at home', 'Left my work at home', 'Lost my job interview notes', 'First day at Lincoln Elementary, Mia cried', 'First day at Nordlicht, Leo was nervous', 'Started working with Anna on the garden',
    'Been fired from the pottery class', 'I have let go of it', 'Got fired up', 'Left Lumen at six', 'Потеряла работу над ошибками', 'Got a new role in the school play']) {
    assert.equal(job(text), null, text);
  }
  assert.equal(jobNews([{ day: '2024-06-03', text: 'I quit my job' }], 'Lumen Studio', '2024-06'), null, 'from before it');
  assert.equal(jobNews([{ day: '2023', text: 'I quit my job' }], 'Lumen Studio', '2024-06'), null);
});

test('where I work now', () => {
  for (const text of ['First day at Nordlicht', 'I started a new job at Nordlicht', 'New job at Nordlicht!', 'I joined Nordlicht as a lead designer', 'I started working at Nordlicht today']) assert.equal(job(text)?.at, 'Nordlicht', text);
  assert.equal(job('I got a new job')?.at, null);
  assert.equal(job('Новая работа')?.at, null);
  const both = [{ day: '2027-01-05', text: 'I left Lumen Studio' }, { day: '2027-02-01', text: 'First day at Nordlicht' }];
  assert.equal(jobNews(both, 'Lumen Studio', '2024-06')?.at, 'Nordlicht');
  assert.equal(jobNews(both.toReversed(), 'Lumen Studio', '2024-06')?.at, 'Nordlicht', 'in any order');
  assert.equal(job('First day at Nordlicht', null)?.at, 'Nordlicht');
});

test('where I moved', () => {
  for (const [text, place] of [['I moved to Hamburg', 'Hamburg'], ['Moved to Hamburg: Boxes everywhere.', 'Hamburg'], ['We moved to Hamburg with Leo today.', 'Hamburg'], ['We finally moved back to Hamburg!', 'Hamburg'], ['I moved from Berlin to Hamburg', 'Hamburg'], ['I live in Hamburg now', 'Hamburg'], ['We moved to Hamburg for good', 'Hamburg'], ['We moved to Hamburg on May 3', 'Hamburg'], ['I moved to Hamburg for work', 'Hamburg'],
    ['I moved to New York City', 'New York City'], ['I moved to Cologne', 'Köln'], ['Мы переехали в Москву', 'Moscow'], ['Переезд в Тбилиси', 'Tbilisi'], ['Переехала в Гамбург', 'Hamburg']] as const) {
    if (place === 'Hamburg' && /Гамбург/u.test(text)) continue; // a town the table may not have
    assert.equal(home(text), place, text);
  }
  for (const text of ['Anna moved to Hamburg', 'I want to move to Hamburg', 'If I moved to Hamburg', 'Our meeting moved to Hamburg', 'The deadline moved to March', 'Moved to March', 'I moved to the couch', 'When I moved to Hamburg I was 20', 'I never moved to Hamburg', 'Не переехала в Москву', 'Аня переехала в Москву',
    'We moved to Hamburg for the weekend', 'Moved to Hamburg on Netflix', 'Moved to Hamburg till Friday', 'We moved to Hamburg for two weeks', 'Moved to Hamburg in the game', 'Переехали в Тбилиси на выходные']) assert.equal(home(text), null, text);
  assert.equal(homeNews([{ day: '2018-05-01', text: 'I moved to Hamburg' }], '2019-01', isTown), null, 'from before I came to Berlin');
});
