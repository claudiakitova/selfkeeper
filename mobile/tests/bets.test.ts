// The bet about a coming month (src/core/bets.ts): it guesses from the past only, keeps a fair score, can't change a closed
// guess, and says who was right.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { betFor, monthFrom, opened, openedWords, openMonth, points, question, seal, sealed, scoreWords, type Bet } from '../src/core/bets.ts';
import { buildLife, type Life } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const mira = buildLife(photos, [], [], new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8')), files);

type Small = Pick<Life, 'months' | 'trips' | 'photosByDay'>;
/** A life of steps: one number a day for each month from `first`. */
function walked(first: string, perDay: number[], days = 28): Small {
  const months = new Map();
  perDay.forEach((n, i) => {
    const month = monthFrom(first, i);
    months.set(month, { month, steps: new Map(Array.from({ length: days }, (_, d) => [`${month}-${String(d + 1).padStart(2, '0')}`, n])) });
  });
  return { months, trips: [], photosByDay: new Map() } as unknown as Small;
}
/** A life of photos from `first` to `last` with a trip in each of the months named. */
function travelled(first: string, last: string, away: string[]): Small {
  const photosByDay = new Map([[`${first}-01`, 1], [`${last}-28`, 1]]);
  return { months: new Map(), trips: away.map((m) => ({ start: `${m}-05`, end: `${m}-09` })), photosByDay } as unknown as Small;
}

test('months are counted over the end of a year', () => {
  assert.equal(monthFrom('2026-12', 1), '2027-01');
  assert.equal(monthFrom('2026-01', -1), '2025-12');
  assert.equal(monthFrom('2026-01', -12), '2025-01');
});

test('it learns that I go back and forth, and that I travel every July', () => {
  const zigzag = betFor(walked('2025-01', Array.from({ length: 20 }, (_, i) => (i % 2 ? 9000 : 5000))), 'steps', '2026-09');
  assert.equal(zigzag?.its, false); // August, the 20th month, was a high one
  assert.ok(zigzag && zigzag.score.right / zigzag.score.of > 0.7);
  const often = [2021, 2022, 2023, 2024, 2025].flatMap((y) => [`${y}-01`, `${y}-04`, `${y}-07`]);
  const july = travelled('2021-01', '2026-06', [...often, '2026-01', '2026-04']);
  assert.equal(betFor(july, 'trip', '2026-07')?.its, true);
  assert.equal(betFor(july, 'trip', '2026-06')?.its, false);
});

test('what comes later never changes a guess or its score', () => {
  const values = [5000, 6000, 5500, 7000, 6500, 4000, 8000, 7500, 6000, 6100, 5900, 7000, 4500, 5000];
  const short = betFor(walked('2025-01', values.slice(0, 10)), 'steps', '2025-11');
  const long = betFor(walked('2025-01', values), 'steps', '2025-11');
  assert.ok(short);
  assert.deepEqual(long, short);
});

test('it does not bet when it cannot know', () => {
  assert.equal(betFor(walked('2025-01', [5000, 6000, 7000]), 'steps', '2025-04'), null); // too short
  assert.equal(betFor(walked('2025-01', Array(14).fill(6000), 12), 'steps', '2026-03'), null); // too few days a month
  assert.equal(betFor(walked('2025-01', Array(14).fill(6000)), 'steps', '2026-09'), null); // the month before is missing
  assert.equal(betFor(travelled('2021-01', '2026-06', []), 'trip', '2026-07'), null); // never away
  assert.equal(betFor(travelled('2021-01', '2026-06', ['2021-07', '2023-07', '2025-07']), 'trip', '2026-07'), null); // seldom away
  assert.equal(betFor(travelled('2021-01', '2026-06', []), 'steps', '2026-07'), null);
});

test('I can bet in the last ten days of a month and in the first week', () => {
  assert.equal(openMonth('2026-12-23'), '2027-01');
  assert.equal(openMonth('2027-01-07'), '2027-01');
  assert.equal(openMonth('2027-01-08'), null);
  assert.equal(openMonth('2026-02-18'), null);
  assert.equal(openMonth('2026-02-19'), '2026-03');
});

test('a closed bet keeps both guesses and opens when the month is over', () => {
  const life = walked('2025-01', [5000, 6000, 5500, 7000, 6500, 4000, 8000, 7500, 6000, 6100, 5900, 7000]);
  const bet: Bet = { kind: 'steps', month: '2025-12', its: false, score: { right: 6, of: 10 } };
  const mine = seal({}, bet, true);
  assert.deepEqual(sealed(mine, 'steps', '2025-12'), { my: true, its: false });
  assert.deepEqual(opened(life, mine, '2025-12-31'), []);
  const [open] = opened(life, mine, '2026-01-01');
  assert.deepEqual(open, { kind: 'steps', month: '2025-12', my: true, its: false, was: true });
  assert.equal(openedWords(open), 'I walked more in December. I was right, and my digital self was wrong.');
  assert.equal(sealed({ 'bet:2025-12:steps': 'something else' }, 'steps', '2025-12'), null);
  assert.deepEqual(opened(life, seal({}, { ...bet, month: '2026-01' }, true), '2026-02-02'), []); // no steps came in: it waits
});

test('the words ask about the right months', () => {
  assert.equal(question({ kind: 'steps', month: '2027-01' }), 'Will I walk more in January than in December?');
  assert.equal(question({ kind: 'trip', month: '2027-01' }), 'Will I go on a trip in January?');
  assert.equal(scoreWords({ right: 6, of: 10 }), 'It would have been right in 6 of my last 10 months.');
});

test('on the made-up life it bets on steps with a score that can lose, and not on trips, which are one a year', () => {
  const bet = betFor(mira, 'steps', '2025-07');
  assert.ok(bet && bet.score.of >= 6 && bet.score.right < bet.score.of);
  assert.equal(betFor(mira, 'trip', '2025-08'), null);
  assert.ok(points(mira, 'trip', '2025-07').some((p) => p.value === 1));
});
