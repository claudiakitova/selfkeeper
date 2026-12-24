// A note of my own while I write it (src/core/note.ts): the words I typed stay as a draft until I save or clear them.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { noteDate } from '../src/core/dates.ts';
import { birthdayProblem, birthdayYear, changedDate, dateProblem, draftKey, hasWords, noteWords, onlyAsks, savedWhere, startDate, withDraft, withoutDraft, type NoteDraft } from '../src/core/note.ts';

const blank: NoteDraft = { year: '2026', month: '', day: '', title: '', text: '' };

test('typed words are kept as a draft, and going back never loses them', () => {
  const typed = { ...blank, title: 'Walked by the river' };
  const drafts = withDraft({}, draftKey(), typed, blank);
  assert.deepEqual(drafts, { new: typed }); // what the careful tester typed before tapping back is still there
  assert.deepEqual(withoutDraft(drafts, 'new'), {}); // Save or Clear drops it
  assert.deepEqual(withDraft(drafts, 'new', blank, blank), {}); // erased by hand: nothing to keep
  assert.equal(hasWords({ title: ' ', text: '\n' }), false);
});

test('a note only opened and left leaves no draft; a changed one keeps its own', () => {
  const note: NoteDraft = { year: '2024', month: '4', day: '', title: 'Met Leo', text: '' };
  assert.deepEqual(withDraft({}, draftKey('n1'), { ...note }, note), {});
  const changed = { ...note, text: 'At the book club.' };
  assert.deepEqual(withDraft({ new: { ...blank, title: 'x' } }, draftKey('n1'), changed, note), { new: { ...blank, title: 'x' }, 'note:n1': changed });
});

test('a day can be given; what is wrong with a date is said plainly', () => {
  const check = (y: string, m: string, d: string) => dateProblem(y, m, d, noteDate(y, m, d) !== null);
  assert.equal(check('2024', '4', '12'), null);
  assert.equal(check('2024', '', ''), null);
  assert.equal(check('24', '4', ''), 'Write the year with four digits, like 2019.');
  assert.equal(check('2024', '', '12'), 'Pick the month for that day too.');
  assert.equal(check('2024', '2', '30'), 'That day isn’t in that month. Check the year, month and day.');
});

test('after Save the screen says where the note is', () => {
  assert.equal(savedWhere('2024-04-12'), 'April 2024');
  assert.equal(savedWhere('2024-04'), 'April 2024');
  assert.equal(savedWhere('2019'), '2019');
});

test('a plan can be up to the end of next year; a note further ahead or long ago is refused in one sentence', () => {
  const check = (y: string, m = '', d = '') => dateProblem(y, m, d, noteDate(y, m, d) !== null, '2026-12-22');
  assert.equal(check('2027', '6', '1'), null, 'a wedding next June is a plan');
  assert.equal(check('2026', '12', '30'), null);
  assert.equal(check('2030'), 'That is too far ahead. A plan can be up to the end of 2027.');
  assert.equal(check('2099', '1', '1'), 'That is too far ahead. A plan can be up to the end of 2027.');
  assert.equal(check('1874', '5'), null, 'my family before me');
  assert.equal(check('1019'), 'That is before 1700. Check the year.');
});

test('a day still to come is asked for as a plan, any other as what happened', () => {
  for (const date of ['2026-12-24', '2027', '2027-06']) assert.equal(noteWords(date, '2026-12-23').what, 'What I plan', date);
  for (const date of ['2026-12-23', '2026-12', '2026', '2019-04', null]) assert.equal(noteWords(date, '2026-12-23').what, 'What happened', String(date));
  assert.equal(noteWords('2027-01', '2026-12-23').saved(savedWhere('2027-01')), 'My plan is in January 2027.');
});

test('a new note starts today; another year or month never keeps the rest of today', () => {
  const today = startDate('', '2026-12-22');
  assert.deepEqual(today, { year: '2026', month: '12', day: '22' });
  assert.deepEqual(startDate('2021-08', '2026-12-22'), { year: '2021', month: '8', day: '' });
  assert.deepEqual(startDate('2021', '2026-12-22'), { year: '2021', month: '', day: '' });
  assert.deepEqual(startDate('2021-08-13', '2026-12-22'), { year: '2021', month: '8', day: '13' });
  const typed = changedDate(today, { year: '199' }, today);
  assert.equal(typed.month, '12', 'still typing');
  const old = changedDate(typed, { year: '1995' }, today);
  assert.deepEqual(old, { year: '1995', month: '', day: '' });
  assert.deepEqual(changedDate(old, { year: '2026' }, today), today, 'typed back');
  assert.deepEqual(changedDate(today, { month: '3' }, today), { year: '2026', month: '3', day: '' });
  assert.deepEqual(changedDate(today, { day: '21' }, today), { year: '2026', month: '12', day: '21' });
  assert.deepEqual(changedDate({ year: '2021', month: '8', day: '13' }, { year: '2020' }, null), { year: '2020', month: '8', day: '13' }, 'a date I chose stays');
});

test('a birthday asks for its day and month only', () => {
  assert.equal(noteDate(birthdayYear('6', '3', '2026-12-24'), '6', '3'), '2026-06-03');
  assert.equal(noteDate(birthdayYear('2', '29', '2026-12-24'), '2', '29'), '2024-02-29'); // the last one there was
  assert.equal(noteDate(birthdayYear('2', '29', '2028-03-01'), '2', '29'), '2028-02-29');
  assert.equal(birthdayProblem('', '3'), 'A birthday needs its day and its month.');
  assert.equal(birthdayProblem('6', ''), 'A birthday needs its day and its month.');
  assert.equal(birthdayProblem('6', '31'), 'That day isn’t in that month.');
});

test('a note with nothing but my question is not an answer', () => {
  const asked = 'What is my blood type';
  assert.ok(onlyAsks(asked, `${asked} `, ' '));
  assert.ok(!onlyAsks(asked, asked, 'A positive'), 'the answer is under it');
  assert.ok(!onlyAsks(asked, 'My blood type is A positive', ''), 'the answer took its place');
  assert.ok(!onlyAsks(null, asked, ''), 'a note I began myself');
});
