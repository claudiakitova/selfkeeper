// One chat or one service taken out: it is gone from everything, exactly, nothing else changes, a newer copy doesn't bring it in, and one
// mark less has it back. The file from a computer has numbers only: what can't be told apart in it stays, and is said.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { buildLife } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { chatIn, outOn, serviceHas, servicesIn, stillHere } from '../src/core/out.ts';
import { Towns } from '../src/core/places.ts';
import { lifeToJson, readFiles, type ExportFile, type FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { typedFile, typedFrom } from '../src/core/typed.ts';
import { leaveFrom, leaveText, outs, serviceBy, SERVICES, withNumbers, without } from '../src/core/without.ts';
import { irene, say } from './small.ts';
import { exportEntries, folderFiles } from './walk.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { files, photos } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const ON = '2026-12-26';
const service = (...ids: string[]): Mine => Object.fromEntries(ids.map((id) => [`out:service:${id}`, ON]));
const chat = (...names: string[]): Mine => Object.fromEntries(names.map((name) => [`out:chat:${name}`, ON]));
const leave = (mine: Mine) => leaveFrom(leaveText(mine));
const open = (list: ExportFile[], mine: Mine = {}, me: string[] = []) => readFiles(list, me, towns, undefined, null, leave(mine));
const file = (name: string, content: unknown): ExportFile => ({ name, read: () => new TextEncoder().encode(typeof content === 'string' ? content : JSON.stringify(content)) });
/** What both ways have to agree on. Who wrote how many of a month's messages isn't in a file with numbers, so `sent` is near, not equal. */
const facts = (life: FileLife) => {
  const { skipped: _, sent: __, me: ___, renamed: ____, ...rest } = lifeToJson(life) as Record<string, unknown>;
  // a month may stand in another place of its list
  const inOrder = (one: unknown): unknown => (Array.isArray(one) ? one.map(inOrder).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)) : one);
  return Object.fromEntries(Object.entries(JSON.parse(JSON.stringify(rest))).map(([key, value]) => [key, inOrder(value)]));
};

test('nothing taken out: the same object', () => {
  assert.equal(leaveText({ 'day:2026-01-01': 'Snow' }), '');
  assert.equal(without(files, leave({})), files);
  assert.equal(without(files, leave(service('signal'))), files, 'nothing of it is here');
  assert.equal(without(files, leave(chat('Nobody here'))), files);
});

test('read without a service, or without a chat, is what is read with the service taken out of it afterwards', async () => {
  const demo = await exportEntries(folderFiles(new URL('../../demo/exports', import.meta.url)), new Map());
  const all = await open(demo);
  const some = servicesIn(all).map((one) => one.service.id);
  assert.ok(some.length >= 15, some.join(' '));
  const cases: Mine[] = [...some.map((id) => service(id)), service(...some), ...[...all.people.keys()].map((name) => chat(name))];
  for (const mine of cases) {
    const [before, after] = [await open(demo, mine), without(all, leave(mine))];
    assert.deepEqual(facts(before), facts(after), Object.keys(mine).join(' '));
    const mineIn = (life: FileLife) => [...life.sent.values()].reduce((sum, n) => sum + n, 0);
    assert.ok(Math.abs(mineIn(before) - mineIn(after)) <= mineIn(all) * 0.01, `${Object.keys(mine)}: I wrote ${mineIn(before)}, and ${mineIn(after)}`);
    assert.deepEqual([...before.sent.keys()].filter((month) => !after.sent.has(month)), [], 'no month where I wrote is left without a message');
  }
  const none = await open(demo, service(...some));
  assert.deepEqual([none.people.size, none.replies.length, none.said.length, none.posts.size, none.calendar.size, none.watched.size, none.visits.size], [0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(servicesIn(none), []);
});

const telegram = file('result.json', {
  personal_information: { user_id: 1, first_name: 'Irene', last_name: 'Brooks' },
  chats: { list: [{ name: 'Leo Hart', type: 'personal_chat', id: 7, messages: [
    { type: 'message', date: '2025-03-01T10:00:00', from: 'Leo Hart', from_id: 'user7', text: 'Shall we see the boats on Sunday?' },
    { type: 'message', date: '2025-03-01T10:05:00', from: 'Irene Brooks', from_id: 'user1', text: 'Yes, at noon' }] }] },
});
const whatsapp = (who: string, day = '3/2/25') => file(`WhatsApp Chat with ${who}.txt`, `${day}, 10:00 AM - ${who}: The soup recipe is in the blue book\n${day}, 10:02 AM - Irene Brooks: Found it, thank you\n${day}, 10:03 AM - ${who}: More salt\n`);
const ME = ['Irene Brooks'];

test('somebody I wrote to in two places: only the one place goes, to the message', async () => {
  const both = await open([telegram, whatsapp('Leo Hart'), whatsapp('Mia Stone')], {}, ME);
  assert.equal(chatIn(both, 'Leo Hart'), 'WhatsApp and Telegram');
  assert.equal(both.people.get('Leo Hart')?.messages, 5);
  const left = await open([telegram, whatsapp('Leo Hart'), whatsapp('Mia Stone')], service('whatsapp'), ME);
  const only = await open([telegram], {}, ME);
  assert.deepEqual(facts(left), facts(only));
  assert.deepEqual([...left.sent], [...only.sent]);
  assert.equal(stillHere(left, serviceBy('whatsapp')!), null);
  // the whole chat, wherever it was
  const alone = await open([telegram, whatsapp('Leo Hart'), whatsapp('Mia Stone')], chat('Leo Hart'), ME);
  const mia = await open([whatsapp('Mia Stone')], {}, ME);
  mia.gave = alone.gave; // which of my files has what, from when to when, is said of the files
  assert.deepEqual(facts(alone), facts(mia));
});

test('a newer copy, another name and a joined name don’t bring a chat back', async () => {
  const later = await open([whatsapp('Leo Hart'), whatsapp('Leo Hart', '5/9/26')], chat('Leo Hart'), ME);
  assert.equal(later.people.size, 0);
  const joined = { ...chat('Leo Hart'), 'same:leo.h': 'Leo Hart' };
  assert.equal((await open([whatsapp('leo.h')], joined, ME)).people.size, 0, 'I said that leo.h is Leo Hart');
  assert.equal((await open([whatsapp('leo.h')], chat('Leo Hart'), ME)).people.size, 1, 'and without my word it is somebody else');
});

test('a text to several people is nobody’s own chat, and stays when I take out one of them', async () => {
  const at = Date.UTC(2025, 2, 5, 12);
  const texts = file('sms-20250306.xml', `<smses><sms address="+12125550188" date="${at}" type="1" body="The bikes are back" contact_name="Mia Stone" />
<mms address="+12125550133~+12125550188" date="${at + 1000}" msg_box="1" contact_name="Leo Hart, Mia Stone"><parts><part ct="text/plain" text="Soup at eight?" /></parts><addrs><addr address="+12125550133" type="137" /></addrs></mms></smses>`);
  const out = withNumbers(leave(chat('Mia Stone')), new Map([['text messages 125550188', 'Mia Stone']]));
  assert.deepEqual([...(await readFiles([texts], ME, towns, undefined, null, out)).people.keys()], ['Leo Hart, Mia Stone (group)']);
});

test('the file from my computer: what can be told apart goes, and what stays is said', async () => {
  const both = await open([telegram, whatsapp('Leo Hart'), whatsapp('Mia Stone')], {}, ME);
  const snapshot = file('my-life.selfkeeper.json', { lifekeeper: 'snapshot', version: 1, made: '2026-12-01', ...(lifeToJson(both) as object) });
  const left = await open([snapshot], service('whatsapp'), ME);
  assert.deepEqual([...left.people.keys()], ['Leo Hart'], 'Mia was only there');
  assert.equal(left.said.some(([, who]) => who === 'Mia Stone') || left.replies.some(([, who]) => who === 'Mia Stone'), false);
  const still = stillHere(left, serviceBy('whatsapp')!);
  assert.deepEqual(still?.people, ['Leo Hart']);
  assert.match(still!.words, /^Still here: Leo Hart\. We wrote elsewhere too, and the file from my computer has it added together\./u);
  const none = await open([snapshot], { ...service('whatsapp'), ...chat('Leo Hart') }, ME);
  assert.equal(none.people.size + none.replies.length + none.said.length + none.talk.size, 0);
  assert.equal(stillHere(none, serviceBy('whatsapp')!), null);
  // and a download here that has the same chat doesn't put it back
  assert.equal((await open([snapshot, whatsapp('Mia Stone', '6/1/26')], service('whatsapp'), ME)).people.has('Mia Stone'), false);
});

test('two apps in one list: in a file from my computer neither can go alone, both can', async () => {
  const goodreads = file('goodreads_library_export.csv', 'Book Id,Title,Author,Date Read,Exclusive Shelf\n1,Piranesi,Susanna Clarke,2026/01/18,read\n2,Emma,Jane Austen,,read\n');
  const storygraph = file('storygraph.csv', 'Title,Authors,Read Status,Dates Read,Last Date Read\nPiranesi,Susanna Clarke,read,2026/01/18,2026/01/18\nThe Wall,Marlen Haushofer,read,2025/05/02,2025/05/02\n');
  const both = await open([goodreads, storygraph]);
  const titles = (life: FileLife) => [...life.books.values()].flat().map(([, title]) => title).sort();
  assert.deepEqual(titles(both), ['Piranesi', 'The Wall']);
  // from my own files it is exact, and the book both have stays with the one that stays
  assert.deepEqual(titles(await open([goodreads, storygraph], service('goodreads'))), ['Piranesi', 'The Wall']);
  assert.deepEqual(titles(await open([goodreads, storygraph], service('storygraph'))), ['Piranesi']);
  const snapshot = file('my-life.selfkeeper.json', { lifekeeper: 'snapshot', version: 1, made: '2026-12-01', ...(lifeToJson(both) as object) });
  const one = await open([snapshot], service('goodreads'));
  assert.deepEqual(titles(one), ['Piranesi', 'The Wall']);
  assert.match(stillHere(one, serviceBy('goodreads')!)?.words ?? '', /^Still here: 1 book read\. In the file from my computer it is in one list/u);
  const none = await open([snapshot], service('goodreads', 'storygraph'));
  assert.deepEqual([titles(none), none.undatedBooks], [[], []]);
});

test('my story and Ask have nothing of it, and it comes back whole', async () => {
  const ask = (mine: Mine) => {
    const all = without(files, leave(mine));
    const life = buildLife(photos, [], [], towns, all);
    return { all, life, lines: records(all, life), ask: irene(mine, ON, { files: all, life, records: records(all, life) }) };
  };
  const [before, now] = [ask({}), ask(chat('Leo Hart'))];
  assert.ok(before.life.people.some(({ name }) => name === 'Leo Hart'));
  assert.ok(!now.life.people.some(({ name }) => name === 'Leo Hart'));
  assert.equal(now.life.messages, before.life.messages - files.people.get('Leo Hart')!.messages);
  assert.notEqual(say(await now.ask('When did Leo last write to me?')), say(await before.ask('When did Leo last write to me?')));
  assert.doesNotMatch(say(await now.ask('Who do I write to most?')), /Leo/u);
  assert.equal(ask(service('x')).lines.filter(({ kind }) => kind === 'X post').length, 0);
  assert.ok(before.lines.some(({ kind }) => kind === 'X post'));
  assert.equal(without(files, leave({})), files);
});

test('what I took out is listed, saved with what I typed, and named as I know it', () => {
  const mine = { ...service('whatsapp'), ...chat('Book club (group)'), 'out:service:nothing-like-it': ON };
  assert.deepEqual(outs(mine).map(({ what, name }) => `${what} ${name}`), ['chat Book club (group)', 'service WhatsApp']);
  assert.equal(outOn(outs(mine)[0]), 'Taken out on Dec 26, 2026');
  const back = typedFrom(typedFile({ mine, notes: [], homes: [] }, [], null, ON))!;
  assert.equal(leaveText(back.mine), leaveText(mine));
  assert.equal(serviceHas(files, serviceBy('facebook')!), '15 Facebook posts');
  assert.equal(new Set(SERVICES.flatMap(({ kinds }) => kinds)).size, SERVICES.flatMap(({ kinds }) => kinds).length, 'a kind belongs to one service');
});
