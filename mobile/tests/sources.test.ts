// The service cards under "Add to my digital self": buttons say where they go (an app's name only when they open
// that app), and the first screen's "How long it takes" lists every service.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SOURCES, byWait, waitingLine, type Opener } from '../src/core/sources.ts';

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

test('a copy I asked for says when I asked, how long the service takes as its card says, and whose email to look for', () => {
  const google = SOURCES.find((s) => s.id === 'google')!;
  assert.equal(waitingLine(google, '2026-12-13', '2026-12-13'), 'Asked for on Dec 13. Ready in hours to a few days: look for an email from Google.');
  assert.equal(waitingLine(google, '2025-12-30', '2026-01-02'), 'Asked for on Dec 30, 2025. Ready in hours to a few days: look for an email from Google.');
  const x = SOURCES.find((s) => s.id === 'x')!;
  assert.equal(waitingLine(x, '2026-12-13', '2026-12-13'), 'Asked for on Dec 13. Ready in a day or more.');
  // a service whose copy comes by email says so in its own steps
  for (const source of SOURCES.filter((s) => s.email)) assert.ok(source.steps.some((step) => step.includes(source.email as string) && /email/i.test(step)), source.id);
});
