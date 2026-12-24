// How the app's small files are saved (src/core/saving.ts), on a stand-in for the phone's disk that behaves the way an
// iPhone's does: work is done a moment later, in the order it was asked, and moving a file over another takes the old
// one away first, then fails if the file to move is not there.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { keeper, type Disk } from '../src/core/saving.ts';

function phone() {
  const files = new Map<string, string>();
  const state = { writes: [] as string[], full: false };
  let line: Promise<unknown> = Promise.resolve();
  const later = <T>(work: () => T): Promise<T> => {
    const done = line.then(
      () =>
        new Promise<T>((resolve, reject) =>
          setImmediate(() => {
            try {
              resolve(work());
            } catch (error) {
              reject(error);
            }
          }),
        ),
    );
    line = done.catch(() => undefined);
    return done;
  };
  const disk: Disk = {
    exists: (file) => files.has(file),
    read: (file) =>
      later(() => {
        const text = files.get(file);
        if (text === undefined) throw new Error(`no file ${file}`);
        return text;
      }),
    write(file, text) {
      files.set(file, ''); // made empty at once, filled a moment later
      return later(() => {
        if (state.full) {
          state.full = false;
          throw new Error('no room on the phone');
        }
        files.set(file, text);
        state.writes.push(file);
      });
    },
    move: (from, to) =>
      later(() => {
        files.delete(to);
        const text = files.get(from);
        if (text === undefined) throw new Error(`"${from}" couldn't be moved because either the former doesn't exist, or the folder containing the latter doesn't exist.`);
        files.delete(from);
        files.set(to, text);
      }),
    clear: () => files.clear(),
  };
  return { disk, files, state };
}

const tick = () => new Promise<void>((resolve) => setImmediate(resolve));

/** A save the way it was done before: straight to the disk, not waiting for another save of the same file. */
async function straight(disk: Disk, name: string, value: unknown) {
  await disk.write(`${name}.next.json`, JSON.stringify(value));
  await disk.move(`${name}.next.json`, `${name}.json`);
}

test('why saves take turns: two saves of one file at once took the file away', async () => {
  const { disk } = phone();
  await straight(disk, 'mine', { a: 'kept last week' });
  const both = await Promise.allSettled([straight(disk, 'mine', { a: 1 }), straight(disk, 'mine', { a: 1, b: 2 })]);
  assert.deepEqual(both.map((one) => one.status), ['fulfilled', 'rejected']);
  assert.match(String((both[1] as PromiseRejectedResult).reason), /couldn't be moved/); // the error an iPhone reports
  assert.equal(disk.exists('mine.json'), false); // and everything kept under that name was gone
});

test('saves of one file at once: none fails, the newest is what is kept, and it is written once', async () => {
  const { disk, files, state } = phone();
  const kept = keeper(disk);
  await kept.save('mine', { a: 'kept last week' });
  state.writes = [];
  await Promise.all([kept.save('mine', { a: 1 }), kept.save('mine', { a: 1, b: 2 }), kept.save('mine', { a: 1, b: 2, c: 3 })]);
  assert.deepEqual(await kept.load('mine', null), { a: 1, b: 2, c: 3 });
  assert.deepEqual([...files.keys()], ['mine.json']);
  assert.deepEqual(state.writes, ['mine.next.json']); // the two older ones held nothing the newest doesn't
});

test('a save asked while another is still on its way waits for it, whenever it is asked', async () => {
  for (const wait of [0, 1, 2, 3, 4, 5]) {
    const { disk, files } = phone();
    const kept = keeper(disk);
    const first = kept.save('notes', ['one']);
    for (let i = 0; i < wait; i++) await tick();
    const second = kept.save('notes', ['one', 'two']);
    const third = kept.save('notes', ['one', 'two', 'three']);
    await Promise.all([first, second, third]);
    assert.deepEqual(await kept.load('notes', []), ['one', 'two', 'three'], `asked ${wait} moments later`);
    assert.deepEqual([...files.keys()], ['notes.json'], `asked ${wait} moments later`);
  }
});

test('what is saved is the value as it was when it was asked', async () => {
  const { disk } = phone();
  const kept = keeper(disk);
  const words = { a: 'first' };
  const saved = kept.save('mine', words);
  words.a = 'changed while it waited';
  await saved;
  assert.deepEqual(await kept.load('mine', null), { a: 'first' });
});

test('files of different names are saved side by side', async () => {
  const { disk, files } = phone();
  const kept = keeper(disk);
  await Promise.all([kept.save('notes', ['one']), kept.save('homes', ['Brno']), kept.save('mine', { a: 1 })]);
  assert.deepEqual([...files.keys()].sort(), ['homes.json', 'mine.json', 'notes.json']);
  assert.deepEqual(await kept.load('homes', []), ['Brno']);
});

test('a save the phone could not write fails, leaves the old file, and does not stop the next save', async () => {
  const { disk, state } = phone();
  const kept = keeper(disk);
  await kept.save('prefs', { dark: true });
  state.full = true;
  await assert.rejects(kept.save('prefs', { dark: false }), /no room/);
  assert.deepEqual(await kept.load('prefs', null), { dark: true });
  await kept.save('prefs', { dark: false });
  assert.deepEqual(await kept.load('prefs', null), { dark: false });
});

test('reading waits for a save of that file', async () => {
  const { disk } = phone();
  const kept = keeper(disk);
  void kept.save('homes', ['Brno']);
  assert.deepEqual(await kept.load('homes', []), ['Brno']);
  assert.deepEqual(await kept.load('never saved', ['nothing']), ['nothing']);
});

test('a phone that died in the middle of a save keeps what was there, or the new file if the old one was already taken away', async () => {
  const { disk, files } = phone();
  const kept = keeper(disk);
  files.set('mine.json', '{"a":1}');
  files.set('mine.next.json', '{"a":1,"b"'); // died while writing the new one
  assert.deepEqual(await kept.load('mine', {}), { a: 1 });
  files.delete('mine.json');
  files.set('mine.next.json', '{"a":1,"b":2}'); // died after the old one was taken away, before the new one was in place
  assert.deepEqual(await kept.load('mine', {}), { a: 1, b: 2 });
  files.set('mine.next.json', '{"a":1,"b"'); // nothing readable at all
  assert.deepEqual(await kept.load('mine', { none: true }), { none: true });
  await kept.save('mine', { a: 1, b: 2, c: 3 }); // the next save puts it right
  assert.deepEqual([...files], [['mine.json', '{"a":1,"b":2,"c":3}']]);
});

test('"Delete everything" waits for what is being saved, so nothing lands after it', async () => {
  for (const wait of [0, 1, 2, 3]) {
    const { disk, files } = phone();
    const kept = keeper(disk);
    await kept.save('notes', ['one']);
    void kept.save('mine', { a: 1 });
    void kept.save('notes', ['one', 'two']);
    for (let i = 0; i < wait; i++) await tick();
    assert.equal(kept.forgotten(), 0);
    await kept.forget();
    assert.equal(kept.forgotten(), 1);
    for (let i = 0; i < 10; i++) await tick(); // anything still on its way would have landed by now
    assert.equal(files.size, 0, `deleted ${wait} moments after the saves`);
    await kept.save('prefs', { dark: true }); // what is kept after it stays
    assert.deepEqual([...files.keys()], ['prefs.json']);
  }
});

test('a step that never finishes fails after the time limit, and neither "Delete everything" nor the next save waits forever', async () => {
  const { disk, files } = phone();
  const stuck: Disk = { ...disk, write: (file, text) => (text.includes('stuck') ? new Promise<void>(() => {}) : disk.write(file, text)) };
  const kept = keeper(stuck, 50);
  await assert.rejects(kept.save('mine', { a: 'stuck' }), /too long/);
  await kept.save('mine', { a: 'fine' });
  assert.deepEqual(await kept.load('mine', null), { a: 'fine' });
  void kept.save('notes', ['stuck']);
  await kept.forget(); // ends after the limit instead of never
  assert.equal(files.size, 0);
});

test('during "Delete everything" a read finds nothing and a save is dropped', async () => {
  const { disk, files } = phone();
  const kept = keeper(disk);
  await kept.save('mine', { secret: 'old' });
  void kept.save('mine', { secret: 'newer' });
  const deleting = kept.forget();
  const read = kept.load('mine', 'nothing');
  await kept.save('mine', { typed: 'while deleting' });
  await deleting;
  assert.equal(await read, 'nothing');
  assert.equal(files.size, 0);
});

test('a skipped save answers its caller with how the newer save went', async () => {
  const { disk, state } = phone();
  const kept = keeper(disk);
  const first = kept.save('prefs', { v: 1 });
  state.full = true; // the newest save will fail
  const second = kept.save('prefs', { v: 2 });
  await assert.rejects(second, /no room/);
  await assert.rejects(first, /no room/);
});

test('after a move that took the old file away and failed, the next save keeps that only good copy first', async () => {
  const { disk, files } = phone();
  const kept = keeper(disk);
  files.set('mine.next.json', '{"a":1}'); // the old file is gone, the new one never moved in
  await kept.save('mine', { a: 1, b: 2 });
  assert.deepEqual(await kept.load('mine', null), { a: 1, b: 2 });
  assert.deepEqual([...files.keys()], ['mine.json']);
});
