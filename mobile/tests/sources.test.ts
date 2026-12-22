// The service cards under "Add to my digital self": buttons say where they go (an app's name only when they open
// that app), and the first screen's "How long it takes" lists every service.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SOURCES, byWait, copyStands, waitingLine, type Opener } from '../src/core/sources.ts';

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

const source = (id: string) => SOURCES.find((one) => one.id === id)!;

test('a copy I asked for says the day, what to expect, and when it is worth looking', () => {
  const spotify = source('spotify');
  assert.equal(waitingLine(spotify, '2026-12-22', '2026-12-22'), 'Asked on Dec 22. Spotify says up to 30 days. Worth a look from Dec 29.');
  assert.equal(waitingLine(spotify, '2026-12-22', '2026-12-29'), 'Asked on Dec 22. Worth a look now: an email from Spotify may be here.');
  assert.equal(waitingLine(spotify, '2026-12-22', '2027-01-30'), "Asked on Dec 22, 2026. It should be here by now. If there's no email from Spotify, I ask again.");
  assert.equal(waitingLine(source('x'), '2026-12-22', '2026-12-23'), 'Asked on Dec 22. Worth a look now: X (Twitter) may have it ready.');
  assert.equal(copyStands(source('chatgpt'), '2026-12-22', '2026-12-22'), 'look'); // minutes, not days
  for (const one of SOURCES) {
    // whatever I can say I asked for has its days, and a service whose copy comes by email says so in its own steps
    if (!one.computer && !one.now) assert.ok(one.asked && one.asked.look <= one.asked.late, one.id);
    if (one.email) assert.ok(one.steps.some((step) => step.includes(one.email as string) && /email/i.test(step)), one.id);
  }
});

test('the steps speak as me, like the rest of the app', () => {
  for (const one of SOURCES) {
    for (const words of [one.gives, one.wait, ...one.steps, ...(one.android ?? [])]) {
      const mine = words.replace(/"[^"]*"/g, ''); // a button's own words stay as they are
      assert.ok(!/\b(you|your|yours)\b/i.test(mine), `${one.id}: ${words}`);
    }
  }
});
