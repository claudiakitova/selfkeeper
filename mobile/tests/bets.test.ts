// The bet about my steps (src/core/bets.ts): it guesses from the past only, keeps a fair score, can't change a closed
// guess, and says who was right.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { betFor, hasSteps, lastSteps, monday, opened, openedWords, openNow, points, question, scoreWords, seal, sealed, tally, wasWords, type Bet } from '../src/core/bets.ts';
import { addDays } from '../src/core/dates.ts';
import { buildLife, type Life } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));

/** A life with these steps, a day each from `first`; null is a day without any. */
function walked(first: string, steps: (number | null)[]): Life {
  const months = new Map<string, { steps: Map<string, number> }>();
  steps.forEach((n, i) => {
    const day = addDays(first, i);
    const month = day.slice(0, 7);
    if (!months.has(month)) months.set(month, { steps: new Map() });
    if (n !== null) months.get(month)!.steps.set(day, n);
  });
  return { months } as unknown as Life;
}
/** Steps that jump around 6,000 by chance, the same way every run. */
function jumpy(n: number): number[] {
  let seed = 7;
  return Array.from({ length: n }, () => {
    seed = (seed * 48271) % 2147483647;
    return 4000 + Math.floor((seed / 2147483647) * 4000);
  });
}

test('weeks start on Monday', () => {
  assert.equal(monday('2026-12-23'), '2026-12-21');
  assert.equal(monday('2026-12-21'), '2026-12-21');
  assert.equal(monday('2026-12-27'), '2026-12-21');
  assert.equal(monday('2027-01-01'), '2026-12-28');
});

test('after an unusual day it expects a more usual one, and it is right more often than not', () => {
  const steps = jumpy(80);
  const high = betFor(walked('2026-01-01', [...steps, 15000]), 'day', addDays('2026-01-01', 81));
  assert.equal(high?.its, false);
  const low = betFor(walked('2026-01-01', [...steps, 500]), 'day', addDays('2026-01-01', 81));
  assert.equal(low?.its, true);
  assert.equal(high?.score.of, 60);
  assert.ok(high && high.score.right / high.score.of > 0.6);
});

test('it finds the way that fits me: someone who always walks more than the day before', () => {
  const growing = Array.from({ length: 40 }, (_, i) => 3000 + i * 100);
  const bet = betFor(walked('2026-01-01', growing), 'day', addDays('2026-01-01', 40));
  assert.equal(bet?.its, true);
});

test('what comes later never changes a guess or its score', () => {
  const steps = jumpy(120);
  const at = addDays('2026-01-01', 70);
  assert.deepEqual(betFor(walked('2026-01-01', steps), 'day', at), betFor(walked('2026-01-01', steps.slice(0, 70)), 'day', at));
  const week = monday(at);
  assert.deepEqual(betFor(walked('2026-01-01', steps), 'week', week), betFor(walked('2026-01-01', steps.slice(0, 70)), 'week', week));
});

test('it does not bet when it cannot know', () => {
  assert.equal(betFor(walked('2026-01-01', jumpy(6)), 'day', '2026-01-07'), null); // too short
  assert.equal(betFor(walked('2026-01-01', [...jumpy(40), null]), 'day', addDays('2026-01-01', 41)), null); // no steps yesterday
  assert.equal(betFor(walked('2026-01-01', []), 'week', '2026-01-05'), null);
  // a week with four days of steps doesn't count
  assert.deepEqual(points(walked('2026-01-05', [1, 2, 3, 4, null, null, null, 5, 5, 5, 5, 5]), 'week', '2026-01-19'), [{ at: '2026-01-12', value: 5 }]);
  // a day of zero steps is a phone left at home, not a day
  assert.equal(points(walked('2026-01-05', [0, 5]), 'day', '2026-01-19').length, 1);
});

test('I can bet on today until noon, and on the week on its first two days', () => {
  assert.deepEqual(openNow('2026-12-21', 9).map((b) => b.kind), ['day', 'week']);
  assert.deepEqual(openNow('2026-12-22', 13), [{ kind: 'week', at: '2026-12-21' }]);
  assert.deepEqual(openNow('2026-12-23', 13), []);
});

test('a closed bet keeps both guesses, opens when the day is over, and waits when no steps came in', () => {
  const life = walked('2026-01-01', [5000, 6000, 4000]);
  const bet: Bet = { kind: 'day', at: '2026-01-02', its: false, score: { right: 6, of: 10 } };
  let mine = seal({}, bet, true);
  assert.deepEqual(sealed(mine, 'day', '2026-01-02'), { my: true, its: false });
  assert.deepEqual(opened(life, mine, '2026-01-02'), []);
  mine = seal(mine, { ...bet, at: '2026-01-03' }, true);
  mine = seal(mine, { ...bet, at: '2026-01-04' }, true);
  const open = opened(life, mine, '2026-01-06');
  assert.deepEqual(open.map((b) => [b.at, b.was]), [['2026-01-03', false], ['2026-01-02', true]]);
  assert.equal(openedWords(open[1]), 'I walked more than the day before. I was right, and my digital self was wrong.');
  assert.deepEqual(tally(open), { my: 1, its: 1, of: 2 });
  assert.equal(sealed({ 'bet:day:2026-01-02': 'something else' }, 'day', '2026-01-02'), null);
});

test('the words', () => {
  assert.equal(question('week'), 'Will I walk more this week than last week?');
  assert.equal(scoreWords('day', { right: 44, of: 60 }), 'It would have been right on 44 of my last 60 days.');
  assert.equal(scoreWords('week', { right: 19, of: 26 }), 'It would have been right in 19 of my last 26 weeks.');
});

test('on the made-up life it bets on both, with a score that can lose, and quickly', () => {
  const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
  const irene = buildLife(photos, [], [], new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8')), files);
  for (const [kind, at] of [['day', '2025-06-30'], ['week', '2025-06-30']] as const) {
    const bet = betFor(irene, kind, at);
    assert.ok(bet, kind);
    assert.ok(bet.score.right < bet.score.of && bet.score.right * 2 > bet.score.of, JSON.stringify(bet));
  }
});

test('what it is compared with, and whether there are steps to bet on', () => {
  const life = walked('2026-01-05', [...Array(14).fill(6000), 6412]);
  assert.equal(wasWords(life, { kind: 'day', at: '2026-01-20' }), 'Yesterday I walked 6,412 steps.');
  assert.equal(wasWords(life, { kind: 'week', at: '2026-01-19' }), 'Last week I walked 6,000 steps a day.');
  assert.equal(lastSteps(life, '2026-02-01'), '2026-01-19');
  assert.equal(hasSteps(life, '2026-02-01'), true);
  assert.equal(hasSteps(walked('2026-01-05', [5000]), '2026-02-01'), false);
});
