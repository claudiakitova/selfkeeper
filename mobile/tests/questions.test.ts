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
  anotherQuestion, askKey, begunIn, askLife, cardToday, changeAnswer, dataEnd, finished, doneToday, doneWith, FIXED, questionById, gapQuestions, homeSpan, landing, LATER_DAYS, NO_LIFE, pickQuestion, putOff, SETTLED,
  titled, toldAs, toldSoFar, typedYear, typingFor, undoPutOff, withAnswerTyping, withoutAnswerTyping, yearProblem, type AskLife, type Question,
} from '../src/core/questions.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { chapters, chapterTitle } from '../src/core/story.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const irene = askLife(buildLife(photos, [], [], towns, files));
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
  const day = (d: string, m: Mine = {}) => pickQuestion(irene, m, d)?.id;
  assert.equal(day(TODAY), day(TODAY));
  let mine: Mine = {};
  mine = answer(mine, fixed('born'), 'Brno', '1990', irene);
  assert.deepEqual(doneToday(irene, mine, TODAY), { question: fixed('born'), outcome: 'answered', words: 'Brno, 1990' });
  assert.equal(doneToday(irene, mine, '2026-12-14'), null);
  assert.notEqual(day('2026-12-14', mine), 'born');
});

test('another question each time I open the app, but one I began to answer waits for me', () => {
  for (const a of [irene, NO_LIFE]) {
    const said = Array.from({ length: 6 }, (_, turn) => pickQuestion(a, {}, TODAY, turn)!.id);
    assert.equal(said[0], 'born');
    for (let i = 1; i < said.length; i++) assert.notEqual(said[i], said[i - 1], said.join());
    assert.ok(new Set(said).size >= 4, said.join());
  }
  const typing = withAnswerTyping({}, 'grew-up', 'In Br', '1990');
  assert.deepEqual(begunIn(typing), ['grew-up']);
  for (let turn = 0; turn < 6; turn++) assert.equal(pickQuestion(irene, {}, TODAY, turn, begunIn(typing))?.id, 'grew-up');
  assert.notEqual(pickQuestion(irene, answer({}, fixed('grew-up'), 'Brno'), TODAY, 0, ['grew-up'])?.id, 'grew-up');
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
  for (const [key, words] of undoPutOff(born, mine)) mine = withMine(mine, key, words);
  assert.equal(pickQuestion(NO_LIFE, mine, TODAY)?.id, 'born');
});

test('nothing answered or refused is asked again, and in time the questions run out', () => {
  let mine: Mine = {};
  const seen = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const day = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    const q = pickQuestion(irene, mine, day);
    if (!q) break;
    assert.ok(!seen.has(q.id), `${q.id} came back`);
    seen.add(q.id);
    mine = i % 5 === 4 ? keepAll(mine, putOff(q, day, true)) : answer(mine, q, 'something', q.askYear ? '1990' : '', irene, day);
  }
  assert.equal(pickQuestion(irene, mine, '2028-01-01'), null);
  assert.ok(seen.has('person:Grandpa') && seen.has('trip:2021-08-13') && seen.has('grandparents'));
});

test('with data, gap questions are mixed in with the fixed ones', () => {
  let mine: Mine = {};
  for (const id of ['born', 'grew-up']) mine = answer(mine, fixed(id), 'Brno', '1990', irene);
  mine = answer(mine, gapQuestions(irene, mine)[0], 'my best friend', '', irene);
  const kinds = new Set<string>();
  for (let i = 0; i < 8; i++) kinds.add(pickQuestion(irene, mine, new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10))?.kind ?? '');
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
  // Irene's data ends in August 2025: 2025 isn't finished in it, on any day
  assert.equal(dataEnd(irene, TODAY), '2025-08');
  assert.ok(!finished('2025', dataEnd(irene, TODAY), TODAY) && finished('2024', dataEnd(irene, TODAY), TODAY));
  for (let d = 0; d < 60; d++) assert.ok(!gapQuestions(irene, {}, new Date(Date.UTC(2026, 10, 1 + d)).toISOString().slice(0, 10)).some((q) => q.year === '2025' || q.year === '2026'));
  // ending in December, the year is whole; a plan dated next year is not where my data ends
  assert.deepEqual(years({ ...now, months: ['2025-01', '2025-12'] }, '2026-03-01'), ['2025']);
  assert.deepEqual(years({ ...now, months: ['2025-01', '2025-08', '2027-02'] }, '2026-03-01'), []);
  // the card itself, every day of December 2026
  for (let d = 1; d <= 31; d++) assert.notEqual(pickQuestion(now, {}, `2026-12-${String(d).padStart(2, '0')}`)?.id, 'year:2026');
});

test('where I was born starts My story, and no one-year home is offered from it', () => {
  const a: AskLife = { ...NO_LIFE, years: [{ year: '2011', notes: 0, items: 300 }], runs: [{ place: 'Prague', from: '2011-01', until: '2025-08' }] };
  const born = landing(fixed('born'), 'Brno', '1982', a, {}, TODAY);
  assert.deepEqual(born.keep, [[mineKey.answer('born'), 'Brno, 1982'], [askKey.on('born'), TODAY]]);
  assert.deepEqual(born.note, { date: '1982', title: 'Born in Brno', note: '' });
  assert.equal(born.said, 'Kept. My story now starts in 1982.');
  assert.equal(born.home, null, 'being born says nothing on how long I lived there');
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
  const ru = born('Я родилась в Брно');
  assert.equal(ru.note?.title, 'Я родилась в Брно');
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
  const year = landing({ id: 'year:2012', kind: 'year', words: '', hint: '', year: '2012' }, 'I learned to drive. It took three tries.', '', irene, {}, TODAY);
  assert.deepEqual(year.note, { date: '2012', title: 'I learned to drive', note: 'It took three tries.' });
  assert.equal(year.said, 'Kept. My story now starts in 2012.');
  const in2021 = landing({ id: 'year:2021', kind: 'year', words: '', hint: '', year: '2021' }, 'A good year', '', irene, {}, TODAY);
  assert.equal(in2021.said, 'Kept. It’s in My story, 2021.');
  const trip = landing(gapQuestions(irene, {}).find((q) => q.id === 'trip:2021-08-13') as Question, 'The tram up the hill', '', irene, {}, TODAY);
  assert.deepEqual(trip.note, { date: '2021-08-13', title: 'The tram up the hill', note: '' });
  assert.equal(trip.said, 'Kept. It’s with my trip to Lisbon, Aug 2021.');
  const person = landing(gapQuestions(irene, {}).find((q) => q.id === 'person:Grandpa') as Question, 'дедушка, мамин папа', '', irene, {}, TODAY);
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
  // Irene's life, with a few answers kept so the heavy questions are open too, and when I was born so the years before
  // my data are asked about
  for (const q of FIXED.filter((x) => !x.heavy).slice(0, SETTLED)) mine = answer(mine, q, 'Brno', q.askYear ? '1982' : '', irene);
  const fresh: Mine = { ...mine };
  for (const key of Object.keys(fresh)) if (key.startsWith('answer:') || key.startsWith('ask:')) delete fresh[key];
  for (const m of [fresh, mine]) {
    // the card on Me, every day for two years, and what it shows once a question is dealt with
    for (let d = 0; d < 731; d++) {
      const day = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10);
      check(`pickQuestion ${day}`, pickQuestion(irene, m, day));
      const card = cardToday(irene, m, day);
      check(`cardToday ${day}`, card && 'ask' in card ? card.ask : card?.done.question);
    }
    // every gap the life raises: Grandpa only gently (the page lists him for "Ask me something else")
    for (const q of gapQuestions(irene, m, TODAY)) check('gapQuestions', q, true);
    // "Ask me something else" on the question page, as far as it goes
    const seen: string[] = [];
    for (let q = anotherQuestion(irene, m, TODAY, []); q; q = anotherQuestion(irene, m, TODAY, seen)) {
      check('anotherQuestion', q, true);
      seen.push(q.id);
    }
  }
  // where I asked by name: a question opened by its id says it as it is, in the past tense for someone gone
  assert.equal(questionById('person:Grandpa', irene, mine)?.words, 'Who was Grandpa to me?');
  // dealt with on the question page, a question about him never shows on Me's card
  const there = answer(mine, questionById('person:Grandpa', irene, mine) as Question, 'my grandfather', '', irene);
  assert.equal(cardToday(irene, there, TODAY), null);
  assert.equal(doneToday(irene, there, TODAY)?.question.words, 'Who was Grandpa to me?');
});

test('an answer typed in Russian is kept in Russian words', () => {
  assert.equal(landing(fixed('born'), 'Брно', '1990', NO_LIFE, {}, TODAY).note?.title, 'Место рождения: Брно');
  assert.equal(landing(fixed('born'), 'Brno', '1990', NO_LIFE, {}, TODAY).note?.title, 'Born in Brno');
});

test('no home for one year is ever offered, except when the question was about that one year', () => {
  const a: AskLife = { ...NO_LIFE, years: [{ year: '2006', notes: 0, items: 300 }], runs: [{ place: 'Prague', from: '2006-01', until: '2025-08' }] };
  assert.equal(landing(fixed('first-home'), 'Brno', '2005', a, {}, TODAY).home, null);
  const home = landing(fixed('first-home'), 'Brno', '2001', a, {}, TODAY);
  assert.equal(home.home?.ask, 'Add Brno as my home from 2001 to 2005?');
  // the same words don't come twice on one card
  assert.equal(home.said, 'Kept. My story now starts in 2001.');
  assert.ok(!home.home?.said.includes('My story now starts'), home.home?.said);
  const one = landing({ id: 'home:2005-2005', kind: 'home', words: '', hint: '', place: true, from: '2005', until: '2005' }, 'Brno', '', a, {}, TODAY);
  assert.equal(one.home?.ask, 'Add Brno as my home in 2005?');
});

test('a year that can’t be is told in one sentence, and never dropped without a word', () => {
  const wrong = (id: string, words: string, year: string, mine: Mine = {}) => yearProblem(fixed(id), words, year, NO_LIFE, mine, TODAY);
  assert.equal(wrong('born', 'Brno', '9999'), '9999 hasn’t come yet. Is it a slip?');
  assert.equal(wrong('born', 'Brno', '2027'), '2027 hasn’t come yet. Is it a slip?');
  assert.equal(wrong('born', 'Brno', '1820'), '1820 is too long ago to be mine. Is it a slip?');
  assert.equal(wrong('born', 'Brno', '82'), 'A year has four digits, like 1990. I can also leave it empty.');
  assert.equal(wrong('born', 'Brno, 9999', ''), '9999 hasn’t come yet. Is it a slip?', 'in the words too');
  assert.equal(wrong('first-job', 'the bookshop', '1975', { [mineKey.answer('born')]: 'Brno, 1982' }), 'That is before I was born, in 1982. Is it a slip?');
  for (const year of ['', '1982', '2026', '1900']) assert.equal(wrong('born', 'Brno', year), null, year);
  // every year it lets through is dated, so nothing typed is lost
  for (const year of ['1900', '1982', '2026']) assert.equal(landing(fixed('born'), 'Brno', year, NO_LIFE, {}, TODAY).note?.date, year);
  assert.equal(yearProblem(fixed('grandparents'), 'Vera, born 1820', '', NO_LIFE, {}, TODAY), null, 'a question with no year asks for none');
});

test('an answer is corrected or taken back everywhere it landed', () => {
  // as the page keeps it: the note and the home under their ids
  const save = (mine: Mine, q: Question, words: string, year: string) => {
    const land = landing(q, words, year, NO_LIFE, mine, TODAY);
    return { land, mine: keepAll(mine, [...land.keep, [askKey.note(q.id), 'n1'], [askKey.home(q.id), 'h1']]) };
  };
  const { land, mine } = save({}, fixed('born'), 'Brno', '1982');
  const note = { id: 'n1', ...(land.note as NonNullable<typeof land.note>) };
  const told = toldAs('born', NO_LIFE, mine);
  assert.deepEqual(told && [told.words, told.year], ['Brno', '1982']);
  if (!told) return;
  const change = (now: { words: string; year: string } | null, notes = [note]) => changeAnswer(told, now, NO_LIFE, mine, TODAY, notes, [], 'new');
  const fixedIt = change({ words: 'Ostrava', year: '1983' });
  assert.deepEqual(fixedIt.saveNote, { id: 'n1', date: '1983', title: 'Born in Ostrava', note: '' });
  assert.deepEqual(fixedIt.keep[0], [mineKey.answer('born'), 'Ostrava, 1983']);
  assert.equal(fixedIt.said, 'Changed, in My story too.');
  // the year taken away: the note had only that year, so it goes
  assert.equal(change({ words: 'Brno', year: '' }).deleteNote, 'n1');
  const gone = change(null);
  assert.equal(gone.deleteNote, 'n1');
  assert.deepEqual(gone.keep.find(([key]) => key === mineKey.answer('born')), [mineKey.answer('born'), null]);
  assert.ok(gone.keep.some(([key, value]) => key === askKey.on('born') && value === null), 'it can be asked again');
  assert.equal(gone.said, 'Removed, in My story too.');
  // a note I changed by hand since is mine to keep
  const byHand = change(null, [{ ...note, title: 'Born in Brno, in the snow' }]);
  assert.equal(byHand.deleteNote, null);
  assert.match(byHand.said, /so the note stays/);
  // the home I added from it follows
  const from = { ...fixed('first-home') };
  const second = save({}, from, 'Brno', '2001');
  const home = { id: 'h1', place: 'Brno', from: '2001', until: '2005' };
  const toldHome = toldAs('first-home', NO_LIFE, second.mine);
  assert.ok(toldHome);
  const moved = changeAnswer(toldHome, { words: 'Ostrava', year: '2002' }, NO_LIFE, second.mine, TODAY, [], [home], 'new');
  assert.deepEqual(moved.saveHome, { id: 'h1', place: 'Ostrava', from: '2002', until: '2005' });
  assert.equal(changeAnswer(toldHome, null, NO_LIFE, second.mine, TODAY, [], [home], 'new').deleteHome, 'h1');
  // who someone is to me: their page too
  const person: Mine = { [mineKey.answer('person:Grandpa')]: 'a friend', [mineKey.personIs('Grandpa')]: 'a friend' };
  const [grandpa] = toldSoFar(irene, person);
  const is = changeAnswer(grandpa, { words: 'my grandfather', year: '' }, irene, person, TODAY, [], [], 'new');
  assert.ok(is.keep.some(([key, value]) => key === mineKey.personIs('Grandpa') && value === 'my grandfather'));
});

test('the question page can be read: field edges at 3 to 1 on the card, words at 4.5 to 1, in light and dark', () => {
  const theme = read('../src/ui/theme.ts').toString();
  const [light, dark] = ['const light = {', 'const dark: typeof light = {'].map((from) => {
    const part = theme.slice(theme.indexOf(from), theme.indexOf('};', theme.indexOf(from)));
    return Object.fromEntries([...part.matchAll(/(\w+): '(#[0-9A-F]{6})'/g)].map((m) => [m[1], m[2]]));
  });
  const bright = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const against = (a: string, b: string) => (Math.max(bright(a), bright(b)) + 0.05) / (Math.min(bright(a), bright(b)) + 0.05);
  const page = read('../src/ui/questions/Answer.tsx').toString();
  assert.match(page, /borderColor: c\.soft/);
  for (const c of [light, dark]) {
    assert.ok(against(c.soft, c.card) >= 3 && against(c.soft, c.field) >= 3, 'the field edge');
    for (const [words, on] of [[c.ink, c.field], [c.soft, c.field], [c.accent, c.card], [c.onAccent, c.accent], [c.soft, c.card]]) assert.ok(against(words, on) >= 4.5, `${words} on ${on}`);
  }
});
