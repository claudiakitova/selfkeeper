// "Dad died" names nobody: when one of my people is my dad, the note asks right after it is saved whether it was him (over.ts: meantBy).
// Made up, like everybody in the tests.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildLife, type Note } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { meantBy, withDied, wroteTheyDied } from '../src/core/over.ts';
import { askGone } from '../src/core/people.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';

const note = (date: string, title: string, more = ''): Note => ({ id: `${date} ${title}`, date, title, note: more });
function asked(notes: Note[], roles: Record<string, string>, more: Mine = {}, day = notes[0].date) {
  const files = new FileLife();
  for (const name of [...Object.keys(roles), 'Anna Berg']) for (const at of ['2017-03-02', '2017-04-08', '2018-05-01', '2018-11-20']) {
    files.message(at, name, false);
    files.message(at, name, true);
    files.replies.push([at, name, 'The soup was good', 'I made too much again', at]);
  }
  const life = buildLife([], notes, [], new Towns(''), files);
  const mine: Mine = { ...Object.fromEntries(Object.entries(roles).map(([name, is]) => [mineKey.personIs(name), is])), ...more };
  const seen = withDied(mine, life, files);
  const who = meantBy(life.people, seen, day);
  return who ? { name: who.name, words: askGone(who, wroteTheyDied(seen, who.name)!) } : null;
}

test('"Dad died" asks about the one who is my dad', () => {
  for (const [title, is, said] of [['Dad died', 'my dad', 'my dad'], ['Папа умер', 'мой папа', '']]) {
    const found = asked([note('2019-02-11', title)], { 'Michael Hill': is });
    assert.equal(found?.name, 'Michael Hill', title);
    assert.equal(found?.words.ask, 'Was that Michael?', title);
    if (said) assert.match(found?.words.said ?? '', /^On Feb 11, 2019 I wrote that my dad died\.$/);
  }
  assert.equal(asked([note('2019', 'Dad died')], { 'Michael Hill': 'my dad' })?.name, 'Michael Hill', 'with the year alone');
});

test('it asks about nobody else, and never twice', () => {
  const dad = { 'Michael Hill': 'my dad' };
  assert.equal(asked([note('2019-02-11', 'Grandpa died')], dad), null, 'somebody else');
  assert.equal(asked([note('2019-02-11', 'Dad cooked for us')], dad), null, 'nobody');
  assert.equal(asked([note('2019-02-11', 'Dad died')], dad, { [mineKey.personGone('Michael Hill')]: 'yes' }), null, 'I marked him already');
  assert.equal(asked([note('2019-02-11', 'Dad died')], dad, { [mineKey.personNotDied('Michael Hill')]: '2027-01-01' }), null, 'I said it was not him');
  assert.equal(asked([note('2019-02-11', 'Dad died'), note('2020-05-01', 'A walk')], dad, {}, '2020-05-01'), null, 'another note of mine');
});
