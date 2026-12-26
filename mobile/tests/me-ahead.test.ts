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
const CLOCK: Mine = { 'chore:c:text': 'Sort the screws', 'chore:c:on': '2027-01-07', 'chore:c:running': String(new Date(2027, 0, 8, 9).getTime()) };
const care = { [mineKey.care('2027-01')]: 'yes' };

test('day one: no card, one row with something to write, and one that names the rest', () => {
  const { card, rows } = me({});
  assert.equal(card(), null);
  assert.equal(rows.rows.length, 1);
  assert.equal(rows.more.length, 4);
});

test('one card, in its order: the clock, what opened, the answer of a year ago, a chore', () => {
  assert.equal(me({ ...DREAD, ...MOVE, ...CLOCK }, [COAT]).card()?.title, 'Sort the screws');
  assert.equal(me({ ...DREAD, ...MOVE }, [COAT]).card()?.to, '/dread');
  assert.equal(me(MOVE, [COAT]).card()?.to, '/move');
  assert.equal(me({}, [COAT]).card()?.title, COAT.title);
});

test('a clock I forgot gives the card back after a day, and its row says since when it runs', () => {
  const old: Mine = { ...CLOCK, 'chore:c:running': String(new Date(2027, 0, 6, 9).getTime()) };
  assert.equal(me({ ...DREAD, ...old }).card()?.to, '/dread');
  assert.equal(me(old).rows.rows.find(({ key }) => key === 'waiting')?.detail, 'The clock is still running, since January 6');
});

test('a plan these pages wrote is asked about once when its day is over, and what I wrote myself never', () => {
  const plan = { id: 'noday-2026-11-24:exhibition:Mom', date: '2027-01-07', title: 'The exhibition with Mom', note: '' };
  const ask = (mine: Mine, today = TODAY, notes = [plan], skipped = 0) => {
    const apart = apartIn({ life: null, files, mine, today });
    return meCard({ dreads: dreads(mine, today, apart), moves: moves(mine, today), chores: chores(mine, [COAT], today, apart), things: [], notes, mine, today }, skipped);
  };
  const card = ask({});
  assert.deepEqual([card?.label, card?.title, card?.detail, card?.happened, card?.asks, card?.more], ['Planned for yesterday', plan.title, 'Did it happen?', plan, { kind: 'planned', id: plan.id }, true]);
  assert.equal(ask({}, TODAY, [plan], 1)?.title, COAT.title, 'something else');
  assert.equal(ask(DREAD)?.to, '/dread', 'one thing at a time');
  const asked = { [mineKey.part('planned', plan.id, 'asked')]: TODAY };
  assert.equal(ask(asked)?.title, plan.title, 'all that day');
  for (const [mine, today, notes] of [
    [asked, addDays(TODAY, 1), [plan]], [{}, '2027-02-20', [plan]], [{}, TODAY, [{ ...plan, id: 'mfabc123xyz' }]],
    [{ [mineKey.personGone('Mom')]: 'yes' }, TODAY, [plan]], [{ 'maybegone:Mom': 'died' }, TODAY, [plan]], [{ [mineKey.personQuiet('Mom')]: 'yes' }, TODAY, [plan]],
  ] as [Mine, string, typeof plan[]][]) assert.equal(ask(mine, today, notes)?.title, COAT.title, JSON.stringify([mine, today]));
  assert.equal(ask(care), null);
  assert.equal(ask({}, '2027-03-01', [{ ...plan, id: 'place-Tallinn', date: '2027-02', title: 'A trip to Tallinn' }])?.label, 'Planned for February');
});

test('what I planned for this very day is the card, before anything the app thinks of', () => {
  const kept = Date.UTC(2026, 11, 20, 12).toString(36); // a note's id begins with the moment it was kept
  const ferry = { id: `${kept}abc`, date: TODAY, title: 'Ferry to Helsinki with Sofia', note: 'Leaves at nine' };
  const ask = (mine: Mine, notes: { id: string; date: string; title: string; note: string }[], skipped = 0) => {
    const apart = apartIn({ life: null, files, mine, today: TODAY });
    return meCard({ dreads: dreads(mine, TODAY, apart), moves: moves(mine, TODAY), chores: chores(mine, [COAT], TODAY, apart), things: [], notes, mine, today: TODAY }, skipped);
  };
  const card = ask({}, [ferry]);
  assert.deepEqual([card?.label, card?.title, card?.detail, card?.to, card?.params, card?.more], ['My plan for today', ferry.title, 'Leaves at nine', '/note', { id: ferry.id }, true]);
  assert.equal(ask({}, [ferry], 1)?.title, COAT.title, 'something else');
  assert.equal(ask({}, [ferry, { ...ferry, id: `${kept}abd`, title: 'Call the vet' }], 1)?.title, 'Call the vet');
  // written down today it is no plan, tomorrow's waits, and nobody I keep out comes up by it
  const now = Date.UTC(2027, 0, 8, 12).toString(36);
  for (const notes of [[{ ...ferry, id: `${now}abc` }], [{ ...ferry, date: '2027-01-09' }]]) assert.equal(ask({}, notes)?.title, COAT.title);
  assert.equal(ask({ [mineKey.personQuiet('Sofia')]: 'yes' }, [ferry])?.title, COAT.title);
  assert.equal(ask(care, [ferry]), null);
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
