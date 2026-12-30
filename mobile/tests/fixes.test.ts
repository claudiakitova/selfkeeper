// A line of my files that isn't right, put right or taken out: it holds everywhere, no newer copy undoes it, nothing else changes, and
// without my word the file's line is back.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { dayView } from '../src/core/day.ts';
import { asISay, canFix, fixedKey, fixesOf, fixesText, fixKey, fixSaid, keptAs, lineAt, linesSaid, listOf, saidOf, sourceOf, sourceWords, withFixes, type Said } from '../src/core/fixes.ts';
import { phrase } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { typedFile, typedFrom, withTyped } from '../src/core/typed.ts';
import { irene, say } from './small.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const again = () => sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const { files, photos } = again();
const TODAY = '2026-12-26';
const out: Said = { out: true, why: 'not mine' };
const TRAIN = fixKey('calendar', '2026-05-14', 'Train to Krakow');
const PIRANESI = fixKey('book read', '2026-01-18', 'Piranesi by Susanna Clarke');
const said = (mine: Mine, all = files) => withFixes(all, fixesText(mine));
const lines = (all: FileLife) => records(all, buildLife(photos, [], [], towns, all));
const has = (all: FileLife, words: string) => lines(all).filter(({ text }) => text.includes(words)).map(({ day, kind }) => `${day} ${kind}`);
const ask = (mine: Mine, question: string) => {
  const all = said(mine);
  const life = buildLife(photos, [], [], towns, all);
  return irene(mine, TODAY, { files: all, life, records: records(all, life) })(question);
};

test('with nothing corrected my files are the same object', () => {
  assert.equal(withFixes(files, fixesText({})), files);
  assert.equal(withFixes(files, fixesText({ 'day:2026-01-01': 'Snow' })), files);
});

test('another day: my story, that day and Ask have it there, and the calendar is not said to say so', async () => {
  const mine = { [TRAIN]: keptAs({ out: false, day: '2026-05-13', words: '' }) };
  const now = said(mine);
  assert.deepEqual(has(now, 'Train to Krakow'), ['2026-05-13 calendar']);
  const life = buildLife(photos, [], [], towns, now);
  const on = (day: string) => dayView(life, now, day, TODAY, () => null).calendar;
  assert.deepEqual([on('2026-05-13'), on('2026-05-14')], [['Train to Krakow'], []]);
  const entry = lines(now).find(({ text }) => text === 'Train to Krakow')!;
  assert.equal(phrase(entry), 'On May 13, 2026, by my own word: Train to Krakow');
  assert.equal(phrase(entry, true), '13 мая 2026, с моих слов: Train to Krakow');
  const answer = say(await ask(mine, 'When was the train to Krakow?'));
  assert.match(answer, /May 13, 2026/);
  assert.doesNotMatch(answer, /calendar says/);
});

test('a line I take out is gone, and nothing else is', async () => {
  const mine = { [PIRANESI]: keptAs(out) };
  const [before, now] = [lines(files), lines(said(mine))];
  assert.deepEqual(before.filter((one) => !now.some((two) => two.day === one.day && two.kind === one.kind && two.text === one.text)).map(({ text }) => text), ['Piranesi by Susanna Clarke']);
  assert.equal(now.length, before.length - 1);
  assert.match(say(await ask({}, 'What did I read in 2026?')), /Piranesi/);
  assert.doesNotMatch(say(await ask(mine, 'What did I read in 2026?')), /Piranesi/);
});

test('the same files read again, with the same words of mine, are the same life', () => {
  const mine = { [TRAIN]: '2026-05-13|', [PIRANESI]: 'out' };
  assert.deepEqual(lines(said(mine, again().files)), lines(said(mine)));
});

test('a newer copy that calls it something else: nothing is guessed, and my correction is known to be lost', () => {
  const { files: newer } = again();
  newer.calendar.set('2026-05', newer.calendar.get('2026-05')!.map(([day, title]) => [day, title === 'Train to Krakow' ? 'Train to Kraków' : title]));
  const now = said({ [TRAIN]: 'out' }, newer);
  assert.deepEqual([has(now, 'Train to Kraków'), [...now.lostFixes]], [['2026-05-14 calendar'], [TRAIN]]);
  assert.deepEqual([...said({ [TRAIN]: 'out' }).lostFixes], []);
  assert.equal(lineAt(now, { [TRAIN]: 'out' }, TRAIN)?.words, 'Train to Krakow');
});

test('a Keep note that an older version kept by its title, or by its beginning, stays as I said', () => {
  const kept = (rows: [string, string][], mine: Mine) => {
    const now = new FileLife();
    now.kept.set('2026-03', rows);
    const all = said(mine, now);
    return [[...all.kept.values()].flat().map(([day, text]) => `${day} ${text}`), all.lostFixes.size];
  };
  const key = (words: string, day = '2026-03-04') => fixKey('Keep note', day, words);
  const boat: [string, string] = ['2026-03-04', 'Boat day: ropes, a hat, two paddles'];
  const other: [string, string] = ['2026-03-04', 'Boat day with Vera: her list'];
  assert.deepEqual(kept([boat, other], { [key('Boat day')]: 'out' }), [['2026-03-04 Boat day with Vera: her list'], 0]);
  assert.deepEqual(kept([boat], { [key('Boat day', '2026-03-05')]: 'out|not mine' }), [[], 0]);
  assert.deepEqual(kept([boat], { [key('Boat day')]: '2026-03-09|' }), [['2026-03-09 Boat day: ropes, a hat, two paddles'], 0]);
  assert.deepEqual(kept([['2026-03-04', 'Is it on? Ask Hugo']], { [key('Is it on?')]: 'out' }), [[], 0]);
  // a list with no title, and a note of two lines
  assert.deepEqual(kept([['2026-03-04', 'milk, eggs, tea, figs, rice, soap']], { [key('milk, eggs, tea, figs, rice')]: 'out' }), [[], 0]);
  assert.deepEqual(kept([['2026-03-04', 'call the marina, then the bakery']], { [key('call the marina then the bakery')]: 'out' }), [[], 0]);
  // another note of that day that only begins like it, and one that is still there word for word, are left alone
  assert.deepEqual(kept([other], { [key('Boat day')]: 'out' }), [['2026-03-04 Boat day with Vera: her list'], 1]);
  assert.deepEqual(kept([boat, ['2026-03-04', 'Boat day']], { [key('Boat day')]: 'out' }), [['2026-03-04 Boat day: ropes, a hat, two paddles'], 0]);
});

test('without my word the line is back as it was, word for word', () => {
  said({ [TRAIN]: '2026-05-13|A bus', [PIRANESI]: 'out' });
  assert.deepEqual(lines(files), lines(again().files));
});

test('every kind of line can be moved, reworded and taken out, and is named the same as in an answer', () => {
  const small = new FileLife();
  small.posts.set('2020-01', [['2020-01-02', 'Facebook', 'A post']]);
  small.calendar.set('2020-01', [['2020-01-02', 'Dentist'], ['2020-01-05', 'Dinner']]);
  small.did.set('2020-01', [['2020-01-02', 'reminder', 'Buy milk'], ['2020-01-02', 'workout', 'Running, 5 km'], ['2020-01-02', 'call', 'Called Mom, 12 min']]);
  small.kept.set('2020-01', [['2020-01-02', 'Paint: green']]);
  small.books.set('2020-01', [['2020-01-02', 'Emma', 'Jane Austen'], ['2020-01-03', 'Ulysses', '']]);
  small.diary.set('2020-01', [['2020-01-02', `Long day.\nThen ${'rain '.repeat(60)}`]]);
  small.stories.set('2020-01', [['2020-01-02', 'Fog']]);
  small.comments.set('2020-01', [['2020-01-02', 'Letterboxd, on Dune: Part Two', 'Loud']]);
  small.asked.set('2020-01', [['2020-01-02', 'Bread that rises']]);
  small.work.set('2020-01', [['2020-01', 'Started at Studio Kran']]);
  const all = records(small, { trips: [], months: new Map() });
  assert.equal(all.length, 14);
  for (const entry of all) {
    if (entry.kind === 'workout') {
      // from Health: what I say about a line goes into the phone's backup with its words, so of this one nothing can be said here
      assert.deepEqual([canFix(entry), lineAt(small, {}, fixKey(entry.kind, entry.day, entry.text))], [false, null]);
      continue;
    }
    assert.ok(canFix(entry), entry.kind);
    const key = fixKey(entry.kind, entry.day, entry.text);
    const as = (value: Said) => withFixes(small, fixesText({ [key]: keptAs(value) }));
    const texts = (life: FileLife) => records(life, { trips: [], months: new Map() });
    assert.deepEqual(texts(as(out)), all.filter((one) => one !== entry), entry.kind);
    const line = lineAt(small, {}, key)!;
    assert.equal(line.day, entry.day);
    if (entry.kind === 'LinkedIn') continue;
    const moved = as({ out: false, day: '2021-03-04', words: 'Something else' });
    const now = texts(moved).filter(({ day }) => day === '2021-03-04');
    assert.deepEqual([now.length, now[0].kind, now[0].fixed], [1, entry.kind, true]);
    assert.ok(now[0].text.includes('Something else') && !now[0].text.includes(line.own.slice(0, 5)), now[0].text);
    assert.equal(fixedKey(moved, now[0].kind, now[0].day, now[0].text), key);
    assert.equal(lineAt(moved, { [key]: '2021-03-04|Something else' }, key)?.own, 'Something else');
  }
  // what a line says of itself stays: whose book it is, what the comment is under
  const key = fixKey('book read', '2020-01-02', 'Emma by Jane Austen');
  assert.deepEqual(withFixes(small, fixesText({ [key]: '|Persuasion' })).books.get('2020-01'), [['2020-01-02', 'Persuasion', 'Jane Austen'], ['2020-01-03', 'Ulysses', '']]);
  assert.equal(lineAt(small, {}, fixKey('comment', '2020-01-02', 'Letterboxd, on Dune: Part Two: Loud'))?.own, 'Loud');
});

test('the line an answer says is found by its words and its day, in both languages', async () => {
  const rests = async (question: string, mine: Mine = {}) => linesSaid(say(await ask(mine, question)), said(mine)).map(({ day, kind, text }) => `${day} ${kind}: ${text}`);
  assert.deepEqual(await rests('When was the train to Krakow?'), ['2026-05-14 calendar: Train to Krakow']);
  assert.deepEqual(await rests('When was the train to Krakow?', { [TRAIN]: '2026-05-13|' }), ['2026-05-13 calendar: Train to Krakow']);
  assert.deepEqual(await rests('What did I read in 2026?'), ['2026-08-09 book read: The Housekeeper and the Professor by Yoko Ogawa', '2026-01-18 book read: Piranesi by Susanna Clarke']);
  assert.deepEqual(await rests('How many messages did I write to Mom?'), []);
  assert.deepEqual(linesSaid('15 января 2020, в моём календаре: Dentist', files).map(({ day, text }) => `${day} ${text}`), ['2020-01-15 Dentist']);
  // Anna's birthday party is in the words of the note about Leo, and it was another day
  const notes = [...files.notes.values()].flat().map(([date, title, note], i) => ({ id: String(i), date, title, note }));
  assert.deepEqual(linesSaid(say(await ask({}, 'Когда мы познакомились с Лео?')), files, notes).map(({ day, kind, text }) => `${day} ${kind}: ${text}`), ['2021-03-14 my note: Met Leo: At Anna\'s birthday party.']);
  assert.deepEqual(linesSaid('A visit to the Dentist', files), []); // one short word with no day names nothing
});

test('a trip, a chat and a month of music are no lines of a file', () => {
  for (const kind of ['trip', 'chat', 'music', 'person', 'my note', 'my line', 'photos', 'messages']) assert.equal(listOf(kind), null, kind);
});

test('what I say is kept in plain words and read back', () => {
  for (const one of [out, { out: true, why: null }, { out: false, day: '2026-05-13', words: '' }, { out: false, day: '', words: 'A | B' }, { out: false, day: '2026-05-13', words: 'Bus' }] as Said[]) assert.deepEqual(saidOf(keptAs(one)), one);
  for (const wrong of ['', '|', 'yesterday|', 'yes']) assert.equal(saidOf(wrong), null, wrong);
  const [moved, taken] = fixesOf({ [TRAIN]: '2026-05-13|', [PIRANESI]: 'out|did not happen' });
  assert.deepEqual([fixSaid(moved), asISay(moved)], ['The file says May 14, 2026', { day: '2026-05-13', words: 'Train to Krakow' }]);
  assert.equal(fixSaid(taken), 'I took it out. I didn’t read it');
});

test('where a line comes from: one file, one of two, or this phone', () => {
  const life = new FileLife();
  const words = (kind: string, day: string, text = '') => sourceWords(sourceOf(life, kind, day, text));
  assert.equal(words('calendar', '2026-05-14'), 'From Google Calendar');
  life.gave.set('takeout-20261203.zip', new Map([['calendar events', ['2019-01-01', '2026-12-03']], ['Facebook comments', ['2019-01-01', '2020-01-01']]]));
  assert.equal(words('calendar', '2026-05-14'), 'From Google Calendar, in takeout-20261203.zip');
  life.gave.set('takeout-20250101.zip', new Map([['calendar events', ['2019-01-01', '2025-01-01']]]));
  assert.equal(words('calendar', '2026-05-14'), 'From Google Calendar, in takeout-20261203.zip');
  assert.equal(words('calendar', '2020-05-14'), 'From Google Calendar, in one of 2 files');
  assert.equal(words('comment', '2019-05-14', 'Facebook, on a photo: Nice'), 'From Facebook, in takeout-20261203.zip');
  assert.equal(words('X post', '2019-05-14'), 'From X');
  const phone = new FileLife();
  phone.itself.set('events from the calendar on this phone', ['2024-01-01', '2026-12-31']);
  assert.equal(sourceWords(sourceOf(phone, 'calendar', '2026-05-14')), 'From the calendar on this phone');
});

test('saved with what I typed, and it works on another phone', () => {
  const mine = { [TRAIN]: '2026-05-13|', [PIRANESI]: 'out|not mine' };
  const page = typedFile({ mine, notes: [], homes: [] }, [], 'Irene Brooks', TODAY);
  assert.match(page, /What I corrected/);
  assert.match(page, /The file says May 14, 2026/);
  const back = withTyped({ mine: {}, notes: [], homes: [] }, typedFrom(page)!).typed;
  assert.deepEqual(back.mine, mine);
  assert.deepEqual(lines(said(back.mine)), lines(said(mine)));
});

test('two hundred corrections take no time that can be felt', () => {
  const mine: Mine = {};
  for (const { kind, day, text } of lines(files).filter(canFix).slice(0, 200)) mine[fixKey(kind, day, text)] = 'out';
  const text = fixesText(mine);
  const from = performance.now();
  withFixes(files, text);
  assert.ok(performance.now() - from < 200);
});
