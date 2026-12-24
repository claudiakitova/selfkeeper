// Messages that no reply of mine goes with (src/core/said.ts): kept by the readers, found by Ask, and out of everything
// that goes by my replies.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { FileLife, latestReplies, lifeFromJson, lifeToJson, SAID_KEPT } from '../src/core/readers.ts';
import { chatWhere, chatWith, groupsWith, readSaid, saidLine, wroteToMe, type Said } from '../src/core/said.ts';
import { pairs } from '../src/core/twin.ts';
import { buildLife } from '../src/core/life.ts';

const at = (day: string, time: string) => Date.parse(`${day}T${time}:00Z`) / 1000;

test('what I never answered and what I wrote first are kept, a burst a line; an answered one is a reply', () => {
  const life = new FileLife();
  life.conversation('Paul Reed', [
    ['2026-03-01', false, 'Can you bring the ladder?', at('2026-03-01', '10:00')],
    ['2026-03-01', false, 'The long one', at('2026-03-01', '10:02')],
    ['2026-03-05', true, 'Sorry, only saw this now', at('2026-03-05', '09:00')], // four days later: not its answer
    ['2026-03-05', true, 'Still need it?', at('2026-03-05', '09:01')],
    ['2026-03-05', false, 'No, thanks', at('2026-03-05', '12:00')],
    ['2026-03-05', true, 'Good', at('2026-03-05', '12:01')],
    ['2026-03-05', true, 'See you Sunday', at('2026-03-05', '12:02')],
    ['2026-03-08', false, 'I will pick you up at ten', at('2026-03-08', '08:00')],
    ['2026-03-08', true, '', at('2026-03-08', '08:01')], // a thumbs up: no words
  ]);
  assert.deepEqual(life.replies, [['2026-03-05', 'Paul Reed', 'No, thanks', 'Good\nSee you Sunday']]);
  assert.deepEqual(life.said, [
    ['2026-03-01', 'Paul Reed', 'Paul Reed', 'Can you bring the ladder?\nThe long one'],
    ['2026-03-05', 'Paul Reed', '', 'Sorry, only saw this now\nStill need it?'],
    ['2026-03-08', 'Paul Reed', 'Paul Reed', 'I will pick you up at ten'],
  ]);
  life.conversation('an unknown number', [['2026-03-01', false, 'Your code is 1234', null]]);
  assert.equal(life.said.length, 3, 'a number without a name stays out');
  life.inGroup('Choir (group)', [['2026-03-02', 'Paul Reed', 'Tonight at 7', 1], ['2026-03-02', 'Paul Reed', 'Bring water', 2], ['2026-03-02', '', 'I come', 3]]);
  assert.deepEqual(life.said.slice(3), [['2026-03-02', 'Choir (group)', 'Paul Reed', 'Tonight at 7\nBring water'], ['2026-03-02', 'Choir (group)', '', 'I come']]);
  assert.deepEqual(lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(life)))).said, life.said);
});

test('a line says who wrote it and where, and is read back', () => {
  const lines: [Said, string][] = [
    [['2026-03-01', 'Paul Reed', 'Paul Reed', 'At ten'], 'Paul Reed: “At ten”'],
    [['2026-03-01', 'Paul Reed', '', 'At ten'], 'Me to Paul Reed: “At ten”'],
    [['2026-03-01', 'Choir (group)', 'Paul Reed', 'At ten'], 'Paul Reed in Choir: “At ten”'],
    [['2026-03-01', 'Choir (group)', '', 'At ten'], 'Me in Choir: “At ten”'],
  ];
  for (const [said, line] of lines) assert.equal(saidLine(said), line);
  assert.deepEqual(lines.map(([, line]) => readSaid(line)), [
    { by: 'Paul Reed', to: null, group: null, words: 'At ten' },
    { by: null, to: 'Paul Reed', group: null, words: 'At ten' },
    { by: 'Paul Reed', to: null, group: 'Choir', words: 'At ten' },
    { by: null, to: null, group: 'Choir', words: 'At ten' },
  ]);
  assert.equal(readSaid('Paul Reed: “At ten” Me: “Good”'), null);
});

test('Ask finds a message I never answered, one I sent first and one from a group', async () => {
  const files = new FileLife();
  const say = (day: string, person: string, mine: boolean) => files.message(day, person, mine);
  for (const n of [1, 2, 3]) say(`2026-03-0${n}`, 'Paul Reed', n === 2);
  say('2026-03-04', 'Choir (group)', false);
  files.conversation('Paul Reed', [
    ['2026-03-01', false, 'I will pick you up on Saturday at ten', at('2026-03-01', '10:00')],
    ['2026-03-20', true, 'Where did you put the ladder?', at('2026-03-20', '10:00')],
  ]);
  files.inGroup('Choir (group)', [['2026-03-04', 'Anna Berg', 'The concert moved to the library', 1]]);
  const life = buildLife([], [], [], null as never, files);
  const at_ = lifeToAsk({ life, files, notes: [], mine: {}, today: '2026-04-01', name: null, records: records(files, life), pairs: pairs(files) });
  const shown = async (question: string) => {
    const { reply, matches } = await firstAnswer(question, at_);
    return JSON.stringify([reply, matches]);
  };
  assert.match(await shown('When is Paul picking me up?'), /pick you up on Saturday at ten/);
  assert.match(await shown('What did Paul write to me?'), /pick you up on Saturday at ten/);
  assert.match(await shown('ladder'), /I wrote to Paul Reed: “Where did you put the ladder/);
  assert.match(await shown('What did I write to Paul?'), /^\[\{"kind":"answer","say":"I wrote to Paul Reed on Mar 20, 2026: “Where did you put the ladder/);
  assert.match(await shown('What did I write to Paul about the ladder?'), /I wrote to Paul Reed on Mar 20, 2026/);
  assert.match(await shown('What did I say to Paul about the boat?'), /Nothing I wrote to Paul says that/);
  assert.match(await shown('Where is the concert?'), /moved to the library/);
});

test('their words to me, answered or not, by day; a group is not to me', () => {
  const answered = [{ day: '2026-03-05', person: 'Paul Reed', said: 'No, thanks', reply: 'Good' }];
  const all = wroteToMe(answered, [['2026-03-08', 'Paul Reed', 'Paul Reed', 'At ten'], ['2026-03-01', 'Paul Reed', '', 'Hey'], ['2026-03-02', 'Paul Reed', 'Paul Reed', 'First'], ['2026-03-09', 'Choir (group)', 'Paul Reed', 'Tonight']]);
  assert.deepEqual(all.map((pair) => pair.said), ['First', 'No, thanks', 'At ten']);
  assert.equal(wroteToMe(answered, []), answered);
});

test('the latest are kept, and a full list costs Ask little', async () => {
  const said = Array.from({ length: SAID_KEPT + 5000 }, (_, n): Said => [new Date(Date.UTC(2010, 0, 1 + (n % 5800))).toISOString().slice(0, 10), `Person ${n % 400}`, n % 3 ? `Person ${n % 400}` : '', `About the boat ${n} and the lake near house ${n % 97}`]);
  const kept = latestReplies(said, SAID_KEPT);
  assert.equal(kept.length, SAID_KEPT);
  const files = new FileLife();
  files.said = kept;
  files.replies = Array.from({ length: 20000 }, (_, n) => [new Date(Date.UTC(2010, 0, 1 + (n % 5800))).toISOString().slice(0, 10), `Person ${n % 400}`, `Did you see the boat ${n}?`, `Yes, near house ${n % 89}`]);
  for (let n = 0; n < 400; n++) files.message('2020-01-01', `Person ${n}`, false);
  const life = buildLife([], [], [], null as never, files);
  const start = performance.now();
  const at_ = lifeToAsk({ life, files, notes: [], mine: {}, today: '2026-04-01', name: null, records: records(files, life), pairs: pairs(files) });
  await firstAnswer('Who wrote about the lake?', at_);
  const first = performance.now() - start;
  const again = performance.now();
  await firstAnswer('What did Person 7 write?', at_);
  console.log(`first question ${Math.round(first)} ms, the next ${Math.round(performance.now() - again)} ms`);
  assert.ok(first < 6000, `${Math.round(first)} ms`);
});

test('what is kept of a chat, to see who someone is: the latest first, where it was, and the groups they are in', () => {
  const life = new FileLife();
  life.replies = [['2026-03-05', 'Anna', 'Are you coming?', 'Yes, at six', '2026-03-04'], ['2026-03-05', 'Paul Reed', 'Hi', 'Hello']];
  life.said = [['2026-02-01', 'Anna', 'Anna', 'It is Anna from the choir'], ['2026-03-09', 'Anna', '', 'Did you get home?'], ['2026-03-02', 'Choir (group)', 'Anna', 'Tuesday?'], ['2026-03-02', 'Choir (group)', '', 'Fine']];
  assert.deepEqual(chatWith(life, 'Anna'), [
    { day: '2026-03-09', days: ['2026-03-09'], lines: [{ by: '', text: 'Did you get home?' }] },
    { day: '2026-03-05', days: ['2026-03-04', '2026-03-05'], lines: [{ by: 'Anna', text: 'Are you coming?' }, { by: '', text: 'Yes, at six' }] },
    { day: '2026-02-01', days: ['2026-02-01'], lines: [{ by: 'Anna', text: 'It is Anna from the choir' }] },
  ]);
  assert.deepEqual(chatWith(life, 'Nobody'), []);
  assert.deepEqual([groupsWith(life, 'Anna'), groupsWith(life, 'Paul Reed')], [['Choir'], []]);
  for (const what of ['Instagram chats', 'WhatsApp chats', 'text messages']) life.hold(what, '2026-03-05', ['Anna']);
  life.hold('text messages', '2026-03-05', ['Paul Reed']);
  assert.deepEqual(['Anna', 'Paul Reed', 'Nobody'].map((name) => chatWhere(life, name)), ['on WhatsApp and Instagram and by text', 'by text', '']);
});
