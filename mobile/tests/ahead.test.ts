// My year ahead (src/core/ahead.ts): it guesses only from what came before, says how often it was right, keeps the
// guesses as they were, says which came true, and never names someone I marked.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import {
  aheadNow, aroundWords, bigWords, cameTrue, chanceWords, fairWords, guessingDay, guessWords, howMany, keep, keptFor, keptSoFar, keptWords, likeWords, lookAhead,
  lookAtMonth, lowWords, monthAhead, monthly, monthOver, monthsKept, monthToKeep, overWords, plainNumber, soFar, stayed, stayedWords, yearAhead, yearShown, yearsToShow, type Guess,
} from '../src/core/ahead.ts';
import { buildLife, type Life } from '../src/core/life.ts';
import { mineKey, withMine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import type { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const irene = buildLife(photos, [], [], new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8')), files);

const monthNo = (i: number) => `${2020 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
/** A life of so many months from January 2020: each month says how much I wrote with whom. */
function lived(n: number, talk: (i: number) => Record<string, number>) {
  const months = new Map<string, unknown>();
  const sent = new Map<string, number>();
  const names = new Map<string, number>();
  let last = 0;
  for (let i = 0; i < n; i += 1) {
    const with_ = Object.entries(talk(i)).filter(([, k]) => k > 0);
    months.set(monthNo(i), { photos: 0, talk: with_, stories: [], posts: [], comments: [], asked: [] });
    sent.set(monthNo(i), with_.reduce((all, [, k]) => all + k, 0));
    for (const [name, k] of with_) names.set(name, (names.get(name) ?? 0) + k);
    last = i;
  }
  const people = [...names].map(([name, messages]) => ({ name, first: '2020-01-01', last: `${monthNo(last)}-28`, messages, mine: messages, busiest: '', group: name === 'Climbing group' }));
  return { life: { months, people } as unknown as Life, files: { sent, steps: new Map(), replies: [] } as unknown as FileLife };
}
const steady = () => ({ 'Ann Lee': 60, 'Ben Fox': 30, 'Cat Ray': 20, 'Climbing group': 500 });
const find = <K extends Guess['kind']>(list: Guess[], kind: K, what?: string) => list.find((g) => g.kind === kind && (!what || ('what' in g && g.what === what))) as Extract<Guess, { kind: K }> | undefined;

test('which year and month it is about', () => {
  assert.deepEqual(['2026-06-30', '2026-07-01', '2026-12-31', '2027-01-01'].map(yearAhead), ['2026', '2027', '2027', '2027']);
  assert.deepEqual(['2026-08-05', '2026-12-31', '2027-01-01', '2027-06-30'].map(monthAhead), ['2027-01', '2027-01', '2027-02', '2027-07']);
});

test('numbers a person would say, never above the real one', () => {
  assert.deepEqual([7, 11, 59, 137, 1357, 12205].map(plainNumber), [7, 11, 55, 125, 1250, 10000]);
  for (let x = 1; x < 60000; x += 37) assert.ok(plainNumber(x) <= x && plainNumber(x) >= x * 0.8, String(x));
});

test('a steady life is easy to guess, and a group is not a person', () => {
  const { life, files: f } = lived(48, steady); // to December 2023
  const ahead = lookAhead(life, f, {}, '2024-01-10');
  assert.equal(ahead.year, '2024');
  assert.equal(ahead.month, '2024-02');
  assert.equal(ahead.from, '2023-12');
  assert.deepEqual(find(ahead.guesses, 'first')?.who, ['Ann Lee']);
  assert.deepEqual(find(ahead.guesses, 'two')?.who, ['Ann Lee', 'Ben Fox', 'Cat Ray']);
  assert.deepEqual(find(ahead.guesses, 'least', 'sent')?.score, { right: 35, of: 35 });
  assert.deepEqual(ahead.stay?.people.map((p) => p.name), ['Ann Lee', 'Ben Fox', 'Cat Ray']);
  assert.ok(ahead.stay!.people.every((p) => p.chance > 0.9 && p.chance < 1), 'never quite certain');
});

test('what comes later never changes a guess', () => {
  const talk = (i: number) => ({ 'Ann Lee': 40 + ((i * 7) % 23), 'Ben Fox': (i * 5) % 31, 'Cat Ray': i % 3 ? 9 : 0, 'Dan Moe': i % 7 ? 0 : 4 });
  const short = lived(48, talk);
  const long = lived(60, talk);
  // the long life, seen from the day the short one ends: its later months must not be read
  const seen = lookAhead(long.life, long.files, {}, '2024-01-10');
  const then = lookAhead(short.life, short.files, {}, '2024-01-10');
  assert.deepEqual(seen, then);
});

test('a few letters after my chats end do not make those months whole', () => {
  const { life, files: f } = lived(50, (i) => (i < 48 ? steady() : { 'Ann Lee': 2 })); // January and February 2024: letters only
  const ahead = lookAhead(life, f, {}, '2024-03-05');
  assert.equal(ahead.from, '2023-12');
  assert.ok(find(ahead.guesses, 'least', 'sent')!.n > 400);
  assert.equal(cameTrue({ kind: 'least', what: 'sent', at: '2024-01', n: 400, score: { right: 9, of: 10 } }, life, f, '2024-03-05'), null);
});

test('what stands beside a chance: how it went with people like them, and what a low one means', () => {
  assert.equal(likeWords({ right: 10, of: 21 }), 'people I wrote with this often stayed about 5 times in 10');
  assert.equal(likeWords({ right: 3, of: 4 }), 'people I wrote with this often stayed 3 of 4 times');
  assert.equal(likeWords({ right: 397, of: 4393 }), 'people I wrote with this often stayed about 1 time in 10');
  assert.equal(likeWords({ right: 257, of: 268 }), 'people I wrote with this often stayed nearly every time');
  assert.equal(likeWords(undefined), ''); // kept before the app counted it
  assert.equal(stayedWords({ right: 288, of: 321 }), 'about 9 in 10 people stayed that long');
  const list = (low: number, monthly?: number) => lowWords({ people: [{ name: 'Ann Lee', chance: 0.96 }, { name: 'Cat Ray', chance: low }], score: { right: 9, of: 10 }, monthly });
  assert.equal(list(0.44, 0.96), 'A low number means we write less often, not that someone matters less. People I write with every month are at 96%.');
  assert.equal(list(0.44), 'A low number means we write less often, not that someone matters less.');
  assert.equal(list(0.6, 0.65), 'A low number means we write less often, not that someone matters less.');
  assert.equal(list(0.7, 0.96), null);
});

test('people who come and go get a lower chance than the ones who stay', () => {
  // someone new every four months, for four months; Ann always
  const { life, files: f } = lived(60, (i) => ({ 'Ann Lee': 30, 'Ben Fox': 25, 'Cat Ray': 20, [`Guest ${Math.floor(i / 4)}`]: 10 }));
  const stay = lookAhead(life, f, {}, '2025-01-10').stay;
  const chance = (name: string) => stay!.people.find((p) => p.name === name)!.chance;
  assert.ok(chance('Ann Lee') > 0.9);
  assert.ok(chance('Guest 14') < 0.3, String(chance('Guest 14')));
});

test('one message after two years does not make someone surer than those I write with every month', () => {
  // four people were new once and stayed, Ivy wrote every month and stopped, and Eve comes back with one message
  const news = { 'Dan Poe': 12, 'Fay Orr': 15, 'Gus Ash': 18, 'Hal Lim': 21 };
  const { life, files: f } = lived(60, (i) => ({
    ...steady(),
    ...Object.fromEntries(Object.entries(news).filter(([, from]) => i >= from).map(([name]) => [name, 5])),
    ...(i < 34 ? { 'Ivy Fry': 8 } : {}), ...(i < 30 && i % 2 === 0 ? { 'Eve Poe': 9 } : {}), ...(i === 59 ? { 'Eve Poe': 1 } : {}),
  }));
  const people = lookAhead(life, f, {}, '2025-01-10').stay!.people;
  assert.equal(people.length, 8);
  assert.equal(people.at(-1)!.name, 'Eve Poe', JSON.stringify(people));
  assert.ok(people.at(-1)!.chance < people[0].chance);
});

test('who I write with in far fewer months than a year before is counted, whatever the chance says', () => {
  // Dan and I wrote every month for three years, and in seven of the last twelve
  const { life, files: f } = lived(48, (i) => ({ ...steady(), ...(i < 36 || i % 12 < 7 ? { 'Dan Poe': 10 } : {}), ...(i % 2 ? { 'Eve Poe': 4 } : {}) }));
  const ahead = lookAhead(life, f, {}, '2024-01-10');
  assert.deepEqual(ahead.fewer, [{ name: 'Dan Poe', now: 7, before: 12 }], 'not Eve, who always wrote every second month');
  assert.equal(lookAhead(life, f, { [mineKey.personQuiet('Dan Poe')]: 'yes' }, '2024-01-10').fewer, undefined);
  assert.ok(!keptWords(ahead, '2024-01-10').includes('fewer'), 'it is counted again each time, not kept');
});

test('a copy that ended is not a silence: the guesses start where my copies of most chats end', () => {
  // Ann, Ben, Cat and the group are in a copy up to October 15, 2024; Dee writes on my phone, which goes to today
  const { life, files: f } = lived(62, (i) => ({ ...(i < 58 ? steady() : {}), ...(i > 56 ? { 'Dee Poe': 200 } : {}) }));
  const ends = new Map([...['Ann Lee', 'Ben Fox', 'Cat Ray', 'Climbing group'].map((name) => [name, '2024-10-15'] as const), ['Dee Poe', '2025-03-09']]);
  const names = (list: { name: string }[] | undefined) => (list ?? []).map(({ name }) => name).sort();
  const ahead = lookAhead(life, f, {}, '2025-03-10', ends);
  assert.equal(ahead.from, '2024-09');
  assert.deepEqual(names(ahead.stay?.people), ['Ann Lee', 'Ben Fox', 'Cat Ray']);
  assert.equal(ahead.fewer, undefined);
  assert.deepEqual(find(ahead.guesses, 'first')?.who, ['Ann Lee']);
  const blind = lookAhead(life, f, {}, '2025-03-10');
  assert.deepEqual([blind.from, names(blind.stay?.people), names(blind.fewer)], ['2025-02', ['Dee Poe'], []], 'without the ends only Dee would be left');
  // once most of my messages are where the copies go on, the old copy no longer holds the rest back
  const later = lived(74, (i) => ({ ...(i < 58 ? steady() : {}), ...(i > 56 ? { 'Dee Poe': 200 } : {}) }));
  assert.equal(lookAhead(later.life, later.files, {}, '2026-03-10', new Map([...ends, ['Dee Poe', '2026-03-09']])).from, '2026-02');
});

test('a WhatsApp chat I added before the others counts up to its own end', () => {
  const { life, files: f } = lived(62, (i) => ({ 'Ben Fox': 60, 'Cat Ray': 50, ...(i < 56 ? { 'Ann Lee': 10 } : {}) })); // Ann's up to August 2024
  const ends = new Map([['Ann Lee', '2024-08-30'], ['Ben Fox', '2025-03-09'], ['Cat Ray', '2025-03-09']]);
  const ahead = lookAhead(life, f, {}, '2025-03-10', ends);
  assert.equal(ahead.from, '2025-02');
  const ann = ahead.stay!.people.find(({ name }) => name === 'Ann Lee')!;
  assert.ok(ann.chance > 0.9 && !ahead.fewer);
  // the same months without knowing where her copy ends look like a friend who is fading
  assert.deepEqual(lookAhead(life, f, {}, '2025-03-10').fewer?.map(({ name }) => name), ['Ann Lee']);
  // over a year without a newer copy says nothing of now, and it is no silence either
  const old = lookAhead(life, f, {}, '2025-03-10', new Map([...ends, ['Ann Lee', '2023-11-02']]));
  assert.ok(!JSON.stringify([old.stay, old.fewer]).includes('Ann'));
});

test('nobody I marked gone or quiet is in it, also when I marked them after keeping it', () => {
  const { life, files: f } = lived(48, steady);
  const names = (mine: Record<string, string>) => JSON.stringify(lookAhead(life, f, mine, '2024-01-10'));
  for (const key of [mineKey.personGone('Ann Lee'), mineKey.personQuiet('Ann Lee')]) {
    assert.ok(!names({ [key]: 'yes' }).includes('Ann'), key);
    const kept = keptFor({ ...keep({}, lookAhead(life, f, {}, '2024-01-10'), '2024-01-10'), [key]: 'yes' }, '2024');
    assert.ok(kept && !JSON.stringify(kept).includes('Ann'), key);
    assert.ok(kept.stay!.people.length === 2);
  }
});

test('too little, too old or too scattered: no guesses', () => {
  const few = lived(8, steady);
  assert.equal(howMany(lookAhead(few.life, few.files, {}, '2020-09-10')), 0);
  const old = lived(48, steady); // ends in 2023, asked in 2027
  assert.equal(howMany(lookAhead(old.life, old.files, {}, '2027-12-10')), 0);
  assert.equal(howMany(lookAhead({ months: new Map(), people: [] }, { sent: new Map(), steps: new Map(), replies: [] }, {}, '2027-12-10')), 0);
});

test('kept guesses stay as they were, and newer data says which came true', () => {
  const before = lived(48, steady);
  const ahead = lookAhead(before.life, before.files, {}, '2024-01-10');
  const mine = keep({}, ahead, '2024-01-10');
  const kept = keptFor(mine, '2024')!;
  assert.equal(kept.on, '2024-01-10');
  assert.deepEqual(kept.guesses, ahead.guesses);
  assert.equal(keptFor(mine, '2025'), null);
  assert.deepEqual([...new Set(kept.guesses.map((g) => cameTrue(g, before.life, before.files, '2024-01-10')))], [null], 'nothing is known yet');
  // a year later: all went on the same way, except that Ben and I stopped in March
  const after = lived(60, (i) => ({ ...steady(), 'Ben Fox': i < 50 ? 30 : 0 }));
  const was = (kind: Guess['kind'], what?: string) => cameTrue(find(kept.guesses, kind, what)!, after.life, after.files, '2025-01-10');
  assert.equal(was('first'), true);
  assert.equal(was('two'), true);
  assert.equal(was('least', 'sent'), true);
  assert.equal(stayed('Ann Lee', '2024', after.life, '2025-01-10'), true);
  assert.equal(stayed('Ben Fox', '2024', after.life, '2025-01-10'), false);
  assert.equal(stayed('Ben Fox', '2024', before.life, '2024-01-10'), null);
  // words that aren't mine to read are no guesses
  assert.equal(keptFor(withMine({}, mineKey.ahead('2024'), 'something else'), '2024'), null);
  assert.equal(keptFor(withMine({}, mineKey.ahead('2024'), '{"year":"2024"}'), '2024'), null);
});

test('a chat I did not add again never makes a kept guess wrong', () => {
  const before = lived(48, steady); // to December 2023
  const kept = lookAhead(before.life, before.files, {}, '2024-01-10');
  const mine = keep({}, kept, '2024-01-10');
  // a year later only the chat with Ann came in again, up to January 8, 2025
  const after = lived(60, (i) => (i < 48 ? steady() : { 'Ann Lee': 60 }));
  const names = ['Ann Lee', 'Ben Fox', 'Cat Ray', 'Climbing group'];
  const ends = new Map(names.map((name) => [name, name === 'Ann Lee' ? '2025-01-08' : '2023-12-28']));
  const stays = (to: Map<string, string> | null) => names.slice(0, 3).map((name) => stayed(name, '2024', after.life, '2025-01-10', to));
  assert.deepEqual(stays(ends), [true, null, null]);
  assert.deepEqual(stays(null), [true, false, false], 'without knowing how far the copies go');
  const ofMonth = kept.guesses.filter((g) => ['first', 'two'].includes(g.kind) || (g.kind === 'least' && g.what === 'sent'));
  assert.ok(ofMonth.length >= 3);
  for (const guess of ofMonth) assert.equal(cameTrue(guess, after.life, after.files, '2025-01-10', ends), null, guess.kind);
  assert.ok(!keptSoFar(mine, after.life, after.files, '2025-01-10', ends)!.results.includes(false));
  // sent in again with nothing new in it: now it is one, and the page says so
  const all = new Map(names.map((name) => [name, '2025-01-08']));
  assert.deepEqual(stays(all), [true, false, false]);
  assert.equal(cameTrue(find(kept.guesses, 'two')!, after.life, after.files, '2025-01-10', all), false);
  // what is reached without the missing chats is reached
  assert.equal(cameTrue({ ...find(kept.guesses, 'least', 'sent')!, n: 50 }, after.life, after.files, '2025-01-10', ends), true);
  const than: Guess = { kind: 'than', what: 'sent', at: '2024-01', more: false, before: 40, score: { right: 9, of: 12 } };
  assert.equal(cameTrue(than, after.life, after.files, '2025-01-10', ends), false, 'more than 40 already, and the rest can only add to it');
  assert.equal(cameTrue({ ...than, before: 610 }, after.life, after.files, '2025-01-10', ends), null);
  assert.equal(cameTrue({ ...than, before: 610 }, after.life, after.files, '2025-01-10', all), true);
});

test('what came in after I kept my guesses is guessed too, and what I kept stays as it was', () => {
  const { life, files: f } = lived(48, steady);
  const whole = lookAhead(life, f, {}, '2024-01-10');
  // kept when only my photos were here
  const photos: Guess = { kind: 'year', what: 'photos', at: '2024', n: 41, past: 60, score: { right: 11, of: 12 } };
  const mine = keep({}, { ...whole, from: null, guesses: [photos], stay: null }, '2024-01-10');
  const now = aheadNow(life, f, mine, '2024-01-20');
  assert.deepEqual(now.guesses[0], photos);
  assert.deepEqual([now.stay, now.guesses.slice(1)], [whole.stay, whole.guesses]);
  // what I kept is not said twice with another number
  const other = keep({}, { ...whole, guesses: whole.guesses.map((g) => (g.kind === 'year' ? { ...g, n: 7 } : g)) }, '2024-01-10');
  assert.deepEqual(aheadNow(life, f, other, '2024-01-20').guesses.filter((g) => g.kind === 'year').map((g) => 'n' in g && g.n), [7]);
});

test('the guesses I kept stay on the page through their year, also when the next one can be guessed', () => {
  const { life, files: f } = lived(48, steady);
  const mine = keep({}, lookAhead(life, f, {}, '2023-12-29'), '2023-12-29');
  assert.equal(yearShown(mine, '2023-12-30'), '2024');
  assert.equal(yearShown(mine, '2024-10-01'), '2024');
  assert.deepEqual(yearsToShow(mine, '2024-10-01'), ['2024', '2025']);
  assert.equal(yearShown(mine, '2025-01-10'), '2025');
  assert.deepEqual(yearsToShow(mine, '2025-01-10'), ['2024', '2025'], 'last year is still there to be checked');
  assert.deepEqual(yearsToShow({}, '2024-10-01'), ['2025']);
});

test("New Year's Eve: who hears from me, by the New Years before", () => {
  const { life, files: f } = lived(78, steady); // to June 2026
  const replies: [string, string, string, string][] = [];
  for (let y = 2020; y <= 2026; y += 1) {
    for (let m = 1; m <= (y === 2026 ? 6 : 12); m += 1) for (let k = 0; k < 5; k += 1) replies.push([`${y}-${String(m).padStart(2, '0')}-1${k}`, 'Ann Lee', 'a', 'b']);
    if (y > 2020) for (const who of ['Ann Lee', 'Ben Fox', 'Cat Ray', ...(y === 2024 ? [] : ['Dan Moe'])]) replies.push([who === 'Ben Fox' ? `${y - 1}-12-31` : `${y}-01-01`, who, 'happy new year', 'you too']);
  }
  const read_ = { ...f, replies } as unknown as FileLife;
  const ahead = lookAhead(life, read_, {}, '2026-07-02');
  const eve = find(ahead.guesses, 'eve')!;
  const with_ = find(ahead.guesses, 'eveWith')!;
  assert.deepEqual([eve.n, eve.score, eve.at], [2, { right: 5, of: 5 }, '2027-01-01']);
  assert.deepEqual([with_.who, with_.score], [['Ann Lee'], { right: 6, of: 6 }]);
  assert.equal(guessWords(eve, life.people), "At least 2 people will hear from me on New Year's Eve or January 1.");
  assert.equal(fairWords(eve.score, true), 'Right in 5 of my last 5 years');
  assert.equal(cameTrue(eve, life, read_, '2026-12-31'), null);
  const later = { ...read_, replies: [...replies, ['2026-12-31', 'Ben Fox', 'a', 'b'], ['2027-01-01', 'Cat Ray', 'a', 'b'], ['2027-01-04', 'Ann Lee', 'a', 'b']] } as unknown as FileLife;
  assert.equal(cameTrue(eve, life, later, '2027-01-10'), true);
  assert.equal(cameTrue(with_, life, later, '2027-01-10'), false);
  assert.ok(!JSON.stringify(lookAhead(life, read_, { [mineKey.personQuiet('Ann Lee')]: 'yes' }, '2026-07-02')).includes('Ann'));
  assert.equal(find(lookAhead(life, read_, {}, '2026-06-02').guesses, 'eve'), undefined, 'not in spring');
});

test('a year is over before a guess about it is wrong, but it can come true early', () => {
  const score = { right: 9, of: 10 };
  const life = lived(54, () => ({ 'Ann Lee': 100 })); // to June 2024
  const year = (n: number): Guess => ({ kind: 'year', what: 'sent', at: '2024', n, past: 1200, score });
  assert.equal(cameTrue(year(500), life.life, life.files, '2024-07-10'), true);
  assert.equal(cameTrue(year(1000), life.life, life.files, '2024-07-10'), null);
  const whole = lived(60, () => ({ 'Ann Lee': 50 }));
  assert.equal(cameTrue(year(1000), whole.life, whole.files, '2025-01-10'), false);
  // the 1,000th message came in October 2020
  const round = (at: string): Guess => ({ kind: 'round', at, n: 1000, who: 'Ann Lee', score });
  assert.equal(cameTrue(round('2020-12'), life.life, life.files, '2024-07-10'), true);
  assert.equal(cameTrue(round('2021-03'), life.life, life.files, '2024-07-10'), false);
});

test('the words', () => {
  const score = { right: 41, of: 52 };
  const people = [{ name: 'Ann Lee', first: '', last: '', messages: 1, mine: 1, busiest: '', group: false }];
  const least: Guess = { kind: 'least', what: 'sent', at: '2027-01', n: 1250, score };
  assert.equal(guessWords(least, people), "I'll write at least 1,250 messages in January.");
  assert.equal(bigWords(least, people), '1,250+');
  assert.equal(guessWords({ kind: 'than', what: 'asked', at: '2027-01', more: true, before: 12, score }, people), "I'll start more chats with AI than in January 2026, when it was 12.");
  assert.equal(guessWords({ kind: 'round', at: '2027-06', n: 5000, who: 'Ann Lee', score }, people), 'The 5,000th message between Ann and me.');
  assert.equal(aroundWords('2027-06', '2027'), 'Around June');
  assert.equal(aroundWords('2026-12', '2027'), 'Around December 2026');
  assert.equal(fairWords(score), 'Right about 8 times in 10');
  assert.equal(chanceWords(0.2), 'if one of us writes first');
  assert.equal(soFar([null, null]), 'None of them can be checked yet.');
  assert.equal(soFar([true, null, false, true]), '2 of 3 came true so far.');
});

test('the made-up life has a year ahead, quickly, and no dash or empty word in it', () => {
  const day = guessingDay('2026-12-23', true, irene.people);
  assert.equal(day, '2026-12-01');
  assert.equal(guessingDay('2026-12-23', false, irene.people), '2026-12-23');
  const start = performance.now();
  const ahead = lookAhead(irene, files, {}, day);
  assert.ok(performance.now() - start < 500);
  assert.equal(ahead.year, '2027');
  assert.ok(ahead.guesses.length >= 6, String(ahead.guesses.length));
  assert.ok(ahead.stay!.people.length >= 3);
  for (const guess of ahead.guesses) {
    assert.ok(!/[\u2014\n]|undefined|NaN|null/.test(`${guessWords(guess, irene.people)} ${bigWords(guess, irene.people)}`), guessWords(guess, irene.people));
    assert.ok(guess.score.right / guess.score.of >= 0.55 && guess.score.of >= 12);
  }
});

test('a month at a time: guessed before it begins, told when it is over', () => {
  const upTo = (n: number) => lived(n, steady); // from January 2020
  const before = upTo(48); // to December 2023
  let mine = keep({}, lookAhead(before.life, before.files, {}, '2023-12-28'), '2023-12-28');
  assert.deepEqual(monthsKept(mine, '2024').map(({ month }) => month), ['2024-01']);
  assert.equal(monthToKeep(mine, '2023-12-30'), null, 'January is kept with the year');
  // in January, February is still to come; and it is the same guess the page would make that day
  assert.equal(monthToKeep(mine, '2024-01-10'), '2024-02');
  const february = lookAtMonth(before.life, before.files, mine, '2024-01-10', '2024-02');
  assert.ok(february.guesses.length >= 3 && february.guesses.every((guess) => monthly(guess) && guess.at === '2024-02'));
  assert.deepEqual(february.guesses, lookAhead(before.life, before.files, mine, '2024-01-10').guesses.filter(monthly));
  mine = withMine(mine, mineKey.ahead('2024-02'), keptWords(february, '2024-01-10'));
  assert.equal(monthToKeep(mine, '2024-01-20'), null, 'kept once');
  assert.deepEqual(monthsKept(mine, '2024').map(({ month, on }) => [month, on]), [['2024-01', '2023-12-28'], ['2024-02', '2024-01-10']]);
  // a month is never a year of its own
  assert.deepEqual(yearsToShow(mine, '2024-01-20'), ['2024']);
  assert.equal(keptFor(mine, '2024')?.guesses.filter(monthly).every((guess) => guess.at === '2024-01'), true);
  // Ask tells what I kept about February, not a newer guess
  const now = aheadNow(before.life, before.files, mine, '2024-01-20');
  assert.deepEqual([now.month, now.guesses.filter(monthly).filter((guess) => guess.at === '2024-02')], ['2024-02', february.guesses]);
  // January isn't told in January, nor before my chats have all of it
  const after = upTo(49);
  assert.equal(monthOver(mine, after.life, after.files, '2024-01-31'), null);
  assert.equal(monthOver(mine, before.life, before.files, '2024-02-02'), null);
  const over = monthOver(mine, after.life, after.files, '2024-02-02');
  assert.deepEqual(over && [over.month, over.right === over.of], ['2024-01', true]);
  assert.equal(overWords(over!), `All ${over!.of} guesses about January came true`);
  // in March it is about February, and January is no longer told
  const later = upTo(50);
  assert.equal(monthOver(mine, later.life, later.files, '2024-03-01')?.month, '2024-02');
  // both months count when I ask which came true
  const known = (kept: typeof mine) => keptSoFar(kept, later.life, later.files, '2024-03-01')!.results.filter((was) => was !== null).length;
  assert.equal(known(mine) - known(withMine(mine, mineKey.ahead('2024-02'), null)), monthOver(mine, later.life, later.files, '2024-03-01')!.of);
  // someone I marked gone is in none of them
  const gone = withMine(mine, mineKey.personGone('Ann Lee'), 'yes');
  assert.ok(monthsKept(gone, '2024').every(({ guesses }) => !JSON.stringify(guesses).includes('Ann Lee')));
});

test('without the year kept, no month is, and how it went in words', () => {
  assert.equal(monthToKeep({}, '2024-01-10'), null);
  assert.equal(monthToKeep(keep({}, lookAhead(irene, files, {}, '2026-12-01'), '2026-12-01'), '2027-12-10'), null, '2028 is another year');
  assert.deepEqual([[4, 6], [0, 5], [6, 6], [1, 1], [0, 1]].map(([right, of]) => overWords({ month: '2027-02', right, of })), [
    '4 of 6 guesses about February came true', 'None of 5 guesses about February came true', 'All 6 guesses about February came true', 'The guess about February came true', "The guess about February didn't come true",
  ]);
});
