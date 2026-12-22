import assert from 'node:assert/strict';
import { test } from 'node:test';

import { asksAgain, AWAY, cover, letIn, moved, SHUT, type Door } from '../src/core/lock.ts';

const IPHONE = true;
const ANDROID = false;

test('the lock asks again after a minute away, not after a glance at the share sheet', () => {
  assert.equal(asksAgain(null, 5), false, 'I never left');
  assert.equal(asksAgain(1000, 1000 + AWAY - 1), false);
  assert.equal(asksAgain(1000, 1000 + AWAY), true);
  assert.equal(asksAgain(1000, 500), true, 'the clock was set back');
});

test('nothing covers the app while the lock is off, and it starts locked when it is on', () => {
  assert.equal(cover(SHUT, false), 'none');
  assert.equal(cover(SHUT, true), 'lock');
  assert.equal(cover(letIn(SHUT), true), 'none');
});

test('leaving the front covers the app, and a short time away opens it again without asking', () => {
  let door = letIn(SHUT);
  door = moved(door, 'inactive', 10, false, IPHONE);
  assert.equal(cover(door, true), 'cover');
  door = moved(door, 'background', 20, false, IPHONE);
  assert.equal(cover(door, true), 'cover');
  door = moved(door, 'active', 5000, false, IPHONE);
  assert.equal(cover(door, true), 'none');
  assert.equal(door.left, null);
});

test('coming back after an hour is locked at once, with no moment of the page in between', () => {
  const away = moved(letIn(SHUT), 'background', 0, false, IPHONE);
  assert.equal(cover(moved(away, 'active', 60 * AWAY, false, IPHONE), true), 'lock');
});

test('the time away counts from when I first left, however many times the phone says so', () => {
  let door = moved(letIn(SHUT), 'background', 0, false, ANDROID);
  door = moved(door, 'background', AWAY - 1, false, ANDROID);
  assert.equal(moved(door, 'active', AWAY, false, ANDROID).open, false);
});

test("the phone's own question is not leaving: closing it never covers the app and asks again by itself", () => {
  const locked: Door = SHUT;
  for (const [iPhone, state] of [[IPHONE, 'inactive'], [ANDROID, 'background']] as const) {
    const under = moved(locked, state, 10, true, iPhone);
    assert.equal(under.front, true, 'the front never changed, so nothing starts a new question');
    assert.equal(moved(under, 'active', 20, false, iPhone).front, true);
  }
});

test('leaving with a question open still counts as leaving', () => {
  // the lock is being turned off in Settings, the question is up, and the phone is put down for an hour
  for (const iPhone of [IPHONE, ANDROID]) {
    const away = moved(letIn(SHUT), 'background', 0, true, iPhone);
    assert.equal(moved(away, 'active', 60 * AWAY, true, iPhone).open, false);
  }
});

test('the list of open apps on an iPhone never shows a page, even with a question open', () => {
  assert.equal(cover(moved(letIn(SHUT), 'background', 0, true, IPHONE), true), 'cover');
});

test('a slow passcode is not time away', () => {
  const typing = moved(SHUT, 'background', 0, true, ANDROID);
  const opened = letIn(typing); // the answer can come before the phone says the app is back
  assert.equal(moved(opened, 'active', 3 * AWAY, false, ANDROID).open, true);
  assert.equal(letIn(moved(typing, 'active', 3 * AWAY, true, ANDROID)).open, true, 'or after it');
});
