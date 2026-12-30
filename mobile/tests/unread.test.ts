// What a file holds and the app didn't read: an honest count of the messages Ask has no words of, or not all of them. That the
// phone reads WhatsApp from more regions, polls, picture messages and the rest as the toolkit does is in fixtures/formats.json
// (tests/test_more_sources.py, readers.test.ts).
import assert from 'node:assert/strict';
import test from 'node:test';

import { buildLife } from '../src/core/life.ts';
import { leftOutLines } from '../src/core/me.ts';
import { Towns } from '../src/core/places.ts';
import { lifeFromJson, lifeToJson, readFiles, REPLIES_KEPT, REPLY_CHARS, saysNothing, whatsappMessages } from '../src/core/readers.ts';

const towns = new Towns('');
const read = (files: Record<string, unknown>) =>
  readFiles(Object.entries(files).map(([name, data]) => ({ name, read: () => new TextEncoder().encode(typeof data === 'string' ? data : JSON.stringify(data)) })), ['Irene Brooks'], towns);
const herons = (n: number) => Array.from({ length: n }, (_, i) => `On day ${i + 1} we rowed past the old mill and counted herons.`);

test('a message too long for a line is cut, and counted', async () => {
  const long = herons(12).join(' ');
  const life = await read({ 'WhatsApp Chat with Omar Reyes.txt': [
    '3/4/26, 9:00 AM - Omar Reyes: How was the river?', `3/4/26, 9:05 AM - Irene Brooks: ${long}`, '3/4/26, 9:06 AM - Irene Brooks: The boat is dry now', // both in one line: counted once
    `3/4/26, 9:30 AM - Omar Reyes: ${herons(5).join(' ')}`, `3/4/26, 9:31 AM - Omar Reyes: ${herons(5).join(' ')}`, '3/4/26, 9:45 AM - Irene Brooks: Well done', // two that have no room together
    `3/4/26, 11:00 AM - Omar Reyes: ${'\u{1F6A3}'.repeat(REPLY_CHARS)}`, `3/4/26, 1:00 PM - Omar Reyes: ${'x'.repeat(REPLY_CHARS)}`, // just as long as a line
  ].join('\n') });
  assert.deepEqual(life.replies.map((one) => [...one[3]].length), [REPLY_CHARS, 9]);
  assert.equal(life.replies[0][3], long.slice(0, REPLY_CHARS));
  assert.deepEqual([...life.unsaid], [['long messages, or several in a row, that Ask has only the first 400 letters of', 2]]);
});

test('a WhatsApp file copied from another phone in part is read by its own dates', () => {
  const rows = whatsappMessages(['3.2.2026 klo 9.05 - Omar Reyes: Look what Hugo wrote', '[3/2/26, 8:00:07] Hugo Lind: come at nine', ...Array.from({ length: 6 }, (_, i) => `3.2.2026 klo 9.${10 + i} - Irene Brooks: herons ${i}`)].join('\n'));
  assert.equal(rows.filter(([, who]) => who === 'Irene Brooks').length, 6);
});

test('what counts and is not in Ask is said, with its number and why', async () => {
  const said = (n: number, who: string, text: string, more = {}) => ({ id: n, type: 'message', date: `2026-02-03T09:0${n}:00`, from: who, from_id: `user${who.length}`, text, ...more });
  const life = await read({
    'WhatsApp Chat with Omar Reyes.txt': '3/4/26, 9:00 AM - Omar Reyes: <Media omitted>\n3/4/26, 9:01 AM - Omar Reyes: Our boat\n3/4/26, 9:02 AM - Irene Brooks: <Media omitted>',
    'telegram/result.json': { personal_information: { user_id: 12, first_name: 'Irene', last_name: 'Brooks' }, chats: { list: [
      { type: 'saved_messages', id: 1, messages: [said(1, 'Irene Brooks', 'third shelf, blue box')] },
      { name: 'Neighbors', type: 'public_supergroup', id: 2, messages: [said(1, 'Irene Brooks', 'Does anyone sell a crib?'), said(2, 'Hugo Lind', 'I do')] },
      { name: 'Hugo Lind', type: 'personal_chat', id: 3, messages: [said(1, 'Hugo Lind', 'A poem', { forwarded_from: 'Poems' }), said(2, 'Hugo Lind', 'I like it')] },
    ] } },
    'sms.xml': '<smses><sms address="55501" date="1770109200000" type="1" body="Your parcel is here" contact_name="(Unknown)" /><sms address="55501" date="1770109300000" type="3" body="Thank y" contact_name="(Unknown)" /></smses>',
  });
  assert.deepEqual(leftOutLines(life.read, buildLife([], [], [], towns, life).skipped), [
    '1 message of other people in channels, public groups, bots and Saved Messages: Selfkeeper leaves them out',
    '1 text I began and never sent',
    '2 messages of mine in channels, public groups, bots and Saved Messages: they count, and Ask doesn’t have their words',
    '3 messages without words of their own: a picture, a voice message, a sticker, something passed on',
    '1 text with numbers I have no name for: they count, and Ask doesn’t have their words',
  ]);
  assert.deepEqual([...lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(life)))).unsaid], [...life.unsaid]); // kept for the next start
  assert.equal(saysNothing(life), false);
});

test('the oldest lines of a very long life are counted when they go', async () => {
  const at = (i: number) => new Date(Date.UTC(2010, 0, 1) + i * 3600_000).toISOString();
  const lines = Array.from({ length: REPLIES_KEPT + 7 }, (_, i) => { const [day, time] = [at(i).slice(0, 10).split('-'), at(i).slice(11, 16)]; return `${day[2]}/${day[1]}/${day[0]}, ${time} - Omar Reyes: herons ${i}`; });
  const life = await read({ 'WhatsApp Chat with Omar Reyes.txt': lines.join('\n') });
  assert.deepEqual([life.said.length, [...life.unsaid.values()], life.said[0][3]], [REPLIES_KEPT, [7], 'herons 7']);
});
