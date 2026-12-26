// Whom my own lines say I lost or parted from (src/core/over.ts: withDied, diedLately): nobody of them is offered, named as drifted
// apart or has a birthday ahead, also when the only line is one I wrote on the app's own pages, or names nobody. And the
// ordinary sentences beside them, which must change nothing.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { peopleLine, type Drafts } from '../src/core/about.ts';
import { sureDates } from '../src/core/coming.ts';
import { addDays } from '../src/core/dates.ts';
import { goodOrder, goodThings } from '../src/core/good.ts';
import { hardDay } from '../src/core/hardday.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { withMine, mineKey, type KindOfMine, type Mine } from '../src/core/mine.ts';
import { diedLately, lostBy, over, withDied, wroteTheyDied } from '../src/core/over.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { maybeGone } from '../src/core/same.ts';
import { longSilent } from '../src/core/silence.ts';
import { memories, memoryWords, weekInOtherYears, yearLines } from '../src/core/thisday.ts';
import { upcoming } from '../src/core/today.ts';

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
  const home = note('2022-04-01', 'Moved in with Leo', 'The apartment near the park.');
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

test('Me, Today and Something good bring up nobody of them, on any morning, when only a note tells of it', () => {
  const ends = { 'Leo Hart': '2026-06-11', Mom: '2026-05-11' };
  const seen = (notes: Note[]): Record<string, number> => {
    const { life, files } = made(notes, ends);
    const mine = withDied({}, life, files);
    const found = { morning: 0, years: 0, week: 0, good: 0 };
    const LOST = /Mom|Leo/u;
    const things = goodThings({ life, replies: files.replies, photos: new Map(), moods: files.moods, ownWords: [] });
    for (let i = 0, day = '2027-02-01'; i < 40; i += 1, day = addDays(day, 1)) {
      const words = JSON.parse(memoryWords(mine, day)) as Mine;
      if (LOST.test(JSON.stringify(memories(life, day, () => undefined, files.replies, words).cards[0] ?? ''))) found.morning += 1;
      if (LOST.test(JSON.stringify(yearLines(life, day, () => undefined, files.replies, words)))) found.years += 1;
      if (LOST.test(JSON.stringify(weekInOtherYears(life, day, () => undefined, files.replies, words)))) found.week += 1;
      if (LOST.test(JSON.stringify(goodOrder(things, mine, day)))) found.good += 1;
    }
    return found;
  };
  const before = seen([]);
  assert.ok(before.morning > 0 && before.years > 0, JSON.stringify(before));
  assert.deepEqual(seen([note('2026-05-12', 'Mom died'), note('2026-06-14', 'Leo left me')]), { morning: 0, years: 0, week: 0, good: 0 });
});

test('"My people" doesn’t name whom I lost, and says nothing about it', () => {
  const ends = { Mom: '2026-12-11', Grandpa: '2026-12-11', 'Leo Hart': '2026-12-11' };
  const add = (files: FileLife) => { for (const name of ['Grandpa', 'Leo Hart']) for (let i = 0; i < 90; i += 1) files.message('2026-11-19', name, i % 2 === 0); };
  const line = ({ life, files }: Made, mine: Mine = {}) => peopleLine(life, withDied(mine, life, files), '2027-01-28');
  const notes = [note('2026-12-12', 'Grandpa died'), note('2026-12-13', 'Leo and I broke up')];
  assert.match(line(made([], ends, add))!.text, /Leo and Grandpa|Grandpa and Leo|Grandpa, Leo|Leo, Grandpa/u);
  const lone = line(made(notes, ends, add))!;
  assert.ok(!/Grandpa|Leo|remember/u.test(lone.text) && /Anna/u.test(lone.text) && /Mom/u.test(lone.text), lone.text);
  assert.deepEqual(lone.people!.filter((name) => /Grandpa|Leo/u.test(name)), []);
  // marked, they are remembered
  assert.match(line(made(notes, ends, add), { [mineKey.personGone('Grandpa')]: 'yes' })!.text, /I remember Grandpa\.$/u);
  // whom I chose: Grandpa isn't in the sentence and has his row on People; Leo stays, as an ex does
  const chose = { [mineKey.personClose('Grandpa')]: 'yes', [mineKey.personClose('Leo Hart')]: 'yes', [mineKey.personClose('Anna Berg')]: 'yes' };
  const mine = line(made(notes, ends, add), chose)!;
  assert.equal(mine.text, 'My people: Leo and Anna.');
  assert.deepEqual(mine.people, ['Grandpa', 'Leo Hart', 'Anna Berg']);
  // on a hard day nobody is told to call him
  const { life, files } = made(notes, ends, add);
  assert.ok(!JSON.stringify(hardDay(life, withDied(chose, life, files), '2027-01-28', {} as Drafts)).includes('Grandpa'));
});

test('a death in the last three months, by a mark or by any line of mine', () => {
  const lately = ({ life, files }: Made, mine: Mine = {}, today = '2027-01-28') => diedLately({ life, files, mine: withDied(mine, life, files), today });
  assert.equal(lately(made([])), false);
  for (const title of ['Grandpa died', 'She is gone', 'He is gone', "Grandpa's funeral", 'We lost the baby', 'No heartbeat', 'Rex died', 'Put Rex to sleep', 'Дедушка умер', 'Девять дней', 'The funeral is on Friday', 'Rest in peace, Grandpa']) {
    assert.equal(lately(made([note('2026-12-18', title)])), true, title);
    assert.equal(lately(made([note('2026-10-02', title)])), false, `${title}, four months ago`);
  }
  for (const title of ['My phone died', 'Dinner with Mom', 'She is gone for the weekend', 'The battery died twice', 'Lost my keys', 'Goodbye, summer', 'A film about a funeral', 'The deadline is on Friday', 'Grandpa turned 94']) assert.equal(lately(made([note('2026-12-18', title)])), false, title);
  // a post alone doesn't: it may be a singer, or a poem
  for (const text of ['He died today', 'She is gone', 'My cat died', 'Rest in peace, David']) assert.equal(lately(made([], {}, (files) => files.posts.set('2027-01', [['2027-01-20', 'Facebook', text]]))), false, text);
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

/** Twenty years with 600 people, forty of them close for years, and lines of loss among everything else I wrote. */
function twentyYears(lines: Note[], posts: [string, string][] = [], diary: [string, string][] = []) {
  const files = new FileLife();
  const day = (month: number, on: number) => `${2007 + Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, '0')}-${String(on).padStart(2, '0')}`;
  for (let i = 0; i < 600; i += 1) {
    const months = i < 40 ? 90 : i < 200 ? 12 : 3; // who stops, stops somewhere in these years
    const from = (i * 37) % (i < 10 ? 1 : 240 - months);
    for (let month = i < 10 ? 150 : from; month < (i < 10 ? 240 : from + months); month += 1) for (let n = 0; n < (i < 40 ? 8 : 2); n += 1) files.message(day(month, 1 + ((i + n * 3) % 27)), `Name${i} Last${i % 90}`, n % 2 === 0);
  }
  for (const [on, text] of posts) files.posts.set(on.slice(0, 7), [...(files.posts.get(on.slice(0, 7)) ?? []), [on, 'Facebook', text]]);
  for (const [on, text] of diary) files.diary.set(on.slice(0, 7), [...(files.diary.get(on.slice(0, 7)) ?? []), [on, text]]);
  return { life: buildLife([], lines, [], towns, files), files };
}

test('twenty years of old sorrows, poems and news take at most a handful of people off a page', () => {
  const life = twentyYears(
    [note('2009-04-02', 'The funeral'), note('2012', 'She is gone'), note('2014-06', 'He died'), note('2016-02-11', 'We broke up'), note('2018-09-30', 'He is gone', 'I still don’t believe it.'), note('2021', 'It’s over'), note('2023-05-06', 'They are gone')],
    [['2008-03-03', 'She is gone. The house is quiet and the river knows.'], ['2010-10-12', 'He died today. A great singer.'], ['2011-01-20', 'They are gone, the birds of my youth'], ['2013-07-07', 'We broke up. (from a film I liked)'], ['2015-02-02', 'Her last breath was a song'], ['2017-08-21', 'The funeral of the old theater'], ['2019-11-11', 'He is gone, and the city stays'], ['2022-04-04', 'It’s over!'], ['2024-12-01', 'Его больше нет. Эпоха ушла.']],
    [['2010-05-05', 'Slept badly. She is dead, he said. I made tea.'], ['2017-03-14', 'He passed away this morning.'], ['2020-06-18', 'The burial was at noon.'], ['2025-01-09', 'She died in the night.']],
  );
  const some = lost(life);
  assert.ok(some.length <= 3, some.join(', '));
  assert.deepEqual(some.filter((one) => /^Name\d /u.test(one)), [], 'nobody of the ten I write with now');
  // a friend named in one of them is still kept out, and only that one
  const named = lost(twentyYears([note('2026-12-28', 'Name3 Last3 died'), note('2009-04-02', 'The funeral')]));
  assert.deepEqual(named.filter((one) => one.endsWith('died')), ['Name3 Last3 died']);
});

test('a line without a name takes a friend away only when we were close, and it fits one or two', () => {
  const end = '2026-05-11';
  const friends = (names: string[], from: string, line: Note, add: (files: FileLife) => void = () => {}) => lost(made([line], {}, (files) => { for (const name of names) chat(files, name, from, end); add(files); }));
  const gone = note('2026-05-12', 'He is gone');
  assert.deepEqual(friends(['Tom Reed'], '2025-01-01', gone), ['Tom Reed over']);
  assert.deepEqual(friends(['Tom Reed', 'Max Lind'], '2025-01-01', gone), ['Max Lind over', 'Tom Reed over']);
  assert.deepEqual(friends(['Tom Reed', 'Max Lind', 'Eva Stone'], '2025-01-01', gone), [], 'three fit: nobody can tell');
  assert.deepEqual(friends(['Tom Reed'], '2026-03-01', gone), [], 'we had only just met');
  for (const on of ['2026', '2026-05']) assert.deepEqual(friends(['Tom Reed'], '2025-01-01', note(on, 'He is gone')), [], on);
  // someone of my family went silent that day: then it is them
  assert.deepEqual(lost(made([gone], { Grandpa: end, 'Leo Hart': end })), ['Grandpa died']);
  // four such days in my life, each with a friend who stopped: more than such lines can know
  const days = ['2023-05-11', '2024-05-11', '2025-05-11', '2026-05-11'];
  const four = (n: number) => lost(made(days.slice(0, n).map((day) => note(`${day.slice(0, 8)}12`, 'He is gone')), {}, (files) => days.forEach((day, i) => chat(files, `Friend${i} Reed`, '2022-06-01', day))));
  assert.equal(four(3).length, 3);
  assert.deepEqual(four(4), []);
});

test('a post is a poem, a song or the news: without a name it says nothing', () => {
  const post = (text: string) => (files: FileLife) => files.posts.set('2026-05', [['2026-05-12', 'Facebook', text]]);
  const ends = { Mom: '2026-05-11', 'Leo Hart': '2026-05-11' };
  for (const text of ['She is gone. I held her hand.', 'We broke up', 'Christmas without Mom', 'The funeral', 'Leo left.', 'It’s over']) assert.deepEqual(lost(made([note('2022-04-01', 'Moved in with Leo')], ends, post(text))), [], text);
  assert.deepEqual(lost(made([], ends, post('Mom died this morning'))), ['Mom died'], 'with her name it does');
  // a year or a month alone only for my family, and only when they went silent in it
  assert.deepEqual(lost(made([note('2026', 'She is gone')], ends)), ['Mom died']);
  assert.deepEqual(lost(made([note('2026-05', 'She is gone')], ends)), ['Mom died']);
  assert.deepEqual(lost(made([note('2025', 'She is gone')], { Mom: '2024-12-27' })), []);
  assert.deepEqual(lost(made([note('2026-06', 'She is gone')], ends)), []);
});

test('a life without chats, and a line without a day, are read all the same', () => {
  const files = new FileLife();
  const alone = { life: buildLife([], [note('2026-05-12', 'She is gone'), note('2026-05-12', 'We broke up'), note('2026-05', 'Grandpa died')], [], towns, files), files };
  assert.deepEqual(lost(alone), []);
  assert.equal(over(alone.life, files).died(['Grandpa']), true);
  assert.deepEqual(lost(made([], { Mom: '2026-05-11' }, (add) => add.diary.set('2026-05', [['', 'She is gone.'], ['someday', 'Mom died.'], ['2026-05-12', 'Rain.']]))), []);
});

test('a parting closes one person: whom I lived with, whom I said it of, or the only one I wrote with every day', () => {
  const end = '2026-05-11';
  const daily = (files: FileLife, name: string) => { for (let i = 0; i < 400; i += 1) for (const mine of [true, false]) files.message(new Date(Date.UTC(2025, 3, 7 + i)).toISOString().slice(0, 10), name, mine); };
  const line = note('2026-05-13', 'We broke up');
  assert.deepEqual(lost(made([line], {}, (files) => daily(files, 'Tom Reed'))), ['Tom Reed over']);
  assert.deepEqual(lost(made([line], {}, (files) => { daily(files, 'Tom Reed'); daily(files, 'Max Lind'); })), [], 'two of them');
  assert.deepEqual(lost(made([line], {}, (files) => chat(files, 'Tom Reed', '2022-01-01', end))), [], 'once a week');
  assert.deepEqual(lost(made([line], {}, (files) => { daily(files, 'Tom Reed'); chat(files, 'Max Lind', '2022-01-01', end); }), { [mineKey.personIs('Max Lind')]: 'my husband' }), ['Max Lind over']);
  // four people called Leo: the one who went silent then
  const leos = (files: FileLife) => { for (const [name, until] of [['Leo Stone', '2027-01-27'], ['Leo Reed', '2024-01-11'], ['Leo Lind', '2026-05-11']]) chat(files, name, '2022-01-01', until); };
  assert.deepEqual(lost(made([note('2026-05-13', 'Leo and I broke up')], {}, leos)), ['Leo Lind over']);
  assert.deepEqual(lost(made([note('2026-05-13', 'Leo left.')], {}, leos)), ['Leo Lind over']);
  assert.deepEqual(lost(made([note('2022-02-01', 'Moved in with Leo Stone'), note('2026-05-13', 'Leo and I broke up')], {}, leos)), ['Leo Stone over']);
});

test('a long diary day is read around the words that matter, as a short line is', () => {
  const long = (line: string) => `We went to the market and the rain began when we came home, so we stayed in and read for a long time. ${line} The kitchen was cold and I made tea. In the evening I slept on the sofa until the morning came again with rain.`;
  const day = (text: string) => (files: FileLife) => files.diary.set('2026-05', [['2026-05-12', text]]);
  const ends = { Mom: '2026-05-11' };
  for (const line of ['She is gone.', 'R.I.P. Mom.', 'Mom. Rest in peace.', 'Мамы не стало.', 'Clearing out Mom’s flat.', 'She has stopped breathing.', 'Рождество без мамы.', 'Она ушла из жизни.', 'Mom passed last night.']) assert.deepEqual(lost(made([], ends, day(long(line)))), ['Mom died'], line);
  for (const line of ['The cake is gone.', 'She let the dog go out.', 'The heart of the town is the market.', 'Она ушла в магазин.', 'Без сахара.', 'Mom’s wake up call came at six.', 'Память на телефоне кончилась.']) assert.deepEqual(lost(made([], ends, day(long(line)))), [], line);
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

test('a birthday of someone who has no chat here stays away when their death stands only on the pages of the app', () => {
  const birthday = made([], {}, (files) => {
    files.calendar.set('2020-02', [['2020-02-03', "Nana's birthday"], ['2020-02-04', "Uncle Ray's birthday"]]);
  });
  const { life, files } = birthday;
  const ahead = (mine: Mine) => [
    upcoming(life, '2027-01-28', 9, [], new Set(), undefined, mine).map(({ text }) => text).join(' | '),
    sureDates({ life, files, mine, today: '2027-01-28' }, '2027-01-28', '2027-12-31').filter(({ kind }) => kind === 'birthday').map(({ text }) => text).join(' | '),
  ];
  for (const said of ahead({})) assert.match(said, /Nana|Grandma/);
  for (const said of ahead(wrote('dread', "Nana's funeral", '2026-11-20'))) {
    assert.doesNotMatch(said, /Nana|Grandma/);
    assert.match(said, /Ray/);
  }
});

test('whoever went to the funeral with me is alive, and whom I only miss there is not', () => {
  const says = (line: string) => lost(made([note('2026-05-12', line)], { Mom: '2026-05-11' }));
  for (const line of ['Mom and I went to the funeral', 'At the funeral with Mom', 'Funeral. Mom cried all day', 'Mom drove us to the funeral', "The funeral of Mom's friend", 'Mom sang at the funeral', 'Mom called about the funeral', 'Mom and Leo came to the funeral', 'Мама была на похоронах', 'Мы с мамой были на похоронах', 'Похороны. Мама плакала'])
    assert.deepEqual(says(line), [], line);
  for (const line of ["Mom's funeral", 'Funeral for Mom', 'Mom: funeral at 11', 'The funeral. Mom said no flowers', 'Funeral today. Mom is at peace', 'Funeral. Mom and I were so close', 'The funeral. Mom and I went everywhere together', 'Funeral. Mom was there for me every day', 'Funeral. Mom cried when I was born', 'Funeral. Dad cried', 'Похороны. Мы с мамой были так близки', 'Мамины похороны'])
    assert.deepEqual(says(line), ['Mom died'], line);
});

test('"gone" is away only when it is said of them, and what stands beside a name takes no death from it', () => {
  const says = (line: string) => lost(made([note('2026-05-12', line)], { Mom: '2026-05-11', 'Leo Hart': '2026-05-11' }));
  for (const line of ['Mom is gone, back on Sunday', 'Mom is gone. She left for Rome until Friday', 'Mom is gone to Lisbon for two weeks', "Mom is gone, she'll be back in two weeks", 'Mom died a little inside', 'Leo, our dog, died']) assert.deepEqual(says(line), [], line);
  for (const line of ["Mom is gone. I'm back on Sunday.", 'Mom is gone. We left for the coast, back in two weeks.', 'Mom is gone. We went to the hospital for the last time.', 'Mom died a little after five', "Mom, my dad's first love, died"]) assert.deepEqual(says(line), ['Mom died'], line);
  for (const line of ['Leo, my love, died today', 'Лео, мой муж, умер сегодня']) assert.deepEqual(says(line), ['Leo Hart died'], line);
});

/** People I wrote with until the end of November, `messages` a month with each, and one line of December 10. */
const asks = (people: Record<string, number>, line: string, mine: Mine = {}): string[] => {
  const files = new FileLife();
  for (const [name, messages] of Object.entries(people)) {
    files.people.set(name, { first: '2019-01-01', last: '2026-11-30', messages: messages * 3, mine: messages });
    for (const month of ['2026-09', '2026-10', '2026-11']) files.talk.set(month, new Map(files.talk.get(month)).set(name, messages));
  }
  const life = buildLife([], [note('2026-12-10', line)], [], towns, files);
  const seen = withDied(mine, life, files);
  return Object.keys(people).filter((name) => wroteTheyDied(seen, name)).sort();
};

test('what a file calls a chat, a last name and a word of every day name nobody who died', () => {
  const people = Object.fromEntries(['Leo Hart', 'LinkedIn · My Nguyen · message request', 'Instagram · Anna Brown · message request', 'Tom Baker', 'Roman Novak', 'Vera Lind', 'Kate Berlin', 'Hope Miller', 'Instagram · deleted account'].map((name) => [name, 30]));
  for (const line of ['Rest in peace, my phone', 'Goodbye to my old flat in Berlin. It was good to me.', 'Goodbye my brown sofa', 'Goodbye brown sofa, hello gray one', 'RIP request for the printer', 'Goodbye, message', 'Goodbye deleted account', 'Instagram is dead', 'All hope is gone', 'Умерла моя вера в людей', 'Дочитала роман. Царство ему небесное, этому герою', 'Том второй, где герой умер'])
    assert.deepEqual(asks(people, line), [], line);
  for (const [line, name] of [['leo died', 'Leo Hart'], ['Goodbye leo', 'Leo Hart'], ['My friend leo died in Berlin', 'Leo Hart'], ['Мой друг лео умер в Москве', 'Leo Hart'], ['Прощай, Лео', 'Leo Hart'], ['Rest in peace, Anna Brown', 'Instagram · Anna Brown · message request'], ['Роман умер вчера', 'Roman Novak'], ['Вера умерла', 'Vera Lind'], ['Kate Berlin died', 'Kate Berlin'], ['Hope Miller died', 'Hope Miller'], ['Buried Tom today', 'Tom Baker']])
    assert.deepEqual(asks(people, line), [name], line);
});

test('of several people with one first name the page of the one I wrote with the most asks', () => {
  const people = { 'Anna Cole': 2, 'Anna Diaz': 5, 'Anna Berg': 90, 'Leo Hart': 40 };
  assert.deepEqual(asks(people, 'Anna died'), ['Anna Berg']);
  assert.deepEqual(asks(people, 'Anna Diaz died'), ['Anna Diaz'], 'her whole name says which');
  assert.deepEqual(asks(people, 'Anna died', { [mineKey.personGone('Anna Berg')]: 'yes' }), ['Anna Berg'], 'said already: the others are not asked about');
});
