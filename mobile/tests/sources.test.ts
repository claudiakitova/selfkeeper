// The service cards under "Add chats, posts and music": buttons say where they go (an app's name only when they open
// that app), and the first screen's "How long it takes" lists every service.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SOURCES, byWait, type Opener } from '../src/core/sources.ts';

const buttons = SOURCES.flatMap((source) =>
  [source.open, source.androidOpen]
    .filter((opener): opener is Opener => opener !== undefined)
    .map((opener): [string, Opener] => [source.id, opener]),
);

test('a button that opens a page says its web address', () => {
  for (const [id, opener] of buttons) {
    if (opener.app || opener.settings) continue;
    const host = new URL(opener.url).hostname;
    const site = opener.title.replace(/^Open /, '');
    assert.ok(host === site || host.endsWith(`.${site}`), `${id}: "${opener.title}" opens ${host}`);
  }
});

test('a button that names an app opens that app', () => {
  for (const [id, opener] of buttons) {
    if (!opener.app && !opener.settings) continue;
    assert.ok(!/\.(com|org|net)\b/.test(opener.title), `${id}: "${opener.title}" opens an app, not a page`);
  }
});

// The first screen's "How long it takes" sorts the services by the wait on their cards.
test('every service is under one of the four waits on the first screen', () => {
  const listed = byWait().flatMap((group) => group.names);
  assert.deepEqual([...listed].sort(), SOURCES.map((source) => source.name).sort());
});

test('the waits go from quickest to slowest', () => {
  assert.deepEqual(
    byWait().map((group) => [group.when, group.names]),
    [
      ['Right away', ['WhatsApp', 'Google Maps Timeline']],
      ['Minutes to an hour', ['ChatGPT', 'Goodreads', 'Telegram']],
      ['Hours to a few days', ['Google', 'Instagram', 'Facebook', 'LinkedIn', 'X (Twitter)']],
      ['Up to a month', ['Spotify', 'Netflix']],
    ],
  );
});
