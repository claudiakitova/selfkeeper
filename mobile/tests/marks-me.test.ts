// The marks hold on Me, the hard-day page, Something good, How I think, What made me well and My life so far: with one
// person marked gone, one kept out of Today, a year and a month in care, nothing of mine brings any of them up by
// itself. Since Dec 21, 2026 someone kept out of Today shows like anyone else where I go to look: Me's "My people",
// What made me well, My life so far.
// Irene's made-up life only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { draftAbout, mattersOffer, myPeopleList, ownWordsShown, peopleLine, type OwnWord } from '../src/core/about.ts';
import { records } from '../src/core/ask.ts';
import { inCare } from '../src/core/chapters.ts';
import { goodOrder, goodThings } from '../src/core/good.ts';
import { hardDay } from '../src/core/hardday.ts';
import { buildLife } from '../src/core/life.ts';
import { meToday, quietLine, soFarShown } from '../src/core/me.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { lifeSoFar } from '../src/core/moments.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { outsideCare, thinking } from '../src/core/think.ts';
import { quietDays } from '../src/core/thisday.ts';
import { dataEnd, yearlyDates } from '../src/core/today.ts';
import { monthsShown, plainly, well, withMarks } from '../src/core/well.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const photoMap = new Map(photos.map((p) => [p.id, p]));
const TODAY = '2026-12-13';

const GONE = 'Grandpa';
const QUIET = 'Anna Berg';
const CARE_YEAR = '2025';
const CARE_MONTH = '2019-01';

let mine: Mine = {};
mine = withMine(mine, mineKey.personGone(GONE), 'March 14, 2026');
mine = withMine(mine, mineKey.personIs(GONE), 'my grandfather');
mine = withMine(mine, mineKey.personQuiet(QUIET), 'yes');
mine = withMine(mine, mineKey.personIs(QUIET), 'my old friend');
mine = withMine(mine, mineKey.care(CARE_YEAR), 'yes');
mine = withMine(mine, mineKey.care(CARE_MONTH), 'yes');

const marked = (name: string) => name === GONE || name === QUIET;
const inMarkedTime = (day: string) => day.startsWith(CARE_YEAR) || day.startsWith(CARE_MONTH);
const named = (text: string) => /Grandpa|Anna/.test(text);

const OWN: OwnWord[] = [
  { day: '2025-02-01', text: 'I want to live near the sea.' },
  { day: '2019-01-15', text: 'I love Berlin in winter.' },
  { day: '2023-05-02', text: 'I want to make things, not just sell them.' },
];

test('the marks hold: my people, on Me and on the hard-day page', () => {
  // on Me someone who died is still one of my people, said apart, and so is someone I keep out of Today
  const text = peopleLine(life, mine, TODAY)?.text ?? '';
  assert.ok(/Anna/.test(text) && /I remember Grandpa\./.test(text));
  let chose = mine;
  for (const name of [GONE, QUIET, 'Leo Hart']) chose = withMine(chose, mineKey.personClose(name), 'yes');
  assert.equal(peopleLine(life, chose, TODAY)?.text, 'My people: Anna and Leo. I remember Grandpa.');
  assert.deepEqual(myPeopleList(life, chose, TODAY).map((person) => person.shown), ['Grandpa', 'Anna', 'Leo']);
  // the hard-day page comes to me by itself: nobody I keep out of Today, and nobody who died to call
  for (const words of [mine, chose]) {
    const page = hardDay(life, words, TODAY, draftAbout({ life, work: files.work, mine: words, today: TODAY }));
    const toCall = [page.first, ...page.others].flatMap((person) => (person ? [person.name] : []));
    assert.ok(toCall.length && !toCall.some(marked));
    assert.deepEqual(page.remembered.map((person) => person.name), [GONE]);
  }
});

test('the marks hold: my own sentences', () => {
  assert.deepEqual(ownWordsShown(OWN, mine).map((word) => word.day), ['2023-05-02']);
  assert.equal(mattersOffer(OWN, mine)?.text, 'What matters to me: I want to make things, not just sell them.');
});

test('the marks hold: Something good', () => {
  const order = goodOrder(goodThings({ life, replies: files.replies, photos: photoMap, moods: files.moods, ownWords: OWN }), mine, TODAY);
  assert.ok(order.length);
  for (const good of order) {
    assert.ok(!inMarkedTime(good.day), `${good.key} is from a time in care`);
    if (good.kind === 'words') assert.ok(!marked(good.person), `${good.person} is marked`);
  }
});

test('the marks hold: My life so far', () => {
  const sofar = lifeSoFar(life, photoMap);
  assert.ok(sofar);
  const shown = soFarShown(sofar, mine);
  assert.ok(!shown.closest || shown.closest.name !== GONE);
  assert.ok(!shown.firstPhoto || !inMarkedTime(shown.firstPhoto.day));
  assert.ok(!shown.longestTrip || !inCare(mine, shown.longestTrip.start));
  // on Irene's life the first photo and the longest trip are in care: left out. The one I wrote to most is Anna, whom I
  // keep out of Today: she shows, since I came here to look
  assert.deepEqual({ ...shown, closest: shown.closest?.name ?? null }, { firstPhoto: null, longestTrip: null, closest: QUIET });
  // marked as died, she would be left out, not replaced by the next one
  assert.equal(soFarShown(sofar, withMine(mine, mineKey.personGone(QUIET), 'March 2026')).closest, null);
});

test('the marks hold: How I think', () => {
  const mind = outsideCare(thinking(records(files, life, [], false)), (day) => inCare(mine, day));
  assert.ok(mind.choices.length + mind.values.length > 0);
  assert.ok(mind.left > 0, 'some of my words are from the marked times, and are held back');
  for (const quote of [...mind.choices.flatMap((choice) => [choice, ...choice.why]), ...mind.values]) {
    assert.ok(!inMarkedTime(quote.day), quote.text);
  }
});

test('the marks hold: What made me well', () => {
  const found = well(files, life);
  assert.ok(found);
  const shown = withMarks(found, mine);
  // never someone who died; someone I keep out of Today may be named here, where I came to look
  const gone = (text: string) => /Grandpa/.test(text);
  assert.ok(!shown.sides.some((beside) => beside.sides.some(([label]) => gone(label))));
  assert.ok(!gone(plainly(shown.sides).join(' ')));
  for (const kind of ['good', 'hard'] as const) assert.ok(!monthsShown(found.months, kind, mine).some(inMarkedTime));
});

test('the marks hold: Me on the day that belongs to someone gone, and on an ordinary day', () => {
  const quiet = (today: string) => {
    const days = quietDays(life, today, mine, [], yearlyDates(life, today, files.replies, files.me), dataEnd(life, today));
    return days.map((day) => day.name);
  };
  assert.deepEqual(quiet('2027-03-14'), [GONE]);
  assert.deepEqual(meToday(true, quiet('2027-03-14'), { title: 'a memory' }), { row: 'quiet', question: false });
  assert.equal(quietLine(quiet('2027-03-14')), 'Today I remember Grandpa.');
  assert.deepEqual(quiet('2027-03-15'), []);
  assert.deepEqual(meToday(true, quiet('2027-03-15'), null), { row: 'none', question: true });
  // the one who is only kept quiet never has a quiet day
  assert.ok(!quiet('2027-03-14').includes(QUIET));
});
