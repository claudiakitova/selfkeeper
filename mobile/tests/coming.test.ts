// The dates still to come that are already known (src/core/coming.ts), for My 2027 and for Ask: birthdays, how many years
// something has been, plans and my calendar. Nothing guessed, nobody I keep out, nothing hard, and no more than my data says.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { allMonths, badge, byMonth, countdown, mostOf, onDay, saidDates, sinceWhat, sureDates, tripName, untilWords, weekdayOf, yearComing, type Known, type Sure } from '../src/core/coming.ts';
import { addDays } from '../src/core/dates.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { mineKey } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const life = buildLife(photos, [], [], towns, files);
const TODAY = '2026-12-24';
const irene: Known = { life, files, mine: {}, today: TODAY };
const of = (known: Known, year = '2027', born: string | null = null) => sureDates(known, `${year}-01-01`, `${year}-12-31`, born);
const words = (dates: Sure[]) => dates.map(({ text }) => text);

const note = (date: string, title: string, more = ''): Note => ({ id: `${date} ${title}`, date, title, note: more });
/** A life of a few notes, and what a chat, LinkedIn or a contact adds to it. */
function made(notes: Note[], add: (files: FileLife) => void = () => {}, more: Partial<Known> = {}): Known {
  const f = new FileLife();
  add(f);
  return { life: buildLife([], notes, [], towns, f), files: f, mine: {}, today: TODAY, ...more };
}

test('a year of the made-up life: every date it has, in order, and nothing guessed', () => {
  assert.deepEqual(of(irene).map(({ day, month, text }) => [day ?? month, text]), [
    ['2027-03-09', 'Three years since I adopted Pixel the cat'],
    ['2027-03-13', "Anna's birthday"],
    ['2027-03-14', 'Six years since I met Leo'],
    ['2027-04-01', 'Five years since I moved in with Leo'],
    ['2027-04-05', 'Two years since Japan'],
    ['2027-05-09', "Mom's birthday"],
    ['2027-05-14', 'One year since Kraków'],
    ['2027-06-03', 'Three years since I started at Lumen Studio'],
    ['2027-06-18', 'Grandpa turns 94'],
    ['2027-07-02', 'Five years since Lisbon and Cascais'],
    ['2027-09-22', '2,000 days since I moved in with Leo'],
    ['2027-10-06', 'Two years since I started a pottery class'],
  ]);
  // each says where it comes from, and leads somewhere: to someone, a trip or the day itself
  for (const one of of(irene)) {
    assert.ok(one.why && !/undefined|null|\u2014/.test(`${one.why} ${one.ru} ${one.text}`), one.text);
    assert.ok(one.person || one.trip || one.from || one.kind === 'work', one.text);
  }
  assert.equal(of(irene).find(({ text }) => text.endsWith('Leo'))?.why, "Mar 14, 2021: Met Leo. At Anna's birthday party.");
  // from today on: in December nothing of the year is left, and a year that is over has none
  assert.deepEqual(of(irene, '2026'), []);
  assert.deepEqual(of(irene, '2025'), []);
  // the same dates, asked for one month
  assert.deepEqual(words(sureDates(irene, '2027-05-01', '2027-05-31')), ["Mom's birthday", 'One year since Kraków']);
});

test('how many years: the big ones every year, other things at first and every fifth year', () => {
  const years = (title: string) => Array.from({ length: 16 }, (_, i) => String(2021 + i)).filter((year) => of(made([note('2020-05-05', title)], () => {}, { today: '2020-12-24' }), year).some(({ kind }) => kind === 'since')).map((year) => Number(year) - 2020);
  assert.deepEqual(years('Met Sam'), Array.from({ length: 16 }, (_, i) => i + 1));
  assert.deepEqual(years('Started a pottery class'), [1, 2, 3, 5, 10, 15]);
  // a line that tells of nothing that began: only the round years
  assert.deepEqual(years('Dinner at the harbor with everyone'), [5, 10, 15]);
  const [dinner] = of(made([note('2022-05-05', 'Dinner at the harbor with everyone')]));
  assert.equal(dinner.text, 'Dinner at the harbor with everyone, five years ago');
  assert.equal(saidDates([dinner], false), 'On May 5, “Dinner at the harbor with everyone” was five years ago.');
  // February 29 comes on the 28th in other years, and a note of a month has only its month
  assert.equal(of(made([note('2024-02-29', 'Adopted Rex')]))[0].day, '2027-02-28');
  const month = of(made([note('2024-02', 'Met Sam')]))[0];
  assert.deepEqual([month.day, month.month, month.text], [null, '2027-02', 'Three years since I met Sam']);
  // which is told only when the whole month is asked for
  assert.deepEqual(sureDates(made([note('2024-02', 'Met Sam')]), '2027-02-10', '2027-02-10'), []);
  // a thousand days, for the big ones alone
  assert.deepEqual(words(of(made([note('2024-06-01', 'Met Sam')]))), ['1,000 days since I met Sam', 'Three years since I met Sam']);
  assert.deepEqual(words(of(made([note('2024-06-01', 'Started a pottery class')]))), ['Three years since I started a pottery class']);
});

test('what a note says it was, as the end of "six years since"', () => {
  for (const [title, wanted] of [
    ['Met Leo', 'I met Leo'], ['I met Leo at a party.', 'I met Leo at a party'], ['We moved in together', 'we moved in together'], ['Adopted Pixel the cat', 'I adopted Pixel the cat'],
    ['First day at Lumen', 'my first day at Lumen'], ['My first marathon', 'my first marathon'], ['Our wedding', 'our wedding'], ['The day we met', 'the day we met'], ['Quit smoking', 'I quit smoking'],
    ['Dinner with Anna', null], ['Metal concert', null], ['I was so tired', null], ['Moved the meeting to Tuesday because nobody could make it on Monday after all', null],
  ] as const) assert.equal(sinceWhat(title), wanted, title);
});

test('nothing hard, nobody I keep out, and no time I handle with care', () => {
  for (const title of ['Met the lawyer about the divorce', "Started chemo", 'Started therapy', 'Moved out after we broke up', "Grandpa's funeral", 'My first panic attack', 'Lost my job', 'Started a debt plan']) assert.deepEqual(words(of(made([note('2022-05-05', title)]))), [], title);
  assert.deepEqual(words(of(made([note('2022-05-05', 'Met Leo')]))), ['Five years since I met Leo', '2,000 days since I met Leo']);
  assert.deepEqual(of(made([note('2022-05-05', 'Met Leo')], () => {}, { mine: { [mineKey.care('2022-05')]: 'yes' } })), []);
  // someone who has died, or whom I keep out of Today
  for (const key of [mineKey.personGone('Leo Hart'), mineKey.personQuiet('Leo Hart')]) {
    const some = words(of({ ...irene, mine: { [key]: 'yes' } }));
    assert.ok(some.length > 5 && !some.some((text) => text.includes('Leo')), `${key} ${some.join()}`);
  }
  assert.ok(!words(of({ ...irene, mine: { [mineKey.personGone('Grandpa')]: 'yes' } })).some((text) => /Grandpa/.test(text)));
  // nor a trip in a time in care
  assert.ok(!words(of({ ...irene, mine: { [mineKey.care('2025-04')]: 'yes' } })).includes('Two years since Japan'));
});

test('since someone and I first wrote: only when my copy of the chat goes further back', () => {
  const chat = (first: string, name: string, n = 60) => (f: FileLife) => {
    for (let i = 0; i < n; i += 1) f.message(i ? addDays('2026-12-20', -(i % 30)) : first, name, i % 2 === 0);
    const held = f.held.get('Telegram chats') ?? { first, last: '2026-12-20', months: new Map(), people: new Map<string, [string, number]>() };
    held.people.set(name, ['2026-12-20', n]);
    f.held.set('Telegram chats', { ...held, first: held.first < first ? held.first : first } as never);
  };
  const first = (...chats: ((f: FileLife) => void)[]) => of(made([], (f) => chats.forEach((each) => each(f)))).filter(({ kind }) => kind === 'friend');
  // Ann's chat is where my copy of all chats begins: that says nothing about when we met
  const both = first(chat('2018-01-10', 'Ann Lee'), chat('2022-08-03', 'Ben Fox'));
  assert.deepEqual(both.map(({ text, day, person }) => [text, day, person]), [['Five years since Ben and I first wrote to each other', '2027-08-03', 'Ben Fox']]);
  assert.equal(both[0].why, 'Our first message here is from Aug 3, 2022.');
  // not with family, whom I didn't meet in a chat, nor with someone a note says I met, nor with few messages
  assert.deepEqual(first(chat('2018-01-10', 'Ann Lee'), chat('2022-08-03', 'Mom')), []);
  assert.deepEqual(first(chat('2018-01-10', 'Ann Lee'), chat('2022-08-03', 'Ben Fox', 40)), []);
  assert.ok(!of(irene).some(({ kind }) => kind === 'friend'));
});

test('trips, a job and a move', () => {
  assert.equal(tripName({ places: ['Tokyo', 'Kyoto'], countries: ['Japan'], days: 14 }, 'Germany'), 'Japan');
  assert.equal(tripName({ places: ['Tokyo', 'Kyoto'], countries: ['Japan'], days: 14 }, 'Japan'), 'Tokyo', 'around my own country it is the town');
  assert.equal(tripName({ places: ['Lisbon', 'Cascais'], countries: ['Portugal'], days: 6 }, 'Germany'), 'Lisbon and Cascais');
  assert.equal(tripName({ places: ['Kraków'], countries: ['Poland'], days: 5 }, 'Germany'), 'Kraków');
  // a job by its month, and one I left only every tenth year
  const work = (f: FileLife) => {
    f.work.set('2017-04', [['2017-04', 'Started as Designer at Old Firm']]);
    f.work.set('2022-04', [['2022-04', 'Left Old Firm'], ['2022-04', 'Started at New Firm']]);
    f.work.set('2025-02', [['2025-02', 'Left Third Firm']]);
    f.work.set('2024-02', [['2024-02', 'Started at Third Firm']]);
  };
  const jobs = of(made([], work));
  assert.deepEqual(words(jobs), ['Ten years since I started at Old Firm', 'Five years since I started at New Firm'].sort((a, b) => (a < b ? -1 : 1)));
  assert.ok(jobs.every(({ day, month }) => day === null && month === '2027-04'));
  // a note of mine about it that month says it better
  assert.deepEqual(words(of(made([note('2022-04-04', 'Started at New Firm')], work))), ['Ten years since I started at Old Firm', 'Five years since I started at New Firm']);
  // a line of mine about the first day gives it the day that Ask says too, and a line about another first day doesn't
  const diary = (...lines: [string, string][]) => (f: FileLife) => { work(f); for (const [day, text] of lines) f.diary.set(day.slice(0, 7), [[day, text]]); };
  const days = (known: Known) => of(known).map(({ day, month, text }) => [day ?? month, text]);
  const old = ['2027-04', 'Ten years since I started at Old Firm'];
  const byMonthOnly = [['2027-04', 'Five years since I started at New Firm'], old];
  assert.deepEqual(days(made([], diary(['2022-04-04', 'First day at the new job. My desk has a window.']))), [old, ['2027-04-04', 'Five years since I started at New Firm']]);
  assert.deepEqual(days(made([], diary(['2022-03-28', 'Joined the firm at last, first day at work']))), [['2027-03-28', 'Five years since I started at New Firm'], old]);
  for (const text of ['First day of spring', 'Started a book about bees', 'Lunch with the new neighbors']) assert.deepEqual(days(made([], diary(['2022-04-04', text]))), byMonthOnly, text);
  // from a time I handle with care the line isn't read
  assert.deepEqual(days(made([], diary(['2022-03-28', 'First day at the new job']), { mine: { 'care:2022-03': 'yes' } })), byMonthOnly);
  // homes I typed: not the first one, where I was to begin with
  const homes = [{ place: 'Prague', from: '2010-01', until: '2022-05-09' }, { place: 'Berlin', from: '2022-05-10', until: '' }] as unknown as Known['homes'];
  assert.deepEqual(words(of(made([], () => {}, { homes }))), ['Five years since I moved to Berlin']);
});

test('my own birthday, plans, and what is in the calendar on this phone', () => {
  const mine = made([note('2020-08-08', 'My birthday')]);
  assert.deepEqual(words(of(mine)), ['My birthday']);
  assert.deepEqual(words(of(mine, '2027', '1990')), ['I turn 37']);
  assert.equal(saidDates(of(mine, '2027', '1990'), false), 'I turn 37 on August 8.');
  const plans = [note('2027-02-10', 'Pottery fair', 'Bring boxes'), note('2027', 'Japan again'), note('2027-04', 'Paint the kitchen')];
  const events: Known['events'] = [['2027-02-10', 'Pottery fair'], ['2027-05-20', 'Concert'], ['2028-01-05', 'Later'], ['2027-03-13', "Anna's birthday"]];
  const dates = of(made(plans, () => {}, { events }));
  assert.deepEqual(dates.map(({ kind, day, month, text }) => [kind, day ?? month, text]), [
    ['plan', null, 'Japan again'], ['plan', '2027-02-10', 'Pottery fair'], ['plan', '2027-04', 'Paint the kitchen'], ['calendar', '2027-05-20', 'Concert'],
  ], 'the fair once, and a birthday only with the others');
  assert.equal(saidDates(dates, false), 'Japan again is in 2027. Pottery fair is on February 10. Paint the kitchen is in April. On May 20 my calendar has “Concert”.');
  assert.deepEqual(byMonth(dates).map(({ month, dates: some }) => [month, some.length]), [[null, 1], ['2027-02', 1], ['2027-04', 1], ['2027-05', 1]]);
});

test('what a calendar file has ahead is there too, once when the phone has it as well', () => {
  const dates = of(made([], (f) => f.calendar.set('2027-05', [['2027-05-14', 'Flight to Lisbon'], ['2027-05-20', 'Concert']]), { events: [['2027-05-20', 'concert']] }));
  assert.deepEqual(dates.map(({ kind, day, text }) => [kind, day, text]), [['calendar', '2027-05-14', 'Flight to Lisbon'], ['calendar', '2027-05-20', 'concert']]);
  assert.equal(dates[0].why, 'From my calendar.');
});

test('in sentences: the ones that matter most, no more than two of a kind, and how many are left', () => {
  const all = of(irene);
  assert.equal(saidDates(all, false), "On March 14 it's six years since I met Leo. On April 1 it's five years since I moved in with Leo. Mom's birthday is on May 9. Grandpa turns 94 on June 18. And 8 more dates.");
  assert.equal(saidDates(all, false, { next: true, most: 2 }), "On March 9 it's three years since I adopted Pixel the cat. Anna's birthday is on March 13. And 10 more dates.");
  assert.equal(saidDates(all, false, { next: true, most: 1, more: false }), "On March 9 it's three years since I adopted Pixel the cat.");
  assert.equal(saidDates(all.slice(7, 9), false), "On June 3 it's three years since I started at Lumen Studio. Grandpa turns 94 on June 18.");
  assert.equal(saidDates(all.slice(0, 5), false), "Anna's birthday is on March 13. On March 14 it's six years since I met Leo. On April 1 it's five years since I moved in with Leo. On April 5 it's two years since Japan. And 1 more date.");
  assert.equal(saidDates(all.slice(0, 3), false), "On March 9 it's three years since I adopted Pixel the cat. Anna's birthday is on March 13. On March 14 it's six years since I met Leo.");
  assert.equal(saidDates([], false), '');
  assert.equal(saidDates(all, true), '14 марта будет 6 лет: «Met Leo». 1 апреля будет 5 лет: «Moved in with Leo». 9 мая день рождения: мама. 18 июня день рождения: дедушка, 94 года. И ещё 8 дат.');
  assert.equal(saidDates([all[7], all[4], all[10]], true), '3 июня будет 3 года с начала работы: Lumen Studio. 5 апреля будет 2 года с поездки: Япония. 22 сентября будет 2 000 дней: «Moved in with Leo».'.replace('2 000', all[10].ru.match(/\d+.\d+/u)![0]));
});

test('the words of the page', () => {
  assert.deepEqual(['2026-10-31', '2026-11-01', '2026-12-24', '2027-01-01'].map(yearComing), ['2026', '2027', '2027', '2027']);
  assert.equal(onDay({ day: '2027-03-14', month: '2027-03' }, '2027'), 'Sunday, March 14');
  assert.equal(onDay({ day: null, month: '2027-06' }, '2027'), 'Some time in June');
  assert.equal(onDay({ day: null, month: null }, '2027'), 'Some time in 2027');
  assert.deepEqual([weekdayOf({ day: '2027-03-14', month: '2027-03' }, '2027'), weekdayOf({ day: null, month: '2027-06' }, '2027')], ['Sunday', 'Some time in June']);
  assert.deepEqual([badge({ day: '2027-03-14', month: '2027-03' }), badge({ day: null, month: '2027-06' }), badge({ day: null, month: null })], [{ month: 'Mar', day: '14' }, { month: 'Jun', day: '' }, null]);
  const near = countdown(of(irene), TODAY);
  assert.deepEqual([near?.days, near?.date.text], [75, 'Three years since I adopted Pixel the cat']);
  assert.equal(countdown([], TODAY), null);
  // the nearest one is counted wherever it is, this year or the next, and today is 0 days away
  const mira = made([note('2019-12-26', "Mira's birthday"), note('2020-01-01', "Sam's birthday")]);
  const both = [...of(mira, '2026'), ...of(mira, '2027')];
  assert.deepEqual([countdown(both, TODAY)?.date.day, countdown(both, TODAY)?.days], ['2026-12-26', 2]);
  assert.equal(countdown(both, '2026-12-26')?.days, 6);
  assert.deepEqual([countdown(both, '2026-12-26', true)?.date.text, countdown(both, '2026-12-26', true)?.days], ["Mira's birthday", 0]);
  assert.deepEqual(['Three years since I adopted Pixel the cat', "Anna's birthday", 'Grandpa turns 94', 'I turn 37', '2,000 days since I met Leo', 'Pottery fair', 'Dinner at the harbor with everyone, five years ago'].map((text) => untilWords({ text })), [
    "until it's three years since I adopted Pixel the cat", "until Anna's birthday", 'until Grandpa turns 94', 'until I turn 37', "until it's 2,000 days since I met Leo", 'until Pottery fair', "until it's five years since “Dinner at the harbor with everyone”",
  ]);
});

test('every month of a year, with its dates or without: of this year only what is still to come', () => {
  const months = (dates: Sure[], year: string, today = TODAY) => allMonths(dates, year, today).map(({ month, dates: some }) => `${month} ${some.length}`);
  assert.deepEqual(months(of(irene), '2027'), ['2027-01 0', '2027-02 0', '2027-03 3', '2027-04 2', '2027-05 2', '2027-06 2', '2027-07 1', '2027-08 0', '2027-09 1', '2027-10 1', '2027-11 0', '2027-12 0']);
  assert.deepEqual(months([], '2026', '2026-10-05'), ['2026-10 0', '2026-11 0', '2026-12 0']);
  // what I plan for some time in the year comes before all of them
  assert.deepEqual(months(of(made([note('2027', 'Japan again'), note('2027-04', 'Paint the kitchen')])), '2027').slice(0, 5), ['null 1', '2027-01 0', '2027-02 0', '2027-03 0', '2027-04 1']);
});

test('a life with a thousand notes has a year that can be read', () => {
  // three notes a day for a year, ten years ago: nobody looks forward to a list of those
  const many = Array.from({ length: 1000 }, (_, i) => note(addDays('2017-01-01', Math.floor(i / 3)), `Lunch number ${i} at the harbor`));
  const lines = of(made(many));
  assert.equal(lines.length, 6);
  assert.equal(new Set(lines.map(({ month }) => month)).size, 6, 'one a month');
  const began = Array.from({ length: 300 }, (_, i) => note(addDays('2017-01-01', i), `Started course number ${i}`));
  const both = of(made([...many, ...began, note('2017-02-03', 'Met Sam'), note('2017-02-04', 'Adopted Rex')]));
  assert.equal(both.filter(({ text }) => text.includes('Lunch')).length, 6);
  assert.equal(both.filter(({ text }) => text.includes('course')).length, 12);
  assert.ok(words(both).includes('Ten years since I met Sam') && words(both).includes('Ten years since I adopted Rex'), 'people and home always');
  // everybody's birthday is there, and a month shows the ones that matter most first
  const people = Array.from({ length: 14 }, (_, i) => note(`2026-03-${String(i + 1).padStart(2, '0')}`, `${String.fromCharCode(65 + i)}nna's birthday`));
  const known = made([...people, note('2021-03-14', 'Met Leo'), note('2027-03-20', 'Concert with Anna'), note("2020-01-01", "Mom's birthday"), note('2020-03-30', "Mom's birthday")]);
  const [march] = byMonth(of(known).filter(({ month }) => month === '2027-03'));
  assert.equal(march.dates.length, 17);
  const first = words(mostOf(march.dates));
  assert.equal(first.length, 6);
  for (const text of ["Mom's birthday", 'Six years since I met Leo', 'Concert with Anna']) assert.ok(first.includes(text), text);
  assert.deepEqual(mostOf(march.dates.slice(0, 8)), march.dates.slice(0, 8), 'two more are shown at once');
});

test('a line is as long as a row, and only a first meeting is one', () => {
  const long = 'Dinner with Anna at the harbor, and a walk along the river until the last train home';
  assert.deepEqual(words(of(made([note('2017-05-05', long)]))), ['Dinner with Anna at the harbor, ten years ago']);
  assert.ok(of(made([note('2017-05-05', long)]))[0].why.includes('the last train home'), 'the whole of it when it is opened');
  assert.deepEqual(of(made([note('2017-05-05', 'word '.repeat(40))])), []);
  for (const title of ['Met up with Anna for coffee', 'Met with the architect', 'Met at the station', 'Moved the sofa', 'Moved my appointment']) assert.equal(sinceWhat(title), null, title);
  for (const [title, what] of [['Met Leo', 'I met Leo'], ['Met my neighbor Sam', 'I met my neighbor Sam'], ['Moved to Berlin', 'I moved to Berlin'], ['Moved in with Leo', 'I moved in with Leo'], ['We moved house', 'we moved house'], ['Moved back home', 'I moved back home']]) assert.equal(sinceWhat(title), what);
});

test('it is quick, also asked for one month after another', () => {
  const start = performance.now();
  for (let month = 1; month <= 12; month += 1) sureDates(irene, `2027-${String(month).padStart(2, '0')}-01`, `2027-${String(month).padStart(2, '0')}-28`);
  assert.ok(performance.now() - start < 1500);
});

test('a pet who has died is not brought up, also when a line begins with the name', () => {
  const lines = [note('2022-05-03', 'Rex learned to swim'), note('2022-06-04', 'Dinner at the harbor')];
  assert.ok(words(of(made(lines))).some((text) => text.includes('Rex')));
  const after = words(of(made([...lines, note('2025-02-01', 'Rex died')])));
  assert.ok(after.length && !after.some((text) => text.includes('Rex')), JSON.stringify(after));
});
