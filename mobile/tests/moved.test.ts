// Messenger chats that go on in Facebook's second file. Facebook leaves encrypted chats out of its download, so a chat
// with someone stops there without having stopped. Until the second file is here, nobody in them is called silent, and
// the questions about people say what is missing. Everyone here is invented.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { goingOn, lookAhead } from '../src/core/ahead.ts';
import { records } from '../src/core/ask.ts';
import { addDays } from '../src/core/dates.ts';
import { buildLife } from '../src/core/life.ts';
import { leftOutLines } from '../src/core/me.ts';
import { chatEnds } from '../src/core/newer.ts';
import { Towns } from '../src/core/places.ts';
import { goesOn, lifeFromJson, lifeToJson, readFiles, SECOND_FILE, type ExportFile } from '../src/core/readers.ts';
import type { SourceState } from '../src/core/sources.ts';
import { lately } from '../src/core/moments.ts';
import { quiet } from '../src/core/today.ts';
import { pairs } from '../src/core/twin.ts';

const TODAY = '2026-12-23';
const towns = new Towns('');
const at = (day: string, hour: number) => Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00Z`);
const file = (name: string, data: unknown): ExportFile => ({ name, read: async () => new TextEncoder().encode(JSON.stringify(data)) });
type Row = { day: string; who: string; text: string; hour: number };
/** They write and I answer, every tenth day or every `step` days. */
function chat(name: string, from: string, to: string, step = 10): Row[] {
  const out: Row[] = [];
  for (let day = from; day <= to; day = addDays(day, step)) out.push({ day, who: name, text: `Are you free on ${day}?`, hour: 9 }, { day, who: 'Mia Stone', text: 'Yes, at eight', hour: 10 });
  return out;
}
const plain = (name: string, rows: Row[], number: number, others = [name]) =>
  file(`facebook-mia.zip/your_activity_across_facebook/messages/inbox/${name.toLowerCase().replace(' ', '')}_${number}/message_1.json`,
    { participants: [...others, 'Mia Stone'].map((one) => ({ name: one })), title: name, messages: [...rows].reverse().map((m) => ({ sender_name: m.who, timestamp_ms: at(m.day, m.hour), content: m.text })) });
const encrypted = (name: string, rows: Row[], n: number) =>
  file(`messages.zip/messages/${name}_${n}.json`, { participants: ['Mia Stone', name], threadName: `${name}_${n}`,
    messages: rows.map((m) => ({ isUnsent: false, media: [], reactions: [], senderName: m.who, text: m.text, timestamp: at(m.day, m.hour), type: 'text' })) });
const telegram = (chats: Record<string, Row[]>) =>
  file('telegram/result.json', { personal_information: { user_id: 1, first_name: 'Mia', last_name: 'Stone' }, chats: { list: Object.entries(chats).map(([name, rows], i) => ({
    name, type: 'personal_chat', id: 100 + i,
    messages: rows.map((m, n) => ({ id: n, type: 'message', date: `${m.day}T${String(m.hour).padStart(2, '0')}:00:00`, from: m.who, from_id: m.who === 'Mia Stone' ? 'user1' : `user${100 + i}`, text: m.text })) })) } });

const friends = ['Zoe Park', 'Sam Reed', 'Lea Moss'];
const MOVED = ['2024-03-09', '2024-04-20', '2024-05-14'];
const whole = friends.map((name) => chat(name, '2020-01-05', '2026-12-20'));
const before = friends.map((name, i) => plain(name, whole[i].filter((m) => m.day < MOVED[i]), 100 + i));
const after = friends.map((name, i) => encrypted(name, whole[i].filter((m) => m.day >= MOVED[i]), i + 1));
const club = plain('Book Club', chat('Zoe Park', '2023-01-02', '2026-12-21'), 900, friends); // a group goes on in the download
const others = telegram({ 'Eva Hall': chat('Eva Hall', '2020-01-03', '2026-12-19'), 'Max Boyd': chat('Max Boyd', '2020-01-04', '2026-12-18'), 'Kim Dale': chat('Kim Dale', '2020-01-03', '2022-06-10') });

async function asking(files: ExportFile[], marks: Record<string, SourceState> = {}, today = TODAY) {
  const life = await readFiles(files, [], towns);
  const built = buildLife([], [], [], towns, life);
  const ends = chatEnds(life, [], today, marks);
  const asked = lifeToAsk({ life: built, files: life, notes: [], mine: {}, today, name: 'Mia Stone', records: records(life, built), pairs: pairs(life), ends });
  return { life, built, ends, say: async (question: string) => { const { reply } = await firstAnswer(question, asked); return reply.kind === 'answer' ? reply.say : reply.kind === 'unknown' ? reply.why : reply.kind; } };
}

test('the two files together are one chat with each of them, however they come', async () => {
  for (const files of [[...before, club, ...after], [...after, club, ...before]]) {
    const { life, ends, say } = await asking(files);
    assert.equal(life.read.get('Messenger chats'), 4);
    friends.forEach((name, i) => assert.deepEqual([life.people.get(name)!.messages, life.people.get(name)!.first], [whole[i].length, '2020-01-05'], name));
    assert.deepEqual([life.encrypted.slice(0, 9), life.skipped.size, ends.goOn.size, goingOn(ends)], ['2026-12-1', 0, 0, '']);
    assert.match(await say('Who did I stop writing to?'), /^I wrote with everyone in my chats/);
    assert.match(await say('When did Zoe and I last write?'), /^The last message between Zoe Park and me was on Dec 1\d, 2026\.$/);
  }
});

test('without the second file: how many go on in it, and what is said for each question', async () => {
  const { life, built, ends, say } = await asking([...before, club]);
  assert.deepEqual([...goesOn(life)], friends);
  assert.equal(life.skipped.get(SECOND_FILE), 3);
  assert.deepEqual([...ends.goOn].sort(), [...friends].sort());
  assert.deepEqual(quiet(built.people, ends), []); // nobody to get back in touch with
  const missing = "3 Messenger chats may go on in Facebook's second file, and it isn't here yet.";
  assert.equal(await say('Who will I still be writing to in December?'), `${missing} Without it I can't tell who I write with now.`);
  assert.equal(await say('Who am I losing touch with?'), `${missing} Without it I can't tell who I write with now.`);
  assert.equal(await say('Who did I stop writing to?'), `${missing} So I can't tell who I stopped writing to.`);
  assert.match(await say('Кому я давно не писала?'), /^Возможно, 3 переписки из Messenger .* Поэтому не видно, с кем переписка прервалась\.$/);
  assert.equal(await say('Will I still write to Sam?'), "My chat with Sam may go on in Facebook's second file, and it isn't here yet, so I can't tell.");
  assert.match(await say('When did Zoe and I last write?'), /^The last message between Zoe Park and me that is here is from Mar \d, 2024, where my copy of that chat ends\.$/);
  assert.match(await say('Кому я ещё буду писать в декабре?'), /^Возможно, 3 переписки из Messenger продолжаются во втором файле Facebook, а его здесь пока нет\. Без него не видно/);
  assert.match(await say('Когда мы с Zoe последний раз переписывались?'), /2024( года)?, на этом моя копия чата заканчивается\.$/);
});

test('nobody drifted from me when only their chat moved', async () => {
  const day = '2025-03-23';
  const life = await readFiles([...friends.map((name, i) => plain(name, chat(name, '2023-01-02', MOVED[i], 3), 100 + i)), plain('Book Club', chat('Zoe Park', '2023-01-02', '2025-03-21'), 900, friends)], [], towns);
  const built = buildLife([], [], [], towns, life);
  assert.equal(lately(built, day)!.drifted.length, 3); // as it looks when nobody says how far each chat goes
  assert.deepEqual(lately(built, day, {}, chatEnds(life, [], day))!.drifted, []);
});

test('other chats keep their guesses, and the friends who only moved are neither silent nor counted', async () => {
  const alone = await asking([others]);
  const both = await asking([others, ...before, club]);
  const chances = ({ built, life, ends }: typeof alone) => lookAhead(built, life, {}, TODAY, ends).stay?.people.map(({ name }) => name).sort();
  assert.deepEqual(chances(both), chances(alone));
  assert.match(await both.say('Who did I stop writing to?'), /^I haven't written with Kim Dale since Jun \d+, 2022\.$/);
  assert.match(await both.say('Who will I still be writing to in December?'), /^I can't know that yet\. In December 2026 I wrote most with Eva and Max\. 3 Messenger chats may go on in Facebook's second file, and it isn't here yet\.$/);
  const stay = lookAhead(both.built, both.life, {}, TODAY, both.ends).stay!;
  assert.ok(stay.people.every(({ chance }) => chance > 0.8), JSON.stringify(stay.people));
});

test('in March, with a newer download and the second file from December', async () => {
  // Lea and I had stopped in June, half a year before the second file was made
  const second = [encrypted('Zoe Park', whole[0].filter((m) => m.day >= MOVED[0]), 1), encrypted('Sam Reed', whole[1].filter((m) => m.day >= MOVED[1]), 2),
    encrypted('Lea Moss', whole[2].filter((m) => m.day >= MOVED[2] && m.day < '2026-06-10'), 3)];
  const march = plain('Book Club', chat('Zoe Park', '2023-01-02', '2027-03-01'), 900, friends);
  const { life, built, ends, say } = await asking([others, ...before, march, ...second], {}, '2027-03-02');
  assert.deepEqual([[...ends.goOn].sort(), ends.again, life.skipped.get(SECOND_FILE)], [['Sam Reed', 'Zoe Park'], true, 2]);
  assert.deepEqual([ends.get('Zoe Park'), ends.get('Lea Moss')], [life.encrypted, life.encrypted]); // Lea's silence is known up to December
  assert.match(await say('Who did I stop writing to?'), /^I haven't written with Kim Dale since Jun \d+, 2022, or with Lea Moss since Jun \d, 2026\.$/);
  const people = lookAhead(built, life, {}, '2027-03-02', ends).stay!.people.map(({ name }) => name);
  assert.ok(people.includes('Zoe Park') && people.includes('Sam Reed') && !people.includes('Lea Moss'), people.join());
  assert.match(await say('Who will I still be writing to in December?'), /^I can't know that yet\. In [A-Z][a-z]+ \d{4} I wrote most with [^.]+\.$/); // and nothing of the second file: what I have of them is new enough
  assert.equal(goingOn(ends), "2 Messenger chats may go on in a newer second file from Facebook, and it isn't here yet.");
});

test('a download from before says nothing of it, nor does one I said I no longer use', async () => {
  const old = friends.map((name, i) => plain(name, whole[i].filter((m) => m.day < (i ? '2022-03-01' : '2021-03-01')), 100 + i));
  const { life, say } = await asking(old);
  assert.equal(life.skipped.size, 0);
  assert.match(await say('Who did I stop writing to?'), /^I haven't written with Zoe Park since Feb /);
  const left = await asking([...before, club], { facebook: { status: 'skip', on: '2026-12-20' } });
  assert.deepEqual([left.ends.goOn.size, left.ends.get('Zoe Park')], [0, TODAY]);
  assert.match(await left.say('Who did I stop writing to?'), /^I haven't written with Zoe Park since Mar /);
});

test('kept and loaded again, and beside the file from my computer', async () => {
  const { life } = await asking([...before, club]);
  assert.equal(lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(life)))).encrypted, '');
  const second = (await asking([...before, club, ...after])).life;
  assert.equal(lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(second)))).encrypted, second.encrypted);
  // the computer had only the first file: its count goes when the phone has the second one
  const computer = file('my-life.selfkeeper.json', { lifekeeper: 'snapshot', version: 1, made: '2026-12-22', ...(lifeToJson(life) as object) });
  assert.equal((await readFiles([computer], [], towns)).skipped.get(SECOND_FILE), 3);
  const now = await readFiles([computer, ...after], [], towns);
  assert.deepEqual([now.skipped.has(SECOND_FILE), now.people.get('Zoe Park')!.last >= '2026-12-10'], [false, true]);
});

test('what was not read, in a sentence', () => {
  assert.deepEqual(leftOutLines(new Map(), new Map([[SECOND_FILE, 6], ['damaged or locked files in a zip', 1], ['photos, videos and other files Selfkeeper doesn’t read', 1], ["WhatsApp chats with dates Selfkeeper can't read", 1]])), [
    '6 Messenger chats may go on in a second file. Facebook leaves encrypted chats out of its download. How to get them is on Add, under Facebook.',
    '1 damaged or locked file in a zip',
    '1 other file Selfkeeper doesn’t read',
    "1 WhatsApp chat with dates Selfkeeper can't read",
  ]);
});
