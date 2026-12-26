// What I typed on the pages, found by Ask (src/core/mywords.ts): a wish and its first step, my list, my note for a hard day, a
// chapter, a phone number, someone I remember, how a dreaded thing went. What is of no day is never told as today's. And a time I
// handle with care is said to be kept closed, not to be missing. Everyone here is made up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { mineKey, type Mine } from '../src/core/mine.ts';
import { wroteAnything } from '../src/core/mywords.ts';
import { homes, Towns, type DaysByPlace } from '../src/core/places.ts';
import { memories } from '../src/core/thisday.ts';
import { buildLife } from '../src/core/life.ts';
import { each, none, say, small } from './small.ts';

const MINE: Mine = {
  [mineKey.about('own')]: "I'm learning to throw pots.",
  [mineKey.part('wish', 'a', 'text')]: 'See the northern lights with Grandpa',
  [mineKey.part('wish', 'a', 'on')]: '2026-12-05',
  [mineKey.part('wish', 'a', 'step')]: 'Ask him about his winter boots',
  [mineKey.part('wish', 'b', 'text')]: 'Buy a sailboat',
  [mineKey.part('wish', 'b', 'gone')]: '2026-12-20',
  [mineKey.part('chore', 'c', 'text')]: 'Renew my library card',
  [mineKey.part('chore', 'c', 'on')]: '2026-12-08',
  [mineKey.part('chore', 'd', 'text')]: 'Sew on the buttons',
  [mineKey.part('chore', 'd', 'done')]: '2026-12-10',
  [mineKey.part('dread', 'e', 'text')]: 'The dentist',
  [mineKey.part('dread', 'e', 'on')]: '2026-12-08',
  [mineKey.part('dread', 'e', 'day')]: '2026-12-11',
  [mineKey.part('dread', 'e', 'opens')]: '2026-12-12',
  [mineKey.part('dread', 'e', 'how')]: 'Better than that',
  [mineKey.part('dread', 'e', 'line')]: 'No tooth was pulled',
  [mineKey.part('dread', 'f', 'text')]: 'The talk with the landlord',
  [mineKey.part('dread', 'f', 'on')]: '2027-01-02',
  [mineKey.part('dread', 'f', 'day')]: '2027-01-20',
  [mineKey.part('dread', 'f', 'opens')]: '2027-01-21',
  [mineKey.self('g')]: 'If I feel lost, I go to the river bench and call Anna.',
  [mineKey.chapterName('2021-08')]: 'The Lisbon light years',
  [mineKey.chapterText('2021-08')]: 'Tiles, trams and too much coffee.',
  [mineKey.personPhone('Anna Berg')]: '+49 30 5550142',
  [mineKey.personGone('Grandma Rosa')]: 'March 2011',
};
const life = { mine: MINE, people: ['Anna Berg'], notes: [['2026-05-14', 'Krakow with Grandpa']] as [string, string][] };

test('Ask finds what I typed on the pages', async () => {
  await each(small(life), [
    ['northern lights', /northern lights with Grandpa/],
    ['winter boots', /winter boots/],
    ['What is my first step?', 'My first step to “See the northern lights with Grandpa”: Ask him about his winter boots.'],
    ['Какой у меня первый шаг?', 'Первый шаг к «See the northern lights with Grandpa»: Ask him about his winter boots.'],
    ['library card', /Renew my library card/],
    ['buttons', /Done from my list: Sew on the buttons/],
    ['no tooth was pulled', /No tooth was pulled/],
    ['river bench', /river bench/],
    ['tiles and trams', /Lisbon light years/],
    ["What is Anna's phone number?", /\+49 30 5550142/],
    ['Who was Grandma Rosa?', 'Grandma Rosa passed away in March 2011.'],
  ]);
  // what I let go and what is still closed stay on their pages
  await none(small(life), ['sailboat', 'landlord'], /sailboat|landlord/i);
});

test('what is of no day is not told as something of today', async () => {
  for (const question of ['What did I do today?', 'What did I write today?', 'What did I write this week?', 'Что я делала сегодня?', 'What did I do on January 5, 2027?']) {
    assert.doesNotMatch(JSON.stringify(await small(life)(question)), /throw pots|northern|library|river bench|555/u, question);
  }
  assert.match(say(await small({ ...life, notes: [['2027-01-05', 'Baked bread']] })('What did I do today?')), /Baked bread/);
});

test('one word of mine is enough for Ask to stand on Me', () => {
  assert.equal(wroteAnything({}, '2027-01-05'), false);
  assert.equal(wroteAnything({ [mineKey.personQuiet('Anna')]: 'yes' }, '2027-01-05'), false);
  for (const mine of [MINE, { [mineKey.day('2027-01-05')]: 'Soup with Marta' }, { [mineKey.answer('born')]: 'Brno' }]) assert.equal(wroteAnything(mine, '2027-01-05'), true);
});

test('what a time handled with care keeps back is said to be kept back', async () => {
  const calendar: [string, string][] = [['2020-01-15', 'Dentist']];
  await each(small({ calendar }), [['When was I last at the dentist?', /Jan(?:uary)? 15, 2020/]]);
  const closed = small({ calendar, mine: { [mineKey.care('2020')]: 'yes' } });
  await each(closed, [
    ['When was I last at the dentist?', '? That is from a time I handle with care. It is in My story.'],
    ['When did I buy a sailboat?', /^\? (?!That is from)/],
  ]);
});

test('a home I add leaves the rest of the one before it', () => {
  const byPlace: DaysByPlace = new Map([['Lisbon', new Map(['2021-08-14', '2021-11-02', '2022-07-03', '2023-05-01', '2025-02-03', '2025-04-04'].map((day): [string, number] => [day, 2]))]]);
  const berlin = homes(byPlace, [{ place: 'Berlin', from: '2025', until: '' }]);
  assert.deepEqual([berlin.get('2023-05'), berlin.get('2024-01'), berlin.get('2024-12'), berlin.get('2025-01'), berlin.get('2025-04')], ['Lisbon', 'Lisbon', 'Lisbon', 'Berlin', 'Berlin']);
  const brno = homes(byPlace, [{ place: 'Brno', from: '2021', until: '2021-12' }]);
  assert.deepEqual([brno.get('2021-08'), brno.get('2021-12'), brno.get('2022-01'), brno.get('2022-07')], ['Brno', 'Brno', 'Lisbon', 'Lisbon']);
  assert.equal(homes(byPlace).has('2024-01'), false, 'with no home of mine, only months with photos');
});

test('my line of this very day comes back second, a year later', () => {
  const life_ = buildLife([], [{ id: 'a', date: '2023-12-05', title: 'A long walk and a concert', note: '' }, { id: 'b', date: '2022-12-05', title: 'Dinner with Anna, a lovely evening', note: '' }], [], new Towns(gunzipSync(readFileSync(new URL('../assets/towns.tsv.gz', import.meta.url))).toString('utf8')));
  const on = (line: string) => memories(life_, '2027-12-05', undefined, [], { [mineKey.day('2026-12-05')]: line }).cards.map((card) => card.title);
  assert.equal(on('The bread came out flat')[1], 'The bread came out flat');
  assert.notEqual(on('The funeral was today')[1], 'The funeral was today');
});
