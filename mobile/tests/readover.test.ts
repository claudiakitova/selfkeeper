// What my lines say has ended or who has died is read once from all of them (over.ts). Reading ahead does it with stops, so that the page
// moves while it goes on; a question does it in one go. Both must say the same, also when the question comes in the middle.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import { buildLife, type Life, type Note } from '../src/core/life.ts';
import { over, readOver, withDied } from '../src/core/over.ts';
import { FileLife } from '../src/core/readers.ts';
import { lifeOf, towns, type Made } from './small.ts';

const PLAIN = ['Bought a red kayak', 'Swam across the lake', 'The lamp broke again', 'Купила новый чайник', 'Гуляли у реки до ночи'];
const TOLD: [string, string][] = [['2021-03-04', 'Hugo died this morning'], ['2021-06-01', 'Vera and I broke up'], ['2022-02-10', 'I quit my job at the bakery'], ['2022-05-06', 'Умер мой кот Тиша'], ['2023-09-09', 'I miss Hugo so much']];
const day = (i: number) => `${2015 + (i % 9)}-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`;

/** `n` everyday lines of each kind with the few that tell something among them. */
function lived(n: number): [Life, FileLife] {
  const files = new FileLife();
  for (const name of ['Hugo Lind', 'Vera Holm', 'Mom']) files.people.set(name, { first: '2015-01-01', last: '2023-12-01', messages: 100, mine: 50 });
  const notes: Note[] = [...Array.from({ length: n }, (_, i): [string, string] => [day(i), PLAIN[i % PLAIN.length]]), ...TOLD].map(([date, title], i) => ({ id: `n${i}`, date, title, note: '' }));
  for (let i = 0; i < n; i++) files.replies.push([day(i), i % 2 ? 'Vera Holm' : 'Mom', 'is the soup ready', PLAIN[i % PLAIN.length]]);
  files.replies.push(['2021-03-05', 'Vera Holm', 'how are you', 'Hugo died yesterday'], ['2020-01-02', 'Mom', 'Mija, grandma passed this morning', 'coming home']);
  files.said.push(['2020-01-03', 'Mom', 'Mom', 'the funeral of your grandma is on Friday']);
  return [buildLife([], notes, [], towns, files), files];
}
const says = ([life, files]: [Life, FileLife]) => ({
  marks: withDied({}, life, files),
  died: ['Hugo', 'Vera', 'Тиша', 'Grandma'].map((who) => over(life, files, {}).died([who], '2019-01-01')),
});
const steps = (its: Generator<void, void>) => { let n = 0; while (!its.next().done) n++; return n; };

test('with stops it says the same as in one go', () => {
  const [once, slowly] = [lived(900), lived(900)];
  steps(readOver(...slowly));
  const said = says(once);
  assert.ok(said.died.includes(true) && Object.keys(said.marks).length > 0);
  assert.deepEqual(says(slowly), said);
});

test('a question in the middle of it gets the same, and the rest changes nothing', () => {
  const [once, broken] = [lived(900), lived(900)];
  const its = readOver(...broken);
  for (let i = 0; i < 10; i++) its.next();
  assert.deepEqual(says(broken), says(once));
  steps(its);
  assert.deepEqual(says(broken), says(once));
  assert.equal(steps(readOver(...broken)), 0); // read once
});

test('it stops the more often the more lines there are', () => {
  const [few, many] = [steps(readOver(...lived(500))), steps(readOver(...lived(5000)))];
  assert.ok(few >= 25, `${few} stops`);
  assert.ok(many >= few * 8, `${few} stops, and ${many} with ten times the lines`);
});

test('reading ahead has it done with these stops before the first question', async () => {
  const made: Made = { notes: [...PLAIN.map((title, i): [string, string] => [day(i), title]), ...TOLD], people: ['Hugo Lind'] };
  const life = lifeOf(made);
  let read = 0;
  const { readAhead } = await import('../src/core/readahead.ts');
  const its = readAhead({ ...life, readOver: function* () { read++; yield; } });
  while (!its.next().done);
  assert.equal(read, 1);
  assert.equal((await firstAnswer('when did i buy the kayak', life)).reply.kind, 'answer');
});
