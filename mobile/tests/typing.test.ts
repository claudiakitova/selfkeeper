// What I'm typing in fields that share a store (src/core/typing.ts): My story has a name field and a lines field for
// every chapter on the screen, all of them kept in two files.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { type Typing } from '../src/core/about.ts';
import { typingKeeper } from '../src/core/typing.ts';

const NAMES = 'chapter-name-typing';

/** A stand-in for the phone: what is kept, every save asked of it, and how often a store was read. */
function phone(start: Record<string, unknown> = {}) {
  const files = new Map<string, unknown>(Object.entries(start));
  const saves: [string, Typing][] = [];
  const reads: string[] = [];
  let forgets = 0;
  return {
    files,
    saves,
    reads,
    deleteEverything() {
      forgets += 1;
      files.clear();
    },
    disk: {
      async load(name: string) {
        reads.push(name);
        return (files.get(name) ?? {}) as Typing;
      },
      save(name: string, typing: Typing) {
        saves.push([name, typing]);
        files.set(name, typing);
      },
      forgotten: () => forgets,
    },
  };
}

test('opening a screen with a field for every chapter reads the store once and writes nothing', async () => {
  const kept = phone();
  const typing = typingKeeper(kept.disk);
  const fields = await Promise.all(['1999', '2011', '2019', '2023'].map(() => typing.open(NAMES, false)));
  // what every field does a moment after the screen opens, and again when it closes: keep its words as they are
  fields.forEach((field, i) => field.keep(['1999', '2011', '2019', '2023'][i], '', ''));
  fields[2].keep('2019', 'The Berlin years', 'The Berlin years'); // a name already saved is not typing either
  assert.deepEqual(kept.saves, []);
  assert.deepEqual(kept.reads, [NAMES]);
});

test('words typed in two chapters before saving either are both kept', async () => {
  const kept = phone();
  const typing = typingKeeper(kept.disk);
  const [school, berlin, quiet] = await Promise.all([typing.open(NAMES, false), typing.open(NAMES, false), typing.open(NAMES, false)]);
  berlin.keep('2019', 'The Berlin years', '');
  school.keep('2011', 'School', '');
  assert.deepEqual(kept.files.get(NAMES), { '2019': 'The Berlin years', '2011': 'School' });
  // the screen closes: every field keeps its words once more, also the one I never typed in
  quiet.keep('1999', '', '');
  berlin.keep('2019', 'The Berlin years', '');
  school.keep('2011', 'School', '');
  assert.deepEqual(kept.files.get(NAMES), { '2019': 'The Berlin years', '2011': 'School' });
  assert.equal(kept.saves.length, 2); // one for each change, none for closing
  assert.equal(berlin.left('2011'), 'School'); // one copy for all of them
});

test('saving one chapter forgets its own typing and nobody else\'s', async () => {
  const kept = phone({ [NAMES]: { '2019': 'The Berlin years', '2011': 'School' } });
  const typing = typingKeeper(kept.disk);
  const [school, berlin] = await Promise.all([typing.open(NAMES, false), typing.open(NAMES, false)]);
  assert.equal(berlin.left('2019'), 'The Berlin years'); // what I left typed comes back
  assert.equal(berlin.left('1999'), null);
  berlin.done('2019');
  assert.deepEqual(kept.files.get(NAMES), { '2011': 'School' });
  berlin.done('2019'); // nothing of it left: nothing to write
  school.keep('2011', '  ', ''); // erased by hand
  assert.deepEqual(kept.files.get(NAMES), {});
  assert.equal(kept.saves.length, 2);
});

test('another store is another file', async () => {
  const kept = phone();
  const typing = typingKeeper(kept.disk);
  const name = await typing.open(NAMES, false);
  const lines = await typing.open('chapter-text-typing', false);
  name.keep('2019', 'The Berlin years', '');
  lines.keep('2019', 'I moved in January.', '');
  assert.deepEqual([...kept.files], [[NAMES, { '2019': 'The Berlin years' }], ['chapter-text-typing', { '2019': 'I moved in January.' }]]);
});

test('on the made-up life what I type is shared by its fields and never written to the phone', async () => {
  const kept = phone();
  const typing = typingKeeper(kept.disk);
  const [one, two] = await Promise.all([typing.open(NAMES, true), typing.open(NAMES, true)]);
  one.keep('2019', 'The Berlin years', '');
  assert.equal(two.left('2019'), 'The Berlin years');
  two.done('2019');
  assert.equal(one.left('2019'), null);
  assert.deepEqual(kept.saves, []);
  assert.deepEqual(kept.reads, []);
  one.keep('2019', 'Typed on the made-up life', '');
  assert.equal((await typing.open(NAMES, false)).left('2019'), null); // my own life never sees it
});

test('after "Delete everything" nothing typed before it is written back', async () => {
  const kept = phone();
  const typing = typingKeeper(kept.disk);
  const before = await typing.open(NAMES, false);
  before.keep('2019', 'The Berlin years', '');
  kept.deleteEverything();
  before.keep('2019', 'The Berlin years, and more', ''); // the old screen closing afterwards
  before.done('2019');
  assert.equal(kept.files.size, 0);
  assert.equal(kept.saves.length, 1); // only the one from before the delete
  const after = await typing.open(NAMES, false); // a field of the life I add next
  assert.equal(after.left('2019'), null);
  after.keep('2021', 'A new start', '');
  assert.deepEqual(kept.files.get(NAMES), { '2021': 'A new start' });
  before.keep('2019', 'still open somewhere', '');
  assert.deepEqual(kept.files.get(NAMES), { '2021': 'A new start' });
});

test('a store the phone cannot read, or that holds something else, starts empty', async () => {
  for (const broken of [null, 'words', ['a', 'list'], 7]) {
    const kept = phone({ [NAMES]: broken });
    const field = await typingKeeper(kept.disk).open(NAMES, false);
    assert.equal(field.left('2019'), null);
    field.keep('2019', 'The Berlin years', '');
    assert.deepEqual(kept.files.get(NAMES), { '2019': 'The Berlin years' });
  }
  const failing = phone();
  failing.disk.load = async () => {
    throw new Error('unreadable');
  };
  const field = await typingKeeper(failing.disk).open(NAMES, false);
  assert.equal(field.left('2019'), null);
});
