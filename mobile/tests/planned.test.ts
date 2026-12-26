// Which notes are plans, and what becomes of a plan once its day is over (src/core/planned.ts). Run with npm test.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildLife, type Note } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { plans } from '../src/core/moments.ts';
import { storyOf } from '../src/core/own.ts';
import { byPage, didItHappen, keptAsMine, keptOn, lived, noDayId, plannedFor, savedByMe, toCome } from '../src/core/planned.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { memories, memoryWords } from '../src/core/thisday.ts';
import { themesIn } from '../src/core/themes.ts';
import { upcoming } from '../src/core/today.ts';

const towns = new Towns('');
const idOn = (year: number, month: number, day: number) => `${new Date(year, month - 1, day, 12).getTime().toString(36)}abcdef`;
const note = (id: string, date: string, title: string): Note => ({ id, date, title, note: '' });
const EXHIBITION = note('noday-2026-11-24:exhibition:Mom', '2027-01-09', 'The exhibition with Mom');
const TALLINN = note('place-Tallinn', '2027-02', 'A trip to Tallinn');
const lifeOf = (notes: Note[], today: string) => buildLife([], lived(notes, today), [], towns, new FileLife());

test('the day a note was first kept is read from its id', () => {
  assert.equal(keptOn(idOn(2027, 1, 5)), '2027-01-05');
  for (const id of ['', 'n1', 'noday-x', 'place-Tallinn', 'theme:cello:2027-01-10', '2024-01-01 Met Leo', 'zzzzzzzzzzzz', 'aaaaaaaaaaaa']) assert.equal(keptOn(id), null, id);
});

test('a plan is still a plan on its own day, and a month\'s until the month is over', () => {
  const dentist = note(idOn(2027, 1, 5), '2027-01-09', 'Dentist');
  const snow = note(idOn(2027, 1, 9), '2027-01-09', 'First snow');
  const all = [EXHIBITION, dentist, snow, TALLINN, note(idOn(2026, 12, 1), '2027', 'Learn to sail'), note('file1', '2027-01-09', 'From a file')];
  const on = (day: string) => plans(lifeOf(all, day), day).map(({ title }) => title);
  assert.deepEqual(on('2027-01-08').sort(), ['A trip to Tallinn', 'Dentist', 'First snow', 'From a file', 'The exhibition with Mom']);
  assert.deepEqual(on('2027-01-09').sort(), ['A trip to Tallinn', 'Dentist', 'The exhibition with Mom']);
  assert.deepEqual(on('2027-01-10'), ['A trip to Tallinn']);
  assert.deepEqual([on('2027-02-01'), on('2027-02-28'), on('2027-03-01')], [['A trip to Tallinn'], ['A trip to Tallinn'], []]);
  assert.equal(toCome(note(idOn(2027, 2, 3), '2027-02', 'A quiet month'), '2027-02-10'), false, 'about this month, written in it');
  const next = upcoming(lifeOf(all, '2027-01-09'), '2027-01-09', 5).map(({ text, when }) => `${text}, ${when}`);
  assert.deepEqual(next, ['Dentist, plan · today', 'The exhibition with Mom, plan · today']);
  // a month's plan leaves the first place to what has a day
  const soon = upcoming(lifeOf([TALLINN, note(idOn(2027, 2, 1), '2027-02-05', 'Dinner with Leo')], '2027-02-03'), '2027-02-03', 2).map(({ text }) => text);
  assert.deepEqual(soon, ['Dinner with Leo', 'A trip to Tallinn']);
});

test('a plan these pages wrote is never told as something that happened', () => {
  const mine: Mine = {};
  const story = (notes: Note[], today: string) => JSON.stringify([...storyOf(lifeOf(notes, today), mine, [], [], today).life.months.values()].map(({ notes }) => notes));
  for (const day of ['2027-01-09', '2027-01-10', '2027-06-01']) assert.ok(!story([EXHIBITION], day).includes('exhibition'), day);
  for (const day of ['2027-02-01', '2027-03-01']) assert.ok(!story([TALLINN], day).includes('Tallinn'), day);
  // "Yes, it did" makes it a note like any other
  assert.ok(story([{ ...EXHIBITION, id: idOn(2027, 1, 10) }], '2027-01-10').includes('exhibition'));
  const notes = [note(idOn(2027, 1, 5), '2027-01-09', 'Dentist')];
  assert.equal(lived(notes, '2027-01-10'), notes, 'the same list, so that nothing is worked out again');
  // one I typed myself is a plan on its day, and a note of mine the day after
  assert.deepEqual(['2027-01-08', '2027-01-09', '2027-01-10'].map((day) => story(notes, day).includes('Dentist')), [false, false, true]);
  assert.ok(story([note(idOn(2027, 1, 9), '2027-01-09', 'First snow')], '2027-01-09').includes('First snow'));
  assert.deepEqual([noDayId(EXHIBITION), noDayId(TALLINN)], ['2026-11-24:exhibition:Mom', null]);
  assert.deepEqual([EXHIBITION, TALLINN, note('theme:cello:2027-01-10', '2027-01-10', 'The cello again')].map(byPage), [true, true, true]);
  assert.equal(byPage(note('shifted:Mom:2026', '2026', 'x')), false, 'a change I kept did happen');
});

test('a plan with words of mine in it is a note of mine like any other', () => {
  const today = '2027-01-20';
  const shows = (note: Note, on: string) => lived([note], on).length === 1;
  const saved = (change: Partial<Note>, was = TALLINN) => savedByMe(was, { ...was, ...change }, today);
  // my words, another title, a day that is over: it stays when its time is over, and Me doesn't ask about it
  for (const change of [{ note: 'The ferry leaves at eight' }, { title: 'Tallinn with Leo' }, { date: '2027-01-18' }, { date: today }]) {
    const mine = saved(change);
    assert.equal(mine.own, true, JSON.stringify(change));
    assert.ok(shows(mine, '2027-06-01'), JSON.stringify(change));
    assert.equal(didItHappen([mine], {}, '2027-03-01', () => true), null);
  }
  assert.ok(shows({ ...TALLINN, note: 'Kept before there was a mark for it' }, '2027-06-01'));
  // only another day to come: it is still the page's plan, and the page asks whether it happened
  const moved = saved({ date: '2027-02-12' });
  assert.deepEqual(moved, { ...TALLINN, date: '2027-02-12' });
  assert.deepEqual([shows(moved, '2027-02-12'), shows(moved, '2027-02-13')], [true, false]);
  assert.equal(didItHappen([moved], {}, '2027-02-13', () => true)?.id, TALLINN.id);
  // once mine it stays mine, and until its day it is still a plan
  assert.equal(savedByMe(saved({ title: 'Tallinn with Leo' }), { ...TALLINN, title: 'Tallinn with Leo', date: '2027-03' }, today).own, true);
  assert.equal(toCome(saved({ note: 'The ferry leaves at eight' }), '2027-02-10'), true);
  // any other note is saved as it is
  const dentist = note(idOn(2027, 1, 5), '2027-01-09', 'Dentist');
  assert.deepEqual(savedByMe(dentist, { ...dentist, note: 'At nine' }, today), { ...dentist, note: 'At nine' });
  assert.deepEqual(savedByMe(undefined, dentist, today), dentist);
});

test('a page that takes its plan back, or plans the same again, keeps what I wrote into it', () => {
  const mine: Note = { ...TALLINN, note: 'The ferry leaves at eight', own: true };
  const kept = keptAsMine([EXHIBITION, mine], TALLINN.id, 'new');
  assert.deepEqual(kept, { ...TALLINN, note: 'The ferry leaves at eight', id: 'new' });
  assert.equal(byPage(kept!), false);
  assert.equal(keptAsMine([EXHIBITION, TALLINN], TALLINN.id, 'new'), null, 'nothing of mine in it');
  assert.equal(keptAsMine([EXHIBITION], TALLINN.id, 'new'), null);
});

test('in words', () => {
  assert.deepEqual([plannedFor(EXHIBITION, '2027-01-10'), plannedFor(EXHIBITION, '2027-01-12'), plannedFor(TALLINN, '2027-03-02')], ['Planned for yesterday', 'Planned for January 9', 'Planned for February']);
});

test('what I let rest does not come up among the memories, and comes back when I bring it back', () => {
  const [cello] = themesIn('First whole song on the cello');
  assert.ok(cello);
  const life = buildLife([], [note('a', '2025-03-02', 'First whole song on the cello. Slow, but whole.'), note('b', '2024-03-02', 'Dinner on the balcony, first warm day')], [], towns, new FileLife());
  const first = (mine: Mine) => memories(life, '2027-03-02', () => undefined, [], JSON.parse(memoryWords(mine, '2027-03-02'))).cards.map(({ title }) => title);
  assert.ok(first({}).some((title) => title.includes('cello')));
  assert.deepEqual(first({ [`theme:${cello}:done`]: '2027-01-08' }), ['Dinner on the balcony, first warm day']);
});
