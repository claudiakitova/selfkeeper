// Marks of what I took out (src/core/markof.ts): the same for the same words, unreadable, and put in place of the copies older versions kept.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { goodMark, markOf, quoteMark, withoutCopies } from '../src/core/markof.ts';
import type { Mine } from '../src/core/mine.ts';
import { typedFile, typedFrom } from '../src/core/typed.ts';

test('a mark is the same for the same words, and another one for any other', () => {
  assert.equal(markOf('Leo wrote: love you'), markOf('Leo wrote: love you'));
  const many = Array.from({ length: 20000 }, (_, n) => markOf(`calendar 2027-02-${n} Dentist`));
  assert.equal(new Set(many).size, many.length);
  assert.ok(many.every((one) => /^#[0-9a-z]{4,11}$/u.test(one)));
  assert.notEqual(markOf('Мама'), markOf('мама'));
});

const OLD: Mine = {
  'good-not:w:Leo Hart\nlove you': 'Leo wrote: “Love you”', 'good-not:m:I love the rain\nand the sea': 'I wrote: “I love the rain”', 'good-not:p:ph://12': 'A photo, Lisbon, Jul 2, 2025',
  'good-not:t:2025-07-02': 'Lisbon, Jul 2025, 4 days', 'think-not:2024-03-01\nI want a garden.': 'I want a garden.', 'about-not:matters': 'What matters to me: I want a garden.', 'day:2027-01-05': 'Rain all day',
};
test('the words older versions kept give way to marks that hide the same things, once', () => {
  const now = withoutCopies(OLD);
  assert.doesNotMatch(JSON.stringify(now), /Leo|love|Lisbon|garden/u);
  assert.deepEqual(Object.keys(now).sort(), [
    'about-not:matters', 'day:2027-01-05', `good-not:${goodMark('m:I love the rain\nand the sea')}`, `good-not:${goodMark('w:Leo Hart\nlove you')}`, 'good-not:p:ph://12', 'good-not:t:2025-07-02',
    `think-not:${quoteMark('2024-03-01', 'I want a garden.')}`].sort());
  assert.equal(now['about-not:matters'], markOf('What matters to me: I want a garden.'));
  assert.equal(now['day:2027-01-05'], 'Rain all day');
  assert.equal(withoutCopies(now), now, 'the second time there is nothing to do');
});

test('a file from another phone brings no words of a chat, and none of the marks the app makes itself', () => {
  const file = typedFile({ mine: { ...OLD, 'maybegone:Leo Hart': 'died', 'hurtsme:Leo Hart': 'yes', 'wrotegone:Leo Hart': '2024-03-04|' }, notes: [], homes: [] }, [], null, '2027-01-05');
  const mine = typedFrom(file)?.mine ?? {};
  assert.deepEqual(mine, withoutCopies(OLD));
});
