// An answer is held against its question before it is told (src/core/holds.ts), and where nothing says so the nearest lines come up
// (src/core/nearest.ts). A line that only has the same words, only asks the same thing, or tells a wish, is no answer. The people and
// everything they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import { nearParts } from '../src/core/holds.ts';
import { nearest } from '../src/core/nearest.ts';
import { marksOf } from '../src/core/mywords.ts';
import { lifeOf, say, small, type Made } from './small.ts';

const LIFE: Made = {
  notes: [
    ['2023-01-02', '2023 goals', 'goals: run a marathon, buy a red bike'],
    ['2024-03-11', "Nana's dumplings", 'two cups of flour, one egg, warm water, rest for an hour'],
    ['2025-02-08', 'Landlord', 'landlord is now Mr Okafor, pay by the 5th'],
  ],
  replies: [
    ['2023-06-02', 'Hugo Lind', 'where did you put the spare key', 'under the blue pot'],
    ['2024-05-04', 'Priya Nair', 'how did the driving test go', 'failed, i hit the cone'],
    ['2024-05-20', 'Priya Nair', 'and the second driving test?', 'passed!! finally'],
    ['2024-09-01', 'Hugo Lind', 'so how much was the sofa', 'they wanted 900, i paid 640'],
    ['2025-04-01', 'Мама', 'как зуб', 'вырвали, уже не болит'],
  ],
  said: [
    ['2024-08-10', 'Priya Nair', '', 'hey where did we park the car'],
    ['2024-08-10', 'Priya Nair', 'Priya Nair', 'level 3 by the elevator'],
    ['2025-06-01', 'Hugo Lind', '', "i can't find my ring anywhere"],
    ['2025-06-09', 'Hugo Lind', '', 'FOUND THE RING it was in the gym bag'],
    ['2025-07-15', 'Мама', '', 'мам а как звали нашу собаку на даче'],
    ['2025-07-15', 'Мама', 'Мама', 'Буян'],
  ],
};
const ask = small(LIFE);
const MARKS = marksOf(undefined);

test('a line that only asks the same thing is told with what came back', async () => {
  assert.match(say(await ask('where did we park the car')), /level 3 by the elevator/u);
  assert.match(say(await ask('как звали нашу собаку на даче')), /Буян/u);
});

test('a line that says it isn’t so yet gives way to the one that says it is', async () => {
  assert.match(say(await ask('where did i find my ring')), /gym bag/u);
});

test('a list of wishes is told as the only line there is, and never as the day it happened', async () => {
  for (const question of ['when did i run a marathon', 'when did i buy a red bike']) {
    const told = say(await ask(question));
    assert.ok(!/goals/u.test(told) || /^The only line of mine about it/u.test(told), `${question}: ${told}`);
  }
});

test('a price is told by a line with a sum in it', async () => {
  assert.match(say(await ask('how much did the sofa cost')), /640/u);
});

test('what is so now is told by the newest line that says it', async () => {
  assert.match(say(await ask('who is my landlord now')), /Mr Okafor/u);
});

test('nothing is told about a thing that is nowhere here, and the page doesn’t say otherwise', async () => {
  for (const question of ['when did i buy the boat', 'what did Hugo say about the wedding', 'когда я была в опере']) {
    const reply = await ask(question);
    assert.equal(reply.kind, 'unknown', `${question}: ${say(reply)}`);
  }
});

test('the nearest line is read with the messages around it, and a rare word counts more than a common one', () => {
  const life = lifeOf(LIFE);
  const [first] = nearest('did i pass the driving test', life, MARKS, 5);
  assert.match(first.entry.text, /driving test/u);
  const [ring] = nearest('where was my ring', life, MARKS, 5);
  assert.match(ring.entry.text, /ring/iu);
  assert.ok(ring.talk.includes(ring.entry));
});

test('no counted line is among the nearest, and a line of a day ahead is no answer about the past', async () => {
  const made: Made = { ...LIFE, notes: [...(LIFE.notes ?? []), ['2027-06-01', 'Ring', 'pick up the ring']] };
  for (const { entry } of nearest('where is my ring', lifeOf(made), MARKS, 25)) assert.ok(!['person', 'messages', 'photos', 'steps', 'sleep'].includes(entry.kind), entry.text);
  assert.match(say(await small(made)('where did i find my ring')), /gym bag/u);
});

test('whom I keep out, who has died, a time I handle with care and a password don’t come up beside an answer', async () => {
  const made: Made = {
    replies: [
      ['2024-03-01', 'Cole Marsh', 'the kayak lesson is at nine', 'the kayak lesson was a disaster'],
      ['2024-04-02', 'Ada Finch', 'bring the kayak paddles', 'the kayak paddles are in the hall'],
      ['2024-05-03', 'Hugo Lind', 'kayak on saturday?', 'yes, kayak and then lunch'],
      ['2025-02-10', 'Hugo Lind', 'any kayak plans', 'no kayak this month, too tired for anything'],
    ],
    said: [
      ['2024-03-01', 'Cole Marsh', '', 'i am never renting a kayak with you again'],
      ['2024-05-03', 'Hugo Lind', '', 'the wifi password there is heron4417'],
      ['2024-05-03', 'Hugo Lind', 'Hugo Lind', 'cool'],
      ['2024-06-01', 'Boat club', 'Cole Marsh', 'the kayak shed is locked'],
      ['2024-06-01', 'Boat club', 'Ines Roy', 'the kayak shed opens at ten'],
    ],
    mine: { 'person:Cole Marsh:quiet': 'yes', 'person:Ada Finch:gone': 'yes', 'care:2025-02': 'yes' },
  };
  const life = lifeOf(made);
  const marks = marksOf(made.mine);
  const read = (question: string) => nearest(question, life, marks, 25).flatMap(({ entry, talk }) => [entry, ...talk]).map(({ text }) => text).join('\n');
  for (const question of ['where is the kayak', 'what did Cole say about the kayak', 'kayak lunch', 'who was at the kayak shed']) {
    const all = read(question);
    assert.ok(/kayak/u.test(all) && !/disaster|never renting|lesson|locked|paddles|too tired|heron4417/u.test(all), `${question}: ${all}`);
    const { reply } = await firstAnswer(question, life);
    const shown = JSON.stringify(reply.kind === 'answer' ? [reply.say, reply.lines, reply.rest] : reply.kind === 'unknown' ? reply.rest : '');
    assert.ok(!/too tired|heron4417/u.test(shown), `${question}: ${shown}`);
  }
  assert.match(read('what did Ada say about the kayak'), /paddles/u);
  assert.match(read('what was the wifi password at the kayak place'), /heron4417/u);
  assert.match(read('kayak in february 2025'), /too tired/u);
});

test('a long message is told by the part of it that was asked for', async () => {
  const ask_ = small({ replies: [
    ['2025-07-11', 'Ines Roy', 'I told you about it three times tonight and you nodded every time, and then you asked me what it was that I had told you, so I will write it down. Where is your blue umbrella?', 'in the car'],
    ['2025-03-20', 'Hugo Lind', 'I went through all of the boxes from the old place this week. The chess trophies are yours, right?', 'yes!! keep them for me'],
  ] });
  assert.match(say(await ask_('where is my blue umbrella')), /“…[^”]*Where is your blue umbrella\?” I answered: “in the car”/u);
  assert.match(say(await ask_('where are my chess trophies')), /The chess trophies are yours/u);
});

test('a quote isn’t cut just before the answer', async () => {
  const ask_ = small({ ...{ today: '2026-12-26' }, people: ['Ed Lowe'], replies: [
    ['2023-10-13', 'Ed Lowe', 'The tree star is in the garage rafters in the box that says FISHING. Dont ask why', 'I am asking'],
  ] });
  assert.match(say(await ask_('where is the tree star')), /the box that says FISHING/u);
});
test('words that only sound like the answer leave it unsaid', async () => {
  const ask_ = small({ replies: [
    ['2022-08-09', 'Ines Roy', "You're buying a HOUSE?? So happy", 'thank you!!'],
    ['2025-04-21', 'Hugo Lind', 'Did you take your pill?', 'which one'],
    ['2026-03-12', 'Hugo Lind', 'how was bowling', 'threw a 244 in the new shoes'],
    ['2026-05-15', 'Ines Roy', 'Could we do the lighthouse again in May?', 'yes, you book it'],
  ], notes: [['2024-03-30', 'Notebook', "grandma's notebook, i havent opened it"]], calendar: [['2026-11-10', 'cholesterol check']] });
  for (const question of ['when did Ines buy the house', 'what pill do i take', 'how much were my new shoes', 'when did we go to the lighthouse', "when did i open grandma's notebook", 'whats my cholesterol']) {
    const reply = await ask_(question);
    assert.equal(reply.kind, 'unknown', `${question}: ${say(reply)}`);
  }
});

test('the weather outside, the next one of a kind, a color, and a message to find', async () => {
  const ask_ = small({ replies: [['2025-07-15', 'Hugo Lind', 'hows the weather', 'rain'], ['2026-09-10', 'Hugo Lind', 'the new team shirts came', 'they are orange, i love it']], said: [['2026-02-27', 'Ines Roy', 'Ines Roy', 'the baby is eating a crayon']], calendar: [['2027-01-19', 'Dentist Feld']] });
  assert.match(say(await ask_('whats the weather tomorrow')), /The weather isn’t in my data/u);
  assert.match(say(await ask_('какая завтра погода')), /Погоды в моих данных нет/u);
  assert.match(say(await ask_('whats my next dentist appointment')), /January 19, 2027/u);
  assert.match(say(await ask_('what color are the team shirts')), /orange/u);
  assert.match(say(await ask_('find the message about the crayon')), /eating a crayon/u);
});

test('whom somebody is married to is told as their husband’s name is', async () => {
  const ask_ = small({ notes: [['2021-07-24', 'Свадьба сестры', 'моя сестра Вика сегодня невеста. Вика, Глеб, будьте счастливы']], replies: [['2025-06-29', 'Вика сестра', 'дашка с работы замуж выходит, зовет', 'иди конечно']] });
  assert.match(say(await ask_('за кем замужем моя сестра')), /Глеб/u);
});

test('a line that shares only a small word of the question isn’t called close', async () => {
  const reply = await small({ replies: [['2022-07-22', 'Ines Roy', 'We put your poster in the window', "you didn't! send me a picture"]] })('where did i put my passport');
  assert.ok(reply.kind === 'unknown' && !reply.rest.length, JSON.stringify(reply));
});

test('of a long line under “I don’t know yet” the part with what was asked is shown', () => {
  const life = lifeOf({ notes: [['2024-03-02', 'A long week', `${'We painted the hall and carried boxes all day. '.repeat(8)}The marmot sat by the kitchen window and looked at us.`]], replies: [['2024-05-04', 'Priya Nair', 'marmot', 'what marmot']] });
  const marks = marksOf(undefined);
  const [long, short] = [life.found.find(({ text }) => text.includes('kitchen window')), life.found.find(({ text }) => text.includes('what marmot'))];
  assert.ok(long && short);
  const reply = nearParts('where was the marmot', { kind: 'unknown', why: 'Nothing here says so.', rest: [long, short] }, life, marks);
  assert.ok(reply.kind === 'unknown');
  assert.match(reply.rest[0].text, /^A long week.*…The marmot sat by the kitchen window/u);
  assert.ok(reply.rest[0].text.split(' ').length < 40 && reply.rest[0].day === long.day);
  assert.equal(reply.rest[1], short);
});
