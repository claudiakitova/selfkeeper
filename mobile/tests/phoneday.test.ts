// Which day a moment was on: this phone's clock says it, once the app has turned that on (dates.ts: daysByPhone). What I wrote at nine
// in the evening in New York is not tomorrow's, and a morning in Tokyo is not the evening before.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { dayOfClock } from '../src/core/anydate.ts';
import { hiddenAlong, setDayOff } from '../src/core/comesup.ts';
import { Copies, type Line } from '../src/core/copies.ts';
import { dayOfMoment, dayOfMomentAt, daysByPhone } from '../src/core/dates.ts';
import { fixesText, fixKey, keptAs, withFixes } from '../src/core/fixes.ts';
import { Towns } from '../src/core/places.ts';
import { dayOf, FileLife, readFiles } from '../src/core/readers.ts';

const towns = new Towns(gunzipSync(readFileSync(new URL('../assets/towns.tsv.gz', import.meta.url))).toString('utf8'));
const enc = new TextEncoder();
const home = process.env.TZ;
const livingIn = (zone: string) => { process.env.TZ = zone; daysByPhone(); };
afterEach(() => { daysByPhone(false); if (home === undefined) delete process.env.TZ; else process.env.TZ = home; });
const read = (files: Record<string, unknown>): Promise<FileLife> =>
  readFiles(Object.entries(files).map(([name, data]) => ({ name, read: () => enc.encode(typeof data === 'string' ? data : JSON.stringify(data)) })), ['Irene Brooks'], towns);
const days = (list: Map<string, unknown[][]>) => [...list.values()].flat().map(([day]) => day);

const EVENING = Date.UTC(2024, 4, 4, 1, 30) / 1000; // May 3, 9:30 PM in New York

test('without the phone\'s clock a day is London\'s, wherever the tests run', () => {
  process.env.TZ = 'America/New_York';
  assert.equal(dayOf(EVENING), '2024-05-04');
  assert.equal(dayOf('2024-05-04T01:30:00Z'), '2024-05-04');
  assert.equal(dayOfMomentAt(EVENING * 1000, 139.7), '2024-05-04');
});

test('a number and a London time are on the day this phone had, and a time that names its zone keeps its own day', () => {
  livingIn('America/New_York');
  for (const value of [EVENING, String(EVENING), EVENING * 1000, '2024-05-04T01:30:00Z', '2024-05-04T01:30:00.123Z', '2024-05-04 01:30:00 UTC']) assert.equal(dayOf(value), '2024-05-03', String(value));
  assert.equal(dayOf('2024-05-04T01:30:00+02:00'), '2024-05-04');
  assert.equal(dayOf('2024-05-04T01:30:00'), '2024-05-04');
  assert.equal(dayOf('2024-05-04'), '2024-05-04');
  assert.equal(dayOf(Date.UTC(2024, 11, 4, 4, 30)), '2024-12-03'); // in winter it is an hour more
  assert.equal(dayOf(Date.UTC(2024, 6, 4, 4, 30)), '2024-07-04');
  livingIn('Asia/Tokyo');
  assert.equal(dayOf(Date.UTC(2024, 4, 3, 16, 0)), '2024-05-04');
  assert.equal(dayOf(NaN), null);
  assert.equal(dayOfMoment(Infinity), null);
});

test('a visit and a photo with a place are on the day it was there', async () => {
  livingIn('America/New_York');
  const morning = Date.UTC(2024, 4, 3, 23, 0); // 8 AM on May 4 in Tokyo, 7 PM on May 3 in New York
  assert.equal(dayOfMomentAt(morning, 139.7), '2024-05-04');
  assert.equal(dayOfMomentAt(morning, -74), '2024-05-03');
  assert.equal(dayOfMomentAt(morning, null), '2024-05-03');
  const late = Date.UTC(2024, 4, 4, 5, 0); // 1 AM in New York, 10 PM the day before in Los Angeles
  assert.equal(dayOfMomentAt(late, -118.2), '2024-05-03');
  assert.equal(dayOfMomentAt(late, -80.2), '2024-05-04'); // Miami: by the sun it is another hour, by the clock the same
  const visit = (at: string, lat: number, lon: number) => ({ placeVisit: { location: { latitudeE7: lat * 1e7, longitudeE7: lon * 1e7 }, duration: { startTimestamp: at } } });
  const life = await read({ 'Takeout/Location History/Semantic Location History/2024/2024_MAY.json': { timelineObjects: [visit('2024-05-03T23:00:00Z', 35.68, 139.69), visit('2024-05-10T01:00:00Z', 40.71, -74.0)] } });
  assert.deepEqual([...life.located.values()].flatMap((at) => [...at.keys()]).sort(), ['2024-05-04', '2024-05-09']);
});

test('posts, tweets, songs and calendars go by it, each written its own way', async () => {
  livingIn('America/New_York');
  const life = await read({
    'instagram/posts_1.json': [{ title: 'Lilacs', creation_timestamp: EVENING, media: [] }],
    'data/tweets.js': `window.YTD.tweets.part0 = ${JSON.stringify([{ tweet: { created_at: 'Sat May 04 01:30:00 +0000 2024', full_text: 'Lilacs again' } }])}`,
    'calendar.ics': 'BEGIN:VEVENT\nUID:1\nDTSTART:20240504T013000Z\nSUMMARY:Late show\nEND:VEVENT\nBEGIN:VEVENT\nUID:2\nDTSTART;VALUE=DATE:20240504\nSUMMARY:Day off\nEND:VEVENT\n',
  });
  assert.deepEqual(days(life.posts), ['2024-05-03', '2024-05-03']);
  assert.deepEqual([...life.calendar.values()].flat().map(([day, title, time]) => [day, title, time ?? '']).sort(), [['2024-05-03', 'Late show', '21:30'], ['2024-05-04', 'Day off', '']]);
});

test('a file no reader knows goes by it too', () => {
  livingIn('America/New_York');
  assert.equal(dayOfClock(String(EVENING), 2027), '2024-05-03');
});

test('a chat put together from two copies keeps the day each of them gives', () => {
  livingIn('America/New_York');
  const at = (day: number, hour: number) => Date.UTC(2024, 4, day, hour) / 1000;
  const words = ['Are the tomatoes in yet', 'Most of them, the rest on Sunday', 'Bring the green pots along', 'And the string, please'];
  // the phone's own database: the exact moment and the phone's day. The text export: the time as the phone's clock showed it.
  const exact = words.map((said, n): Line => [at(3, 14 + n), '2024-05-03', n % 2 ? 'me' : 'Zoe', said, null]);
  const written = [...words.map((said, n): Line => [at(3, 10 + n), '2024-05-03', n % 2 ? 'me' : 'Zoe', said, null]), [at(3, 21), '2024-05-03', 'Zoe', 'Good night then', null] as Line];
  for (const [first, second] of [[exact, written], [written, exact]]) {
    let told: string[] = [];
    const copies = new Copies();
    const store = copies.chats('WhatsApp chats', (chat) => { told = chat.day; }, 60);
    store.add('zoe', 'Zoe', first);
    store.add('zoe', 'Zoe', second);
    copies.settle();
    assert.deepEqual(told, ['2024-05-03', '2024-05-03', '2024-05-03', '2024-05-03', '2024-05-03']);
  }
});

test('what I corrected, took out or hid stays so when its line moves to the day before', () => {
  const life = (day: string, more: [string, string][] = []) => {
    const files = new FileLife(['Irene Brooks']);
    for (const [at, words] of [[day, 'Lilacs'], ...more] as [string, string][]) files.posts.set(at.slice(0, 7), [...(files.posts.get(at.slice(0, 7)) ?? []), [at, 'Instagram', words]]);
    return files;
  };
  const post = (day: string) => fixKey('Instagram post', day, 'Lilacs');
  const [was, now] = [life('2024-06-01'), life('2024-05-31')];
  const mine = { [post('2024-06-01')]: keptAs({ out: true, why: 'not mine' }) };
  for (const files of [was, now]) assert.deepEqual([...withFixes(files, fixesText(mine)).posts.values()].flat(), []);
  // the same words on the day itself are the line I meant; the ones beside it are another
  const both = life('2024-06-01', [['2024-06-02', 'Lilacs']]);
  assert.deepEqual(days(withFixes(both, fixesText(mine)).posts), ['2024-06-02']);
  // a hidden memory
  const hid = Object.fromEntries([setDayOff('2024-06-01', true)] as [string, string][]);
  assert.deepEqual(hiddenAlong(hid, was, now), [setDayOff('2024-05-31', true)]);
  assert.deepEqual(hiddenAlong(hid, was, was), []);
  assert.deepEqual(hiddenAlong({}, was, now), []);
  assert.deepEqual(hiddenAlong({ ...hid, ...Object.fromEntries([setDayOff('2024-05-31', true)] as [string, string][]) }, was, now), []);
});
