// Me, People and "Add to my digital self" in words (src/core/me.ts), with the made-up life (Irene, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife } from '../src/core/life.ts';
import {
  chatName,
  driftLine,
  endsLine,
  findPeople,
  initials,
  keptKinds,
  keptTotal,
  leftOutLines,
  meToday,
  calledMe,
  myName,
  nextWords,
  personRowLine,
  progressLine,
  quietLine,
  showInTouch,
  soFarShown,
  spanInCare,
  stages,
  topNumbers,
} from '../src/core/me.ts';
import { lifeSoFar } from '../src/core/moments.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { building } from '../src/core/progress.ts';
import { SAMPLE_MARKS, sampleFromJson } from '../src/core/sample.ts';
import { SOURCES } from '../src/core/sources.ts';
import { dataEnd } from '../src/core/today.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const countries = lifeSoFar(life, new Map(photos.map((p) => [p.id, p])))?.countries.length ?? 0;

test('the name on Me: the one I typed, else the one worked out from my chats, else none', () => {
  assert.equal(myName(['  Irene N. ', 'Irene']), 'Irene N.');
  assert.equal(myName([], files.me), 'Irene Brooks');
  assert.equal(myName([], ['irene', 'irene brooks']), 'Irene Brooks');
  assert.equal(myName([], []), null);
  // on the page I am called what I typed, and by my first name when it is the full one my chats have
  assert.equal(calledMe('Mary Ann', 'Mary Ann', files.me), 'Mary Ann');
  assert.equal(calledMe('irene brooks', 'irene brooks', files.me), 'irene');
  assert.equal(calledMe('', 'Irene Brooks', files.me), 'Irene');
  assert.equal(initials('Irene Brooks'), 'IB');
  assert.equal(initials('Leo'), 'L');
});

test('since the first year, never a range with an end year', () => {
});

test('three numbers: photos, messages and countries, or the next ones this life has', () => {
  assert.deepEqual(topNumbers(life, countries), [
    { n: '242', what: 'photos' },
    { n: '4,514', what: 'messages' },
    { n: '5', what: 'countries' },
  ]);
  const photosOnly = buildLife(photos, [], [], towns);
  assert.deepEqual(topNumbers(photosOnly, 3).map((x) => x.what), ['photos', 'countries', 'trips']);
  assert.deepEqual(topNumbers(null, 0), []);
});

test('progress in a line, and the next step in a sentence', () => {
  // "12 of 12 services", the one count of services every screen shows: Irene doesn't use Claude
  assert.equal(progressLine(building(life.read, true, SAMPLE_MARKS)), `My photos and ${SOURCES.length - 1} of ${SOURCES.length - 1} services are in`);
  // never "0 of 13": it reads as failing on the first day
  assert.equal(progressLine(building(new Map(), false)), 'My digital self starts here · next: Photos');
  assert.equal(progressLine(building(new Map(), true)), 'My photos are in · next: WhatsApp');
  assert.ok(!progressLine(building(new Map(), true)).includes('0 of'));
  assert.equal(nextWords({ id: 'photos', name: 'Photos', why: 'photos' }).button, 'Read my photos');
  assert.match(nextWords({ id: 'google', name: 'Google', why: 'waiting' }).line, /asked Google/);
});

test('the parts by where they stand: waiting first, the quick ones first among what I can do now', () => {
  const b = building(new Map([['WhatsApp chats', 3]]), false, { google: { status: 'asked', on: '2026-12-01' }, x: { status: 'skip', on: '2026-12-01' } });
  const groups = stages(b);
  assert.deepEqual(groups.map((g) => g.stage), ['asked', 'now', 'computer', 'in', 'skip']);
  assert.deepEqual(groups[0].parts.map((p) => p.id), ['google']);
  const now = groups[1].parts.map((p) => p.id);
  assert.deepEqual(now.slice(0, 3), ['photos', 'timeline', 'netflix']);
  assert.ok(!now.includes('telegram'));
  assert.deepEqual(groups[2].parts.map((p) => p.id), ['telegram', 'linkedin', 'goodreads']);
  assert.deepEqual(groups[3].parts.map((p) => p.id), ['whatsapp']);
  // every part is in exactly one group
  assert.equal(groups.flatMap((g) => g.parts).length, SOURCES.length + 1);
  // the next step is shown on its own, so it leaves its group
  assert.ok(!stages(b, SOURCES, 'google').some((g) => g.stage === 'asked'));
});

test('people: found by any part of a name, group chats apart, most messages first or A to Z', () => {
  const all = findPeople(life.people);
  assert.equal(all.people[0].name, 'Anna Berg');
  assert.deepEqual(all.groups.map(chatName), ['Book club']);
  assert.deepEqual(findPeople(life.people, 'ha').people.map((p) => p.name), ['Leo Hart']);
  assert.deepEqual(findPeople(life.people, 'BOOK').groups.length, 1);
  assert.deepEqual(findPeople(life.people, '', 'name').people.map((p) => p.name).slice(0, 3), ['Anna Berg', 'Daniel Ross', 'Grandpa']);
  assert.equal(driftLine(64, 3), '64 messages these months a year ago, 3 now');
  assert.equal(driftLine(1, 0), '1 message these months a year ago, none now');
});

test('people: found by a name in the other alphabet or by a short name', () => {
  const names = (query: string) => findPeople(life.people, query).people.map((p) => p.name);
  assert.deepEqual(names('Лео'), ['Leo Hart']);
  assert.deepEqual(names('лео'), ['Leo Hart']);
  assert.deepEqual(names('Ле'), ['Leo Hart']); // part of a name, as it is typed
  assert.deepEqual(names('Анна'), ['Anna Berg']);
  assert.deepEqual(names('Аня'), ['Anna Berg']); // a short name finds the full one
  assert.deepEqual(names('Даниэль'), ['Daniel Ross']);
  assert.deepEqual(names('Dan'), ['Daniel Ross']);
  assert.deepEqual(names('Лео Харт'), ['Leo Hart']);
  assert.deepEqual(names('мама'), ['Mom']);
  assert.deepEqual(names('Соня'), ['Sofia Lind']); // Соня is Софья, the same name as Sofia
  assert.deepEqual(names('Иван'), []);
  const russian = [
    { ...life.people[0], name: 'Аня Котова' },
    { ...life.people[0], name: 'Сергей Лебедев' },
  ];
  assert.deepEqual(findPeople(russian, 'Anna').people.map((p) => p.name), ['Аня Котова']);
  assert.deepEqual(findPeople(russian, 'Sergey').people.map((p) => p.name), ['Сергей Лебедев']);
  assert.deepEqual(findPeople(russian, 'Сережа').people.map((p) => p.name), ['Сергей Лебедев']); // ё read as е
  assert.deepEqual(findPeople(russian, 'constructor').people, []);
});

test('A to Z begins with names: phone numbers and dashes come after them', () => {
  const of = ['+49 170 1234567', 'Zoe', '...', '(030) 1234', 'Anna Berg'].map((name) => ({ name, group: false, messages: 1, first: '2020-01-01', last: '2020-01-01' })) as never;
  assert.deepEqual(findPeople(of, '', 'name').people.map((p) => p.name).slice(0, 2), ['Anna Berg', 'Zoe']);
  assert.equal(findPeople(of, '', 'name').people[4].name, '...');
});

test("a person's row on People: who they are to me in my words, else when we last wrote; never a count", () => {
  // Dec 13: every row said "1,240 messages · last in Aug 2025"; who matters is not who wrote most
  const anna = life.people.find((p) => p.name === 'Anna Berg')!;
  assert.equal(personRowLine(anna), 'Last in Aug 2025');
  assert.equal(personRowLine(anna, 'my closest friend'), 'my closest friend');
  // someone who has died: never "Last in", as if they might still write; only who they were to me, or nothing
  const grandpa = life.people.find((p) => p.name === 'Grandpa')!;
  assert.equal(personRowLine(grandpa, null, true), '');
  assert.equal(personRowLine(grandpa, 'my grandfather', true), 'my grandfather');
});

test('"In touch most" shows only when it names someone the people I wrote to most do not', () => {
  const made = (names: [string, number, boolean?][]) => names.map(([name, messages, group]) => ({ name, messages, group: !!group }));
  const four = made([['Sofia', 10], ['Anna', 90], ['Mom', 50], ['Leo', 70]]);
  assert.equal(showInTouch(['Leo', 'Anna', 'Mom'], four), false); // the same three, in another order
  assert.equal(showInTouch(['Leo', 'Sofia', 'Mom'], four), true);
  assert.equal(showInTouch(['Anna'], four), false);
  assert.equal(showInTouch([], four), false);
  // a group chat with more messages isn't one of Everyone's first rows
  assert.equal(showInTouch(['Anna', 'Leo'], [...four, ...made([['Club (group)', 500, true]])]), false);
});

test('People keeps its shape: the top block shows or not the same way in either sort', () => {
  // Dec 13: the block "My newest chats ... In touch most Anna, Leo, Grandpa" appeared only after sorting A to Z
  const close = ['Anna Berg', 'Leo Hart', 'Grandpa'];
  const most = findPeople(life.people, '', 'most').people;
  const az = findPeople(life.people, '', 'name').people;
  assert.equal(showInTouch(close, most), showInTouch(close, az));
  assert.equal(showInTouch(close, life.people), false); // Irene's three newest are her three most: nothing to add
});

test("What's kept: each kind with its months and where it came from, in words a stranger understands", () => {
  const kinds = keptKinds(life);
  const line = (what: string) => kinds.find((kind) => kind.what === what);
  assert.equal(kinds.length, 23);
  assert.deepEqual(line('nights of sleep'), { what: 'nights of sleep', line: '547 nights of sleep, Jan 2024 to Jun 2025', span: ['2024-01', '2025-06'], from: 'From Apple Health' });
  assert.equal(line('mood diary days')?.from, 'From my mood diary app');
  assert.equal(line('time tracker entries')?.line, '323 entries from my time tracker, Jan 2024 to Jun 2024');
  assert.equal(line('Keep notes')?.line, '3 Google Keep notes, Aug 2021 to Mar 2025');
  assert.equal(line('AI chats')?.line, '5 chats with ChatGPT, Feb 2023 to Jan 2025');
  assert.equal(line('photos')?.from, "From this phone's photo library");
  assert.equal(line('Telegram chats')?.line, '5 Telegram chats'); // chats count by person, not by app: no months
  assert.ok(!kinds.some((kind) => kind.what.endsWith('left out')));
  // the total names what it counts, and says the same 12 as "12 of 12 services"
  assert.equal(keptTotal(kinds, 12), 'From my photos, 12 services and 3 other apps');
  assert.equal(keptTotal(kinds.filter((kind) => kind.what === 'photos'), 0), 'From my photos');
  assert.equal(keptTotal([], 0), 'Nothing yet');
});

test('what was left out, and why, said so the photo count is not a puzzle', () => {
  assert.deepEqual(leftOutLines(life.read, life.skipped), [
    "2 reposts of other people's posts on X: their words, not mine.",
    "242 photos inside my downloads, skipped: my photos are read from this phone's photo library instead, so none is counted twice.",
  ]);
});

test('where my data ends, and the kinds that end sooner, said once', () => {
  assert.equal(
    endsLine(dataEnd(life, '2026-12-13'), keptKinds(life)),
    'My data runs to Aug 28, 2025. For sleep and steps it runs only to Jun 2025, for my location history to Apr 2025, and for my time tracker to Jun 2024.',
  );
  assert.equal(endsLine(null, []), null);
  assert.equal(endsLine('2025-08-28', []), 'My data runs to Aug 28, 2025.');
  assert.equal(endsLine('2025-08-28', [], '2026-12-12'), 'My data runs to Aug 28, 2025, and my photos to Dec 12, 2026.');
  assert.equal(endsLine('2025-08-28', [], '2025-08-30'), 'My data runs to Aug 28, 2025.');
});

test('My life so far: a first or most my marks keep out is left out, never replaced by the next one', () => {
  const sofar = lifeSoFar(life, new Map(photos.map((p) => [p.id, p])));
  assert.ok(sofar?.closest && sofar.longestTrip && sofar.firstPhoto);
  assert.deepEqual(soFarShown(sofar, {}), { firstPhoto: sofar.firstPhoto, longestTrip: sofar.longestTrip, closest: sofar.closest });
  // kept out of Today, they still show here, where I came to look (Dec 21, 2026); marked as died, they are left out
  let mine: Mine = withMine({}, mineKey.personQuiet(sofar.closest.name), 'yes');
  assert.equal(soFarShown(sofar, mine).closest, sofar.closest);
  mine = withMine({}, mineKey.personGone(sofar.closest.name), 'yes');
  assert.equal(soFarShown(sofar, mine).closest, null);
  // the trip's last month in care is enough, even when it starts outside it
  const trip = sofar.longestTrip;
  mine = withMine({}, mineKey.care(trip.end.slice(0, 7)), 'yes');
  assert.equal(soFarShown(sofar, mine).longestTrip, null);
  mine = withMine({}, mineKey.care(sofar.firstPhoto.day.slice(0, 4)), 'yes');
  assert.equal(soFarShown(sofar, mine).firstPhoto, null);
});

test('a span is in care when any of its months is', () => {
  const mine = withMine({}, mineKey.care('2024-06'), 'yes');
  assert.equal(spanInCare(mine, '2024-05-28', '2024-06-02'), true);
  assert.equal(spanInCare(mine, '2024-05-01', '2024-05-31'), false);
  assert.equal(spanInCare(withMine({}, mineKey.care('2024'), 'yes'), '2023-12-30', '2024-01-02'), true);
  assert.equal(spanInCare(mine, '2023-11-20', '2025-01-03'), true);
});

test('Me on a quiet day: no memory, no question, one calm line; nothing shows and then goes while it is worked out', () => {
  const card = { title: 'Brno' };
  // nobody gone: the question at once, the memory's place kept until it comes
  assert.deepEqual(meToday(false, null, undefined), { row: 'wait', question: true });
  assert.deepEqual(meToday(false, [], card), { row: 'memory', question: true });
  assert.deepEqual(meToday(false, [], null), { row: 'none', question: true });
  // someone gone: nothing until Me knows whether today is theirs
  assert.deepEqual(meToday(true, null, card), { row: 'wait', question: false });
  assert.deepEqual(meToday(true, ['Grandpa'], card), { row: 'quiet', question: false });
  assert.deepEqual(meToday(true, [], card), { row: 'memory', question: true });
  assert.equal(quietLine(['Grandpa']), 'Today I remember Grandpa.');
  assert.equal(quietLine(['Grandpa', 'Anna Berg']), 'Today I remember Grandpa and Anna.');
});
