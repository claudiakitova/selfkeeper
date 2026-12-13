// Today, the first screen (src/core/today.ts), with the made-up life (Mira, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { answer, records, summary } from '../src/core/ask.ts';
import { buildLife } from '../src/core/life.ts';
import type { Day } from '../src/core/moments.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import {
  addMonths, askExample, backInTouch, dailyQuestions, dataEnd, dataEndLine, dataNotice, dateLabel, earlyEnds, firstSentence, greeted, greeting, howSoon,
  gesture, memories, memoryCards, monthQuestions, pagesKey, pageShown, newNote, nextStep, personNamed, questionPool, savedNote, upcoming, worth, yearlyDates, yearlyText,
} from '../src/core/today.ts';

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

const pagesOn = (today: string) => memories(life, today, placeOf, files.replies).cards;
const keyOf = (card: { day: string; kind: string }) => `${card.day}:${card.kind}`;

test('on this exact day: my own words lead, and a photo and words are never on one card', () => {
  const { cards, near } = memories(life, '2026-03-14', placeOf, files.replies);
  const [met] = cards;
  assert.equal(met.ago, '5 years ago');
  assert.equal(met.title, 'Met Leo'); // the note's title, not its whole text
  assert.equal(met.detail, 'my note');
  assert.equal(met.body, "At Anna's birthday party.");
  assert.equal(met.photoId, null);
  assert.equal(met.day, '2021-03-14'); // a card opens its day
  assert.ok(near, 'other pages come from the days around it');
  assert.equal(pagesOn('2026-04-05')[0].title, 'Two weeks in Japan');
  // no card ever has both a photo and words of mine, on any day of the year
  for (let n = 0; n < 366; n += 1) {
    const today = new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
    for (const card of pagesOn(today)) {
      if (card.photoId) assert.ok(card.kind === 'photos' && !card.body && !card.before && !/note|post|diary|reply/.test(card.detail), `${today}: ${card.title}`);
    }
  }
});

test('memories for variety: other years first, words before a photo count, one Berlin week is one memory', () => {
  // Dec 13, 2026: the testers saw two pages of "5 years ago, Berlin" from Dec 15 and Dec 10, 2021
  const cards = pagesOn('2026-12-13');
  assert.ok(cards.length >= 3);
  assert.deepEqual(
    cards.map((c) => [c.ago, c.before, c.title, c.detail]),
    [
      ['2 years ago', 'Anna wrote: Did you get home ok?', 'just got in. thank you for tonight ✨', 'my reply to Anna'],
      ['5 years ago · Dec 15', '', 'Berlin', '2 photos that day'],
      ['4 years ago', 'Grandpa wrote: Come visit soon', 'Next weekend, I promise', 'my reply to Grandpa'],
      ['7 years ago · Dec 15', 'Mom wrote: Как ты?', 'всё хорошо, мам. позвоню вечером', 'my reply to Mom'],
    ],
  );
  assert.equal(new Set(cards.map((c) => c.day.slice(0, 4))).size, cards.length, 'every page from another year');
  const berlin2021 = cards.filter((c) => c.kind === 'photos' && c.day.startsWith('2021') && c.who === 'Berlin');
  assert.equal(berlin2021.length, 1);
  assert.notEqual(cards[0].kind, 'photos', 'words of mine lead, a photo count follows');
});

test('thirty days in a row: the first memory and both questions are new every day', () => {
  const found = records(files, life, []);
  let before: { lead: string; questions: string[] } | null = null;
  const leads = new Set<string>();
  for (let n = 0; n < 30; n++) {
    const today = new Date(Date.UTC(2026, 11, 13 + n)).toISOString().slice(0, 10);
    const cards = pagesOn(today);
    const questions = dailyQuestions(life, found, today);
    assert.ok(cards.length, today);
    assert.equal(questions.length, 2, today);
    if (before) {
      assert.notEqual(keyOf(cards[0]), before.lead, `${today}: the same first memory as yesterday`);
      for (const q of questions) assert.ok(!before.questions.includes(q), `${today}: "${q}" again`);
    }
    leads.add(keyOf(cards[0]));
    before = { lead: keyOf(cards[0]), questions };
  }
  assert.ok(leads.size >= 20, `${leads.size} first memories in 30 days`);
  // and the same all through two years, so no day of the year falls back to yesterday's
  let lead = '';
  for (let n = 0; n < 730; n++) {
    const today = new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
    const first = pagesOn(today)[0];
    const now = first ? keyOf(first) : '';
    assert.ok(!now || now !== lead, `${today}: ${now}`);
    lead = now;
  }
});

test('what Mira sees on Dec 13 and Dec 14, 2026: another memory and two other questions', () => {
  const found = records(files, life, []);
  assert.deepEqual(dailyQuestions(life, found, '2026-12-13'), ['What was I listening to in December 2022?', 'Who did I talk to most in December 2021?']);
  assert.deepEqual(dailyQuestions(life, found, '2026-12-14'), ['What did I do in December 2021?', 'What was I listening to in December 2021?']);
  assert.equal(pagesOn('2026-12-13')[0].title, 'just got in. thank you for tonight ✨');
  assert.equal(pagesOn('2026-12-14')[0].title, 'long. tell you over dinner');
});

test('what a day has to remember: words, a trip or a first message, then photos away, then photos at home', () => {
  const home = (id: string) => (id === 'away' ? 'Lisbon' : 'Berlin');
  const day = (moments: Day['moments']): Day => ({ year: '2021', yearsAgo: 5, day: '2021-12-15', moments });
  assert.equal(worth(day([{ kind: 'note', text: 'x' }]), 'Berlin', home), 3);
  assert.equal(worth(day([{ kind: 'trip', text: 'In Lisbon' }]), 'Berlin', home), 3);
  assert.equal(worth(day([{ kind: 'first', text: 'First message with Leo Hart' }]), 'Berlin', home), 3);
  assert.equal(worth(day([{ kind: 'photos', text: '1 photo', photoIds: ['away'] }]), 'Berlin', home), 2);
  assert.equal(worth(day([{ kind: 'photos', text: '1 photo', photoIds: ['home'] }]), 'Berlin', home), 1);
  // the exact day has only photos at home, two days later has a note: the note comes first, with its date
  const notes = [{ id: 'a', date: '2021-12-12', title: 'Bought a piano', note: '' }];
  const life2 = buildLife(photos, notes, [], towns, files);
  const cards = memories(life2, '2026-12-12', placeOf).cards;
  assert.equal(cards[0].title, 'Bought a piano');
  assert.equal(cards[0].ago, '5 years ago');
  assert.ok(cards.length <= 4);
  // my reply in a chat is a memory of its own: what they wrote over it, my answer as the main line
  const reply = memoryCards(
    { year: '2021', yearsAgo: 5, day: '2021-12-15', moments: [{ kind: 'reply', text: "pasta. it's always pasta", person: 'Leo Hart', said: 'What do you want for dinner?' }, { kind: 'photos', text: '2 photos', photoIds: ['p', 'q'] }] },
    0,
    () => 'Berlin',
  );
  assert.deepEqual(reply.map((c) => [c.kind, c.before, c.title, c.detail, c.photoId]), [
    ['reply', 'Leo wrote: What do you want for dinner?', "pasta. it's always pasta", 'my reply to Leo', null],
    ['photos', '', 'Berlin', '2 photos that day', 'p'],
  ]);
});

test('a memory leads on its own day, and nothing further than two weeks away', () => {
  assert.deepEqual(memories(buildLife([], [], [], towns), '2026-12-13'), { cards: [], near: false });
  const withNotes = buildLife([], [{ id: 'a', date: '2024-06-08', title: 'Before', note: '' }, { id: 'b', date: '2024-06-12', title: 'After', note: '' }], [], towns);
  assert.equal(memories(withNotes, '2026-06-12').cards[0].title, 'After');
  assert.equal(memories(withNotes, '2026-06-12').cards[0].ago, '2 years ago');
  assert.deepEqual(memories(withNotes, '2026-06-10').cards.map((c) => c.ago), ['2 years ago · Jun 12', '2 years ago · Jun 8']);
  assert.equal(memories(withNotes, '2026-06-27').cards.length, 0, 'fifteen days away is not around this day');
});

test('across new year: a memory from the next days keeps its years right', () => {
  const life2 = buildLife([], [{ id: 'a', date: '2025-01-01', title: 'New year in Kraków', note: '' }], [], towns);
  const { cards, near } = memories(life2, '2026-12-31');
  assert.ok(near);
  assert.equal(cards[0].day, '2025-01-01');
  assert.equal(cards[0].ago, '2 years ago · Jan 1');
  assert.equal(memories(life2, '2025-12-31').cards[0].ago, '1 year ago · Jan 1');
  assert.equal(memories(life2, '2025-01-02').cards.length, 0, 'yesterday is not a memory yet');
});

test('the memory pages on screen: dot and card agree, a drag never opens a card', () => {
  const cards = pagesOn('2026-12-13');
  const pages = pagesKey(cards, 390);
  assert.equal(pageShown({ pages, page: 1 }, pages, cards.length), 1);
  // after saving a note the cards are drawn again from the first: the dot goes back to 1 with them
  const after = pagesKey(cards.slice(1), 390);
  assert.equal(pageShown({ pages, page: 1 }, after, cards.length - 1), 0);
  assert.equal(pageShown({ pages, page: 1 }, pagesKey(cards, 420), cards.length), 0, 'a new width starts again');
  assert.equal(pageShown({ pages, page: 9 }, pages, cards.length), cards.length - 1);
  assert.equal(gesture(3, 2), 'tap');
  assert.equal(gesture(-25, 4), 'drag', 'a short swipe is not a tap');
  assert.equal(gesture(-80, 10), 'next');
  assert.equal(gesture(80, -10), 'before');
  assert.equal(gesture(5, 60), 'drag', 'scrolling the screen is not a tap either');
});

test('a diary line stays folded', () => {
  const day: Day = { year: '2022', yearsAgo: 4, day: '2022-05-02', moments: [{ kind: 'diary', text: 'A long and private day' }] };
  const [card] = memoryCards(day, 0, placeOf);
  assert.equal(card.title, 'From my diary');
  assert.equal(card.detail, 'my diary');
  assert.ok(!card.label.includes('private'));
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

test('coming up: at most three in the next 45 days, or the next one however far', () => {
  const soon = upcoming(life, '2026-03-14');
  assert.deepEqual(soon.map((c) => c.when), ['in 3 weeks', 'in 3 weeks', 'in 8 weeks']);
  // today's is in On this day; the next birthday is always there, however far
  assert.deepEqual(soon.map((c) => c.text), ['4 years since: Moved in with Leo', '1 year since: Two weeks in Japan', "Mom's birthday"]);
  assert.ok(upcoming(life, '2026-06-18').some((c) => c.text === '4 years since I set off for Lisbon, Cascais'));
  // nothing within 45 days: the next birthday however far (it lost to an anniversary 12 days earlier before), then the
  // next of the rest
  assert.deepEqual(upcoming(life, '2026-12-13').map((c) => [c.text, c.when, c.day]), [
    ["Anna's birthday", 'in 3 months', '2027-03-13'],
    ['8 years since: Started at the bookshop', 'in 3 months', '2027-03-01'],
  ]);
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
  // Anna wrote me "Happy birthday!!" on 16 dates: none of them is anybody's birthday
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
  const [anna, bookshop] = upcoming(life, '2026-12-13', 3, files.replies, files.me);
  assert.equal(anna.person, 'Anna Berg'); // opens her page
  assert.equal(bookshop.from, '2019-03-01'); // opens the day it happened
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
