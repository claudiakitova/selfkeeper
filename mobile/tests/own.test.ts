// What I typed on the phone in My story (src/core/own.ts, when.ts): my line about a day makes its month and its year, a
// plan makes neither, a year with only my birth is no chapter, and a show or a book I said when is there as mine.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { chapterPage, openYear, storyBook } from '../src/core/chapters.ts';
import { buildLife, homeRuns, type Home, type Note } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { ownWords, storyOf } from '../src/core/own.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, mergeSnapshot } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { chapterLine, chapterTitle, monthLine, ownSaid, ownWhen, yearLine } from '../src/core/story.ts';
import { tripPage } from '../src/core/trip.ts';
import { saidItems, undatedItems, undatedLine } from '../src/core/undated.ts';
import { keptWhen, readWhen, saidWhen, whenForm, whenFormOf, whenFormText, whenSaid } from '../src/core/when.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const TODAY = '2026-12-22';
const note = (date: string, title: string): Note => ({ id: `${date}:${title}`, date, title, note: '' });

function told({ mine = {}, notes = [], homes = [], from = files, pictures = photos, today = TODAY }: { mine?: Mine; notes?: Note[]; homes?: Home[]; from?: FileLife; pictures?: typeof photos; today?: string } = {}) {
  const life = buildLife(pictures, notes, homes, towns, from);
  const story = storyOf(life, mine, ownWords(mine, from), homes, today);
  return { ...story, raw: life, book: storyBook(story.life, today, story.born?.year) };
}
const titles = (story: ReturnType<typeof told>) => story.book.chapters.map((c) => chapterTitle(c, story.book.chapters.length === 1));

test("with nothing typed, Mira's story is her life, the same years and months", () => {
  const { life, raw, born } = told();
  assert.equal(born, null);
  assert.deepEqual([...life.months.keys()], [...raw.months.keys()]);
  life.years.forEach((year, i) => assert.equal(year, raw.years[i], 'the same object'));
  assert.deepEqual([...life.homes], [...raw.homes]);
});

test('a day with only my line makes its year and month, in my words, and stays in the chapter of my last home', () => {
  const mine = withMine({}, mineKey.day(TODAY), 'Soup with Anna, snow all day');
  const story = told({ mine });
  const y2026 = story.life.years.find((year) => year.year === '2026');
  assert.ok(y2026);
  assert.equal(yearLine(y2026), 'Soup with Anna, snow all day');
  const december = story.life.months.get('2026-12');
  assert.equal(monthLine(december!), 'Soup with Anna, snow all day');
  assert.deepEqual(december!.own?.map(ownWhen), ['Dec 22, 2026']);
  assert.equal([...story.life.months.keys()].pop(), '2026-12', 'months stay in order');
  assert.deepEqual(titles(story), ['Berlin'], 'not "Home not known, 2026"');
  assert.equal(chapterLine(story.book.chapters[0]), 'Jan 2019 to Aug 2025, where my data ends · almost 7 years', 'and no claim about 2026');
  assert.ok(!story.raw.months.has('2026-12'), 'the life itself is left alone');
});

test('a line about a past day is with that day, in its month, its year and its trip', () => {
  const mine = withMine(withMine({}, mineKey.day('2021-08-15'), 'Swam before breakfast'), mineKey.day('2015-02-01'), 'First snow');
  const story = told({ mine });
  assert.ok(story.life.months.get('2021-08')?.own?.length);
  assert.equal(story.life.years[0].year, '2015');
  assert.deepEqual(titles(story), ['Home not known', 'Berlin'], 'a year long before any home');
  const page = tripPage(story.life, files, story.life.trips.find((trip) => trip.start === '2021-08-13')!.start, () => undefined);
  assert.ok(page?.wrote.some((one) => one.from === 'my line that day' && one.text === 'Swam before breakfast'));
  // a month I handle with care keeps my line closed too
  const open = openYear(story.life.years.find((year) => year.year === '2021')!, withMine(mine, mineKey.care('2021-08'), 'yes'), story.life.homes);
  assert.ok(!open.months.some((month) => month.own?.length));
});

test('a plan makes no month, no year and no chapter; its note still opens', () => {
  const story = told({ notes: [note('2027-06-01', 'Wedding'), note('2099', 'Far away'), note('2026-12-30', 'Train to Mom')] });
  assert.equal(story.life.years[story.life.years.length - 1].year, '2025');
  assert.deepEqual(titles(story), ['Berlin']);
  assert.ok(story.raw.months.has('2027-06'));
  // when its day has come it is there
  assert.equal(told({ notes: [note('2026-12-30', 'Train to Mom')], today: '2026-12-30' }).life.years.pop()?.year, '2026');
});

test('a year with only my birth is no chapter: the story says it at its start', () => {
  const answered = withMine({}, mineKey.answer('born'), 'Brno, 1990');
  const story = told({ mine: answered, notes: [note('1990', 'Born in Brno')] });
  assert.deepEqual(titles(story), ['Berlin']);
  assert.equal(story.life.years[0].year, '2019');
  assert.deepEqual(story.born, { year: '1990', title: 'I was born', line: 'Brno, 1990', path: '/year/1990' });
  // Brno added as a home for that one year changes nothing
  const oneYear: Home[] = [{ id: 'h', place: 'Brno', from: '1990', until: '1990' }];
  assert.deepEqual(titles(told({ mine: answered, notes: [note('1990', 'Born in Brno')], homes: oneYear })), ['Berlin']);
  // only my note, no answer
  assert.deepEqual(told({ notes: [note('1990-03-02', 'I was born in Brno')] }).born, { year: '1990', title: 'I was born in Brno', line: 'Mar 2, 1990', path: '/year/1990' });
  // an answer without a year is said, and opens the question
  assert.equal(told({ mine: withMine({}, mineKey.answer('born'), 'Новосибирск') }).born?.path, '/question');
  // someone else's birth is not mine
  assert.equal(told({ notes: [note('2015', 'My brother was born')] }).born, null);
  // more than the birth: the year is a year
  assert.equal(told({ mine: answered, notes: [note('1990', 'Born in Brno'), note('1990', 'We moved in with Grandma')] }).life.years[0].year, '1990');
});

test('a family note from before I was born has a chapter named for it', () => {
  const story = told({ mine: withMine({}, mineKey.answer('born'), 'Brno, 1990'), notes: [note('1874', 'Great-grandfather was born'), note('1985', 'My parents married')] });
  assert.deepEqual(titles(story), ['Before I was born', 'Berlin']);
  assert.equal(chapterLine(story.book.chapters[0]), '1874 to 1985');
  assert.deepEqual(titles(told({ notes: [note('1874', 'Great-grandfather was born'), note('1985', 'My parents married')] })), ['Before I was born', 'Home not known', 'Berlin']);
});

test('where I lived ends today: a home I still live in goes on, one from 2030 is not there', () => {
  const still: Home[] = [{ id: 'a', place: 'Berlin', from: '2019', until: '' }];
  const story = told({ homes: still, mine: withMine({}, mineKey.day(TODAY), 'Soup') });
  assert.deepEqual(homeRuns(story.life.homes), [{ place: 'Berlin', from: '2019-01', until: '2026-12' }]);
  assert.equal(story.book.chapters[0].now, true);
  assert.equal(story.book.chapters[0].asOf, '');
  const later = told({ homes: [{ id: 'b', place: 'Tokyo', from: '2030', until: '' }] });
  assert.ok(![...later.life.homes.values()].includes('Tokyo'));
  assert.deepEqual(titles(later), ['Berlin']);
});

const undated = () => {
  const out = new FileLife();
  mergeSnapshot(out, { lifekeeper: 'snapshot', version: 1, undated_shows: [['Friends', 236], ['Lost', 121]], undated_books: [['Momo', 'Michael Ende'], ['1984', 'George Orwell']] } as never);
  return out;
};

test('what I said about when is read back as it was kept', () => {
  for (const kept of ['2010', '2010-05', '2010-05-14', '2010/2012', '2010-05|college, with my roommate', '2010/2012|a|b'])
    assert.equal(keptWhen(readWhen(kept)!), kept);
  for (const wrong of ['', 'soon', '20', '2010-13', '2010-05/2012', '|words']) assert.equal(readWhen(wrong), null, wrong);
  assert.equal(whenSaid(readWhen('2010/2012')!), 'around 2010 to 2012');
  assert.equal(whenSaid(readWhen('2010-05')!), 'May 2010');
  const form = whenForm(readWhen('2010-05|college'));
  assert.deepEqual(form, { from: '2010', until: '', month: '5', line: 'college' });
  assert.deepEqual(whenFormOf(whenFormText(form)), form);
  assert.equal(whenFormText(whenForm(null)), '');
});

test('a year is enough; a year to come, or two years the wrong way round, is refused in a sentence', () => {
  const say = (part: object) => {
    const out = saidWhen({ ...whenForm(null), ...part }, TODAY);
    return 'when' in out ? keptWhen(out.when) : out.problem;
  };
  assert.equal(say({ from: '2010' }), '2010');
  assert.equal(say({ from: '2010', month: '5', line: ' college ' }), '2010-05|college');
  assert.equal(say({ from: '2010', until: '2012' }), '2010/2012');
  assert.equal(say({ from: '2010', until: '2010' }), '2010');
  assert.equal(say({ from: '2030' }), 'That year hasn’t come yet. Check the year.');
  assert.equal(say({ from: '201' }), 'Write the year with four digits, like 2010.');
  assert.equal(say({ from: '2012', until: '2010' }), 'The second year is before the first. Check the years.');
  assert.match(say({ from: '1812' }), /before 1900/);
});

test('once I say when, a title leaves the list, the count goes down, and its year has it as mine', () => {
  const from = undated();
  assert.equal(undatedLine(from, {}), '2 shows and 2 books');
  let mine = withMine({}, mineKey.when('book', 'Momo'), '2010/2012|college, with my roommate');
  mine = withMine(mine, mineKey.when('show', 'Lost'), '2009-03');
  assert.equal(undatedLine(from, mine), '1 show and 1 book');
  assert.deepEqual(undatedItems(from, mine).map((item) => item.title), ['Friends', '1984']);
  assert.deepEqual(saidItems(from, mine).map((one) => one.item.title), ['Lost', 'Momo']);
  assert.equal(undatedItems(from).length, 4, 'without my words, all of them');

  // a life with nothing but these becomes a story
  const story = told({ mine, from, pictures: [] });
  assert.deepEqual(story.life.years.map((year) => [year.year, yearLine(year)]), [['2009', 'Watched Lost'], ['2010', 'Read Momo']]);
  assert.equal(monthLine(story.life.months.get('2009-03')!), 'Watched Lost');
  const one = told({ mine: withMine({}, mineKey.when('show', 'Lost'), '2010'), from });
  assert.deepEqual(one.book.chapters.map(chapterLine).slice(0, 1), ['2010'], 'one show is not a year of my life told');
  const page = chapterPage(story.book.chapters[0], story.book.years, story.book.remembered);
  assert.deepEqual(page.map((year) => [year.remembered, year.own.map((own) => `${ownSaid(own)}, ${ownWhen(own)}`)]), [
    [true, ['Watched Lost, Mar 2009']],
    [true, ['Read Momo, around 2010 to 2012 · college, with my roommate']],
  ]);
  // taken back, it is undated again
  const back = withMine(mine, mineKey.when('book', 'Momo'), null);
  assert.equal(undatedLine(from, back), '1 show and 2 books');
  // a title a file has a date for by now is not here, whatever I said before
  assert.deepEqual(saidItems(new FileLife(), mine), []);
});

test('ten years of a line a day stay quick', () => {
  let mine: Mine = {};
  for (let year = 2016; year <= 2025; year++) for (let m = 1; m <= 12; m++) for (let d = 1; d <= 28; d++) mine[mineKey.day(`${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)] = 'A line';
  mine = { ...mine };
  const life = buildLife(photos, [], [], towns, files);
  const at = performance.now();
  storyOf(life, mine, ownWords(mine, files), [], TODAY);
  assert.ok(performance.now() - at < 150);
});

test("a year's place and trips are the same words on the computer's page (demo/life.html)", () => {
  const page = read('../../demo/life.html').toString();
  const lines = new Map([...page.matchAll(/<section id='y(\d{4})'><h2>\d{4}<\/h2><p class=year>([^<]*)/g)].map((m) => [m[1], m[2]]));
  const life = buildLife(photos, [], [], towns, files);
  assert.ok(life.years.length >= 7);
  for (const year of life.years) {
    const where = year.line.split(' Talked most')[0];
    assert.ok(where.startsWith('At home in '), where);
    assert.ok(lines.get(year.year)?.startsWith(where), `${year.year}: ${where} | ${lines.get(year.year)}`);
  }
});
