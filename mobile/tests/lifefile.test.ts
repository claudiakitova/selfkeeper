// What the file from my computer brings and how the app reads it: the time of a message, a home with no end, messages sent in a row, who
// somebody with a role is, titles of AI chats under a why, and what I wrote about somebody the file calls something else now. All made up.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { answer, records, textOf } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { lineRu } from '../src/core/linesru.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { answeredAt, timed, wroteAt } from '../src/core/minutes.ts';
import { Towns } from '../src/core/places.ts';
import { lifeFromJson, lifeToJson, READERS, readFiles, type ExportFile, type Reply } from '../src/core/readers.ts';
import { NOT_READING, readsBefore } from '../src/core/reading.ts';
import { roleAsked } from '../src/core/whatrole.ts';
import { carryOver, joinSame, keptName, notSameKey, sameKey, sameText, stillOut } from '../src/core/same.ts';
import type { Said } from '../src/core/said.ts';
import { leaveFrom, leaveText, withNumbers } from '../src/core/without.ts';
import { each, none, say, small, TODAY, type Made } from './small.ts';

const towns = new Towns(gunzipSync(readFileSync(new URL('../assets/towns.tsv.gz', import.meta.url))).toString('utf8'));
const file = (name: string, words: string): ExportFile => ({ name, read: () => new TextEncoder().encode(words) });
const kept = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

// ---------- the time of a message ----------

const CHAT = file('WhatsApp Chat with Omar Reyes.txt',
  '05.09.2025, 10:00 - Omar Reyes: The key is under the mat\n05.09.2025, 10:04 - Omar Reyes: The blue one\n05.09.2025, 11:15 - Me: found it\n' +
  '06.09.2025, 23:58 - Omar Reyes: Did the boat sink\n07.09.2025, 00:03 - Me: it floats\n09.09.2025, 07:09 - Me: Coffee?\n');

test('the minute of a message is kept beside its row, in a list of its own', async () => {
  const life = await readFiles([CHAT], ['Me'], towns);
  assert.deepEqual(life.replies.map((row) => [wroteAt(row), answeredAt(row)]), [[600, 675], [1438, 3]]);
  assert.deepEqual(life.said.map(wroteAt), [429]);
  const file_ = kept(lifeToJson(life)) as Record<string, unknown>;
  assert.deepEqual([file_.reply_times, file_.said_times], [[600, 675, 1438, 3], [429]]);
  assert.deepEqual(file_.replies, [['2025-09-05', 'Omar Reyes', 'The key is under the mat\nThe blue one', 'found it'], ['2025-09-07', 'Omar Reyes', 'Did the boat sink', 'it floats', '2025-09-06']], 'a row is what it always was, so an older app reads it');
  const back = lifeFromJson(file_);
  assert.deepEqual(back.replies.map((row) => [wroteAt(row), answeredAt(row)]), [[600, 675], [1438, 3]]);
  const joined = joinSame(back, sameText({ [sameKey('Omar Reyes')]: 'Omar' }));
  assert.deepEqual([joined.replies[0][1], wroteAt(joined.replies[0]), wroteAt(joined.said[0])], ['Omar', 600, 429], 'under another name too');
});

test('a file from before has no times, and one whose lists fit other rows gives none', async () => {
  const whole = kept(lifeToJson(await readFiles([CHAT], ['Me'], towns))) as Record<string, unknown>;
  const { reply_times: _, said_times: __, ...before } = whole;
  assert.deepEqual(lifeFromJson(before).replies.map(wroteAt), [null, null]);
  assert.equal('reply_times' in (lifeToJson(lifeFromJson(before)) as object), false);
  for (const wrong of [{ reply_times: [600, 675] }, { reply_times: 'x' }, { reply_times: [600, 675, 5000, -1] }]) {
    const read = lifeFromJson({ ...whole, ...wrong });
    assert.equal(wroteAt(read.replies[1]), null, JSON.stringify(wrong));
    assert.equal(read.replies.length, 2);
  }
});

test('a file from the computer brings the times to the phone', async () => {
  const from = { ...(kept(lifeToJson(await readFiles([CHAT], ['Me'], towns))) as object), lifekeeper: 'snapshot', version: 1, made: '2025-09-10' };
  const life = await readFiles([file('my-life.selfkeeper.json', JSON.stringify(from))], ['Me'], towns);
  assert.deepEqual(life.replies.map((row) => [wroteAt(row), answeredAt(row)]), [[600, 675], [1438, 3]]);
});

const HAD: Reply[] = [
  timed<Reply>(['2026-03-04', 'Omar Reyes', 'The ferry leaves at 5', 'running'], 9 * 60 + 12, 9 * 60 + 15),
  timed<Reply>(['2026-03-04', 'Omar Reyes', 'Bring the red umbrella', 'ok'], 13 * 60 + 5, 13 * 60 + 6),
  timed<Reply>(['2026-03-04', 'Omar Reyes', 'I am at the pier', 'me too'], 16 * 60 + 40, 16 * 60 + 41),
  timed<Reply>(['2026-05-02', 'Omar Reyes', 'The umbrella broke', 'oh no', '2026-05-01'], 23 * 60 + 50, 8 * 60),
  ['2026-06-09', 'Priya Nair', 'See you at noon', 'yes'],
  timed<Reply>(['2026-02-03', 'Omar Reyes', 'The work boat is blue', 'nice'], 15 * 60, 15 * 60 + 2),
  timed<Reply>(['2026-02-20', 'Omar Reyes', 'What a boat', 'yes'], 16 * 60, 16 * 60 + 2),
  timed<Reply>(['2026-04-02', 'Omar Reyes', 'Hello\nThe lighthouse is open again', 'at last'], 18 * 60 + 20, 18 * 60 + 25),
  timed<Reply>(['2026-06-02', 'Omar Reyes', 'So then my uncle walked all the way past the harbor and the lighthouse and the shop where they sell ropes and never once looked up from his phone', 'ha'], 11 * 60, 11 * 60 + 5),
];
const ALONE: Said[] = [timed<Said>(['2026-07-11', 'Omar Reyes', '', 'Did you feed the goat'], 21 * 60 + 30), timed<Said>(['2025-12-25', 'Omar Reyes', 'Omar Reyes', 'Merry Christmas from the boat'], 8 * 60 + 5),
  timed<Said>(['2025-12-25', 'Omar Reyes', 'Omar Reyes', 'my new number is 555 0142 7788'], 9 * 60), timed<Said>(['2027-01-04', 'Omar Reyes', 'Omar Reyes', 'Is the moon out there'], 22 * 60 + 15), timed<Said>(['2027-01-04', 'Omar Reyes', 'Omar Reyes', 'Good morning'], 7 * 60)];
const ask = small({ replies: HAD as Made['replies'], said: ALONE });

test('only a question about the time of a message says it', async () => {
  await each(ask, [
    ['What time did Omar text me about the ferry?', 'At 9:12 AM on Mar 4, 2026 Omar Reyes wrote: “The ferry leaves at 5”'],
    ['what time did omar last write', 'At 10:15 PM on Jan 4, 2027 Omar Reyes wrote: “Is the moon out there”'],
    ["What time was Omar's first message?", 'The first one I have: at 8:05 AM on Dec 25, 2025 Omar Reyes wrote: “Merry Christmas from the boat”'],
    ['What time did Omar text me last night?', 'At 10:15 PM on Jan 4, 2027 Omar Reyes wrote: “Is the moon out there”'],
    ['What time did Omar text me yesterday morning?', 'At 7:00 AM on Jan 4, 2027 Omar Reyes wrote: “Good morning”'],
    ['What time did Omar text me about the lighthouse?', 'At 6:20 PM on Apr 2, 2026 Omar Reyes wrote: “The lighthouse is open again”'], // and not the long story of June that has the word too
    ['What time did Omar write me about the work boat?', 'At 3:00 PM on Feb 3, 2026 Omar Reyes wrote: “The work boat is blue”'], // "work" is a word like any other here
    ['What time did Omar write on March 4?', /^On Mar 4, 2026 Omar Reyes wrote at 9:12 AM/u],
    ['what time did omar text me on christmas', 'At 8:05 AM on Dec 25, 2025 Omar Reyes wrote: “Merry Christmas from the boat”'], // and never a number nobody asked for
    ['what time was omars message about the umbrella', 'At 11:50 PM on May 1, 2026 Omar Reyes wrote: “The umbrella broke”'],
    ['What time was the message from Omar about the pier?', 'At 4:40 PM on Mar 4, 2026 Omar Reyes wrote: “I am at the pier”'],
    ["What time was Omar's first message on March 4, 2026?", 'At 9:12 AM on Mar 4, 2026 Omar Reyes wrote: “The ferry leaves at 5”'],
    ['What time did Omar write on March 4, 2026?', 'On Mar 4, 2026 Omar Reyes wrote at 9:12 AM: “The ferry leaves at 5”, at 1:05 PM: “Bring the red umbrella” and at 4:40 PM: “I am at the pier”'],
    ['What time did I text Omar about the goat?', 'At 9:30 PM on Jul 11, 2026 I wrote to Omar Reyes: “Did you feed the goat”'],
    ['What time did I get the message from Omar about the pier?', 'At 4:40 PM on Mar 4, 2026 Omar Reyes wrote: “I am at the pier”'],
    ['Во сколько Omar написал мне про зонт 4 марта 2026?', /^(?!.*16:40)/u],
    ['Во сколько Omar написал мне в последний раз?', '4 января 2027 в 22:15, Omar Reyes: «Is the moon out there»'],
    ['What time did Priya write on June 9, 2026?', 'On Jun 9, 2026 Priya Nair wrote: “See you at noon”. Only the day is known here, not the hour.'],
  ]);
  await none(ask, ['What did Omar write on March 4, 2026?', 'When did Omar write about the ferry?', 'What did I write to Omar?', 'What time does the ferry leave?', 'What time did Omar say the ferry leaves?'], /9:12|1:05 PM|4:40|9:30 PM/u);
});

// ---------- a home with no end ----------

test('a home I still live in is told since when, one that ended with both its months', () => {
  const homes = (until: string) => {
    const files = lifeFromJson({ told_homes: [['Oslo', '2019-02', '2023-04'], ['Bergen', '2023-05', until]], sent: [['2023-06', 1], ['2024-08', 2]] });
    return records(files, buildLife([], [], [], towns, files)).filter(({ kind }) => kind === 'home');
  };
  const [oslo, bergen] = homes('');
  assert.deepEqual([oslo, bergen].map((entry) => textOf(entry)), ['Home in Oslo, Feb 2019 to Apr 2023', 'Home in Bergen, since May 2023']);
  assert.equal(lineRu(bergen), 'Дом: Берген, с мая 2023');
  assert.equal(bergen.text, 'Home in Bergen, May 2023 to Aug 2024', 'the rules read the months as before');
  assert.equal(textOf(homes('2024-08')[1]), 'Home in Bergen, May 2023 to Aug 2024');
});

// ---------- who somebody with a role is ----------

test('a line that only has the word in it is shown, and never told as the answer', async () => {
  const mine = small({
    people: ['Priya Nair'],
    notes: [['2024-02-05', 'The lawyer called back about the fence'], ['2024-05-05', "My mom's accountant Omar is ill"], ['2026-05-03', 'I fired my dentist today'], ['2025-05-04', 'Мой врач не отвечает']],
    said: [['2025-11-11', 'Irene Moss', 'Irene Moss', 'my plumber Bruno is late']],
  });
  for (const question of ['who is my lawyer', "What's my dentist's name?", 'who is my accountant', 'who is my surgeon', 'who is my plumber', 'кто мой врач', 'Кто мой адвокат?']) assert.match(say(await mine(question)), /^\?/u, question);
  assert.equal(roleAsked('who is my best friend'), null);
  assert.equal(roleAsked("who is my brother's lawyer"), null);
  assert.equal(roleAsked('кто мой научный руководитель')?.en.includes('boss'), false);
});

test('what I wrote down under this very question is told, and nothing else with the word in it', async () => {
  const others: [string, string][] = [['1996', "Giggling at my teacher's green hat: I giggled at my teacher until the bell rang"], ['2025-02-13', 'The dentist called back about the fence']];
  const asked = small({ notes: [...others, ['2026-05-03', 'Кто был моим первым учителем: Борис Глебович'], ['2026-05-04', 'Who is my dentist: Vera Lind']] });
  await each(asked, [['Кто был моим первым учителем?', /Борис Глебович/u], ['who is my dentist', /Vera Lind/u]]);
  await each(small({ notes: [...others, ['2026-05-03', 'Семейная викторина, «Как звали мою первую учительницу»: Эдда Мосс']] }), [['как звали мою первую учительницу', /Эдда Мосс/u]]);
  await each(small({ notes: others }), [['Кто был моим первым учителем?', /^\?/u], ['как звали мою первую учительницу', /^\?/u], ['who was my first teacher', /^\?/u], ['who is my dentist', /^\?/u]]);
});

// ---------- trips I told myself ----------

/** A life at home in Berlin, with photos of these days in these towns and trips I told in my_trips.csv. */
const travels = (away: [town: string, days: string[]][], told: [string, string, string][]) => {
  const home = [...Array(24)].flatMap((_, n) => ['03', '12', '27'].map((day) => [`${2024 + Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}-${day}`, 'Berlin']));
  const photos = [...home, ...away.flatMap(([town, days]) => days.map((day) => [day, town]))].map(([day, place], i) => ({ id: `p${i}`, day, place }));
  const files = lifeFromJson({ told_trips: told });
  const life = buildLife(photos, [], [], towns, files);
  const at = lifeToAsk({ life, files, notes: [], mine: {}, today: TODAY, name: 'Irene Brooks', records: records(files, life), pairs: [] });
  return { trips: life.trips.map(({ start, end, places, note }) => [start, end, places.join(', '), note]), ask: async (question: string) => (await firstAnswer(question, at)).reply };
};

test('two trips I named stay two, though the second begins two days after the first', async () => {
  const away: [string, string[]][] = [['Oslo', ['2025-05-14', '2025-05-15', '2025-05-16']], ['Rome', ['2025-05-18', '2025-05-19', '2025-05-20', '2025-05-21']]];
  assert.equal(travels(away, []).trips.length, 1, 'nothing told: one trip, as before');
  const { trips, ask } = travels(away, [['2025-05-14', '2025-05-16', 'The boat show with Priya'], ['2025-05-18', '2025-05-21', 'Hugo turns forty']]);
  assert.deepEqual(trips, [['2025-05-14', '2025-05-16', 'Oslo', 'The boat show with Priya'], ['2025-05-18', '2025-05-21', 'Rome', 'Hugo turns forty']]);
  await each(ask, [
    ['What was my last trip?', /^My last trip was to Rome \(Italy\), May 18 to 21, 2025, 4 days/u],
    ['How many trips did I take in 2025?', /^I went on 2 trips in 2025/u],
    ['When was my last trip to Oslo?', /May 14 to 16, 2025, 3 days/u],
  ]);
  // one of the two has a name: its days are its own, and the other is a trip beside it
  assert.deepEqual(travels(away, [['2025-05-18', '2025-05-21', 'Hugo turns forty']]).trips.map(([start, , , note]) => [start, note]), [['2025-05-14', ''], ['2025-05-18', 'Hugo turns forty']]);
  // a range with no name still only joins
  assert.equal(travels(away, [['2025-05-18', '2025-05-21', '']]).trips.length, 1);
});

test('две названные поездки в один город подряд остаются двумя', async () => {
  const away: [string, string[]][] = [['Lisbon', ['2024-02-14', '2024-02-15', '2024-02-16', '2024-02-18', '2024-02-19', '2024-02-20']]];
  assert.equal(travels(away, []).trips.length, 1);
  const { trips, ask } = travels(away, [['2024-02-14', '2024-02-16', 'Серфинг с Верой'], ['2024-02-17', '2024-02-20', 'Конференция о маяках']]);
  assert.deepEqual(trips, [['2024-02-14', '2024-02-16', 'Lisbon', 'Серфинг с Верой'], ['2024-02-18', '2024-02-20', 'Lisbon', 'Конференция о маяках']]);
  await each(ask, [
    ['Сколько поездок у меня было в 2024 году?', /(?<!\d)2 поездк/u],
    ['Когда была моя первая поездка в Лиссабон?', /14–16 февраля 2024/u],
    ['Когда была моя последняя поездка в Лиссабон?', /18–20 февраля 2024/u],
  ]);
  // a photo from the evening before the first day is still of that trip, and the name stays
  assert.deepEqual(travels([['Lisbon', ['2024-02-13', '2024-02-14', '2024-02-15']]], [['2024-02-14', '2024-02-16', 'Серфинг с Верой']]).trips, [['2024-02-13', '2024-02-15', 'Lisbon', 'Серфинг с Верой']]);
});

// ---------- a why and the titles of AI chats ----------

test('the title of an AI chat is no reason', async () => {
  const files = lifeFromJson({
    notes: [['2024-05', [['2024-05-10', 'I left the choir', ''], ['2024-05-12', 'Singing every night made my throat hurt', '']]]],
    asked: [['2024-05', [['2024-05-09', 'Choir Uniform Ideas'], ['2024-05-11', 'Why People Leave Choirs'], ['2024-05-13', 'Soup Recipe']]]],
  });
  const found = records(files, buildLife([], [], [], towns, files));
  const got = await answer(found, 'why did I leave the choir', undefined, Infinity, 30, TODAY);
  assert.equal(got.kind === 'found' && got.top[0].kind, 'my note');
  const top = got.kind === 'found' ? got.top : [];
  const [first, last] = [top.findIndex(({ kind }) => kind === 'AI chat'), top.findLastIndex(({ kind }) => kind === 'my note')];
  assert.ok(first === -1 || first > last, 'none stands before what I wrote');
  assert.equal(top.some(({ text }) => text === 'Soup Recipe'), false, 'and none comes in for its day alone');
});

// ---------- somebody the file calls something else now ----------

const snapshot = (made: string, people: string[], chats: [string, string, string][]): ExportFile => file('my-life.selfkeeper.json', JSON.stringify({
  lifekeeper: 'snapshot', version: 1, made, their_days: true, chats,
  people: people.map((name) => [name, { first: '2020-01-01', last: '2026-01-01', messages: 40, mine: 20 }]),
}));
const write = (mine: Mine, words: [string, string][]) => words.reduce((had, [key, value]) => withMine(had, key, value), mine);

test('what I wrote about somebody goes along when a newer file from my computer has another name for the same chat', async () => {
  const was = await readFiles([snapshot('2026-01-01', ['omar_r', 'Omar Reyes'], [['Instagram chats', '55', 'omar_r'], ['Telegram chats', '7', 'Omar Reyes']])], [], towns);
  const now = await readFiles([snapshot('2026-02-01', ['Omar Reyes'], [['Instagram chats', '55', 'Omar Reyes'], ['Telegram chats', '7', 'Omar Reyes']])], [], towns);
  const again = lifeFromJson(kept(lifeToJson(was))); // as the phone keeps it between two openings
  for (const before of [was, again]) {
    const typed: Mine = { [mineKey.personIs('omar_r')]: 'my brother' };
    const after = write(typed, carryOver(typed, before, now));
    assert.deepEqual([keptName(after, 'omar_r'), after[mineKey.personIs('Omar Reyes')]], ['Omar Reyes', 'my brother'], 'under the name the new file has');
  }
  // words under both names: the kept one's stay, and what it had none of comes
  const both: Mine = { [mineKey.personIs('omar_r')]: 'from the choir', [mineKey.personIs('Omar Reyes')]: 'my brother', [mineKey.personClose('omar_r')]: 'yes' };
  const after = write(both, carryOver(both, was, now));
  assert.deepEqual([keptName(after, 'omar_r'), after[mineKey.personIs('Omar Reyes')], after[mineKey.personClose('Omar Reyes')]], ['Omar Reyes', 'my brother', 'yes']);
  assert.deepEqual(carryOver({}, was, now), [], 'nothing written, nothing to carry');
  // two people I called two people stay two
  const parted: Mine = { ...both, [notSameKey('omar_r', 'Omar Reyes')]: 'yes' };
  assert.deepEqual(carryOver(parted, was, now), []);
});

test('words go nowhere when the numbers leave a doubt whose page it is', async () => {
  const tg = (n: string, name: string): [string, string, string] => ['Telegram chats', n, name];
  const read_ = (made: string, chats: [string, string, string][]) => readFiles([snapshot(made, [...new Set(chats.map(([, , name]) => name))], chats)], [], towns);
  const typed: Mine = { [mineKey.personIs('Leo')]: 'from the choir', [mineKey.personGone('Leo')]: 'yes' };
  // two chats under one name, which the new file tells apart
  assert.deepEqual(carryOver(typed, await read_('2026-01-01', [tg('1', 'Leo'), tg('2', 'Leo')]), await read_('2026-02-01', [tg('1', 'Leo Hart'), tg('2', 'Leo Stone')])), []);
  // a name that moves on: 1 was Leo and is Leo Hart, 2 was Leo Hart and is Leo Stone
  const both: Mine = { ...typed, [mineKey.personIs('Leo Hart')]: 'the plumber' };
  assert.deepEqual(carryOver(both, await read_('2026-01-01', [tg('1', 'Leo'), tg('2', 'Leo Hart')]), await read_('2026-02-01', [tg('1', 'Leo Hart'), tg('2', 'Leo Stone')])), []);
  // somebody else is called Leo now, and the chat of the other Leo Hart isn't in the new file
  assert.deepEqual(carryOver(typed, await read_('2026-01-01', [tg('1', 'Leo'), tg('3', 'Omar Reyes')]), await read_('2026-02-01', [tg('1', 'Leo Hart'), tg('3', 'Leo')])), []);
  assert.deepEqual(carryOver(both, await read_('2026-01-01', [tg('1', 'Leo'), tg('2', 'Leo Hart')]), await read_('2026-02-01', [tg('1', 'Leo Hart')])), []);
  // the same when the file says it by names, and its numbers say something else
  const says = { ...JSON.parse(new TextDecoder().decode(snapshot('2026-02-01', ['Leo Hart', 'Leo Stone'], [tg('1', 'Leo Hart'), tg('2', 'Leo Stone')]).read() as Uint8Array)), renamed: [['Leo', 'Leo Hart']] };
  assert.deepEqual(carryOver(typed, await read_('2026-01-01', [tg('1', 'Leo'), tg('2', 'Leo Hart')]), await readFiles([file('my-life.selfkeeper.json', JSON.stringify(says))], [], towns)), []);
  // no doubt: one chat, one new name
  assert.equal(write(typed, carryOver(typed, await read_('2026-01-01', [tg('1', 'Leo'), tg('2', 'Vera')]), await read_('2026-02-01', [tg('1', 'Leo Hart'), tg('2', 'Vera')])))[mineKey.personGone('Leo Hart')], 'yes');
});

test('a chat I took out stays out when the next file calls it something else', async () => {
  const file_ = (made: string, name: string) => {
    const one = JSON.parse(new TextDecoder().decode(snapshot(made, [name, 'Vera Lind'], [['Telegram chats', '7', name], ['Telegram chats', '8', 'Vera Lind']]).read() as Uint8Array));
    return file('my-life.selfkeeper.json', JSON.stringify({ ...one, replies: [['2026-01-01', name, 'The boat is mine', 'no'], ['2026-01-02', 'Vera Lind', 'Soup?', 'yes']], said: [['2026-01-03', name, name, 'Fine']] }));
  };
  const mine: Mine = { [mineKey.out('chat', 'omar_r')]: '2026-01-05' };
  const was = await readFiles([file_('2026-01-01', 'omar_r')], [], towns, undefined, undefined, leaveFrom(leaveText(mine)));
  assert.deepEqual([[...was.people.keys()], was.numbers.get('Telegram chats 7')], [['Vera Lind'], 'omar_r']);
  const kept_ = lifeFromJson(kept(lifeToJson(was))); // as the phone keeps it
  const now = await readFiles([file_('2026-02-01', 'Omar Reyes')], [], towns, undefined, undefined, withNumbers(leaveFrom(leaveText(mine)), kept_.numbers));
  assert.deepEqual([[...now.people.keys()], now.replies.map(([, name]) => name), now.said.length], [['Vera Lind'], ['Vera Lind'], 0]);
  const after = write(mine, stillOut(mine, kept_, now));
  assert.deepEqual([after[mineKey.out('chat', 'Omar Reyes')], after[mineKey.out('chat', 'omar_r')]], ['2026-01-05', '2026-01-05']);
  assert.deepEqual(stillOut(after, now, now), [], 'once');
  // and the reading after that one needs no number: the mark has the new name
  assert.deepEqual([...(await readFiles([file_('2026-02-01', 'Omar Reyes')], [], towns, undefined, undefined, leaveFrom(leaveText(after)))).people.keys()], ['Vera Lind']);
});

test('after an update the file that is here is read once more before a newer one takes its place', () => {
  const [old, other] = [{ id: '1', label: 'my-life.selfkeeper.json' }, { id: '2', label: 'result.json' }];
  assert.equal(readsBefore(NOT_READING, [old, other], READERS - 1, READERS), true);
  assert.equal(readsBefore(NOT_READING, [old], READERS, READERS), false, 'read by this Selfkeeper already');
  assert.equal(readsBefore(NOT_READING, [other], READERS - 1, READERS), false, 'no file from my computer is here');
  assert.equal(readsBefore(NOT_READING, [old], null, READERS), false, 'nothing was ever read');
  assert.equal(readsBefore({ ...NOT_READING, inARow: 2 }, [old], READERS - 1, READERS), false, 'never after two stops in a row');
  assert.equal(readsBefore({ ...NOT_READING, stopped: [{ ...old, shown: true }] }, [old], READERS - 1, READERS), false, 'nor a file the app closed at');
});

test('the other names a chat had come with the file', async () => {
  const one = { ...JSON.parse(new TextDecoder().decode(snapshot('2026-02-01', ['Vera Lind'], []).read() as Uint8Array)), renamed: [['Vera', 'Vera Lind']] };
  const was = await readFiles([snapshot('2026-01-01', ['Vera'], [])], [], towns);
  const now = await readFiles([file('my-life.selfkeeper.json', JSON.stringify(one))], [], towns);
  const typed: Mine = { [mineKey.personIs('Vera')]: 'my aunt' };
  const after = write(typed, carryOver(typed, was, now));
  assert.equal(after[mineKey.personIs(keptName(after, 'Vera Lind'))], 'my aunt');
});
