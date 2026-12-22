// The marks hold on Today, Me's memory and the day page (src/core/today.ts, thisday.ts, day.ts, moments.ts): with one
// person marked gone, one kept out of Today, a year and a month handled with care, nothing of theirs comes up by itself
// on any day of the year. Mira's made-up life only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { addDays } from '../src/core/dates.ts';
import { careToAsk, daysWithSomething } from '../src/core/day.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { lately, lifeSoFar, onThisDay } from '../src/core/moments.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { marksOf, memories, quietDays, weekInOtherYears, yearLines } from '../src/core/thisday.ts';
import {
  askExample, backInTouch, dailyQuestions, dataEnd, exampleQuestions, monthQuestions, questionPool, upcoming, yearlyDates,
} from '../src/core/today.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const notes = [
  { id: 'a', date: '2021-06-02', title: 'Moved to Brno for the summer', note: '' },
  { id: 'b', date: '2023-08-10', title: 'The hospital in Berlin', note: '' },
  { id: 'c', date: '2024-02-03', title: 'Lunch with Anna', note: '' },
  { id: 'd', date: '2022-12-13', title: 'Grandpa came to dinner', note: '' },
  { id: 'e', date: '2027-01-05', title: 'Back to Brno', note: '' },
  { id: 'f', date: '2027-08-04', title: 'A week in Berlin', note: '' },
];
const life = buildLife(photos, notes, [], towns, files);
const placeOf = (id: string) => photos.find((p) => p.id === id)?.place;
const found = records(files, life, notes);

// Grandpa has died; Anna is kept out of Today; 2021 and August 2023 are handled with care (and so is August 2027, a
// month still to come)
const MINE: Mine = {
  [mineKey.personGone('Grandpa')]: 'March 14, 2026',
  [mineKey.personIs('Grandpa')]: 'my grandfather',
  [mineKey.personQuiet('Anna Berg')]: 'yes',
  [mineKey.care('2021')]: 'The year in Brno',
  [mineKey.care('2023-08')]: 'yes',
  [mineKey.care('2027-08')]: 'yes',
};
// what Today itself is given: the marks only, as one string
const MARKS = JSON.parse(marksOf(MINE)) as Mine;

/** The day or the words name a marked time: 2021, August 2023 or August 2027. */
const caredDay = (day: string | null | undefined) => !!day && (day.startsWith('2021') || day.startsWith('2023-08') || day.startsWith('2027-08'));
const caredWords = (text: string) => /2021|(Aug|August) 2023|2023-08|(Aug|August) 2027|Brno for the summer|hospital|A week in Berlin/.test(text);
const namesThem = (text: string) => /Grandpa|Anna/.test(text);

const YEAR = Array.from({ length: 365 }, (_, n) => addDays('2026-01-01', n));

test('the marks hold: This day, every year and Me\'s memory, on every day of the year', () => {
  for (const today of YEAR) {
    for (const line of yearLines(life, today, placeOf, files.replies, MINE).lines) {
      if (line.kind === 'nothing') {
        assert.ok(!caredWords(line.text), `${today}: ${line.text}`);
        continue;
      }
      const card = line.card;
      assert.ok(!caredDay(card.day), `${today}: ${card.day} ${card.title}`);
      assert.ok(!namesThem(`${card.title} ${card.before} ${card.who}`) || /my note$/.test(card.detail) && !/Anna/.test(card.title), `${today}: ${card.label}`);
    }
    for (const card of memories(life, today, placeOf, files.replies, MINE).cards.slice(0, 1)) {
      assert.ok(!caredDay(card.day) && !/Anna/.test(card.label) && !/Grandpa wrote|How is Grandpa/.test(card.label), `${today}: ${card.label}`);
    }
  }
});

test('the marks hold: this week in other years, coming up, get back in touch', () => {
  const dates = yearlyDates(life, '2026-01-01', files.replies, files.me);
  for (const today of YEAR) {
    for (const week of weekInOtherYears(life, today, placeOf, files.replies, MINE)) {
      assert.ok(week.year !== '2021' && !namesThem(week.text), `${today}: ${week.text}`);
    }
    const soon = upcoming(life, today, 3, files.replies, files.me, today === '2026-01-01' ? dates : undefined, MARKS);
    for (const item of soon) {
      // Anna in no words; Grandpa only in my own words (an anniversary of my note), never as a birthday or a person to open
      assert.ok(!/Anna/.test(item.text) && item.person !== 'Grandpa' && item.person !== 'Anna Berg', `${today}: ${item.text}`);
      assert.ok(!/Grandpa/.test(item.text) || /^\d+ years? since: /.test(item.text), `${today}: ${item.text}`);
      assert.ok(!caredDay(item.from) && !caredDay(item.day) && !caredWords(item.text), `${today}: ${item.text} (${item.from})`);
    }
    const lost = backInTouch(life, today, MARKS);
    assert.ok(!lost || (!namesThem(lost.name) && !caredWords(lost.line)), `${today}: ${lost?.line}`);
  }
  // a plan still to come in a month I handle with care isn't coming up; one outside it is
  assert.ok(upcoming(life, '2026-12-13', 3, files.replies, files.me, undefined, MARKS).some((c) => c.text === 'Back to Brno'));
  assert.ok(!upcoming(life, '2027-07-20', 3, files.replies, files.me, undefined, MARKS).some((c) => c.text === 'A week in Berlin'));
  // and quiet Daniel is not suggested either
  assert.equal(backInTouch(life, '2026-12-13', { ...MARKS, [mineKey.personQuiet('Daniel Ross')]: 'yes' }), null);
});

test('the marks hold: the quiet day is only for the one who has died, with warm words from outside a time in care', () => {
  const end = dataEnd(life, '2026-12-13');
  let seen = 0;
  for (const today of [...YEAR, ...YEAR.map((d) => `2027${d.slice(4)}`)]) {
    for (const day of quietDays(life, today, MARKS, files.replies, yearlyDates(life, today, files.replies, files.me), end)) {
      seen++;
      assert.equal(day.name, 'Grandpa', today);
      assert.ok(!day.words || (!caredDay(day.words.day) && day.words.who === 'Grandpa wrote'), `${today}: ${day.words?.text}`);
    }
  }
  assert.ok(seen > 0, 'his day is there');
});

test('the marks hold: questions and the example the Ask screen can offer', () => {
  for (const today of YEAR.filter((_, i) => i % 5 === 0)) {
    const asked = [
      ...dailyQuestions(life, found, today, 2, MINE),
      ...questionPool(life, found, today, MINE),
      ...monthQuestions(life, { happened: new Set(found.map((e) => e.day.slice(0, 7))) }, today, MINE),
      ...exampleQuestions(life, today, MINE),
    ];
    for (const q of asked) assert.ok(!namesThem(q) && !caredWords(q) && !/Leo Hart/.test(q), `${today}: ${q}`);
    const example = askExample(life, today, () => 'An answer.', [], MINE);
    assert.ok(!example || (!namesThem(example.question) && !caredWords(example.question)), `${today}: ${example?.question}`);
  }
  // with nothing marked, the same questions do name them: the check above is not empty
  const plain = exampleQuestions(life, '2026-12-13').join(' ');
  assert.ok(/Anna Berg/.test(plain) && /Grandpa/.test(plain) && /2021/.test(plain), plain);
});

test('the marks hold: My life so far, lately, and the days of the year', () => {
  // My life so far is where I go to look: Anna, kept out of Today, is still the one I wrote to most (Dec 21, 2026)
  const sofar = lifeSoFar(life, new Map(photos.map((p) => [p.id, p])), MINE);
  assert.equal(sofar?.closest?.name, 'Anna Berg');
  assert.ok(lifeSoFar(life, new Map(photos.map((p) => [p.id, p])), { ...MINE, [mineKey.personGone('Anna Berg')]: 'yes' })?.closest?.name !== 'Anna Berg');
  assert.ok(!sofar?.longestTrip || !caredDay(sofar.longestTrip.start), sofar?.longestTrip?.start);
  assert.equal(lifeSoFar(life, new Map(photos.map((p) => [p.id, p])))?.closest?.name, 'Anna Berg', 'unmarked, she is the one');
  const recent = lately(life, '2026-12-13', MINE);
  assert.ok(recent);
  for (const name of [...recent.people.map(([n]) => n), ...recent.newer, ...recent.drifted.map((d) => d.name)]) assert.ok(!namesThem(name), name);
  assert.ok(!lately(life, '2023-09-15', { [mineKey.care('2023')]: 'yes' })?.until.startsWith('2023'));
  for (const today of YEAR) {
    for (const day of onThisDay(life, today, files.replies, MINE)) {
      assert.ok(!caredDay(day.day), day.day);
      assert.ok(!day.moments.some((m) => m.person === 'Grandpa' || m.person === 'Anna Berg'), day.day);
    }
  }
});

test('the marks hold: every day in a time in care asks before it opens, wherever it is opened from', () => {
  for (const day of daysWithSomething(life, files, '2026-12-13')) assert.equal(careToAsk(MINE, day, []) !== null, caredDay(day), day);
});
