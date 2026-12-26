// The three questions under "Ask myself" (src/core/offer.ts): every one of them is asked here and has an answer, on Irene's
// life and on the hostile one, and none is about someone who died, is kept out, or a time in care.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { freshQuestions, offers, ONE_LINE, todaysQuestions, withTapped, type OfferFrom } from '../src/core/offer.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { pairs } from '../src/core/twin.ts';
import { firstLine, hostile, hostileFrom } from './hostile.ts';
import { exportEntries, irene2025 } from './walk.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const TODAY = '2025-09-14';

async function irene(mine: Mine = {}, today = TODAY): Promise<OfferFrom> {
  const files = new FileLife();
  const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
  await readFiles(await exportEntries(await irene2025(), files.skipped), [], towns, files);
  const photos = JSON.parse(read('fixtures/demo-photos.json').toString()).photos;
  return { life: buildLife(photos, [], [], towns, files), files, notes: [], mine, today };
}

const asked = (at: OfferFrom) => lifeToAsk({ ...at, name: 'Irene Brooks', records: records(at.files, at.life), pairs: pairs(at.files) });

test('every question that can be offered has an answer and fits one line', async () => {
  const at = await irene();
  const life = asked(at);
  const all = [...new Set(offers(at).flat())];
  assert.ok(all.length > 8, all.join('\n'));
  for (const question of all) {
    const { reply } = await firstAnswer(question, life);
    if (process.env.TIMES) console.log(question, '|', reply.kind === 'answer' ? reply.say : JSON.stringify(reply).slice(0, 200));
    assert.equal(reply.kind, 'answer', question);
    assert.ok(question.length <= ONE_LINE, question);
  }
});

test('three a day, other ones tomorrow, one of them to remember by', async () => {
  const at = await irene();
  let last: string[] = [];
  for (let day = 1; day <= 28; day++) {
    const three = todaysQuestions({ ...at, today: `2025-09-${String(day).padStart(2, '0')}` });
    assert.equal(new Set(three).size, 3);
    assert.match(three[0], /^What happened in |^Tell me something I forgot$/);
    assert.notDeepEqual(three, last);
    last = three;
  }
});

test('never someone who died or is kept out, nor a time in care', async () => {
  const plain = offers(await irene()).flat();
  const month = plain.find((question) => question.startsWith('What happened in ')) as string;
  const year = month.slice(-5, -1);
  assert.ok(plain.includes('What did Leo write to me?') && plain.includes('Who did I write to the most?'));
  const at = await irene({ [mineKey.personGone('Leo Hart')]: '2024', [mineKey.personQuiet('Anna Berg')]: 'yes', [mineKey.care(year)]: 'yes' });
  const left = offers(at).flat();
  for (const question of left) {
    assert.doesNotMatch(question, /Leo|Anna/);
    assert.ok(!question.includes(year), question);
  }
  assert.ok(!left.includes('Who did I write to the most?'));
  const life = asked(at);
  for (const question of new Set(left)) {
    const { reply } = await firstAnswer(question, life);
    assert.ok(reply.kind === 'answer' && !/Leo|Anna/.test(reply.say), question);
  }
});

test('in the hostile life too', async () => {
  const at = hostile();
  const all = [...new Set(offers(hostileFrom()).flat())];
  assert.ok(all.length > 5, all.join('\n'));
  for (const question of all) {
    const line = await firstLine(question, at);
    if (process.env.TIMES) console.log(question, '|', line);
    assert.doesNotMatch(line, /^I don't know yet|^held|^help|Grandpa|Daniel|2021/, question);
  }
});

test('an empty life is offered nothing', () => {
  const files = new FileLife();
  assert.deepEqual(todaysQuestions({ life: buildLife([], [], [], new Towns(''), files), files, notes: [], mine: {}, today: TODAY }), []);
});

test('a question I tapped gives its place to another one, until I tapped them all', async () => {
  const at = await irene();
  const all = new Set(offers(at).flat()).size;
  let tapped: string[] = [];
  let last = '';
  for (let tap = 0; tap < all + 4; tap++) {
    const [first] = freshQuestions(at, tapped);
    assert.ok(first, `after ${tap} taps`);
    assert.notEqual(first, last);
    tapped = withTapped(tapped, first);
    last = first;
  }
  assert.ok(new Set(tapped).size > 5, tapped.join('\n'));
  assert.equal(withTapped(['a', 'b'], 'a').join(), 'b,a');
});
