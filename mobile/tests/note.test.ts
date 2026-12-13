// A note of my own while I write it (src/core/note.ts): the words I typed stay as a draft until I save or clear them.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { noteDate } from '../src/core/dates.ts';
import { dateProblem, draftKey, hasWords, savedWhere, withDraft, withoutDraft, type NoteDraft } from '../src/core/note.ts';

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
