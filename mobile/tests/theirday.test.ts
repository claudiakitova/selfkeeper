// A message has the day they wrote it, my reply the day I answered (src/core/theirday.ts): the readers, files made
// before their day was kept, and every place that shows someone's words. With Irene's made-up life and a few lines here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { line, rank, records, textOf } from '../src/core/ask.ts';
import { dayView, daysWithSomething } from '../src/core/day.ts';
import { goodThings } from '../src/core/good.ts';
import { phrase, wordsFrom } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey } from '../src/core/mine.ts';
import { onThisDay } from '../src/core/moments.ts';
import { beforeCall, theirWords } from '../src/core/people.ts';
import { answeredLine, lastReplies } from '../src/core/person.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, lifeFromJson, lifeToJson, readFiles, type ExportFile, type Reply } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { theirDay, theirDaySaid, wroteOn } from '../src/core/theirday.ts';
import { memories, newMemories, quietDays } from '../src/core/thisday.ts';
import { tripPage } from '../src/core/trip.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const irene = pairs(files);
const file = (name: string, words: string): ExportFile => ({ name, read: () => new TextEncoder().encode(words) });
const CHAT = file('WhatsApp Chat with Leo.txt',
  '31.08.2021, 21:40 - Leo: Movie tonight?\n01.09.2021, 08:10 - Me: slept through it\n' +
  '05.09.2021, 10:00 - Leo: Lunch?\n05.09.2021, 10:05 - Me: yes\n' +
  '31.12.2021, 23:59 - Leo: Almost\n01.01.2022, 00:00 - Me: happy new year!\n');
const REPLIES: Reply[] = [
  ['2021-09-01', 'Leo', 'Movie tonight?', 'slept through it', '2021-08-31'],
  ['2021-09-05', 'Leo', 'Lunch?', 'yes'],
  ['2022-01-01', 'Leo', 'Almost', 'happy new year!', '2021-12-31'],
];
/** A computer's file with these replies: `old` leaves out what files made before didn't have. */
const computer = (replies: unknown[], old = false) =>
  file('my-life.selfkeeper.json', JSON.stringify({ lifekeeper: 'snapshot', version: 1, made: '2022-02-01', people: [['Leo', { first: '2021-08-31', last: '2022-01-01', messages: 6, mine: 3 }]], read: [['WhatsApp chats', 1]], replies, ...(old ? {} : { their_days: true }) }));
/** My life with only these replies. */
const having = (...replies: Reply[]) => Object.assign(new FileLife(), { replies });

test('an answer in the morning keeps its own day, and the message the evening before keeps its own, at a month\'s and a year\'s end too', async () => {
  const mine = await readFiles([CHAT], ['Me'], towns);
  assert.deepEqual(mine.replies, REPLIES);
  assert.deepEqual(lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(mine)))).replies, REPLIES, 'kept on the phone and read back');
  assert.deepEqual((await readFiles([computer(REPLIES)], ['Me'], towns)).replies, REPLIES, 'in a file from the computer');
});

test('a file made before their day was kept opens, and says only when I answered', async () => {
  const short = REPLIES.map((reply) => reply.slice(0, 4));
  const old = await readFiles([computer(short, true)], ['Me'], towns);
  assert.deepEqual(old.replies, short.map((reply) => [...reply, null]), 'not known, for every one of them');
  assert.deepEqual(lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(old)))).replies, old.replies, 'still not known after it is kept again');
  // the same chat in a download on this phone tells the days
  assert.deepEqual((await readFiles([computer(short, true), CHAT], ['Me'], towns)).replies, REPLIES);
  // what an older app takes from a new file is its first four: nothing moved there
  assert.deepEqual(REPLIES.map(([day, person, said, reply]) => [day, person, said, reply]), short);
});

test('the day in words', () => {
  assert.equal(theirDaySaid(theirDay('2025-08-17', '2025-08-16')), 'Aug 16, 2025');
  assert.equal(theirDaySaid(theirDay('2025-08-17', undefined)), 'Aug 17, 2025');
  assert.equal(theirDaySaid(theirDay('2025-08-17', null)), 'I answered on Aug 17, 2025');
  assert.deepEqual([wroteOn('2025-08-17', '2025-08-16'), wroteOn('2022-01-01', '2021-12-31'), wroteOn('2025-08-17', undefined), wroteOn('2025-08-17', null)], [' on Aug 16', ' on Dec 31, 2021', '', '']);
});

test("Irene's three: Grandpa on Aug 16, Mom on Jul 2, Leo on Aug 19", () => {
  const newest = (name: string, said: string) => wordsFrom(irene.filter((pair) => pair.said === said), name)[0].day;
  assert.equal(newest('Grandpa', 'Love you, sweetheart'), '2025-08-16');
  assert.equal(newest('Mom', 'Good night, my dear'), '2025-07-02');
  const leo = irene.find((pair) => pair.day === '2021-08-19' && pair.said === 'Movie tonight?')!;
  assert.equal(leo.wrote, undefined, 'answered the same evening');
  assert.equal(answeredLine(leo), 'In answer to Leo: Movie tonight?');
  const grandpa = irene.find((pair) => pair.day === '2025-08-17' && pair.person === 'Grandpa')!;
  assert.equal(answeredLine(grandpa), 'In answer to Grandpa, who wrote on Aug 16: Love you, sweetheart');
});

test('a day shows what they wrote that day and what I answered that day, each side with its day when it is another', () => {
  const on = (day: string) => dayView(life, files, day, '2026-12-13', () => undefined).replies.filter((one) => one.person === 'Grandpa' && one.said === 'Love you, sweetheart').map((one) => [one.wroteOn, one.answeredOn]);
  assert.deepEqual(on('2025-08-16'), [['', ' on Aug 17']]);
  assert.deepEqual(on('2025-08-17'), [[' on Aug 16', '']]);
  assert.deepEqual(on('2020-09-18'), [['', '']]); // written and answered the same day
  assert.ok(daysWithSomething(life, having(REPLIES[0]), '2026-12-13').includes('2021-08-31'));
});

test('Ask: the line, a question about their month, this day in other years, and a sentence of it', () => {
  const found = records(having(...REPLIES), { trips: [], months: new Map() });
  assert.equal(line(found[0]), 'Sep 1, 2021 · chat · Leo, Aug 31, 2021: “Movie tonight?” Me: “slept through it”');
  assert.equal(line(found[1]), 'Sep 5, 2021 · chat · Leo: “Lunch?” Me: “yes”');
  assert.equal(textOf(found[0], (day) => `<${day}>`), 'Leo, <2021-08-31>: “Movie tonight?” Me: “slept through it”');
  assert.equal(phrase(found[0]), 'On Aug 31, 2021 Leo wrote: “Movie tonight?” I answered on Sep 1, 2021: “slept through it”');
  assert.equal(phrase(found[1]), 'On Sep 5, 2021 Leo wrote: “Lunch?” I answered: “yes”');
  assert.equal(phrase({ ...found[1], wrote: null }), 'Leo wrote: “Lunch?” I answered on Sep 5, 2021: “yes”');
  assert.equal(rank(found, 'movie tonight in August 2021', 1, '2025-09-02')[0], found[0]);
});

test('this day in other years names the day they wrote', () => {
  const one = buildLife([], [], [], towns, having(REPLIES[0]));
  const [day] = onThisDay(one, '2025-09-01', [REPLIES[0]]);
  assert.equal(day.moments.find((m) => m.kind === 'reply')?.wrote, '2021-08-31');
  const long: Reply = ['2021-09-01', 'Leo', 'Movie tonight, the one with the dog?', 'I slept through it, tell me everything', '2021-08-31'];
  const card = memories(one, '2025-09-01', () => undefined, [long]).cards[0];
  assert.deepEqual([card.before, card.wroteOn], ['Leo wrote on Aug 31: Movie tonight, the one with the dog?', ' on Aug 31']);
  assert.ok(card.label.includes('Leo wrote on Aug 31:') && card.label.includes('I answered:'), card.label);
  // a time in care covers their words too
  const care = { [mineKey.care('2021-08')]: 'yes' };
  assert.equal(memories(one, '2025-09-01', () => undefined, [long], care).cards.length, 0);
  assert.equal(newMemories(one, { replies: [long], posts: [] }, '2025-09-01', care).length, 0);
  assert.equal(newMemories(one, { replies: [long], posts: [] }, '2025-09-01')[0].wroteOn, ' on Aug 31');
});

test('their words elsewhere: the page of a person, something good, a quiet day, a trip', () => {
  const [love, unsure]: Reply[] = [['2021-09-01', 'Leo', 'I love you, my dear', 'love you too', '2021-08-31'], ['2021-09-01', 'Leo', 'I love you, my dear', 'love you too', null]];
  const leo = { name: 'Leo', group: false };
  const one = buildLife([], [], [], towns, having(love));
  assert.deepEqual(theirWords(pairs(having(love)), leo), [{ day: '2021-08-31', replied: '2021-09-01', said: 'I love you, my dear' }]);
  assert.deepEqual(theirWords(pairs(having(unsure)), leo), [{ day: '2021-09-01', answered: true, said: 'I love you, my dear' }]);
  const card = beforeCall({ ...leo, last: '2021-09-01' }, lastReplies(pairs(having(love)), leo)[0], null);
  assert.deepEqual([card.last, card.theirs, card.mine], ['Last time, Sep 1, 2021', 'Leo wrote on Aug 31: I love you, my dear', 'I answered: love you too']);
  const good = (reply: Reply) => goodThings({ life: one, replies: [reply], photos: new Map(), moods: new Map() })[0];
  assert.deepEqual([good(love), good(unsure)].map((g) => g.kind === 'words' && theirDaySaid(g)), ['Aug 31, 2021', 'I answered on Sep 1, 2021']);
  const gone = { [mineKey.personGone('Leo')]: 'March 14, 2023' };
  const quiet = (reply: Reply) => quietDays(one, '2025-03-14', gone, [reply])[0].words;
  assert.deepEqual([quiet(love)?.day, quiet(love)?.answered, quiet(unsure)?.day, quiet(unsure)?.answered], ['2021-08-31', undefined, '2021-09-01', true]);
  const trip = life.trips[0];
  const page = tripPage({ ...life, trips: [trip] }, having([trip.start, 'Leo', 'Landed?', 'just now', '2001-01-31'], [trip.start, 'Leo', 'Good?', 'very']), trip.start, () => undefined)!;
  assert.deepEqual(page.replies.map((r) => r.wrote), ['Jan 31, 2001', undefined]);
});

test('Ask about their words: marked as the day I answered when theirs is not known', () => {
  assert.deepEqual(wordsFrom(pairs(having(['2021-09-01', 'Leo', 'Movie tonight?', 'yes', null])), 'Leo'), [{ who: 'Leo', said: 'Movie tonight?', day: '2021-09-01', answered: true }]);
});
