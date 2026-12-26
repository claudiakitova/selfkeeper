// How much of my digital self is in, and the one next step (src/core/progress.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { alsoIn, building, inWords, showBar, toldLine } from '../src/core/progress.ts';
import { SOURCES } from '../src/core/sources.ts';

test('nothing in yet: start with my photos', () => {
  const start = building(new Map(), false);
  assert.equal(start.total, SOURCES.length + 1);
  assert.equal(start.done, 0);
  assert.deepEqual(start.next, { id: 'photos', name: 'Photos', why: 'photos' });
});

test('with photos in, the next step is a file I can make myself right now', () => {
  const next = building(new Map(), true).next;
  assert.equal(next?.why, 'quick');
  assert.equal(SOURCES.find((source) => source.id === next?.id)?.now, true);
});

test('a copy I asked for comes first, a part that was read is in, and a part I skip does not count', () => {
  const read = new Map([['WhatsApp chats', 3], ['Telegram chats', 5]]);
  const now = building(read, true, { google: { status: 'asked', on: '2026-12-01' }, netflix: { status: 'skip', on: '2026-12-01' }, spotify: { status: 'have', on: '2026-12-02' } });
  assert.deepEqual(now.next, { id: 'google', name: 'Google', why: 'waiting' });
  assert.equal(now.total, SOURCES.length); // photos and every service but Netflix
  assert.equal(now.done, 4); // photos, WhatsApp, Telegram (from a computer's file) and Spotify
  assert.equal(now.parts.find((part) => part.id === 'telegram')?.state, 'in');
});

test('a copy that takes weeks does not hold up the next step until it is worth looking for', () => {
  const marks = { spotify: { status: 'asked' as const, on: '2026-12-22' } };
  assert.equal(building(new Map(), true, marks, SOURCES, '2026-12-23').next?.why, 'quick');
  assert.deepEqual(building(new Map(), true, marks, SOURCES, '2026-12-30').next, { id: 'spotify', name: 'Spotify', why: 'waiting' });
  // nothing else left to do: waiting is all there is
  const read = new Map(SOURCES.filter((source) => source.id !== 'spotify').map((source) => [source.reads[0], 1]));
  assert.equal(building(read, true, marks, SOURCES, '2026-12-23').next?.why, 'waiting');
});

test('when only a computer can get what is left, it says so; with everything in, there is no next step', () => {
  const read = new Map(SOURCES.filter((source) => !source.computer).map((source) => [source.reads[0], 1]));
  assert.equal(building(read, true).next?.why, 'computer');
  const all = new Map(SOURCES.map((source) => [source.reads[0], 1]));
  assert.equal(building(all, true).next, null);
  assert.equal(building(all, true).done, SOURCES.length + 1);
});

test('how much is in, in words: names while fewer than three services are in, never "0 of 12"', () => {
  assert.equal(inWords(building(new Map(), false)), 'My digital self starts here');
  assert.equal(inWords(building(new Map(), true)), 'My photos are in');
  assert.equal(inWords(building(new Map([['WhatsApp chats', 1]]), true)), 'My photos and WhatsApp are in');
  assert.equal(inWords(building(new Map([['WhatsApp chats', 1], ['Telegram chats', 2]]), false)), 'WhatsApp and Telegram are in, my photos not yet');
  assert.equal(showBar(building(new Map([['WhatsApp chats', 1], ['Telegram chats', 2]]), true)), false);
  const all = new Map(SOURCES.map((source) => [source.reads[0], 1]));
  assert.equal(inWords(building(all, true)), `My photos and ${SOURCES.length} of ${SOURCES.length} services are in`);
  assert.equal(showBar(building(all, true)), true);
});

test('what other apps added is said too: mood diary, sleep and steps, time tracker', () => {
  assert.equal(alsoIn(new Map()), '');
  assert.equal(alsoIn(new Map([['days of steps', 547], ['mood diary days', 448], ['nights of sleep', 547], ['time tracker entries', 323], ['WhatsApp chats', 1]])), 'Also in: my mood diary, my time tracker, sleep and steps.');
});

test('what I told it myself, in words and with no count', () => {
  assert.equal(toldLine({}, 0, 0), '');
  const mine = { 'answer:born': 'Brno, 1982', 'person:Grandpa:is': 'my grandfather', 'answer:school': 'School 5', 'person:Leo Hart:quiet': 'yes' };
  assert.equal(toldLine(mine, 3, 1), 'What I told it myself: where I was born, where I lived, who people are to me, notes of my own and answers to its questions.');
  assert.equal(toldLine({ 'person:Leo Hart:quiet': 'yes' }, 0, 0), ''); // a mark isn't something I told it about my life
});

test('"Not my photos" is an answer: the next step is another one, and nothing says "not yet"', () => {
  const no = { photos: { status: 'skip' as const, on: '2026-12-26' } };
  const now = building(new Map([['WhatsApp chats', 1]]), false, no);
  assert.ok(now.next && now.next.why !== 'photos');
  assert.equal(inWords(now), 'WhatsApp is in');
  assert.equal(now.total, SOURCES.length);
  // once they are in they count again, whatever I said before
  assert.equal(inWords(building(new Map([['WhatsApp chats', 1]]), true, no)), 'My photos and WhatsApp are in');
});
