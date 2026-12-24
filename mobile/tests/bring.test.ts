// Bringing in my messages and notes with one shortcut (core/bring.ts): what it is told, how it ended, what the rows say.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { cameBack, ended, handedOver, KINDS, lately, NAME, NO_ROAD, NO_ROADS, rowOf, runOf, started, startLink, wanted, type Roads } from '../src/core/bring.ts';
import { buildLife } from '../src/core/life.ts';
import { lately as recently } from '../src/core/moments.ts';
import { FileLife } from '../src/core/readers.ts';
import { NOTHING_HANDED, withShortcuts, type FromShortcuts, type Handed } from '../src/core/shortcut.ts';
import { pairs } from '../src/core/twin.ts';

const DAY = 86_400_000;
const NOW = new Date('2026-12-23T18:00:00').getTime();
const at = (days: number) => NOW - days * DAY;
const some = (n: number, from: number): Handed[] => Array.from({ length: n }, (_, i): Handed => [at(from) + ((from * DAY) / n) * i, 'Paul Reed', 'Paul Reed', `Hello ${i}`]);
const messages = (list: Handed[]): FromShortcuts => ({ messages: list, notes: [] });
const go = (roads: Roads, kind: 'messages' | 'notes', now = NOW, back?: number): Roads => ({ ...roads, [kind]: started(roads[kind], kind, now, back) });
/** what the Swift side counts from want.json, the way WhatToBring.swift does */
const days = (roads: Roads, kind: 'messages' | 'notes', now: number) => {
  const times = wanted(roads)[kind];
  return times && now / 1000 >= times[1] ? Math.min(36_500, Math.max(1, Math.ceil((now / 1000 - times[0]) / 86_400))) : 0;
};

test('nothing is wanted until I ask, and then only what I asked for', () => {
  assert.deepEqual(wanted(NO_ROADS), {});
  const asked = go(NO_ROADS, 'messages');
  assert.deepEqual(KINDS.map((kind) => days(asked, kind, NOW + 5000)), [31, 0]);
  assert.deepEqual(KINDS.map((kind) => days(go(NO_ROADS, 'notes'), kind, NOW)), [0, Math.ceil(NOW / DAY)]);
  assert.equal(days(go(NO_ROADS, 'messages', NOW, 91), 'messages', NOW), 91);
});

test('after the first time, since the last one, and not again within the hour', () => {
  const run = runOf(`messages-31-${NOW + 60_000}.txt`);
  assert.deepEqual(run, { kind: 'messages', days: 31, at: NOW + 60_000 });
  const roads = handedOver(go(NO_ROADS, 'messages'), run, messages(some(40, 30)), false, NOW + 61_000, NOW - 1000);
  assert.deepEqual(roads.messages, { ...NO_ROAD, at: NOW + 60_000 });
  assert.equal(days(roads, 'messages', NOW + 30 * 60_000), 0);
  assert.equal(days(roads, 'messages', NOW + 2 * 3_600_000), 2);
  assert.equal(days(roads, 'messages', NOW + 5 * DAY), 6);
  // I ask myself: at once
  assert.equal(days(go(roads, 'messages', NOW + 120_000), 'messages', NOW + 120_000), 2);
  // a run that was asked for nothing says nothing
  assert.equal(handedOver(roads, runOf(`messages-0-${NOW + 90_000}.txt`), NOTHING_HANDED, true, NOW + 90_000, NOW), roads);
});

test('a run I did not start, while the app is open, ran by itself; one from the Shortcuts app did not', () => {
  const had: Roads = { ...NO_ROADS, messages: { ...NO_ROAD, at: at(2) } };
  const run = runOf(`messages-3-${NOW}.txt`);
  assert.equal(handedOver(had, run, NOTHING_HANDED, true, NOW, NOW - 4000).messages.own, true);
  assert.equal(handedOver(had, run, NOTHING_HANDED, true, NOW + 9000, NOW + 5000).messages.own, false);
  assert.equal(handedOver(go(had, 'messages'), run, NOTHING_HANDED, true, NOW, NOW - 4000).messages.own, false);
  // started for my notes, it brings what is new in my messages too, and nobody would call that by itself
  assert.equal(handedOver(go(had, 'notes'), run, NOTHING_HANDED, true, NOW, NOW - 4000).messages.own, false);
  assert.equal(handedOver(had, run, NOTHING_HANDED, true, NOW, Infinity).messages.own, false, 'the app was behind another one');
  assert.equal(go({ ...had, messages: { ...had.messages, own: true } }, 'messages').messages.own, false, 'I had to do it myself');
});

test('a shortcut of my own, which never asked, counts for what is in it', () => {
  const run = runOf('0F0C7E5A-3E0B-4E0E-9A55-6B1E1B1F7A11.txt');
  assert.deepEqual(run, { kind: null, days: null, at: null });
  const roads = handedOver(NO_ROADS, run, { messages: some(3, 2), notes: [['2024-05-04', 'Balcony', 'Tomatoes']] }, false, NOW, NOW);
  assert.deepEqual(KINDS.map((kind) => roads[kind].at), [NOW, NOW]);
  assert.deepEqual(handedOver(NO_ROADS, run, NOTHING_HANDED, true, NOW, NOW), NO_ROADS);
});

test('something came that is no message and no note', () => {
  const roads = handedOver(go(NO_ROADS, 'notes'), runOf(`notes-9-${NOW}.txt`), NOTHING_HANDED, false, NOW, NOW);
  assert.equal(roads.notes.end, 'unread');
  assert.equal(roads.messages.end, null);
  assert.equal(handedOver(NO_ROADS, runOf('x.txt'), NOTHING_HANDED, false, NOW, NOW).messages.end, 'unread');
});

test('a run that stopped before the day it should have gone back to says so, until one goes further', () => {
  const asked = go(NO_ROADS, 'messages');
  const cut = handedOver(asked, runOf(`messages-31-${NOW}.txt`), messages(some(500, 6)), false, NOW, NOW).messages;
  assert.equal(cut.cut, '2026-12-17');
  const whole = (n: number, from: number, run: string, had = NO_ROADS) => handedOver(had, runOf(run), messages(some(n, from)), false, NOW, NOW).messages.cut;
  assert.equal(whole(500, 30, `messages-31-${NOW}.txt`), null);
  assert.equal(whole(60, 6, `messages-31-${NOW}.txt`), null, 'there just were no more');
  const had = { ...NO_ROADS, messages: cut };
  assert.equal(whole(5, 1, `messages-2-${NOW}.txt`, had), '2026-12-17');
  assert.equal(whole(300, 80, `messages-91-${NOW}.txt`, had), null);
});

test('Shortcuts comes back, and the app knows how it ended', () => {
  const link = startLink();
  assert.match(link, /^shortcuts:\/\/x-callback-url\/run-shortcut\?name=Bring%20to%20Selfkeeper&x-success=selfkeeper%3A%2F%2Ffrom-shortcuts%3Fhow%3Ddone&/);
  const error = /x-error=([^&]+)/.exec(link)![1];
  assert.deepEqual(cameBack(`${decodeURIComponent(error)}&errorCode=1&errorMessage=This%20is%20it`), { how: 'failed', said: 'This is it' });
  assert.deepEqual(cameBack('selfkeeper://from-shortcuts?how=done&result=my%20words'), { how: 'done', said: '' });
  assert.deepEqual(cameBack('/from-shortcuts?how=stopped'), { how: 'stopped', said: '' });
  assert.deepEqual(cameBack('selfkeeper://from-shortcuts?how=failed&errorMessage=100%'), { how: 'failed', said: '100%' });
  for (const other of ['selfkeeper://add?from=http://192.168.1.4/x', 'selfkeeper://from-shortcuts', 'selfkeeper://from-shortcuts?how=else', 'file:///x/from-shortcuts?how=done', '/']) assert.equal(cameBack(other), null, other);
});

test('what the phone said decides if the switch is shown, and what I asked for stays', () => {
  const asked = go(NO_ROADS, 'messages', NOW, 366);
  const no = ended(asked, { how: 'failed', said: 'This action is trying to share 214 Messages items, which is not allowed.' });
  assert.equal(no.messages.end, 'refused');
  assert.equal(no.notes, NO_ROAD);
  assert.deepEqual(wanted(no), {}, 'the automation would run into it each time');
  assert.equal(days(go(no, 'messages', NOW + 60_000), 'messages', NOW + 60_000), 367, 'trying again goes as far back');
  assert.equal(ended(asked, { how: 'failed', said: 'Access to Messages was not allowed.' }).messages.end, 'failed');
  const gone = ended(asked, { how: 'failed', said: 'Could not find the shortcut “Bring to Selfkeeper.”' });
  assert.deepEqual([gone.messages.end, wanted(gone)], ['missing', {}]);
  assert.equal(rowOf('messages', gone.messages, 47, '2026-12-23').detail, 'The shortcut isn’t there');
  assert.equal(ended(asked, { how: 'done', said: '' }).messages.end, 'nothing');
  assert.equal(ended(asked, { how: 'stopped', said: '' }).messages.end, 'stopped');
  // a try that was stopped later on doesn't end the runs by themselves
  const later = ended(go({ ...NO_ROADS, messages: { ...NO_ROAD, at: at(1) } }, 'messages'), { how: 'stopped', said: '' });
  assert.equal(days(later, 'messages', NOW), 2);
});

test('the row says how it is, and a check only when there is nothing to do', () => {
  const row = (road: Partial<typeof NO_ROAD>, n: number, kind: 'messages' | 'notes' = 'messages') => rowOf(kind, { ...NO_ROAD, ...road }, n, '2026-12-23');
  assert.deepEqual(row({}, 0), { detail: 'Who I write with, and when', right: 'Bring in', check: false });
  assert.deepEqual(row({}, 12, 'notes'), { detail: '12 notes came in', right: null, check: true });
  assert.deepEqual(row({ at: NOW }, 40), { detail: 'In up to today', right: null, check: true });
  assert.deepEqual(row({ at: at(3) }, 40), { detail: 'In up to Dec 20, 2026', right: null, check: true });
  assert.deepEqual(row({ at: at(3), own: true }, 40), { detail: 'New ones come in by themselves', right: null, check: true });
  assert.deepEqual(row({ at: at(9), own: true }, 40), { detail: 'They stop at Dec 14, 2026', right: 'Bring new ones', check: false });
  assert.deepEqual(row({ at: NOW }, 0), { detail: 'The shortcut found none', right: 'Try again', check: false });
  assert.deepEqual(row({ at: NOW, end: 'refused' }, 40), { detail: 'The last try didn’t work', right: 'See why', check: false });
  assert.deepEqual(row({ started: NOW }, 0), { detail: 'Waiting for the Shortcuts app', right: null, check: false });
});

test('who I talked to this month: people I wrote with, by how much, from the first day there is', () => {
  const say = (days: number, chat: string, from: string): Handed => [at(days), chat, from, 'Hi'];
  const all = [
    say(40, 'Leo Hart', 'Leo Hart'), say(40, 'Leo Hart', 'Irene Brooks'),
    say(29, 'Paul Reed', 'Paul Reed'), say(28, 'Paul Reed', 'Irene Brooks'), say(27, 'Paul Reed', 'Paul Reed'),
    say(5, 'Anna Berg', 'Irene Brooks'), say(4, 'Anna Berg', 'Anna Berg'),
    say(3, 'Choir', 'Anna Berg'), say(3, 'Choir', 'Paul Reed'), say(3, 'Choir', 'Irene Brooks'),
    say(2, '72975', ''), say(1, 'Dentist', 'Dentist'),
  ];
  assert.deepEqual(lately(all, new Set(), NOW), { since: null, people: [{ name: 'Paul Reed', n: 3 }, { name: 'Anna Berg', n: 2 }] });
  assert.equal(lately(all.slice(5), new Set(), NOW)!.since, '2026-12-18');
  assert.equal(lately(all.slice(0, 2), new Set(), NOW), null);
});

test('the shortcut, the app and the actions go by the same names', () => {
  const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const swift = read('plugins/shortcuts/WhatToBring.swift');
  for (const kind of KINDS) assert.ok(swift.includes(`Wanted.days("${kind}")`), kind);
  assert.ok(swift.includes('want.json') && read('src/data/shortcuts.ts').includes("'want.json'"));
  assert.ok(read('plugins/shortcuts/build.py').includes(`"${NAME}"`));
});

test('a life of one month of messages: the questions on the page have answers, and nobody is called new', async () => {
  const say = (days: number, from: string, text: string): Handed => [at(days), 'Paul Reed', from, text];
  const month = Array.from({ length: 40 }, (_, i) => say(28 - i / 2, i % 2 ? 'Irene Brooks' : 'Paul Reed', i % 2 ? 'I will bring the ladder' : 'The concert starts at seven'));
  const files = withShortcuts(new FileLife(), messages(month));
  const life = buildLife([], [], [], null as never, files);
  const ready = lifeToAsk({ life, files, notes: [], mine: {}, today: '2026-12-23', name: null, records: records(files, life), pairs: pairs(files) });
  const said = async (q: string) => JSON.stringify((await firstAnswer(q, ready)).reply);
  assert.match(await said('What did Paul Reed write?'), /The concert starts at seven/);
  assert.match(await said('What did I write to Paul Reed?'), /I wrote to Paul Reed on .*I will bring the ladder/);
  const now = recently(life, '2026-12-23')!;
  assert.deepEqual([now.people[0], now.newer], [['Paul Reed', 40], []]);
});
