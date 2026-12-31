// Which lines may stand under "I'm not sure. These come closest" (src/core/nearenough.ts), and under which of them its talk goes on when I ask
// "why". The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { marksOf } from '../src/core/mywords.ts';
import { nearEnough } from '../src/core/nearenough.ts';
import { withTalk } from '../src/core/thatday.ts';
import { lifeOf, small, type Made } from './small.ts';

const LIFE: Made = {
  people: ['Hugo Lind', 'Priya Nair', 'Omar Reyes', 'Вера Холм'],
  notes: [['2023-06-10', 'The rowing boat', 'Two new oars and a bucket for the leak.'], ['2024-02-02', 'Paint', 'Hall: sand yellow. Kitchen: slate.']],
  diary: [['2024-03-03', 'A slow day at the shop, nobody bought a single lamp.']],
  replies: [
    ['2023-02-07', 'Hugo Lind', 'did you like the concert', 'left at the break, my ears hurt'],
    ['2024-05-05', 'Omar Reyes', 'the van broke down again', 'poor van'],
    ['2024-06-06', 'Вера Холм', 'медленный интернет сегодня', 'у нас тоже'],
    ['2024-08-01', 'Вера Холм', 'забор упал ночью', 'ветер был страшный'],
  ],
  said: [
    ['2023-08-08', 'Hugo Lind', '', 'left my umbrella on the ferry'], ['2024-05-06', 'Omar Reyes', 'Omar Reyes', 'who took the ladder'],
    ['2024-09-09', 'Priya Nair', '', 'the piano is sold, a school in Bergen took it'], ['2024-09-09', 'Priya Nair', 'Priya Nair', 'you loved that piano'], ['2024-09-09', 'Priya Nair', '', 'the new flat has no room for it'],
    ['2024-10-10', 'Hugo Lind', '', 'sat by the piano in the hotel all evening'], ['2024-10-10', 'Hugo Lind', 'Hugo Lind', 'bring me the hotel soap'],
  ],
};
const life = lifeOf(LIFE);
const near = (question: string): string[] => { const { near: is } = nearEnough(question, life, marksOf(life.mine)); return life.found.filter((line) => line.kind !== 'person' && line.kind !== 'messages' && is(line)).map(({ text }) => text); };
const none = (question: string, but: RegExp) => { for (const line of near(question)) assert.doesNotMatch(line, but, question); };

test('a line that shares only how something is, or a word that means another thing in it, is not near', () => {
  none('why is my boat so slow', /slow day/u);
  none('почему моя лодка такая медленная', /интернет/u);
  none('why did the kitchen window break', /van/u);
  none('what did I paint in the bathroom at night', /oars|van|umbrella/u);
});

test('a true line that shares one word stays, when it is the thing I ask about', () => {
  assert.ok(near('why did my umbrella disappear').some((line) => /ferry/u.test(line)));
  assert.ok(near('what happened to my umbrella').some((line) => /ferry/u.test(line)));
  assert.ok(near('почему сломался забор').some((line) => /упал ночью/u.test(line)));
  assert.ok(near('what color is the hall').some((line) => /sand yellow/u.test(line)));
});

test('in a long message what I ask about has to stand together', () => {
  const talk = 'The tide was low, so we walked to the lighthouse and back, and Omar told the whole way about his new job at the harbor office and the two people he shares a desk with. ';
  const long = (end: string) => { const its = lifeOf({ people: ['Omar Reyes', 'Hugo Lind'], said: [['2024-04-04', 'Hugo Lind', 'Hugo Lind', `${talk}${talk}Then it rained and we ate soup in the car with the windows closed until six. ${end}`]] }); return { its, line: its.found.find(({ text }) => text.includes('tide'))! }; };
  const near_ = (end: string) => { const { its, line } = long(end); return nearEnough('why is Omar’s guitar so loud', its, marksOf(its.mine)).near(line); };
  assert.ok(!near_('There was a guitar in the window of a shop, and we did not go in, because nobody of us had any money left by then.'));
  assert.ok(near_('Omar bought an amplifier for his guitar, so it is loud enough for the whole street.'));
});

test('a month that a line names counts, also when the line is from another time', () => {
  const its = lifeOf({ people: ['Priya Nair'], said: [['2024-11-02', 'Priya Nair', 'Priya Nair', 'the regatta is in June, put it down'], ['2024-11-09', 'Priya Nair', 'Priya Nair', 'my tooth again']] });
  const { near: is } = nearEnough('why am I going to Priya in June', its, marksOf(its.mine));
  assert.deepEqual(its.found.filter((line) => line.kind === 'chat' && is(line)).map(({ text }) => /regatta|tooth/u.exec(text)?.[0]), ['regatta']);
});

test('a line in the other language stays, though a word of the question is in no table', () => {
  assert.ok(near('почему я продала пианолу').every((line) => /sold/u.test(line)));
  const its = lifeOf({ people: ['Hugo Lind'], said: [['2024-05-05', 'Hugo Lind', '', 'sold the dinghy on Friday']] });
  assert.ok(nearEnough('почему я продала шлюпку', its, marksOf(its.mine)).near(its.found.find(({ text }) => text.includes('dinghy'))!));
});

test('without a why one word of mine may be the answer, and only a color, a size or a word of every day is not', () => {
  assert.ok(near('who broke the kitchen window').some((line) => /van/u.test(line)));
  none('who has a slow canoe', /slow day/u);
  none('у кого медленная лодка', /интернет/u);
});

test('words of every day are no reason alone', () => {
  for (const question of ['why was I at work that day', 'why did I have no money that year', 'почему я была дома вечером']) assert.deepEqual(near(question), [], question);
});

test('a word is read by what it does in the question', () => {
  const does = (question: string) => Object.fromEntries(nearEnough(question, life, marksOf(life.mine)).weighed.map((one) => [one.part.stem, one.does]));
  assert.equal(does('why did my umbrella disappear').disappear, 'does');
  assert.ok(Object.values(does('why does my family laugh')).includes('thing'), '"family" ends like "quickly" and is no way of doing it');
  assert.ok(!Object.keys(does('на кого похож Хьюго')).some((stem) => stem.startsWith('ког')), '«кого» only asks');
});

test('under a "why" the talk goes on under the line that is about it, and not under another with one word of it', () => {
  const question = 'why did I sell the piano';
  const [sold, hotel] = ['piano is sold', 'sat by the piano'].map((words) => life.found.find(({ text }) => text.includes(words))!);
  const its = withTalk(question, [sold, hotel], life, marksOf(life.mine));
  assert.ok(its[0].on.some(({ text }) => /no room/u.test(text)), 'the reason stands two messages later');
  assert.deepEqual(its[1].on, []);
});

test('nothing near leaves the page that says nothing was found', async () => {
  const reply = await small(LIFE)('why is my boat so slow at night');
  assert.ok(reply.kind === 'unknown' && reply.rest.every(({ text }) => /boat/u.test(text)));
  const none_ = await small(LIFE)('why is the sea so salty');
  assert.ok(none_.kind === 'unknown' && none_.rest.length === 0);
});

test('"why is it green" is not told by a line that has the thing and no green', () => {
  const some = { today: '2026-12-26', people: ['Vera Holm', 'Вера Холм'], replies: [['2019-10-09', 'Vera Holm', 'my scarf is still at your place, the scarf with the hole', 'I will bring the scarf'], ['2019-10-19', 'Вера Холм', 'мой шарф остался у тебя, шарф с дыркой', 'привезу шарф']] } as Made;
  const its = lifeOf(some);
  for (const [question, is] of [['why is vera’s scarf green', false], ['почему у веры зелёный шарф', false], ['where is vera’s scarf', true]] as const) {
    const { near: isNear } = nearEnough(question, its, marksOf(its.mine));
    assert.equal(its.found.some((line) => /scarf|шарф/u.test(line.text) && isNear(line)), is, question);
  }
});
