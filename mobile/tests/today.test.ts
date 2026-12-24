// Today, the first screen (src/core/today.ts), with the made-up life (Irene, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { addDays } from '../src/core/dates.ts';
import { marksOf } from '../src/core/thisday.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, type Reply } from '../src/core/readers.ts';
import { myMessages, type Said } from '../src/core/said.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import {
  addMonths, backInTouch, copiesEnd, dataEnd, dataEndLine, dateLabel, greeted, greeting, howSoon, newNote, nextStep, keepOutLine, personNamed, QUESTION_LABEL, savedNote, strangersBorn, upcoming, yearlyDates, yearlyText,
} from '../src/core/today.ts';
import { askLife, cardToday } from '../src/core/questions.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);

test('the date and a greeting by the clock', () => {
  assert.equal(dateLabel('2026-12-12'), 'Saturday, December 12');
  assert.equal(dateLabel('2026-03-01'), 'Sunday, March 1');
  assert.equal(greeting(4), 'Good evening');
  assert.equal(greeting(5), 'Good morning');
  assert.equal(greeting(11, 'Irene'), 'Good morning, Irene');
  assert.equal(greeting(12), 'Good afternoon');
  assert.equal(greeting(16), 'Good afternoon');
  assert.equal(greeting(17, 'Irene'), 'Good evening, Irene');
  assert.equal(greeting(23), 'Good evening');
});

test('coming up: birthdays from my calendar come back every year, with the person', () => {
  const soon = upcoming(life, '2026-03-10');
  assert.deepEqual(
    soon.map((c) => [c.text, c.when, c.day, c.person]),
    [
      ["Anna's birthday", 'in 3 days', '2026-03-13', 'Anna Berg'], // "Anna's birthday" and "Anna's birthday party": once
    ],
  );
  assert.deepEqual(yearlyText("Anna's birthday party"), { text: "Anna's birthday", name: 'Anna' });
  assert.deepEqual(yearlyText('др Маши'), { text: 'День рождения Маши', name: 'Маши' });
  assert.deepEqual(yearlyText('Our anniversary'), { text: 'Our anniversary', name: null });
  assert.equal(personNamed(life.people, 'Anna'), 'Anna Berg');
  assert.equal(personNamed(life.people, 'Book'), null, 'never a group chat');
  assert.equal(personNamed([{ name: 'Маша Петрова', first: '', last: '', messages: 1, mine: 0, busiest: '', group: false }], 'Маши'), 'Маша Петрова');
  // whole words only: "birthdays" in a longer word, or "bday" inside another, don't count
  const notes = [
    { id: 'a', date: '2020-05-20', title: 'Годовщина свадьбы', note: '' },
    { id: 'b', date: '2020-05-21', title: 'Rebirthday cake', note: '' },
  ];
  const texts = upcoming(buildLife([], notes, [], towns), '2026-05-10').map((c) => c.text);
  assert.ok(texts.includes('Годовщина свадьбы'));
  assert.ok(!texts.includes('Rebirthday cake'));
});

test('coming up: at most two in the next two weeks, birthdays and plans only', () => {
  assert.deepEqual(upcoming(life, '2026-02-27').map((c) => [c.text, c.when]), [["Anna's birthday", 'in 2 weeks']]);
  assert.deepEqual(upcoming(life, '2026-02-26'), [], 'fifteen days away is not near');
  assert.deepEqual(upcoming(life, '2026-12-13'), []);
  // how long since something of mine is told by the memory, not here
  for (let n = 0; n < 365; n += 1) for (const item of upcoming(life, addDays('2026-01-01', n), 9)) assert.ok(item.birthday || item.plan, item.text);
  const withPlans = buildLife(
    photos,
    [
      { id: 'p', date: '2026-03-20', title: 'Visit Grandpa', note: '' },
      { id: 'q', date: '2027', title: 'Japan again', note: '' },
    ],
    [],
    towns,
    files,
  );
  const items = upcoming(withPlans, '2026-03-14');
  assert.deepEqual(items[0], { key: 'planp', day: '2026-03-20', text: 'Visit Grandpa', when: 'plan · in 6 days', plan: true, person: null, who: null, birthday: false, from: '2026-03-20', note: 'p' });
  assert.equal(upcoming(withPlans, '2026-12-23').find((c) => c.text === 'Japan again')?.when, 'plan · 2027');
  assert.equal(howSoon('2026-12-13', '2026-12-13'), 'today');
  assert.equal(howSoon('2026-12-14', '2026-12-13'), 'tomorrow');
  assert.equal(howSoon('2026-12-18', '2026-12-13'), 'in 5 days');
  assert.equal(howSoon('2027-01-03', '2026-12-13'), 'in 3 weeks');
  assert.equal(howSoon('2027-03-01', '2026-12-13'), 'in 3 months');
  assert.equal(howSoon('2028-12-13', '2026-12-13'), 'in 2 years');
});

test('coming up: birthdays from clear words in my posts and my own chat messages, never from a greeting sent to me', () => {
  // "С днём рождения, мама! Happy birthday, Mom." on May 9, 2021 is Mom's birthday
  const mom = upcoming(life, '2026-04-28').find((c) => c.birthday);
  assert.deepEqual(mom && [mom.text, mom.day, mom.person, mom.from], ["Mom's birthday", '2026-05-09', 'Mom', '2021-05-09']);
  assert.deepEqual(greeted('С днём рождения, мама! Happy birthday, Mom.'), { name: 'Mom', bare: false });
  assert.deepEqual(greeted('с днем рождения, Маша!'), { name: 'Маша', bare: false });
  assert.deepEqual(greeted('Happy birthday!!'), { name: null, bare: true });
  assert.equal(greeted('Happy birthday to me'), null, 'never my own');
  assert.equal(greeted('Happy birthday my love'), null);
  assert.equal(greeted('Birthday gift ideas for a friend'), null);
  // the made-up life's birthdays are the ones its posts, notes and calendar say, and no others
  const all = yearlyDates(life, '2026-12-13', files.replies, files.me).filter((c) => c.birthday);
  assert.deepEqual(all.map((c) => c.text).sort(), ["Anna's birthday", 'Grandpa turns 94', "Mom's birthday"]);
  // my own bare "Happy birthday!" to someone counts once it is on the same day in two years; named, at once
  const replies: [string, string, string, string][] = [
    ['2022-10-02', 'Sofia Lind', 'hi', 'Happy birthday!!'],
    ['2023-10-02', 'Sofia Lind', 'hi', 'happy birthday 🎂'],
    ['2023-11-20', 'Leo Hart', 'call me', 'Happy birthday, Grandpa!'],
    ['2024-06-01', 'Daniel Ross', 'thanks', 'Happy birthday!'],
  ];
  const mine = yearlyDates(life, '2026-09-01', replies).filter((c) => c.birthday);
  assert.ok(mine.some((c) => c.text === "Sofia's birthday" && c.day === '2026-10-02'));
  assert.ok(mine.some((c) => c.text === 'Grandpa turns 94' && c.person === 'Grandpa'));
  assert.ok(!mine.some((c) => c.person === 'Daniel Ross'), 'one bare greeting is not enough');
  // a greeting is mostly the first thing I write that day: no reply of mine, and read all the same
  const first = { replies: [['2024-06-01', 'Daniel Ross', 'thanks', 'Happy birthday bro!']] as Reply[], said: [['2025-06-01', 'Daniel Ross', '', 'happy bday!'], ['2025-07-07', 'Leo Hart', 'Leo Hart', 'Happy birthday, Leo!']] as Said[] };
  assert.equal(myMessages(first), myMessages(first), 'made once');
  const daniel = yearlyDates(life, '2026-05-20', myMessages(first)).filter((c) => c.birthday);
  assert.ok(daniel.some((c) => c.text === "Daniel's birthday" && c.day === '2026-06-01'), daniel.map((c) => c.text).join());
  assert.ok(!daniel.some((c) => /brother|Leo/.test(c.text)), daniel.map((c) => c.text).join());
  // and never mine, even when a post greets me by name
  const me = upcoming(buildLife([], [], [], towns), '2026-01-01', 3, [['2024-02-02', 'Anna Berg', 'hey', 'Happy birthday, Irene!']], new Set(['irene brooks', 'irene']));
  assert.deepEqual(me, []);
});

test('coming up: Grandpa turned 90 is his birthday, not "4 years since" (checker, round 4)', () => {
  const soon = upcoming(life, '2027-06-08', 3, files.replies, files.me);
  assert.ok(!soon.some((c) => c.text.includes('Grandpa turned 90')), soon.map((c) => c.text).join(' | '));
  const next = soon.find((c) => c.birthday);
  assert.deepEqual(next && [next.text, next.day, next.person], ['Grandpa turns 94', '2027-06-18', 'Grandpa']); // 90 in 2023
  // something that turned an age is a birthday only for a person I talk to or family
  const notes = [
    { id: 'c', date: '2020-02-01', title: 'The company turned 10', note: '' },
    { id: 't', date: '2020-02-02', title: "toString's birthday", note: '' },
  ];
  const made = upcoming(buildLife([], notes, [], towns), '2026-01-20', 3);
  assert.ok(!made.some((c) => c.birthday), made.map((c) => c.text).join(' | '));
});

test('coming up: every row opens something', () => {
  for (const today of ['2026-12-13', '2026-03-10', '2026-04-28', '2026-06-08']) {
    for (const item of upcoming(life, today, 3, files.replies, files.me)) assert.ok(item.person || item.from || item.note, `${today}: ${item.text}`);
  }
  const [anna] = upcoming(life, '2027-03-10', 3, files.replies, files.me);
  assert.equal(anna.person, 'Anna Berg'); // opens her page
});

test('a note I just saved shows on Today, with its day to open', () => {
  const notes = [
    { id: 'a', date: '2021-03-14', title: 'Met Leo', note: '' },
    { id: 'b', date: '2026-12-13', title: 'Snow at last', note: '' },
  ];
  assert.equal(newNote(new Set(['a', 'b']), notes), null);
  assert.equal(newNote(new Set(['a']), notes)?.id, 'b');
  assert.deepEqual(savedNote(notes[1], '2026-12-13'), { line: 'I saved my note: Snow at last.', link: "Open today's page", day: '2026-12-13', month: null });
  assert.equal(savedNote(notes[0], '2026-12-13').link, 'Open Mar 14, 2021');
  assert.equal(savedNote({ id: 'c', date: '2027-02', title: 'Japan again', note: '' }, '2026-12-13').link, 'Open February 2027');
});

test('someone to get back in touch with: by the end of my data, one to one, another each day and each time I open the app', () => {
  const card = backInTouch(life, '2026-12-13');
  assert.deepEqual(card, { name: 'Daniel Ross', title: 'Write to Daniel Ross', detail: 'The last message I have is from June 2024' });
  // my chats go up to these days, so it is true that we haven't written since
  assert.equal(backInTouch(life, '2025-09-13')?.detail, 'We last wrote in June 2024');
  // Sofia's last message is four days before the end of the data, the book club is a group: never them
  for (let n = 0; n < 60; n++) assert.equal(backInTouch(life, new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10))?.name, 'Daniel Ross');
  // two people who fit: they take turns by the day
  const two = { ...life, people: [...life.people, { name: 'Eva Stone', first: '2019-02-01', last: '2023-01-10', messages: 400, mine: 200, busiest: '2020', group: false }] };
  const days = [0, 1, 2, 3].map((n) => backInTouch(two, new Date(Date.UTC(2026, 11, 14 + n)).toISOString().slice(0, 10))?.name);
  assert.deepEqual(new Set(days), new Set(['Eva Stone', 'Daniel Ross']));
  assert.notEqual(backInTouch(two, '2026-12-14')?.name, backInTouch(two, '2026-12-14', {}, null, 1)?.name, 'and each time I open the app');
  assert.equal(backInTouch(buildLife([], [], [], towns), '2026-12-13'), null);
});

test('someone I marked gone or quiet: never in Get back in touch, and their birthday is not coming up', () => {
  const daniel = { [mineKey.personGone('Daniel Ross')]: 'June 2024' };
  assert.equal(backInTouch(life, '2026-12-13', daniel), null);
  assert.equal(backInTouch(life, '2026-12-13', { [mineKey.personQuiet('Daniel Ross')]: 'yes' }), null);
  assert.equal(backInTouch(life, '2026-12-13', { [mineKey.personQuiet('Anna Berg')]: 'yes' })?.name, 'Daniel Ross', 'only the one I marked');
  assert.equal(upcoming(life, '2026-03-10', 3, files.replies, files.me)[0]?.person, 'Anna Berg');
  for (const key of [mineKey.personGone('Anna Berg'), mineKey.personQuiet('Anna Berg')]) {
    assert.deepEqual(upcoming(life, '2026-03-10', 3, files.replies, files.me, undefined, { [key]: 'yes' }), []);
  }
});

test('where my data ends, said once it is more than three months old', () => {
  const end = dataEnd(life, '2026-12-13');
  assert.equal(end, '2025-08-28');
  assert.equal(dataEndLine(end, '2026-12-13'), 'What I added goes to Aug 28, 2025.');
  assert.equal(dataEndLine(end, '2025-11-28'), null, 'three months is still fresh');
  assert.ok(dataEndLine(end, '2025-11-29'));
  assert.equal(dataEndLine(null, '2026-12-13'), null);
  // a plan still to come isn't where my data ends
  const planned = buildLife(photos, [{ id: 'p', date: '2027-01-05', title: 'Trip', note: '' }], [], towns, files);
  assert.equal(dataEnd(planned, '2026-12-13'), '2025-08-28');
  assert.equal(addMonths('2025-08-31', -6), '2025-02-28');
  assert.ok(!dataEndLine(end, '2026-12-13')?.includes('\u2014'));
});

test('new photos and notes say nothing about how far my chats and the rest go', () => {
  const fresh = [...photos, { id: 'new', day: '2026-12-12', lat: 52.52, lon: 13.4 }];
  const now = buildLife(fresh, [{ id: 'n', date: '2026-12-11', title: 'Snow', note: '' }], [], towns, files);
  assert.equal(dataEnd(now, '2026-12-13'), '2026-12-12');
  assert.equal(copiesEnd(now, '2026-12-13'), '2025-08-28');
  assert.equal(dataEndLine(copiesEnd(now, '2026-12-13'), '2026-12-13'), 'What I added goes to Aug 28, 2025.');
  assert.equal(copiesEnd(buildLife(fresh, [], [], towns), '2026-12-13'), null, 'photos alone are never old');
  // everyone I wrote with until last summer is still only where my chats stop
  for (let n = 0; n < 60; n++) {
    const card = backInTouch(now, addDays('2026-12-13', n));
    assert.deepEqual([card?.name, card?.detail], ['Daniel Ross', 'The last message I have is from June 2024']);
  }
  // a calendar's copy has the days that were to come: they don't make the rest newer
  const later = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString())).files;
  later.calendar.set('2026-11', [['2026-11-20', 'Dentist']]);
  assert.equal(copiesEnd(buildLife(fresh, [], [], towns, later), '2026-12-13'), '2025-08-28');
});

test('music is kept by month in my life: the day it ends comes from what was read', () => {
  const files = new FileLife();
  files.music.set('2026-05', new Map([['Low', 3]]));
  files.hold('songs played (Spotify)', '2026-05-01');
  files.hold('calendar events', '2026-11-20');
  assert.equal(copiesEnd(buildLife([], [], [], towns, files), '2026-12-22', files.held), '2026-05-01');
});

test('a newer copy of one service says nothing about people I write with in another', () => {
  // Mom and I write on WhatsApp, her chat was added in August 2025; Telegram is new, and Nina's chat there stopped long ago
  const people = [
    { name: 'Mom', first: '2019-01-01', last: '2025-08-20', messages: 900, mine: 400, busiest: '2024', group: false },
    { name: 'Nina', first: '2019-01-01', last: '2024-03-02', messages: 300, mine: 100, busiest: '2020', group: false },
    { name: 'Leo', first: '2019-01-01', last: '2026-12-10', messages: 500, mine: 100, busiest: '2020', group: false },
  ];
  const two = { ...life, people };
  const ends = new Map([['Mom', '2025-08-20'], ['Nina', '2026-12-10'], ['Leo', '2026-12-10']]);
  for (let n = 0; n < 28; n += 7) assert.deepEqual(backInTouch(two, addDays('2026-12-13', n), {}, ends), { name: 'Nina', title: 'Write to Nina', detail: 'We last wrote in March 2024' });
});

test('the next step in building my digital self, in a sentence', () => {
  assert.equal(nextStep({ id: 'photos', name: 'Photos', why: 'photos' }).button, 'Use my photos');
  assert.equal(nextStep({ id: 'whatsapp', name: 'WhatsApp', why: 'quick' }).text, 'Next: WhatsApp. I can make this file myself in two minutes.');
  assert.match(nextStep({ id: 'google', name: 'Google', why: 'waiting' }).text, /may have arrived/);
  assert.match(nextStep({ id: 'google', name: 'Google', why: 'ask' }).text, /hours or days/);
  assert.match(nextStep({ id: 'telegram', name: 'Telegram', why: 'computer' }).text, /needs a computer/);
  for (const why of ['waiting', 'photos', 'quick', 'ask', 'computer'] as const) assert.ok(!nextStep({ id: 'x', name: 'X', why }).text.includes('\u2014'));
});

test('coming up: nothing from a year or a month I handle with care, on any day of the year (checker, round 5)', () => {
  const care = { [mineKey.care('2021')]: 'yes', [mineKey.care('2023-08')]: 'a hard month', [mineKey.care('2027-01')]: 'yes' };
  for (let n = 0; n < 365; n += 1) {
    const today = addDays('2026-01-01', n);
    for (const item of upcoming(life, today, 3, files.replies, files.me, undefined, care)) {
      assert.ok(!item.from || !(item.from.startsWith('2021') || item.from.startsWith('2023-08')), `${today}: ${item.text} (${item.from})`);
    }
  }
  // a plan in a month I handle with care is not coming up; one outside it still is
  const planned = buildLife(photos, [{ id: 'p', date: '2027-01-05', title: 'The operation', note: '' }, { id: 'q', date: '2026-12-21', title: 'Dinner in Brno', note: '' }], [], towns, files);
  const soon = upcoming(planned, '2026-12-20', 3, files.replies, files.me, undefined, care).map((c) => c.text);
  assert.ok(!soon.includes('The operation'), soon.join(' | '));
  assert.ok(soon.includes('Dinner in Brno'));
  assert.ok(upcoming(planned, '2026-12-22', 3, files.replies, files.me).some((c) => c.text === 'The operation'));
});

test('get back in touch: never someone whose last message is in a time I handle with care', () => {
  assert.equal(backInTouch(life, '2026-12-13')?.name, 'Daniel Ross');
  assert.equal(backInTouch(life, '2026-12-13', { [mineKey.care('2024')]: 'yes' }), null, 'Daniel and I last wrote in June 2024');
  assert.equal(backInTouch(life, '2026-12-13', { [mineKey.care('2024-06')]: 'yes' }), null);
  assert.equal(backInTouch(life, '2026-12-13', { [mineKey.care('2024-07')]: 'yes' })?.name, 'Daniel Ross');
});

test('the marks Today reads include the years and months in care', () => {
  const marks = JSON.parse(marksOf({ [mineKey.care('2021')]: 'yes', [mineKey.day('2026-12-13')]: 'snow', [mineKey.personGone('Grandpa')]: 'yes' }));
  assert.deepEqual(marks, { [mineKey.personGone('Grandpa')]: 'yes', [mineKey.care('2021')]: 'yes' });
});

test('where my data ends never counts a line dated after today: a plan, a calendar day, a post (checker, round 4)', () => {
  const later = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString())).files;
  later.calendar.set('2030-01', [['2030-01-01', 'Dinner in Brno']]);
  later.calendar.set('2026-12', [['2026-12-24', 'Christmas in Berlin']]);
  later.posts.set('2027-02', [['2027-02-02', 'Instagram', 'Soon']]);
  later.music.set('2027-03', new Map([['Fleetwood Mac', 30]]));
  const future = buildLife(photos, [{ id: 'p', date: '2027-01-05', title: 'Trip', note: '' }, { id: 'q', date: '2028', title: 'Move', note: '' }], [], towns, later);
  assert.equal(dataEnd(future, '2026-12-13'), '2025-08-28');
  assert.equal(dataEndLine(dataEnd(future, '2026-12-13'), '2026-12-13'), 'What I added goes to Aug 28, 2025.');
});

test('large text: no line on Today or a day page is cut by a line limit, but the glimpse of a folded list', async () => {
  const { readdirSync } = await import('node:fs');
  const files = [
    ...readdirSync(new URL('../src/ui/today/', import.meta.url)).map((f) => `../src/ui/today/${f}`),
    ...readdirSync(new URL('../src/ui/day/', import.meta.url)).map((f) => `../src/ui/day/${f}`),
    '../src/app/(tabs)/(home)/today.tsx',
    '../src/app/(tabs)/(home,story,people,me)/day/[day].tsx',
  ];
  const cut: string[] = [];
  for (const file of files) {
    const text = read(file).toString();
    for (const found of text.matchAll(/\blines=\{[^}]*\d[^}]*\}/g)) if (!text.slice(Math.max(0, (found.index ?? 0) - 300), found.index).includes('glimpse')) cut.push(`${file}: ${found[0]}`);
  }
  assert.deepEqual(cut, []);
});

test('the daily question is one row on Today, under its own name, and opens its page', () => {
  // it no longer echoes "Ask myself", the field where I ask (Dec 21, 2026)
  assert.equal(QUESTION_LABEL, 'One question for me');
  assert.ok(!/ask myself/i.test(QUESTION_LABEL));
  // Irene, a new life to the questions: Today asks where she was born
  const card = cardToday(askLife(life), {}, '2026-12-21');
  assert.ok(card && 'ask' in card);
  assert.equal(card.ask.words, 'Where was I born?');
});

test('"Keep Anna out of Today" says under it what it does, in one line', () => {
  assert.equal(keepOutLine('Anna'), 'The app won’t bring Anna up by itself. I can still find Anna anywhere.');
  assert.ok(!keepOutLine('Anna').includes('—'));
});

test('a birthday under a family word or another name is tied to the person I marked, in English and Russian', () => {
  const person = (name: string) => ({ name, first: '2019-01-01', last: '2025-08-01', messages: 90, mine: 40, busiest: '2020', group: false });
  const with1 = (title: string, name: string) => ({ ...buildLife([], [{ id: 'b', date: '2023-12-28', title, note: '' }], [], towns), people: [person(name)] });
  const soon = (title: string, name: string, mine: Record<string, string> = {}) => upcoming(with1(title, name), '2026-12-22', 2, [], new Set(), undefined, mine);
  const cases: [string, string, Record<string, string>][] = [
    ["Grandpa's birthday", 'Viktor Novak', { [mineKey.personIs('Viktor Novak')]: 'my grandfather' }],
    ['День рождения дедушки', 'Viktor Novak', { [mineKey.personIs('Viktor Novak')]: 'мой дедушка' }],
    ["Grandpa's birthday", 'Виктор', { [mineKey.personIs('Виктор')]: 'дедушка' }],
    ["Mom's birthday", 'Mama', {}],
    ['День рождения мамы', 'Mama', {}],
    ["Viktor's birthday", 'Дедушка', { 'same:Viktor': 'Дедушка' }],
    ["Gramps's birthday", 'Viktor Novak', { 'person:Viktor Novak:names': 'Ivan Petrovich, Gramps' }],
    ['День рождения дедушки', 'Viktor Novak', { 'person:Viktor Novak:names': 'дед' }],
  ];
  for (const [title, name, is] of cases) {
    assert.equal(soon(title, name, is)[0]?.person, name, `${title}: ${name}`);
    assert.deepEqual(soon(title, name, { ...is, [mineKey.personGone(name)]: 'yes' }), [], `${title}: ${name} has died`);
    assert.deepEqual(soon(title, name, { ...is, [mineKey.personQuiet(name)]: 'yes' }), [], `${title}: ${name} is kept out`);
  }
  // somebody else's dad is not mine
  assert.notEqual(soon("Dad's birthday", 'Oleg', { [mineKey.personIs('Oleg')]: "Leo's dad" })[0]?.person, 'Oleg');
});

test('a birthday of a parent who was never in my chats: a mark under the name works, and the day says whose it is', () => {
  const small = buildLife([], [{ id: 'b', date: '1951-12-28', title: "Dad's birthday", note: '' }], [], towns, files);
  const [dad] = upcoming(small, '2026-12-22');
  assert.deepEqual([dad.text, dad.person, dad.who, dad.from], ["Dad's birthday", null, 'Dad', '1951-12-28']);
  for (const key of [mineKey.personGone('Dad'), mineKey.personQuiet('Dad')]) assert.deepEqual(upcoming(small, '2026-12-22', 2, [], new Set(), undefined, { [key]: 'yes' }), []);
  const note = (title: string, text = '') => [{ from: 'my note', title, text }];
  assert.deepEqual(strangersBorn(small, {}, '1951-12-28', [], note("Dad's birthday")), ['Dad']);
  assert.deepEqual(strangersBorn(small, {}, '1951-12-28', ["Dad's birthday"], note("Dad's birthday")), ['Dad'], 'once');
  assert.deepEqual(strangersBorn(life, {}, '2020-05-09', ["Mom's birthday", 'Dentist'], []), [], 'Mom is in my chats: her page has it');
});
