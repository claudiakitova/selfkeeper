// Two copies of the same service on the phone: what both hold counts once, and what only one holds stays. The copies are
// made up (tests/newer_life.py); the answers are the toolkit's (fixtures/newer.json.gz, from scripts/make_fixtures.py).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { Towns } from '../src/core/places.ts';
import { chatEnds, holdings, whatIsNew } from '../src/core/newer.ts';
import { joinSame } from '../src/core/same.ts';
import { FileLife, lifeFromJson, lifeToJson, readFiles, type ExportFile } from '../src/core/readers.ts';

const fixture = (name: string) => gunzipSync(readFileSync(new URL(name, import.meta.url))).toString('utf8');
const towns = new Towns(fixture('../assets/towns.tsv.gz'));

type Copy = Record<string, string>;
const { copies, cases, 'june snapshot': june } = JSON.parse(fixture('fixtures/newer.json.gz')) as {
  copies: Record<string, Copy>;
  cases: { name: string; copies: string[]; life: Record<string, unknown> }[];
  'june snapshot': Record<string, unknown>;
};
const KINDS = ['me', 'visits', 'sent', 'talk', 'people', 'posts', 'notes', 'work', 'music', 'watched', 'books', 'calendar', 'kept', 'searches', 'asked', 'hours',
  'moods', 'diary', 'stories', 'comments', 'periods', 'sleep', 'steps', 'replies', 'told_homes', 'told_trips', 'undated_books', 'held', 'located'];

const files = (copy: Copy, folder: string): ExportFile[] => Object.entries(copy).map(([name, words]) => ({ name: `${folder}/${name}`, read: () => new TextEncoder().encode(words) }));
/** The toolkit reads a folder's files in the order of their paths, part by part. */
const inOrder = (all: ExportFile[]) => {
  const key = ({ name }: ExportFile) => name.split('/').join('\u0001');
  return [...all].sort((a, b) => (key(a) < key(b) ? -1 : 1));
};
const read = (...all: ExportFile[][]) => readFiles(inOrder(all.flat()), [], towns);
const plain = (life: FileLife) => JSON.parse(JSON.stringify(lifeToJson(life))) as Record<string, unknown>;

for (const { name, copies: order, life } of cases) {
  test(`copies read together, as on a computer: ${name}`, async () => {
    const mine = plain(await read(...order.map((copy, n) => files(copies[copy], `${n} ${copy}`))));
    for (const key of KINDS) assert.deepEqual(mine[key], life[key], `${name}: ${key}`);
    const counts = (pairs: unknown) => (pairs as [string, number][]).filter(([what]) => what !== 'trips');
    assert.deepEqual(counts(mine.read), counts(life.read), `${name}: read`);
  });
}

/** A life as numbers and lines, without the order they were found in; sums are rounded, since the order changes their last digit. */
function holds(life: FileLife): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of ['visits', 'talk', 'music', 'watched', 'searches', 'hours', 'sleep', 'steps', 'located'] as const) {
    for (const [month, counter] of life[key]) for (const [what, n] of counter) if (n) out[`${key} ${month} ${what}`] = Math.round(n * 1000) / 1000;
  }
  for (const key of ['posts', 'notes', 'work', 'books', 'calendar', 'kept', 'asked', 'moods', 'diary', 'stories', 'comments', 'periods'] as const) {
    for (const [month, items] of life[key] as Map<string, unknown[]>) out[`${key} ${month}`] = items.map((item) => JSON.stringify(item)).sort();
  }
  for (const [person, card] of life.people) out[`person ${person}`] = { ...card };
  for (const [month, n] of life.sent) out[`sent ${month}`] = n;
  out.replies = life.replies.map((reply) => JSON.stringify(reply)).sort();
  out.read = Object.fromEntries([...life.read].filter(([what]) => !['trips', 'snapshots from a computer', 'location history files'].includes(what)).sort());
  return out;
}

const snapshot = (data: unknown, name = 'my-life.selfkeeper.json'): ExportFile[] => [{ name, read: () => new TextEncoder().encode(JSON.stringify(data)) }];

test('a newer copy on top of the file from my computer', async () => {
  // Leo wrote me in one chat on Telegram and one on Messenger, so his numbers in the computer's file are of both
  const whole = holds(await read(files(copies.december, 'december')));
  assert.deepEqual(holds(await read(snapshot(june), files(copies.december, 'december'))), whole);
  assert.deepEqual(holds(await read(files(copies.december, 'december'), snapshot(june, 'zz/my-life.selfkeeper.json'))), whole);
  // under another name it is found while the others are read
  assert.deepEqual(holds(await read(files(copies.december, 'december'), snapshot(june, 'from my computer.json'))), whole);
});

test('the same copy on the phone and in the file from my computer, and only the last six months on top of it', async () => {
  const [computer, half, whole] = [await read(snapshot(june)), await read(snapshot(june), files(copies.half, 'half')), await read(files(copies.december, 'december'))];
  assert.deepEqual(holds(await read(snapshot(june), files(copies.june, 'june'))), holds(computer));
  const [mine, all] = [holds(half), holds(whole)] as Record<string, Record<string, unknown>>[];
  for (const key of Object.keys(all)) if (key.startsWith('person') || key.startsWith('talk') || key.startsWith('posts') || key.startsWith('music')) assert.deepEqual(mine[key], all[key], key);
});

test('a file from a computer that had an older Selfkeeper says less, and nothing is counted twice either', async () => {
  const { held: _, ...older } = june;
  const [mine, whole] = [holds(await read(snapshot(older), files(copies.december, 'december'))), holds(await read(files(copies.december, 'december')))];
  assert.deepEqual(mine, whole);
});

test('a service the computer never had is added whole', async () => {
  const only = (copy: Copy, part: string) => Object.fromEntries(Object.entries(copy).filter(([name]) => name.includes(part)));
  const chats = await read(snapshot(june), files(only(copies['second account'], 'WhatsApp Chat with Kai'), 'x'));
  const before = await read(snapshot(june));
  assert.equal(chats.people.get('Sofia Lind')!.messages, before.people.get('Sofia Lind')!.messages);
  const x = await read(snapshot({ ...june, held: [], read: [['WhatsApp chats', 3]] }), files(only(copies.june, 'tweets.js'), 'x'));
  assert.equal([...x.posts.values()].flat().filter(([, where]) => where === 'X').length, 2 * [...before.posts.values()].flat().filter(([, where]) => where === 'X').length);
});

test('which download holds what, from when to when', async () => {
  const life = await read(files(copies.june, 'june.zip'), files(copies.half, 'december.zip'));
  assert.deepEqual([...life.gave.keys()].sort(), ['december.zip', 'june.zip']);
  const [older, newer] = [life.gave.get('june.zip')!.get('Telegram chats')!, life.gave.get('december.zip')!.get('Telegram chats')!];
  assert.ok(older[0] < '2026-05' && older[1] < '2026-06-15' && newer[0] < older[1] && newer[1] > '2026-12-01', JSON.stringify([older, newer]));
  assert.equal(life.held.get('Telegram chats')!.last, newer[1]);
  assert.equal(life.computer, null);
  assert.deepEqual((await read(snapshot(june))).computer, { made: '2026-06-14', held: true, file: 'my-life.selfkeeper.json' });
});

const TODAY = '2026-12-22';
const part = (copy: Copy, of: string) => Object.fromEntries(Object.entries(copy).filter(([name]) => name.includes(of)));

test('what a newer copy brought, in words and per service', async () => {
  const [before, now] = [await read(files(copies.june, 'june')), await read(files(copies.june, 'june'), files(copies.december, 'december'))];
  const all = whatIsNew(before, now, TODAY)!;
  assert.equal(all.line, 'New since May 31, 2026: 17 services, 1,070 messages with 6 people, 93 songs played, 75 days in my mood diary and more.');
  assert.deepEqual([all.messages, all.people.length, all.newPeople], [1070, 6, []]);
  assert.ok(all.services.every((one) => !one.first && !one.earlier.length && one.last >= one.had!));
  const total = (life: FileLife) => [...life.people.values()].reduce((sum, card) => sum + card.messages, 0);
  assert.equal(total(now) - total(before), all.services.flatMap((one) => one.added).reduce((sum, { what, n }) => sum + (what.endsWith(' chats') && what !== 'AI chats' || what === 'text messages' ? n : 0), 0));

  const telegram = whatIsNew(before, await read(files(copies.june, 'june'), files(part(copies.half, 'result.json'), 'half')), TODAY)!;
  assert.equal(telegram.line, 'New in Telegram since Jun 13, 2026: 330 messages with 2 people.');
  assert.deepEqual(telegram.people, ['Anna Berg', 'Leo Hart']);
});

test('nothing new, an older copy, a service here for the first time', async () => {
  const [june, half, december] = [await read(files(copies.june, 'june')), await read(files(copies.half, 'half')), await read(files(copies.december, 'december'))];
  const same = whatIsNew(december, await read(files(copies.december, 'december'), files(copies.june, 'june')), TODAY)!;
  assert.deepEqual([same.line, same.since, same.services], ['Nothing new: everything in it was here already.', null, []]);
  const older = whatIsNew(half, await read(files(copies.half, 'half'), files(copies.june, 'june')), TODAY)!;
  assert.equal(older.line, 'New from Apr 2026 to Jun 2026: 281 messages with 6 people, 28 Google searches, 28 songs played and more.');
  assert.deepEqual([older.since, older.messages], [null, 0]);
  const only = await read(files(part(copies.june, 'result.json'), 'june'));
  const netflix = whatIsNew(only, await read(files(part(copies.june, 'result.json'), 'june'), files(part(copies.december, 'Netflix'), 'n')), TODAY)!;
  assert.equal(netflix.line, 'Here for the first time: Netflix (85 episodes and films watched on Netflix).');
  assert.deepEqual([netflix.since, netflix.services.map((one) => [one.id, one.first, one.had])], [null, [['netflix', true, null]]]);
  assert.deepEqual(whatIsNew(new FileLife(), june, TODAY)!.newPeople.length, 6);
});

test('a newer copy over the file from my computer, and a file that can say nothing about it', async () => {
  const before = await read(snapshot(june));
  assert.equal(whatIsNew(before, await read(snapshot(june), files(part(copies.december, 'result.json'), 'd')), TODAY)!.line, 'New in Telegram since Jun 13, 2026: 330 messages with 2 people.');
  const { held: _, ...older } = june;
  assert.equal(whatIsNew(await read(snapshot(older)), before, TODAY), null);
  const { held: _held, ...kept } = lifeToJson(before) as Record<string, unknown>;
  assert.equal(whatIsNew(lifeFromJson({ ...kept, computer: null }), before, TODAY), null, 'read by an earlier version');
});

test('how far each service goes, when I added it, how old that is', async () => {
  const added = [{ label: 'june', added: '2026-06-15' }, { label: 'december', added: '2026-12-15' }];
  const life = await read(files(copies.june, 'june'), files(part(copies.december, 'result.json'), 'december'));
  const all = holdings(life, added, TODAY, { telegram: { status: 'asked', on: '2026-12-10' }, spotify: { status: 'asked', on: '2026-12-20' }, x: { status: 'have', on: '2026-06-15' } });
  const of = (id: string) => all.find((one) => one.id === id)!;
  const { people, lastYear, ends, ...telegram } = of('telegram');
  assert.deepEqual(ends, [{ what: 'Telegram chats', last: '2026-12-19' }]);
  assert.deepEqual(telegram, { id: 'telegram', name: 'Telegram', first: '2026-04-23', last: '2026-12-19', added: '2026-12-15', from: 'december', latest: '2026-12-15', old: 3, computer: false, askedAgain: null });
  assert.deepEqual(people[0], { name: 'Anna Berg', last: '2026-12-19', messages: 176 });
  assert.deepEqual(lastYear.map((one) => one.words), ['426 messages']);
  assert.equal(all[all.length - 1].id, 'telegram', 'the one that goes furthest is last');
  assert.deepEqual([of('whatsapp').added, of('whatsapp').old! > 180, of('spotify').askedAgain, of('x').askedAgain], ['2026-06-15', true, '2026-12-20', null]);
  assert.deepEqual([of('linkedin').last?.length, of('linkedin').old], [7, 190], 'a job has a month only: counted from the day I added the copy');
  assert.ok(!all.some((one) => /undefined|NaN|null/.test(JSON.stringify([one.name, one.old, one.lastYear]))));
  // the same after it was kept and opened again
  assert.deepEqual(holdings(lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(life)))), added, TODAY), holdings(life, added, TODAY));
  const [computer] = [holdings(await read(snapshot(june)), [{ label: 'my-life.selfkeeper.json', added: '2026-07-01' }], TODAY)];
  assert.ok(computer.every((one) => one.computer && one.added === '2026-07-01'));
  const { held: _, ...older } = june;
  assert.ok(holdings(await read(snapshot(older)), [], TODAY).every((one) => one.computer && one.last === null && one.old === null));
});

test('events still to come do not make a calendar newer than its copy', async () => {
  const ics = 'BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART:20260501T100000Z\nSUMMARY:Dentist\nEND:VEVENT\nBEGIN:VEVENT\nDTSTART:20261101T100000Z\nSUMMARY:Trip\nEND:VEVENT\nEND:VCALENDAR\n';
  const [google] = holdings(await read(files({ 'Mira.ics': ics }, 'g')), [{ label: 'g', added: '2026-06-15' }], TODAY);
  assert.deepEqual([google.last, google.old], ['2026-06-15', 190]);
});

test('how far my chats go with each person: the copy that ends sooner, and a WhatsApp chat to the day I added it', async () => {
  const life = await read(files(copies.june, 'june'), files(part(copies.december, 'result.json'), 'december'));
  const ends = chatEnds(life, [{ label: 'june', added: '2026-06-15' }, { label: 'december', added: '2026-12-20' }]);
  assert.ok(ends.get('Anna Berg')! < '2026-06-15', 'Telegram goes to December, her other chats only to June');
  assert.equal(ends.get('Grandpa'), '2026-06-15');
  assert.equal(chatEnds(await read(snapshot(june)), []).get('Grandpa'), (await read(snapshot(june))).people.get('Grandpa')!.last);
  // two names I joined are one person here too
  const one = joinSame(life, 'Grandpa\u0000Anna Berg');
  assert.ok(!chatEnds(one, []).has('Grandpa') && one.singly.has('Anna Berg'));
  assert.equal(one.held.get('WhatsApp chats')!.people.get('Anna Berg')![1], life.held.get('WhatsApp chats')!.people.get('Grandpa')![1]);
});
