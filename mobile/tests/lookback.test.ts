// What my digital self would have said about the last month and the last year that are over (src/core/lookback.ts): made
// from my life as it was then, with nothing of what came after, and told without the names of those it was wrong about.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { guessingDay, lookAtMonth, outcome, type Guess } from '../src/core/ahead.ts';
import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { buildLife, type Life } from '../src/core/life.ts';
import { asOf, backCount, backWords, lookBack, partTitle, saidThen, stayedThen, thenWords, type Looked } from '../src/core/lookback.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import type { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const irene = buildLife(photos, [], [], towns, files);
const day = guessingDay('2026-12-24', true, irene.people);
const TODAY = '2026-01-05';

const monthNo = (i: number) => `${2021 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
type Said = { talk?: [string, number][]; photos?: number; notes?: string[] };
/** An invented life of five years, January 2021 to December 2025: the same months over and over, and what some say instead. */
function lived(not: Record<string, Said> = {}, n = 60) {
  const months = new Map<string, unknown>();
  const sent = new Map<string, number>();
  for (let i = 0; i < n; i += 1) {
    const month = monthNo(i);
    const { talk = [['Ann Lee', 60], ['Ben Fox', 40], ['Cat Orr', 30], ['Dan Roe', 20]], photos: taken = 20, notes = [] } = not[month] ?? {};
    months.set(month, { month, photos: taken, photoIds: ['a'], talk, stories: [], posts: [], comments: [], asked: [], calendar: [], notes: notes.map((title) => ({ id: title, date: month, title, note: '' })) });
    sent.set(month, talk.reduce((all, [, k]) => all + k, 0));
  }
  const last = `${monthNo(n - 1)}-31`;
  const people = ['Ann Lee', 'Ben Fox', 'Cat Orr', 'Dan Roe'].map((name) => ({ name, first: '2021-01-01', last, messages: 999, mine: 500, busiest: '', group: false }));
  return { life: { months, people, trips: [] } as unknown as Life, files: { sent, steps: new Map(), replies: [], moods: [] } as unknown as FileLife };
}
const back = ({ life, files: f }: ReturnType<typeof lived>, mine: Mine = {}, today = TODAY) => lookBack(life, f, mine, today);

test('the last month and the last year, each from what was here before it', () => {
  const found = back(lived());
  assert.ok(found);
  assert.deepEqual(found.parts.map(({ about, from }) => [about, from]), [['2025-12', '2025-11-30'], ['2025', '2024-12-31']]);
  assert.equal(partTitle(found.parts[0]), 'About December 2025, knowing nothing after Nov 30, 2025');
  assert.equal(backWords(found.parts), `All ${backCount(found.parts).of} came true`);
  assert.equal(stayedThen(found), 'I wrote with 4 people then. It expected all of them to still be there at the end of 2025, and so it was.');
  // too little of my past, nothing
  assert.equal(back(lived({}, 8), {}, '2021-09-05'), null);
});

test('nothing that came later is in the guesses', () => {
  const { life, files: f } = lived();
  const other = lived(Object.fromEntries(Array.from({ length: 12 }, (_, i): [string, Said] => [monthNo(48 + i), { talk: [['Eve New', 900]], photos: 500 }])));
  other.life.people.push({ ...other.life.people[0], name: 'Eve New', first: '2025-01-01' });
  const then = asOf(life, f, null, '2024-12');
  assert.equal(then.today, '2025-01-01'); // on its last day a month isn't over yet, and it would be left out
  const same = (a: ReturnType<typeof asOf>) => JSON.stringify(lookAtMonth(a.life, a.files, {}, a.today, '2025-01', a.ends));
  assert.equal(same(asOf(other.life, other.files, null, '2024-12')), same(then));
  assert.ok(!asOf(other.life, other.files, null, '2024-12').life.people.some(({ name }) => name === 'Eve New'));
  // and it is told that it went wrong
  const found = back(other);
  const year = found?.parts.find(({ about }) => about === '2025');
  assert.ok(year && year.guesses.some(({ was, told }) => was && told === 'It was 6,000.')); // photos: more than it said
  assert.equal(found?.people?.stayed, 0);
  assert.match(stayedThen(found!), /It expected all of them to still be there at the end of 2025, and it was none\.$/);
});

test('someone it was wrong about is not named, and those who are gone are not in it', () => {
  // Ann, the first of all, falls silent in December
  const quiet = lived({ '2025-12': { talk: [['Ben Fox', 40], ['Cat Orr', 30], ['Dan Roe', 20]] } });
  const [month] = back(quiet)!.parts;
  const wrong = month.guesses.find(({ guess }) => guess.kind === 'first') as Looked;
  assert.equal(wrong.was, false);
  assert.equal(thenWords(wrong, month.about, quiet.life.people), "Who I'd write with most in December.");
  assert.equal(wrong.told, 'It was Ben and Cat.');
  const words = (parts: NonNullable<ReturnType<typeof back>>['parts']) => parts.flatMap((part) => part.guesses.map((one) => `${thenWords(one, part.about, quiet.life.people)} ${one.told}`)).join('\n');
  assert.ok(!words(back(quiet)!.parts.slice(0, 1)).includes('Ann'));
  assert.ok(!saidThen(back(quiet)!, quiet.life.people, '2025-12').includes('Ann'));
  // marked as gone: not a word, not even in what it turned out to be
  const mine: Mine = { [mineKey.personGone('Ben Fox')]: 'yes' };
  const found = back(quiet, mine)!;
  assert.ok(!words(found.parts).includes('Ben'));
  assert.equal(found.people?.of, 3);
  assert.ok(words(back(lived())!.parts).includes("At least two of the three people I'd been writing with most will be in my top three in December too. It was Ann, Ben and Cat."));
});

test('a hard month and a year in care are passed over', () => {
  assert.deepEqual(back(lived({ '2025-12': { notes: ["Grandpa's funeral"] } }))!.parts.map(({ about }) => about), ['2025-11', '2025']);
  assert.deepEqual(back(lived(), { [mineKey.care('2025-06')]: 'yes' })!.parts.map(({ about }) => about), ['2025-12', '2024']);
  assert.deepEqual(back(lived(), { [mineKey.care('2025')]: 'yes' })!.parts.map(({ about }) => about), ['2024']);
  assert.equal(back(lived({}, 36), { [mineKey.care('2023')]: 'yes' }, '2024-01-05'), null); // too few guesses about 2022 are left to say anything
});

test('with few guesses about last month, the ones before it are held against what came too', () => {
  // two and a half years of photos and nothing else: a guess or two about each month, and none yet about the year
  const months = new Map(Array.from({ length: 30 }, (_, i) => [monthNo(30 + i), { month: monthNo(30 + i), photos: 40 + ((i * 7) % 11), photoIds: ['a'], talk: [], stories: [], posts: [], comments: [], asked: [], calendar: [], notes: [] }]));
  const life = { months, people: [], trips: [] } as unknown as Life;
  const f = { sent: new Map(), steps: new Map(), replies: [], moods: [] } as unknown as FileLife;
  const found = lookBack(life, f, {}, TODAY)!;
  const about = found.parts.map((part) => part.about).filter((one) => one.length > 4);
  assert.ok(about.length > 1, 'more than one month');
  assert.deepEqual(about, ['2025-12', '2025-11', '2025-10'].slice(0, about.length)); // the last one first
  assert.ok(found.parts.reduce((all, part) => all + part.guesses.length, 0) >= 3);
  for (const part of found.parts) assert.ok(part.from < part.about, 'each from what was here before it');
  // a round number that came in the month before isn't guessed any more: 40 photos a month, the 2,000th in month 50
  const many = lived(Object.fromEntries(Array.from({ length: 60 }, (_, i): [string, Said] => [monthNo(i), { photos: i === 47 ? 200 : 40 }])));
  const rounds = back(many)!.parts.flatMap((part) => part.guesses.filter(({ guess }) => guess.kind === 'round').map(({ told }) => told));
  assert.ok(rounds.length && rounds.every((told) => !/2024/.test(told ?? '')), rounds.join(' '));
  // where one month and the year have enough, it stays at one
  assert.equal(back(lived())!.parts.filter((part) => part.about.length > 4).length, 1);
});

test('what a guess turned out to be, and how far a year has come', () => {
  const { life, files: f } = lived({ '2025-11': { photos: 1234 }, '2025-10': { photos: 0 } });
  const how = (guess: object, today = TODAY) => outcome({ score: { right: 9, of: 10 }, ...guess } as Guess, life, f, today);
  assert.deepEqual(how({ kind: 'least', what: 'photos', at: '2025-11', n: 50 }), { was: true, told: 'It was 1,234.' });
  assert.deepEqual(how({ kind: 'least', what: 'photos', at: '2025-10', n: 50 }), { was: false, told: 'There were none.' });
  assert.deepEqual(how({ kind: 'than', what: 'sent', at: '2025-11', more: true, before: 150 }), { was: false, told: 'It was 150.' });
  assert.deepEqual(how({ kind: 'first', at: '2025-11', who: ['Ann Lee'] }), { was: true, told: 'It was Ann and Ben.' });
  assert.deepEqual(how({ kind: 'back', at: '2025-11' }), { was: false, told: null });
  assert.deepEqual(how({ kind: 'round', at: '2025-03', n: 1000, who: '\nphotos' }), { was: true, told: 'It came in February 2025.' });
  // a year that goes on
  assert.deepEqual(how({ kind: 'year', what: 'photos', at: '2025', n: 200, past: 240 }, '2025-06-05'), { was: null, told: '100 up to May.' });
  assert.deepEqual(how({ kind: 'year', what: 'photos', at: '2025', n: 90, past: 240 }, '2025-06-05'), { was: true, told: '100 up to May.' });
  assert.deepEqual(how({ kind: 'year', what: 'photos', at: '2024', n: 300, past: 240 }), { was: false, told: 'It was 240.' });
  assert.deepEqual(how({ kind: 'year', what: 'photos', at: '2026', n: 200, past: 240 }), { was: null, told: null });
  assert.deepEqual(how({ kind: 'least', what: 'photos', at: '2026-01', n: 5 }), { was: null, told: null });
  // where my copy of the chats ends too soon, a number is not the whole of it
  const ends = new Map([['Ann Lee', '2025-10-10'], ['Ben Fox', '2025-10-10']]);
  assert.deepEqual(outcome({ kind: 'least', what: 'sent', at: '2025-11', n: 500, score: { right: 9, of: 10 } }, life, f, TODAY, ends), { was: null, told: null });
  assert.deepEqual(outcome({ kind: 'least', what: 'sent', at: '2025-11', n: 50, score: { right: 9, of: 10 } }, life, f, TODAY, ends), { was: true, told: null });
});

test('Ask says how it would have done', async () => {
  const at = lifeToAsk({ life: irene, files, notes: [], mine: {}, today: '2026-12-24', name: 'Irene Brooks', records: records(files, irene, []), pairs: pairs(files), guessFrom: day });
  const say = async (question: string) => { const { reply } = await firstAnswer(question, at); return reply.kind === 'answer' && reply.open === 'ahead' ? reply.say : `${reply.kind}`; };
  const { right, of } = backCount(lookBack(irene, files, {}, day)!.parts);
  const count = `Asked beforehand about October 2026 and 2025, it would have got ${right} of ${of} right.`;
  assert.ok((await say('How good are your guesses?')).endsWith(count));
  for (const question of ['Would you have been right about 2025?', 'Would you have guessed my 2025?', 'Would my digital self have known?']) assert.ok((await say(question)).startsWith(count), question);
  assert.equal(await say('What would you have said about my 2025?'), "Before 2025 began, it would have said: “I'll write at least 300 messages in 2025.” It was 347. “I'll take at least 10 photos in 2025.” It was 51.");
  assert.match(await say('What would you have said about last month?'), /^Before October 2026 began, it would have said: “/);
  assert.equal(await say('Угадала бы ты мой 2025 год?'), `Если спросить заранее, про октябрь 2026 и 2025 год сбылось бы ${right} из ${of}.`);
  for (const question of ['Would Anna have known?', 'What would you have said to Leo?', 'What would Leo have said about my 2025?']) assert.notEqual((await say(question)).slice(0, 5), 'Asked', question);
});
