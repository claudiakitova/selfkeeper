// What I'm dreading (src/core/dread.ts): closed until the day after, opened, asked about once, and counted only when I answered.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays } from '../src/core/dates.ts';
import {
  answering, askedToday, better, betterWords, BETTER, closedOnes, closedWords, closing, DREAD_INVITE, dreadInvite, dreadLine, dreads, howLine, onAnotherDay, openedApart, over, SAME, sampleDreads, WORSE,
} from '../src/core/dread.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { apartIn, partsOf, RISKY, type Part } from '../src/core/ahead-me.ts';
import { FileLife } from '../src/core/readers.ts';

const TODAY = '2027-01-08'; // a Friday
const put = (mine: Mine, id: string, parts: Part[]) => parts.reduce((now, [part, words]) => withMine(now, mineKey.part('dread', id, part), words), mine);
const files = new FileLife();
const read = (mine: Mine, today = TODAY) => dreads(mine, today, apartIn({ life: null, files, mine, today }));

test('closed until the day after its day, and not a word of it in the line on Me', () => {
  const mine = put({}, 'a', closing('The presentation. They will ask about the budget.', '2027-01-14', TODAY));
  const [one] = read(mine);
  assert.equal(one.opens, '2027-01-15');
  assert.ok(one.closed);
  assert.equal(dreadLine(read(mine), TODAY), 'Closed until Friday, January 15');
  assert.ok(!/budget|presentation/i.test(`${dreadLine(read(mine), TODAY)}${closedWords(one, TODAY)}`));
  assert.ok(read(mine, '2027-01-14')[0].closed, 'still closed on the day itself');
  assert.ok(!read(mine, '2027-01-15')[0].closed);
  // over the end of a month and of a year, and on a leap day
  assert.equal(closing('x', '2027-12-31', TODAY)[3][1], '2028-01-01');
  assert.equal(closing('x', '2028-02-28', TODAY)[3][1], '2028-02-29');
});

test('several are closed at once, the next to open first', () => {
  let mine = put({}, 'a', closing('One', '2027-01-20', TODAY));
  mine = put(mine, 'b', closing('Two', '2027-01-11', TODAY));
  assert.deepEqual(closedOnes(read(mine)).map(({ id }) => id), ['b', 'a']);
  assert.equal(dreadLine(read(mine), TODAY), '2 closed, the first until Tuesday, January 12');
});

test('it asks once: on the first day I see it, and never again', () => {
  let mine = put({}, 'a', closing('The presentation', '2027-01-14', TODAY));
  assert.equal(askedToday(read(mine), TODAY), null);
  assert.equal(askedToday(read(mine, '2027-01-19'), '2027-01-19')?.id, 'a', 'also when I come back days later');
  assert.equal(dreadLine(read(mine, '2027-01-19'), '2027-01-19'), 'One is open again');
  mine = put(mine, 'a', [['asked', '2027-01-19']]);
  assert.equal(askedToday(read(mine, '2027-01-19'), '2027-01-19')?.id, 'a', 'the whole of that day');
  assert.equal(askedToday(read(mine, '2027-01-20'), '2027-01-20'), null);
  assert.equal(dreadLine(read(mine, '2027-01-20'), '2027-01-20'), null, 'and nothing says that I did not answer');
  assert.deepEqual(over(read(mine, '2027-01-20'), '2027-01-20').map((one) => howLine(one, '2027-01-20')), ['January 14']);
});

test('without an answer it is not in the count', () => {
  let mine: Mine = {};
  for (let i = 0; i < 9; i += 1) mine = put(mine, `a${i}`, [...closing(`Thing ${i}`, `2026-1${i % 3}-1${i}`, '2026-09-01'), ...answering(i < 6 ? BETTER : i < 8 ? SAME : WORSE)]);
  for (let i = 0; i < 20; i += 1) mine = put(mine, `b${i}`, [...closing(`Other ${i}`, '2026-08-01', '2026-07-01'), ['asked', '2026-08-02']]);
  const count = better(read(mine));
  assert.deepEqual(count, { yes: 6, all: 9 });
  assert.equal(count && betterWords(count), 'Of 9 things I was worried about, 6 went better than I wrote.');
});

test('no count of a hard year, and none of a few', () => {
  const of = (yes: number, no: number) => {
    let mine: Mine = {};
    for (let i = 0; i < yes + no; i += 1) mine = put(mine, `a${i}`, [...closing(`Thing ${i}`, '2026-10-10', '2026-09-01'), ...answering(i < yes ? BETTER : WORSE)]);
    return better(read(mine));
  };
  assert.equal(of(7, 0), null);
  assert.equal(of(3, 9), null);
  assert.equal(of(0, 12), null);
  assert.deepEqual(of(4, 4), { yes: 4, all: 8 });
});

test('a death, an illness, or a time with care: it closes and comes back, but is not asked about, counted, or on Me', () => {
  for (const [text, mine] of [
    ["Grandpa's funeral", {}],
    ['The biopsy results', {}],
    ['Похороны бабушки', {}],
    ['The presentation', { [mineKey.care('2027-01')]: 'yes' }],
    ['The talk with Tom', { [mineKey.personQuiet('Tom Reed')]: 'yes' }],
    ['The first dinner without Viktor', { [mineKey.personGone('Viktor Novak')]: 'yes' }],
  ] as [string, Mine][]) {
    const kept = put(mine, 'a', closing(text, '2027-01-14', TODAY));
    const then = read(kept, '2027-01-15');
    assert.ok(then[0].apart, text);
    assert.equal(askedToday(then, '2027-01-15'), null, text);
    assert.equal(dreadLine(then, '2027-01-15'), null, text);
    assert.deepEqual(over(then, '2027-01-15'), [], text);
    assert.deepEqual(openedApart(then).map(({ id }) => id), ['a'], text);
    assert.deepEqual(openedApart(read(put(kept, 'a', [['asked', '2027-01-15']]), '2027-01-15')), [], 'until I put it away');
    let counted = kept;
    for (let i = 0; i < 12; i += 1) counted = put(counted, `b${i}`, [...closing(text, '2027-01-14', '2027-01-01'), ...answering(BETTER)]);
    assert.equal(better(read(counted, '2027-01-15')), null, text);
  }
  // kept after the ways to get help had come first
  assert.ok(read(put({}, 'a', [...closing('Monday', '2027-01-04', '2027-01-01'), RISKY]))[0].apart);
  // what I say it was can be hard too
  const told = put({}, 'a', [...closing('The call', '2027-01-04', '2027-01-01'), ...answering(WORSE, 'He told me he has cancer.')]);
  assert.ok(read(told)[0].apart);
});

test('everything can be taken back', () => {
  const start = put({}, 'a', closing('The talk', '2027-01-04', '2027-01-01'));
  assert.deepEqual(put(put(start, 'a', answering(BETTER)), 'a', answering(null)), start);
  // a second tap takes back my answer only: the line I wrote is still there
  const [still] = read(put(put(start, 'a', answering(BETTER, ' Fine. ')), 'a', answering(null)));
  assert.deepEqual([still.how, still.line], [null, 'Fine.']);
  const answered = put(start, 'a', [['asked', '2027-01-05'], ...answering(BETTER, 'Fine.')]);
  const all = partsOf(answered, 'dread', 'a');
  const out = put(answered, 'a', all.map(([part]): Part => [part, null]));
  assert.deepEqual(out, {});
  assert.deepEqual(put(out, 'a', all), answered);
  // it hasn't been yet: another day, closed again, and it will ask then
  const later = read(put(answered, 'a', onAnotherDay('2027-01-20', TODAY)));
  assert.ok(later[0].closed);
  assert.deepEqual([later[0].opens, later[0].asked, later[0].how, later[0].line], ['2027-01-21', null, null, 'Fine.']);
});

test('broken or half-kept things never break the page', () => {
  assert.deepEqual(read({ 'dread:x:opens': '2027-01-01' }), []);
  const [one] = read({ 'dread:x:text': 'Something', 'dread:x:opens': 'soon', 'dread:x:how': 'great' });
  assert.deepEqual([one.closed, one.how, one.opens], [false, null, TODAY]);
});

test("Irene's: one opens today, one stays closed, nine are over, whatever the day", () => {
  for (const today of ['2026-12-25', '2027-01-01', '2028-02-29', '2027-07-15']) {
    const all = read(sampleDreads(today), today);
    assert.equal(all.length, 11);
    assert.ok(askedToday(all, today)?.text.startsWith('The presentation'));
    assert.deepEqual(closedOnes(all).map(({ opens }) => opens), [addDays(today, 9)]);
    assert.deepEqual(better(all), { yes: 6, all: 9 });
    assert.ok(!all.some(({ apart }) => apart));
    assert.equal(over(all, today).length, 9);
  }
  assert.ok(!/\u2014|!/.test(Object.values(sampleDreads(TODAY)).join(' ')));
});

test('kept after the help, it is only my words: never closed, asked about, listed or counted', () => {
  const mine = put({}, 'a', [...closing("I won't be here when this opens", '2027-01-20', '2027-01-07'), RISKY]);
  for (const today of [TODAY, '2027-01-21', '2027-03-01']) {
    const all = read(mine, today);
    assert.equal(all[0].risky, true);
    assert.deepEqual([closedOnes(all), askedToday(all, today), openedApart(all), over(all, today), dreadLine(all, today)], [[], null, [], [], null]);
  }
  // also when it was the line after it that brought the help
  const line = put({}, 'b', [...closing('Monday', '2027-01-04', '2027-01-01'), ['how', BETTER], ['line', 'I wish I had not come back'], RISKY]);
  assert.deepEqual([over(read(line), TODAY), read(line)[0].risky], [[], true]);
});

test('for three months after a death nothing I dreaded is asked about: my words come back without the question, and there is no count', () => {
  // told by a mark with its month, by a line on this page, or by one on my list
  const told: Mine[] = [
    { [mineKey.personGone('Viktor Novak')]: '2026-12' },
    put({}, 'grief', closing("Mom's funeral", '2026-12-20', '2026-12-18')),
    { [mineKey.part('chore', 'c', 'text')]: "Flowers for Grandpa's funeral", [mineKey.part('chore', 'c', 'on')]: '2026-12-19' },
  ];
  for (const loss of told) {
    let mine = put(loss, 'a', closing('The presentation', addDays(TODAY, -1), '2027-01-02'));
    for (let i = 0; i < 9; i += 1) mine = put(mine, `old${i}`, [...closing(`Thing ${i}`, `2026-0${i % 3 + 4}-1${i}`, '2026-04-01'), ['asked', '2026-07-01'], ...answering(BETTER)]);
    const all = read(mine);
    const one = all.find(({ id }) => id === 'a');
    assert.ok(one?.quiet && !one.apart);
    assert.equal(askedToday(all, TODAY), null);
    assert.ok(openedApart(all).some(({ id }) => id === 'a'), 'it opens with my words');
    assert.ok(!over(all, TODAY).some(({ id }) => id === 'a'), 'and stands there once');
    assert.equal(better(all), null);
    assert.notEqual(dreadLine(all, TODAY), 'One is open again');
    // put away, it is one of the ones before, still without a question
    const away = read(put(mine, 'a', [['asked', TODAY]]));
    assert.ok(over(away, TODAY).some(({ id }) => id === 'a') && !openedApart(away).some(({ id }) => id === 'a'));
    // months later what opened then is still not asked about, what opens now is, and the count is back
    const later = '2027-06-01';
    const then = read(put(mine, 'b', closing('The exam', '2027-05-31', '2027-05-20')), later);
    assert.equal(then.find(({ id }) => id === 'a')?.quiet, true);
    assert.equal(askedToday(then, later)?.id, 'b');
    assert.equal(better(then)?.all, 9);
  }
  // a death long ago keeps nothing quiet
  assert.equal(askedToday(read(put({ [mineKey.personGone('Viktor Novak')]: '2024-03' }, 'a', closing('The presentation', addDays(TODAY, -1), '2027-01-02'))), TODAY)?.id, 'a');
});

test('two of one day are asked about one after the other, and one without a day never gets one', () => {
  let mine = put({}, 'a', closing('The exam', '2027-01-06', '2027-01-05'));
  mine = put(mine, 'b', closing('The dinner', '2027-01-06', '2027-01-05'));
  const first = askedToday(read(mine, '2027-01-07'), '2027-01-07')!;
  mine = put(put(mine, first.id, [['asked', '2027-01-07']]), first.id, answering(BETTER));
  const second = askedToday(read(mine, '2027-01-07'), '2027-01-07')!;
  assert.notEqual(second.id, first.id);
  assert.equal(askedToday(read(mine, '2027-01-08'), '2027-01-08')?.id, second.id, 'also a day later, when I did not see it yet');
  // no day: it opens in a month, and no page says a day I never gave
  const none = put({}, 'c', closing('I will forget things', null, '2027-01-05'));
  assert.equal(none['dread:c:day'], undefined);
  const [one] = read(none, '2027-02-20');
  assert.deepEqual([one.opens, one.dayless, one.closed], ['2027-02-04', true, false]);
  assert.equal(howLine(one, '2027-02-20'), 'I wrote it on January 5');
  const [again] = read(put(none, 'c', onAnotherDay(null, '2027-02-20')), '2027-02-20');
  assert.deepEqual([again.closed, again.dayless, again.opens], [true, true, '2027-03-22']);
});

test('one that is not asked about says on Me that it is here, and nothing of what it is', () => {
  const mine = put({}, 'a', closing("The test results from Leo's doctor", '2027-01-06', '2027-01-05'));
  const all = read(mine, '2027-01-07');
  assert.deepEqual([askedToday(all, '2027-01-07'), dreadLine(all, '2027-01-07')], [null, null]);
  assert.equal(dreadInvite(all), 'What I wrote is here, open again');
  assert.equal(dreadInvite(read(put(mine, 'a', [['asked', '2027-01-07']]), '2027-01-08')), DREAD_INVITE, 'once I put it away');
});
