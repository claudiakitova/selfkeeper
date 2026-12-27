// A page about one person (src/core/person.ts), with the made-up life (Irene, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { buildLife, type Person } from '../src/core/life.ts';
import { lately, type Replied } from '../src/core/moments.ts';
import {
  busiestMonths,
  busiestToShow,
  byYear,
  answeredLine,
  birthdayLine,
  birthdays,
  birthdayFor,
  birthdaysFound,
  canDraft,
  chatsEnd,
  draftButton,
  firstName,
  headingWords,
  lastReplies,
  latelyHeading,
  mentions,
  monthsWords,
  personLine,
  repliesHeading,
  shortName,
  stacked,
  wordsFit,
  writeFirst,
  type Birthday,
} from '../src/core/person.ts';
import { whoIsMeant } from '../src/core/kin.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { beforeCall, goneLine, isGone, whoWords } from '../src/core/people.ts';
import { personNamed } from '../src/core/today.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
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
  // Leo's four months at 54 come newest first (Dec 13: "four months tie at 54 messages")
  assert.deepEqual(busiestMonths(tie, 'Sam').map((m) => m.month), ['2020-02', '2020-01']);
  const leos = busiestMonths(files.talk, 'Leo Hart').filter((m) => m.messages === months[0].messages).map((m) => m.month);
  assert.deepEqual(leos, [...leos].sort().reverse());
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

test('my last answers say what they are, never "lately", and lead with my words', () => {
  // Dec 13: "What I wrote to Daniel lately" showed November 2023 though our last message was Jun 25, 2024
  const daniel = who('Daniel Ross');
  assert.equal(repliesHeading(daniel), 'More of my replies to Daniel');
  assert.equal(repliesHeading(leo, false), 'My replies to Leo');
  assert.equal(lastReplies(found, daniel)[0].day, '2023-11-16');
  assert.ok(!/lately/.test(repliesHeading(daniel)));
  // their message is the small line under my answer, saying what it answered
  assert.equal(answeredLine({ person: 'Anna Berg', said: 'cake on Sunday?' }), 'In answer to Anna: cake on Sunday?');
});

test('the button writes first when we have not written for months, else drafts my reply', () => {
  const end = chatsEnd(life.people);
  assert.equal(end, '2025-08-28');
  // Dec 13: Today nudged me about Daniel; his page said "Draft my reply" and the reply screen "Paste what Daniel wrote"
  const button = (person: Person, writes: boolean) => [draftButton(person, end, writes).title, draftButton(person, end, writes).first];
  assert.deepEqual(button(who('Daniel Ross'), true), ['Draft a first message to Daniel', true]);
  assert.deepEqual(button(leo, true), ['Draft my reply to Leo', false]);
  // Dana: "Write to Daniel first" had nowhere to write. Without the phone's AI nothing promises a draft or writing
  assert.deepEqual(button(who('Daniel Ross'), false), ['See how I wrote to Daniel before', true]);
  assert.deepEqual(button(leo, false), ['Help me answer Leo', false]);
  for (const person of life.people) {
    const { title, line } = draftButton(person, end, false);
    assert.doesNotMatch(`${title} ${line}`, /draft|write to/i);
    assert.match(line, /Nothing is sent\.$/);
  }
  // whoever Today names is someone to write to first
  assert.equal(writeFirst(who('Daniel Ross'), end), true);
  // three months before the end of my chats is the line, not today: an old copy doesn't make everyone lost
  assert.equal(writeFirst({ last: '2025-05-28' }, end), false);
  assert.equal(writeFirst({ last: '2025-05-27' }, end), true);
  assert.equal(writeFirst({ last: '2024-11-14' }, '2025-02-15'), true);
  assert.equal(writeFirst({ last: '2025-01-01' }, ''), false);
  // a group chat doesn't count toward the end of my chats
  assert.equal(chatsEnd([{ last: '2025-01-01', group: false }, { last: '2026-01-01', group: true }]), '2025-01-01');
});

test("a person's birthday from my calendar, notes or posts, in one line, by the same rule as Ask and Today", () => {
  const known = birthdays(life);
  assert.equal(birthdayLine(known.get('Anna Berg') as Birthday), 'Birthday: March 13, from my calendar');
  // checker, round 4: Mom's and Grandpa's pages had no birthday line, though Ask and Today knew them
  assert.equal(birthdayLine(known.get('Mom') as Birthday), 'Birthday: May 9, from my posts');
  assert.equal(birthdayLine(known.get('Grandpa') as Birthday), 'Birthday: June 18, from my notes');
  assert.equal(known.get('Leo Hart'), undefined);
  // only the birthdays my posts and notes say: nobody else in Irene's chats has one
  assert.deepEqual([...birthdays(life, files.replies).keys()].sort(), ['Anna Berg', 'Grandpa', 'Mom']);
  // only people in my chats, only birthdays, the newest line when two disagree, notes said as notes
  const month = (calendar: [string, string][], notes: { date: string; title: string }[] = []) => ({ calendar, notes, posts: [] });
  const made = {
    people: [leo, who('Mom')],
    months: new Map([
      ['2020-05', month([['2020-05-09', "Leo's birthday"], ['2020-05-10', 'Wedding anniversary'], ['2020-05-11', "Kim's birthday"]])],
      ['2022-06', month([], [{ date: '2022-06-02', title: "Leo's birthday party" }])],
    ]),
  } as unknown as Parameters<typeof birthdays>[0];
  const found = birthdays(made);
  assert.deepEqual([...found.keys()], ['Leo Hart']);
  assert.equal(birthdayLine(found.get('Leo Hart') as Birthday), 'Birthday: June 2, from my notes');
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

test('a word of a name that is too long for its place is seen before it breaks', () => {
  assert.equal(wordsFit(['Leo Hart', 'Grandpa'], 85, 17), true); // beside the two buttons, 390 points wide
  assert.equal(wordsFit(['Leo Hart', 'Grandpa'], 55, 17), false); // and 360 wide
  assert.equal(wordsFit(['Oskar Ambervale'], 85, 17), false);
  assert.equal(wordsFit(['Anna-Maria Berg'], 60, 17), true); // it breaks at the hyphen
  assert.equal(wordsFit([], 0, 17), true);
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

test("a person's page gets birthdays from my chat replies too, worked out once per life and its replies", () => {
  const replies: Replied = [['2024-07-02', 'Daniel Ross', 'see you tonight', 'Happy birthday, Daniel!']];
  const found = birthdaysFound(life, replies);
  const meant = (mine: Mine) => whoIsMeant(life.people, mine, (name) => personNamed(life.people, name));
  assert.equal(birthdayFor('Daniel Ross', birthdaysFound(life, []), meant({})), undefined);
  assert.deepEqual(birthdayFor('Daniel Ross', found, meant({})), birthdays(life, replies).get('Daniel Ross'));
  assert.ok(birthdayFor('Daniel Ross', found, meant({})), 'my "Happy birthday, Daniel!" in a chat tells his birthday');
  assert.equal(birthdaysFound(life, replies), found); // kept: the second page finds it ready
});

test('"Mom\'s birthday" shows on the page of the contact I call Mama, or whose page says she is my mother', () => {
  const made = (name: string) => ({
    people: [{ ...leo, name }],
    months: new Map([['2020-05', { calendar: [['2020-05-09', "Mom's birthday"]], notes: [], posts: [] }]]),
  }) as unknown as Parameters<typeof birthdaysFound>[0] & { people: Person[] };
  const day = (name: string, mine: Mine) => {
    const life = made(name);
    return birthdayFor(name, birthdaysFound(life), whoIsMeant(life.people, mine, (said) => personNamed(life.people, said)))?.day;
  };
  assert.equal(day('Mama', {}), '05-09');
  assert.equal(day('Olga Novak', {}), undefined);
  assert.equal(day('Olga Novak', withMine({}, mineKey.personIs('Olga Novak'), 'my mother')), '05-09');
});

test('names with a colon, of one letter, or a first name two people share: every name a person page shows', () => {
  const at = (name: string): Person => ({ name, first: '2021-01-01', last: '2025-08-01', messages: 10, mine: 0, busiest: '2021', group: false });
  const annaB = at('Anna Berg');
  const annaN = at('Anna Novak');
  const lena = at('Lena: Brno office');
  const j = at('J');
  const people = [annaB, annaN, lena, j, at('Leo Hart')];
  assert.equal(firstName(lena), 'Lena');
  assert.equal(firstName(j), 'J');
  assert.equal(shortName(lena, people), 'Lena');
  assert.equal(shortName(j, people), 'J');
  assert.equal(shortName(at('Leo Hart'), people), 'Leo');
  // two Annas: each page calls her by her whole name, so nothing on it reads as being about the other
  assert.equal(shortName(annaB, people), 'Anna Berg');
  assert.equal(shortName(annaN, people), 'Anna Novak');
  const page = { ...annaB, short: shortName(annaB, people) };
  assert.equal(firstName(page), 'Anna Berg');
  assert.equal(repliesHeading(page), 'More of my replies to Anna Berg');
  assert.equal(draftButton(page, '2025-08-28', true).title, 'Draft my reply to Anna Berg');
  assert.equal(answeredLine({ person: 'Anna Berg', said: 'coming Sunday?' }, page.short), 'In answer to Anna Berg: coming Sunday?');
  assert.equal(goneLine(page, null), 'Anna Berg has passed away.');
  assert.equal(beforeCall(page, { day: '2025-08-01', said: 'hi', reply: 'hello' }, null).theirs, 'Anna Berg wrote: hi');
  assert.equal(whoWords(firstName(page), true).ask, 'Who was Anna Berg to me?');
  // my notes that name "Anna" alone are not taken for either Anna; her whole name is
  const lines = [
    { day: '2024-03-13', kind: 'my note', text: "Anna's birthday in Brno" },
    { day: '2024-05-01', kind: 'my note', text: 'Lunch with Anna Berg in Berlin' },
  ] as Parameters<typeof mentions>[0];
  assert.deepEqual(mentions(lines, page).map((e) => e.day), ['2024-05-01']);
  assert.deepEqual(mentions(lines, annaB).map((e) => e.day), ['2024-03-13', '2024-05-01']); // alone in my chats, "Anna" is her
  assert.deepEqual(mentions([{ day: '2024-06-01', kind: 'my note', text: 'Lena: sent the Brno files' }] as Parameters<typeof mentions>[0], lena).length, 1);
  // the marks of one Anna stay hers
  const mine = withMine({}, mineKey.personGone('Anna Berg'), 'yes');
  assert.equal(isGone(mine, 'Anna Novak'), false);
});

test('a first word that is no name by itself keeps the next one: Aunt Rose, Dr. Smith, Тётя Оля, Leo\'s mom', () => {
  const called = (name: string) => firstName({ name, group: false });
  for (const [name, short] of [
    ['Aunt Rose', 'Aunt Rose'], ['Aunt Rose Miller', 'Aunt Rose'], ['Uncle Bob', 'Uncle Bob'], ['Dr. Smith', 'Dr. Smith'], ['Dr. Anna Smith', 'Dr. Anna'], ['Mrs. Lee', 'Mrs. Lee'],
    ['van der Berg', 'van der Berg'], ['The Millers', 'The Millers'], ["Leo's mom", "Leo's mom"], ['Leo’s mom', 'Leo’s mom'], ['Grandma Jo', 'Grandma Jo'], ['New Neighbor', 'New Neighbor'], ['My Love ❤️', 'My Love'], ['❤️ Anna', 'Anna'],
    ['Тётя Оля', 'Тётя Оля'], ['Дядя Вова Петров', 'Дядя Вова'], ['Баба Люба', 'Баба Люба'], ['Мама Тани', 'Мама Тани'], ['Танина мама', 'Танина мама'], ['Бабушка Нина', 'Бабушка Нина'], ['Моя любовь', 'Моя любовь'],
    // and these are names, or say only which number it is
    ['Mom', 'Mom'], ['Mom cell', 'Mom'], ['Mom 2', 'Mom'], ['Mom ❤️', 'Mom'], ['❤️', '❤️'], ['Мама новый', 'Мама'], ['Мама', 'Мама'], ['Aunt', 'Aunt'], ['Leo Hart', 'Leo'], ['Марина Петрова', 'Марина'], ['Lena: Brno office', 'Lena'], ['Drew Hall', 'Drew'], ['Vanessa Cole', 'Vanessa'],
  ]) assert.equal(called(name), short, name);
  // "Mom's birthday" in my calendar is my own mother's, not the one of Tanya's mother
  const at = (name: string) => ({ name, first: '2020-01-01', last: '2026-12-01', messages: 5, group: false }) as Person;
  assert.equal(personNamed([at('Мама Тани'), at('Мама')], 'Мама'), 'Мама');
  assert.equal(personNamed([at('Мама Тани')], 'Мама'), null);
});

test("Grandma Ann's birthday is not on Grandma Rose's page, and Grandma's is, while she is the only one", () => {
  const of = (title: string, name: string) => {
    const life = { people: [{ ...leo, name }], months: new Map([['2026-03', { calendar: [['2026-03-02', title]], notes: [], posts: [] }]]) } as unknown as Parameters<typeof birthdaysFound>[0] & { people: Person[] };
    return birthdayFor(name, birthdaysFound(life), whoIsMeant(life.people, {}, (said) => personNamed(life.people, said)))?.day;
  };
  assert.equal(of("Grandma Ann's birthday", 'Grandma Rose'), undefined);
  assert.ok(of("Grandma's birthday", 'Grandma Rose'));
  assert.ok(of("Grandma Rose's birthday", 'Grandma Rose'));
  assert.ok(of("Grandma Ann's birthday", 'Grandma'));
});
