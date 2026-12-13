// A page about one person (src/core/person.ts), with the made-up life (Mira, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { buildLife, type Person } from '../src/core/life.ts';
import { lately } from '../src/core/moments.ts';
import {
  busiestMonths,
  busiestToShow,
  byYear,
  canDraft,
  firstName,
  headingWords,
  lastReplies,
  latelyHeading,
  mentions,
  monthsWords,
  personLine,
  repliesHeading,
  stacked,
} from '../src/core/person.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const lines = records(files, life, [], false);
const found = pairs(files);
const who = (name: string) => life.people.find((p) => p.name === name) as Person;
const leo = who('Leo Hart');
const club = who('Book club (group)');

test('the name and one line under it: since when, how many, until when; never a range', () => {
  assert.equal(firstName(leo), 'Leo');
  assert.equal(firstName(who('Grandpa')), 'Grandpa');
  assert.equal(firstName(club), 'Book club');
  assert.equal(personLine(leo), 'Since Mar 14, 2021 · 1,122 messages · last on Aug 28, 2025');
  assert.equal(personLine({ first: '2021-03-14', last: '2021-03-14', messages: 3 }), '3 messages on Mar 14, 2021');
  assert.equal(personLine({ first: '2021-03-14', last: '2021-03-14', messages: 1 }), '1 message on Mar 14, 2021');
});

test('messages by year from the first year to the last, adding up to all of them', () => {
  const years = byYear(files.talk, 'Leo Hart');
  assert.deepEqual(years.map((y) => y.year), ['2021', '2022', '2023', '2024', '2025']);
  assert.equal(years.reduce((sum, y) => sum + y.messages, 0), leo.messages);
  assert.equal([...years].sort((a, b) => b.messages - a.messages)[0].year, leo.busiest);
  assert.deepEqual(byYear(files.talk, 'Nobody'), []);
  // a quiet year in between shows as 0
  const talk = new Map([
    ['2019-05', new Map([['Sam', 4]])],
    ['2021-01', new Map([['Sam', 2]])],
  ]);
  assert.deepEqual(byYear(talk, 'Sam'), [
    { year: '2019', messages: 4 },
    { year: '2020', messages: 0 },
    { year: '2021', messages: 2 },
  ]);
});

test('the busiest months, most first, at most five, none when we talked in only one month', () => {
  const months = busiestMonths(files.talk, 'Leo Hart');
  assert.equal(months.length, 5);
  for (let i = 1; i < months.length; i++) assert.ok(months[i - 1].messages >= months[i].messages);
  for (const m of months) assert.equal(files.talk.get(m.month)?.get('Leo Hart'), m.messages);
  assert.deepEqual(busiestMonths(new Map([['2020-01', new Map([['Sam', 9]])]]), 'Sam'), []);
  const tie = new Map([
    ['2020-02', new Map([['Sam', 3]])],
    ['2020-01', new Map([['Sam', 3]])],
  ]);
  assert.deepEqual(busiestMonths(tie, 'Sam').map((m) => m.month), ['2020-01', '2020-02']);
});

test('the busiest months are left out when they all have the same count', () => {
  assert.equal(busiestToShow(busiestMonths(files.talk, 'Leo Hart')).length, 5); // 54, 54, 54, 54, 51
  assert.deepEqual(busiestToShow(busiestMonths(files.talk, 'Grandpa')), []); // 18 each
  assert.deepEqual(busiestToShow([]), []);
  const two = [
    { month: '2020-01', messages: 3 },
    { month: '2020-02', messages: 2 },
  ];
  assert.deepEqual(busiestToShow(two), two);
});

test('what I wrote to someone is "lately" only when the newest is within a year of our last message', () => {
  assert.equal(repliesHeading(leo, lastReplies(found, leo)), 'What I wrote to Leo lately');
  const sam = { name: 'Sam Ortiz', group: false, last: '2025-08-28' };
  assert.equal(repliesHeading(sam, [{ day: '2024-08-28' }]), 'What I wrote to Sam lately'); // a year exactly
  assert.equal(repliesHeading(sam, [{ day: '2024-08-27' }, { day: '2024-01-01' }]), 'What I wrote to Sam');
  assert.equal(repliesHeading(sam, []), 'What I wrote to Sam');
});

test('my own notes and posts that name someone, as a whole word, oldest first', () => {
  const aboutLeo = mentions(lines, leo);
  assert.deepEqual(
    aboutLeo.map((e) => `${e.day} ${e.kind}`),
    ['2021-03-14 my note', '2022-04-01 my note'],
  );
  assert.equal(aboutLeo[0].text, "Met Leo: At Anna's birthday party.");
  // "Anna's" names Anna; her calendar's "Anna's birthday" is not a note or a post
  assert.deepEqual(
    mentions(lines, who('Anna Berg')).map((e) => e.text),
    ["Met Leo: At Anna's birthday party."],
  );
  const grandpa = mentions(lines, who('Grandpa')).map((e) => e.kind);
  assert.deepEqual(grandpa, ['my note', 'Facebook post']);
  // never a chat line, never part of a longer word, the name's first letter as written
  const made = [
    { day: '2020-01-01', kind: 'my note', text: 'Same old, same old.' },
    { day: '2020-01-02', kind: 'diary', text: 'Lunch with Sam.' },
    { day: '2020-01-03', kind: 'chat', text: 'Sam: “hi” Me: “hi”' },
    { day: '2020-01-04', kind: 'X post', text: 'SAM is back' },
    { day: '2020-01-05', kind: 'calendar', text: 'Sam' },
    { day: '2020-01-06', kind: 'Instagram post', text: 'With Sam Ortiz' },
  ];
  assert.deepEqual(
    mentions(made, { name: 'Sam Ortiz', group: false }).map((e) => e.day),
    ['2020-01-02', '2020-01-04', '2020-01-06'],
  );
  assert.deepEqual(
    mentions([{ day: '2020', kind: 'my note', text: 'I will go in May.' }], { name: 'Will', group: false }),
    [],
  );
  assert.deepEqual(mentions([{ day: '2020', kind: 'my note', text: 'Встреча с Анной и Аня.' }], { name: 'Аня', group: false }).length, 1);
  // a group chat is found by its whole name only
  assert.deepEqual(mentions([{ day: '2020', kind: 'my note', text: 'Book fair' }], club), []);
});

test('my latest replies to someone, and the draft button only for one-to-one chats with replies', () => {
  const last = lastReplies(found, leo);
  assert.equal(last.length, 3);
  for (const pair of last) assert.equal(pair.person, 'Leo Hart');
  assert.ok(last[0].day >= last[1].day && last[1].day >= last[2].day);
  const newest = found.filter((p) => p.person === 'Leo Hart').reduce((a, b) => (b.day > a.day ? b : a)).day;
  assert.equal(last[0].day, newest);
  assert.equal(canDraft(found, leo), true);
  assert.equal(canDraft(found, club), false);
  assert.deepEqual(lastReplies(found, club), []);
  assert.equal(canDraft(found, { name: 'Nobody', group: false }), false);
});

test('large text gives a name its own row; a phone at the usual size keeps rows side by side', () => {
  assert.equal(stacked(390, 1), false); // a usual phone
  assert.equal(stacked(375, 1), false);
  assert.equal(stacked(390, 1.12), false); // one size up
  assert.equal(stacked(390, 1.35), true); // Dec 13: "An... 1,24..." at large text
  assert.equal(stacked(390, 2), true);
  assert.equal(stacked(195, 1), true); // a browser zoomed to 200% in a phone-wide window
});

test('a heading says its count with the noun, never a bare number', () => {
  assert.equal(headingWords('Everyone', 6, 'person', 'people', 'most messages first'), 'Everyone, 6 people, most messages first');
  assert.equal(headingWords('Group chats', 1, 'group chat', 'group chats'), 'Group chats, 1 group chat');
  assert.equal(headingWords('Found', 1, 'person', 'people'), 'Found, 1 person');
});

test('the heading over my newest chats says how old they are when they are not recent', () => {
  assert.equal(monthsWords('2025-06', '2025-08'), 'June to August 2025');
  assert.equal(monthsWords('2024-12', '2025-02'), 'December 2024 to February 2025');
  assert.equal(monthsWords('2025-08', '2025-08'), 'August 2025');
  const recent = lately(life, '2026-12-13');
  assert.ok(recent);
  assert.deepEqual(latelyHeading(recent.since, recent.until, '2026-12-13'), {
    title: 'My newest chats: June to August 2025',
    detail: '',
    old: true,
  });
  assert.deepEqual(latelyHeading('2025-06', '2025-08', '2025-09-02'), { title: 'Lately', detail: 'June to August 2025', old: false });
  assert.equal(latelyHeading('2025-06', '2025-08', '2025-11-30').old, false); // three months is still lately
  assert.equal(latelyHeading('2025-06', '2025-08', '2025-12-01').old, true);
});
