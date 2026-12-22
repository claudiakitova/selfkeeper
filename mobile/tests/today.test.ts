// Today, the first screen (src/core/today.ts), with the made-up life (Mira, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { answer, records, summary } from '../src/core/ask.ts';
import { addDays } from '../src/core/dates.ts';
import { marksOf } from '../src/core/thisday.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import {
  addMonths, askExample, backInTouch, dailyQuestions, dataEnd, dataEndLine, dataNotice, dateLabel, earlyEnds, firstSentence, greeted, greeting, howSoon,
  monthQuestions, newNote, nextStep, keepOutLine, personNamed, QUESTION_LABEL, questionChoices, questionPool, savedNote, upcoming, yearlyDates, yearlyText,
} from '../src/core/today.ts';
import { askLife, cardToday } from '../src/core/questions.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const placeOf = (id: string) => photos.find((p) => p.id === id)?.place;

test('the date and a greeting by the clock', () => {
  assert.equal(dateLabel('2026-12-12'), 'Saturday, December 12');
  assert.equal(dateLabel('2026-03-01'), 'Sunday, March 1');
  assert.equal(greeting(4), 'Good evening');
  assert.equal(greeting(5), 'Good morning');
  assert.equal(greeting(11, 'Mira'), 'Good morning, Mira');
  assert.equal(greeting(12), 'Good afternoon');
  assert.equal(greeting(16), 'Good afternoon');
  assert.equal(greeting(17, 'Mira'), 'Good evening, Mira');
  assert.equal(greeting(23), 'Good evening');
});

test('thirty days in a row: both questions are new every day', () => {
  const found = records(files, life, []);
  let before: string[] | null = null;
  for (let n = 0; n < 30; n++) {
    const today = new Date(Date.UTC(2026, 11, 13 + n)).toISOString().slice(0, 10);
    const questions = dailyQuestions(life, found, today);
    assert.equal(questions.length, 2, today);
    if (before) for (const q of questions) assert.ok(!before.includes(q), `${today}: "${q}" again`);
    before = questions;
  }
  assert.deepEqual(dailyQuestions(life, found, '2026-12-13'), ['What was I listening to in December 2022?', 'Who did I talk to most in December 2021?']);
  assert.deepEqual(dailyQuestions(life, found, '2026-12-14'), ['What did I do in December 2021?', 'What was I listening to in December 2021?']);
});

test('two questions a day, from this life only, that Ask can answer, and none twice in a week', async () => {
  const found = records(files, life, []);
  const asked = new Set<string>();
  for (let n = 0; n < 7; n++) {
    const today = new Date(Date.UTC(2026, 11, 13 + n)).toISOString().slice(0, 10);
    const two = dailyQuestions(life, found, today);
    assert.equal(two.length, 2);
    for (const q of two) {
      assert.ok(!asked.has(q), `${q} again in the same week`);
      asked.add(q);
    }
  }
  assert.ok(!asked.has('When did I meet Leo?'));
  // every question the rules can make, on days all through the year, finds records from the time it names
  const all = new Set<string>();
  for (const today of ['2026-12-13', '2026-03-10', '2026-07-01', '2027-02-20']) for (const q of questionPool(life, found, today)) all.add(q);
  // and every question of this month in other years, all through the year
  for (let month = 0; month < 12; month++) for (let day = 1; day <= 28; day += 9) for (const q of dailyQuestions(life, found, new Date(Date.UTC(2026, month, day)).toISOString().slice(0, 10))) all.add(q);
  assert.ok(all.has('When did I last talk to Daniel Ross?'));
  assert.ok(all.has('What did I do in December 2024?'));
  assert.ok(all.has('Who did I talk to most in 2022?'));
  assert.ok(all.has('Where was I in the summer of 2021?'));
  assert.ok(all.has('What was I listening to in March 2023?'));
  assert.ok(all.has('What happened in 2020?'));
  for (const q of all) {
    const found2 = await answer(found, q, undefined, Infinity, 30, '2026-12-13');
    assert.ok(found2.kind !== 'nothing' && !('outside' in found2 && found2.outside), q);
  }
  // nothing to ask about in an empty life
  assert.deepEqual(dailyQuestions(buildLife([], [], [], towns), [], '2026-12-13'), []);
});

test('coming up: birthdays from my calendar come back every year, with the person', () => {
  const soon = upcoming(life, '2026-03-10');
  assert.deepEqual(
    soon.map((c) => [c.text, c.when, c.day, c.person]),
    [
      ["Anna's birthday", 'in 3 days', '2026-03-13', 'Anna Berg'], // "Anna's birthday" and "Anna's birthday party": once
      ['5 years since: Met Leo', 'in 4 days', '2026-03-14', null],
      ['4 years since: Moved in with Leo', 'in 3 weeks', '2026-04-01', null],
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
  const texts = upcoming(buildLife([], notes, [], towns), '2026-05-01').map((c) => c.text);
  assert.ok(texts.includes('Годовщина свадьбы'));
  assert.ok(!texts.includes('Rebirthday cake'));
});

test('coming up: at most three in the next 45 days, and the next birthday of someone living however far', () => {
  const soon = upcoming(life, '2026-03-14');
  assert.deepEqual(soon.map((c) => c.when), ['in 3 weeks', 'in 3 weeks', 'in 8 weeks']);
  // today's is in On this day; the next birthday is always there, however far
  assert.deepEqual(soon.map((c) => c.text), ['4 years since: Moved in with Leo', '1 year since: Two weeks in Japan', "Mom's birthday"]);
  assert.ok(upcoming(life, '2026-06-18').some((c) => c.text === '4 years since I set off for Lisbon, Cascais'));
  // nothing within 45 days: only the next birthday, however far; an anniversary in 3 months is not coming up yet
  assert.deepEqual(upcoming(life, '2026-12-13').map((c) => [c.text, c.when, c.day]), [["Anna's birthday", 'in 3 months', '2027-03-13']]);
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
  assert.equal(items.length, 3);
  assert.deepEqual(items[0], { key: 'planp', day: '2026-03-20', text: 'Visit Grandpa', when: 'plan · in 6 days', plan: true, person: null, birthday: false, from: '2026-03-20', note: 'p' });
  assert.equal(upcoming(withPlans, '2026-12-13').find((c) => c.text === 'Japan again')?.when, 'plan · 2027');
  assert.equal(howSoon('2026-12-13', '2026-12-13'), 'today');
  assert.equal(howSoon('2026-12-14', '2026-12-13'), 'tomorrow');
  assert.equal(howSoon('2026-12-18', '2026-12-13'), 'in 5 days');
  assert.equal(howSoon('2027-01-03', '2026-12-13'), 'in 3 weeks');
  assert.equal(howSoon('2027-03-01', '2026-12-13'), 'in 3 months');
  assert.equal(howSoon('2028-12-13', '2026-12-13'), 'in 2 years');
});

test('coming up: birthdays from clear words in my posts and my own chat messages, never from a greeting sent to me', () => {
  // "С днём рождения, мама! Happy birthday, Mom." on May 9, 2021 is Mom's birthday
  const mom = upcoming(life, '2026-04-20').find((c) => c.birthday);
  assert.deepEqual(mom && [mom.text, mom.day, mom.person, mom.from], ["Mom's birthday", '2026-05-09', 'Mom', '2021-05-09']);
  assert.deepEqual(greeted('С днём рождения, мама! Happy birthday, Mom.'), { name: 'Mom', bare: false });
  assert.deepEqual(greeted('с днем рождения, Маша!'), { name: 'Маша', bare: false });
  assert.deepEqual(greeted('Happy birthday!!'), { name: null, bare: true });
  assert.equal(greeted('Happy birthday to me'), null, 'never my own');
  assert.equal(greeted('Happy birthday my love'), null);
  assert.equal(greeted('Birthday gift ideas for a friend'), null);
  // the made-up life's birthdays are the ones its posts, notes and calendar say, and no others
  const all = yearlyDates(life, '2026-12-13', files.replies, files.me).filter((c) => c.birthday);
  assert.deepEqual(all.map((c) => c.text).sort(), ["Anna's birthday", "Grandpa's birthday", "Mom's birthday"]);
  // my own bare "Happy birthday!" to someone counts once it is on the same day in two years; named, at once
  const replies: [string, string, string, string][] = [
    ['2022-10-02', 'Sofia Lind', 'hi', 'Happy birthday!!'],
    ['2023-10-02', 'Sofia Lind', 'hi', 'happy birthday 🎂'],
    ['2023-11-20', 'Leo Hart', 'call me', 'Happy birthday, Grandpa!'],
    ['2024-06-01', 'Daniel Ross', 'thanks', 'Happy birthday!'],
  ];
  const mine = yearlyDates(life, '2026-09-01', replies).filter((c) => c.birthday);
  assert.ok(mine.some((c) => c.text === "Sofia's birthday" && c.day === '2026-10-02'));
  assert.ok(mine.some((c) => c.text === "Grandpa's birthday" && c.person === 'Grandpa'));
  assert.ok(!mine.some((c) => c.person === 'Daniel Ross'), 'one bare greeting is not enough');
  // and never mine, even when a post greets me by name
  const me = upcoming(buildLife([], [], [], towns), '2026-01-01', 3, [['2024-02-02', 'Anna Berg', 'hey', 'Happy birthday, Mira!']], new Set(['mira novak', 'mira']));
  assert.deepEqual(me, []);
});

test('coming up: Grandpa turned 90 is his birthday, not "4 years since" (checker, round 4)', () => {
  const soon = upcoming(life, '2027-06-01', 3, files.replies, files.me);
  assert.ok(!soon.some((c) => c.text.includes('Grandpa turned 90')), soon.map((c) => c.text).join(' | '));
  const next = soon.find((c) => c.birthday);
  assert.deepEqual(next && [next.text, next.day, next.person], ["Grandpa's birthday", '2027-06-18', 'Grandpa']);
  // something that turned an age is a birthday only for a person I talk to or family
  const notes = [
    { id: 'c', date: '2020-02-01', title: 'The company turned 10', note: '' },
    { id: 't', date: '2020-02-02', title: "toString's birthday", note: '' },
  ];
  const made = upcoming(buildLife([], notes, [], towns), '2026-01-20', 3);
  assert.ok(!made.some((c) => c.birthday), made.map((c) => c.text).join(' | '));
});

test('coming up: every row opens something', () => {
  for (const today of ['2026-12-13', '2026-03-10', '2026-04-20', '2026-06-18']) {
    for (const item of upcoming(life, today, 3, files.replies, files.me)) assert.ok(item.person || item.from || item.note, `${today}: ${item.text}`);
  }
  const [anna] = upcoming(life, '2026-12-13', 3, files.replies, files.me);
  assert.equal(anna.person, 'Anna Berg'); // opens her page
  assert.ok(upcoming(life, '2026-02-20').some((c) => c.text === '7 years since: Started at the bookshop' && c.from === '2019-03-01')); // opens the day it happened
  assert.ok(upcoming(life, '2026-06-18').some((c) => c.text === '4 years since I set off for Lisbon, Cascais' && c.from === '2022-07-02'));
});

test('one question with its answer from my own numbers, another each day, never one of the two chips', () => {
  const found = records(files, life, []);
  const answerOf = (today: string) => (q: string) => summary(found, q, today)?.text ?? null;
  const shown: string[] = [];
  for (let n = 0; n < 10; n++) {
    const today = new Date(Date.UTC(2026, 11, 13 + n)).toISOString().slice(0, 10);
    const chips = dailyQuestions(life, found, today);
    const example = askExample(life, today, answerOf(today), chips);
    assert.ok(example, today);
    assert.ok(!chips.includes(example.question));
    assert.ok(/\d/.test(example.answer), `${example.answer}: an answer from my numbers`);
    assert.ok(!example.answer.includes('Then '), 'one sentence');
    if (shown.length) assert.notEqual(example.question, shown[shown.length - 1]);
    shown.push(example.question);
  }
  assert.deepEqual(askExample(life, '2026-12-13', answerOf('2026-12-13')), { question: 'Who did I talk to most in 2023?', answer: 'In 2023 I wrote most with Anna Berg: 174 messages.' });
  const day = Array.from({ length: 20 }, (_, n) => new Date(Date.UTC(2026, 11, 13 + n)).toISOString().slice(0, 10)).find(
    (today) => askExample(life, today, answerOf(today))?.question === 'Who did I talk to most?',
  );
  assert.ok(day, 'the plainest question comes in its turn');
  assert.equal(askExample(life, day, answerOf(day))?.answer, 'I wrote most with Anna Berg: 1,240 messages.');
  assert.equal(firstSentence('My last trip was to Tokyo and Kyoto (Japan), Apr 5 to 18, 2025, 14 days.'), 'My last trip was to Tokyo and Kyoto (Japan), Apr 5 to 18, 2025, 14 days.');
  assert.equal(askExample(buildLife([], [], [], towns), '2026-12-13', () => 'x'), null);
});

test('questions about this month in other years: a first message, a trip, who and what', () => {
  const found = records(files, life, []);
  const happened = new Set(found.filter((e) => e.day.length >= 7 && !['messages', 'music'].includes(e.kind)).map((e) => e.day.slice(0, 7)));
  const december = monthQuestions(life, { happened }, '2026-12-13');
  assert.equal(december[0], 'When did I first talk to Daniel Ross?'); // Dec 2, 2020
  assert.ok(december.includes('Who did I talk to most in December 2021?'));
  assert.ok(monthQuestions(life, { happened }, '2026-08-01').includes('What did I do in Lisbon in 2021?'));
  assert.ok(december.every((q) => !/What happened in \d{4}\?/.test(q)), 'nothing as general as a whole year');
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

test('someone to get back in touch with: by the end of my data, one to one, the same all week', () => {
  const card = backInTouch(life, '2026-12-13');
  assert.deepEqual(card, { name: 'Daniel Ross', line: 'Daniel Ross and I last wrote in June 2024', detail: 'We wrote 181 messages since 2020' });
  // Sofia's last message is four days before the end of the data, the book club is a group: never them
  for (let n = 0; n < 60; n++) assert.equal(backInTouch(life, new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10))?.name, 'Daniel Ross');
  // two people who fit: one a week, the one I wrote most with in its turn
  const two = { ...life, people: [...life.people, { name: 'Eva Stone', first: '2019-02-01', last: '2023-01-10', messages: 400, mine: 200, busiest: '2020', group: false }] };
  const weeks = [0, 7, 14, 21].map((n) => backInTouch(two, new Date(Date.UTC(2026, 11, 14 + n)).toISOString().slice(0, 10))?.name);
  assert.deepEqual(new Set(weeks), new Set(['Eva Stone', 'Daniel Ross']));
  assert.equal(backInTouch(two, '2026-12-14')?.name, backInTouch(two, '2026-12-20')?.name, 'Monday to Sunday is one week');
  assert.equal(backInTouch(buildLife([], [], [], towns), '2026-12-13'), null);
});

test('someone I marked gone or quiet: never in Get back in touch, and their birthday is not coming up', () => {
  const daniel = { [mineKey.personGone('Daniel Ross')]: 'June 2024' };
  assert.equal(backInTouch(life, '2026-12-13', daniel), null);
  assert.equal(backInTouch(life, '2026-12-13', { [mineKey.personQuiet('Daniel Ross')]: 'yes' }), null);
  assert.equal(backInTouch(life, '2026-12-13', { [mineKey.personQuiet('Anna Berg')]: 'yes' })?.name, 'Daniel Ross', 'only the one I marked');
  const dates = yearlyDates(life, '2026-12-13', files.replies, files.me);
  const gone = upcoming(life, '2026-12-13', 3, files.replies, files.me, dates, { [mineKey.personGone('Anna Berg')]: 'yes' });
  assert.ok(!gone.some((c) => c.person === 'Anna Berg'), gone.map((c) => c.text).join(' | '));
  assert.ok(gone.every((c) => !c.birthday || c.person !== 'Anna Berg'));
  // the next birthday of someone living takes her place, however far
  assert.ok(gone.some((c) => c.birthday), 'the next living birthday is still there');
  for (const day of ['2026-02-20', '2026-03-10']) {
    const near = upcoming(life, day, 3, files.replies, files.me, undefined, { [mineKey.personQuiet('Anna Berg')]: 'yes' });
    assert.ok(!near.some((c) => c.person === 'Anna Berg'), day);
  }
});

test('where my data ends, said once it is more than three months old', () => {
  const end = dataEnd(life, '2026-12-13');
  assert.equal(end, '2025-08-28');
  assert.equal(dataEndLine(end, '2026-12-13'), 'My data runs to Aug 28, 2025.');
  // sleep and steps end two months before the rest: said, so a question about last summer's sleep isn't a surprise
  assert.equal(earlyEnds(life, end), 'My sleep and steps stop at Jun 30, 2025.');
  assert.equal(dataNotice(life, '2026-12-13'), 'My data runs to Aug 28, 2025. My sleep and steps stop at Jun 30, 2025.');
  assert.equal(dataNotice(life, '2025-09-01'), 'My sleep and steps stop at Jun 30, 2025.', 'fresh data, but two kinds end early');
  assert.equal(earlyEnds(buildLife([], [], [], towns), null), null);
  assert.equal(dataEndLine(end, '2025-11-28'), null, 'three months is still fresh');
  assert.ok(dataEndLine(end, '2025-11-29'));
  assert.equal(dataEndLine(null, '2026-12-13'), null);
  // a plan still to come isn't where my data ends
  const planned = buildLife(photos, [{ id: 'p', date: '2027-01-05', title: 'Trip', note: '' }], [], towns, files);
  assert.equal(dataEnd(planned, '2026-12-13'), '2025-08-28');
  assert.equal(addMonths('2025-08-31', -6), '2025-02-28');
  assert.ok(!dataEndLine(end, '2026-12-13')?.includes('\u2014'));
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
  // with nothing marked, 2021 is there: Met Leo and the trip to Lisbon come back
  const plain = new Set<string>();
  for (let n = 0; n < 365; n += 1) {
    const today = addDays('2026-01-01', n);
    for (const item of upcoming(life, today, 3, files.replies, files.me)) plain.add(item.text);
  }
  assert.ok([...plain].some((t) => t === '5 years since: Met Leo'), [...plain].join(' | '));
  assert.ok([...plain].some((t) => /^5 years since I set off for Lisbon/.test(t)));
  const care = { [mineKey.care('2021')]: 'yes', [mineKey.care('2023-08')]: 'a hard month', [mineKey.care('2027-01')]: 'yes' };
  for (let n = 0; n < 365; n += 1) {
    const today = addDays('2026-01-01', n);
    for (const item of upcoming(life, today, 3, files.replies, files.me, undefined, care)) {
      assert.ok(!item.from || !(item.from.startsWith('2021') || item.from.startsWith('2023-08')), `${today}: ${item.text} (${item.from})`);
      assert.ok(!/^5 years since/.test(item.text) || !item.from, `${today}: ${item.text}`);
    }
  }
  // a plan in a month I handle with care is not coming up; one outside it still is
  const planned = buildLife(photos, [{ id: 'p', date: '2027-01-05', title: 'The operation', note: '' }, { id: 'q', date: '2026-12-20', title: 'Dinner in Brno', note: '' }], [], towns, files);
  const soon = upcoming(planned, '2026-12-13', 3, files.replies, files.me, undefined, care).map((c) => c.text);
  assert.ok(!soon.includes('The operation'), soon.join(' | '));
  assert.ok(soon.includes('Dinner in Brno'));
  assert.ok(upcoming(planned, '2026-12-13', 3, files.replies, files.me).some((c) => c.text === 'The operation'));
  // a trip that sets off before a month in care and runs into it: no anniversary
  const trip = life.trips.find((t) => t.start.slice(0, 7) !== t.end.slice(0, 7));
  if (trip) {
    const day = `2026${trip.start.slice(4)}`;
    const before = addDays(day, -10);
    const into = { [mineKey.care(trip.end.slice(0, 7))]: 'yes' };
    assert.ok(!upcoming(life, before, 10, files.replies, files.me, undefined, into).some((c) => c.from === trip.start), trip.start);
  }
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
  const later = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString())).files;
  later.calendar.set('2030-01', [['2030-01-01', 'Dinner in Brno']]);
  later.calendar.set('2026-12', [['2026-12-24', 'Christmas in Berlin']]);
  later.posts.set('2027-02', [['2027-02-02', 'Instagram', 'Soon']]);
  later.music.set('2027-03', new Map([['Fleetwood Mac', 30]]));
  const future = buildLife(photos, [{ id: 'p', date: '2027-01-05', title: 'Trip', note: '' }, { id: 'q', date: '2028', title: 'Move', note: '' }], [], towns, later);
  assert.equal(dataEnd(future, '2026-12-13'), '2025-08-28');
  assert.equal(dataEndLine(dataEnd(future, '2026-12-13'), '2026-12-13'), 'My data runs to Aug 28, 2025.');
  assert.equal(dataNotice(future, '2026-12-13'), 'My data runs to Aug 28, 2025. My sleep and steps stop at Jun 30, 2025.');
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

test('the daily question sits on Today, light: its own name, Save and Not today; the rest only on its page', () => {
  // it no longer echoes "Ask myself", the field where I ask (Dec 21, 2026)
  assert.equal(QUESTION_LABEL, 'One question for today');
  assert.ok(!/ask myself/i.test(QUESTION_LABEL));
  assert.deepEqual(questionChoices(false), ['Save', 'Not today']);
  assert.deepEqual(questionChoices(true), ['Save', 'Not today', 'I’d rather not say']);
  // Mira, a new life to the questions: Today asks where she was born
  const card = cardToday(askLife(life), {}, '2026-12-21');
  assert.ok(card && 'ask' in card);
  assert.equal(card.ask.words, 'Where was I born?');
});

test('"Keep Anna out of Today" says under it what it does, in one line', () => {
  assert.equal(keepOutLine('Anna'), 'The app won’t bring Anna up by itself. I can still find Anna anywhere.');
  assert.ok(!keepOutLine('Anna').includes('—'));
});
