// How much of my digital self is in, and the one next step (src/core/progress.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { building } from '../src/core/progress.ts';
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

test('when only a computer can get what is left, it says so; with everything in, there is no next step', () => {
  const read = new Map(SOURCES.filter((source) => !source.computer).map((source) => [source.reads[0], 1]));
  assert.equal(building(read, true).next?.why, 'computer');
  const all = new Map(SOURCES.map((source) => [source.reads[0], 1]));
  assert.equal(building(all, true).next, null);
  assert.equal(building(all, true).done, SOURCES.length + 1);
});
