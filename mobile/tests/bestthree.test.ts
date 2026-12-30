// What is shown under "This comes closest" (src/core/bestthree.ts): the best three of what the rules and the word search have. The people and
// the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { small, type Ask, type Made } from './small.ts';

const LIFE: Made = {
  people: ['Hugo Lind', 'Priya Nair', 'Omar Reyes', 'Вера Холм'],
  notes: [['2022-05-02', 'Shoes for the course in the garden', 'Size 41.'], ['2023-09-09', 'Boat', 'The mast is new, the course to the island takes an hour.']],
  posts: [['2023-07-07', 'the fair was loud and wonderful']],
  replies: [
    ['2023-04-02', 'Hugo Lind', 'thats a lot for a fence', 'its a long fence'],
    ['2023-05-20', 'Вера Холм', 'дорого вышел забор', 'зато дубовый забор'],
    ['2024-04-04', 'Вера Холм', 'лодка ещё стоит у причала?', 'лодку забрал сын'],
    ['2024-08-08', 'Priya Nair', 'happy birthday to my little brother', 'how old is he now'],
    ['2024-11-05', 'Omar Reyes', 'how is the kitchen', 'the oven door fell off'],
    ['2025-02-02', 'Omar Reyes', 'the wifi password is plum4tree', 'thanks'],
  ],
  said: [
    ['2023-04-01', 'Hugo Lind', '', 'the carpenter wants 900 for the fence'],
    ['2023-05-18', 'Вера Холм', '', 'за забор просят 40 тысяч'],
    ['2023-08-20', 'Priya Nair', '', 'sold the piano to a school in Bergen'],
    ['2024-05-03', 'Priya Nair', '', 'the glass broke, all over the floor'],
    ['2024-06-11', 'Hugo Lind', '', 'tom and i broke up on sunday'],
    ['2024-06-12', 'Вера Холм', '', 'мы с Томом расстались в воскресенье'],
  ],
};
const ask = small(LIFE);
/** The lines under a question that has no answer. */
async function shown(question: string, of: Ask = ask): Promise<string[]> {
  const reply = await of(question);
  assert.equal(reply.kind, 'unknown', question);
  return reply.kind === 'unknown' ? reply.rest.map((line) => line.text) : [];
}

test('the line the search puts first comes in, and stands first', async () => {
  const fence = await shown('how much was the fence');
  assert.match(fence[0], /carpenter wants 900/);
  assert.ok(fence.some((line) => /a lot for a fence/.test(line)), 'what the rule had is still there');
  assert.match((await shown('сколько стоил забор'))[0], /просят 40 тысяч/);
});

test('three at most, none of them twice, and none that has nothing of the question while another has', async () => {
  for (const question of ['how much was the fence', 'сколько стоил забор']) {
    const lines = await shown(question);
    assert.ok(lines.length > 0 && lines.length <= 3 && new Set(lines).size === lines.length, `${question}: ${lines.length}`);
    assert.ok(lines.every((line) => /fence|забор/.test(line)), `${question}: ${lines.join(' / ')}`);
  }
});

test('what a rule for this very question chose stays, and a line of the day asked about goes first', async () => {
  const flat = small({ ...LIFE, notes: [...LIFE.notes!, ['2025-06-02', 'the new flat', 'the landlady is called Ingrid and keeps bees']] });
  assert.match((await shown('who is my landlord', flat))[0] ?? '', /Ingrid/);
  const soup = small({ ...LIFE, said: [...LIFE.said!, ['2021-05-09', 'Hugo Lind', '', 'soup again, and it rained'], ['2022-05-03', 'Hugo Lind', '', 'i ate two bowls of soup in the soup bar']] });
  assert.match((await shown('what soup did i eat on May 9, 2021', soup))[0] ?? '', /it rained/);
});

test('the same said to two people is shown once', async () => {
  const twice = small({ ...LIFE, said: [...LIFE.said!, ['2023-04-01', 'Omar Reyes', '', 'the carpenter wants 900 for the fence']] });
  assert.equal((await shown('how much was the fence', twice)).filter((line) => /carpenter/.test(line)).length, 1);
});

test('a card that counts our messages is no line that comes close', async () => {
  for (const question of ['what did hugo wear at the fair', 'what did priya say about the piano', 'what did omar say about the wall', 'кто менял замок'])
    for (const line of await shown(question)) assert.doesNotMatch(line, /\d+ (?:messages|сообщ)/, question);
  assert.match((await shown('what did priya say about the piano'))[0], /sold the piano/);
});

test('where nothing has a word of it, nothing is shown', async () => {
  for (const question of ['кто менял замок', 'what did omar say about the wall', 'how old is Priya', 'сколько лет Прие']) assert.deepEqual(await shown(question), [], question);
});

test('a parting stands under a question about it, not under a broken arm', async () => {
  for (const question of ['when did i break my arm', 'which arm did i break']) for (const line of await shown(question)) assert.doesNotMatch(line, /broke up|расстались/, question);
  assert.ok((await shown('why did tom and i break up')).some((line) => /broke up/.test(line)));
});

test('the search brings in no death that wasn’t asked for, no password, and nobody and no month that I keep out', async () => {
  const guarded: Made = { ...LIFE,
    replies: [...LIFE.replies!, ['2025-03-03', 'Omar Reyes', 'the password for the greenhouse is plum4tree', 'thanks'], ['2024-03-03', 'Hugo Lind', 'my uncle passed away, he had a violin', 'i am so sorry']],
    said: [...LIFE.said!, ['2023-05-05', 'Vera', '', 'the canoe is under the bridge'], ['2021-06-06', 'Omar Reyes', '', 'the ladder is at the station']],
  };
  const questions = ['who built the greenhouse', 'who tuned the violin', 'who painted the canoe', 'who painted the ladder'];
  const their = [/plum4tree/, /passed away/, /canoe/, /ladder/];
  const free = small({ ...guarded, people: [...LIFE.people!, 'Vera'] });
  for (const i of [2, 3]) assert.ok((await shown(questions[i], free)).some((line) => their[i].test(line)), `${questions[i]}: shown while nothing is kept out`);
  const kept = small({ ...guarded, people: [...LIFE.people!, 'Vera'], mine: { 'person:Vera:quiet': 'yes', 'care:2021-06': 'yes' } });
  for (const [i, question] of questions.entries()) assert.ok(!(await shown(question, kept)).some((line) => their[i].test(line)), question);
});

test('what is told as an answer stays as it was', async () => {
  const oven = await ask('where is the oven');
  assert.ok(oven.kind === 'answer' && /oven door fell off/.test(oven.say));
  const tom = await ask('почему мы с Томом расстались');
  assert.ok(tom.kind === 'answer' && /расстались в воскресенье/.test(tom.say));
});
