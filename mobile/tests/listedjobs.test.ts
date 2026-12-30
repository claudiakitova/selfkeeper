// Jobs that my list has in one line each, with a year alone (src/core/workedat.ts, myjobs.ts), and a contact saved by whose boyfriend he is
// (names.ts: itself). Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sameName } from '../src/core/again.ts';
import { itself } from '../src/core/names.ts';
import { everyJob } from '../src/core/workedat.ts';

test('a job told in one line has its years', () => {
  const line = (day: string, text: string) => ({ day, kind: 'LinkedIn' as const, text });
  const jobs = everyJob([line('2003', 'Harbor Lights: clerk, then head clerk, from 2003 to Sep 2008'), line('2010-03', 'Blue Kite: owner, from Mar 2010 to 2014'), line('2015-02', 'Started as teacher at Hill School'), line('2015-06', 'Left Hill School')]);
  assert.deepEqual(jobs.map(({ at, as, from, until, left }) => [at, as, from, until, left]), [
    ['Harbor Lights', 'clerk, then head clerk', 2003 * 12, 2008 * 12 + 8, '2008-09'], ['Blue Kite', 'owner', 2010 * 12 + 2, 2014 * 12 + 11, '2014'], ['Hill School', 'teacher', 2015 * 12 + 1, 2015 * 12 + 5, '2015-06'],
  ]);
});
test('a contact saved by whose they are is that person, and nobody of mine', () => {
  for (const [name, own] of [["Omar, Vera's boyfriend", 'Omar'], ["Zoe Leo's mom", 'Zoe'], ['Аня мама Лёши', 'Аня'], ["Leo's mom", "Leo's mom"], ['Leo Hart', 'Leo Hart'], ['Мама', 'Мама'], ['Аня Мамаева', 'Аня Мамаева']] as [string, string][]) assert.equal(itself(name), own, name);
  assert.equal(sameName("Omar, Vera's boyfriend", 'boyfriend'), false);
  assert.equal(sameName("Omar, Vera's boyfriend", 'Vera'), false);
  assert.equal(sameName("Omar, Vera's boyfriend", 'Omar'), true);
});
