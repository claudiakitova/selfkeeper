// Whom my own lines say I lost or parted from (src/core/over.ts: withDied, diedLately): nobody of them is offered, named as drifted
// apart or has a birthday ahead, also when the only line is one I wrote on the app's own pages, or names nobody. And the
// ordinary sentences beside them, which must change nothing.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sureDates } from '../src/core/coming.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { withMine, mineKey, type KindOfMine, type Mine } from '../src/core/mine.ts';
import { diedLately, lostBy, over, withDied } from '../src/core/over.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { maybeGone } from '../src/core/same.ts';
import { longSilent } from '../src/core/silence.ts';

const towns = new Towns('');
const note = (date: string, title: string, more = ''): Note => ({ id: `${date} ${title}`, date, title, note: more });
const DAYS = ['03', '11', '19', '27'];
/** A chat with a few words from each of us four times a month, from one month to a day. */
function chat(files: FileLife, name: string, first: string, last: string): void {
  for (let year = Number(first.slice(0, 4)); year <= Number(last.slice(0, 4)); year += 1) for (let month = 1; month <= 12; month += 1) for (const day of DAYS) {
    const at = `${year}-${String(month).padStart(2, '0')}-${day}`;
    if (at < first || at > last) continue;
    files.message(at, name, false);
    files.message(at, name, true);
    files.replies.push([at, name, 'The soup was good, thank you', 'I made too much again', at]);
  }
}
/** Mom, Grandpa, Leo, Anna and Daniel: Anna writes until the end, each of the others until their day. */
function made(notes: Note[], ends: Partial<Record<'Mom' | 'Grandpa' | 'Leo Hart' | 'Daniel Ross', string>> = {}, add: (files: FileLife) => void = () => {}) {
  const files = new FileLife();
  const END = '2027-01-27';
  for (const name of ['Mom', 'Grandpa', 'Leo Hart', 'Anna Berg'] as const) chat(files, name, '2022-01-01', name === 'Anna Berg' ? END : (ends[name] ?? END));
  chat(files, 'Daniel Ross', '2020-01-01', ends['Daniel Ross'] ?? '2024-06-20');
  add(files);
  return { life: buildLife([], notes, [], towns, files), files };
}
type Made = ReturnType<typeof made>;
const lost = ({ life, files }: Made, mine: Mine = {}): string[] => {
  const seen = withDied(mine, life, files);
  return life.people.flatMap(({ name }) => (maybeGone(seen, name) ? [`${name} ${lostBy(seen, name)}`] : [])).sort();
};
const wrote = (kind: KindOfMine, text: string, on: string, more: Record<string, string> = {}): Mine =>
  Object.entries({ text, on, ...more }).reduce((mine, [part, words]) => withMine(mine, mineKey.part(kind, 'a', part), words), {} as Mine);

test('"She is gone. I held her hand." names nobody: whoever of my family went silent then is not brought up', () => {
  const mom = { Mom: '2026-05-11' };
  assert.deepEqual(lost(made([], mom)), [], 'a silence alone says nothing');
  for (const line of [note('2026-05-12', 'She is gone', 'I held her hand.'), note('2026-05-12', 'She’s gone.'), note('2026-05-14', 'The funeral is on Tuesday'), note('2026-05-12', 'Её больше нет'), note('2026-05-12', 'Она умерла утром')]) {
    assert.deepEqual(lost(made([line], mom)), ['Mom died'], line.title);
  }
  // "she" isn't Grandpa, whoever writes on is alive, and Daniel went silent two years before
  assert.deepEqual(lost(made([note('2026-05-12', 'She is gone')], { ...mom, Grandpa: '2026-05-03' })), ['Mom died']);
  assert.deepEqual(lost(made([note('2026-05-12', 'He is gone', 'Mom called at six. We sat in his kitchen.')], { Grandpa: '2026-05-11' })), ['Grandpa died']);
  // a friend who went silent that week may be the one, while no line says who it was
  assert.deepEqual(lost(made([note('2026-05-12', 'He is gone')], { 'Leo Hart': '2026-05-11' })), ['Leo Hart over']);
  assert.deepEqual(lost(made([note('2026-05-12', 'Grandpa died'), note('2026-05-15', 'He is gone')], { Grandpa: '2026-05-11', 'Leo Hart': '2026-05-11' })), ['Grandpa died']);
  // ordinary lines around the same day
  for (const title of ['She is gone for the weekend', 'The cake is gone in an hour', 'Watched a film where she died', 'The wake up call was at six', 'Lost her keys again', 'I dreamed he was gone', 'Dinner with her sister', 'She passed the exam', 'Buried in work']) {
    assert.deepEqual(lost(made([note('2026-05-12', title)], { ...mom, Grandpa: '2026-05-11' })), [], title);
  }
  // when all my chats end that week, nobody can tell who is silent: nobody of my family is offered
  const files = new FileLife();
  for (const name of ['Mom', 'Anna Berg']) chat(files, name, '2022-01-01', '2026-05-11');
  assert.deepEqual(lost({ life: buildLife([], [note('2026-05-12', 'She is gone')], [], towns, files), files }), ['Mom died']);
});

test("a line on the app's own pages counts: \"Mom's funeral\" among what I dreaded", () => {
  const life = made([], { Mom: '2026-05-11' });
  for (const mine of [
    wrote('dread', "Mom's funeral", '2026-05-13', { day: '2026-05-16' }), wrote('dread', 'Похороны мамы', '2026-05-13'), wrote('chore', "Mom's ashes", '2026-05-20'), wrote('chore', "Cancel Mom's phone", '2026-05-20'), wrote('wish', 'Mom back', '2026-05-20'),
    wrote('dread', 'Christmas without Mom', '2026-05-20'), wrote('dread', 'The phone call', '2026-05-10', { line: 'Mom died that night.', day: '2026-05-11' }), { [mineKey.day('2026-05-12')]: 'Mom died this morning.' }, { [mineKey.personIs('Mom')]: 'my late mother' },
  ]) assert.deepEqual(lost(life, mine), ['Mom died'], Object.values(mine)[0]);
  // a fear, a visit and a chore are nothing of the kind, and neither is a line from when she wrote on for years
  for (const mine of [
    wrote('dread', "Mom's death", '2026-05-13'), wrote('dread', "Mom's visit", '2026-05-13'), wrote('dread', 'Telling Mom about the job', '2026-05-13'), wrote('wish', 'A trip with Mom', '2026-05-13'), wrote('chore', 'Call Mom back about the soup', '2026-05-13'), wrote('chore', "Mom's birthday cake", '2026-05-13'),
    wrote('dread', "Mom's funeral", '2023-05-13'),
  ]) assert.deepEqual(lost(life, mine), [], Object.values(mine)[0]);
  // Christmas without someone who writes every week is only a journey
  assert.deepEqual(lost(made([]), wrote('dread', 'Christmas without Mom', '2026-12-01')), []);
  // and a name with no chat behind it: her birthday in my calendar
  const alone = made([], {}, (files) => files.calendar.set('2024-03', [['2024-03-09', "Nana's birthday"]]));
  assert.equal(over(alone.life, alone.files).died(['Nana']), false);
  assert.equal(over(alone.life, alone.files, wrote('dread', "Nana's funeral", '2026-05-13')).died(['Nana']), true);
  assert.equal(over(alone.life, alone.files).died(['Nana']), false, 'nothing of it is kept');
});

test('"Leo and I broke up" and "Leo moved out" close Leo, and only him', () => {
  const ends = { 'Leo Hart': '2026-09-11' };
  const home = note('2022-04-01', 'Moved in with Leo', 'The flat near the park.');
  for (const line of [note('2026-09-14', 'Leo and I broke up', 'He took the plant.'), note('2026-09-14', 'Leo Hart and I split up'), note('2026-09-14', 'Broke up with Leo'), note('2026-09-14', 'Leo left me'), note('2026-09-14', 'Ended things with Leo'), note('2026-09-14', 'Мы с Лео расстались'), note('2026-09-14', 'Leo moved out', 'He took the plant.'), note('2026-09-14', 'He moved out'), note('2026-09-14', 'We broke up')]) {
    assert.deepEqual(lost(made([home, line], ends)), ['Leo Hart over'], line.title);
    // also when he went on writing for a while
    assert.deepEqual(lost(made([home, line], { 'Leo Hart': '2026-12-19' })), ['Leo Hart over'], line.title);
  }
  // told to a friend, or written on a page of the app
  assert.deepEqual(lost(made([home], ends, (files) => files.said.push(['2026-09-15', 'Anna Berg', '', 'leo and i broke up']))), ['Leo Hart over']);
  assert.deepEqual(lost(made([home], ends), wrote('wish', 'Get over Leo', '2026-09-20')), ['Leo Hart over']);
  assert.deepEqual(lost(made([], ends), { ...wrote('dread', 'The divorce', '2026-09-10'), [mineKey.personIs('Leo Hart')]: 'my husband' }), ['Leo Hart over']);
  // somebody else's, another Leo, a flat we never shared, and a visit that ended
  for (const line of [note('2026-09-14', 'Anna and Tom broke up'), note('2026-09-14', 'Leo Martin and I broke up'), note('2026-09-14', 'Broke up the old shelf with Leo'), note('2026-09-14', 'Mom and Dad split up'), note('2026-09-14', 'Leo helped Anna after her breakup')]) {
    assert.deepEqual(lost(made([home, line], { 'Leo Hart': '2027-01-27' })), [], line.title);
  }
  assert.deepEqual(lost(made([note('2026-09-14', 'Leo moved out')])), [], 'he never lived with me, and he writes on');
  assert.deepEqual(lost(made([note('2026-09-14', 'Leo left', 'Washed the dishes.')])), [], 'after dinner');
  // together again, by a later note; and someone I still write with years later comes up like anybody
  assert.deepEqual(lost(made([home, note('2024-02-01', 'Leo and I broke up'), note('2024-08-01', 'Moved in with Leo again')])), []);
  assert.deepEqual(lost(made([home, note('2024-02-01', 'Leo and I broke up')])), []);
  // I let him come up all the same
  assert.deepEqual(lost(made([home, note('2026-09-14', 'Leo and I broke up')], ends), { [mineKey.personMayComeUp('Leo Hart')]: 'yes' }), []);
});

test('nobody of them is offered to write to, and the date we moved in is no date any more', () => {
  const home = [note('2022-04-01', 'Moved in with Leo'), note('2021-03-14', 'Met Leo')];
  const offered = ({ life, files }: Made, mine: Mine = {}) => longSilent({ life, files, mine: withDied(mine, life, files) }).map(({ name }) => name).sort();
  const dates = ({ life, files }: Made) => sureDates({ life, files, mine: withDied({}, life, files), today: '2027-01-28' }, '2027-01-28', '2027-12-31').map(({ text }) => text);
  const ends = { 'Leo Hart': '2026-06-11', Mom: '2026-05-11' };
  assert.deepEqual(offered(made(home, ends)), ['Daniel Ross', 'Leo Hart', 'Mom']);
  assert.deepEqual(offered(made([...home, note('2026-06-14', 'Leo moved out')], ends), wrote('dread', "Mom's funeral", '2026-05-13')), ['Daniel Ross']);
  assert.ok(dates(made(home, ends)).includes('Five years since I moved in with Leo'));
  assert.deepEqual(dates(made([...home, note('2026-06-14', 'Leo moved out')], ends)).filter((text) => text.includes('Leo')), []);
  assert.ok(dates(made([...home, note('2026-06-14', 'Anna moved out')], ends)).includes('Five years since I moved in with Leo'));
});

test('a death in the last three months, by a mark or by any line of mine', () => {
  const lately = ({ life, files }: Made, mine: Mine = {}, today = '2027-01-28') => diedLately({ life, files, mine: withDied(mine, life, files), today });
  assert.equal(lately(made([])), false);
  for (const title of ['Grandpa died', 'She is gone', 'He is gone', "Grandpa's funeral", 'We lost the baby', 'No heartbeat', 'Rex died', 'Put Rex to sleep', 'Дедушка умер', 'Девять дней', 'The funeral is on Friday', 'Rest in peace, Grandpa']) {
    assert.equal(lately(made([note('2026-12-18', title)])), true, title);
    assert.equal(lately(made([note('2026-10-02', title)])), false, `${title}, four months ago`);
  }
  for (const title of ['My phone died', 'Dinner with Mom', 'She is gone for the weekend', 'The battery died twice', 'Lost my keys', 'Goodbye, summer', 'A film about a funeral', 'The deadline is on Friday', 'Grandpa turned 94']) assert.equal(lately(made([note('2026-12-18', title)])), false, title);
  // in my calendar, still to come; on the page for what I dread; in a chat
  assert.equal(lately(made([], {}, (files) => files.calendar.set('2027-02', [['2027-02-02', "Grandpa's funeral"]]))), true);
  assert.equal(lately(made([]), wrote('dread', "Mom's funeral", '2027-01-20')), true);
  assert.equal(lately(made([], {}, (files) => files.said.push(['2027-01-20', 'Anna Berg', '', 'my grandpa died last night']))), true);
  assert.equal(lately(made([], {}, (files) => files.said.push(['2027-01-20', 'Anna Berg', '', 'my phone died, sorry']))), false);
  assert.equal(lately(made([], {}, (files) => files.said.push(['2027-01-20', 'Anna Berg', 'Anna Berg', 'my grandpa died last night']))), false, 'hers');
  // marked: with when it was, or without, by our last message
  assert.equal(lately(made([]), { [mineKey.personGone('Grandpa')]: 'December 2026' }), true);
  assert.equal(lately(made([]), { [mineKey.personGone('Grandpa')]: 'March 2024' }), false);
  assert.equal(lately(made([], { Grandpa: '2026-12-11' }), { [mineKey.personGone('Grandpa')]: 'yes' }), true);
  assert.equal(lately(made([], { Grandpa: '2025-12-11' }), { [mineKey.personGone('Grandpa')]: 'yes' }), false);
  // before my life is read there are still my own words
  assert.equal(diedLately({ life: null, files: new FileLife(), mine: wrote('dread', "Mom's funeral", '2027-01-20'), today: '2027-01-28' }), true);
});

test('it costs little on a large life, and next to nothing with each letter I type', () => {
  const files = new FileLife();
  for (let i = 0; i < 1200; i += 1) for (let n = 0; n < 6; n += 1) files.message(`20${12 + (i % 14)}-0${1 + n}-05`, `Person${i} Name${i % 300}`, n % 2 === 0);
  for (let i = 0; i < 40000; i += 1) files.said.push([`20${10 + (i % 15)}-05-05`, `Person${i % 1200} Name${i % 300}`, '', i % 200 ? 'see you at seven then, I will bring the cake' : 'my phone died, sorry, call me later']);
  const notes = Array.from({ length: 3000 }, (_, i) => note(`20${10 + (i % 15)}-0${1 + (i % 9)}-1${i % 9}`, i % 150 === 0 ? 'He is gone' : i % 151 === 0 ? `Person${i} and I broke up` : i % 3 ? 'Dinner with everyone, and the long way home' : 'She said goodbye at the door'));
  const life = buildLife([], notes, [], towns, files);
  const time = (work: () => void) => { const start = performance.now(); work(); return performance.now() - start; };
  const first = time(() => withDied({}, life, files));
  let mine = withMine(wrote('dread', "Person7's funeral", '2024-05-05'), mineKey.about('home'), 'I live');
  withDied(mine, life, files);
  let letters = 0;
  for (const letter of ' by the sea and I like it here') {
    mine = withMine(mine, mineKey.about('home'), `${mine[mineKey.about('home')]}${letter}.`);
    letters += time(() => withDied(mine, life, files));
  }
  const line = time(() => withDied(withMine(mine, mineKey.day('2025-05-05'), 'A quiet day.'), life, files));
  assert.ok(first < 900 && letters / 30 < 6 && line < 300, `${Math.round(first)} ms at first, ${(letters / 30).toFixed(1)} a letter, ${Math.round(line)} for a new line`);
  if (process.env.TIMES) console.log(`${Math.round(first)} ms at first, ${(letters / 30).toFixed(2)} a letter, ${Math.round(line)} for a new line`);
});
