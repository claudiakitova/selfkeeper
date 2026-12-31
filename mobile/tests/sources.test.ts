// The service cards under "Add to my digital self": buttons say where they go (an app's name only when they open
// that app), and the first screen's "How long it takes" lists every service.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ALL_SOURCES, SOURCES, byWait, copyStands, waitingLine, type Opener } from '../src/core/sources.ts';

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

test('a service that makes the copy in its own app opens the app, and the steps start there', () => {
  // these four can make the export in their own app (Dec 23, 2026); the others can't
  const inApp = SOURCES.filter((source) => source.open?.app && !source.now);
  assert.deepEqual(inApp.map(({ id }) => id).sort(), ['chatgpt', 'facebook', 'instagram', 'x']);
  for (const { id, steps, again, open } of inApp) {
    assert.match(steps[0], /^In the app: /, id);
    assert.equal(again.where, 'In the app', id);
    assert.match(open?.url ?? '', /^https:/, id); // where the button goes when the app isn't on the phone
  }
});

test('straight to the download page: past the menus, to the step that is on that page', () => {
  const ways = SOURCES.filter((one) => one.open?.straight);
  assert.deepEqual(ways.map(({ id }) => id).sort(), ['chatgpt', 'facebook', 'instagram', 'x']);
  const first: Record<string, RegExp> = { facebook: /^Press "Create export"/, instagram: /^Press "Create export"/, x: /Request archive|^Confirm my password/, chatgpt: /^Press "Export data"/ };
  for (const { id, open, steps, again } of ways) {
    assert.match(steps[open!.straight!.step - 1], first[id], id);
    assert.match(again.steps[open!.straight!.again - 1], first[id], id);
  }
});

test('Facebook says that encrypted chats come in a second file, and opens the page of Messenger that has the steps', () => {
  const facebook = SOURCES.find(({ id }) => id === 'facebook')!;
  assert.match(facebook.notes![0], /encrypted.*leaves them out of this copy.*a second file.*on a computer at facebook\.com\/messages/);
  assert.equal(new URL(facebook.help!.url).hostname, 'www.facebook.com');
  // messenger.com closed in April 2026
  for (const { notes = [], steps, again } of SOURCES) for (const line of [...notes, ...steps, ...again.steps]) assert.doesNotMatch(line, /messenger\.com/);
});

// The first screen's "How long it takes" sorts the services by the wait on their cards.
test('every service is under one of the waits on the first screen', () => {
  const listed = byWait().flatMap((group) => group.names);
  assert.deepEqual([...listed].sort(), SOURCES.map((source) => source.name).sort());
});

test('ChatGPT and Claude stand next to each other', () => {
  const ids = SOURCES.map(({ id }) => id);
  assert.equal(ids.indexOf('claude'), ids.indexOf('chatgpt') + 1);
});

test('the waits go from quickest to slowest', () => {
  assert.deepEqual(
    byWait().map((group) => [group.when, group.names]),
    [
      ['Right away', ['WhatsApp', 'Google Maps Timeline', 'Netflix']],
      ['Minutes to an hour', ['Telegram', 'LinkedIn', 'Goodreads']],
      ['Hours to a few days', ['Google', 'Facebook', 'X (Twitter)', 'Claude']],
      ['Up to a week', ['ChatGPT']],
      ['Up to a month', ['Instagram', 'Spotify']],
    ],
  );
});

const source = (id: string) => SOURCES.find((one) => one.id === id)!;

test('a copy I asked for says the day, what to expect, and when it is worth looking', () => {
  const spotify = source('spotify');
  assert.equal(waitingLine(spotify, '2026-12-22', '2026-12-22'), 'Asked on Dec 22. It can take up to 30 days. Worth a look from Dec 29.');
  assert.equal(waitingLine(spotify, '2026-12-22', '2026-12-29'), 'Asked on Dec 22. Worth a look now: an email from Spotify may be here.');
  assert.equal(waitingLine(spotify, '2026-12-22', '2027-01-30'), "Asked on Dec 22, 2026. It should be here by now. If there's no email from Spotify, I ask again.");
  assert.equal(waitingLine(source('x'), '2026-12-22', '2026-12-23'), 'Asked on Dec 22. Worth a look now: X (Twitter) may have it ready.');
  // ChatGPT may come within minutes or take a week: worth a look from the first day, and not late before the eighth
  assert.deepEqual(['2026-12-22', '2026-12-29', '2026-12-30'].map((day) => copyStands(source('chatgpt'), '2026-12-22', day)), ['look', 'look', 'late']);
  assert.equal(copyStands(source('instagram'), '2026-12-22', '2027-01-10'), 'look');
  // who asked Netflix or LinkedIn for a copy before the steps changed still has a sentence
  for (const id of ['netflix', 'linkedin']) for (const day of ['2026-12-22', '2026-12-25', '2027-02-01']) assert.doesNotMatch(waitingLine(source(id), '2026-12-22', day), /undefined/);
  for (const one of SOURCES) {
    // whatever I can say I asked for has its days, and a service whose copy comes by email says so in its own steps
    if (!one.computer && !one.now) assert.ok(one.asked && one.asked.look <= one.asked.late, one.id);
    if (one.email) assert.ok(one.steps.some((step) => step.includes(one.email as string) && /email/i.test(step)), one.id);
  }
});

test('the steps say what the readers need and what can be lost', () => {
  const steps = (id: string) => [source(id).steps, source(id).android ?? source(id).steps].map((own) => own.join(' '));
  for (const own of steps('google')) assert.match(own, /JSON instead of HTML/);
  assert.match(source('timeline').notes![0], /3, 18 or 36 months, and they can't be brought back.*if I want to/);
  assert.ok(steps('timeline').every((own) => !/auto-delete/i.test(own)), 'under the steps, not one of them');
  for (const own of steps('spotify')) assert.match(own, /Tick only "Extended streaming history"/);
  for (const id of ['facebook', 'instagram']) for (const own of steps(id)) assert.match(own, /JSON.*4 days/);
  for (const id of ['linkedin', 'goodreads']) assert.ok(source(id).computer && steps(id).every((own) => /only on a computer/.test(own)), id);
  for (const one of SOURCES) for (const own of steps(one.id)) assert.ok(!own.includes('\u2014'), one.id);
});

test('the steps speak as me, like the rest of the app', () => {
  for (const one of SOURCES) {
    for (const words of [one.gives, one.wait, ...one.steps, ...(one.android ?? []), ...(one.notes ?? []), one.again.where, ...one.again.steps, ...(one.again.android?.steps ?? []), one.itself?.line ?? '', ...(one.itself?.steps ?? []), one.itself?.also ?? '']) {
      const mine = words.replace(/"[^"]*"/g, ''); // a button's own words stay as they are
      assert.ok(!/\b(you|your|yours)\b/i.test(mine), `${one.id}: ${words}`);
    }
  }
});

test('where a service can send new copies by itself, the steps end in Google Drive and choose what Selfkeeper reads', () => {
  assert.deepEqual(ALL_SOURCES.filter(({ itself }) => itself).map(({ id }) => id), ['google', 'instagram', 'facebook']);
  const [google, ...meta] = ['google', 'instagram', 'facebook'].map((id) => source(id).itself!);
  assert.match(google.line, /^Every 2 months for a year, into my Google Drive$/);
  assert.match(google.steps.join(' '), /"Add to Drive".*every 2 months for one year.*"Create export"/);
  for (const { line, steps: own } of meta) {
    assert.match(line, /into my Google Drive$/);
    assert.match(own.join(' '), /"Export to external service".*Google Drive.*JSON.*"Start export"/);
  }
  for (const { line, steps: own } of [google, ...meta]) assert.ok(!/[\u2014]/.test([line, ...own].join('')) && !line.endsWith('.'));
});
