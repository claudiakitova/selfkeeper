// Diaries, more chats, films and books (src/core/sources.ts: MORE_SOURCES): each has steps, a name in every list, and says how
// far it goes by itself, also when two of a kind fill one list of my months together. Every name here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { whatCame } from '../src/core/came.ts';
import { buildLife } from '../src/core/life.ts';
import { keptKinds, kindWords } from '../src/core/me.ts';
import { holdings } from '../src/core/newer.ts';
import { Towns } from '../src/core/places.ts';
import { alsoIn, building } from '../src/core/progress.ts';
import { FileLife, readFiles, type ExportFile } from '../src/core/readers.ts';
import { waitWords } from '../src/core/renew.ts';
import { chatWhere } from '../src/core/said.ts';
import { ALL_SOURCES, asksForIt, MORE_SOURCES, SOURCES, WAITS } from '../src/core/sources.ts';

const towns = new Towns('');
const file = (name: string, what: unknown): ExportFile => ({ name, read: () => new TextEncoder().encode(typeof what === 'string' ? what : JSON.stringify(what)) });
const claude = file('claude/conversations.json', [
  { uuid: 'c1', name: 'Glaze for a bowl', created_at: '2025-02-03T10:00:00Z', updated_at: '2025-02-04T10:00:00Z', chat_messages: [{ sender: 'human', text: 'Which glaze?' }] },
  { uuid: 'c2', name: 'Soup', created_at: '2026-10-05T10:00:00Z', updated_at: '2026-10-05T10:00:00Z', chat_messages: [{ sender: 'human', text: 'Soup?' }] },
]);
const chatgpt = file('chatgpt/conversations.json', [{ title: 'Trains', create_time: 1672920000, update_time: 1672920000, mapping: {} }]);
const journal = file('dayone/Journal.json', { entries: [{ uuid: 'A1', creationDate: '2024-06-14T12:00:00Z', timeZone: 'UTC', text: 'We swam.' }] });
const snaps = file('snap/json/chat_history.json', { 'leo.hart': [{ From: 'leo.hart', 'Media Type': 'TEXT', Created: '2024-01-20 06:33:05 UTC', Content: 'Soup tonight?', IsSender: false }, { From: 'irene.b', 'Media Type': 'TEXT', Created: '2024-01-20 06:34:05 UTC', Content: 'Yes', IsSender: true }] });
const read = (...files: ExportFile[]) => readFiles(files, [], towns);

test('each of them has steps, a wait the lists know, and a name of its own', () => {
  const waits = WAITS.flatMap((one) => one.waits);
  assert.equal(new Set(ALL_SOURCES.map(({ id }) => id)).size, ALL_SOURCES.length);
  for (const source of MORE_SOURCES) {
    assert.ok(waits.includes(source.wait), source.name);
    assert.ok(source.steps.length >= 2 && source.again.steps.length >= 1 && source.reads.length >= 1, source.name);
    assert.ok(source.now || asksForIt(source) || source.wait === 'Ready in minutes', `${source.name}: its copy is made here or asked for`);
    // but in the names of a service's own buttons and pages
    const said = [source.gives, ...source.steps, ...(source.notes ?? []), ...source.again.steps].join(' ').replace(/"[^"]*"/gu, '');
    assert.doesNotMatch(said, /—|\byour\b/u, source.name);
    assert.ok(waitWords(source));
    for (const what of source.reads) assert.doesNotMatch(kindWords(what, 1), /undefined|entries|chats\b/u, what);
  }
});

test('they don’t count in "5 of 13 services", and are said beside them', async () => {
  const life = buildLife([], [], [], towns, await read(claude, journal, snaps));
  const built = building(life.read, false, {});
  assert.equal(built.total, SOURCES.length + 1);
  assert.equal(built.done, 1, 'Claude is one of the thirteen');
  assert.equal(alsoIn(life.read), 'Also in: Day One and Snapchat.');
});

test('a life with only a diary has its months', async () => {
  const life = buildLife([], [], [], towns, await read(journal));
  assert.deepEqual([...life.months.keys()], ['2024-06']);
  assert.deepEqual(keptKinds(life).map(({ line, from }) => [line, from]), [['1 entry in Day One, Jun 2024', 'From Day One']]);
});

test('two AIs in one list: each says how far its own copy goes', async () => {
  const files = await read(claude, chatgpt);
  const lines = keptKinds(buildLife([], [], [], towns, files)).map(({ line }) => line);
  assert.deepEqual(lines, ['1 chat with ChatGPT, Jan 2023', '2 chats with Claude, Feb 2025 to Oct 2026']);
  const held = holdings(files, [], '2026-12-26', {});
  assert.deepEqual(held.map(({ id, last }) => [id, last]).sort(), [['chatgpt', '2023-01-05'], ['claude', '2026-10-05']]);
});

test('what came in is said by its own name', async () => {
  const none = new FileLife();
  const line = async (...files: ExportFile[]) => whatCame(none, await read(...files)).line ?? '';
  assert.match(await line(claude), /2 chats with Claude/u);
  assert.match(await line(claude, chatgpt), /3 chats with an AI/u);
  assert.match(await line(journal), /1 diary entry/u);
});

test('a chat there is a chat with them, and where it was is said', async () => {
  const files = await read(snaps);
  assert.equal(chatWhere(files, 'leo.hart'), 'on Snapchat');
  assert.equal(files.people.get('leo.hart')?.messages, 2);
});

test('where I wrote it: a Journey entry has its place, and one without a place has none', async () => {
  const found = new Towns('Lisbon\t38.7223\t-9.1393\tPortugal\t545000\n');
  const entry = (n: number, lat: number, lon: number, text = 'A day') => file(`journey/${n}-3fe8fd2121c01e26.json`, { text, date_journal: n, id: String(n), timezone: 'UTC', lat, lon });
  const life = await readFiles([entry(1718445600000, 38.72, -9.14), entry(1718532000000, 1.7976931348623157e308, 1.7976931348623157e308), entry(1718618400000, 0, 0)], [], found);
  assert.equal(life.read.get('Journey entries'), 3);
  assert.deepEqual([...life.located.values()].flatMap((days) => [...days.keys()]), ['2024-06-15']);
});

test('the words of an old Snapchat file, and a Journal without its outer folder', async () => {
  const old = file('snap/json/chat_history.json', {
    'Received Saved Chat History': [{ From: 'leo.hart', 'Media Type': 'TEXT', Created: '2021-05-01 10:00:00 UTC', Text: 'Home yet?' }],
    'Sent Saved Chat History': [{ To: 'leo.hart', 'Media Type': 'TEXT', Created: '2021-05-01 10:05:00 UTC', Text: 'Almost, I&#39;m on the bus' }],
  });
  assert.equal((await read(old)).replies[0][3], "Almost, I'm on the bus");
  const page = "<html><body><div class=\"pageHeader\">Saturday, 4 May 2024</div><div class='title'>The lake</div><div class='bodyText'><p>We swam.</p></div></body></html>";
  const life = await read(file('Entries/2024-05-04_The lake.html', page), file('Entries/Another page.html', '<html><body>Not from Journal</body></html>'));
  assert.deepEqual([...life.diary.values()].flat(), [['2024-05-04', 'The lake\nWe swam.']]);
  assert.equal(life.read.get('Journal entries'), 1);
});
