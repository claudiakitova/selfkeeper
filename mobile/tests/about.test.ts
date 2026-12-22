// About me, in my words (src/core/about.ts), with the made-up life (Mira, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import {
  aboutLines,
  bornYear,
  keptOwnWord,
  ownWordsShown,
  readOwnWords,
  dayInWords,
  draftAbout,
  firstEmpty,
  firstNames,
  hardDayPeople,
  hiddenKey,
  hiddenSlots,
  homeLine,
  mattersLine,
  recentWords,
  MOST_LINES,
  mineFirst,
  ownSlot,
  peopleLine,
  sinceWords,
  typed,
  withTyping,
  workLine,
} from '../src/core/about.ts';
import { buildLife } from '../src/core/life.ts';
import { askLife, FIXED, landing } from '../src/core/questions.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const TODAY = '2026-12-13';
const OWN_WORDS = [
  { day: '2023-05-02', text: 'We wanted a home with room for both our desks.' },
  { day: '2024-02-11', text: 'I want to make things, not just sell them.' },
];

test("Mira's lines are drafted from her homes, her chats, LinkedIn and her own words, each with its source", () => {
  const drafts = draftAbout({ life, work: files.work, ownWords: OWN_WORDS, mine: {}, today: TODAY });
  assert.deepEqual(
    aboutLines(drafts, {}).map((line) => [line.text, line.source]),
    [
      ['I live in Berlin.', 'from my homes, as of Aug 2025'],
      ['My people: Anna, Leo and Grandpa.', 'from my chats'],
      ['I work at Lumen Studio as a senior designer.', 'from LinkedIn'],
      ['What matters to me: I want to make things, not just sell them.', 'from my own words, 2024'],
    ],
  );
});

test('a home from this year has no "as of": it is what I know now', () => {
  assert.deepEqual(homeLine(new Map([['2026-10', 'Lisbon']]), TODAY), { text: 'I live in Lisbon.', source: 'from my homes' });
  assert.equal(homeLine(new Map(), TODAY), null);
  // a month after today (a wrong clock in a photo) is not where I live
  assert.equal(homeLine(new Map([['2030-01', 'Mars']]), TODAY), null);
});

test('a line the data cannot support is not drafted: nothing is guessed', () => {
  const photosOnly = buildLife([], [], [], towns, new FileLife());
  const drafts = draftAbout({ life: photosOnly, work: null, ownWords: [], mine: {}, today: TODAY });
  assert.deepEqual(drafts, {});
  assert.deepEqual(aboutLines(drafts, {}), []);
  assert.equal(firstEmpty(drafts, {}), 'home');
  assert.deepEqual(draftAbout({ life: null, work: null, ownWords: [], mine: {}, today: TODAY }), {});
  // only "We wanted..." is not what matters to me: the past, and not only mine
  assert.equal(mattersLine([{ day: '2024-01-02', text: 'We wanted a home with room for both our desks.' }]), null);
  assert.equal(mattersLine([{ day: '2024-01-02', text: 'Я хочу жить у моря' }])?.text, 'What matters to me: Я хочу жить у моря.');
  // an old sentence doesn't speak for me now: only the last few years of what I wrote, the newest first, with its year
  const old = { day: '2011-05-01', text: 'I want to be famous' };
  const newer = { day: '2024-09-02', text: 'I want to make things, not just sell them' };
  const latest = { day: '2025-03-01', text: 'We moved the desks again.' };
  assert.equal(mattersLine([old, latest]), null);
  assert.deepEqual(mattersLine([old, newer, latest]), { text: 'What matters to me: I want to make things, not just sell them.', source: 'from my own words, 2024' });
  assert.deepEqual(recentWords([old, newer, latest]).map((word) => word.day), ['2025-03-01', '2024-09-02']);
  assert.equal(mattersLine([{ day: '2023-09-02', text: 'I want to make things, not just sell them' }, latest]), null); // more than a year before
});

test('my people: the ones I chose first, else who I wrote with most last year; the quiet and the gone only off the hard-day page', () => {
  // Keep Anna out of Today (Dec 21, 2026): the app won't bring her up by itself, but Me is where I look, so she stays
  let mine: Mine = withMine({}, mineKey.personQuiet('Anna Berg'), 'yes');
  assert.equal(peopleLine(life, mine, TODAY)?.text, 'My people: Anna, Leo and Grandpa.');
  assert.equal(peopleLine(life, mine, TODAY, true)?.text, 'My people: Leo, Grandpa and Mom.');
  mine = withMine(mine, mineKey.personGone('Grandpa'), 'March 2026');
  // someone who died is still one of my people on Me; the hard-day page leaves them out
  assert.equal(peopleLine(life, mine, TODAY)?.text, 'My people: Anna, Leo and Grandpa.');
  assert.equal(peopleLine(life, mine, TODAY, true)?.text, 'My people: Leo, Mom and Sofia.');
  mine = withMine(withMine({}, mineKey.personClose('Leo Hart'), 'yes'), mineKey.personClose('Mom'), 'yes');
  assert.deepEqual(peopleLine(life, mine, TODAY), { text: 'My people: Leo and Mom.', source: 'from the people I chose', people: ['Leo Hart', 'Mom'] });
});

test('two people with one first name keep their whole names', () => {
  assert.deepEqual([...firstNames(['Anna Berg', 'Anna Kim', 'Leo Hart', 'Grandpa']).values()], ['Anna Berg', 'Anna Kim', 'Leo', 'Grandpa']);
});

test('what I do: the newest job, unless I left it', () => {
  const work = (lines: [string, string][]) => new Map(lines.map((line) => [line[0], [line]]));
  assert.equal(workLine(work([['2020-01', 'Started as UX Engineer at Kran']]))?.text, 'I work at Kran as a UX engineer.');
  assert.equal(workLine(work([['2020-01', 'Started as Engineer at Kran']]))?.text, 'I work at Kran as an engineer.');
  assert.equal(workLine(work([['2020-01', 'Started at Kran']]))?.text, 'I work at Kran.');
  assert.equal(workLine(work([['2020-01', 'Started at Kran'], ['2022-03', 'Left Kran']])), null);
  assert.equal(workLine(null), null);
});

test('a line I wrote is mine: no source, never rewritten; removing my words brings the draft back', () => {
  const drafts = draftAbout({ life, work: files.work, ownWords: OWN_WORDS, mine: {}, today: TODAY });
  let mine = withMine({}, mineKey.about('home'), 'I live in Berlin, near the park, with Leo and Pixel the cat.');
  const home = aboutLines(drafts, mine)[0];
  assert.deepEqual(home, { slot: 'home', text: 'I live in Berlin, near the park, with Leo and Pixel the cat.', source: null, mine: true });
  mine = withMine(mine, mineKey.about('home'), null);
  assert.equal(aboutLines(drafts, mine)[0].source, 'from my homes, as of Aug 2025');
});

test('a hidden line stays hidden, even with my words; it can be brought back', () => {
  const drafts = draftAbout({ life, work: files.work, ownWords: OWN_WORDS, mine: {}, today: TODAY });
  let mine = withMine({}, hiddenKey('work'), 'yes');
  assert.ok(!aboutLines(drafts, mine).some((line) => line.slot === 'work'));
  assert.deepEqual(hiddenSlots(mine), ['work']);
  mine = withMine(mine, hiddenKey('work'), null);
  assert.ok(aboutLines(drafts, mine).some((line) => line.slot === 'work'));
});

test("lines of my own that no data has come after the drafted ones, and there are never more than six", () => {
  const drafts = draftAbout({ life, work: files.work, ownWords: OWN_WORDS, mine: {}, today: TODAY });
  let mine: Mine = {};
  for (const id of ['a', 'b', 'c', 'd']) mine = withMine(mine, mineKey.about(ownSlot(id)), `Line ${id}`);
  const lines = aboutLines(drafts, mine);
  assert.equal(lines.length, MOST_LINES);
  assert.deepEqual(lines.slice(4).map((line) => [line.slot, line.text]), [['own-a', 'Line a'], ['own-b', 'Line b']]);
  // mine first on the hard-day page
  assert.deepEqual(mineFirst(lines).map((line) => line.slot), ['own-a', 'own-b', 'home', 'people', 'work', 'matters']);
});

test('the line under my name says when I was born only if I said it', () => {
  assert.equal(sinceWords('2019', null), 'My digital self, since 2019');
  assert.equal(sinceWords(null, null), 'My digital self');
  assert.equal(sinceWords('2019', '1990'), 'Born in 1990. My data starts in 2019.');
  assert.equal(bornYear({}, []), null);
  assert.equal(bornYear(withMine({}, mineKey.answer('born'), 'in 1990, in Brno'), []), '1990');
  assert.equal(bornYear({}, [{ date: '1985-04-02', title: 'I was born in Brno', note: '' }]), '1985');
  // someone else's birth is never mine, wherever the note sits, and the note's own date beats a year in its words
  const others = [
    { date: '2001-06-10', title: 'My brother was born', note: '' },
    { date: '2015-03-01', title: 'У меня родилась дочь', note: '' },
    { date: '1984-05-02', title: 'I was born in Brno', note: 'We moved away in 2001.' },
  ];
  assert.equal(bornYear({}, others), '1984');
  assert.equal(bornYear({}, others.slice(0, 2)), null);
  assert.equal(bornYear({}, [{ date: '', title: 'Born in Brno in 1984', note: '' }]), '1984');
  assert.equal(bornYear({}, [{ date: '2019', title: 'Я родилась в 1988 году', note: '' }]), '1988');
  assert.equal(bornYear({}, [{ date: '2019-03-01', title: 'Started at the bookshop', note: '' }]), null);
});

test('one reader of my birth year: the year field the question keeps after my words wins over a year in them', () => {
  // the question card keeps my words, then its year field: questions.ts landing
  const answer = landing(FIXED[0], 'Brno, where Mom lived from 1975', '1990', askLife(life), {}, TODAY).keep[0];
  assert.deepEqual(answer, [mineKey.answer('born'), 'Brno, where Mom lived from 1975, 1990']);
  assert.equal(bornYear(withMine({}, answer[0], answer[1]), []), '1990');
  assert.equal(bornYear(withMine({}, mineKey.answer('born'), 'Brno, 1990'), []), '1990');
  assert.equal(bornYear(withMine({}, mineKey.answer('born'), 'Brno'), []), null);
  // my answer beats a note
  assert.equal(bornYear(withMine({}, mineKey.answer('born'), 'Brno, 1990'), [{ date: '1984-05-02', title: 'I was born in Brno', note: '' }]), '1990');
});

test('today in words', () => {
  assert.equal(dayInWords('2026-12-13'), 'Sunday, December 13, 2026');
  assert.equal(dayInWords('1970-01-01'), 'Thursday, January 1, 1970');
  assert.equal(dayInWords('1969-12-31'), 'Wednesday, December 31, 1969');
});

test('my people on a hard day: chosen first, then who I said someone is, never the gone or the quiet', () => {
  let mine = withMine({}, mineKey.personIs('Leo Hart'), 'my partner. He is kind.');
  mine = withMine(mine, mineKey.personClose('Anna Berg'), 'yes');
  mine = withMine(mine, mineKey.personIs('Grandpa'), 'my grandfather');
  mine = withMine(mine, mineKey.personGone('Grandpa'), 'March 2026');
  assert.deepEqual(hardDayPeople(mine, ['Mom']), [
    { name: 'Anna Berg', shown: 'Anna', is: null },
    { name: 'Leo Hart', shown: 'Leo', is: 'my partner. He is kind.' },
  ]);
  assert.deepEqual(hardDayPeople({}, ['Anna Berg', 'Leo Hart']).map((p) => p.shown), ['Anna', 'Leo']);
});

test('saying who one person is never takes the others off the hard-day page', () => {
  const drafted = ['Anna Berg', 'Leo Hart', 'Grandpa'];
  const mine = withMine({}, mineKey.personIs('Grandpa'), "my mother's father");
  assert.deepEqual(hardDayPeople(mine, drafted).map((p) => p.shown), ['Anna', 'Leo', 'Grandpa']);
  assert.equal(hardDayPeople(mine, drafted)[2].is, "my mother's father");
  // someone I said who they are who isn't among the drafted ones comes after them
  const more = withMine(mine, mineKey.personIs('Sofia Lind'), 'my neighbor');
  assert.deepEqual(hardDayPeople(more, drafted).map((p) => p.shown), ['Anna', 'Leo', 'Grandpa', 'Sofia']);
});

test('my people I chose: the quiet and the gone stay on Me and leave the hard-day page', () => {
  let mine: Mine = {};
  for (const name of ['Anna Berg', 'Daniel Ross', 'Grandpa']) mine = withMine(mine, mineKey.personClose(name), 'yes');
  mine = withMine(mine, mineKey.personQuiet('Daniel Ross'), 'yes');
  mine = withMine(mine, mineKey.personGone('Grandpa'), 'March 2026');
  assert.equal(peopleLine(life, mine, TODAY)?.text, 'My people: Anna, Daniel and Grandpa.');
  const line = peopleLine(life, mine, TODAY, true);
  assert.equal(line?.text, 'My people: Anna.');
  assert.deepEqual(line?.people, ['Anna Berg']);
  assert.deepEqual(hardDayPeople(mine, line?.people ?? []).map((p) => p.name), line?.people);
  // with everyone I chose marked, the line says nothing rather than fall back to names from my chats
  mine = withMine(mine, mineKey.personQuiet('Anna Berg'), 'yes');
  assert.equal(peopleLine(life, mine, TODAY)?.text, 'My people: Anna, Daniel and Grandpa.');
  assert.equal(peopleLine(life, mine, TODAY, true), null);
});

test('what I type is kept until it is saved, and a key from my words is looked up safely', () => {
  let typing = withTyping({}, 'self:new', 'If I feel lost, I ask Leo.');
  assert.equal(typed(typing, 'self:new'), 'If I feel lost, I ask Leo.');
  typing = withTyping(typing, 'self:new', 'If I feel lost, I ask Leo.', 'If I feel lost, I ask Leo.');
  assert.equal(typed(typing, 'self:new'), null);
  assert.equal(typed({}, 'constructor'), null);
});

test('typing for a new note to myself and for changing another are kept apart', () => {
  let typing = withTyping({}, 'new', 'If I feel lost, I ask Leo.');
  typing = withTyping(typing, 'n1', 'Pixel needs food at 8.', 'Pixel needs food at seven.');
  assert.equal(typed(typing, 'new'), 'If I feel lost, I ask Leo.');
  assert.equal(typed(typing, 'n1'), 'Pixel needs food at 8.');
  typing = withTyping(typing, 'new', '   ');
  assert.equal(typed(typing, 'new'), null);
  assert.equal(typed(typing, 'n1'), 'Pixel needs food at 8.');
});

test('my own sentences keep their day; one from a time in care is not drafted as what matters to me', () => {
  const kept = OWN_WORDS.map(keptOwnWord);
  assert.deepEqual(readOwnWords(kept), OWN_WORDS);
  // kept before days were: left out, since a time in care can't be told
  assert.deepEqual(readOwnWords(['I want to make things, not just sell them.']), []);
  assert.deepEqual(readOwnWords(['2021\tI want a garden.', '2021-07\tI love Brno.']), [
    { day: '2021', text: 'I want a garden.' },
    { day: '2021-07', text: 'I love Brno.' },
  ]);
  const care = withMine({}, mineKey.care('2024'), 'yes');
  assert.deepEqual(ownWordsShown(OWN_WORDS, care), [OWN_WORDS[0]]);
  assert.deepEqual(ownWordsShown(OWN_WORDS, withMine({}, mineKey.care('2024-02'), 'yes')), [OWN_WORDS[0]]);
  // a sentence of mine that names someone I keep out of Today doesn't show by itself, on Me or in Something good
  const named = [{ day: '2024-01-03', text: 'I love long walks in Brno with Daniel.' }, { day: '2024-01-04', text: 'I love long walks.' }];
  assert.deepEqual(ownWordsShown(named, withMine({}, mineKey.personQuiet('Daniel Ross'), 'yes')), [named[1]]);
  assert.deepEqual(ownWordsShown(named, {}), named);
  assert.equal(draftAbout({ life, work: files.work, ownWords: OWN_WORDS, mine: care, today: TODAY }).matters, undefined);
  assert.ok(draftAbout({ life, work: files.work, ownWords: OWN_WORDS, mine: {}, today: TODAY }).matters);
});

test('my name, typed on Me and left before Save, is kept until I save it', () => {
  let typing = withTyping({}, 'name', 'Mira Nov');
  assert.equal(typed(typing, 'name'), 'Mira Nov');
  // saved: nothing left over to bring back
  typing = withTyping(typing, 'name', 'Mira Novak', 'Mira Novak');
  assert.equal(typed(typing, 'name'), null);
});
