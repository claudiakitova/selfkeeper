// This day, every year (src/core/thisday.ts), with the made-up life (Irene, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { addDays } from '../src/core/dates.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { goneWhen, keptLine, listTitle, memories, memoryWords, quietDays, weekInOtherYears, yearLines, type YearLine } from '../src/core/thisday.ts';
import { dataEnd, yearlyDates } from '../src/core/today.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const placeOf = (id: string) => photos.find((p) => p.id === id)?.place;

const linesOn = (today: string, mine: Mine = {}, of = life) => yearLines(of, today, placeOf, files.replies, mine);
const shown = (lines: YearLine[]) => lines.map(({ year, card }) => `${year} · ${card.title} · ${card.detail}`);

test('what Irene sees on Dec 13: one line per year, newest first, the date when it is from a day nearby', () => {
  assert.deepEqual(shown(linesOn('2026-12-13')), [
    '2024 · just got in. thank you for tonight ✨ · Dec 12 · my reply to Anna',
    '2022 · Next weekend, I promise · my reply to Grandpa',
    "2021 · long. tell you over dinner · Dec 14 · my reply to Leo",
    '2020 · tired, but good tired · Dec 12 · my reply to Anna',
    '2019 · всё хорошо, мам. позвоню вечером · Dec 14 · my reply to Mom',
  ]);
  assert.equal(linesOn('2026-12-13')[0].card.day, '2024-12-12', 'a line opens its day');
});

test("a year's line: my own words first, then my reply, then where I was and photos", () => {
  // Mar 14: the note "Met Leo" in 2021, photos of Berlin in 2020
  const lines = shown(linesOn('2026-03-14'));
  assert.ok(lines.includes('2021 · Met Leo · my note'));
  assert.ok(lines.includes('2020 · Berlin · 1 photo'));
  // the line I wrote that day comes before everything else, my reply included
  const mine: Mine = { [mineKey.day('2024-12-13')]: 'Dinner at Anna’s, the first snow' };
  assert.equal(shown(linesOn('2026-12-13', mine))[0], '2024 · Dinner at Anna’s, the first snow · my line that day');
  // a note beats my reply on the same day
  const noted = buildLife(photos, [{ id: 'n', date: '2022-12-13', title: 'Grandpa came to dinner', note: '' }], [], towns, files);
  assert.equal(shown(linesOn('2026-12-13', {}, noted))[1], '2022 · Grandpa came to dinner · my note');
  // Dec 15, 2021 has my reply and Berlin photos: the reply is the line, the photos stay on the day's page
  assert.ok(shown(linesOn('2026-12-15')).includes("2021 · pasta. it's always pasta · my reply to Leo"));
});

test('a photo and unrelated words are never on one line, on any day of the year', () => {
  for (let n = 0; n < 366; n += 1) {
    const today = addDays('2026-01-01', n);
    for (const line of linesOn(today)) {
      if (!line.card.photoId) continue;
      const card = line.card;
      assert.ok((card.kind === 'photos' || card.kind === 'trip') && !card.before && !card.body && !/note|post|diary|reply|line/.test(card.detail), `${today}: ${card.title}`);
    }
  }
});

test('the nearest day within three days, in the same year only', () => {
  const life2 = buildLife([], [{ id: 'a', date: '2025-01-01', title: 'New year in Kraków', note: '' }], [], towns);
  assert.deepEqual(shown(yearLines(life2, '2026-12-31')), [], 'Jan 1, 2025 is not near Dec 31 of 2025');
  assert.deepEqual(shown(yearLines(life2, '2027-01-04')), ['2025 · New year in Kraków · Jan 1 · my note']);
  assert.deepEqual(shown(yearLines(life2, '2027-01-05')), [], 'four days away is not near');
  assert.deepEqual(shown(yearLines(life2, '2025-01-02')), [], 'yesterday is not another year');
  // Feb 29 in a year without one: Feb 28 says its date
  const leap = buildLife([], [{ id: 'b', date: '2027-02-28', title: 'Moved desks', note: '' }], [], towns);
  assert.deepEqual(shown(yearLines(leap, '2028-02-29')), ['2027 · Moved desks · Feb 28 · my note']);
});

test('only years with something are on the list, and no line ever says that a year holds nothing', () => {
  const notes = [
    { id: 'a', date: '1990-06-01', title: 'Started school', note: '' },
    { id: 'b', date: '2020-06-01', title: 'Moved to Berlin', note: '' },
    { id: 'c', date: '2018-06-01', title: 'A summer by the sea', note: '' },
  ];
  // the line about 1990 is one I typed: it adds that year, not thirty empty ones around it
  assert.deepEqual(shown(yearLines(buildLife([], notes, [], towns), '2026-06-01')), ['2020 · Moved to Berlin · my note', '2018 · A summer by the sea · my note', '1990 · Started school · my note']);
  assert.ok(!/nothing kept/.test(read('../src/core/thisday.ts').toString().replace(/^\s*(\/\/|\*|\/\*).*$/gm, '')));
});

test('a year whose only line is hidden is left out: someone who died, someone kept out, a time in care', () => {
  const talk: [string, string, string, string][] = [['2019-12-22', 'Mom', 'Are you coming on Sunday?', "yes, I'll bring dessert"]];
  const small = buildLife([], [], [], towns, files);
  const only = files.replies.filter(([day]) => !day.startsWith('2019'));
  const has = (mine: Mine) => yearLines(small, '2026-12-22', undefined, [...only, ...talk], mine).some((l) => l.year === '2019');
  assert.equal(has({}), true);
  assert.equal(has({ [mineKey.personGone('Mom')]: 'yes' }), false);
  assert.equal(has({ [mineKey.personQuiet('Mom')]: 'yes' }), false);
  assert.equal(has({ [mineKey.care('2019')]: 'yes' }), false);
  assert.equal(has({ [mineKey.care('2019-12')]: 'a hard month' }), false);
  // a cared month nearby is not reached into: Mar 1 does not reach back to a February I keep with care
  const feb = buildLife([], [{ id: 'a', date: '2024-02-28', title: 'Snow on the lake', note: '' }], [], towns);
  assert.equal(yearLines(feb, '2026-03-01').length, 1);
  assert.deepEqual(yearLines(feb, '2026-03-01', undefined, [], { [mineKey.care('2024-02')]: 'yes' }), []);
});

test('the list is called by its date only when every line is from it', () => {
  const same = buildLife([], [{ id: 'a', date: '2024-12-22', title: 'x', note: '' }, { id: 'b', date: '2020-12-22', title: 'y', note: '' }], [], towns);
  assert.equal(listTitle(yearLines(same, '2026-12-22')), 'On this day');
  assert.equal(listTitle(linesOn('2026-12-13')), 'Around this day', 'most lines are from a day near it');
});

test('someone I marked gone or quiet is never a chat line on an ordinary day', () => {
  const lines = shown(linesOn('2026-12-13', { [mineKey.personGone('Grandpa')]: 'March 2026', [mineKey.personQuiet('Anna Berg')]: 'yes' }));
  assert.ok(!lines.some((l) => /Grandpa|Anna/.test(l)), lines.join('\n'));
  assert.ok(lines.includes("2021 · long. tell you over dinner · Dec 14 · my reply to Leo"));
  // nor a first message with them; my own note about them stays, it is my words
  const leo = buildLife(photos, [], [], towns, files);
  const gone = { [mineKey.personGone('Leo Hart')]: 'yes' };
  assert.ok(!shown(linesOn('2026-03-14', gone, leo)).some((l) => /First message|reply to Leo/.test(l)));
  assert.ok(shown(linesOn('2026-03-14', gone, leo)).includes('2021 · Met Leo · my note'));
});

const first = (today: string, mine: Mine = {}, of = life) => memories(of, today, placeOf, files.replies, mine).cards[0];

test('the memory: a whole talk on the date itself, both sides, and how long ago', () => {
  const card = first('2026-12-22');
  assert.equal(card.day, '2022-12-22');
  assert.equal(card.over, '4 years ago today');
  assert.equal(card.called, 'Grandpa');
  assert.equal(card.theirs, 'How are you, sweetheart?');
  assert.equal(card.title, "I'm good, Grandpa! How is the knee?");
  assert.equal(card.date, '', 'the date itself is not said again');
  assert.equal(card.label, "4 years ago, Dec 22, 2022. Grandpa wrote: How are you, sweetheart? I answered: I'm good, Grandpa! How is the knee?");
});

test('the memory: both sides always belong together, as the readers kept them', () => {
  const kept = new Set(files.replies.map(([day, who, said, reply]) => `${day}|${who}|${said}|${reply}`));
  let talks = 0;
  for (let n = 0; n < 366; n += 1) {
    for (const card of memories(life, addDays('2026-01-01', n), placeOf, files.replies).cards) {
      assert.ok(!(card.photoId && (card.theirs || card.body)), card.label);
      if (card.kind !== 'reply') continue;
      talks += 1;
      assert.ok(kept.has(`${card.day}|${card.who}|${card.theirs}|${card.title}`), card.label);
    }
  }
  assert.ok(talks > 100);
});

test('the memory: never yesterday\'s, and a day nearby is said as it is', () => {
  let before = '';
  for (let n = 0; n < 730; n++) {
    const today = addDays('2026-01-01', n);
    const card = first(today);
    const now = card ? `${card.day}:${card.kind}` : '';
    assert.ok(!now || now !== before, `${today}: ${now}`);
    if (card) assert.equal(/ today$/.test(card.over), card.day.slice(5) === today.slice(5), `${today}: ${card.over}`);
    if (card && card.day.slice(5) !== today.slice(5)) assert.ok(card.date, `${today}: the date is said when it is another day`);
    before = now;
    // nothing is there twice, so "Another year" always shows another
    const all = memories(life, today, placeOf, files.replies).cards.map((c) => `${c.day}:${c.kind}`);
    assert.equal(new Set(all).size, all.length, today);
  }
  // a true date is never used up the day before
  const notes = [{ id: 'a', date: '2024-12-22', title: 'The exam', note: '' }, { id: 'b', date: '2023-12-04', title: 'A long walk', note: '' }];
  const small = buildLife([], notes, [], towns);
  assert.equal(memories(small, '2026-12-21').cards[0].title, 'A long walk');
  assert.equal(memories(small, '2026-12-22').cards[0].title, 'The exam');
  // a note without a title is told by its words
  assert.equal(memories(buildLife([], [{ id: 'a', date: '2024-12-22', title: '', note: 'It snowed all day.' }], [], towns), '2026-12-22').cards[0].title, 'It snowed all day.');
});

test('the memory: a date with nothing tells one from around it, and an empty life none', () => {
  const small = buildLife([], [{ id: 'a', date: '2024-12-05', title: 'The first exam', note: '' }], [], towns);
  assert.equal(memories(small, '2026-12-22').cards[0].over, '2 years ago this month');
  assert.equal(memories(small, '2026-12-22').cards[0].date, 'Dec 5, 2024');
  // a life begun last week
  const week = buildLife([], [{ id: 'a', date: '2026-12-16', title: 'Moved the plants', note: '' }, { id: 'b', date: '2026-12-19', title: 'First snow', note: '' }], [], towns);
  const card = memories(week, '2026-12-22').cards[0];
  assert.ok(card && /days ago/.test(card.over), card?.over);
  assert.deepEqual(memories(buildLife([], [], [], towns), '2026-12-13'), { cards: [], near: false });
});

test('the memory: nobody who died or is kept out, no time in care, on any day of the year', () => {
  const mine: Mine = { [mineKey.personGone('Grandpa')]: 'March 14, 2026', [mineKey.personQuiet('Anna Berg')]: 'yes', [mineKey.care('2021')]: 'yes', [mineKey.care('2024-04')]: 'yes' };
  for (let n = 0; n < 366; n += 1) {
    const today = addDays('2026-01-01', n);
    for (const card of memories(life, today, placeOf, files.replies, mine).cards) {
      assert.ok(!/Grandpa|Anna/.test(`${card.who} ${card.theirs}`), `${today}: ${card.label}`);
      assert.ok(!card.day.startsWith('2021') && !card.day.startsWith('2024-04'), `${today}: ${card.day}`);
    }
  }
});

test('the memory is chosen again for a mark or a line about another day, not while I type today\'s', () => {
  const key = memoryWords({}, '2026-12-22');
  assert.equal(memoryWords({ [mineKey.day('2026-12-22')]: 'Baked' }, '2026-12-22'), key);
  assert.notEqual(memoryWords({ [mineKey.day('2025-12-22')]: 'Baked' }, '2026-12-22'), key);
  assert.notEqual(memoryWords({ [mineKey.personGone('Grandpa')]: 'yes' }, '2026-12-22'), key);
});

test('a diary line stays folded', () => {
  const lines = shown(linesOn('2026-04-05'));
  assert.ok(lines.includes('2024 · From my diary · Apr 3 · my diary'));
});

test('a life with forty years and every day kept is read quickly', () => {
  const notes = [];
  for (let n = 0; n < 45000; n++) notes.push({ id: `n${n}`, date: addDays('1986-01-01', n % 14600), title: `Line ${n}`, note: '' });
  const big = buildLife([], notes, [], towns);
  yearLines(big, '2026-12-13'); // the index is built once
  const start = performance.now();
  const lines = yearLines(big, '2026-12-14');
  memories(big, '2026-12-14');
  assert.equal(lines.length, 40);
  // a few milliseconds on a computer; generous, so a busy test run doesn't fail it
  assert.ok(performance.now() - start < 250, `${performance.now() - start} ms`);
});

test('one line about today: kept under the day, and next year it is that year\'s line', () => {
  const mine: Mine = { [mineKey.day('2026-12-13')]: 'Snow on the balcony, tea with Leo' };
  assert.equal(keptLine('2026-12-13'), 'Kept on this phone, in My story under 2026. Next year it’s here again.');
  assert.match(keptLine('2026-12-13', 'First frost'), /Next year/);
  for (const hard of ['We buried Leo today', "I don't want to be here anymore", 'I wish I was dead', 'Сегодня хоронили бабушку', 'Lost my job'])
    assert.equal(keptLine('2026-12-13', hard), 'Kept on this phone, in My story under 2026.', hard);
  // a loss said softly doesn't come back either, on its card or in next year's list
  for (const soft of ['Grandpa passed in his sleep', 'I lost Grandpa', 'We lost Rex today', 'Rex was put to sleep', 'Grandpa is gone', 'Leo moved out', 'Daniel and I split up', 'Marta left me', 'Лео съехал']) {
    assert.doesNotMatch(keptLine('2026-12-13', soft), /Next year/, soft);
    assert.ok(!shown(linesOn('2027-12-13', { [mineKey.day('2026-12-13')]: soft })).some((line) => line.includes(soft)), soft);
  }
  for (const light of ['Leo passed his exam', 'I moved out of the old flat', 'Marta left me a note', 'Leo moved out of the way', 'We split up the cake', 'Put the kettle on'])
    assert.match(keptLine('2026-12-13', light), /Next year/, light);
  assert.match(keptLine('2026-12-13', 'First frost', true), /isn’t kept/, 'the made-up life keeps nothing, and says so');
  assert.deepEqual(shown(linesOn('2026-12-13', mine)), shown(linesOn('2026-12-13')), 'not in this year\'s list: it is today');
  const next = shown(linesOn('2027-12-13', mine));
  assert.equal(next[0], '2026 · Snow on the balcony, tea with Leo · my line that day');
  // two days later it is still the nearest thing, with its date
  assert.equal(shown(linesOn('2027-12-15', mine))[0], '2026 · Snow on the balcony, tea with Leo · Dec 13 · my line that day');
});

test('when someone died, as I wrote it: a day, a month, or not a date', () => {
  assert.equal(goneWhen('March 14, 2026'), '2026-03-14');
  assert.equal(goneWhen('14 March 2026'), '2026-03-14');
  assert.equal(goneWhen('Mar 2026'), '2026-03');
  assert.equal(goneWhen('2026-03'), '2026-03');
  assert.equal(goneWhen('2026-03-14'), '2026-03-14');
  assert.equal(goneWhen('14 марта 2026'), '2026-03-14');
  assert.equal(goneWhen('май 2024'), '2024-05');
  assert.equal(goneWhen('yes'), null);
  assert.equal(goneWhen('2026'), null);
  assert.equal(goneWhen('last spring'), null);
  assert.equal(goneWhen('February 30, 2026'), null);
  // a month is a whole month name or a short form, never the start of another word (checker, round 5)
  for (const words of ['maybe 2025', 'decided 2024', 'junior 2019', 'married 2020', 'Mayor 2021', 'decent 2022', 'augmented 2023', 'janitor 2018', 'octopus 2017', 'novel 2016', 'mart 2015', 'июньский 2014', 'майка 2013', 'декада 2012', 'августейший 2011']) {
    assert.equal(goneWhen(words), null, words);
  }
  assert.equal(goneWhen('Sept 3, 2025'), '2025-09-03');
  assert.equal(goneWhen('in Dec. 2024'), '2024-12');
  assert.equal(goneWhen('May 2025'), '2025-05');
  assert.equal(goneWhen('в марте 2026'), '2026-03');
  assert.equal(goneWhen('3 сентября 2025'), '2025-09-03');
  assert.equal(goneWhen('декабрь 2024'), '2024-12');
  assert.equal(goneWhen('June 2019'), '2019-06');
  // none of these makes a quiet day in Irene's year
  const end = dataEnd(life, '2026-12-13');
  for (let n = 0; n < 366; n++) {
    const today = addDays('2026-01-01', n);
    assert.deepEqual(quietDays(life, today, { [mineKey.personGone('Grandpa')]: 'maybe 2025', [mineKey.personGone('Leo Hart')]: 'decided 2024' }, files.replies, [], end), [], today);
  }
});

test('a quiet day for a loss: their birthday, the day I wrote, the day of our last message; never for someone living', () => {
  const end = dataEnd(life, '2026-12-13');
  const days = (today: string, mine: Mine) => quietDays(life, today, mine, files.replies, yearlyDates(life, today, files.replies, files.me), end);
  const grandpa: Mine = { [mineKey.personGone('Grandpa')]: 'March 14, 2026', [mineKey.personIs('Grandpa')]: 'my grandfather' };
  const [card] = days('2027-03-14', grandpa);
  assert.equal(card.name, 'Grandpa');
  assert.equal(card.is, 'my grandfather');
  assert.equal(card.why, 'March 14, 2026');
  assert.equal(card.words?.who, 'Grandpa wrote');
  assert.ok(card.words?.text);
  assert.deepEqual(days('2027-03-13', grandpa), []);
  assert.deepEqual(days('2025-03-14', grandpa), [], 'not before it happened');
  // a month: its first day
  assert.equal(days('2027-03-01', { [mineKey.personGone('Grandpa')]: 'March 2026' })[0]?.why, 'March 2026');
  // a birthday my life knows: Anna's, from my calendar
  const anna = yearlyDates(life, '2026-03-13', files.replies, files.me).find((d) => d.person === 'Anna Berg' && d.birthday);
  assert.equal(anna?.day, '2026-03-13');
  assert.equal(days('2026-03-13', { [mineKey.personGone('Anna Berg')]: 'yes' })[0]?.why, "Anna's birthday");
  // the day of our last message, when it is well before my data ends
  assert.equal(days('2026-06-25', { [mineKey.personGone('Daniel Ross')]: 'yes' })[0]?.why, 'We last wrote on Jun 25, 2024');
  assert.deepEqual(days('2026-08-28', grandpa), [], 'Aug 28 is only where my data stops');
  // the end of my chats, not of my photos; and with a newer copy of another service, the end of the chats with them
  assert.deepEqual(quietDays(life, '2026-08-28', grandpa, files.replies), []);
  assert.deepEqual(quietDays(life, '2026-08-28', grandpa, files.replies, [], new Map([['Grandpa', '2025-08-28'], ['Leo Hart', '2026-08-20']])), []);
  assert.equal(quietDays(life, '2026-08-28', grandpa, files.replies, [], new Map([['Grandpa', '2026-08-20']]))[0]?.why, 'We last wrote on Aug 28, 2025');
  // nobody living ever has one, quiet or not, on any day of the year
  for (let n = 0; n < 366; n++) {
    const today = addDays('2026-01-01', n);
    assert.deepEqual(quietDays(life, today, { [mineKey.personQuiet('Anna Berg')]: 'yes' }, files.replies, yearlyDates(life, today, files.replies, files.me), end), [], today);
  }
});

test('this week in other years: a sentence per year, never a count', () => {
  assert.deepEqual(weekInOtherYears(life, '2026-08-16', placeOf, files.replies).map((w) => w.text), [
    'This week in 2021: in Lisbon and Sintra, writing mostly with Leo, listening to Fleetwood Mac.',
  ]);
  assert.deepEqual(weekInOtherYears(life, '2026-12-13', placeOf, files.replies).map((w) => w.text), [
    'This week in 2022: writing mostly with Grandpa, listening to Fleetwood Mac.',
    'This week in 2021: writing mostly with Leo, listening to Radiohead.',
  ]);
  // someone gone or quiet is never the one I wrote with most; a year with care is left out
  const marked: Mine = { [mineKey.personGone('Grandpa')]: 'yes', [mineKey.care('2021')]: 'yes' };
  assert.deepEqual(weekInOtherYears(life, '2026-12-13', placeOf, files.replies, marked), []);
  for (let n = 0; n < 366; n += 7) {
    for (const w of weekInOtherYears(life, addDays('2026-01-04', n), placeOf, files.replies)) assert.ok(!/\d+ (photo|message|time|hour)/.test(w.text), w.text);
  }
});

test('a quiet day shows only warm words of theirs, or none (checker, round 5)', () => {
  const end = dataEnd(life, '2026-12-13');
  const grandpa: Mine = { [mineKey.personGone('Grandpa')]: 'March 14, 2026' };
  const warm = new Set(['Love you, sweetheart', 'How are you, sweetheart?']);
  for (let year = 2027; year <= 2040; year++) {
    const [card] = quietDays(life, `${year}-03-14`, grandpa, files.replies, [], end);
    assert.ok(card.words && warm.has(card.words.text), `${year}: ${card.words?.text}`);
    assert.equal(card.words?.who, 'Grandpa wrote');
  }
  // Daniel wrote me nothing warm: his card has no words, neither his nor mine
  const [daniel] = quietDays(life, '2026-06-25', { [mineKey.personGone('Daniel Ross')]: 'yes' }, files.replies, [], end);
  assert.equal(daniel.why, 'We last wrote on Jun 25, 2024');
  assert.equal(daniel.words, null);
  // the day of our last message, when it is in a year I handle with care, is not a quiet day: I didn't say it
  assert.deepEqual(quietDays(life, '2026-06-25', { [mineKey.personGone('Daniel Ross')]: 'yes', [mineKey.care('2024')]: 'yes' }, files.replies, [], end), []);
  // warm words from a year I handle with care stay there
  const [later] = quietDays(life, '2027-03-14', { ...grandpa, [mineKey.care('2025')]: 'yes' }, files.replies, [], end);
  assert.ok(later.words && !later.words.day.startsWith('2025'), later.words?.day);
  const everyYear: Mine = { ...grandpa };
  for (let year = 2019; year <= 2025; year++) everyYear[mineKey.care(String(year))] = 'yes';
  const [kept] = quietDays(life, '2027-03-14', everyYear, files.replies, [], end);
  assert.equal(kept.words, null);
});

test('naming someone marked: a gone person stays in my own words, never in someone asking after him; a quiet person is out of every line', () => {
  const plain = linesOn('2026-04-07');
  const asked = plain.find((l) => l.card.before.startsWith('Mom wrote'));
  assert.ok(asked, shown(plain).join('\n'));
  assert.equal(asked.card.before, "Mom wrote: How is Grandpa's knee?");
  const gone: Mine = { [mineKey.personGone('Grandpa')]: 'March 14, 2026' };
  for (const day of ['2026-04-07', '2026-07-20', '2026-05-14', '2027-04-07']) {
    for (const line of linesOn(day, gone)) assert.ok(!/Grandpa/.test(line.card.before + line.card.title), `${day}: ${line.card.label}`);
    for (const card of memories(life, day, placeOf, files.replies, gone).cards) assert.ok(!/Grandpa/.test(card.before), day);
  }
  // my own note about him stays: it is my memory of him
  const noted = buildLife(photos, [{ id: 'n', date: '2022-12-13', title: 'Grandpa came to dinner', note: '' }], [], towns, files);
  assert.ok(shown(linesOn('2026-12-13', gone, noted)).includes('2022 · Grandpa came to dinner · my note'));
  // someone I keep out of Today is out of my own words too, and out of my line that day
  const quiet: Mine = { [mineKey.personQuiet('Anna Berg')]: 'yes', [mineKey.day('2024-03-14')]: 'Coffee with Anna in Brno' };
  const lines = shown(linesOn('2026-03-14', quiet));
  assert.ok(!lines.some((l) => /Anna/.test(l)), lines.join('\n'));
  assert.ok(!shown(linesOn('2026-03-14', { [mineKey.personQuiet('Anna Berg')]: 'yes' })).some((l) => l.includes('Met Leo')), "Met Leo: At Anna's birthday party names Anna");
  assert.ok(shown(linesOn('2026-03-14')).includes('2021 · Met Leo · my note'));
});

test('the memory: something of the last two years that may still be raw never leads, by any words (Ruth, round 13)', () => {
  const old = ['2019-03-04', '2018-05-05', '2017-11-11', '2016-01-20'].map((date, i) => ({ id: `old${i}`, date, title: `A long walk ${i}`, note: '' }));
  const lead = (date: string, title: string, note = '', today = '2027-08-20') => memories(buildLife([], [...old, { id: 'a', date, title, note }], [], towns), today).cards[0].title;
  for (const [title, note] of [['No heartbeat', 'Eleven weeks.'], ['Leo moved out', ''], ['Last day at Lumen', 'They closed the studio'], ['It has a name now', 'MS.'], ['First New Year without him', ''], ['Последний день в студии', '']]) {
    assert.match(lead('2026-08-20', title, note), /^A long walk/, title);
  }
  // glad ones do, and so does whatever is older
  for (const title of ['Adopted Pixel the cat', 'The best soup of my life', 'Dinner with Anna on the roof', 'Свадьба Ани']) assert.equal(lead('2026-08-20', title), title);
  assert.equal(lead('2025-08-20', 'Sold the old bike'), 'Sold the old bike');
  // it isn't hidden: it is there when I ask for another one
  assert.ok(memories(buildLife([], [...old, { id: 'a', date: '2026-08-20', title: 'Sold the old bike', note: '' }], [], towns), '2027-08-20').cards.some(({ title }) => title === 'Sold the old bike'));
});

test('a death, a hospital or a hard night from another year never stands there by itself, on Today or behind Show another', () => {
  for (const [title, note] of [['Mom died at four', ''], ['мама умерла в четыре', ''], ['Somebody to choose the coffin with me', ''], ['Выбирали гроб', ''], ['The scan', 'it has spread'], ['The bank took the house', 'I sleep in the car now.'],
    ['I drank again', 'Nobody knows.'], ['He took the kids and changed the locks', ''], ['They found a lump', 'Monday they cut.'], ['Two weeks on the ward now', ''], ['Нашли опухоль', ''], ['Он забрал детей', ''], ['Опять сорвалась и напилась', '']]) {
    const one = buildLife([], [{ id: 'a', date: '2024-03-01', title, note }, { id: 'b', date: '2023-03-01', title: 'Planted tomatoes', note: '' }], [], towns);
    assert.deepEqual(yearLines(one, '2026-03-01').map(({ year }) => year), ['2023'], title);
    assert.ok(memories(one, '2026-03-01').cards.every(({ year = '', day }: { year?: string; day: string }) => !(year + day).includes('2024')), title);
  }
  for (const title of ['Took the kids to the lake', 'Peanut butter that has spread everywhere, laughing', 'Нашли котёнка', 'Он забрал детей из школы', 'Гробница фараона в музее', 'Lunch without the phones']) {
    const one = buildLife([], [{ id: 'a', date: '2024-03-01', title, note: '' }], [], towns);
    assert.equal(yearLines(one, '2026-03-01').length, 1, title);
  }
});

test('nor the birthday of someone who has died, from last year\'s calendar', () => {
  const had = new FileLife();
  had.calendar.set('2025-03', [['2025-03-13', "Anna's birthday"]]);
  had.message('2024-01-02', 'Anna Berg', true);
  const one = buildLife([], [], [], towns, had);
  assert.equal(yearLines(one, '2026-03-13').length, 1);
  assert.deepEqual(yearLines(one, '2026-03-13', undefined, [], { [mineKey.personGone('Anna Berg')]: 'yes' }), []);
});

test('a link by itself is no memory, and a password or the number of a card never comes up', () => {
  const day = '2024-12-22';
  const told = (...lines: string[]) => memories(buildLife([], lines.map((title, i) => ({ id: `${i}`, date: day, title, note: '' })), [], towns), '2026-12-22').cards[0]?.title;
  for (const line of ['https://example.com/watch?v=1', 'www.example.com', 'My password is tulip', 'пароль от почты tulip', 'PIN code 4411', 'Card 4111 1111 1111 1111 until May']) assert.equal(told(line), undefined, line);
  assert.equal(told('https://example.com/song this song all day'), 'https://example.com/song this song all day', 'with words of mine it is one');
  assert.equal(told('It snowed, see https://example.com/photo?id=10150123456789012 for the yard'), 'It snowed, see https://example.com/photo?id=10150123456789012 for the yard', 'the number in an address is none of mine');
  assert.equal(told('Called +49 30 1234567 about the piano'), 'Called +49 30 1234567 about the piano');
});
