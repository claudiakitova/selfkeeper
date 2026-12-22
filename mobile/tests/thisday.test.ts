// This day, every year (src/core/thisday.ts), with the made-up life (Mira, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { addDays } from '../src/core/dates.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { goneWhen, isSunday, keptLine, memories, quietDays, weekInOtherYears, yearLines, type YearLine } from '../src/core/thisday.ts';
import { dataEnd, yearlyDates } from '../src/core/today.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const placeOf = (id: string) => photos.find((p) => p.id === id)?.place;

const linesOn = (today: string, mine: Mine = {}, of = life) => yearLines(of, today, placeOf, files.replies, mine).lines;
const shown = (lines: YearLine[]) => lines.map((l) => (l.kind === 'memory' ? `${l.year} · ${l.card.title} · ${l.card.detail}` : l.text));

test('what Mira sees on Dec 13: one line per year, newest first, the date when it is from a day nearby', () => {
  assert.deepEqual(shown(linesOn('2026-12-13')), [
    '2025: nothing kept',
    '2024 · just got in. thank you for tonight ✨ · my reply to Anna',
    '2023: nothing kept',
    '2022 · Next weekend, I promise · my reply to Grandpa',
    "2021 · no rush, I'm still at the studio · my reply to Leo",
    '2020 · tired, but good tired · my reply to Anna',
    '2019 · the green one. always the green one · Dec 11 · my reply to Anna',
  ]);
  const [, anna] = linesOn('2026-12-13');
  assert.equal(anna.kind === 'memory' && anna.card.day, '2024-12-13', 'a line opens its day');
  assert.equal(yearLines(life, '2026-12-13').years, 7);
});

test("a year's line: my own words first, then my reply, then where I was and photos", () => {
  // Mar 14: the note "Met Leo" in 2021, photos of Berlin in 2020
  const lines = shown(linesOn('2026-03-14'));
  assert.ok(lines.includes('2021 · Met Leo · my note'));
  assert.ok(lines.includes('2020 · Berlin · 1 photo'));
  // the line I wrote that day comes before everything else, my reply included
  const mine: Mine = { [mineKey.day('2024-12-13')]: 'Dinner at Anna’s, the first snow' };
  assert.equal(shown(linesOn('2026-12-13', mine))[1], '2024 · Dinner at Anna’s, the first snow · my line that day');
  // a note beats my reply on the same day
  const noted = buildLife(photos, [{ id: 'n', date: '2022-12-13', title: 'Grandpa came to dinner', note: '' }], [], towns, files);
  assert.equal(shown(linesOn('2026-12-13', {}, noted))[3], '2022 · Grandpa came to dinner · my note');
  // Dec 15, 2021 has my reply and Berlin photos: the reply is the line, the photos stay on the day's page
  assert.ok(shown(linesOn('2026-12-15')).includes("2021 · pasta. it's always pasta · my reply to Leo"));
});

test('a photo and unrelated words are never on one line, on any day of the year', () => {
  for (let n = 0; n < 366; n += 1) {
    const today = addDays('2026-01-01', n);
    for (const line of linesOn(today)) {
      if (line.kind !== 'memory' || !line.card.photoId) continue;
      const card = line.card;
      assert.ok((card.kind === 'photos' || card.kind === 'trip') && !card.before && !card.body && !/note|post|diary|reply|line/.test(card.detail), `${today}: ${card.title}`);
    }
  }
});

test('the nearest day within three days, in the same year only', () => {
  const life2 = buildLife([], [{ id: 'a', date: '2025-01-01', title: 'New year in Kraków', note: '' }], [], towns);
  assert.deepEqual(shown(yearLines(life2, '2026-12-31').lines), ['2025: nothing kept'], 'Jan 1, 2025 is not near Dec 31 of 2025');
  assert.deepEqual(shown(yearLines(life2, '2027-01-04').lines), ['2025 · New year in Kraków · Jan 1 · my note']);
  assert.deepEqual(shown(yearLines(life2, '2027-01-05').lines), ['2025: nothing kept'], 'four days away is not near');
  assert.deepEqual(shown(yearLines(life2, '2025-01-02').lines), [], 'yesterday is not another year');
  // Feb 29 in a year without one: Feb 28 says its date
  const leap = buildLife([], [{ id: 'b', date: '2027-02-28', title: 'Moved desks', note: '' }], [], towns);
  assert.deepEqual(shown(yearLines(leap, '2028-02-29').lines), ['2027 · Moved desks · Feb 28 · my note']);
});

test('forty years stay calm: empty years fold into one line, and the count says how many years', () => {
  const notes = [
    { id: 'a', date: '1990-06-01', title: 'Started school', note: '' },
    { id: 'b', date: '2020-06-01', title: 'Moved to Berlin', note: '' },
    { id: 'c', date: '2018-06-01', title: 'A summer by the sea', note: '' },
  ];
  const long = buildLife([], notes, [], towns);
  const { lines, years } = yearLines(long, '2026-06-01');
  assert.deepEqual(shown(lines), [
    '2020 · Moved to Berlin · my note',
    '2019: nothing kept',
    '2018 · A summer by the sea · my note',
    '1991 to 2017: nothing kept',
    '1990 · Started school · my note',
  ]);
  assert.equal(years, 31);
  const two = yearLines(buildLife([], [notes[0], { id: 'd', date: '1993-06-01', title: 'A bike', note: '' }], [], towns), '1995-06-01').lines;
  assert.deepEqual(shown(two), ['1993 · A bike · my note', '1991 and 1992: nothing kept', '1990 · Started school · my note']);
});

test('a year or a month I keep with care is not on the page at all, and nothing is folded over it or stands around it', () => {
  const lines = shown(linesOn('2026-12-13', { [mineKey.care('2021')]: 'yes', [mineKey.care('2024-12')]: 'a hard winter' }));
  assert.ok(!lines.some((l) => l.startsWith('2021') || l.startsWith('2024')), lines.join('\n'));
  assert.ok(!lines.some((l) => /closed|care/.test(l)));
  assert.equal(yearLines(life, '2026-12-13', placeOf, files.replies, { [mineKey.care('2021')]: 'yes' }).years, 6);
  // a cared month nearby is not reached into: Mar 1 does not reach back to a February I keep with care
  const feb = buildLife([], [{ id: 'a', date: '2024-02-28', title: 'The hospital', note: '' }], [], towns);
  assert.deepEqual(shown(yearLines(feb, '2026-03-01', undefined, [], { [mineKey.care('2024-02')]: 'yes' }).lines), ['2024: nothing kept']);
  // the tester's case (round 7): 2021 in care inside empty years made Today say "2020 to 2022: nothing kept", untrue
  // of 2021. Now only years that truly hold nothing are folded, and the empty years right next to the one in care say
  // nothing either, so no "2022: nothing kept" and "2020: nothing kept" stand around it every day
  const folded = buildLife([], [{ id: 'a', date: '2019-05-01', title: 'x', note: '' }, { id: 'b', date: '2023-05-01', title: 'y', note: '' }], [], towns);
  assert.deepEqual(shown(yearLines(folded, '2024-05-01').lines), ['2023 · y · my note', '2020 to 2022: nothing kept', '2019 · x · my note']);
  assert.deepEqual(shown(yearLines(folded, '2024-05-01', undefined, [], { [mineKey.care('2021')]: 'yes' }).lines), ['2023 · y · my note', '2019 · x · my note']);
  // forty years with one in the middle in care: the empty run is not said, on either side
  const long = buildLife([], [{ id: 'a', date: '1983-05-01', title: 'x', note: '' }, { id: 'b', date: '2025-05-01', title: 'y', note: '' }], [], towns);
  assert.deepEqual(shown(yearLines(long, '2026-05-01').lines), ['2025 · y · my note', '1984 to 2024: nothing kept', '1983 · x · my note']);
  for (const year of ['1984', '1985', '1991', '2023', '2024', '1991-05']) {
    const marked = yearLines(long, '2026-05-01', undefined, [], { [mineKey.care(year)]: 'yes' });
    assert.deepEqual(shown(marked.lines), ['2025 · y · my note', '1983 · x · my note'], year);
    assert.equal(marked.years, 2, year);
  }
  // a run of empty years away from the one in care is still folded: only years with nothing in them, never over it
  const apart = buildLife([], [{ id: 'a', date: '2010-05-01', title: 'x', note: '' }, { id: 'b', date: '2015-05-01', title: 'y', note: '' }, { id: 'c', date: '2020-05-01', title: 'z', note: '' }], [], towns);
  const kept = shown(yearLines(apart, '2021-05-01', undefined, [], { [mineKey.care('2017')]: 'yes' }).lines);
  assert.deepEqual(kept, ['2020 · z · my note', '2015 · y · my note', '2011 to 2014: nothing kept', '2010 · x · my note']);
  assert.ok(!kept.some((l) => /2016|2017|2018|2019/.test(l)));
});

test('a year after my data ends is not a row: the line at the bottom says where my data ends', () => {
  const end = dataEnd(life, '2026-12-13');
  assert.equal(end, '2025-08-28');
  // Mira on Dec 13: Dec 13, 2025 is after her data ends, so 2025 is not "nothing kept"; 2023 truly holds nothing
  const lines = yearLines(life, '2026-12-13', placeOf, files.replies, {}, end);
  assert.deepEqual(shown(lines.lines), [
    '2024 · just got in. thank you for tonight ✨ · my reply to Anna',
    '2023: nothing kept',
    '2022 · Next weekend, I promise · my reply to Grandpa',
    "2021 · no rush, I'm still at the studio · my reply to Leo",
    '2020 · tired, but good tired · my reply to Anna',
    '2019 · the green one. always the green one · Dec 11 · my reply to Anna',
  ]);
  assert.equal(lines.years, 6);
  // on a day before it ends, 2025 is a year like any other
  assert.ok(shown(yearLines(life, '2026-03-14', placeOf, files.replies, {}, end).lines).some((l) => l.startsWith('2025')));
  // a line I wrote for that day still shows, after the end too; the years between say nothing
  const mine: Mine = { [mineKey.day('2026-12-13')]: 'Snow on the balcony' };
  const later = shown(yearLines(life, '2027-12-13', placeOf, files.replies, mine, end).lines);
  assert.equal(later[0], '2026 · Snow on the balcony · my line that day');
  assert.ok(!later.some((l) => l.startsWith('2025')), later.join('\n'));
  // never "nothing kept" for any year after the end, on any day of the year
  for (let n = 0; n < 366; n += 7) {
    const today = addDays('2026-01-01', n);
    for (const line of yearLines(life, today, placeOf, files.replies, {}, end).lines) {
      if (line.kind === 'nothing') assert.ok(line.years.every((y) => `${y}${today.slice(4)}` <= end), `${today}: ${line.text}`);
    }
  }
});

test('someone I marked gone or quiet is never a chat line on an ordinary day', () => {
  const lines = shown(linesOn('2026-12-13', { [mineKey.personGone('Grandpa')]: 'March 2026', [mineKey.personQuiet('Anna Berg')]: 'yes' }));
  assert.ok(!lines.some((l) => /Grandpa|Anna/.test(l)), lines.join('\n'));
  assert.ok(lines.includes("2021 · no rush, I'm still at the studio · my reply to Leo"));
  // nor a first message with them; my own note about them stays, it is my words
  const leo = buildLife(photos, [], [], towns, files);
  const gone = { [mineKey.personGone('Leo Hart')]: 'yes' };
  assert.ok(!shown(linesOn('2026-03-14', gone, leo)).some((l) => /First message|reply to Leo/.test(l)));
  assert.ok(shown(linesOn('2026-03-14', gone, leo)).includes('2021 · Met Leo · my note'));
});

test('Me shows the first of the same lines, and never the one that led yesterday', () => {
  for (let n = 0; n < 60; n++) {
    const today = addDays('2026-11-01', n);
    const lead = memories(life, today, placeOf, files.replies).cards[0];
    if (!lead) continue;
    const lines = linesOn(today);
    assert.ok(lines.some((l) => l.kind === 'memory' && l.card.day === lead.day && l.card.title === lead.title), `${today}: ${lead.title}`);
  }
  let before = '';
  for (let n = 0; n < 730; n++) {
    const today = addDays('2026-01-01', n);
    const first = memories(life, today, placeOf, files.replies).cards[0];
    const now = first ? `${first.day}:${first.kind}` : '';
    assert.ok(!now || now !== before, `${today}: ${now}`);
    before = now;
  }
  assert.equal(memories(life, '2026-04-05', placeOf, files.replies).cards[0].title, 'Two weeks in Japan');
  assert.deepEqual(memories(buildLife([], [], [], towns), '2026-12-13'), { cards: [], near: false });
  // what Me says over the first memory
  const { cards } = memories(life, '2026-03-14', placeOf, files.replies);
  assert.equal(cards[0].ago, '5 years ago');
  assert.equal(cards[0].title, 'Met Leo');
  assert.equal(cards[0].body, "At Anna's birthday party.");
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
  const { lines, years } = yearLines(big, '2026-12-14');
  memories(big, '2026-12-14');
  assert.equal(years, 40);
  assert.equal(lines.length, 40);
  // a few milliseconds on a computer; generous, so a busy test run doesn't fail it
  assert.ok(performance.now() - start < 250, `${performance.now() - start} ms`);
});

test('one line about today: kept under the day, and next year it is that year\'s line', () => {
  const mine: Mine = { [mineKey.day('2026-12-13')]: 'Snow on the balcony, tea with Leo' };
  assert.equal(keptLine('2026-12-13'), "Kept on this phone. Next year it's here under 2026.");
  assert.deepEqual(shown(linesOn('2026-12-13', mine)).slice(0, 1), ['2025: nothing kept'], 'not in this year\'s list: it is today');
  const next = shown(linesOn('2027-12-13', mine));
  assert.equal(next[0], '2026 · Snow on the balcony, tea with Leo · my line that day');
  // a year after my data ends is covered once I wrote a line in it
  assert.equal(yearLines(life, '2027-12-13', placeOf, files.replies, mine).years, 8);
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
  // none of these makes a quiet day in Mira's year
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
  // nobody living ever has one, quiet or not, on any day of the year
  for (let n = 0; n < 366; n++) {
    const today = addDays('2026-01-01', n);
    assert.deepEqual(quietDays(life, today, { [mineKey.personQuiet('Anna Berg')]: 'yes' }, files.replies, yearlyDates(life, today, files.replies, files.me), end), [], today);
  }
});

test('this week in other years, on Sundays: a sentence per year, never a count', () => {
  assert.equal(isSunday('2026-12-13'), true);
  assert.equal(isSunday('2026-12-14'), false);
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
  const asked = plain.find((l) => l.kind === 'memory' && l.card.before.startsWith('Mom wrote'));
  assert.ok(asked, shown(plain).join('\n'));
  assert.equal(asked.kind === 'memory' && asked.card.before, "Mom wrote: How is Grandpa's knee?");
  const gone: Mine = { [mineKey.personGone('Grandpa')]: 'March 14, 2026' };
  for (const day of ['2026-04-07', '2026-07-20', '2026-05-14', '2027-04-07']) {
    for (const line of linesOn(day, gone)) assert.ok(line.kind !== 'memory' || !/Grandpa/.test(line.card.before + line.card.title), `${day}: ${line.kind === 'memory' && line.card.label}`);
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
