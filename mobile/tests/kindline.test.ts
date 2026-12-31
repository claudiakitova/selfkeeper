// The line under "I wrote Leo “love you” 16 times" says it and means it (src/core/kindline.ts): no quarrel, no irony, no thank you alone.
// The people and all they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { kindLine, reproaches, saysKind } from '../src/core/kindline.ts';
import { say, small } from './small.ts';

const LOVE = /love you|люблю/iu;
const under = async (question: string, ...replies: [day: string, person: string, theirs: string, mine: string][]) => {
  const reply = await small({ replies, notes: [['2024-12-02', 'Made soup']] })(question);
  assert.equal(reply.kind, 'answer', question);
  return { says: say(reply), lines: reply.kind === 'answer' ? reply.lines.map(({ text }) => text).join(' | ') : '' };
};

test('a thank you is no example of love, and is not counted as it', async () => {
  const { says, lines } = await under('do I love Omar', ['2025-03-03', 'Omar Reyes', 'home', 'love you, drive safe'], ['2026-04-04', 'Omar Reyes', 'took the bins out', 'thanks a lot'], ['2026-04-05', 'Omar Reyes', 'ok', 'thank you'], ['2026-04-06', 'Omar Reyes', 'ok', 'thank you']);
  assert.match(lines, /drive safe/u);
  assert.doesNotMatch(says + lines, /thank/u);
  // asked whether they are grateful, it is what was asked
  const kind = await under('does Priya appreciate me', ['2025-05-05', 'Priya Nair', 'love you', 'aw'], ...['2026-01-01', '2026-01-02', '2026-01-03'].map((day): [string, string, string, string] => [day, 'Priya Nair', 'thank you', 'any time']));
  assert.match(kind.says, /thank you/u);
});

test('a quarrel, irony or a kind word taken back stands under nothing', async () => {
  const { lines } = await under('do I love Vera', ['2025-10-10', 'Vera Holm', 'night', 'love you, sleep tight'], ['2026-06-06', 'Vera Holm', 'i told everyone', 'love you, but how could you do that']);
  assert.match(lines, /sleep tight/u);
  assert.doesNotMatch(lines, /how could/u);
  assert.equal((await under('люблю ли я Лену', ['2026-06-06', 'Лена Орлова', 'опоздаю', 'люблю тебя, но ты никогда не звонишь'])).lines, '');
  for (const text of ['you never listen', 'thanks for nothing', 'ну спасибо', 'как ты мог', 'ты опять опоздал']) assert.equal(reproaches(text), true, text);
  for (const text of ['you never stop, rest a bit', 'thank you for the soup', 'why do you ask', 'ты всегда рядом', 'спасибо за суп']) assert.equal(reproaches(text), false, text);
});

test('turned around it is not the kind word', async () => {
  const { says } = await under('who do I love most', ['2025-05-05', 'Vera Holm', 'hi', 'love you, sleep tight'], ['2025-05-06', 'Vera Holm', 'hi', "I don't love you"], ['2025-05-07', 'Hugo Lind', 'hi', "I don't love you"]);
  assert.match(says, /Vera \(1 time\)/u);
  assert.doesNotMatch(says, /Hugo/u);
  for (const text of ["I don't love you", 'я не люблю тебя', 'я больше не люблю тебя']) assert.equal(saysKind(text, LOVE), false, text);
  for (const text of ['love you', "don't forget I love you", 'не забывай, что я люблю тебя']) assert.equal(saysKind(text, LOVE), true, text);
});

test('a line of a day without a quarrel goes before a newer one', () => {
  const pair = (day: string, said: string) => ({ person: 'Hugo Lind', day, prompt: '', reply: '', said });
  const all = [pair('2026-01-01', 'love you'), pair('2026-02-02', 'you never listen'), pair('2026-02-02', 'love you too')];
  assert.equal(kindLine(all, all, LOVE)?.day, '2026-01-01');
  assert.equal(kindLine(all.slice(1), all.slice(1), LOVE)?.day, '2026-02-02');
});
