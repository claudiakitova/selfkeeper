// Two copies of the same service on the phone: what both hold counts once, and what only one holds stays. The copies are
// made up (tests/newer_life.py); the answers are the toolkit's (fixtures/newer.json.gz, from scripts/make_fixtures.py).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { Towns } from '../src/core/places.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { chatEnds, holdings, whatIsNew } from '../src/core/newer.ts';
import { itsIn } from '../src/core/renew.ts';
import { buildLife } from '../src/core/life.ts';
import { isGone, isQuiet, whoIs } from '../src/core/people.ts';
import { carryOver, hideJoined, joining, joinSame, likelyPairs, namesKey, notSameKey, otherNames, parting, saidAbout, sameKey, sameSuggestions, sameText, takeApart, withMaybeGone } from '../src/core/same.ts';
import { speaksToday } from '../src/core/thisday.ts';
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
  assert.deepEqual(telegram, { id: 'telegram', name: 'Telegram', first: '2026-04-23', last: '2026-12-19', added: '2026-12-15', from: 'december', latest: '2026-12-15', old: 3, computer: false, askedAgain: null, unused: false });
  assert.deepEqual(people[0], { name: 'Anna Berg', last: '2026-12-19', messages: 176 });
  assert.deepEqual(lastYear.map((one) => one.words), ['426 messages']);
  assert.equal(all[all.length - 1].id, 'telegram', 'the one that goes furthest is last');
  const gone = holdings(life, added, TODAY, { telegram: { status: 'skip', on: TODAY } });
  assert.deepEqual(gone.filter((one) => one.unused).map(({ id, askedAgain }) => [id, askedAgain]), [['telegram', null]], "I don't use it anymore");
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
  const [google] = holdings(await read(files({ 'Irene.ics': ics }, 'g')), [{ label: 'g', added: '2026-06-15' }], TODAY);
  assert.deepEqual([google.last, google.old], ['2026-06-15', 190]);
});

test('how far my chats go with each person: where we mostly write, and a WhatsApp chat to the day I added it', async () => {
  const life = await read(files(copies.june, 'june'), files(part(copies.december, 'result.json'), 'december'));
  const added = [{ label: 'june', added: '2026-06-15' }, { label: 'december', added: '2026-12-20' }];
  const ends = chatEnds(life, added);
  assert.equal(ends.get('Anna Berg'), '2026-12-19', 'nearly all of it is on Telegram, which goes to December');
  assert.equal(ends.get('Daniel Ross'), '2026-06-12', 'as much on Messenger as on Instagram: the copy that ends sooner');
  assert.equal(ends.get('Grandpa'), '2026-06-15');
  // nothing newer can be in a service I don't use anymore
  const left = chatEnds(life, added, TODAY, { telegram: { status: 'skip', on: '2026-12-21' }, whatsapp: { status: 'skip', on: '2026-12-21' } });
  assert.deepEqual([left.get('Anna Berg'), left.get('Grandpa'), left.get('Daniel Ross')], [TODAY, TODAY, '2026-06-12']);
  // an old archive of a place we left says nothing of now
  const moved = new FileLife();
  for (let year = 2012; year < 2020; year += 1) for (let day = 10; day < 28; day += 1) moved.hold('Messenger chats', `${year}-05-${day}`, ['Ann Lee', 'Ben Fox']);
  for (let day = 10; day < 28; day += 1) moved.hold('Telegram chats', `2026-10-${day}`, ['Ann Lee']);
  assert.deepEqual([...chatEnds(moved, [])], [['Ann Lee', '2026-10-27'], ['Ben Fox', '2019-05-27']]);
  assert.equal(chatEnds(await read(snapshot(june)), []).get('Grandpa'), (await read(snapshot(june))).people.get('Grandpa')!.last);
  // two names I joined are one person here too
  const one = joinSame(life, 'Grandpa\u0000Anna Berg');
  assert.ok(!chatEnds(one, []).has('Grandpa') && one.singly.has('Anna Berg'));
  assert.equal(one.held.get('WhatsApp chats')!.people.get('Anna Berg')![1], life.held.get('WhatsApp chats')!.people.get('Grandpa')![1]);
});

/** A WhatsApp chat with an exchange every few days, as WhatsApp gives it: one chat, one file. */
function chatWith(name: string, from: string, to: string, step = 3, folder = name, who = name): ExportFile[] {
  let words = '';
  for (let at = Date.parse(from); at <= Date.parse(to); at += step * 864e5) {
    const day = new Date(at).toISOString().slice(0, 10);
    const [y, m, d] = day.split('-');
    words += `${d}/${m}/${y}, 10:00 - ${name}: A line of ${who} from ${day}\n${d}/${m}/${y}, 10:05 - Me: My answer to ${who} on ${day}\n`;
  }
  return files({ [`WhatsApp Chat with ${name}.txt`]: words }, folder);
}
const chats = (...all: ExportFile[][]) => readFiles(all.flat(), ['Me'], towns);

test('one WhatsApp chat at a time: each goes as far as itself', async () => {
  const [leo, anna] = [chatWith('Leo', '2026-01-01', '2026-12-20'), chatWith('Anna', '2026-01-01', '2026-06-01')];
  const more = whatIsNew(await chats(leo, anna), await chats(leo, anna, chatWith('Anna', '2026-01-01', '2026-12-19', 3, 'again')), TODAY)!;
  assert.equal(more.line, 'New in WhatsApp since May 31, 2026: 134 messages with Anna.');
  const page = itsIn(more, TODAY)!;
  assert.deepEqual([page.title, page.span, page.rows.map((row) => row.detail)], ['My chat with Anna now goes to Dec 18, 2026', 'New since May 31, 2026', ['134 messages. To Dec 18, 2026']]);
  // each chat a month after the other: the second one is not an older part of my life
  const fresh = whatIsNew(await chats(leo), await chats(leo, anna), TODAY)!;
  assert.equal(fresh.line, 'Here for the first time: my WhatsApp chat with Anna (102 messages).');
  const first = itsIn(fresh, TODAY)!;
  assert.deepEqual([first.title, first.span, first.rows.map((row) => row.detail)], ['My chat with Anna is here', 'For the first time, from January 2026', ['102 messages. Here for the first time, to May 31, 2026']]);
  assert.ok(fresh.told.replies.length > 0 && fresh.told.replies.every(([, who]) => who === 'Anna'));
  // both at once, one of them new
  const both = whatIsNew(await chats(anna), await chats(anna, leo, chatWith('Anna', '2026-01-01', '2026-12-19', 3, 'again')), TODAY)!;
  assert.equal(both.line, 'New in WhatsApp since May 31, 2026: 134 messages with Anna. Here for the first time: my WhatsApp chat with Leo (236 messages).');
  assert.equal(itsIn(both, TODAY)!.title, 'Six more months of my life are here');
});

test('a calendar event that was still to come does not say how far my copy went', async () => {
  const days = (from: string, to: string, step: number) => Array.from({ length: Math.floor((Date.parse(to) - Date.parse(from)) / (step * 864e5)) + 1 }, (_, n) => new Date(Date.parse(from) + n * step * 864e5).toISOString().slice(0, 10));
  const google = (folder: string, to: string, plans: string[]) => files({
    'Takeout/YouTube and YouTube Music/history/watch-history.json': JSON.stringify(days('2026-01-02', to, 2).map((day) => ({ header: 'YouTube', title: `Watched ${day}`, titleUrl: `https://youtube.com/watch?v=${day}`, time: `${day}T10:00:00Z`, subtitles: [{ name: 'TED' }] }))),
    'Takeout/Calendar/Irene.ics': `BEGIN:VCALENDAR\n${[...days('2026-01-05', to, 7), ...plans].map((day) => `BEGIN:VEVENT\nUID:${day}\nDTSTART:${day.replace(/-/g, '')}T100000Z\nSUMMARY:Event ${day}\nEND:VEVENT\n`).join('')}END:VCALENDAR\n`,
  }, folder);
  for (const plans of [[], ['2026-11-20'], ['2027-05-01']]) {
    const june = google('june', '2026-06-14', plans);
    const newer = whatIsNew(await chats(june), await chats(june, google('december', '2026-12-20', plans)), TODAY)!;
    assert.equal(newer.line, 'New in Google since Jun 13, 2026: 95 YouTube videos watched and 27 calendar events.', plans[0]);
    assert.deepEqual(itsIn(newer, TODAY)!.rows.map((row) => row.detail), ['27 calendar events. To Dec 14, 2026', '95 YouTube videos watched. To Dec 20, 2026']);
  }
});

test('someone I renamed since the file from my computer stays two: that file has no messages to compare', async () => {
  const fromComputer = async (all: ExportFile[]) => snapshot({ ...(lifeToJson(await chats(all)) as object), lifekeeper: 'snapshot', version: 1, made: '2026-06-14' });
  const file = await fromComputer(chatWith('Leo', '2026-01-01', '2026-06-14'));
  const before = await chats(file);
  const renamed = await chats(file, chatWith('Leo Work', '2026-01-01', '2026-12-19', 3, 'x', 'Leo'));
  assert.deepEqual([...renamed.people].map(([name, { messages }]) => [name, messages]).sort(), [['Leo Work', 236], ['Leo', 110]]);
  assert.equal(whatIsNew(before, renamed, TODAY)!.unsure, true, 'the page does not say that everything counts once');
  assert.equal(whatIsNew(before, await chats(file, chatWith('Leo', '2026-01-01', '2026-12-19')), TODAY)!.unsure, false);
  // the same for a number without a name in another download, when too little was said to know
  const [number, rosa, anna] = [chatWith('+1 555 010 9999', '2026-06-01', '2026-06-07'), chatWith('Rosa', '2026-06-01', '2026-06-07'), chatWith('Anna', '2026-06-01', '2026-06-07')];
  assert.equal(whatIsNew(await chats(number), await chats(number, rosa), TODAY)!.unsure, true);
  assert.equal(whatIsNew(await chats(anna), await chats(anna, rosa), TODAY)!.unsure, false);
});

test('a chat the file from my computer has under another name is known by its number', async () => {
  // the file calls Leo another way than the services do, as a contact I renamed since
  const other = (data: unknown, name = 'Лео Харт') => JSON.parse(JSON.stringify(data).replaceAll('"Leo Hart"', `"${name}"`)) as Record<string, unknown>;
  const numbered = Object.entries(copies.december).filter(([name]) => name.includes('result.json') || name.includes('message_'));
  const newer = files(Object.fromEntries(numbered), 'december');
  const [same, renamed] = [await read(snapshot(june), newer), await read(snapshot(other(june)), newer)];
  assert.ok(numbered.length > 1 && same.people.get('Leo Hart')!.messages > (await read(snapshot(june))).people.get('Leo Hart')!.messages);
  assert.equal(renamed.people.has('Leo Hart'), false);
  assert.deepEqual(holds(renamed), holds(lifeFromJson(other(lifeToJson(same)))), 'nothing else is different');
  assert.equal(renamed.renamed.get('Leo Hart'), 'Лео Харт', 'his page can say what he is called there');
  assert.equal(whatIsNew(await read(snapshot(other(june))), renamed, TODAY)!.people.includes('Лео Харт'), true);
  // when I say that they are two people, they are
  const told = await readFiles([...snapshot(other(june)), ...newer], [], towns, undefined, saidAbout({ [notSameKey('Leo Hart', 'Лео Харт')]: 'yes' }));
  assert.deepEqual([told.people.has('Leo Hart'), told.people.has('Лео Харт')], [true, true]);
  // a file made before it had the numbers: two people, as ever
  assert.equal((await read(snapshot({ ...other(june), chats: undefined }), newer)).people.has('Leo Hart'), true);
});

test('two contacts with one name in the service are each their own person', async () => {
  const chat = (id: number, name: string, days: number[]) => ({ id, name, type: 'personal_chat', messages: days.map((d, n) => ({ id: id * 100 + n, type: 'message', date: `2026-0${d}-02T10:00:00`, from: n % 2 ? 'Me' : name, from_id: n % 2 ? 'user1' : `user${id}`, text: `words ${id} ${d}` })) });
  const telegram = files({ 'result.json': JSON.stringify({ personal_information: { user_id: 1, first_name: 'Me' }, chats: { list: [chat(7, 'Андрей', [5, 6, 7, 8]), chat(8, 'Андрей', [5, 6]), chat(9, 'Андрей', [8])] } }) }, 'telegram');
  const card = { first: '2026-05-02', last: '2026-06-02', messages: 2, mine: 1 };
  const file = snapshot({
    lifekeeper: 'snapshot', version: 1, made: '2026-06-14', people: [['Andrey Volkov', card], ['Andrey Lis', card]], sent: [['2026-06', 2]], read: [['Telegram chats', 2]],
    talk: [['2026-05', [['Andrey Volkov', 1], ['Andrey Lis', 1]]], ['2026-06', [['Andrey Volkov', 1], ['Andrey Lis', 1]]]],
    held: [['Telegram chats', '2026-05-02', '2026-06-02', [['2026-05', 2], ['2026-06', 2]], []]], // without the people, as Claudia writes it
    chats: [['Telegram chats', '7', 'Andrey Volkov'], ['Telegram chats', '8', 'Andrey Lis']],
  });
  const life = await read(file, telegram);
  assert.deepEqual([...life.people].map(([name, { messages, mine }]) => [name, messages, mine]).sort(), [['Andrey Lis', 2, 1], ['Andrey Volkov', 4, 2], ['Андрей', 1, 0]]);
  assert.equal([...life.sent.values()].reduce((sum, n) => sum + n, 0), 3);
  assert.equal(life.renamed.has('Андрей'), false, 'the name leads to neither of them');
});

test('what I wrote about someone goes along when their chat gets another name', async () => {
  const number = '+1 555 010 2030';
  const [june, december] = [chatWith(number, '2026-01-01', '2026-06-14', 3, 'june', 'Leo'), chatWith('Leo', '2026-01-01', '2026-12-19', 3, 'december')];
  const typed: Mine = { [mineKey.personGone(number)]: 'March 2026', [mineKey.personQuiet(number)]: 'yes', [mineKey.personIs(number)]: 'my cousin', [mineKey.personClose(number)]: 'yes', [mineKey.personPhone(number)]: '1', [namesKey(number)]: 'Lion', [mineKey.personNotClose(number)]: 'yes', [mineKey.personGoodWords(number)]: 'yes' };
  const readWith = (mine: Mine, ...all: ExportFile[][]) => readFiles(all.flat(), ['Me'], towns, undefined, saidAbout(mine));
  const before = await readWith(typed, june);
  const after = await readWith(typed, june, december);
  assert.deepEqual([...after.people.keys()], ['Leo']);
  const kept = carried(typed, before, after);
  for (const key of Object.keys(typed)) {
    assert.equal(kept[key], typed[key], 'nothing is deleted');
    assert.equal(kept[key.replace(number, 'Leo')], typed[key], key);
  }
  assert.deepEqual(carryOver(kept, after, await readWith(kept, june, december)), [], 'once');

  // words about both: two people, each with their own
  const both: Mine = { ...typed, [mineKey.personIs('Leo')]: 'my neighbor' };
  const two = await readWith(both, june, december);
  assert.deepEqual([...two.people.keys()].sort(), [number, 'Leo']);
  assert.deepEqual(carryOver(both, before, two), []);
  // I said they are one, and later that they are not
  assert.deepEqual([...(await readWith({ ...both, [sameKey(number)]: 'Leo' }, june, december)).people.keys()], ['Leo']);
  const apart = parting(kept, number).reduce((mine, [key, words]) => withMine(mine, key, words), kept);
  assert.deepEqual([...(await readWith(apart, june, december)).people.keys()].sort(), [number, 'Leo']);
  assert.equal(apart[mineKey.personGone('Leo')], undefined);

  // a contact I renamed keeps the name my words are under, and when the copy with that name goes, they stay with the person
  const [older, newer] = [chatWith('Leo', '2026-01-01', '2026-06-14', 3, 'older'), chatWith('Leo Work', '2026-01-01', '2026-12-19', 3, 'newer', 'Leo')];
  const work: Mine = { [mineKey.personGone('Leo Work')]: 'yes' };
  assert.deepEqual([...(await readWith({}, older, newer)).people.keys()], ['Leo']);
  const one = await readWith(work, older, newer);
  assert.deepEqual([[...one.people.keys()], [...one.renamed]], [['Leo Work'], [['Leo', 'Leo Work']]]);
  assert.deepEqual([...lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(one)))).renamed], [...one.renamed]);
  const left = await readWith(work, older);
  const stays = carried(work, one, left);
  assert.deepEqual([...joinSame(left, sameText(stays)).people.keys()], ['Leo Work']);
  assert.equal(stays[mineKey.personGone('Leo Work')], 'yes');
});

/** The steps LifeContext takes with my copies and my words, without the screens. */
class Phone {
  mine: Mine = {};
  files = new FileLife();
  copies: ExportFile[][] = [];
  async has(...copies: ExportFile[][]): Promise<void> {
    this.copies = copies;
    const life = await readFiles(copies.flat(), ['Me'], towns, undefined, saidAbout(this.mine));
    this.write(carryOver(this.mine, this.files, life));
    this.files = life;
  }
  write(words: [string, string | null][]): void {
    for (const [key, value] of words) this.mine = withMine(this.mine, key, value);
  }
  restart(): void {
    this.files = lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(this.files))));
  }
  /** "These are two different people" on the page of `here`. */
  async apart(other: string, here: string): Promise<void> {
    assert.ok(this.names(here).includes(other), `${here} has no ${other} to take apart`);
    const { words, again } = takeApart(this.mine, this.files.renamed, other, here);
    this.write(words);
    if (again) await this.has(...this.copies);
  }
  names = (here: string) => otherNames(this.mine, this.files.renamed, here);
  life = () => buildLife([], [], [], towns, joinSame(this.files, sameText(this.mine)));
  seen = () => withMaybeGone(hideJoined(this.mine, sameText(this.mine)), this.life());
  people = () => this.life().people.map((one): [string, number] => [one.name, one.messages]).sort();
}

test('a mark stays with someone whose chat gets a third name, and with a name I joined by hand', async () => {
  const [leo, work, boss] = [chatWith('Leo', '2026-01-01', '2026-06-14', 3, 'a'), chatWith('Leo Work', '2026-01-01', '2026-09-19', 3, 'b', 'Leo'), chatWith('Leo Boss', '2026-01-01', '2026-12-19', 3, 'c', 'Leo')];
  const n = async (copy: ExportFile[]) => [...(await readFiles(copy, ['Me'], towns)).people.values()][0].messages;
  const hart = files({ 'WhatsApp Chat with Viktor Hart.txt': '03/02/2026, 09:00 - Viktor Hart: The boat is painted at last\n03/02/2026, 09:10 - Me: Send me a picture of the boat\n' }, 't');
  for (const steps of [[[leo, work], [work], [work, boss], [boss]], [[leo, work], [leo, work, boss], [work, boss], [boss]]]) {
    const phone = new Phone();
    await phone.has(leo);
    phone.write([[mineKey.personGone('Leo'), 'March 2026'], [mineKey.personIs('Leo'), 'my brother']]);
    for (const step of steps) {
      await phone.has(...step);
      phone.restart();
      assert.deepEqual(phone.people().map(([name]) => name), ['Leo']);
      assert.ok(isGone(phone.seen(), 'Leo') && whoIs(phone.seen(), 'Leo') === 'my brother');
    }
    assert.deepEqual(phone.people(), [['Leo', await n(boss)]]);
    assert.deepEqual(phone.names('Leo'), ['Leo Boss', 'Leo Work']);
  }
  // Leo joined by hand to Viktor Hart, who died; Leo gets another name, and the copy with the old one goes
  for (const [first, both, last] of [[[leo], [leo, work], [work]], [[work], [work, leo], [leo]]]) {
    const phone = new Phone();
    await phone.has(hart, ...first);
    phone.write([[mineKey.personGone('Viktor Hart'), 'March 2026']]);
    phone.write(joining(phone.mine, first[0] === leo ? 'Leo' : 'Leo Work', 'Viktor Hart'));
    await phone.has(hart, ...both);
    assert.deepEqual(phone.people(), [['Viktor Hart', 2 + (await n(work))]]);
    await phone.has(hart, ...last);
    assert.deepEqual(phone.people(), [['Viktor Hart', 2 + (await n(last[0]))]]);
    assert.ok(isGone(phone.seen(), 'Viktor Hart'));
    // and I can still say they are two
    await phone.apart(first[0] === leo ? 'Leo Work' : 'Leo', 'Viktor Hart');
    await phone.has(hart, ...last);
    assert.deepEqual(phone.people(), [[last[0] === leo ? 'Leo' : 'Leo Work', await n(last[0])], ['Viktor Hart', 2]]);
  }
  // Telegram has a Leo of its own: he keeps his name there, and the chat that lost it still goes along
  const other = files({ 'WhatsApp Chat with Leo.txt': '03/02/2026, 09:00 - Leo: The boat is painted at last\n03/02/2026, 09:10 - Me: Send me a picture of the boat\n' }, 'o');
  const phone = new Phone();
  phone.write([[mineKey.personGone('Leo'), 'yes']]);
  const viktor = chatWith('Viktor', '2026-01-01', '2026-12-19', 3, 'd', 'Leo');
  await phone.has(leo, viktor, other);
  await phone.has(viktor, other);
  assert.deepEqual(phone.people(), [['Leo', 2 + (await n(viktor))]]);
});

test('two people the readers took for one: I say so on the page, and it holds', async () => {
  // a number that was Leo's and is Anna's now: her copy has the whole thread
  const [leo, anna, later] = [chatWith('Leo', '2026-01-01', '2026-06-14', 3, 'a'), chatWith('Anna', '2026-01-01', '2026-09-19', 3, 'b', 'Leo'), chatWith('Anna', '2026-01-01', '2026-12-19', 3, 'c', 'Leo')];
  const n = async (copy: ExportFile[]) => [...(await readFiles(copy, ['Me'], towns)).people.values()][0].messages;
  for (const typed of [{}, { [mineKey.personIs('Leo')]: 'my brother', [mineKey.personGone('Leo')]: 'yes' }] as Mine[]) {
    const phone = new Phone();
    phone.mine = typed;
    await phone.has(leo);
    await phone.has(leo, anna);
    assert.deepEqual(phone.people(), [['Leo', await n(anna)]]);
    phone.restart();
    assert.deepEqual(phone.names('Leo'), ['Anna']);
    await phone.apart('Anna', 'Leo');
    const two = [['Anna', await n(anna)], ['Leo', await n(leo)]];
    assert.deepEqual(phone.people(), two);
    assert.deepEqual([phone.names('Leo'), phone.names('Anna')], [[], []]);
    assert.deepEqual(phone.mine, { ...typed, [notSameKey('Anna', 'Leo')]: 'yes' });
    phone.restart();
    await phone.has(leo, anna);
    assert.deepEqual(phone.people(), two);
    await phone.has(leo, anna, later);
    assert.deepEqual(phone.people(), [['Anna', await n(later)], ['Leo', await n(leo)]]);
    await phone.has(later);
    assert.deepEqual(phone.people(), [['Anna', await n(later)]]);
    assert.ok(!isGone(phone.seen(), 'Anna') && speaksToday(phone.seen(), 'Anna'));
  }
});

test('a group I keep out of Today stays out of it under its new name', async () => {
  const group = (name: string, days: number, folder: string) => files({ [`WhatsApp Chat with ${name}.txt`]: Array.from({ length: days }, (_, i) => ['Anna', 'Ben', 'Me'].map((who, k) => `${String((i % 28) + 1).padStart(2, '0')}/0${1 + Math.floor(i / 28)}/2026, 11:0${k} - ${who}: ${who} tells the family story number ${i}\n`).join('')).join('') }, folder);
  const [june, december] = [group('Family', 30, 'a'), group('Family 2026', 60, 'b')];
  const phone = new Phone();
  await phone.has(june);
  phone.write([[mineKey.personQuiet('Family (group)'), 'yes']]);
  await phone.has(june, december);
  assert.deepEqual(phone.people(), [['Family (group)', 180]]);
  await phone.has(december);
  phone.restart();
  assert.deepEqual(phone.people(), [['Family (group)', 180]]);
  assert.ok(isQuiet(phone.seen(), 'Family (group)') && !speaksToday(phone.seen(), 'Family (group)'));
  await phone.has(june);
  assert.deepEqual(phone.people(), [['Family (group)', 90]]);
  // two groups with the same people: I can say they are two
  await phone.has(june, december);
  await phone.apart('Family 2026 (group)', 'Family (group)');
  assert.deepEqual(phone.people(), [['Family (group)', 90], ['Family 2026 (group)', 180]]);
});

test('someone who died under another name is not on Today, and I am not asked', async () => {
  const phone = new Phone();
  const snapshot = files({ 'my-life.selfkeeper.json': JSON.stringify(june) }, 'computer');
  await phone.has(snapshot);
  const known = [...phone.files.people.keys()].find((name) => !name.endsWith(' (group)') && !name.includes(' ') && /^\p{Lu}/u.test(name)) as string;
  assert.ok(speaksToday(phone.seen(), known));
  const work = chatWith(`${known} Work`, '2026-07-01', '2026-12-19', 3, 'phone', known);
  await phone.has(snapshot, work);
  phone.write([[mineKey.personGone(`${known} Work`), 'yes']]);
  const holds = () => {
    assert.ok(phone.files.people.has(known));
    assert.ok(!speaksToday(phone.seen(), known), 'not on Today');
    assert.ok(!isGone(phone.seen(), known), 'nothing else says it');
    assert.deepEqual(sameSuggestions(likelyPairs(phone.life().people), phone.seen(), TODAY).filter((pair) => [pair.keep, pair.join].includes(known)), []);
  };
  holds();
  assert.ok(!Object.keys(phone.mine).some((key) => key.includes('maybe')), 'the guess is not kept');
  await phone.has(snapshot); // the chat he is marked in is gone, the mark is not
  phone.restart();
  holds();
  phone.write([[notSameKey(known, `${known} Work`), 'yes']]);
  assert.ok(speaksToday(phone.seen(), known));
});

test('a Telegram contact I renamed, with words about both names', async () => {
  const chat = (name: string, folder: string) => files({ 'result.json': JSON.stringify({ personal_information: { user_id: 1 }, chats: { list: [{ name, type: 'personal_chat', id: 7, messages: [
    { id: 1, type: 'message', date: '2026-06-10T10:00:00', date_unixtime: '1781085600', from: name, from_id: 'user7', text: 'Did you find the scarf?' }] }] } }) }, folder);
  const readWith = (mine: Mine) => readFiles([chat('Leo', 'a'), chat('Leo Work', 'b'), chat('Leo Work', 'c')].flat(), [], towns, undefined, saidAbout(mine));
  const counts = async (mine: Mine) => [...(await readWith(mine)).people].map(([name, card]) => [name, card.messages]).sort();
  assert.deepEqual(await counts({}), [['Leo', 1]]);
  assert.deepEqual(await counts({ [mineKey.personQuiet('Leo Work')]: 'yes' }), [['Leo Work', 1]]);
  assert.deepEqual(await counts({ [mineKey.personQuiet('Leo Work')]: 'yes', [mineKey.personIs('Leo')]: 'my son' }), [['Leo Work', 1], ['Leo', 1]]);
});

const carried = (mine: Mine, before: FileLife, after: FileLife) => carryOver(mine, before, after).reduce((words, [key, value]) => withMine(words, key, value), mine);
