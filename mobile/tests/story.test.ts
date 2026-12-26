// My story: chapters by where I lived, one line and one picture a year, trips and places in order. Irene's life (one
// home, Berlin) and made-up lives with several homes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife, homeRuns, type MonthView, type YearView } from '../src/core/life.ts';
import { Towns, type Trip } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import {
  chapterLine,
  chapters,
  chapterSpan,
  chapterTitle,
  countriesBeen,
  countryLine,
  dataEnds,
  firstsByMonth,
  homeStay,
  monthCover,
  monthLine,
  moodSaid,
  monthsSpan,
  mostTalked,
  personYear,
  quietRuns,
  shorten,
  stayLength,
  tripsInOrder,
  tripWhen,
  yearCover,
  yearHome,
  yearLead,
  yearLine,
  homeForm,
  homeFormText,
  formOfHome,
  homeSaid,
  monthNews,
} from '../src/core/story.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const runs = homeRuns(life.homes);
const byId = new Map(photos.map((p) => [p.id, p]));
const photoOf = (id: string) => byId.get(id);
const dayOf = (id: string) => byId.get(id)?.day;

test("Irene: one chapter, Berlin, 2019 to now", () => {
  const story = chapters(life.years, runs);
  assert.equal(story.length, 1);
  const [berlin] = story;
  assert.equal(chapterTitle(berlin, true), 'Berlin');
  assert.equal(chapterSpan(berlin), '2019 to now');
  // opened long after the data stops: the stay isn't counted to a day the data doesn't reach
  const later = chapters(life.years, runs, false, '2026-12-13')[0];
  assert.equal(chapterSpan(later), 'Jan 2019 to Aug 2025, where my data ends');
  assert.equal(later.asOf, 'Aug 2025');
  assert.equal(chapterLine(later), 'Jan 2019 to Aug 2025, where my data ends · almost 7 years');
  assert.equal(chapters(life.years, runs, false, '2025-09-20')[0].asOf, '', 'a month on, it is still now');
  assert.equal(chapters(life.years, runs, false, '2025-10-01')[0].asOf, 'Aug 2025', 'two months on, the data has stopped');
  // Jan 2019 to Aug 2025 is 6 years and 8 months: never "7 years"
  assert.equal(berlin.length, 'almost 7 years');
  assert.equal(chapterLine(berlin), '2019 to now · almost 7 years');
  assert.deepEqual(berlin.years, ['2019', '2020', '2021', '2022', '2023', '2024', '2025']);
  assert.deepEqual(chapters(life.years, runs, true)[0].years, ['2025', '2024', '2023', '2022', '2021', '2020', '2019']);
});

test('Irene: each year says what it was, my own notes first', () => {
  const lines = Object.fromEntries(life.years.map((year) => [year.year, yearLine(year, runs)]));
  assert.equal(lines['2021'], 'Met Leo · Lisbon and Sintra');
  assert.equal(lines['2025'], 'Two weeks in Japan'); // the note and the trip say the same: once
  assert.equal(lines['2020'], 'First design job');
  assert.ok(lines['2024'].includes('Started at Lumen Studio'));
  for (const line of Object.values(lines)) {
    assert.ok(line.length <= 64, line);
    assert.ok(!line.includes('—'), line);
  }
});

test('Irene: a year with no notes or trips falls back to where I mostly was', () => {
  const year = { ...life.years[1], yearNotes: [], months: life.years[1].months.map((m) => ({ ...m, notes: [], trips: [], work: [] })) };
  assert.equal(yearLine(year), 'At home in Berlin');
  assert.equal(yearLine({ ...year, line: 'At home in St. Petersburg. Talked most with Ana.' }), 'At home in St. Petersburg');
});

test('Irene: the cover is from the longest trip, or the busiest month', () => {
  for (const year of life.years) {
    const id = yearCover(year, life.months, photoOf);
    const trip = year.months.flatMap((m) => m.trips).sort((a, b) => b.days - a.days)[0];
    assert.ok(id, year.year);
    const day = dayOf(id) as string;
    assert.ok(day.startsWith(year.year), year.year);
    if (trip?.photos) {
      assert.ok(trip.start <= day && day <= trip.end, `${year.year}: ${day} on ${trip.start}..${trip.end}`);
      assert.ok(trip.places.includes(byId.get(id)?.place ?? ''), `${year.year}: taken away, not at home`);
    }
  }
  // 2024 had no trip: its busiest month
  const y2024 = life.years.find((y) => y.year === '2024') as YearView;
  const busiest = Math.max(...y2024.months.map((m) => m.photos));
  const cover = yearCover(y2024, life.months, photoOf) as string;
  assert.equal(life.months.get((dayOf(cover) as string).slice(0, 7))?.photos, busiest);
  assert.equal(yearCover({ months: [] }, life.months, photoOf), null);
});

test('Irene: a month has a cover and a short line', () => {
  const april = life.months.get('2025-04') as MonthView;
  const cover = monthCover(april, photoOf) as string;
  assert.ok(april.photoIds.includes(cover));
  assert.equal(monthLine(april), 'Two weeks in Japan · Read Kitchen');
  const quiet = life.months.get('2024-05') as MonthView;
  assert.equal(monthLine(quiet, 'Berlin'), ''); // a quiet month at home: a short row, no counts
  assert.equal(monthLine(life.months.get('2021-08') as MonthView, 'Berlin'), 'Lisbon and Sintra');
});

test('Irene 2021: the year page leads with the year in short, and month rows say what happened in words, never counts', () => {
  const year = life.years.find((y) => y.year === '2021') as YearView;
  const lead = yearLead(year);
  assert.equal(lead, 'At home in Berlin. A trip to Lisbon and Sintra, 9 days. Talked most with Leo Hart, Grandpa and Anna Berg. Listened most to Fleetwood Mac, Radiohead and Tame Impala.');
  assert.equal(yearHome(year, lead), '', 'the lead already names home');
  assert.equal(yearHome({ home: 'Oslo' }, 'Talked most with Ana.'), 'Home: Oslo');
  assert.equal(mostTalked(year), 'Leo Hart');
  const met = firstsByMonth(life.people);
  const lines = year.months.map((m) => monthLine(m, life.homes.get(m.month), { top: mostTalked(year), met: met.get(m.month) }));
  assert.deepEqual(lines, [
    'Talked most with Anna Berg',
    'Talked most with Grandpa',
    'Met Leo', // my note says it: not "First messages with Leo Hart" again
    'Read Klara and the Sun',
    '', '', '',
    'Lisbon and Sintra',
    '', '', '', '',
  ]);
  for (const line of lines) assert.ok(!/\d+ (photo|message|post)/.test(line), line);
});

test('a month with someone new says so, and a book I finished', () => {
  const month = { ...(life.months.get('2024-05') as MonthView), books: [['2024-05-03', 'Middlemarch', 'George Eliot']] as [string, string, string][] };
  assert.equal(monthLine(month, 'Berlin', { met: ['Sofia Lind'] }), 'First messages with Sofia Lind · Read Middlemarch');
});

test('a mood is said in plain words, and "mostly" only for more than half the days', () => {
  const days = (mood: string, n: number) => Array.from({ length: n }, (_, i) => [`2021-03-${String(i + 1).padStart(2, '0')}`, mood] as [string, string]);
  assert.equal(moodSaid(days('rad', 14)), 'Mood mostly very good (14 days marked)');
  assert.equal(moodSaid([...days('awful', 2), ...days('good', 1)]), 'Mood mostly awful (3 days marked)');
  // Irene's April 2025: 5, 5 and 4 days
  assert.equal(moodSaid([...days('rad', 5), ...days('meh', 5), ...days('good', 4)]), 'Mood as often very good as okay (14 days marked)');
  assert.equal(moodSaid([...days('good', 6), ...days('meh', 4), ...days('rad', 4)]), 'Mood most often good (14 days marked)');
  assert.equal(moodSaid([...days('good', 7), ...days('meh', 7)]), 'Mood as often good as okay (14 days marked)', 'half is not most');
  assert.equal(moodSaid([...days('good', 2), ...days('meh', 2), ...days('bad', 2)]), 'Mood good, okay and bad, 2 days each (6 days marked)');
  assert.equal(moodSaid([['2021-03-01', '4'], ['2021-03-02', '3,5']]), 'Mood 3.8 on average (2 days marked)');
  assert.equal(moodSaid([]), '');
  assert.equal(moodSaid((life.months.get('2025-04') as MonthView).moods), 'Mood as often very good as okay (14 days marked)');
});

test('a year is where I lived and where I went, not where I took the most photos', () => {
  const lead = (key: string) => yearLead(life.years.find((y) => y.year === key) as YearView);
  assert.match(lead('2025'), /^At home in Berlin\. A trip to Tokyo and Kyoto, 14 days\. Talked most with /);
  assert.match(lead('2023'), /^At home in Berlin\. A trip to Istanbul, \d+ days\. /);
  assert.match(lead('2024'), /^At home in Berlin\. Talked most with /);
  for (const year of life.years) assert.ok(!year.line.includes('Mostly'), year.line);
});

test('a job that started and a post that is only big news are said on their month and their year', () => {
  const y2024 = life.years.find((y) => y.year === '2024') as YearView;
  assert.equal(yearLine(y2024, runs), 'Adopted Pixel the cat · Started at Lumen Studio');
  const june: MonthView = { ...(life.months.get('2024-06') as MonthView), posts: [['2024-06-11', 'X', "Promotion! Still can't believe it."]] };
  assert.equal(monthLine(june, 'Berlin'), 'Started at Lumen Studio · Promotion');
  assert.equal(yearLine({ ...y2024, months: y2024.months.map((m) => (m.month === june.month ? june : m)) }, runs), 'Adopted Pixel the cat · Started at Lumen Studio · Promotion');
  const month = life.months.get('2024-05') as MonthView;
  const news = (text: string) => monthNews({ ...month, notes: [], work: [], posts: [['2024-05-01', 'X', text]] });
  assert.deepEqual(news('We got married! What a day.'), ['We got married']);
  for (const text of ['Promotion? Not for me.', 'Married at First Sight is awful', 'No promotion this year.', 'My brother got married!', 'Engaged in a long talk'])
    assert.deepEqual(news(text), [], text);
  // my own note says it: Dec 2020 is "First design job", not LinkedIn's words too
  assert.deepEqual(monthNews(life.months.get('2020-12') as MonthView), []);
});

test('a home is where I have lived: never one that starts or ends after today, or before 1900', () => {
  const form = (part: object) => homeSaid({ ...homeForm(''), place: 'Tokyo', ...part }, '2026-12-22');
  // a home I said before goes back into the form, and comes out the same
  for (const home of [{ place: 'Hamburg', from: '2024-06', until: '' }, { place: 'Kraków', from: '2015', until: '2021-03' }]) assert.deepEqual(homeSaid(formOfHome(home), '2026-12-22'), { home });
  assert.deepEqual(form({ fromYear: '2030' }), { at: 'fromYear', problem: 'That time hasn’t come yet. I can add a home once I live there.' });
  assert.deepEqual(form({ fromYear: '2026', fromMonth: '12' }), { home: { place: 'Tokyo', from: '2026-12', until: '' } });
  assert.ok('problem' in form({ fromYear: '1026' }));
  assert.equal((form({ fromYear: '2015', untilYear: '2040' }) as { at: string }).at, 'untilYear');
  assert.equal((form({ fromYear: '2015', untilYear: '2012' }) as { problem: string }).problem, 'I left before I moved there. Check the years.');
  assert.equal((form({ place: ' ' }) as { at: string }).at, 'place');
});

test('how long a stay was never claims more than the months', () => {
  assert.equal(stayLength(12), '1 year');
  assert.equal(stayLength(14), '1 year');
  assert.equal(stayLength(15), 'over 1 year');
  assert.equal(stayLength(19), 'over 1 year');
  assert.equal(stayLength(20), 'almost 2 years');
  assert.equal(stayLength(79), 'over 6 years'); // 6 years 7 months
  assert.equal(stayLength(80), 'almost 7 years'); // Jan 2019 to Aug 2025, both months counted
  assert.equal(stayLength(84), '7 years');
});

test('"to now" only while my data is fresh', () => {
  assert.equal(dataEnds('2025-08', '2025-08-30'), '');
  assert.equal(dataEnds('2025-08', '2025-09-30'), '');
  assert.equal(dataEnds('2025-08', '2025-10-01'), 'Aug 2025');
  assert.equal(dataEnds('2025-08', '2026-12-13'), 'Aug 2025');
  assert.equal(dataEnds('', '2026-12-13'), '');
  const run = { place: 'Berlin', from: '2019-01', until: '2025-08' };
  assert.equal(homeStay(run, true, dataEnds(run.until, '2026-12-13')), 'Jan 2019 to Aug 2025, where my data ends');
  assert.equal(homeStay(run, true, dataEnds(run.until, '2025-09-02')), 'Jan 2019 to now');
  assert.equal(homeStay(run, false), 'Jan 2019 to Aug 2025');
  assert.equal(homeStay({ place: 'Riga', from: '2015-03', until: '2015-03' }, false), 'Mar 2015');
});

test('Irene: trips newest first in one list with no year headings, and the countries in the order I first went', () => {
  const inOrder = tripsInOrder(life.trips);
  assert.deepEqual(inOrder.map((t) => t.start.slice(0, 4)), ['2025', '2023', '2022', '2021', '2019']);
  assert.equal(inOrder[0].places[0], 'Tokyo');
  assert.deepEqual(tripsInOrder(life.trips, false).map((t) => t.start), life.trips.map((t) => t.start));
  assert.match(tripWhen(life.trips[0]), /^\w{3} \d+.* · \d+ days$/);
  const countries = countriesBeen(life, runs, life.countryOf);
  assert.deepEqual(countries.map((c) => c.country), ['Germany', 'Poland', 'Portugal', 'Turkey', 'Japan']);
  assert.equal(countries[0].towns[0], 'Berlin');
  // Berlin as home is said once, under Where I lived; the Germany row doesn't repeat it
  assert.equal(countryLine(countries[0]), '');
  assert.equal(countryLine(countries[2]), '2 trips · first Aug 2021');
});

// Made-up lives with several homes, written as years and runs.
const y = (year: string, home: string | null) => ({ year, home });

test('several homes: a chapter for each, in order, and a town that comes back is a new chapter', () => {
  const homes: { place: string; from: string; until: string }[] = [
    { place: 'Porto', from: '2008-09', until: '2012-06' },
    { place: 'Vienna', from: '2012-07', until: '2016-02' },
    { place: 'Porto', from: '2016-03', until: '2026-11' },
  ];
  const years = [
    y('2008', 'Porto'), y('2009', 'Porto'), y('2010', 'Porto'), y('2011', 'Porto'), y('2012', 'Vienna'),
    y('2013', 'Vienna'), y('2014', 'Vienna'), y('2015', 'Vienna'), y('2016', 'Porto'), y('2017', 'Porto'), y('2026', 'Porto'),
  ];
  const story = chapters(years, homes);
  assert.deepEqual(story.map((c) => chapterTitle(c, story.length === 1)), ['Porto', 'Vienna', 'Porto again']);
  assert.deepEqual(story.map(chapterSpan), ['2008 to 2012', '2012 to 2016', '2016 to now']);
  // Sep 2008 to Jun 2012 is 3 years 10 months; Jul 2012 to Feb 2016 is 3 years 8 months; Mar 2016 to Nov 2026, 10 years 9 months
  assert.deepEqual(story.map((c) => c.length), ['almost 4 years', 'almost 4 years', 'almost 11 years']);
  assert.deepEqual(story[2].years, ['2016', '2017', '2026']);
  const newest = chapters(years, homes, true);
  assert.deepEqual(newest.map((c) => c.place), ['Porto', 'Vienna', 'Porto']);
  assert.deepEqual(newest[0].years, ['2026', '2017', '2016']);
  assert.equal(newest[0].now, true);
  assert.equal(newest[2].again, false);
});

test('years before any home is known make their own chapter; a quiet year inside a home stays in it', () => {
  const homes = [
    { place: 'Oslo', from: '2010-01', until: '2014-12' },
    { place: 'Riga', from: '2015-01', until: '2020-05' },
  ];
  const years = [
    y('1998', null), y('1999', null), y('2003', null),
    y('2010', 'Oslo'), y('2011', null), y('2012', 'Oslo'), y('2013', 'Oslo'), y('2014', 'Oslo'),
    y('2015', 'Riga'), y('2016', 'Riga'),
  ];
  const story = chapters(years, homes);
  assert.deepEqual(story.map((c) => chapterTitle(c, false)), ['Home not known', 'Oslo', 'Riga']);
  assert.deepEqual(story[0].years, ['1998', '1999', '2003']);
  assert.equal(chapterSpan(story[0]), '1998 to 2003');
  assert.deepEqual(story[1].years, ['2010', '2011', '2012', '2013', '2014']); // 2011 had no places, and stays in Oslo
  assert.equal(chapterSpan(story[2]), '2015 to now');
});

test('a gap between homes is its own chapter, and an old home is not "now"', () => {
  const homes = [
    { place: 'Lyon', from: '2001-01', until: '2003-12' },
    { place: 'Nantes', from: '2009-01', until: '2011-04' },
  ];
  const years = [y('2001', 'Lyon'), y('2002', 'Lyon'), y('2003', 'Lyon'), y('2005', null), y('2009', 'Nantes'), y('2011', 'Nantes'), y('2013', null)];
  const story = chapters(years, homes);
  assert.deepEqual(story.map((c) => c.place), ['Lyon', null, 'Nantes', null]);
  assert.equal(chapterSpan(story[0]), '2001 to 2003');
  assert.equal(chapterSpan(story[1]), '2005');
  assert.equal(chapterSpan(story[2]), '2009 to 2011'); // later years with no home: I don't know I'm still there
  assert.equal(story[2].length, 'over 2 years'); // Jan 2009 to Apr 2011
  assert.equal(chapterSpan(story[3]), '2013');
});

test('photos only, nothing known about home: one chapter called My years', () => {
  const story = chapters([y('2020', null), y('2021', null)], []);
  assert.equal(story.length, 1);
  assert.equal(chapterTitle(story[0], true), 'My years');
  assert.equal(chapterSpan(story[0]), '2020 to 2021');
  assert.deepEqual(chapters([], []), []);
});

test('a short first home and a move in the middle of a year', () => {
  const homes = [
    { place: 'Gdańsk', from: '2018-01', until: '2018-04' },
    { place: 'Toruń', from: '2018-05', until: '2019-12' },
  ];
  const story = chapters([y('2018', 'Toruń'), y('2019', 'Toruń')], homes);
  assert.deepEqual(story.map((c) => c.place), ['Toruń']);
  assert.equal(story[0].length, 'almost 2 years'); // May 2018 to Dec 2019: 20 months
  const year: YearView = {
    year: '2018', photos: 0, places: [], line: '', yearNotes: [], months: [], trips: 0, notes: 0, messages: 0, posts: 0, home: 'Toruń',
  };
  assert.equal(yearLine(year, homes), 'Moved to Toruń');
});

test('lines are short and cut at a word', () => {
  assert.equal(stayLength(1), '1 month');
  assert.equal(stayLength(8), '8 months');
  assert.equal(stayLength(17), 'over 1 year');
  const long = shorten('Spent the whole summer restoring the old boat with Grandpa at the lake house near Tampere', 40);
  assert.ok(long.length <= 40 && long.endsWith('…') && !long.includes(' …'), long);
  const trip = (start: string, days: number, note = ''): Trip => ({ start, end: start, visits: [], places: ['Bergen'], countries: [], photos: 0, days, note });
  const year: YearView = {
    year: '2020', photos: 0, places: [], line: 'Mostly in Oslo. Talked most with Ana.', yearNotes: [], trips: 2, notes: 0, messages: 0, posts: 0, home: 'Oslo',
    months: [
      { ...(life.months.get('2024-05') as MonthView), month: '2020-02', notes: [], trips: [trip('2020-02-01', 3)] },
      { ...(life.months.get('2024-05') as MonthView), month: '2020-07', notes: [], trips: [trip('2020-07-01', 12, 'Fjords with Ana')] },
    ],
  };
  assert.equal(yearLine(year), 'Fjords with Ana · Bergen'); // the longest trip first
});

test("a year opened from a person's page says what that year was with them", () => {
  const year = life.years.find((y) => y.year === '2021') as YearView;
  const daniel = personYear(year, 'Daniel Ross');
  assert.ok(daniel);
  assert.equal(daniel.title, 'Me and Daniel Ross in 2021');
  assert.match(daniel.line, /^Daniel Ross and I wrote to each other in \d+ months of 2021, most in [A-Z][a-z]+\.$/);
  assert.equal(personYear(year, 'Nobody'), null);
  const one = { year: '2020', months: [{ ...(life.months.get('2024-05') as MonthView), month: '2020-02', talk: [['Ana', 3]] as [string, number][] }] };
  assert.equal(personYear(one, 'Ana')?.line, 'Ana and I wrote to each other in February 2020.');
});

test('quiet months in a row are one row, "May to July"; one alone stays its own', () => {
  const months = ['2021-01', '2021-02', '2021-05', '2021-06', '2021-07', '2021-08', '2021-09', '2021-11'];
  const said = new Set(['2021-01', '2021-08', '2021-11']);
  const groups = quietRuns(months, (m) => !said.has(m));
  assert.deepEqual(groups, [
    { one: '2021-01' },
    // March and April have nothing at all: February to July is one quiet stretch
    { quiet: ['2021-02', '2021-05', '2021-06', '2021-07'] },
    { one: '2021-08' },
    { one: '2021-09' },
    { one: '2021-11' },
  ]);
  assert.equal(monthsSpan(['2021-05', '2021-06', '2021-07']), 'May to July');
  assert.equal(monthsSpan(['2021-05', '2021-06']), 'May and June');
  assert.equal(monthsSpan(['2021-05', '2021-07']), 'May to July', 'a month with nothing at all is inside the run');
  assert.equal(monthsSpan(['2021-12']), 'December');
  // a year of twelve quiet months is one row
  const year = Array.from({ length: 12 }, (_, i) => `2021-${String(i + 1).padStart(2, '0')}`);
  assert.deepEqual(quietRuns(year, () => true), [{ quiet: year }]);
});

test("Irene's 2021: May to July is one quiet row", () => {
  const year = life.years.find((y) => y.year === '2021')!;
  const top = mostTalked(year);
  const met = firstsByMonth(life.people);
  const groups = quietRuns(year.months, (m) => !monthLine(m, life.homes.get(m.month), { top, met: met.get(m.month) }));
  const quiet = groups.flatMap((g) => ('quiet' in g ? [monthsSpan(g.quiet.map((m) => m.month))] : []));
  assert.ok(quiet.includes('May to July'), quiet.join(', '));
});
test('a home I am saying is kept as I type it and read back the same; nothing typed keeps nothing', () => {
  const form = { place: 'Brno', fromYear: '2015', fromMonth: '9', untilYear: '', untilMonth: '' };
  assert.deepEqual(homeForm(homeFormText(form)), form);
  assert.equal(homeFormText({ place: ' ', fromYear: '', fromMonth: '', untilYear: '', untilMonth: '' }), '');
  assert.deepEqual(homeForm(''), { place: '', fromYear: '', fromMonth: '', untilYear: '', untilMonth: '' });
  assert.deepEqual(homeForm('not a form'), homeForm(''));
  assert.deepEqual(homeForm('{"place": 3, "fromYear": "2015"}'), { ...homeForm(''), fromYear: '2015' });
});
