// About me, in my words (src/core/about.ts), with the made-up life (Irene, from the demo).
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
  yesKey,
  firstEmpty,
  firstNames,
  hiddenKey,
  hiddenSlots,
  homeLine,
  mattersLine,
  recentWords,
  MOST_LINES,
  addToMyPeople,
  isGuess,
  mattersOffer,
  myPeopleList,
  notCloseKey,
  notThisLineKey,
  takeOffMyPeople,
  withAll,
  ownSlot,
  peopleLine,
  typed,
  withTyping,
  workLine,
} from '../src/core/about.ts';
import { markOf } from '../src/core/markof.ts';
import { when } from '../src/core/dates.ts';
import { buildLife } from '../src/core/life.ts';
import { askLife, FIXED, landing } from '../src/core/questions.ts';
import { marked, mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const TODAY = '2026-12-13';
const OWN_WORDS = [
  { day: '2023-05-02', text: 'We wanted a home with room for both our desks.' },
  { day: '2024-02-11', text: 'I want to make things, not just sell them.' },
];

test("Irene's lines are drafted from her homes, her chats and LinkedIn, each with its source and how old it is", () => {
  const drafts = draftAbout({ life, work: files.work, mine: {}, today: TODAY });
  assert.deepEqual(
    aboutLines(drafts, {}).map((line) => [line.text, line.source]),
    [
      ['I live in Berlin.', 'from my homes, as of Aug 2025'],
      ['My people: Anna, Leo and Grandpa.', 'from my chats, as of Aug 2025'],
      ['LinkedIn says I work at Lumen Studio as a senior designer.', 'started in Jun 2024'],
    ],
  );
});

test('a home from this month or the last has no "as of": it is what I know now', () => {
  assert.deepEqual(homeLine(new Map([['2026-11', 'Lisbon']]), TODAY), { text: 'I live in Lisbon.', source: 'from my homes' });
  // older than last month: the source says when, and there are words that say it with its time
  assert.deepEqual(homeLine(new Map([['2025-08', 'Berlin']]), TODAY), {
    text: 'I live in Berlin.',
    source: 'from my homes, as of Aug 2025',
    then: 'In August 2025 I lived in Berlin.',
  });
  assert.equal(homeLine(new Map([['2025-11', 'Berlin']]), '2026-01-05')?.then, 'I live in Berlin, as of November 2025.', 'two months ago is no reason to think I moved');
  assert.equal(homeLine(new Map([['2025-12', 'Berlin']]), '2026-01-05')?.then, undefined, 'December is last month in January');
  assert.equal(homeLine(new Map(), TODAY), null);
  // a month after today (a wrong clock in a photo) is not where I live
  assert.equal(homeLine(new Map([['2030-01', 'Mars']]), TODAY), null);
});

test('after a home I said I left, Me does not say that I live there', () => {
  const home = (until: string, more: { place: string; from: string; until: string }[] = [], day = '2026-12-05') => {
    const life = buildLife([], [], [{ id: 'h', place: 'Prague', from: '2005', until }, ...more.map((one, i) => ({ id: `m${i}`, ...one }))], towns, new FileLife());
    return draftAbout({ life, work: null, mine: {}, today: day }).home?.text;
  };
  assert.equal(home('2012'), undefined);
  assert.equal(home('2012-06'), undefined);
  assert.equal(home('2026-11'), undefined, 'left last month');
  assert.equal(home('2026-12'), 'I live in Prague.', 'until this month: it is not over yet');
  assert.equal(home('2027'), 'I live in Prague.', 'until next year: I still do');
  assert.equal(home('2012', [{ place: 'Lisbon', from: '2013', until: '' }]), 'I live in Lisbon.');
  assert.equal(home('2012', [{ place: 'Prague', from: '2010', until: '' }]), 'I live in Prague.', 'I came back, and still live there');
});

test('a line the data cannot support is not drafted: nothing is guessed', () => {
  const photosOnly = buildLife([], [], [], towns, new FileLife());
  const drafts = draftAbout({ life: photosOnly, work: null, mine: {}, today: TODAY });
  assert.deepEqual(drafts, {});
  assert.deepEqual(aboutLines(drafts, {}), []);
  assert.equal(firstEmpty(drafts, {}), 'home');
  assert.deepEqual(draftAbout({ life: null, work: null, mine: {}, today: TODAY }), {});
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

const LEO = 'Leo Hart';
const all = (mine: Mine) => myPeopleList(life, mine, TODAY).map((person) => person.shown);

test('adding one person to my people never takes the others off', () => {
  assert.deepEqual(all({}), ['Anna', 'Leo', 'Grandpa']);
  const mine = withAll({}, addToMyPeople(life, {}, TODAY, 'Sofia Lind'));
  assert.deepEqual([...all(mine)].sort(), ['Anna', 'Grandpa', 'Leo', 'Sofia']);
  assert.equal(all(mine)[0], 'Sofia', 'my own choice comes first');
  // choosing one the app had already filled in moves them first, and nobody goes
  assert.deepEqual(all(withAll({}, addToMyPeople(life, {}, TODAY, LEO))), ['Leo', 'Anna', 'Grandpa']);
  // a choice kept before this rule: guesses still fill the list up to three
  assert.deepEqual(all(withMine({}, mineKey.personClose('Sofia Lind'), 'yes')), ['Sofia', 'Anna', 'Leo']);
});

test('someone I took off my people stays off, also when I write with them most; adding them again brings them back', () => {
  let mine = withAll({}, takeOffMyPeople('Anna Berg'));
  assert.ok(!all(mine).includes('Anna'));
  assert.ok(marked(mine, notCloseKey('Anna Berg')));
  mine = withAll(mine, addToMyPeople(life, mine, TODAY, 'Sofia Lind'));
  assert.ok(!all(mine).includes('Anna'));
  mine = withAll(mine, addToMyPeople(life, mine, TODAY, 'Anna Berg'));
  assert.ok(all(mine).includes('Anna'));
});

test('someone who died stays among my people, said apart, and newer chats never count them out', () => {
  let mine = withMine({}, mineKey.personGone('Grandpa'), 'March 2026');
  assert.equal(peopleLine(life, mine, TODAY)?.text, 'My people: Anna and Leo. I remember Grandpa.');
  assert.deepEqual(peopleLine(life, mine, TODAY)?.people, ['Anna Berg', LEO, 'Grandpa']);
  // a year later, with chats of others only: Grandpa is still there
  const talk = (month: string, people: [string, number][]) => [month, { ...life.months.get('2025-08'), talk: people }] as [string, NonNullable<ReturnType<typeof life.months.get>>];
  const later = { ...life, months: new Map([...life.months, talk('2026-10', [['Anna Berg', 90], [LEO, 80], ['Sofia Lind', 70], ['Mom', 60]])]) };
  assert.deepEqual(myPeopleList(later, {}, TODAY).map((person) => person.shown), ['Anna', 'Leo', 'Sofia']);
  assert.deepEqual(
    myPeopleList(later, mine, TODAY).map((person) => [person.shown, person.gone]),
    [['Anna', false], ['Leo', false], ['Sofia', false], ['Grandpa', true]],
  );
  // and so when I add others, and until I take him off myself
  mine = withAll(mine, addToMyPeople(later, mine, TODAY, 'Mom'));
  assert.ok(myPeopleList(later, mine, TODAY).some((person) => person.gone));
  mine = withAll(mine, takeOffMyPeople('Grandpa'));
  assert.ok(!myPeopleList(later, mine, TODAY).some((person) => person.gone));
});

test('someone I keep out of Today is still one of my people where I look', () => {
  // Keep Anna out of Today (Dec 21, 2026): the app won't bring her up by itself, but Me is where I look, so she stays
  const mine = withMine({}, mineKey.personQuiet('Anna Berg'), 'yes');
  assert.equal(peopleLine(life, mine, TODAY)?.text, 'My people: Anna, Leo and Grandpa.');
});

test('the people line says which of them I chose, and how old my chats are; only my own choices are no guess', () => {
  let mine: Mine = {};
  for (const name of [LEO, 'Mom']) mine = withMine(mine, mineKey.personClose(name), 'yes');
  assert.deepEqual(peopleLine(life, mine, TODAY), {
    text: 'My people: Leo, Mom and Anna.',
    source: 'from the people I chose, and my chats, as of Aug 2025',
    people: [LEO, 'Mom', 'Anna Berg'],
  });
  mine = withMine(mine, mineKey.personClose('Grandpa'), 'yes');
  assert.equal(peopleLine(life, mine, TODAY)?.source, 'from the people I chose');
  const line = aboutLines(draftAbout({ life, work: null, mine, today: TODAY }), mine);
  assert.deepEqual(line.map((one) => [one.slot, isGuess(one)]), [['home', true], ['people', false]]);
  // chats from long ago don't say who I am close to now
  assert.equal(peopleLine(life, {}, '2032-01-05'), null);
});

test('two people with one first name keep their whole names', () => {
  assert.deepEqual([...firstNames(['Anna Berg', 'Anna Kim', 'Leo Hart', 'Grandpa']).values()], ['Anna Berg', 'Anna Kim', 'Leo', 'Grandpa']);
  assert.deepEqual([...firstNames(['Book club (group)', 'Leo Hart']).values()], ['Book club', 'Leo']);
});

test('what I do: the newest job, unless I left it', () => {
  const work = (lines: [string, string][]) => new Map(lines.map((line) => [line[0], [line]]));
  assert.equal(workLine(work([['2020-01', 'Started as UX Engineer at Kran']]))?.text, 'LinkedIn says I work at Kran as a UX engineer.');
  assert.equal(workLine(work([['2020-01', 'Started as Engineer at Kran']]))?.text, 'LinkedIn says I work at Kran as an engineer.');
  assert.equal(workLine(work([['2020-01', 'Started at Kran']]))?.text, 'LinkedIn says I work at Kran.');
  // the one I say yes to is said by me
  const kran = workLine(work([['2020-01', 'Started at Kran']]), '2025-08');
  assert.equal(kran?.mine, 'I work at Kran.');
  assert.equal(kran?.then, 'LinkedIn says that in August 2025 I worked at Kran.');
  assert.equal(workLine(work([['2020-01', 'Started at Kran'], ['2022-03', 'Left Kran']])), null);
  assert.equal(workLine(null), null);
});

test('a line I wrote is mine: no source, never rewritten; removing my words brings the draft back', () => {
  const drafts = draftAbout({ life, work: files.work, mine: {}, today: TODAY });
  let mine = withMine({}, mineKey.about('home'), 'I live in Berlin, near the park, with Leo and Pixel the cat.');
  const home = aboutLines(drafts, mine)[0];
  assert.deepEqual(home, { slot: 'home', text: 'I live in Berlin, near the park, with Leo and Pixel the cat.', source: null, mine: true });
  mine = withMine(mine, mineKey.about('home'), null);
  assert.equal(aboutLines(drafts, mine)[0].source, 'from my homes, as of Aug 2025');
});

test('a hidden line stays hidden, even with my words; it can be brought back', () => {
  const drafts = draftAbout({ life, work: files.work, mine: {}, today: TODAY });
  let mine = withMine({}, hiddenKey('work'), 'yes');
  assert.ok(!aboutLines(drafts, mine).some((line) => line.slot === 'work'));
  assert.deepEqual(hiddenSlots(mine), ['work']);
  mine = withMine(mine, hiddenKey('work'), null);
  assert.ok(aboutLines(drafts, mine).some((line) => line.slot === 'work'));
});

test("lines of my own that no data has come after the drafted ones, and there are never more than six", () => {
  const drafts = draftAbout({ life, work: files.work, mine: {}, today: TODAY });
  let mine: Mine = {};
  for (const id of ['a', 'b', 'c', 'd']) mine = withMine(mine, mineKey.about(ownSlot(id)), `Line ${id}`);
  const lines = aboutLines(drafts, mine);
  assert.equal(lines.length, MOST_LINES);
  assert.deepEqual(lines.slice(3).map((line) => [line.slot, line.text]), [['own-a', 'Line a'], ['own-b', 'Line b'], ['own-c', 'Line c']]);
});

test('the line under my name says when I was born only if I said it', () => {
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

test('my own sentences keep their day; one from a time in care is not offered as what matters to me', () => {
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
  assert.equal(mattersOffer(OWN_WORDS, care), null);
  assert.ok(mattersOffer(OWN_WORDS, {}));
});

test('my name, typed on Me and left before Save, is kept until I save it', () => {
  let typing = withTyping({}, 'name', 'Irene Nov');
  assert.equal(typed(typing, 'name'), 'Irene Nov');
  // saved: nothing left over to bring back
  typing = withTyping(typing, 'name', 'Irene Brooks', 'Irene Brooks');
  assert.equal(typed(typing, 'name'), null);
});

test('what matters to me is offered in How I think and is never on Me by itself', () => {
  assert.equal(draftAbout({ life, work: files.work, mine: {}, today: TODAY }).matters, undefined);
  const offer = mattersOffer(OWN_WORDS, {});
  assert.deepEqual(offer, { text: 'What matters to me: I want to make things, not just sell them.', source: 'from my own words, 2024' });
  const text = offer?.text as string;
  assert.equal(mattersOffer(OWN_WORDS, withMine({}, mineKey.about('matters'), text)), null, 'it is on Me already');
  assert.equal(mattersOffer(OWN_WORDS, withMine({}, hiddenKey('matters'), 'yes')), null, 'I hid that line');
  const no = withMine({}, notThisLineKey, markOf(text));
  assert.equal(mattersOffer(OWN_WORDS, no), null, 'I said no to it');
  assert.ok(mattersOffer([...OWN_WORDS, { day: '2024-06-01', text: 'I love the sea.' }], no), 'a newer sentence is another offer');
});

test('a sentence about something hard is never offered as what matters to me', () => {
  for (const text of ['I want to disappear.', 'I just want to die.', 'Я хочу исчезнуть', 'I need it to stop hurting, I hate this']) {
    assert.equal(mattersOffer([{ day: '2024-02-11', text }], {}), null, text);
  }
});

test('a yes goes with the line: when my homes change, it asks again', () => {
  const drafts = { home: { text: 'I live in Berlin.', source: 'from my homes' } };
  const mine = { [yesKey('home')]: 'I live in Berlin.' };
  assert.deepEqual(aboutLines(drafts, mine), [{ slot: 'home', text: 'I live in Berlin.', source: null, mine: true }]);
  const moved = { home: { text: 'I live in Leipzig.', source: 'from my homes' } };
  assert.deepEqual(aboutLines(moved, mine), [{ slot: 'home', text: 'I live in Leipzig.', source: 'from my homes', mine: false }]);
  assert.deepEqual(aboutLines(moved, { ...mine, 'about:home': 'By the sea.' })[0].text, 'By the sea.');
});

test('what I wrote about a new job and a new home stands before what my data still says', () => {
  const wrote = (text: string, day = TODAY) => [{ day, text }];
  const ask = (words: ReturnType<typeof wrote>) => draftAbout({ life, work: files.work, wrote: words, mine: {}, today: TODAY });
  const before = ask([]);
  assert.ok(before.work && before.home);
  assert.equal(ask(wrote('I left Lumen Studio')).work, undefined, 'what I do now isn’t known');
  assert.deepEqual(ask(wrote('First day at Nordlicht')).work, { text: 'I work at Nordlicht.', source: `from my note of ${when(TODAY)}` });
  assert.equal(ask(wrote('I moved to Hamburg')).home?.text, 'I live in Hamburg.');
  assert.deepEqual(ask(wrote('I moved to Potsdam')).home, before.home, 'the next town over is the same home');
  assert.deepEqual(ask(wrote('I moved to Hamburg', '2016-05-01')).home, before.home, 'from before I came here');
  assert.deepEqual(ask(wrote('I left Lumen Studio', '2099-01-01')), before, 'a day to come');
});
