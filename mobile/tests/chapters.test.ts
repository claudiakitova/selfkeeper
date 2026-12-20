// The chapters of My story in my own words: a name and a few lines kept under a chapter's first month, found again when
// the chapter grows. Mira's life (one home, Berlin) and made-up lives.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import {
  careOf,
  careValue,
  careWithin,
  chapterAt,
  chapterKey,
  chapterKeys,
  chapterPage,
  chapterParts,
  chapterPeople,
  chapterThere,
  chapterWords,
  inCare,
  onlyRemembered,
  openMonth,
  openYear,
  rememberedNote,
  storyBook,
  townsOutOfCare,
  tripRow,
  tripsOutOfCare,
  turned,
  whoWasThere,
  yearsSpan,
  yearsToAsk,
} from '../src/core/chapters.ts';
import { buildLife, homeRuns, type Home, type Note } from '../src/core/life.ts';
import { countriesBeen, countryLine, firstsByMonth, leadOf, monthLine, mostTalked, movesIn, personYear, yearLead, yearLine } from '../src/core/story.ts';
import { tripPage, tripStep } from '../src/core/trip.ts';
import { marked, mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);

const note = (date: string, title: string, note = ''): Note => ({ id: `${date}:${title}`, date, title, note });

test("Mira's Berlin is one chapter, named under its first month", () => {
  const book = storyBook(life, '2026-12-13');
  assert.equal(book.chapters.length, 1);
  const [berlin] = book.chapters;
  assert.equal(berlin.from, '2019-01');
  assert.equal(book.ofYear.get('2021'), berlin);
  let mine: Mine = {};
  assert.deepEqual(chapterWords(berlin, mine, chapterKeys(mine)), { key: '2019-01', name: null, text: null });
  mine = withMine(mine, mineKey.chapterName('2019-01'), 'Berlin, the bookshop years');
  mine = withMine(mine, mineKey.chapterText('2019-01'), 'I came with one suitcase and stayed for Leo.');
  const words = chapterWords(berlin, mine, chapterKeys(mine));
  assert.equal(words.name, 'Berlin, the bookshop years');
  assert.equal(words.text, 'I came with one suitcase and stayed for Leo.');
});

test('a name stays with its chapter when older or newer data moves its first and last month', () => {
  const mine = withMine({}, mineKey.chapterName('2019-01'), 'The bookshop years');
  const keys = chapterKeys(mine);
  // a photo from the autumn before moves the chapter's start; a new month moves its end
  const grown = { from: '2018-10', until: '2026-02' };
  assert.equal(chapterKey(grown, keys), '2019-01');
  assert.equal(chapterWords(grown, mine, keys).name, 'The bookshop years');
  // a chapter that doesn't hold the month I named isn't given the name
  assert.equal(chapterWords({ from: '2026-03', until: '2026-12' }, mine, keys).name, null);
  // split by a new home in the middle: the part that holds the month keeps it
  assert.equal(chapterWords({ from: '2019-01', until: '2021-05' }, mine, keys).name, 'The bookshop years');
  assert.equal(chapterWords({ from: '2021-06', until: '2025-08' }, mine, keys).name, null);
});

test('only keys with words count, and a year key is read as its January', () => {
  const mine: Mine = { 'chapter:1982:name': 'Brno', 'chapter:2019-01:text': '  ', 'person:Leo Hart:is': 'Leo', 'chapter:x:name': 'no' };
  assert.deepEqual(chapterKeys(mine), ['1982']);
  assert.equal(chapterKey({ from: '1982-01', until: '2011-12' }, chapterKeys(mine)), '1982');
  assert.equal(chapterAt([{ from: '1982-01', until: '2011-12' }], '1990')?.from, '1982-01');
  assert.equal(chapterAt([{ from: '1982-01', until: '2011-12' }], '2012-01'), undefined);
});

test('a childhood I named as home is one chapter from its first month, even with only a few notes', () => {
  const homes: Home[] = [
    { id: 'a', place: 'Prague', from: '1982-01', until: '2011-12' },
    { id: 'b', place: 'Berlin', from: '2012-01', until: '' },
  ];
  const notes = [note('1982', 'I was born in Prague'), note('1983', 'My parents divorced'), note('1985', 'I started learning English at three')];
  const lived = buildLife(photos, notes, homes, towns, files);
  const book = storyBook(lived, '2026-12-13');
  const first = book.chapters[0];
  assert.equal(first.place, 'Prague');
  assert.equal(first.from, '1982-01');
  assert.deepEqual(first.years, ['1982', '1983', '1985']);
  // newest first turns chapters and years around, and leaves the book as it was
  const back = turned(book.chapters);
  assert.equal(back[back.length - 1].years[0], '1985');
  assert.equal(book.chapters[0].years[0], '1982');
});

test('a year I only remember has my words and nothing else', () => {
  const homes: Home[] = [{ id: 'a', place: 'Prague', from: '1982-01', until: '2011-12' }];
  const notes = [note('1982', 'I was born in Prague'), note('1983-05', 'My parents divorced'), note('2019-03', 'Met Leo')];
  const lived = buildLife(photos, notes, homes, towns, files);
  const year = (key: string) => lived.years.find((y) => y.year === key)!;
  assert.equal(onlyRemembered(year('1982')), true, 'a note for the year');
  assert.equal(onlyRemembered(year('1983')), true, 'a note for a month');
  assert.equal(onlyRemembered(year('2019')), false, 'a note among photos and chats');
  assert.equal(onlyRemembered(year('2021')), false, 'photos and chats, no note of mine');
  const book = storyBook(lived, '2026-12-13');
  assert.deepEqual([...book.remembered], ['1982', '1983']);
});

test('runs of two or more years I only remember are one card; one alone stays a row', () => {
  const remembered = new Set(['1982', '1983', '1985', '2011', '2015']);
  assert.deepEqual(chapterParts(['1982', '1983', '1985', '2011', '2012', '2015', '2016'], remembered), [
    { remembered: ['1982', '1983', '1985', '2011'] },
    { year: '2012' },
    { year: '2015' },
    { year: '2016' },
  ]);
  // newest first, the card keeps its place and says its years oldest first
  const back = chapterParts(['2016', '2015', '2012', '2011', '1985', '1983', '1982'], remembered);
  assert.deepEqual(back[back.length - 1], { remembered: ['2011', '1985', '1983', '1982'] });
  assert.equal(yearsSpan(['2011', '1985', '1983', '1982']), '1982 to 2011');
  assert.equal(yearsSpan(['1990']), '1990');
  assert.deepEqual(chapterParts([], remembered), []);
});

test('forty years with notes in only a few are one card on My story', () => {
  const years = Array.from({ length: 40 }, (_, i) => String(1960 + i));
  const parts = chapterParts(years, new Set(years));
  assert.equal(parts.length, 1);
});

test('one question at a time about the years of a chapter with nothing', () => {
  const chapter = { from: '1982-01', until: '2011-12' };
  const known = new Set(['1982', '1983', '1985', '2011']);
  const ask = yearsToAsk(chapter, known, '2026');
  assert.equal(ask[0], '1984');
  assert.equal(ask.includes('1985'), false);
  assert.equal(ask.length, 30 - 4);
  // never past this year, and never a year I keep closed
  assert.deepEqual(yearsToAsk({ from: '2025-01', until: '2027-12' }, new Set(), '2026'), ['2025', '2026']);
  assert.deepEqual(yearsToAsk({ from: '1990-01', until: '1992-12' }, new Set(), '2026', (y) => y === '1991'), ['1990', '1992']);
});

test('what I write about a year becomes a note, with nothing dropped', () => {
  assert.deepEqual(rememberedNote('  We moved to the fifth floor. '), { title: 'We moved to the fifth floor.', note: '' });
  assert.deepEqual(rememberedNote('We moved to the fifth floor. Grandma lived with us that winter and taught me to knit, badly.'), {
    title: 'We moved to the fifth floor.',
    note: 'Grandma lived with us that winter and taught me to knit, badly.',
  });
  const long = 'The summer at the lake with my cousins when it rained for three weeks and we built a whole city out of cardboard boxes';
  const kept = rememberedNote(long);
  assert.equal(kept.note, long);
  assert.ok(kept.title.length <= 60 && kept.title.endsWith('…'));
});

test("a chapter's page tells its years oldest first with my notes in order", () => {
  const homes: Home[] = [{ id: 'a', place: 'Prague', from: '1982-01', until: '2011-12' }];
  const notes = [note('1983-05', 'My parents divorced'), note('1983', 'A hard year'), note('1982', 'I was born in Prague')];
  const lived = buildLife(photos, notes, homes, towns, files);
  const book = storyBook(lived);
  const page = chapterPage(book.chapters[0], book.years, book.remembered);
  assert.deepEqual(page.map((y) => y.year), ['1982', '1983']);
  assert.deepEqual(page[1].notes.map((n) => n.title), ['A hard year', 'My parents divorced']);
  assert.equal(page[1].remembered, true);
});

test('a year or a month I handle with care, with my own line or none', () => {
  let mine: Mine = {};
  assert.equal(inCare(mine, '2023-03-14'), false);
  mine = withMine(mine, mineKey.care('2023'), 'The year Grandpa died.');
  assert.equal(inCare(mine, '2023'), true);
  assert.equal(inCare(mine, '2023-03'), true, 'a month of the year');
  assert.equal(inCare(mine, '2023-03-14'), true, 'a day of the year');
  assert.equal(inCare(mine, '2024-03-14'), false);
  assert.deepEqual(careOf(mine, '2023-03'), { time: '2023', line: 'The year Grandpa died.' });
  // a month of its own, marked without words: its own mark comes first
  mine = withMine(mine, mineKey.care('2023-03'), careValue('  '));
  assert.deepEqual(careOf(mine, '2023-03-02'), { time: '2023-03', line: '' });
  assert.deepEqual(careOf(mine, '2023-04-02'), { time: '2023', line: 'The year Grandpa died.' });
  // undone in the same place
  mine = withMine(mine, mineKey.care('2023'), null);
  assert.equal(inCare(mine, '2023-04-02'), false);
  assert.equal(inCare(mine, '2023-03-30'), true);
  assert.equal(careValue('The year Dad died. '), 'The year Dad died.');
});
test('a trip is in care when any of its days is, not only its first; a year I opened counts once', () => {
  const mine = withMine({}, mineKey.care('2021-08'), 'The summer in Lisbon.');
  // starts in July, outside care, and runs into August
  assert.deepEqual(careWithin(mine, '2021-07-28', '2021-08-03'), { time: '2021-08', line: 'The summer in Lisbon.', month: '2021-08' });
  assert.equal(careWithin(mine, '2021-07-01', '2021-07-31'), null);
  assert.equal(careWithin(mine, '2021-09-01', '2021-09-04'), null);
  // across a new year, into a year marked whole
  const year = withMine({}, mineKey.care('2022'), 'yes');
  assert.deepEqual(careWithin(year, '2021-12-29', '2022-01-02'), { time: '2022', line: '', month: '2022-01' });
  assert.equal(careWithin(year, '2021-12-01', '2021-12-31'), null);
  // years as the ends: a chapter from 2019 to 2025
  assert.equal(careWithin(mine, '2019', '2025')?.month, '2021-08');
  // on 2022's own page, opened: the year's mark is already passed, a month marked inside it is not
  assert.equal(careWithin(year, '2022-03-01', '2022-03-05', '2022'), null);
  const both = withMine(year, mineKey.care('2022-03'), 'yes');
  assert.equal(careWithin(both, '2022-03-01', '2022-03-05', '2022')?.month, '2022-03');
  assert.equal(careWithin({}, '2019', '2025'), null);
});

test("a trip's row: only its year in a list, as it is on the page of the care time I opened, and its page always asks", () => {
  const krakow = { start: '2019-10-11', end: '2019-10-14' };
  const month = withMine({}, mineKey.care('2019-10'), 'yes');
  assert.deepEqual(tripRow({}, krakow), { asks: false, hidden: false });
  assert.deepEqual(tripRow(month, krakow), { asks: true, hidden: true }); // the Trips list, the year's page
  assert.deepEqual(tripRow(month, krakow, careOf(month, '2019-10')?.time), { asks: true, hidden: false }); // October's own page
  // a trip that runs from September into that October stays closed on September's page, which asked me nothing
  assert.deepEqual(tripRow(month, { start: '2019-09-28', end: '2019-10-02' }, careOf(month, '2019-09')?.time), { asks: true, hidden: true });

  const year = withMine({}, mineKey.care('2021'), 'The year we lost him.');
  const lisbon = { start: '2021-08-13', end: '2021-08-16' };
  assert.deepEqual(tripRow(year, lisbon, careOf(year, '2021')?.time), { asks: true, hidden: false }); // the year's page, opened
  assert.deepEqual(tripRow(year, lisbon, careOf(year, '2021-08')?.time), { asks: true, hidden: false }); // a month of that year
  assert.deepEqual(tripRow(year, lisbon), { asks: true, hidden: true });
  // a month marked on its own inside that year stays closed on the year's page, and shows on its own
  const both = withMine(year, mineKey.care('2021-08'), 'yes');
  assert.deepEqual(tripRow(both, lisbon, careOf(both, '2021')?.time), { asks: true, hidden: true });
  assert.deepEqual(tripRow(both, lisbon, careOf(both, '2021-08')?.time), { asks: true, hidden: false });
});

test('who was there: three to five people of a chapter by first name, never someone I keep quiet', () => {
  const book = storyBook(life, '2026-12-13');
  const ranked = book.people.get(book.chapters[0].from) ?? [];
  assert.ok(ranked.length >= 3);
  assert.ok(ranked.every(([name]) => !name.endsWith(' (group)')), 'no group chats');
  const there = whoWasThere(ranked, {});
  assert.ok(there.length >= 3 && there.length <= 5, String(there.length));
  assert.equal(there[0].shown, there[0].name.split(' ')[0]);
  // someone I keep quiet is never shown; someone who died still is
  const quiet = withMine({}, mineKey.personQuiet(there[0].name), 'yes');
  assert.ok(!whoWasThere(ranked, quiet).some((p) => p.name === there[0].name));
  const gone = withMine({}, mineKey.personGone(there[0].name), 'March 2026');
  assert.equal(whoWasThere(ranked, gone)[0].name, there[0].name);
});

test('who was there: past three, only people I wrote with a tenth as much; the same first name shows whole names', () => {
  const ranked: [string, number][] = [['Leo Hart', 1000], ['Anna Berg', 400], ['Sofia Lind', 120], ['Anna Kim', 110], ['Grandpa', 20], ['Daniel Ross', 5]];
  assert.deepEqual(whoWasThere(ranked, {}).map((p) => p.shown), ['Leo', 'Anna Berg', 'Sofia', 'Anna Kim']);
  const sorted: [string, number][] = [['Leo Hart', 1000], ['Anna Berg', 400], ['Mom', 300], ['Grandpa', 150], ['Sofia Lind', 120], ['Daniel Ross', 110]];
  assert.deepEqual(whoWasThere(sorted, {}).map((p) => p.shown), ['Leo', 'Anna', 'Mom', 'Grandpa', 'Sofia']);
  assert.deepEqual(whoWasThere([], {}), []);
});
const yearOf = (key: string) => life.years.find((year) => year.year === key) as (typeof life.years)[number];

test("a year's lead worked out from its months says what the life's own line says", () => {
  for (const year of life.years) assert.equal(leadOf(year.months), yearLead(year), year.year);
});

test('a month in care feeds nothing on its year: not the lead, the trips, the home or who I talked with most', () => {
  const y2021 = yearOf('2021');
  assert.equal(openYear(y2021, {}), y2021, 'nothing marked: the same year');
  assert.match(yearLead(y2021), /Mostly in Berlin and Lisbon/);
  const mine = withMine({}, mineKey.care('2021-08'), 'The summer in Lisbon.');
  const open = openYear(y2021, mine, life.homes);
  assert.ok(!open.months.some((month) => month.month === '2021-08'));
  assert.ok(!yearLead(open).includes('Lisbon'), yearLead(open));
  assert.equal(open.trips, 0);
  assert.equal(open.home, 'Berlin');
  assert.ok(!yearLine(open, homeRuns(life.homes)).includes('Lisbon'));
  // three months of Leo marked: he is no longer who I talked with most that year
  const y2022 = yearOf('2022');
  assert.equal(mostTalked(y2022), 'Leo Hart');
  let spring: Mine = {};
  for (const m of ['01', '02', '03']) spring = withMine(spring, mineKey.care(`2022-${m}`), 'yes');
  assert.equal(mostTalked(openYear(y2022, spring)), 'Anna Berg');
  // the year's own mark, opened on its page, keeps its months
  const whole = withMine({}, mineKey.care('2021'), 'yes');
  assert.equal(openYear(y2021, whole).months.length, y2021.months.length);
});

test('a trip that runs into a month in care is left off its year, from the month it starts in', () => {
  const y2021 = yearOf('2021');
  const lisbon = y2021.months.find((month) => month.trips.length)?.trips[0];
  assert.ok(lisbon);
  const july = { ...y2021.months[6], trips: [{ ...lisbon, start: '2021-07-28', end: '2021-08-03', note: 'Coast with Leo' }] };
  const year = { ...y2021, months: y2021.months.map((month) => (month.month === '2021-07' ? july : month)) };
  const mine = withMine({}, mineKey.care('2021-08'), 'yes');
  const open = openYear(year, mine);
  assert.deepEqual(open.months.find((month) => month.month === '2021-07')?.trips, []);
  assert.ok(!yearLine(open).includes('Coast with Leo'));
  assert.ok(yearLine(year).includes('Coast with Leo'), 'unmarked, it is there');
});

test('a move in a month in care is not said on its year', () => {
  const runs = [
    { place: 'Brno', from: '2019-01', until: '2021-02' },
    { place: 'Berlin', from: '2021-03', until: '2025-08' },
  ];
  assert.deepEqual(movesIn('2021', runs).map((run) => run.place), ['Berlin']);
  assert.deepEqual(movesIn('2021', runs, (month) => inCare(withMine({}, mineKey.care('2021-03'), 'yes'), month)), []);
});

test('someone I keep quiet is not ranked on My story: not in the lead, a month, or first messages', () => {
  const y2021 = yearOf('2021');
  const mine = withMine({}, mineKey.personQuiet('Leo Hart'), 'yes');
  const open = openYear(y2021, mine);
  assert.ok(!yearLead(open).includes('Leo'), yearLead(open));
  assert.notEqual(mostTalked(open), 'Leo Hart');
  for (const month of open.months) assert.ok(!month.talk.some(([name]) => name === 'Leo Hart'), month.month);
  assert.ok(!openMonth(y2021.months[3], mine).talk.some(([name]) => name === 'Leo Hart'));
  const met = firstsByMonth(life.people, (name) => marked(mine, mineKey.personQuiet(name)));
  for (const names of met.values()) assert.ok(!names.includes('Leo Hart'));
  // my own note ("Met Leo") stays: those are my words; nothing the app ranks names him
  for (const month of open.months) assert.ok(!monthLine(month, 'Berlin', { top: mostTalked(open), met: met.get(month.month) }).includes('with Leo'), month.month);
  // someone who has died stays: they were there
  const gone = withMine({}, mineKey.personGone('Leo Hart'), 'March 2026');
  assert.equal(openYear(y2021, gone), y2021);
});

test('who was there is never counted from a time in care', () => {
  const book = storyBook(life, '2026-12-13');
  const [berlin] = book.chapters;
  assert.deepEqual(chapterThere(berlin, book, {}), whoWasThere(book.people.get(berlin.from) ?? [], {}));
  const leo = (ranked: [string, number][]) => ranked.find(([name]) => name === 'Leo Hart')?.[1] ?? 0;
  const in2021 = yearOf('2021').months.reduce((sum, month) => sum + (month.talk.find(([name]) => name === 'Leo Hart')?.[1] ?? 0), 0);
  assert.ok(in2021 > 0);
  const hidden = chapterPeople(life.years, book.ofYear, (month) => month.startsWith('2021')).get(berlin.from) ?? [];
  assert.equal(leo(hidden), leo(book.people.get(berlin.from) ?? []) - in2021);
  // someone I wrote with only in a year in care is not there
  const only = { ...yearOf('2021'), months: yearOf('2021').months.map((month, i) => (i ? month : { ...month, talk: [...month.talk, ['Pavel Novak', 5000] as [string, number]] })) };
  const years = life.years.map((year) => (year.year === '2021' ? only : year));
  const lived = { ...book, people: chapterPeople(years, book.ofYear), years: new Map(years.map((year) => [year.year, year])) };
  assert.equal(chapterThere(berlin, lived, {})[0].name, 'Pavel Novak');
  const mine = withMine({}, mineKey.care('2021'), 'yes');
  assert.ok(!chapterThere(berlin, lived, mine).some((person) => person.name === 'Pavel Novak'));
  assert.ok(!chapterThere(berlin, lived, withMine({}, mineKey.care('2021-01'), 'yes')).some((person) => person.name === 'Pavel Novak'));
});

test('a town seen only in a time in care is not named in the places list', () => {
  const months = new Map([['Lisbon', ['2021-08']], ['Porto', ['2021-08', '2022-07']], ['Prague', []]]);
  const towns = ['Lisbon', 'Porto', 'Prague', 'Vienna'];
  assert.deepEqual(townsOutOfCare(towns, months, {}), towns);
  assert.deepEqual(townsOutOfCare(towns, months, withMine({}, mineKey.care('2021-08'), 'yes')), ['Porto', 'Prague', 'Vienna']);
  assert.deepEqual(townsOutOfCare(towns, months, withMine({}, mineKey.care('2021'), 'yes')), ['Porto', 'Prague', 'Vienna']);
  // the made-up life: every town has its months, and marking all of a town's months takes it off the list
  for (const town of life.towns) assert.ok((life.townMonths.get(town) ?? []).length > 0, town);
  const town = life.towns[life.towns.length - 1];
  let mine = {};
  for (const month of life.townMonths.get(town) ?? []) mine = withMine(mine, mineKey.care(month), 'yes');
  assert.ok(!townsOutOfCare(life.towns, life.townMonths, mine).includes(town));
});

test('a trip in care gives the places list no count and no first date', () => {
  const runs = homeRuns(life.homes);
  const portugal = (trips: typeof life.trips) => countriesBeen({ trips, towns: life.towns }, runs, life.countryOf).find((c) => c.country === 'Portugal');
  assert.equal(countryLine(portugal(life.trips) as NonNullable<ReturnType<typeof portugal>>), '2 trips · first Aug 2021');
  const mine = withMine({}, mineKey.care('2021-08'), 'yes');
  assert.equal(tripsOutOfCare(life.trips, mine).length, life.trips.length - 1);
  assert.equal(countryLine(portugal(tripsOutOfCare(life.trips, mine)) as NonNullable<ReturnType<typeof portugal>>), '1 trip · first Jul 2022');
});

test('the marks hold: nothing of My story brings up someone I keep quiet or a time I handle with care, unless I ask', () => {
  // Mira's store: Grandpa has died, Leo is kept quiet, 2021 is a year in care, May 2023 (Istanbul) a month in care
  let mine: Mine = {};
  mine = withMine(mine, mineKey.personGone('Grandpa'), 'March 2026');
  mine = withMine(mine, mineKey.personQuiet('Leo Hart'), 'yes');
  mine = withMine(mine, mineKey.care('2021'), 'The year we lost the shop.');
  mine = withMine(mine, mineKey.care('2023-05'), 'yes');
  const quiet = (name: string) => marked(mine, mineKey.personQuiet(name));
  const runs = homeRuns(life.homes);
  const hidden = (month: string) => inCare(mine, month);
  const shows = (text: string, what: string) => assert.ok(!text.includes(what), `"${what}" in: ${text}`);

  // My story's year rows and year pages (2021 itself shows only my line and asks before it opens)
  for (const year of life.years) {
    if (year.year === '2021') continue;
    const open = openYear(year, mine, life.homes);
    assert.ok(!open.months.some((month) => hidden(month.month)), year.year);
    // my own notes may say "Moved in with Leo": those are my words; nothing the app ranks or counts names him
    for (const text of [yearLine(open, runs, hidden), yearLead(open), mostTalked(open)]) {
      shows(text, 'Leo Hart');
      shows(text, 'Istanbul');
      shows(text, 'Lisbon, Sintra');
    }
    const met = firstsByMonth(life.people, quiet);
    for (const month of open.months) {
      assert.ok(!month.talk.some(([name]) => name === 'Leo Hart'), month.month);
      for (const trip of month.trips) assert.equal(careWithin(mine, trip.start, trip.end), null, trip.start);
      const line = monthLine(month, life.homes.get(month.month), { top: mostTalked(open), met: met.get(month.month) });
      shows(line, 'Talked most with Leo');
      shows(line, 'First messages with Leo');
    }
  }
  // asked by name: opened from Leo's own page, the year with him is there
  assert.ok(personYear(yearOf('2022'), 'Leo Hart'));

  // chapters: who was there, never Leo, never counted from 2021 or May 2023; Grandpa stays, since he was there
  const book = storyBook(life, '2026-12-13');
  for (const chapter of book.chapters) {
    const there = chapterThere(chapter, book, mine);
    assert.ok(!there.some((person) => person.name === 'Leo Hart'));
    const counted = chapterPeople(life.years, book.ofYear, hidden).get(chapter.from) ?? [];
    assert.deepEqual(there, whoWasThere(counted, mine));
    assert.ok(!yearsToAsk(chapter, new Set(), '2026', (year) => careOf(mine, year) !== null).includes('2021'));
  }

  // trips: the ones in care are left out of counts and dates, named by year only on a step, and ask first
  const open = tripsOutOfCare(life.trips, mine);
  assert.deepEqual(life.trips.filter((trip) => !open.includes(trip)).map((trip) => trip.start), ['2021-08-13', '2023-05-19']);
  for (const trip of life.trips.filter((t) => !open.includes(t))) assert.match(tripStep(trip, true), /^A trip in \d{4}$/);
  const turkey = countriesBeen({ trips: open, towns: life.towns }, runs, life.countryOf).find((c) => c.country === 'Turkey');
  assert.ok(turkey);
  assert.equal(countryLine(turkey), '', 'no trip count, no first May 2023');
  const japan = tripPage(life, files, '2025-04-05', (id) => photos.find((p) => p.id === id), quiet);
  assert.ok(japan && !japan.people.includes('Leo Hart'));
});
