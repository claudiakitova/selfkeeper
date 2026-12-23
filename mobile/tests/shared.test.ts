// A file another app sends to Selfkeeper (core/shared.ts): only one from the app's own inbox, and what the page calls it.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routeFor, sharedFile, sharedWords } from '../src/core/shared.ts';

const INBOX = 'file:///private/var/mobile/Containers/Data/Application/0A1B/Documents/Inbox/';

test('a WhatsApp chat sent from WhatsApp opens the page that asks about it', () => {
  const link = `${INBOX}WhatsApp%20Chat%20-%20Grandpa.zip`;
  const route = routeFor(link);
  assert.ok(route.startsWith('/shared?file='));
  const shared = sharedFile(new URLSearchParams(route.slice(route.indexOf('?'))).get('file'));
  assert.deepEqual(shared, { uri: link, name: 'WhatsApp Chat - Grandpa.zip' });
  assert.equal(sharedWords(shared!).title, 'My chat with Grandpa');
  assert.equal(sharedWords(shared!).from, 'From WhatsApp');
});

test('names in other letters, with a % or a # in them, and any other file by its own name', () => {
  assert.equal(sharedWords(sharedFile(`${INBOX}${encodeURIComponent('Чат WhatsApp с Лео.zip')}`)!).title, 'My chat with Лео');
  assert.equal(sharedFile(`${INBOX}100%25%20%231.zip`)!.name, '100% #1.zip');
  assert.deepEqual(sharedWords(sharedFile(`${INBOX}instagram-irene.zip`)!).person, null);
  assert.equal(sharedWords(sharedFile(`${INBOX}instagram-irene.zip`)!).title, 'instagram-irene.zip');
});

test('no other file on the phone, and no link from outside', () => {
  for (const link of [
    undefined, '', 'https://example.com/Documents/Inbox/a.zip', 'file:///private/var/mobile/Containers/Data/Application/0A1B/Documents/lifekeeper/notes.json',
    `${INBOX}../lifekeeper/notes.json`, `${INBOX}..%2Flifekeeper%2Fnotes.json`, `${INBOX}`, `${INBOX}%E0%A4%A.zip`, 'file://evil.example/Documents/Inbox/a.zip',
  ]) assert.equal(sharedFile(link), null, String(link));
});

test('every other link goes where it says', () => {
  for (const link of ['selfkeeper://add?from=http%3A%2F%2F192.168.1.4', '/', 'selfkeeper://']) assert.equal(routeFor(link), link);
});
