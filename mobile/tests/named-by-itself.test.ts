// Whom Ask names when I asked for nobody. "What was 2024 like?" is answered with whom I wrote with most, and "Who is my best friend?" too:
// there the app chooses the name, so it is never someone who passed away or whom I keep out, but the next one. "Who did I write with most?"
// asks for people, and gets all of them (tests/marks.test.ts: the owner's decision of Dec 21, 2026).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lifeSoFar } from '../src/core/moments.ts';
import { withDied } from '../src/core/over.ts';
import { buildLife } from '../src/core/life.ts';
import { FileLife } from '../src/core/readers.ts';
import { say, small, towns, type Made } from './small.ts';

const PRIYA = 'Priya Nair';
const HUGO = 'Hugo Lind';
const VERA = 'Vera Holm';
/** I wrote with Priya far more than with Hugo, and with Vera a little. */
const made = (mine: Record<string, string> = {}): Made => ({
  mine, people: [PRIYA, HUGO, VERA], homes: [], today: '2027-01-05',
  notes: [['2024-03-09', 'Bought a red kayak'], ['2024-06-10', 'Swam across the lake']],
  replies: [['2024-04-02', PRIYA, 'is the soup ready', 'almost, ten minutes'], ['2024-04-03', HUGO, 'is the tent dry', 'still a bit wet'], ['2024-04-04', HUGO, 'and now', 'yes, dry']],
  talk: [['2024-04', PRIYA, 900], ['2024-04', HUGO, 90], ['2024-05', PRIYA, 700], ['2024-05', VERA, 30], ['2024-08', HUGO, 60]],
});
const [gone, quiet] = [{ [`person:${PRIYA}:gone`]: 'March 2026' }, { [`person:${PRIYA}:quiet`]: 'yes' }];
const all = { ...gone, [`person:${HUGO}:quiet`]: 'yes', [`person:${VERA}:quiet`]: 'yes' };
const YEAR = ['What was 2024 like?', 'my 2024', 'Каким был 2024 год?'];
const MONTH = ['What happened in April 2024?', 'что было в апреле 2024'];

test('what a year or a month was like names whom I wrote with, and never someone who passed away or whom I keep out', async () => {
  for (const question of [...YEAR, ...MONTH]) assert.match(say(await small(made())(question)), /Priya/u, question);
  for (const mine of [gone, quiet]) for (const question of [...YEAR, ...MONTH]) {
    const reply = await small(made(mine))(question);
    assert.match(say(reply), /Hugo/u, question);
    assert.doesNotMatch(say(reply), /Priya/u, question);
    // nor does a line that counts messages, under it
    if (reply.kind === 'answer') for (const line of [...reply.lines, ...reply.rest]) assert.ok(!(line.kind === 'messages' && line.text.includes('Priya')), `${question}: ${line.text}`);
  }
});

test('when nobody is left nothing is said about it', async () => {
  for (const question of [...YEAR, ...MONTH]) assert.doesNotMatch(say(await small(made(all))(question)), /Priya|Hugo|Vera|wrote (?:most )?with|переписк/u, question);
});

test('my best friend is never guessed to be one of them', async () => {
  for (const question of ['Who is my best friend?', 'кто мой лучший друг']) {
    assert.match(say(await small(made())(question)), /Priya/u, question);
    for (const mine of [gone, quiet]) assert.doesNotMatch(say(await small(made(mine))(question)), /Priya/u, question);
  }
});

test('asked for people, or for one by name, I get them as before', async () => {
  for (const mine of [gone, quiet]) {
    assert.match(say(await small(made(mine))('Who did I write with most in 2024?')), /^In 2024 I wrote most with Priya Nair/u);
    assert.match(say(await small(made(mine))('Who did I write with in April 2024?')), /Priya/u);
    assert.match(say(await small(made(mine))('How many messages with Priya in 2024?')), /Priya Nair and I wrote 1,600 messages/u);
  }
});

test('the person I wrote with most, on My life so far, is not one a note of mine says has died', () => {
  const life = (title: string) => {
    const files = new FileLife();
    for (const [name, messages] of [[PRIYA, 900], [HUGO, 90]] as const) files.people.set(name, { first: '2019-01-01', last: '2024-05-01', messages, mine: messages / 2 });
    files.talk.set('2024-04', new Map([[PRIYA, 900], [HUGO, 90]]));
    const built = buildLife([], [{ id: 'one', date: '2024-05-04', title, note: '' }], [], towns, files);
    return lifeSoFar(built, new Map(), withDied({}, built, files))?.closest?.name;
  };
  assert.equal(life('Bought a red kayak'), PRIYA);
  assert.equal(life('Priya died this morning'), HUGO);
});
