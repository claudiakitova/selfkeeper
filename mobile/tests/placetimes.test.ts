// When I was in a place (src/core/placetimes.ts): from my trips, also in a life where a friend is called like the town and an old post
// has the name in a list.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { placeQuestion } from '../src/core/placetimes.ts';
import { irene, say, small, type Made } from './small.ts';

const TODAY = '2026-12-26';
const her = irene({}, TODAY);
/** A year at home in Brooklyn, four days in Italy, two people called Florence and a list of names from years ago. */
function noisy(more: Partial<Made> = {}) {
  const photos: [string, string][] = [];
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 6; d++) photos.push([`2026-${String(m).padStart(2, '0')}-0${d}`, 'Brooklyn']);
  for (const [day, town, n] of [['2026-12-17', 'Florence', 4], ['2026-12-18', 'Siena', 9], ['2026-12-19', 'Pisa', 30], ['2026-12-20', 'Pisa', 12]] as const) for (let i = 0; i < n; i++) photos.push([day, town]);
  return small({
    photos,
    homes: [['Brooklyn', '2019-01', '2026-12']],
    people: ['Florence Reed', 'LinkedIn · hidden profile, Ann Lee, Florence Hall'],
    posts: [['2017-10-20', 'Names from the list: Ann Lee, Bob Hill, Florence Price, Carl Stone and forty others'], ['2026-12-19', 'The tower square at night']],
    today: TODAY,
    ...more,
  });
}

test('a question about a place is read, and only when it is nothing but the place', () => {
  assert.deepEqual(placeQuestion('When did I go to Lisbon?'), { place: 'Lisbon', asks: 'when' });
  assert.deepEqual(placeQuestion('Have I ever been to Lisbon?'), { place: 'Lisbon', asks: 'ever' });
  assert.deepEqual(placeQuestion('What did I do in Lisbon?'), { place: 'Lisbon', asks: 'did' });
  assert.deepEqual(placeQuestion('Когда я была в Лиссабоне?'), { place: 'Лиссабоне', asks: 'when' });
  for (const other of ['When did I go to Lisbon with Anna?', 'What did I do in 2022?', 'What did I do in Lisbon in 2022?', 'What did I do in Lisbon in August?', 'Что я делала в Лиссабоне в августе?', 'When did I last go to Lisbon?', 'When was I happy?']) assert.equal(placeQuestion(other), null, other);
});

test('the days in a place come first, for one time and for several', async () => {
  assert.equal(say(await her('When did I go to Lisbon?')), 'I was in Lisbon twice: Aug 13 to 21, 2021 and Jul 2 to 7, 2022.');
  assert.equal(say(await her('Have I been to Lisbon?')), 'Yes. I was in Lisbon twice: Aug 13 to 21, 2021 and Jul 2 to 7, 2022.');
  assert.equal(say(await her('When was I in Sintra?')), 'I was in Sintra on Aug 17, 2021, on my trip to Lisbon.');
  assert.equal(say(await her('What did I do in Lisbon?')), 'I was in Lisbon twice: Aug 13 to 21, 2021 and Jul 2 to 7, 2022. On Jul 4, 2022 I wrote: “Same city, one year later.”');
  assert.equal(say(await her('Когда я была в Лиссабоне?')), 'Я была в Лиссабоне 2 раза: 13–21 августа 2021 и 2–7 июля 2022.');
  assert.equal(say(await her('Когда мы были в Синтре?')), 'Мы были в Синтре 17 августа 2021, во время поездки в Лиссабон.');
});

test('a friend and an old list with the name of the town stay out of it', async () => {
  const ask = noisy();
  for (const question of ['When did I go to Florence?', 'When was I in Florence?', 'Have I been to Florence?', 'What did I do in Florence?']) {
    const reply = await ask(question);
    assert.match(say(reply), /^(?:Yes\. )?I was in Florence on Dec 17, 2026, on my trip to Pisa\.$/u, question);
    assert.ok(reply.kind === 'answer' && [...reply.lines, ...(reply.rest ?? [])].every(({ kind, day }) => kind === 'trip' || day.startsWith('2026-12')), question);
    assert.ok(reply.kind === 'answer' && reply.sure, `${question}: the phone's AI has nothing to add`);
  }
  assert.equal(say(await ask('What did I do in Pisa?')), 'I was in Pisa from Dec 19 to 20, 2026. On Dec 19, 2026 I wrote: “The tower square at night.”');
});

test('who Florence is stays a question about her', async () => {
  const ask = noisy();
  for (const question of ['Who is Florence?', 'Tell me about Florence']) assert.match(say(await ask(question)), /^Florence and I have written 100 messages here since January 2019/u, question);
});

test('a place I lived in, and one I have no trip to, are told as before', async () => {
  assert.match(say(await her('Have I been to Berlin?')), /lived in Berlin/u);
  assert.equal((await her('Have I been to Porto?')).kind, 'unknown');
});

test('a time I handle with care is not told as a trip', async () => {
  const reply = await noisy({ mine: { 'care:2026-12': 'yes' } })('What did I do in Pisa?');
  assert.ok(reply.kind !== 'answer' || reply.from !== 'trips', say(reply));
});

test('a longer name is another place, or a person', async () => {
  const ask = small({ photos: [...Array(40)].map((_, i) => [`2026-01-${String((i % 28) + 1).padStart(2, '0')}`, 'Brooklyn'] as [string, string]).concat([...Array(9)].map(() => ['2026-12-18', 'Florence'] as [string, string]), [...Array(9)].map(() => ['2025-05-18', 'York'] as [string, string])), homes: [['Brooklyn', '2019-01', '2026-12']], people: ['Florence Reed'], today: TODAY });
  assert.match(say(await ask('Have I been to Florence?')), /^Yes\. I was in Florence/u);
  assert.match(say(await ask('Have I been to Florence, Italy?')), /^Yes\. I was in Florence/u);
  for (const question of ['Have I been to New York?', 'Have I been to Florence Alabama?', 'Have I been to the Florence cathedral?', 'Tell me about Florence Reed', "Tell me about Florence's birthday", 'Расскажи про Флоренс Рид']) assert.doesNotMatch(say(await ask(question)), /^(?:Yes\. )?I was in|^В /u, question);
  assert.doesNotMatch(say(await her('Когда была Аня в Лиссабоне?')), /^Я была/u);
  assert.match(say(await her('Have I been to Lisbon, Portugal?')), /^Yes\. I was in Lisbon twice/u);
});
