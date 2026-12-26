// Six months later: which services are worth a newer copy, which comes first, what the rows, Today's card and the page
// that says a copy is in may claim. The copies are made up (tests/newer_life.py), and so are the holdings here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife } from '../src/core/life.ts';
import { mineKey } from '../src/core/mine.ts';
import { holdings, whatIsNew, withoutArrived, type Holding, type Newer } from '../src/core/newer.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles, type ExportFile } from '../src/core/readers.ts';
import {
  againSteps, canWaitLine, ending, expected, isAgain, itsIn, lastChats, nothingWords, putOffUntil, readingWords, readyLine, readyWords, round, startFrom, stoppedLine, todayCard, waitingFor, waitWords, whyFirst, worthLook,
} from '../src/core/renew.ts';
import { SOURCES } from '../src/core/sources.ts';
import { newMemories } from '../src/core/thisday.ts';

const fixture = (name: string) => gunzipSync(readFileSync(new URL(name, import.meta.url))).toString('utf8');
const towns = new Towns(fixture('../assets/towns.tsv.gz'));
const { copies } = JSON.parse(fixture('fixtures/newer.json.gz')) as { copies: Record<string, Record<string, string>> };
const files = (copy: Record<string, string>, folder: string): ExportFile[] => Object.entries(copy).map(([name, words]) => ({ name: `${folder}/${name}`, read: () => new TextEncoder().encode(words) }));
const part = (copy: Record<string, string>, of: string) => Object.fromEntries(Object.entries(copy).filter(([name]) => name.includes(of)));
const read = (...all: ExportFile[][]) => readFiles(all.flat(), [], towns);

const TODAY = '2026-03-01';
const source = (id: string) => SOURCES.find((one) => one.id === id)!;
/** A service that ends on `last`, with `n` of its first kind in its last year. */
function holding(id: string, last: string | null, n: number, more: Partial<Holding> = {}): Holding {
  const what = source(id).reads[0];
  return {
    id, name: source(id).name, first: '2019-01-01', last, added: last && '2025-08-28', from: 'zip', latest: '2025-08-28', old: null,
    ends: last ? [{ what, last }] : [], lastYear: n ? [{ what, n, words: `${n} things` }] : [], people: [], computer: false, askedAgain: null, unused: false, ...more,
  };
}
const held = (all: Holding[]) => ({ held: new Map(all.flatMap(({ ends }) => ends.map(({ what, last }) => [what, { first: '2019-01-01', last, months: new Map<string, number>(), people: new Map() }] as const))) });
const people = (...names: string[]) => names.map((name) => ({ name, last: '2025-08-28', messages: 100 }));
const ids = (rows: { source: { id: string } }[]) => rows.map((row) => row.source.id);

const ALL = [
  holding('google', '2025-08-20', 300), holding('spotify', '2025-08-13', 4000), holding('whatsapp', '2025-08-28', 800, { people: people('Grandpa') }),
  holding('telegram', '2025-08-28', 2000, { people: people('Anna', 'Leo', 'Mom', 'Dad', 'Daniel') }), holding('facebook', '2025-04-15', 1), holding('instagram', '2025-08-24', 4),
  holding('linkedin', '2024-06', 1), holding('netflix', '2025-02-14', 2), holding('goodreads', '2025-04-16', 1), holding('x', '2024-06-11', 1),
];

test('worth adding now goes by how much a service held in its last year and how long it is missing', () => {
  const now = round(ALL, {}, TODAY);
  assert.deepEqual(ids(now.worth), ['spotify', 'google', 'whatsapp', 'telegram']);
  assert.deepEqual(ids(now.canWait), ['goodreads', 'instagram', 'netflix', 'facebook', 'linkedin', 'x']);
  assert.deepEqual(now.worth.map((row) => [row.to, row.detail]), [
    ['to Aug 2025', 'My music. Takes up to a month'],
    ['to Aug 2025', 'Calendar. Takes hours to a few days'],
    ['to Aug 2025', '1 chat. I can save it right away'],
    ['to Aug 2025', '5 chats. Needs a computer'],
  ]);
  assert.equal(whyFirst(now.worth), 'Its copy takes the longest, so I ask for it first. I can stop after any of these.');
  assert.equal(canWaitLine(now.canWait, {}, TODAY), 'Goodreads, Instagram and 4 more. They had little new in their last year');
  assert.match(whyFirst(now.worth.slice(1), true), /^Its copy takes the longest of these, so I ask for it next\./);
  // the same few posts a year are worth a copy once enough years are missing, and a job never is
  assert.ok(expected(holding('facebook', '2025-08-01', 6), TODAY) < 10 && expected(holding('facebook', '2024-03-01', 6, { added: '2024-03-10' }), TODAY) >= 10);
  assert.equal(expected(holding('linkedin', '2020-01', 9), TODAY), 0);
  // a service that was already silent for over a year when I added it
  assert.equal(expected(holding('facebook', '2015-08-01', 900), TODAY), 0);
});

test('ChatGPT and Claude stand next to each other among my newer copies too', () => {
  const now = round([...ALL, holding('claude', '2025-07-01', 300), holding('chatgpt', '2025-08-25', 300)], {}, TODAY);
  assert.deepEqual(ids(now.worth), ['spotify', 'chatgpt', 'claude', 'google', 'whatsapp', 'telegram']);
  const fresh = round([holding('claude', '2026-02-20', 30), holding('google', '2026-02-21', 30), holding('chatgpt', '2026-02-22', 30)], {}, TODAY).fresh;
  assert.deepEqual(ids(fresh), ['google', 'chatgpt', 'claude']);
});

test('up to date means within a month: October is not up to date in December', () => {
  const day = '2026-12-23';
  const at = (last: string, more = {}) => round([holding('spotify', last, 4000, { added: day, latest: day, ...more })], {}, day);
  assert.deepEqual([ids(at('2026-10-14').fresh), ids(at('2026-10-14').worth)], [[], ['spotify']]);
  assert.deepEqual(ids(at('2026-12-01').fresh), ['spotify']);
  const jobs = (computer: boolean) => round([holding('linkedin', '2024-06', 1, { added: day, latest: day, computer })], {}, day);
  assert.deepEqual([ids(jobs(false).fresh), ids(jobs(true).fresh), ids(jobs(true).canWait)], [['linkedin'], [], ['linkedin']]);
  const music = holding('spotify', '2026-10-14', 4000);
  assert.equal(ending(held([music]), round([music], {}, day).worth, day)?.title, 'My music ends in October 2026');
  assert.equal(todayCard(held([music]), round([music], {}, day), '2026-10-14', {}, day, true), null, 'Today says nothing about it yet');
});

test('Google Maps Timeline is first when its copy is old, and only then', () => {
  const places = holding('timeline', '2025-08-20', 3);
  const now = round([...ALL, places], {}, TODAY);
  assert.equal(now.worth[0].source.id, 'timeline');
  assert.equal(whyFirst(now.worth), 'It can erase old places by itself, so I do it first. I can stop after any of these.');
  assert.deepEqual(ids(round([...ALL, holding('timeline', '2026-02-10', 300)], {}, TODAY).fresh), ['timeline']);
  assert.deepEqual(ids(round([holding('timeline', '2015-02-10', 300)], {}, TODAY).worth), [], 'silent for ten years when I added it: I no longer used it');
  assert.equal(whyFirst(round([places], {}, TODAY).worth), 'It can erase old places by itself, so I do it first.');
});

test('skipped this time, nothing worth it, and a copy whose end is not known', () => {
  const later = { spotify: putOffUntil(TODAY) };
  assert.equal(later.spotify, '2026-06-01');
  const now = round(ALL, later, TODAY);
  assert.deepEqual([ids(now.worth)[0], now.canWait.find((row) => row.source.id === 'spotify')!.detail], ['google', 'My music. Skipped this time']);
  assert.match(canWaitLine(now.canWait, later, TODAY), /They had little new in their last year, or I skipped them$/);
  assert.equal(canWaitLine(now.canWait.filter((row) => row.source.id === 'spotify'), later, TODAY), 'Spotify. Skipped this time');
  assert.ok(ids(round(ALL, later, '2026-06-01').worth).includes('spotify'), 'it comes back');
  const quiet = round([holding('facebook', '2025-04-15', 1), holding('netflix', null, 0)], {}, TODAY);
  assert.deepEqual([quiet.worth, ids(quiet.canWait), quiet.canWait[1].to], [[], ['facebook', 'netflix'], '']);
  assert.deepEqual([isAgain(quiet, false), isAgain(quiet, true), isAgain(now, false)], [false, true, true]);
  assert.equal(ending(held(ALL), [], TODAY), null);
});

test("a service I don't use anymore: nothing asks for a newer copy, here or on Today, and what it has stays", () => {
  const without = (...gone: string[]) => ALL.map((one) => ({ ...one, unused: gone.includes(one.id) }));
  const now = round(without('spotify'), {}, TODAY);
  assert.deepEqual([ids(now.worth), ids(now.stopped), ids(now.canWait).includes('spotify')], [['google', 'whatsapp', 'telegram'], ['spotify'], false]);
  assert.deepEqual([now.stopped[0].to, now.stopped[0].detail], ['to Aug 2025', 'My music. What I added stays']);
  assert.equal(ending(held(ALL), now.worth, TODAY)!.title, 'My chats and calendar end in August 2025', 'the heading leaves its music out');
  assert.doesNotMatch(todayCard(held(ALL), now, '2025-08-28', {}, TODAY, true)!.title, /music/);
  // also one whose copy I had asked for, one I had skipped this time, and the Timeline that comes first otherwise
  assert.deepEqual(waitingFor({ spotify: { status: 'skip', on: TODAY } }, () => true, now), []);
  assert.deepEqual(ids(round([holding('spotify', '2025-08-13', 4000, { askedAgain: '2026-02-20', unused: true })], {}, TODAY).asked), []);
  assert.deepEqual(ids(round([holding('spotify', '2025-08-13', 4000, { unused: true })], { spotify: putOffUntil(TODAY) }, TODAY).stopped), ['spotify']);
  assert.deepEqual(ids(round([holding('timeline', '2025-08-20', 3, { unused: true })], {}, TODAY).worth), []);
  // with nothing else to ask for, the page still has the way back
  const all = round(without(...ALL.map(({ id }) => id)), {}, TODAY);
  assert.deepEqual([all.worth, all.canWait, all.stopped.length, isAgain(all, true), isAgain(all, false)], [[], [], ALL.length, true, false]);
  assert.equal(todayCard(held(ALL), all, '2025-08-28', {}, TODAY, true), null);
  assert.match(nothingWords(all, false).text, /under What I don't use\.$/);
  assert.match(nothingWords(round([holding('facebook', '2025-04-15', 1)], {}, TODAY), false).text, /^What is old here had little new/);
  assert.equal(stoppedLine('ChatGPT'), "Selfkeeper won't ask for a new copy from ChatGPT. What I added stays.");
});

test('no chat with someone who has died is asked for, or named', () => {
  const mine = { [mineKey.personGone('Grandpa')]: 'yes' };
  assert.deepEqual(ids(round(ALL, {}, TODAY, mine).canWait).includes('whatsapp'), true);
  assert.equal(lastChats({ people: people('Grandpa') }, mine), '');
  const telegram = (...names: string[]) => round([holding('telegram', '2025-08-28', 2000, { people: people(...names) })], {}, TODAY, mine);
  assert.deepEqual([ids(telegram('Grandpa').worth), ids(telegram('Grandpa').canWait), ids(telegram('Grandpa', 'Leo').worth)], [[], ['telegram'], ['telegram']]);
  assert.equal(lastChats({ people: people('Grandpa', 'Leo Hart') }, mine), 'The chat I added last time is with Leo Hart.');
  assert.equal(lastChats({ people: people('Anna', 'Choir (group)', 'Leo', 'Mom', 'Dad') }, {}), 'The chats I added last time are with Anna, Choir, Leo and 2 more.');
});

test('the heading names what ends together, and never chats that go on elsewhere', () => {
  const now = round(ALL, {}, TODAY);
  assert.equal(ending(held(ALL), now.worth, TODAY)!.title, 'My chats and music end in August 2025');
  const some = [holding('telegram', '2025-05-02', 2000), holding('whatsapp', '2026-02-20', 100, { people: people('Anna') }), holding('spotify', '2025-07-13', 4000)];
  assert.equal(ending(held(some), round(some, {}, TODAY).worth, TODAY)!.title, 'My music ends in July 2025');
  const only = some.slice(0, 2);
  assert.equal(ending(held(only), round(only, {}, TODAY).worth, TODAY)!.title, 'My copy from Telegram ends in May 2025');
});

test("Today's card: after six months, not for three after Not now, not while I wait, not when nothing is worth it", () => {
  const now = round(ALL, {}, TODAY);
  const card = (end: string | null, later = {}, today = TODAY, which = now) => todayCard(held(ALL), which, end, later, today, true);
  assert.deepEqual(card('2025-08-28'), {
    title: 'My chats and music end in August 2025',
    text: 'My photos are up to date. A new copy from each service brings the six months since then.',
  });
  assert.equal(todayCard(held(ALL), now, '2025-08-28', {}, TODAY, false)!.text, 'A new copy from each service brings the six months since then.');
  assert.equal(card('2025-09-02'), null, 'not six months yet');
  assert.equal(card(null), null);
  const later = { today: putOffUntil(TODAY) };
  assert.deepEqual([card('2025-08-28', later), card('2025-08-28', later, '2026-05-31'), !!card('2025-08-28', later, '2026-06-01')], [null, null, true]);
  assert.equal(card('2025-08-28', {}, TODAY, round([...ALL, holding('chatgpt', '2025-08-01', 90, { askedAgain: '2026-02-27' })], {}, TODAY)), null);
  // a copy that never came: the card is back, about the others
  const late = round([...ALL.filter(({ id }) => id !== 'spotify'), holding('spotify', '2025-08-13', 4000, { askedAgain: '2025-12-20' })], {}, TODAY);
  assert.equal(card('2025-08-28', {}, TODAY, late)?.title, 'My chats and calendar end in August 2025');
  assert.equal(card('2025-08-28', {}, TODAY, round([...ALL.filter(({ id }) => id !== 'spotify'), holding('spotify', '2025-08-13', 4000, { askedAgain: '2026-02-28' })], {}, TODAY)), null);
  assert.equal(card('2025-08-28', {}, TODAY, round([holding('facebook', '2025-04-15', 1)], {}, TODAY)), null);
  assert.match(card('2025-08-28', {}, '2028-01-01', round(ALL, {}, '2028-01-01'))!.text, /the two years since then/);
});

test('a copy I asked for: when to look, what to say, and no email yet', () => {
  const now = round([holding('google', '2025-08-20', 300, { askedAgain: '2026-03-01' }), holding('spotify', '2025-08-13', 4000, { askedAgain: '2026-03-01' })], {}, '2026-03-04');
  const asked = waitingFor({ x: { status: 'asked', on: '2026-02-20' }, google: { status: 'asked', on: '2026-03-01' }, whatsapp: { status: 'skip', on: '2026-03-01' } }, (one) => one.id === 'google' || one.id === 'spotify', now);
  assert.deepEqual(asked.map((one) => [one.source.id, one.on]), [['google', '2026-03-01'], ['spotify', '2026-03-01'], ['x', '2026-02-20']]);
  assert.equal(worthLook(asked, {}, '2026-03-04')!.source.id, 'x', 'asked for first');
  const again = asked.filter((one) => one.source.id !== 'x');
  assert.equal(worthLook(again, {}, '2026-03-01'), null, 'too soon');
  const look = worthLook(again, {}, '2026-03-04')!;
  assert.deepEqual(readyWords(look, '2026-03-04'), {
    title: "Google's copy may be ready",
    text: 'I asked on Mar 1. I look for an email from Google, open its link on this phone and download the file. Then I add it here.',
    no: 'No email yet',
  });
  assert.equal(worthLook(again, { 'look:google': '2026-03-06' }, '2026-03-04'), null);
  assert.equal(readyWords(look, '2026-03-20').text, 'I asked on Mar 1. If there is no email from Google, I ask again: the steps are under Waiting for a copy.');
  assert.match(readyWords(asked[2], '2026-02-22').text, /^I asked on Feb 20\. I open X \(Twitter\)/);
  assert.equal(whyFirst(now.worth), '');
});

test("Today's line about a copy: once it may be here, not after No email yet, never for one that is in or skipped", () => {
  const line = (marks: Parameters<typeof waitingFor>[0], today: string, { later = {}, isIn = [] as string[], again = null as string | null } = {}) =>
    readyLine(waitingFor(marks, ({ id }) => isIn.includes(id), round(isIn.map((id) => holding(id, '2025-08-20', 300, { askedAgain: again })), later, today)), later, today);
  const google = { google: { status: 'asked', on: '2026-03-01' } } as const;
  assert.equal(line(google, '2026-03-01'), null, 'too soon');
  assert.deepEqual(line(google, '2026-03-04'), { line: "Google's copy may be ready.", late: false }, 'a first copy');
  assert.deepEqual(line(google, '2026-03-04', { isIn: ['google'], again: '2026-03-01' }), { line: "Google's copy may be ready.", late: false }, 'a newer copy');
  assert.deepEqual(line(google, '2026-03-25'), { line: "Google's copy should be here by now.", late: true });
  assert.equal(line(google, '2026-03-04', { isIn: ['google'] }), null, 'it is in');
  assert.equal(line({ google: { status: 'skip', on: '2026-03-01' } }, '2026-03-04'), null, 'skipped');
  assert.equal(line({ google: { status: 'skip', on: '2026-03-01' } }, '2026-03-04', { isIn: ['google'] }), null, 'skipped, with an older copy in');
  assert.equal(line({}, '2026-03-04'), null);
  const later = { 'look:google': '2026-03-06' };
  assert.deepEqual([line(google, '2026-03-05', { later }), line(google, '2026-03-06', { later })?.line], [null, "Google's copy may be ready."]);
});

test('the mark clears when a newer copy of that service was read, and not for an older one', async () => {
  const [june, december] = [files(copies.june, 'june'), files(part(copies.december, 'result.json'), 'december')];
  const marks = { telegram: { status: 'asked', on: '2026-12-22' }, spotify: { status: 'asked', on: '2026-12-22' }, x: { status: 'skip', on: '2026-12-22' } } as const;
  const added = [{ label: 'june', added: '2026-12-22' }, { label: 'december', added: '2026-12-22' }];
  const both = await read(june, december);
  assert.deepEqual(Object.keys(withoutArrived(marks, both, added, new Set(['december']), '2026-12-22')), ['spotify', 'x']);
  assert.equal(withoutArrived(marks, both, added, new Set(), '2026-12-22'), marks);
  // the old copy is added after the newer one: Telegram already went further
  const older = await read(december, june);
  assert.deepEqual(Object.keys(withoutArrived(marks, older, added, new Set(['june']), '2026-12-22')), ['telegram', 'x']);
  // asked on the day I added what I have: it is in and asked again
  assert.equal(holdings(both, added, '2026-12-22', marks).find((one) => one.id === 'telegram')!.askedAgain, '2026-12-22');
});

test('while a file is read, it says whose copy it is only when the name does', () => {
  assert.deepEqual(readingWords({ label: 'takeout-20260304T1.zip', done: 412, total: 1204 }), { title: "Reading Google's copy", text: '412 of 1,204 files. Everything I had is still here meanwhile.' });
  assert.deepEqual(readingWords({ label: 'everything together', done: 0, total: 0 }), { title: 'Reading everything together', text: 'Everything I had is still here meanwhile.' });
});

test('the short steps: every service has them, in my own words, with the day a part should start from', () => {
  const facebook = holding('facebook', '2025-08-28', 1, { ends: [{ what: 'Facebook posts', last: '2025-08-28' }, { what: 'Messenger chats', last: '2025-08-20' }] });
  assert.equal(startFrom(facebook), '2025-08-17', 'by the chats, which end first');
  assert.match(againSteps(source('facebook'), facebook, false)!.steps[1], /Custom, from Aug 17, 2025 to today\. That is a few days before my last copy ends\./);
  assert.equal(againSteps(source('facebook'), holding('facebook', null, 0), false), null, 'no day, no short steps');
  for (const one of SOURCES) {
    for (const android of [false, true]) {
      const { where, steps } = againSteps(one, holding(one.id, '2025-08-28', 1), android)!;
      const words = [where, ...steps].join(' ');
      assert.ok(steps.length <= 3 && !/[{}\u2014]/.test(words), one.id);
      assert.ok(!/\b(?:you|your)\b/i.test(words.replace(/"[^"]*"/g, '')), one.id);
      assert.ok(waitWords(one));
    }
  }
});

const newer = (more: Partial<Newer>): Newer => ({ since: null, services: [], messages: 0, people: [], newPeople: [], unsure: false, line: '', reach: { from: null, to: null, months: 0, first: null }, told: { replies: [], posts: [] }, ...more });
const music = { id: 'spotify', name: 'Spotify', first: false, had: '2025-08-13', last: '2026-03-03', added: [{ what: 'songs played (Spotify)', n: 530, words: '530 songs played', last: '2026-03-03' }], fresh: [], freshMonths: null, freshPeople: [], earlier: [], earlierMonths: null, people: [] };

test('six more months of my life are here, only when it is so', async () => {
  const chat = { id: 'whatsapp', name: 'WhatsApp', first: false, had: '2025-08-28', last: '2026-03-03', added: [{ what: 'WhatsApp chats', n: 312, words: '312 messages', last: '2026-03-03' }], fresh: [], freshMonths: null, freshPeople: [], earlier: [], earlierMonths: null, people: ['Grandpa'] };
  const whole = itsIn(newer({ since: '2025-08-28', services: [chat, music], reach: { from: '2025-08-28', to: '2026-03-04', months: 7, first: '2025-09' } }), '2026-03-04')!;
  assert.deepEqual([whole.title, whole.span, whole.month], ['Six more months of my life are here', 'From September 2025 to today', '2025-09']);
  assert.deepEqual(whole.rows, [
    { id: 'whatsapp', title: 'My chat with Grandpa', detail: '312 messages. To Mar 3, 2026', go: { to: 'person', name: 'Grandpa' } },
    { id: 'spotify', title: 'My music', detail: '530 songs played. To Mar 3, 2026', go: { to: 'month', month: '2026-03' } },
  ]);
  // two of the six months have nothing: no count
  assert.equal(itsIn(newer({ since: '2025-08-28', services: [chat, music], reach: { from: '2025-08-28', to: '2026-03-04', months: 5, first: '2025-09' } }), '2026-03-04')!.title, 'More of my life is here');
  // one service catches up with the others
  const one = itsIn(newer({ since: '2025-08-13', services: [music], reach: { from: '2026-03-01', to: '2026-03-03', months: 0, first: null } }), '2026-03-10')!;
  assert.deepEqual([one.title, one.span, one.month], ['My music now goes to Mar 3, 2026', 'New since Aug 13, 2025', '2025-08']);
  // someone who has died is not named
  assert.deepEqual(itsIn(newer({ since: '2025-08-28', services: [chat] }), '2026-03-10', { [mineKey.personGone('Grandpa')]: 'yes' })!.rows[0].title, 'My WhatsApp chats');
  const month = itsIn(newer({ since: '2026-01-31', services: [music], reach: { from: '2026-01-31', to: '2026-03-01', months: 2, first: '2026-02' } }), '2026-03-02')!;
  assert.deepEqual([month.title, month.span], ['One more month of my life is here', 'From February 2026 to today']);
  assert.equal(itsIn(newer({ services: [{ ...music, first: true, had: null }] }), TODAY), null, 'the first copy of a service has its own card');
  assert.equal(itsIn(newer({ line: 'Nothing new: everything in it was here already.' }), TODAY), null);
  assert.equal(itsIn(null, TODAY), null);
});

test('the same with real copies: newer, older, and the moment it tells', async () => {
  const [june, half, december] = [await read(files(copies.june, 'june')), await read(files(copies.half, 'half')), await read(files(copies.june, 'june'), files(copies.december, 'december'))];
  const today = '2026-12-22';
  const all = whatIsNew(june, december, today)!;
  const said = itsIn(all, today)!;
  assert.equal(said.title, 'Six more months of my life are here');
  assert.ok(said.rows.length >= 12 && said.rows.every((row) => row.detail && !/undefined|NaN|null/.test(JSON.stringify(row))), JSON.stringify(said.rows));
  const older = itsIn(whatIsNew(half, await read(files(copies.half, 'half'), files(copies.june, 'june')), today), today)!;
  assert.deepEqual([older.title, older.span], ['An older part of my life is here', 'From April 2026 to June 2026']);

  const life = buildLife([], [], [], towns, december);
  const old = new Set(june.replies.map((reply) => reply.join('\u0000')));
  assert.ok(all.told.replies.length > 0 && all.told.replies.every((reply) => !old.has(reply.join('\u0000')) && reply[0] > all.since!));
  const cards = newMemories(life, all.told, today);
  assert.ok(cards.length > 0 && cards.length <= 12 && new Set(cards.map((card) => card.day)).size === cards.length);
  assert.ok(cards.every((card) => card.over === 'New' && card.date && card.day > all.since!));
  const who = cards[0].who;
  for (const key of [mineKey.personGone(who), mineKey.personQuiet(who)]) assert.ok(newMemories(life, all.told, today, { [key]: 'yes' }).every((card) => card.who !== who));
  assert.deepEqual(newMemories(life, all.told, today, { [mineKey.care('2026')]: 'yes' }), []);
});

test('no gentle moment, no card', () => {
  const life = buildLife([], [], [], towns, new FileLife());
  const told = { posts: [['2025-11-09', 'Facebook', 'We said goodbye at the funeral today']] as [string, string, string][], replies: [['2025-11-09', 'Leo', 'Are you at the hospital now?', 'yes, still waiting for news']] as [string, string, string, string][] };
  assert.deepEqual(newMemories(life, told, TODAY), []);
  assert.equal(newMemories(life, { posts: [['2025-11-10', 'Facebook', 'First snow on the hill']], replies: [] }, TODAY)[0].title, 'First snow on the hill');
});
