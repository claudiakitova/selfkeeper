// A year later (src/core/stay.ts): how many of the people I wrote with still wrote with me twelve months on.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { inTen, oftenWords, someAlone, someWords, STAY_LIMITS, stayNote, yearLater } from '../src/core/stay.ts';

const towns = new Towns('');
const monthOf = (n: number) => `${2020 + Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
const TODAY = '2026-12-10';
const LAST = 82; // November 2026

/** `chats`: for each person, the months we wrote in, counted from January 2020; six messages in each, on the 5th and the 28th. */
function lifeOf(chats: Record<string, (month: number) => boolean>, last = LAST) {
  const files = new FileLife();
  for (const [name, wrote] of Object.entries(chats)) {
    for (let month = 0; month <= last; month += 1) if (wrote(month)) for (let n = 0; n < 6; n += 1) files.message(`${monthOf(month)}-${n < 3 ? '05' : '28'}`, name, n % 2 === 0);
  }
  return buildLife([], [], [], towns, files);
}
const every = () => true;
const people = (n: number, wrote: (month: number) => boolean, name = 'Person') => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${name} ${String.fromCharCode(65 + i)}`, wrote]));

test('those I wrote with in 9 of 12 months or more, and in 4 to 8, each with who still wrote a year later', () => {
  const life = lifeOf({ Rita: every, ...people(5, every, 'Stay'), ...people(6, (m) => m < 40, 'Left'), ...people(9, (m) => m % 12 < 5, 'Summer') });
  const found = yearLater(life, {}, TODAY)!;
  assert.equal(found.often!.people, 12);
  // looked at from November 2025 back, every three months; the six who left were there until April 2023
  const looks = Array.from({ length: 21 }, (_, i) => LAST - 12 - i * 3).filter((at) => at >= 11);
  assert.equal(found.often!.all, looks.reduce((n, at) => n + 6 + (at <= 40 ? 6 : 0), 0));
  assert.equal(found.often!.yes, looks.reduce((n, at) => n + 6 + (at + 10 < 40 ? 6 : 0), 0));
  assert.equal(found.some!.people, 9);
  assert.equal(found.until, '2026-11');
  assert.equal(found.from, monthOf(looks.at(-1)! - 11));
});

test('two years of chats and enough people, else nothing', () => {
  assert.equal(yearLater(lifeOf(people(12, every), 20), {}, '2021-10-10'), null, 'under two years');
  assert.equal(yearLater(lifeOf(people(5, every)), {}, TODAY), null, 'with five people it would be about someone I can guess');
  const one = yearLater(lifeOf(people(9, every)), {}, TODAY)!;
  assert.ok(one.often && !one.some);
  assert.equal(yearLater(buildLife([], [], [], towns), {}, TODAY), null);
});

test('it ends where my chats end, and a copy that ends sooner says nobody stopped writing', () => {
  const life = lifeOf(people(12, every), 60);
  const found = yearLater(life, {}, TODAY)!;
  assert.equal(found.until, monthOf(60));
  assert.equal(found.often!.yes, found.often!.all);
  // three chats whose copies end in the middle of 2025 while the others go on
  const cut = lifeOf({ ...people(12, every), ...people(3, (m) => m <= 66, 'Cut') });
  const ends = new Map([...cut.people.map(({ name }): [string, string] => [name, name.startsWith('Cut') ? `${monthOf(66)}-28` : `${monthOf(LAST)}-28`])]);
  const known = yearLater(cut, {}, TODAY, ends)!;
  assert.equal(known.often!.yes, known.often!.all);
  assert.ok(yearLater(cut, {}, TODAY)!.often!.yes < yearLater(cut, {}, TODAY)!.often!.all, 'without the ends it would look so');
});

test('whoever has died is not somebody who stopped writing; nor is a group, a number or a shop counted', () => {
  const life = lifeOf({ ...people(9, every), Ada: (m) => m < 40, 'Choir (group)': (m) => m < 40, 'an unknown number': (m) => m < 40, 'Harbor Bank': (m) => m < 40 });
  const share = (mine: Mine) => yearLater(life, mine, TODAY)!.often!;
  assert.equal(share({}).people, 10);
  assert.ok(share({}).yes < share({}).all);
  const gone = share({ [mineKey.personGone('Ada')]: 'May 2023' });
  assert.deepEqual([gone.people, gone.yes === gone.all], [9, true]);
});

test('the words: a share in ten, about nobody by name', () => {
  assert.equal(oftenWords({ yes: 74, all: 121 }), 'Of the people I wrote with in 9 or more months of a year, about six in ten still wrote with me a year later.');
  assert.equal(someWords({ yes: 31, all: 98 }), 'Of those with 4 to 8 months, about three in ten.');
  assert.equal(someAlone({ yes: 1, all: 98 }), 'Of the people I wrote with in 4 to 8 months of a year, fewer than one in ten still wrote with me a year later.');
  assert.match(oftenWords({ yes: 99, all: 100 }), /nearly everyone still wrote/);
  assert.deepEqual(inTen({ yes: 99, all: 100 }), { yes: 9, all: 10 });
  assert.deepEqual(inTen({ yes: 100, all: 100 }), { yes: 10, all: 10 });
  assert.match(STAY_LIMITS, /nobody can tell from this who stays\. Calls/);
  assert.match(stayNote({ from: '2019-02', until: '2026-11' }), /from February 2019 to November 2026/);
});
