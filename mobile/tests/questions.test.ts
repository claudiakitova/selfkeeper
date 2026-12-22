// One question a day (src/core/questions.ts): what my phone never saw, and the gaps in my own life.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { bornYear } from '../src/core/about.ts';
import { buildLife, homeRuns } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import {
  anotherQuestion, askKey, askLife, cardToday, dataEnd, finished, doneToday, doneWith, FIXED, questionById, gapQuestions, homeSpan, landing, LATER_DAYS, NO_LIFE, pickQuestion, putOff, SETTLED,
  titled, typedYear, typingFor, undoPutOff, withAnswerTyping, withoutAnswerTyping, type AskLife, type Question,
} from '../src/core/questions.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { chapters, chapterTitle } from '../src/core/story.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const mira = askLife(buildLife(photos, [], [], towns, files));
const TODAY = '2026-12-13';

const keepAll = (mine: Mine, pairs: [string, string][]) => pairs.reduce((m, [k, v]) => withMine(m, k, v), mine);
const answer = (mine: Mine, q: Question, words: string, year = '', a: AskLife = NO_LIFE, today = TODAY) => keepAll(mine, landing(q, words, year, a, mine, today).keep);
const fixed = (id: string) => FIXED.find((q) => q.id === id) as Question;

test('a new life is asked first where I was born, then where I grew up, then about my people', () => {
  let mine: Mine = {};
  assert.equal(pickQuestion(NO_LIFE, mine, TODAY)?.id, 'born');
  mine = answer(mine, fixed('born'), 'Brno', '1982');
  assert.equal(pickQuestion(NO_LIFE, mine, '2026-12-14')?.id, 'grew-up');
  mine = answer(mine, fixed('grew-up'), 'Brno');
  assert.equal(pickQuestion(NO_LIFE, mine, '2026-12-15')?.id, 'parents');
  // with people in my chats, the third is who the one I wrote to most is to me: it shows on their page at once
  const withPeople: AskLife = { ...NO_LIFE, people: [{ name: 'Anna Berg', messages: 1240 }] };
  assert.equal(pickQuestion(withPeople, mine, '2026-12-15')?.words, 'Who is Anna Berg to me?');
});

test('the same question all day, and never a queue: once I deal with today’s, the card stays done until tomorrow', () => {
  const day = (d: string, m: Mine = {}) => pickQuestion(mira, m, d)?.id;
  assert.equal(day(TODAY), day(TODAY));
  let mine: Mine = {};
  mine = answer(mine, fixed('born'), 'Brno', '1990', mira);
  assert.deepEqual(doneToday(mira, mine, TODAY), { question: fixed('born'), outcome: 'answered', words: 'Brno, 1990' });
  assert.equal(doneToday(mira, mine, '2026-12-14'), null);
  assert.notEqual(day('2026-12-14', mine), 'born');
});

test('"Not today" brings it back after a week; "I’d rather not say" never; either can be taken back', () => {
  const born = fixed('born');
  let mine = keepAll({}, putOff(born, TODAY, false));
  assert.equal(doneToday(NO_LIFE, mine, TODAY)?.outcome, 'later');
  assert.notEqual(pickQuestion(NO_LIFE, mine, '2026-12-14')?.id, 'born');
  const back = new Date(Date.UTC(2026, 11, 13 + LATER_DAYS)).toISOString().slice(0, 10);
  assert.equal(pickQuestion(NO_LIFE, mine, back)?.id, 'born');
  mine = keepAll({}, putOff(born, TODAY, true));
  assert.equal(doneToday(NO_LIFE, mine, TODAY)?.outcome, 'never');
  assert.notEqual(pickQuestion(NO_LIFE, mine, '2030-01-01')?.id, 'born');
  for (const key of undoPutOff(born)) mine = withMine(mine, key, null);
  assert.equal(pickQuestion(NO_LIFE, mine, TODAY)?.id, 'born');
});

test('nothing answered or refused is asked again, and in time the questions run out', () => {
  let mine: Mine = {};
  const seen = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const day = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    const q = pickQuestion(mira, mine, day);
    if (!q) break;
    assert.ok(!seen.has(q.id), `${q.id} came back`);
    seen.add(q.id);
    mine = i % 5 === 4 ? keepAll(mine, putOff(q, day, true)) : answer(mine, q, 'something', q.askYear ? '1990' : '', mira, day);
  }
  assert.equal(pickQuestion(mira, mine, '2028-01-01'), null);
  assert.ok(seen.has('person:Grandpa') && seen.has('trip:2021-08-13') && seen.has('grandparents'));
});

test('with data, gap questions are mixed in with the fixed ones', () => {
  let mine: Mine = {};
  for (const id of ['born', 'grew-up']) mine = answer(mine, fixed(id), 'Brno', '1990', mira);
  mine = answer(mine, gapQuestions(mira, mine)[0], 'my best friend', '', mira);
  const kinds = new Set<string>();
  for (let i = 0; i < 8; i++) kinds.add(pickQuestion(mira, mine, new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10))?.kind ?? '');
  assert.ok(kinds.has('fixed') && kinds.has('person') && kinds.has('trip'), [...kinds].join());
});

test('gaps: a year with nothing or only a line, years with no home, someone I wrote to a lot, a trip with no note', () => {
  const a: AskLife = {
    years: [
      { year: '2011', notes: 0, items: 300 },
      { year: '2013', notes: 0, items: 4 },
      { year: '2014', notes: 2, items: 500 },
    ],
    noHome: [{ from: '2011', until: '2013' }],
    runs: [{ place: 'Berlin', from: '2014-01', until: '2014-12' }],
    people: [{ name: 'Grandpa', messages: 821 }, { name: 'Dentist', messages: 5 }],
    trips: [{ start: '2014-08-13', end: '2014-08-20', place: 'Lisbon', noted: false, photos: 22 }, { start: '2014-09-01', end: '2014-09-03', place: 'Porto', noted: true, photos: 9 }],
  };
  const words = gapQuestions(a, {}).map((q) => q.words);
  assert.deepEqual(words, [
    'Where did I live from 2011 to 2013?',
    'What do I remember about 2012?', // nothing in it
    'What do I remember about 2013?', // only a line
    'What was 2011 like?', // full, but nothing in my own words
    'Who is Grandpa to me?',
    'What do I remember of Lisbon in 2014?',
  ]);
  // knowing when I was born, the years before my data are asked about too, from when I could remember
  const born = withMine({}, mineKey.answer('born'), 'Brno, 1990');
  const before = gapQuestions(a, born);
  assert.equal(before[0].words, 'Where did I live from 1990 to 2010?');
  assert.ok(before.some((q) => q.words === 'What do I remember about 1996?'));
  assert.ok(!before.some((q) => q.words === 'What do I remember about 1995?'));
});

test('never about a year or month I keep with care, nor someone I keep quiet; someone gone only gently, and later', () => {
  const a: AskLife = {
    years: [{ year: '2019', notes: 0, items: 2 }, { year: '2020', notes: 0, items: 2 }, { year: '2021', notes: 0, items: 2 }],
    noHome: [{ from: '2019', until: '2020' }],
    runs: [],
    people: [{ name: 'Grandpa', messages: 821 }, { name: 'Daniel Ross', messages: 181 }],
    trips: [{ start: '2021-08-13', end: '2021-08-20', place: 'Lisbon', noted: false, photos: 22 }],
  };
  let mine: Mine = { [mineKey.care('2019')]: 'yes', [mineKey.care('2021-03')]: 'the hospital' };
  mine = withMine(mine, mineKey.personQuiet('Daniel Ross'), 'yes');
  mine = withMine(mine, mineKey.personGone('Grandpa'), 'March 2026');
  const ids = gapQuestions(a, mine).map((q) => q.id);
  // 2019, 2021 and its trip, Daniel: all out; of the span 2019 to 2020 only the year outside care is asked
  assert.deepEqual(ids, ['home:2020-2020', 'year:2020', 'person:Grandpa']);
  const grandpa = gapQuestions(a, mine).find((q) => q.id === 'person:Grandpa');
  assert.equal(grandpa?.words, 'Who was Grandpa to me?');
  // a new life isn't met with loss: the gentle question waits until I've answered a few
  for (let d = 0; d < 30; d++) {
    const day = `2027-01-${String(d + 1).padStart(2, '0')}`;
    assert.notEqual(pickQuestion(a, mine, day)?.id, 'person:Grandpa');
    assert.notEqual(pickQuestion(a, mine, day)?.id, 'miss');
  }
  let settled = mine;
  for (const q of FIXED.filter((x) => !x.heavy).slice(0, SETTLED)) settled = answer(settled, q, 'yes');
  // the card never asks about him by itself, on any day of the year, his birthday and the first questions included
  for (const m of [mine, settled]) {
    for (let d = 0; d < 366; d++) {
      const day = new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10);
      assert.notEqual(pickQuestion(a, m, day)?.id, 'person:Grandpa', day);
    }
  }
  const withPeople: AskLife = { ...NO_LIFE, people: [{ name: 'Grandpa', messages: 821 }] };
  assert.equal(pickQuestion(withPeople, mine, TODAY)?.id, 'born');
  assert.equal(pickQuestion(withPeople, answer(answer(mine, fixed('born'), 'Brno'), fixed('grew-up'), 'Brno'), TODAY)?.id, 'parents');
  // when I open the question page and ask for another, it may come, gently worded
  const asked: string[] = [];
  for (let q = anotherQuestion(a, settled, TODAY, []); q; q = anotherQuestion(a, settled, TODAY, asked)) asked.push(q.id);
  assert.ok(asked.includes('person:Grandpa') && !asked.includes('person:Daniel Ross'));
  const early: string[] = [];
  for (let q = anotherQuestion(a, mine, TODAY, []); q; q = anotherQuestion(a, mine, TODAY, early)) early.push(q.id);
  assert.ok(early.length > 3 && !early.includes('person:Grandpa')); // not before I've answered a few, even there
  // answered there, Me's card shows nothing today rather than him; the page shows it in the past tense
  const there = answer(settled, grandpa as Question, 'my grandfather, who taught me to fish', '', a);
  assert.equal(cardToday(a, there, TODAY), null);
  assert.equal(doneWith('person:Grandpa', a, there, TODAY)?.question.words, 'Who was Grandpa to me?');
  assert.equal(questionById('person:Grandpa', a, there)?.words, 'Who was Grandpa to me?');
  assert.ok(cardToday(a, there, '2026-12-14') !== null);
});

test('years with no home known, with a year in care in the middle, are asked as the parts on either side', () => {
  const a: AskLife = { ...NO_LIFE, years: [{ year: '1984', notes: 1, items: 0 }, { year: '2025', notes: 1, items: 0 }], noHome: [{ from: '1984', until: '2025' }] };
  const homes = (mine: Mine) => gapQuestions(a, mine).filter((q) => q.kind === 'home').map((q) => q.words);
  assert.deepEqual(homes({}), ['Where did I live from 1984 to 2025?']);
  assert.deepEqual(homes({ [mineKey.care('2021')]: 'yes' }), ['Where did I live from 1984 to 2020?', 'Where did I live from 2022 to 2025?']);
  // a month in care keeps its year out; the first and the last year in care leave only the middle
  assert.deepEqual(homes({ [mineKey.care('2001-05')]: 'yes', [mineKey.care('1984')]: 'yes', [mineKey.care('2025')]: 'yes' }), [
    'Where did I live from 2002 to 2024?',
    'Where did I live from 1985 to 2000?',
  ]);
  // a trip that starts before a year in care and runs into it is not asked about
  const trip: AskLife = { ...NO_LIFE, trips: [{ start: '2020-12-28', end: '2021-01-04', place: 'Brno', noted: false, photos: 30 }] };
  assert.equal(gapQuestions(trip, {}).length, 1);
  assert.equal(gapQuestions(trip, { [mineKey.care('2021-01')]: 'yes' }).length, 0);
});

test('the year I was born is read the way Me reads it: my answer, else a note whose title says I was born', () => {
  const a = (notes: { date: string; title: string; note: string }[]): AskLife => ({ ...NO_LIFE, years: [{ year: '2011', notes: 0, items: 300 }], notes });
  const asked = (x: AskLife, mine: Mine = {}) => gapQuestions(x, mine, TODAY).map((q) => q.words);
  const mine = a([{ date: '1984-04-02', title: 'I was born in Brno', note: 'We moved away in 2001' }]);
  assert.equal(bornYear({}, mine.notes ?? []), '1984');
  assert.equal(asked(mine)[0], 'Where did I live from 1984 to 2010?');
  assert.ok(asked(mine).includes('What do I remember about 1990?') && !asked(mine).includes('What do I remember about 1989?'));
  assert.equal(landing(fixed('grew-up'), 'Brno', '', mine, {}, TODAY).home?.from, '1984');
  // someone else's birth tells nothing about mine
  const brother = a([{ date: '1987-06-01', title: 'My brother was born', note: '' }]);
  assert.equal(asked(brother)[0], 'What was 2011 like?');
  // my answer comes first, as on Me
  const answered = withMine({}, mineKey.answer('born'), 'Brno, 1982');
  assert.equal(asked(mine, answered)[0], 'Where did I live from 1982 to 2010?');
  assert.equal(bornYear(answered, mine.notes ?? []), '1982');
});

test('never about this year, nor a year my data hasn’t finished', () => {
  const years = (a: AskLife, today = TODAY) => gapQuestions(a, {}, today).filter((q) => q.kind === 'year').map((q) => q.year);
  // data up to today: 2026 is not over, so "What was 2026 like?" is not asked in December 2026
  const now: AskLife = { ...NO_LIFE, years: [{ year: '2025', notes: 0, items: 400 }, { year: '2026', notes: 0, items: 400 }], months: ['2025-01', '2026-12'] };
  assert.deepEqual(years(now), ['2025']);
  // Mira's data ends in August 2025: 2025 isn't finished in it, on any day
  assert.equal(dataEnd(mira, TODAY), '2025-08');
  assert.ok(!finished('2025', dataEnd(mira, TODAY), TODAY) && finished('2024', dataEnd(mira, TODAY), TODAY));
  for (let d = 0; d < 60; d++) assert.ok(!gapQuestions(mira, {}, new Date(Date.UTC(2026, 10, 1 + d)).toISOString().slice(0, 10)).some((q) => q.year === '2025' || q.year === '2026'));
  // ending in December, the year is whole; a plan dated next year is not where my data ends
  assert.deepEqual(years({ ...now, months: ['2025-01', '2025-12'] }, '2026-03-01'), ['2025']);
  assert.deepEqual(years({ ...now, months: ['2025-01', '2025-08', '2027-02'] }, '2026-03-01'), []);
  // the card itself, every day of December 2026
  for (let d = 1; d <= 31; d++) assert.notEqual(pickQuestion(now, {}, `2026-12-${String(d).padStart(2, '0')}`)?.id, 'year:2026');
});

test('where I was born starts My story, and is offered as a home with one tap', () => {
  const a: AskLife = { ...NO_LIFE, years: [{ year: '2011', notes: 0, items: 300 }], runs: [{ place: 'Prague', from: '2011-01', until: '2025-08' }] };
  const born = landing(fixed('born'), 'Brno', '1982', a, {}, TODAY);
  assert.deepEqual(born.keep, [[mineKey.answer('born'), 'Brno, 1982'], [askKey.on('born'), TODAY]]);
  assert.deepEqual(born.note, { date: '1982', title: 'Born in Brno', note: '' });
  assert.equal(born.said, 'Kept. My story now starts in 1982.');
  assert.equal(born.home?.ask, 'Add Brno as my home in 1982?');
  assert.equal(born.home?.said, 'My story now starts in 1982, in Brno.');
  assert.deepEqual(born.open, { title: 'Open 1982', path: '/year/1982' });
  // where I grew up then runs from the year I was born to the year before my photos
  const mine = keepAll({}, born.keep);
  const grew = landing(fixed('grew-up'), 'Brno', '', a, mine, TODAY);
  assert.equal(grew.home?.ask, 'Add Brno as my home from 1982 to 2010?');
  assert.equal(grew.home?.until, '2010');
  // a year typed wrong is no year: the answer is kept, nothing is dated
  const noYear = landing(fixed('born'), 'Brno', '82', a, {}, TODAY);
  assert.equal(noYear.note, null);
  assert.equal(noYear.keep[0][1], 'Brno');
});

test('the short frame is added once, before a few words of mine, and my own words are kept exactly', () => {
  const a: AskLife = { ...NO_LIFE, years: [{ year: '2011', notes: 0, items: 300 }] };
  const born = (words: string, year = '1984') => landing(fixed('born'), words, year, a, {}, TODAY);
  assert.equal(born('Brno').note?.title, 'Born in Brno');
  // I already wrote it: no second frame, my sentence is the note, the town alone is the home
  const said = born('I was born in Brno.');
  assert.deepEqual(said.note, { date: '1984', title: 'I was born in Brno', note: '' });
  assert.equal(said.keep[0][1], 'I was born in Brno., 1984');
  assert.equal(said.home?.place, 'Brno');
  assert.equal(said.home?.ask, 'Add Brno as my home in 1984?');
  const ru = born('Я родилась в Брно');
  assert.equal(ru.note?.title, 'Я родилась в Брно');
  assert.equal(ru.home?.place, 'Брно');
  // the year I typed is not added a second time when my words have it
  assert.equal(born('Brno, 1984').keep[0][1], 'Brno, 1984');
  // more than a few words: my words as typed, no frame
  const long = born('In Brno, in the old hospital by the river. Mom says it snowed.');
  assert.deepEqual(long.note, { date: '1984', title: 'In Brno, in the old hospital by the river', note: 'Mom says it snowed.' });
  const job = landing(fixed('first-job'), 'My first job was at the bookshop on the square', '2003', a, {}, TODAY);
  assert.equal(job.note?.title, 'My first job was at the bookshop on the square');
  assert.equal(landing(fixed('first-job'), 'the bookshop', '2003', a, {}, TODAY).note?.title, 'First job: the bookshop');
  // whatever the frame, Me reads the year I was born from the note it makes
  for (const words of ['Brno', 'I was born in Brno.', 'Я родилась в Брно']) {
    const note = born(words).note as { date: string; title: string; note: string };
    assert.equal(bornYear({}, [note]), '1984', words);
  }
});

test('what I type for a question is kept until I keep it, and the card and the full page share it', () => {
  // typed on the card, a year too: "Write more" opens the page with the same words, as the page reads the same keys
  let typing = withAnswerTyping({}, 'born', 'Brno, in the hospital by', '1984');
  typing = withAnswerTyping(typing, 'year:2012', 'I learned to drive', '');
  assert.deepEqual(typingFor(typing, 'born'), { words: 'Brno, in the hospital by', year: '1984' });
  // more typed on the page is what the card shows when I come back
  typing = withAnswerTyping(typing, 'born', 'Brno, in the hospital by the river', '1984');
  assert.equal(typingFor(typing, 'born').words, 'Brno, in the hospital by the river');
  // kept or refused: that question's typing is forgotten, the others' stay
  typing = withoutAnswerTyping(typing, 'born');
  assert.deepEqual(typingFor(typing, 'born'), { words: '', year: '' });
  assert.equal(typingFor(typing, 'year:2012').words, 'I learned to drive');
  // a name with a colon in it is its own question, and a key that is a word of a plain object is no typing
  assert.equal(typingFor(withAnswerTyping({}, 'person:Ana: work', 'my colleague', ''), 'person:Ana').words, '');
  assert.equal(typingFor({}, 'constructor').words, '');
});

test('the owner’s case: once I say where I was born and grew up, “Home not known” becomes my town', () => {
  const notes = [{ id: 'n1', date: '1985', title: 'Kindergarten', note: '' }, { id: 'n2', date: '1990', title: 'First grade', note: '' }];
  const before = buildLife(photos, notes, [], towns, files);
  const first = chapters(before.years, homeRuns(before.homes))[0];
  assert.equal(chapterTitle(first, false), 'Home not known');
  const a = askLife(before);
  const born = landing(fixed('born'), 'Brno', '1982', a, {}, TODAY);
  const grew = landing(fixed('grew-up'), 'Brno', '', a, keepAll({}, born.keep), TODAY);
  assert.equal(grew.home?.ask, 'Add Brno as my home from 1982 to 2018?');
  const home = grew.home as NonNullable<typeof grew.home>;
  const after = buildLife(photos, [...notes, { id: 'n3', ...(born.note as NonNullable<typeof born.note>) }], [{ id: 'h', place: home.place, from: home.from, until: home.until }], towns, files);
  const story = chapters(after.years, homeRuns(after.homes));
  assert.equal(chapterTitle(story[0], false), 'Brno');
  assert.deepEqual(story[0].years, ['1982', '1985', '1990']);
  assert.equal(story[1].place, 'Berlin');
});

test('each answer lands where it belongs: a year, a trip, a person’s page, a home for years with none', () => {
  const year = landing({ id: 'year:2012', kind: 'year', words: '', hint: '', year: '2012' }, 'I learned to drive. It took three tries.', '', mira, {}, TODAY);
  assert.deepEqual(year.note, { date: '2012', title: 'I learned to drive', note: 'It took three tries.' });
  assert.equal(year.said, 'Kept. My story now starts in 2012.');
  const in2021 = landing({ id: 'year:2021', kind: 'year', words: '', hint: '', year: '2021' }, 'A good year', '', mira, {}, TODAY);
  assert.equal(in2021.said, 'Kept. It’s in My story, 2021.');
  const trip = landing(gapQuestions(mira, {}).find((q) => q.id === 'trip:2021-08-13') as Question, 'The tram up the hill', '', mira, {}, TODAY);
  assert.deepEqual(trip.note, { date: '2021-08-13', title: 'The tram up the hill', note: '' });
  assert.equal(trip.said, 'Kept. It’s with my trip to Lisbon, Aug 2021.');
  const person = landing(gapQuestions(mira, {}).find((q) => q.id === 'person:Grandpa') as Question, 'дедушка, мамин папа', '', mira, {}, TODAY);
  assert.deepEqual(person.keep[2], [mineKey.personIs('Grandpa'), 'дедушка, мамин папа']); // kept as typed, in any language
  assert.equal(person.said, 'Kept. It’s on Grandpa’s page.');
  assert.deepEqual(person.open, { title: 'Open Grandpa', path: '/person/[name]', params: { name: 'Grandpa' } });
  const a: AskLife = { ...NO_LIFE, years: [{ year: '2011', notes: 0, items: 3 }], runs: [{ place: 'Berlin', from: '2013-03', until: '2025-08' }] };
  const home = landing({ id: 'home:2011-2013', kind: 'home', words: '', hint: '', place: true, from: '2011', until: '2013' }, 'Brno', '', a, {}, TODAY);
  assert.equal(home.home?.ask, 'Add Brno as my home from 2011 to Feb 2013?'); // up to the month before Berlin
  assert.equal(home.home?.said, 'Home is Brno from 2011 to Feb 2013 in My story. I can change it in Where I lived.');
  // a town that's already home then isn't offered again
  assert.equal(landing(fixed('first-home'), 'Berlin', '2015', a, {}, TODAY).home, null);
  // words with nowhere to be dated are kept and can be read again
  assert.deepEqual(landing(fixed('grandparents'), 'Babi and Děda', '', a, {}, TODAY).open, { title: 'See what I told it', path: '/question' });
});

test('small helpers: a typed year, a note title, a home’s time in words', () => {
  assert.equal(typedYear('1982', TODAY), '1982');
  assert.equal(typedYear('2031', TODAY), null);
  assert.equal(typedYear('82', TODAY), null);
  assert.deepEqual(titled('Brno'), { title: 'Brno', note: '' });
  const long = 'We moved into the flat above the bakery and the whole stairwell smelled of bread every single morning';
  assert.ok(titled(long).title.endsWith('…') && titled(long).note === long);
  assert.equal(homeSpan('1982', '1982'), 'in 1982');
  assert.equal(homeSpan('1982', '2010'), 'from 1982 to 2010');
  assert.equal(homeSpan('1982', '2019-02'), 'from 1982 to Feb 2019');
  assert.equal(homeSpan('1982', ''), 'from 1982');
});

test('the marks hold: nobody gone or quiet and no time in care comes up unless I ask for it on the question page', () => {
  let mine: Mine = {
    [mineKey.personGone('Grandpa')]: 'March 2026',
    [mineKey.personQuiet('Daniel Ross')]: 'yes',
    [mineKey.care('2021')]: 'yes',
    [mineKey.care('2023-05')]: 'the hospital',
  };
  // a question touches a time in care when any year it names is 2021 or 2023 (a month in care keeps its year out)
  const inCare = (q: Question) => {
    const from = Number(q.from ?? q.year ?? q.trip?.start.slice(0, 4) ?? 0);
    const until = Number(q.until ?? from);
    return (from <= 2021 && until >= 2021) || (from <= 2023 && until >= 2023) || /2021|2023/.test(q.words);
  };
  const gonePerson = (q: Question) => q.person === 'Grandpa' || q.words.includes('Grandpa');
  const quietPerson = (q: Question) => q.person === 'Daniel Ross' || q.words.includes('Daniel');
  const check = (where: string, q: Question | null | undefined, goneOk = false) => {
    if (!q) return;
    assert.ok(!quietPerson(q), `${where}: ${q.words}`);
    assert.ok(!inCare(q), `${where}: ${q.words}`);
    if (goneOk && gonePerson(q)) assert.ok(!/Who is Grandpa/.test(q.words), `${where}: ${q.words}`);
    else assert.ok(!gonePerson(q), `${where}: ${q.words}`);
  };
  // Mira's life, with a few answers kept so the heavy questions are open too, and when I was born so the years before
  // my data are asked about
  for (const q of FIXED.filter((x) => !x.heavy).slice(0, SETTLED)) mine = answer(mine, q, 'Brno', q.askYear ? '1982' : '', mira);
  const fresh: Mine = { ...mine };
  for (const key of Object.keys(fresh)) if (key.startsWith('answer:') || key.startsWith('ask:')) delete fresh[key];
  for (const m of [fresh, mine]) {
    // the card on Me, every day for two years, and what it shows once a question is dealt with
    for (let d = 0; d < 731; d++) {
      const day = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10);
      check(`pickQuestion ${day}`, pickQuestion(mira, m, day));
      const card = cardToday(mira, m, day);
      check(`cardToday ${day}`, card && 'ask' in card ? card.ask : card?.done.question);
    }
    // every gap the life raises: Grandpa only gently (the page lists him for "Ask me something else")
    for (const q of gapQuestions(mira, m, TODAY)) check('gapQuestions', q, true);
    // "Ask me something else" on the question page, as far as it goes
    const seen: string[] = [];
    for (let q = anotherQuestion(mira, m, TODAY, []); q; q = anotherQuestion(mira, m, TODAY, seen)) {
      check('anotherQuestion', q, true);
      seen.push(q.id);
    }
  }
  // where I asked by name: a question opened by its id says it as it is, in the past tense for someone gone
  assert.equal(questionById('person:Grandpa', mira, mine)?.words, 'Who was Grandpa to me?');
  // dealt with on the question page, a question about him never shows on Me's card
  const there = answer(mine, questionById('person:Grandpa', mira, mine) as Question, 'my grandfather', '', mira);
  assert.equal(cardToday(mira, there, TODAY), null);
  assert.equal(doneToday(mira, there, TODAY)?.question.words, 'Who was Grandpa to me?');
});

test('an answer typed in Russian is kept in Russian words', () => {
  assert.equal(landing(fixed('born'), 'Новосибирск', '1990', NO_LIFE, {}, TODAY).note?.title, 'Место рождения: Новосибирск');
  assert.equal(landing(fixed('born'), 'Brno', '1990', NO_LIFE, {}, TODAY).note?.title, 'Born in Brno');
});
