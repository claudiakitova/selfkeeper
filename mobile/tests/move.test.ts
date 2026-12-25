// Do I expect to move? (src/core/move.ts): my answer first, the study's number for my age or none, and how it went, once, in a year.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Part } from '../src/core/ahead-me.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { askOn, askWords, BORN_KEY, cameWords, hasNumbers, howWords, isDue, moveInvite, moveLine, moves, moveToday, myBirthYear, sampleMove, saidWords, saying, study, thenWords, waiting, type Says } from '../src/core/move.ts';

const TODAY = '2027-01-08';
const put = (mine: Mine, id: string, parts: Part[]) => parts.reduce((now, [part, words]) => withMine(now, mineKey.part('move', id, part), words), mine);

test("the study's numbers, for my age group and my own answer", () => {
  const share = (born: number, said: Says) => study(born, said, TODAY)?.count.yes;
  assert.deepEqual([share(2000, 'yes'), share(2000, 'unsure'), share(2000, 'no')], [68, 49, 35]);
  assert.deepEqual([share(1990, 'yes'), share(1990, 'unsure'), share(1990, 'no')], [70, 53, 26]);
  assert.equal(study(2000, 'no', TODAY)?.words, 'Of people in their twenties who said no, about a third had a new address a year later.');
  assert.equal(study(1990, 'unsure', TODAY)?.words, 'Of people from 30 to 42 who didn’t know, about half had a new address about two years later.');
  assert.match(study(1990, 'no', TODAY)?.note ?? '', /^26 of 100\. From the National Longitudinal Survey of Youth 1997, US Bureau of Labor Statistics: people born 1980 to 1984/);
  // a year of birth can mean two ages: what it says is right for both
  assert.match(study(1997, 'no', TODAY)?.note ?? '', /I turn 30 this year, so they stand for my age\./);
  // why it answers with two years: at that age it asks every other year
  assert.match(study(1990, 'no', TODAY)?.note ?? '', /At that age it asks them every two years\./);
  assert.ok(!/every two years/.test(study(2002, 'no', TODAY)?.note ?? ''));
  assert.ok(!/I turn/.test(`${study(1996, 'no', TODAY)?.note}${study(1998, 'no', TODAY)?.note}`));
});

test('no number outside 20 to 42, and none when I never said when I was born', () => {
  for (const [age, has] of [[19, false], [20, true], [29, true], [30, true], [42, true], [43, false], [80, false]] as const) assert.equal(hasNumbers(2027 - age, TODAY), has, String(age));
  assert.equal(study(1970, 'no', TODAY), null);
  assert.equal(study(null, 'no', TODAY), null);
  assert.equal(hasNumbers(null, TODAY), null);
  assert.equal(moveInvite(null, TODAY), 'I answer, and in a year I see how it went');
  assert.equal(moveInvite(1970, TODAY), 'I answer, and in a year I see how it went');
  assert.equal(moveInvite(1990, TODAY), 'I answer first, then I see how it went for others');
});

test('my birth year is what I said: with where I was born, or here', () => {
  assert.equal(myBirthYear({}, []), null);
  assert.equal(myBirthYear({ [BORN_KEY]: '1990' }, []), 1990);
  assert.equal(myBirthYear({ [BORN_KEY]: '1990', [mineKey.answer('born')]: 'Brno, 1991' }, []), 1991);
  assert.equal(myBirthYear({ [BORN_KEY]: 'long ago' }, []), null);
  assert.deepEqual(moves({ [BORN_KEY]: '1990' }, TODAY), [], 'and the year is not an answer');
});

test('it asks in a year, on one day only, and never says that I did not answer', () => {
  let mine = put({}, 'a', saying('no', TODAY));
  assert.equal(moveLine(moves(mine, TODAY), TODAY), 'I said no on January 8');
  assert.equal(askOn(moves(mine, TODAY)[0]), '2028-01-08');
  assert.equal(askWords(moves(mine, TODAY)[0], TODAY), 'On January 8, 2028, it asks me how it went.');
  assert.equal(moveToday(moves(mine, '2028-01-07'), '2028-01-07'), null);
  assert.equal(moveToday(moves(mine, '2028-01-20'), '2028-01-20')?.id, 'a');
  assert.equal(moveLine(moves(mine, '2028-01-20'), '2028-01-20'), 'A year has passed');
  mine = put(mine, 'a', [['asked', '2028-01-20']]);
  assert.equal(moveToday(moves(mine, '2028-01-21'), '2028-01-21'), null);
  assert.ok(isDue(moves(mine, '2028-01-21')[0], '2028-01-21'), 'the page still has the question');
  assert.equal(moveLine(moves(mine, '2028-01-21'), '2028-01-21'), 'I said no on January 8, 2027');
  assert.equal(howWords(moves(mine, '2028-01-21')[0], '2028-01-21'), 'Do I have a new address?');
  assert.equal(howWords(moves(mine, '2029-01-21')[0], '2029-01-21'), 'Did I have a new address within a year?');
  assert.equal(askOn({ on: '2028-02-29' }), '2029-02-28');
});

test('what came of it', () => {
  const of = (said: Says, came: string) => moves(put({}, 'a', [...saying(said, '2026-01-01'), ['came', came]]), TODAY)[0];
  assert.equal(cameWords(of('no', 'no')), 'It went as I said.');
  assert.equal(cameWords(of('no', 'yes')), 'It went the other way.');
  assert.equal(cameWords(of('unsure', 'yes')), 'I moved.');
  assert.equal(thenWords(of('yes', 'no')), 'I said yes, and I stayed');
  assert.equal(waiting([of('no', 'no')]), null, 'and I can answer again');
  assert.equal(moveLine([of('no', 'no')], TODAY), null);
  assert.equal(saidWords(of('unsure', 'no'), TODAY), 'I didn’t know on January 1, 2026');
});

test('answers that broke are no answers', () => {
  assert.deepEqual(moves({ 'move:a:said': 'perhaps', 'move:a:on': '2027-01-01', 'move:b:on': '2027-01-01' }, TODAY), []);
  assert.equal(moves({ 'move:a:said': 'no', 'move:a:on': 'soon' }, TODAY)[0].on, TODAY);
});

test("Irene's: she answered a year ago, and the question is open", () => {
  for (const today of ['2026-12-25', '2027-07-01', '2028-02-29', '2029-03-01']) {
    const mine = sampleMove(today);
    assert.equal(waiting(moves(mine, today)), null);
    assert.equal(moves(mine, today)[0].came, 'no');
    assert.ok(hasNumbers(myBirthYear(mine, []), today));
  }
});
