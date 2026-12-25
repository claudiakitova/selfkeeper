// Big things I want (src/core/wishes.ts): the count is of wishes at least two years old, and letting one go is no failure.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apartIn, awayIn, RISKY, type Part } from '../src/core/ahead-me.ts';
import { fine } from '../src/core/coming.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { FileLife } from '../src/core/readers.ts';
import { cameTrue, cameTrueNote, cameTrueWords, happened, happenedLine, keptAway, letGo, now, sampleWishes, stepping, wanted, whenHappened, wishes, wishesLine, wishing, wishLine } from '../src/core/wishes.ts';

const TODAY = '2027-01-08';
const put = (mine: Mine, id: string, parts: Part[]) => parts.reduce((now, [part, words]) => withMine(now, mineKey.part('wish', id, part), words), mine);
const read = (mine: Mine, today = TODAY) => {
  const around = { life: null, files: new FileLife(), mine, today };
  return wishes(mine, today, apartIn(around), awayIn(around));
};
/** Wishes written on a day, some of them done on another. */
const many = (n: number, on: string, done: string | null, name = 'w', mine: Mine = {}) => {
  let now = mine;
  for (let i = 0; i < n; i += 1) now = put(now, `${name}${i}`, [...wishing(`Thing ${name} ${i}`, on), ['done', done]]);
  return now;
};

test('only wishes at least two years old are counted, and a younger one that came true is left out too', () => {
  let mine = many(4, '2023-05-01', '2023-09-01', 'a');
  mine = many(8, '2024-06-01', null, 'b', mine);
  assert.deepEqual(cameTrue(read(mine), TODAY), { count: { yes: 4, all: 12 }, first: 4, since: '2023' });
  mine = many(20, '2026-02-01', '2026-06-01', 'young', mine);
  assert.deepEqual(cameTrue(read(mine), TODAY)?.count, { yes: 4, all: 12 });
  // two years old to the day
  assert.deepEqual(cameTrue(read(many(1, '2025-01-08', null, 'c', mine)), TODAY)?.count, { yes: 4, all: 13 });
  assert.deepEqual(cameTrue(read(many(1, '2025-01-09', null, 'c', mine)), TODAY)?.count, { yes: 4, all: 12 });
});

test('it counts within two years: one that took five happened, but not within two', () => {
  let mine = many(6, '2018-05-01', '2020-04-30', 'a');
  mine = many(3, '2018-05-01', '2023-01-01', 'late', mine);
  mine = many(3, '2018-05-01', null, 'b', mine);
  const count = cameTrue(read(mine), TODAY);
  assert.deepEqual(count, { count: { yes: 6, all: 12 }, first: 0, since: '2018' });
  assert.equal(count && cameTrueWords(count), 'About half of the big things I want happen within two years.');
  assert.equal(count && cameTrueNote(count), '6 of 12 since 2018.');
  assert.equal(happened(read(mine)).length, 9);
  // when I know only the month it happened
  assert.equal(cameTrue(read(many(10, '2018-05-10', '2020-05')), TODAY)?.count.yes, 10);
  assert.equal(cameTrue(read(many(10, '2018-05-10', '2020-06')), TODAY), null);
});

test('one I let go stays in the count, unnamed, or the share would come out too high', () => {
  let mine = many(5, '2022-01-01', '2022-08-01', 'a');
  for (let i = 0; i < 5; i += 1) mine = put(mine, `g${i}`, [...wishing(`Gone ${i}`, '2022-01-01'), ['gone', '2023-01-01']]);
  assert.deepEqual(cameTrue(read(mine), TODAY)?.count, { yes: 5, all: 10 });
  assert.equal(letGo(read(mine)).length, 5);
  assert.equal(wishesLine(read(mine), () => true), null, 'and none of them is on Me');
});

test('no count of a few, and none that would only discourage', () => {
  assert.equal(cameTrue(read(many(7, '2020-01-01', '2020-05-01')), TODAY), null);
  assert.equal(cameTrue(read(many(1, '2020-01-01', '2020-05-01', 'a', many(9, '2020-01-01', null, 'b'))), TODAY), null);
  assert.equal(cameTrue([], TODAY), null);
});

test('a baby, getting well, or someone who has died is never counted, asked about, or on Me', () => {
  for (const [text, mine] of [
    ['Have a baby', {}],
    ['Mom to get well', {}],
    ['To see Viktor once more', { [mineKey.personGone('Viktor Novak')]: 'yes' }],
    ['Sail with Tom', { [mineKey.personQuiet('Tom Reed')]: 'yes' }],
    ['A garden', { [mineKey.care('2024')]: 'yes' }],
  ] as [string, Mine][]) {
    let kept = mine;
    for (let i = 0; i < 10; i += 1) kept = put(kept, `a${i}`, [...wishing(text, '2024-03-01'), ['done', i < 5 ? '2024-06-01' : null]]);
    const all = read(kept);
    assert.ok(all.every(({ apart }) => apart), text);
    assert.equal(cameTrue(all, TODAY), null, text);
    assert.deepEqual([wanted(all), happened(all)], [[], []], text);
    assert.equal(wishesLine(all, () => true), null, text);
  }
});

test('on its page a hard wish stays among the others, and what has changed since waits behind a row', () => {
  const page = (mine: Mine) => [now(read(mine)).length, keptAway(read(mine)).length];
  assert.deepEqual(page(put({}, 'a', wishing('Have a baby', '2026-03-01'))), [1, 0]);
  assert.deepEqual(page(put({}, 'a', [...wishing('Mom to get well', '2026-03-01'), ['gone', '2026-09-01']])), [0, 1]);
  assert.deepEqual(page(put({ [mineKey.personGone('Viktor Novak')]: 'yes' }, 'a', wishing('Viktor to get well', '2026-03-01'))), [0, 1]);
  assert.deepEqual(page(put({}, 'a', [...wishing('To sleep', '2026-03-01'), RISKY])), [0, 1]);
});

test('when it happened, as I type it', () => {
  assert.deepEqual(whenHappened('2024', '', TODAY), { done: '2024' });
  assert.deepEqual(whenHappened('2024', '5', TODAY), { done: '2024-05' });
  assert.deepEqual(whenHappened('2027', '1', TODAY), { done: '2027-01' });
  for (const [year, month] of [['2027', '2'], ['2028', ''], ['202', ''], ['', '3']]) assert.ok('problem' in whenHappened(year, month, TODAY));
  assert.equal(happenedLine({ ...read(put({}, 'a', [...wishing('A cat', '2026-10-09'), ['done', '2026-10']]))[0] }), 'I wrote it in October 2026, and it happened the same month');
});

test('the line on Me names only what may come up by itself', () => {
  const may = (text: string) => fine({}, text);
  let mine = put({}, 'a', wishing('A garden of my own.', '2027-01-02'));
  assert.equal(wishesLine(read(mine), may), 'A garden of my own');
  mine = put(mine, 'b', wishing('Learn to sail', '2026-12-02'));
  assert.equal(wishesLine(read(mine), may), 'A garden of my own, and 1 more');
  assert.equal(wishesLine(read(put({}, 'a', wishing('To stop being so scared of everything', '2027-01-02'))), may), 'One');
});

test('a first step, kept, changed and taken away', () => {
  let mine = put(put({}, 'a', wishing('A garden of my own', '2026-12-30')), 'a', stepping('  Ask what the plot behind the house costs ', TODAY));
  assert.equal(wishLine(read(mine)[0], TODAY), 'My first step: Ask what the plot behind the house costs');
  assert.equal(read(mine)[0].stepOn, TODAY);
  mine = put(mine, 'a', stepping(' ', TODAY));
  assert.equal(wishLine(read(mine)[0], TODAY), 'I wrote it on December 30');
});

test("Irene's: enough old ones for a count, and some she wants now, whatever the day", () => {
  for (const today of ['2026-12-25', '2027-01-08', '2028-02-29']) {
    const all = read(sampleWishes(today), today);
    const count = cameTrue(all, today);
    assert.ok(count && count.count.all >= 12, today);
    assert.ok(!all.some(({ apart }) => apart));
    assert.equal(wanted(all)[0].text, 'A garden of my own');
    for (const one of happened(all)) assert.ok(!/undefined/.test(happenedLine(one)));
  }
  assert.equal(cameTrueWords(cameTrue(read(sampleWishes(TODAY)), TODAY)!), 'About a third of the big things I want happen within two years, and most of those in the first year.');
});
