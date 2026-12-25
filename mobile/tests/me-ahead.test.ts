// The card and the rows on Me (src/core/me-ahead.ts): what comes first on day one, on day 300 and in a hard month.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apartIn, awayIn, rowsOf, type RowKey } from '../src/core/ahead-me.ts';
import { chores, sampleChores, sampleReminders } from '../src/core/chores.ts';
import { addDays } from '../src/core/dates.ts';
import { dreads, sampleDreads } from '../src/core/dread.ts';
import { meCard, mePages } from '../src/core/me-ahead.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { moves, sampleMove } from '../src/core/move.ts';
import type { OneThing } from '../src/core/onething.ts';
import type { WaitingReminder } from '../src/core/phone.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleWishes, wishes } from '../src/core/wishes.ts';

const TODAY = '2027-01-08';
const files = new FileLife();
function me(mine: Mine, waiting: WaitingReminder[] = [], today = TODAY, things: OneThing[] = [], inCare = false) {
  const at = { life: null, files, mine, today };
  const [apart, away] = [apartIn(at), awayIn(at)];
  const has = { dreads: dreads(mine, today, apart), moves: moves(mine, today), chores: chores(mine, waiting, today, apart), mine, today };
  return { card: (skipped = 0) => meCard({ ...has, things }, skipped), rows: rowsOf(mePages({ ...has, wishes: wishes(mine, today, apart, away), places: null, born: null }), today, inCare) };
}
const COAT: WaitingReminder = { id: 'r', title: 'Two buttons on the blue coat', since: '2026-10-18' };
const DREAD: Mine = { 'dread:d:text': 'They will laugh at my talk', 'dread:d:on': '2027-01-02', 'dread:d:day': '2027-01-07', 'dread:d:opens': TODAY };
const MOVE: Mine = { 'move:m:said': 'no', 'move:m:on': '2026-01-05' };
const CLOCK: Mine = { 'chore:c:text': 'Sort the screws', 'chore:c:on': '2027-01-07', 'chore:c:running': '1' };
const care = { [mineKey.care('2027-01')]: 'yes' };

test('day one: no card, one row with something to write, and one that names the rest', () => {
  const { card, rows } = me({});
  assert.equal(card(), null);
  assert.equal(rows.rows.length, 1);
  assert.equal(rows.more.length, 3);
});

test('one card, in its order: the clock, what opened, the answer of a year ago, a chore', () => {
  assert.equal(me({ ...DREAD, ...MOVE, ...CLOCK }, [COAT]).card()?.title, 'Sort the screws');
  assert.equal(me({ ...DREAD, ...MOVE }, [COAT]).card()?.to, '/dread');
  assert.equal(me(MOVE, [COAT]).card()?.to, '/move');
  assert.equal(me({}, [COAT]).card()?.title, COAT.title);
});

test('what I dreaded does not stand on Me in my words', () => {
  const card = me(DREAD).card();
  assert.ok(card);
  assert.ok(!JSON.stringify([card, me(DREAD).rows]).includes('laugh'));
  assert.deepEqual([card.label, card.detail, card.params, card.asks], ['Opened today', 'I wrote it on January 2.', { id: 'd' }, { kind: 'dread', id: 'd' }]);
});

test('asked on one day only, and it stays there that whole day', () => {
  const seen = { ...DREAD, 'dread:d:asked': TODAY };
  assert.equal(me(seen).card()?.asks, undefined);
  assert.equal(me(seen).card()?.to, '/dread');
  assert.equal(me(seen, [], addDays(TODAY, 1)).card(), null);
  assert.equal(me({ ...DREAD, 'dread:d:how': 'Better than that' }).card(), null);
  // opened while I was away
  assert.equal(me(DREAD, [], '2027-02-01').card()?.label, 'Opened on January 8');
});

test('in a month I handle with care nothing is asked and nothing offered, and a running clock is still there', () => {
  assert.equal(me({ ...DREAD, ...MOVE, ...care }, [COAT]).card(), null);
  assert.equal(me({ ...CLOCK, 'chore:c:on': '2026-12-01', ...care }).card()?.title, 'Sort the screws');
  // what I wrote down in that month itself keeps its name off Me
  assert.equal(me({ ...CLOCK, ...care }).card(), null);
  assert.equal(me({ ...CLOCK, ...care }).rows.rows.find(({ key }) => key === 'waiting')?.detail, 'The clock is running');
});

test('someone who has died, and someone I keep out, are never on Me', () => {
  for (const mark of [mineKey.personGone('Viktor Novak'), mineKey.personQuiet('Viktor Novak')]) {
    const mine: Mine = {
      [mark]: 'yes',
      ...{ 'dread:d:text': 'The first dinner without Viktor', 'dread:d:on': '2027-01-02', 'dread:d:day': '2027-01-07', 'dread:d:opens': TODAY },
      ...{ 'wish:w:text': 'A trip with Viktor', 'wish:w:on': '2020-01-02' },
      ...{ 'chore:c:text': 'Sort the photos of Viktor', 'chore:c:on': '2026-10-02' },
    };
    const { card, rows } = me(mine, [{ ...COAT, title: 'Call Viktor' }]);
    assert.equal(card(), null, mark);
    assert.ok(!JSON.stringify(rows).includes('Viktor'), mark);
  }
});

test('in a month I handle with care no row says what is open, and no wish stands on Me on any day', () => {
  const wishes: Mine = { 'wish:a:text': 'Leave Leo', 'wish:a:on': '2026-12-20', 'wish:b:text': 'Sleep with Kai', 'wish:b:on': '2026-12-21' };
  const mine: Mine = { ...DREAD, ...MOVE, ...wishes, ...care };
  const { rows, more } = me(mine, [COAT], TODAY, [], true).rows;
  const said = [...rows, ...more].map(({ detail }) => detail).join('\n');
  assert.ok(!/open|passed|waiting since|of them|One|button|\d/i.test(said.replace('One small', '').replace('one small', '')), said);
  const calm = me({ ...wishes }).rows.rows;
  assert.deepEqual(calm.map(({ key, detail }) => [key, detail])[0], ['wishes', '2 of them']);
  assert.ok(!/Leo|Kai/.test(JSON.stringify(calm)));
});

test('a page I have half written on keeps its row', () => {
  const pages = (half: RowKey[]) => rowsOf(mePages({ dreads: [], wishes: [], moves: [], chores: [], places: null, born: null, mine: {}, today: TODAY, half: new Set(half) }), TODAY).rows.map(({ key }) => key);
  assert.deepEqual(pages([]), ['wishes']);
  assert.deepEqual(pages(['waiting']), ['wishes', 'waiting']);
});

test('"Show me something else" goes through what is there and round again', () => {
  const things: OneThing[] = [{ key: 'a', title: 'A', detail: '', button: 'x', to: '/a' }, { key: 'b', title: 'B', detail: '', button: 'x', to: '/b' }];
  const { card } = me({}, [COAT], TODAY, things);
  const seen = [0, 1, 2].map((skipped) => card(skipped)?.title);
  assert.deepEqual([...seen].sort(), ['A', 'B', COAT.title]);
  assert.equal(card(3)?.title, seen[0]);
  assert.equal(card()?.more, true);
  assert.equal(me({}, [COAT]).card()?.more, false);
});

test("Irene's Me: her card and every row with something on it, whatever the day", () => {
  for (const today of ['2026-12-25', '2027-03-01', '2028-02-29']) {
    const { card, rows } = me({ ...sampleDreads(today), ...sampleWishes(today), ...sampleMove(today), ...sampleChores(today) }, sampleReminders(today), today);
    assert.equal(card()?.label, 'Opened today', today);
    assert.ok(rows.rows.length >= 3, today);
  }
});
