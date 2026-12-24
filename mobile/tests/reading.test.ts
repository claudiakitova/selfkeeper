// A file too heavy to read never locks me out (core/reading.ts). The phone here is a disk that outlives the app: the app
// "closes" by never coming back from what it was doing, as a phone that ends it gives it no error to catch.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { zipSync, strToU8 } from 'fflate';

import { Towns } from '../src/core/places.ts';
import {
  aboutFile, again, atStart, HOLDS, isTemporaryCopy, NOT_READ, NOT_READING, open, outdated, readingFrom, readSafely, readsAtStart, room,
  takeZip, temporaryFolder, TOO_BIG, TOO_MUCH, waits, whyNot, type Added, type Reading,
  nameFor,
  renumbered,
} from '../src/core/reading.ts';
import { FileLife, HTML, lifeFromJson, lifeToJson, READERS, readFiles, type Counter } from '../src/core/readers.ts';
import { keeper, type Disk } from '../src/core/saving.ts';
import { listZip, readZipEntry, TooBig } from '../src/core/zip.ts';
import { bufferSource } from './walk.ts';

const towns = new Towns('');
const chat = (who: string) => `01/02/2024, 10:00 - ${who}: Hello\n01/02/2024, 10:01 - Irene: Hi ${who}\n`;

/** The phone's storage: what is on it stays when the app closes. */
class Phone {
  files = new Map<string, string>();
  disk: Disk = {
    exists: (file) => this.files.has(file),
    read: async (file) => this.files.get(file) as string,
    write: async (file, text) => void this.files.set(file, text),
    move: async (from, to) => {
      this.files.set(to, this.files.get(from) as string);
      this.files.delete(from);
    },
    clear: () => this.files.clear(),
  };
}

const forever = new Promise<never>(() => undefined);

/** One run of the app on a phone, doing what ui/LifeContext.tsx does. `closesAt` is the file that is too heavy, or
 * 'show' for a life too heavy to put on screen. */
class App {
  kept;
  list: Added[] = [];
  state: Reading = NOT_READING;
  screen: FileLife | null = null;
  opened = false;
  reads: string[] = [];
  phone: Phone;
  closesAt: string | null;
  constructor(phone: Phone, closesAt: string | null = null) {
    this.phone = phone;
    this.closesAt = closesAt;
    this.kept = keeper(phone.disk);
  }
  async write(state: Reading) {
    this.state = state;
    await this.kept.save('reading', state);
  }
  async start(readers = READERS) {
    this.list = await this.kept.load<Added[]>('downloads', []);
    const cached = await this.kept.load<{ readers?: number } | null>('files-life', null);
    const was = readingFrom(await this.kept.load('reading', null));
    this.state = atStart(was, this.list);
    if (was.at) await this.write(this.state);
    if (cached) this.screen = lifeFromJson(cached);
    this.opened = true; // from here every screen can be reached, Settings too
    if (readsAtStart(this.state, this.list, cached ? (cached.readers ?? 0) : null, readers)) await this.read(readers);
  }
  async read(readers = READERS) {
    await readSafely(this.state, this.list, {
      write: (state) => this.write(state),
      read: (some, at) =>
        readFiles(
          some.map((one) => ({
            name: `WhatsApp Chat with ${one.label}.txt`,
            read: async () => {
              await at(one);
              this.reads.push(one.label);
              if (one.label === this.closesAt) await forever;
              return strToU8(chat(one.label));
            },
          })),
          ['Irene'],
          towns,
        ),
      show: async (life) => {
        if (this.closesAt === 'show') await forever;
        this.screen = life;
      },
      keep: (life) => this.kept.save('files-life', { ...(lifeToJson(life) as object), readers }),
      gone: () => false,
    });
  }
  async add(...labels: string[]) {
    for (const label of labels) {
      await this.write({ ...this.state, at: { id: `id-${label}`, label }, begun: [], lost: null });
      if (this.closesAt === `taking in ${label}`) await forever;
      await this.write({ ...this.state, fresh: [...this.state.fresh, `id-${label}`] });
      this.list = [...this.list, { id: `id-${label}`, label }];
      await this.kept.save('downloads', this.list);
    }
    await this.read();
  }
  people = () => [...(this.screen?.people.keys() ?? [])].sort();
}

/** Runs until the work is done, or until nothing moves anymore because the app closed. */
async function until(work: Promise<unknown>): Promise<'done' | 'closed'> {
  return Promise.race([work.then(() => 'done' as const), new Promise<'closed'>((resolve) => setTimeout(() => resolve('closed'), 60))]);
}
async function run(phone: Phone, closesAt: string | null, work: (app: App) => Promise<unknown>) {
  const app = new App(phone, closesAt);
  const how = await until(app.start().then(() => work(app)));
  return { app, how };
}
const nothing = async () => undefined;

test('a file too heavy at first add: the next start opens, leaves it alone and says which it was', async () => {
  const phone = new Phone();
  assert.equal((await run(phone, null, (app) => app.add('Anna'))).how, 'done');
  assert.equal((await run(phone, 'Heavy', (app) => app.add('Heavy'))).how, 'closed');

  for (const start of [1, 2, 3]) {
    // the file would still close the app: it is never read by itself, at this start or any after it
    const { app, how } = await run(phone, 'Heavy', nothing);
    assert.equal(how, 'done', `start ${start}`);
    assert.deepEqual(app.people(), ['Anna'], 'what was read before is on screen');
    assert.deepEqual(app.reads, []);
    assert.deepEqual(app.state.stopped, [{ id: 'id-Heavy', label: 'Heavy', shown: false }]);
  }
});

test('the first file ever is too heavy: the app opens with nothing read, and is not closed again', async () => {
  const phone = new Phone();
  assert.equal((await run(phone, 'Heavy', (app) => app.add('Heavy'))).how, 'closed');
  const { app, how } = await run(phone, 'Heavy', nothing);
  assert.equal(how, 'done');
  assert.equal(app.opened, true);
  assert.deepEqual(app.reads, []);
  assert.equal(app.state.stopped[0].label, 'Heavy');
});

test('one heavy file among several does not lose the others: they are read at the next start', async () => {
  const phone = new Phone();
  assert.equal((await run(phone, 'Heavy', (app) => app.add('Anna', 'Heavy', 'Leo'))).how, 'closed');
  const { app, how } = await run(phone, 'Heavy', nothing);
  assert.equal(how, 'done');
  assert.deepEqual(app.people(), ['Anna', 'Leo']);
  assert.deepEqual(app.state.fresh, ['id-Heavy'], 'still never read, and left alone');
  assert.equal(app.state.inARow, 0);
});

test('at a start, when the readers changed: it opens first with the old reading, and never repeats a crash', async () => {
  const phone = new Phone();
  await run(phone, null, (app) => app.add('Anna', 'Heavy'));
  // a new version reads the same files again, and one is now too heavy
  const first = new App(phone, 'Heavy');
  assert.equal(await until(first.start(READERS + 1)), 'closed');
  assert.equal(first.opened, true, 'the app had opened before it read');
  assert.deepEqual(first.people(), ['Anna', 'Heavy']);

  const second = new App(phone, 'Heavy');
  assert.equal(await until(second.start(READERS + 1)), 'done');
  assert.deepEqual(second.people(), ['Anna', 'Heavy'], 'the old reading still holds both');
  assert.deepEqual(second.state.stopped, [{ id: 'id-Heavy', label: 'Heavy', shown: true }]);
  assert.deepEqual(second.reads, [], 'reading without it would take what it added away');
});

test('a life too heavy to show is not what the next start opens with', async () => {
  const phone = new Phone();
  await run(phone, null, (app) => app.add('Anna'));
  assert.equal((await run(phone, 'show', (app) => app.add('Zoe'))).how, 'closed');
  const { app, how } = await run(phone, 'show', nothing);
  assert.equal(how, 'done');
  assert.deepEqual(app.people(), ['Anna']);
  assert.deepEqual(app.state.stopped.map((one) => one.label), ['Zoe'], 'the new file is to blame, not the old one');
});

test('the app closes while a file is still being taken in: it says so, and nothing of it is read', async () => {
  const phone = new Phone();
  await run(phone, null, (app) => app.add('Anna'));
  assert.equal((await run(phone, 'taking in Heavy', (app) => app.add('Heavy'))).how, 'closed');
  const { app } = await run(phone, null, nothing);
  assert.equal(app.state.lost, 'Heavy');
  assert.deepEqual([app.state.stopped, app.people()], [[], ['Anna']]);
});

test('Try again reads it, and closing again leaves it alone again', async () => {
  const phone = new Phone();
  await run(phone, 'Heavy', (app) => app.add('Anna', 'Heavy'));
  const retry = (app: App) => app.write(again(app.state, 'id-Heavy')).then(() => app.read());
  assert.equal((await run(phone, 'Heavy', retry)).how, 'closed');
  const { app, how } = await run(phone, null, retry); // on a phone with more room it works
  assert.equal(how, 'done');
  assert.deepEqual(app.people(), ['Anna', 'Heavy']);
  assert.deepEqual([app.state.stopped, app.state.fresh, app.state.at], [[], [], null]);
});

test('after two stops in a row the other new files wait until I ask', () => {
  const list = [{ id: 'a', label: 'a' }, { id: 'b', label: 'b' }, { id: 'c', label: 'c' }];
  let state: Reading = { ...NOT_READING, at: list[0], begun: ['a'], fresh: ['a', 'b', 'c'] };
  state = atStart(state, list);
  assert.equal(readsAtStart(state, list, null, READERS), true);
  state = atStart({ ...state, at: list[1], begun: ['b'] }, list);
  assert.deepEqual(state.stopped.map((one) => one.id), ['a', 'b']);
  assert.equal(readsAtStart(state, list, null, READERS), false);
  assert.equal(waits(state, list), true);
});

test('the new file read just before gets the blame, not the old one it closed at; one never begun does not', () => {
  const list = [{ id: 'old', label: 'old' }, { id: 'new', label: 'new' }];
  const at = { id: 'old', label: 'old' };
  assert.equal(atStart({ ...NOT_READING, at, begun: ['new', 'old'], fresh: ['new'] }, list).stopped[0].id, 'new');
  assert.equal(atStart({ ...NOT_READING, at, begun: ['old'], fresh: ['new'] }, list).stopped[0].id, 'old');
});

test('a phone that cannot write the line down does not read, and keeps what it has', async () => {
  const kept: FileLife[] = [];
  await assert.rejects(
    readSafely(NOT_READING, [{ id: 'a', label: 'a' }], {
      write: async (state) => {
        if (state.at) throw new Error('the phone is full');
      },
      read: (some, at) => readFiles(some.map((one) => ({ name: 'x.ics', read: async () => (await at(one), strToU8('')) })), [], towns),
      show: async (life) => void kept.push(life),
      keep: async (life) => void kept.push(life),
      gone: () => false,
    }),
    /full/,
  );
  assert.deepEqual(kept, []);
});

test('kept files that cannot be opened never empty a life', async () => {
  const kept: FileLife[] = [];
  const state: Reading[] = [];
  const run = (closed: string[]) =>
    readSafely(NOT_READING, [{ id: 'a', label: 'a' }, { id: 'b', label: 'b' }], {
      write: async (now) => void state.push(now),
      read: (some, at, shut) =>
        readFiles(some.map((one) => ({
          name: `WhatsApp Chat with ${one.id}.txt`,
          read: async () => {
            await at(one);
            if (!closed.includes(one.id)) return strToU8(chat(one.id));
            shut();
            throw new Error('no such file');
          },
        })), [], towns),
      show: async (life) => void kept.push(life),
      keep: async (life) => void kept.push(life),
      gone: () => false,
    });
  await assert.rejects(run(['a', 'b']), /None of the kept files/);
  assert.deepEqual(kept, [], 'what was read before stays');
  assert.equal(state[state.length - 1].at, null, 'and no file is blamed for it');
  // one of them that is closed doesn't keep the other out
  const done = await run(['a']);
  assert.deepEqual([...(done?.life.people.keys() ?? [])], ['b']);
  assert.equal(kept.length, 2);
});

test('everything deleted meanwhile: nothing more is written or shown', async () => {
  let gone = false;
  const wrote: string[] = [];
  const done = await readSafely(NOT_READING, [{ id: 'a', label: 'a' }], {
    write: async () => void wrote.push('state'),
    read: async (some, at) => {
      await at(some[0]);
      gone = true;
      return new FileLife();
    },
    show: async () => void wrote.push('show'),
    keep: async () => void wrote.push('keep'),
    gone: () => gone,
  });
  assert.equal(done, null);
  assert.deepEqual(wrote, ['state']);
});

test('the newer file from a computer stands in for the older one, which goes only once the newer one is read', () => {
  const list = [{ id: '1', label: 'my-life.selfkeeper.json' }, { id: '2', label: 'chat.txt' }, { id: '3', label: 'my-life.selfkeeper.json' }];
  const fresh = { ...NOT_READING, fresh: ['3'] };
  assert.deepEqual(open(fresh, list).map((one) => one.id), ['2', '3'], 'never both: nothing is counted twice');
  assert.deepEqual(outdated(fresh, list), []);
  assert.deepEqual(outdated(NOT_READING, list).map((one) => one.id), ['1']);
  const stopped = { ...NOT_READING, stopped: [{ id: '3', label: '', shown: false }] };
  assert.deepEqual(open(stopped, list).map((one) => one.id), ['1', '2'], 'the newer one was too heavy: the older one still counts');
  assert.deepEqual(outdated(stopped, list), []);
});

// ---------- zips ----------

/** What takeZip takes from a zip: names and sizes, and what it left out. */
async function take(bytes: Uint8Array, space = HOLDS.zip) {
  const [left, got]: [Counter, [string, number][]] = [new Map(), []];
  await takeZip(bufferSource(bytes), space, left, async (name, data) => void got.push([name, data.length]));
  return { got, left: Object.fromEntries(left) };
}
/** Writes over a zip's own word about how big its file is, in both places. */
function lie(zip: Uint8Array, size: number): Uint8Array {
  const out = zip.slice();
  const view = new DataView(out.buffer);
  for (let i = 0; i + 4 <= out.length; i++) {
    const sig = view.getUint32(i, true);
    if (sig === 0x04034b50) view.setUint32(i + 22, size, true);
    if (sig === 0x02014b50) view.setUint32(i + 24, size, true);
  }
  return out;
}

test('a zip that says its file is small is stopped by how big it really is', async () => {
  const honest = zipSync({ 'big.json': new Uint8Array(20 << 20) }); // 20 MB of zeros in about 20 KB
  assert.ok(honest.length < 100_000);
  const bomb = lie(honest, 10);
  const [entry] = await listZip(bufferSource(bomb));
  assert.equal(entry.size, 10);
  let read = 0;
  const source = bufferSource(bomb);
  const counting = { size: source.size, read: async (at: number, n: number) => ((read += n), source.read(at, n)) };
  await assert.rejects(readZipEntry(counting, entry), TooBig);
  assert.ok(read < 1 << 21);
  await assert.rejects(readZipEntry(bufferSource(honest), (await listZip(bufferSource(honest)))[0], 1 << 20), TooBig, 'and never more than asked for');
  assert.deepEqual(await take(bomb), { got: [], left: { [TOO_BIG]: 1 } });
});

test("a zip's parts together have a limit, and the small ones come first", async () => {
  const zip = zipSync({ 'a.json': new Uint8Array(3000), 'b.json': new Uint8Array(100), 'c.txt': new Uint8Array(2000), 'photo.jpg': new Uint8Array(9) });
  const { got, left } = await take(zip, 2500);
  assert.deepEqual(got, [['b.json', 100], ['c.txt', 2000]]);
  assert.equal(left[TOO_MUCH], 1);
  assert.equal(room(0), HOLDS.zip);
  assert.equal(room(HOLDS.all - 5), 5);
  assert.equal(room(HOLDS.all + 5), 0);
  assert.ok(2 * 140 * 1024 * 1024 > HOLDS.zip, 'two files of 140 MB in one small zip no longer both pass');
});

test('one damaged file in a zip does not lose the others; a zip with nothing else fails', async () => {
  const files = { 'good.csv': strToU8('date,title\n2020,x\n'), 'worse.json': strToU8('{"a": "' + 'xyz'.repeat(400) + '"}') };
  const zip = zipSync(files);
  const bad = (await listZip(bufferSource(zip))).find((entry) => entry.name === 'worse.json')!;
  const broken = zip.slice();
  broken.fill(0xff, bad.offset + 30 + bad.name.length, bad.offset + 30 + bad.name.length + bad.compressedSize);
  assert.deepEqual((await take(broken)).got, [['good.csv', files['good.csv'].length]]);
  const only = zipSync({ 'a.json': strToU8('{}') });
  new DataView(only.buffer).setUint16(only.length - 22 - 46 - 6 + 8, 1, true); // the "locked" mark in the zip's list
  await assert.rejects(take(only), /password/);
});

test('files come out of a zip byte for byte, however they were packed', async () => {
  const noise = Uint8Array.from({ length: 300_000 }, (_, i) => (i * 7919 + (i >> 5)) & 255);
  const zip = zipSync({ 'packed.json': [noise, { level: 6 }], 'plain.json': [noise, { level: 0 }], 'empty.json': new Uint8Array(0) });
  for (const entry of await listZip(bufferSource(zip))) {
    assert.deepEqual(await readZipEntry(bufferSource(zip), entry), entry.name === 'empty.json' ? new Uint8Array(0) : noise, entry.name);
  }
});

// ---------- the picker's copies, and what I'm told ----------

test("only the iPhone's picker makes copies: on Android it is my own file and stays", () => {
  assert.equal(isTemporaryCopy('ios'), true);
  assert.equal(isTemporaryCopy('android'), false);
  assert.equal(temporaryFolder('file:///var/mobile/Containers/Data/Application/A1/Library/Caches/', 'ios'), 'file:///var/mobile/Containers/Data/Application/A1/tmp/');
  assert.equal(temporaryFolder('file:///data/user/0/app/cache/', 'android'), null);
  assert.equal(temporaryFolder('file:///somewhere/else/', 'ios'), null);
});

test('what I am told about a file that did not come in whole', () => {
  assert.equal(aboutFile('a.zip', { files: [1], left: [] }, null), null);
  assert.equal(aboutFile('a.zip', { files: [1], left: [] }, 'a.zip'), 'a.zip is in already. Nothing new came in.');
  assert.match(aboutFile('a.zip', { files: [1], left: [] }, 'a.zip', true) ?? '', /not read/);
  assert.match(aboutFile('a.zip', { files: [1], left: [[TOO_MUCH, 2]] }, null) ?? '', /^2 files inside a\.zip didn't fit on the phone\. Selfkeeper on a computer/);
  assert.match(aboutFile('a.zip', { files: [], left: [[TOO_BIG, 1]] }, null) ?? '', /^a\.zip is too big for the phone\./);
  assert.equal(aboutFile('a.pdf', { files: [], left: [] }, null), 'Selfkeeper found nothing it reads in a.pdf.');
  // the HTML version is what a service gives unless I choose JSON: said, with what to do
  assert.equal(aboutFile('instagram-mia.zip', { files: [], left: [[NOT_READ, 30], [HTML, 12]] }, null),
    'instagram-mia.zip is the HTML version of a download, made for looking at. Selfkeeper reads the JSON version: I ask for the download once more, and where it says format, I choose JSON.');
  assert.match(aboutFile('takeout.zip', { files: [1], left: [[HTML, 2]] }, null) ?? '', /^2 parts of takeout\.zip came as HTML\. Selfkeeper reads the JSON version/);
});

test('which pages stand in for JSON, and which come beside it', () => {
  for (const name of ['your_instagram_activity/messages/inbox/zoe_1/message_1.html', 'messages.html', 'chats/chat_01/messages2.html', 'Takeout/YouTube/history/watch-history.html',
    'Takeout/My Activity/Search/MyActivity.html', 'your_facebook_activity/posts/your_posts__check_ins__photos_and_videos_1.html', 'MESSAGE_1.HTM']) assert.equal(whyNot(name), HTML, name);
  for (const name of ['photo.jpg', 'Takeout/archive_browser.html', 'Takeout/Keep/Groceries.html', 'chat.html', 'start_here.html']) assert.equal(whyNot(name), NOT_READ, name);
});

test('a second file of the same name keeps its ending, so it is read', () => {
  assert.equal(nameFor('result.json', []), 'result.json');
  assert.equal(nameFor('result.json', ['result.json']), 'result (2).json');
  assert.equal(nameFor('result.json', ['result.json', 'result (2).json']), 'result (3).json');
  assert.equal(nameFor('irene.selfkeeper.json', ['irene.selfkeeper.json']), 'irene (2).selfkeeper.json');
  assert.equal(nameFor('WhatsApp Chat - J. Smith.zip', ['WhatsApp Chat - J. Smith.zip']), 'WhatsApp Chat - J. Smith (2).zip');
  assert.equal(nameFor('download', ['download']), 'download (2)');
});

test('a second file an earlier version kept as "result.json (2)" is read after the update', async () => {
  const kept = [
    { label: 'result.json', files: [{ name: 'result.json' }] },
    { label: 'WhatsApp Chat with Anna.txt (2)', files: [{ name: 'WhatsApp Chat with Anna.txt (2)' }] },
    { label: 'result.json (2)', files: [{ name: 'result.json (2)' }] },
    { label: 'WhatsApp Chat - Leo.zip (2)', files: [{ name: 'WhatsApp Chat - Leo.zip (2)/_chat.txt' }] },
  ];
  const now = renumbered(kept);
  assert.deepEqual(now.map((one) => [one.label, one.files[0].name]), [
    ['result.json', 'result.json'],
    ['WhatsApp Chat with Anna (2).txt', 'WhatsApp Chat with Anna (2).txt'],
    ['result (2).json', 'result (2).json'],
    ['WhatsApp Chat - Leo (2).zip', 'WhatsApp Chat - Leo (2).zip/_chat.txt'],
  ]);
  assert.deepEqual(renumbered(now), now);
  const read = (list: typeof kept) => readFiles(list.slice(1).filter((one) => one.label.startsWith('W')).map((one) => ({ name: one.files[0].name, read: () => strToU8(chat(one.label.includes('Leo') ? 'Leo' : 'Anna')) })), ['Irene'], towns);
  assert.deepEqual([...(await read(kept)).people.keys()], ['Leo'], 'what happened before');
  assert.deepEqual([...(await read(now)).people.keys()].sort(), ['Anna', 'Leo']);
});

test('a life that was counted twice by an earlier version puts itself right at the first start', async () => {
  const phone = new Phone();
  await run(phone, null, (app) => app.add('Anna'));
  const cached = JSON.parse(phone.files.get([...phone.files.keys()].find((name) => name.includes('files-life'))!)!);
  const twice = { ...cached, readers: READERS - 1, people: cached.people.map(([name, card]: [string, { messages: number }]) => [name, { ...card, messages: card.messages * 2 }]) };
  phone.files.set([...phone.files.keys()].find((name) => name.includes('files-life'))!, JSON.stringify(twice));
  const app = new App(phone);
  await until(app.start());
  assert.equal(app.screen?.people.get('Anna')?.messages, 2);
  assert.deepEqual(app.reads, ['Anna']);
  const next = new App(phone);
  await until(next.start());
  assert.deepEqual(next.reads, [], 'once');
});
