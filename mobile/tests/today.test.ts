// Today, the first screen (src/core/today.ts), with the made-up life (Mira, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { answer, records } from '../src/core/ask.ts';
import { buildLife } from '../src/core/life.ts';
import type { Day } from '../src/core/moments.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import {
  addMonths, backInTouch, dailyQuestions, dataEnd, dataEndLine, dateLabel, greeting, howSoon, memories, memoryCards, memoryPages, nextStep,
  personNamed, questionPool, upcoming, worth, yearlyText,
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

const pagesOn = (today: string) => {
  const { days } = memories(life, today, placeOf);
  return memoryPages(days, placeOf);
};

test('on this exact day: my own words first, then the photos, never on one card', () => {
  const { days, shift } = memories(life, '2026-03-14', placeOf);
  assert.equal(shift, 0);
  assert.deepEqual(days.map((d) => d.year), ['2021', '2020']);
  const [met, photo] = pagesOn('2026-03-14');
  assert.equal(met.ago, '5 years ago');
  assert.equal(met.title, 'Met Leo'); // the note's title, not its whole text
  assert.equal(met.detail, 'my note');
  assert.equal(met.body, "At Anna's birthday party.");
  assert.equal(met.photoId, null);
  assert.equal(met.day, '2021-03-14'); // a card opens its day
  assert.equal(photo.title, 'Berlin');
  assert.equal(photo.detail, '1 photo that day');
});

test('a day with a note and a photo: a words page, then a photos page, both opening that day', () => {
  const cards = pagesOn('2026-04-05');
  assert.deepEqual(
    cards.map((c) => [c.title, c.detail, !!c.photoId]),
    [['Two weeks in Japan', 'my note', false], ['Tokyo', '1 photo that day', true]],
  );
  assert.ok(cards.every((c) => c.day === '2025-04-05'));
  // no card ever has both a photo and words of mine, on any day of the year
  for (let n = 0; n < 366; n += 1) {
    const today = new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
    for (const card of pagesOn(today)) {
      if (card.photoId) assert.ok(card.kind === 'photos' && !card.body && !/note|post|diary/.test(card.detail), `${today}: ${card.title}`);
    }
  }
});

test('nothing on this day: the nearest days within three days, each with its date and that day\'s photos', () => {
  const { days, shift } = memories(life, '2026-12-13', placeOf);
  assert.equal(shift, 2);
  assert.deepEqual(days.map((d) => d.day), ['2021-12-15', '2021-12-10']);
  const card = pagesOn('2026-12-13')[0];
  assert.equal(card.ago, '5 years ago · Dec 15');
  assert.equal(card.title, 'Berlin'); // only photos: the place is the main line
  assert.equal(card.detail, '2 photos that day'); // that day's photos, not the month's 3
  assert.equal(card.day, '2021-12-15');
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
  const today = '2026-12-10'; // Dec 10, 2021 has one photo in Berlin
  const { days } = memories(life2, today, placeOf);
  assert.deepEqual(days.map((d) => d.day), ['2021-12-12', '2021-12-10']); // Dec 15's photos at home don't come in
  const cards = memoryPages(days, placeOf);
  assert.equal(cards[0].title, 'Bought a piano');
  assert.equal(cards[0].ago, '5 years ago · Dec 12');
  assert.equal(cards[1].ago, '5 years ago');
  assert.ok(cards.length <= 6);
});

test('the day before wins a tie, and nothing further than three days away', () => {
  assert.deepEqual(memories(buildLife([], [], [], towns), '2026-12-13'), { days: [], shift: 0 });
  const withNotes = buildLife([], [{ id: 'a', date: '2024-06-08', title: 'Before', note: '' }, { id: 'b', date: '2024-06-12', title: 'After', note: '' }], [], towns);
  const near = memories(withNotes, '2026-06-10');
  assert.equal(near.shift, -2);
  assert.equal(memoryPages(near.days, placeOf)[0].title, 'Before');
  assert.equal(memories(withNotes, '2026-06-16').days.length, 0, 'four days away is not this day');
});

test('across new year: a memory from the next days keeps its years right', () => {
  const life2 = buildLife([], [{ id: 'a', date: '2025-01-01', title: 'New year in Kraków', note: '' }], [], towns);
  const { days, shift } = memories(life2, '2026-12-31');
  assert.equal(shift, 1);
  assert.equal(days[0].day, '2025-01-01');
  assert.equal(days[0].yearsAgo, 2);
  const lastYear = memories(life2, '2025-12-31');
  assert.equal(memoryCards(lastYear.days[0], lastYear.shift, placeOf)[0].ago, '1 year ago · Jan 1');
  assert.equal(memories(life2, '2025-01-02').days.length, 0, 'yesterday is not a memory yet');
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
  assert.deepEqual(soon.map((c) => c.when), ['in 3 weeks', 'in 3 weeks']);
  assert.deepEqual(soon.map((c) => c.text), ['4 years since: Moved in with Leo', '1 year since: Two weeks in Japan']); // today's is in On this day
  assert.ok(upcoming(life, '2026-06-18').some((c) => c.text === '4 years since I set off for Lisbon, Cascais'));
  // nothing within 45 days: the single next one, with how long
  assert.deepEqual(upcoming(life, '2026-12-13').map((c) => [c.text, c.when, c.day]), [['8 years since: Started at the bookshop', 'in 3 months', '2027-03-01']]);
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
  assert.deepEqual(items[0], { key: 'planp', day: '2026-03-20', text: 'Visit Grandpa', when: 'plan · in 6 days', plan: true, person: null });
  assert.equal(upcoming(withPlans, '2026-12-13').find((c) => c.text === 'Japan again')?.when, 'plan · 2027');
  assert.equal(howSoon('2026-12-13', '2026-12-13'), 'today');
  assert.equal(howSoon('2026-12-14', '2026-12-13'), 'tomorrow');
  assert.equal(howSoon('2026-12-18', '2026-12-13'), 'in 5 days');
  assert.equal(howSoon('2027-01-03', '2026-12-13'), 'in 3 weeks');
  assert.equal(howSoon('2027-03-01', '2026-12-13'), 'in 3 months');
  assert.equal(howSoon('2028-12-13', '2026-12-13'), 'in 2 years');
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
  assert.equal(dataEndLine(end, '2026-12-13'), 'My data runs to Aug 28, 2025. Newer copies of my chats and posts bring it up to now.');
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
