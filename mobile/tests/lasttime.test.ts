// How it went last time (src/core/lasttime.ts), under the dates of My 2027: my own words from the time a date goes back to, what
// someone and I wrote then, or where I was. Nothing made up, nothing hard, nobody I keep out, and nothing where there is nothing.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { allMonths, countdown, sureDates, type Sure } from '../src/core/coming.ts';
import { addDays } from '../src/core/dates.ts';
import { memories, memoryOf, timesBefore, type KnownThen, type Then } from '../src/core/lasttime.ts';
import { buildLife, type Note, type PhotoRecord } from '../src/core/life.ts';
import { mineKey } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const places = new Map(photos.map(({ id, place }) => [id, place]));
const TODAY = '2026-12-24';
const irene: KnownThen = { life: buildLife(photos, [], [], towns, files), files, mine: {}, today: TODAY, placeOf: (id) => places.get(id) };

const datesOf = (known: KnownThen, born: string | null = null) => sureDates(known, '2027-01-01', '2027-12-31', born);
const dateOf = (known: KnownThen, text: string | RegExp, born: string | null = null): Sure => {
  const found = datesOf(known, born).find((one) => (typeof text === 'string' ? one.text === text : text.test(one.text)));
  assert.ok(found, `${text} is among: ${datesOf(known, born).map((one) => one.text).join(' · ')}`);
  return found;
};
/** What stands under each row of the page. */
const page = (known: KnownThen) => {
  const dates = datesOf(known);
  const { rows } = memories(known, dates);
  return dates.map(({ key, text }) => [text, rows.get(key)?.short ?? null]);
};
const line = (known: KnownThen, text: string | RegExp, born: string | null = null) => memoryOf(known, dateOf(known, text, born))?.short ?? null;
const opened = (known: KnownThen, text: string | RegExp, born: string | null = null) => timesBefore(known, dateOf(known, text, born));
const told = (all: Then[]) => all.map(({ day, lines }) => [day, ...lines.map((one) => `${one.from}: ${one.text}`)]);

const note = (date: string, title: string, more = ''): Note => ({ id: `${date} ${title}`, date, title, note: more });
let shots = 0;
const photo = (day: string, place: string): PhotoRecord => ({ ...photos[0], id: `shot-${(shots += 1)}`, day, place }) as PhotoRecord;
type Rest = Partial<KnownThen> & { photos?: PhotoRecord[] };
/** A life of a few notes, and what a chat, LinkedIn or a calendar adds to it. */
function made(notes: Note[], add: (files: FileLife) => void = () => {}, { photos: shot = [], ...more }: Rest = {}): KnownThen {
  const f = new FileLife();
  add(f);
  const at = new Map(shot.map(({ id, place }) => [id, place]));
  return { life: buildLife(shot, notes, [], towns, f), files: f, mine: {}, today: TODAY, placeOf: (id) => at.get(id), ...more };
}
/** Messages with someone, enough for a birthday to be told, and these ones among them. */
const chat = (name: string, birthday: string, ...some: [day: string, mine: boolean, text: string][]) => (f: FileLife) => {
  for (let i = 0; i < 80; i += 1) f.message(i ? addDays('2026-12-20', -(i % 40)) : '2019-01-05', name, i % 2 === 0);
  f.born.set(name, birthday);
  for (const [day, mine, text] of some) {
    f.message(day, name, mine);
    f.said.push([day, name, mine ? '' : name, text]);
  }
};
const post = (day: string, text: string) => (f: FileLife) => f.posts.set(day.slice(0, 7), [...(f.posts.get(day.slice(0, 7)) ?? []), [day, 'Facebook', text]]);

test('a year of the made-up life: how each date went last time, in her own words', () => {
  assert.deepEqual(page(irene), [
    ['Three years since I adopted Pixel the cat', '“Brought Pixel home. She hid under the sofa for three hours.”'],
    ["Anna's birthday", null], // the row of the day we met has her party already
    ['Six years since I met Leo', "“At Anna's birthday party.”"],
    ['Five years since I moved in with Leo', '“Boxes everywhere. We wanted a home with room for both our desks.”'],
    ['Two years since Japan', '“Two weeks in Japan, and I want to stay forever.”'],
    ["Mom's birthday", '2021: “Happy birthday, Mom. Thank you for everything.”'],
    ['One year since Kraków', '“He showed me the street he grew up on.”'],
    ['Three years since I started at Lumen Studio', '“First day at Lumen. Everyone was kind.”'],
    ['Grandpa turns 94', '2023: “Grandpa turned 90 today. Four generations around one table.”'],
    ['Five years since Lisbon and Cascais', '“Same city, one year later”'],
    ['2,000 days since I moved in with Leo', '“The apartment near the park.”'],
    ['Two years since I started a pottery class', '“Mondays after work, with Sofia.”'],
  ]);
});

test('the date with the countdown has its line on the first card, and its row another one', () => {
  const dates = datesOf(irene);
  const first = countdown(dates, TODAY)!.date;
  const { top, rows } = memories(irene, dates, first);
  assert.equal(top?.short, '“Brought Pixel home. She hid under the sofa for three hours.”');
  assert.equal(rows.get(first.key)?.short, '“Meet Pixel. She owns us now.”');
  // whatever is told, nothing is told twice on a page
  const all = [top!, ...rows.values()].map(({ whole }) => whole);
  assert.equal(new Set(all).size, all.length);
  // a page without that card
  assert.equal(memories(irene, dates).top, null);
  assert.deepEqual(memories(irene, []), { top: null, rows: new Map(), months: new Map() });
});

test('a row that is opened: the years before, with where each line is from and its photos', () => {
  assert.deepEqual(told(opened(irene, /Pixel/)), [
    ['2024-03-09', 'my diary: Brought Pixel home. She hid under the sofa for three hours.', 'my calendar: Pick up Pixel from the shelter', 'my Facebook post: Meet Pixel. She owns us now.'],
  ]);
  assert.deepEqual(opened(irene, /Pixel/)[0].lines.map(({ day, by }) => [day, by]), [['2024-03-09', null], ['2024-03-09', null], ['2024-03-10', null]]);
  // a trip has its days, and its photos are spread over them
  const [japan] = opened(irene, /Japan/);
  assert.ok(japan.until && japan.until > japan.day);
  assert.ok(new Set(japan.photoIds.map((id) => photos.find((one) => one.id === id)?.day)).size > 1);
  for (const date of datesOf(irene)) {
    for (const { day, until, lines, photoIds } of timesBefore(irene, date)) {
      assert.ok(day < TODAY && (!until || until < TODAY) && (lines.length || photoIds.length) && photoIds.length <= 4 && lines.length <= 4, date.text);
      assert.ok(lines.every(({ text, from }) => text && from && !/undefined|null|\u2014/.test(`${text} ${from}`)), date.text);
    }
    assert.ok(timesBefore(irene, date, 1).length <= 1);
  }
});

test('a birthday: what I wrote about it in the years before, with the year, the latest first', () => {
  const notes = [note('2024-05-09', 'Lunch on the river', "Mom's birthday, and it didn't rain for once."), note('2022-05-09', 'Mom turned 60', 'We sang to her in the garden until the neighbors joined in.')];
  const known = made(notes, chat('Mom', '2026-05-09'));
  assert.equal(line(known, /^Mom/), "2024: “Lunch on the river. Mom's birthday, and it didn't rain for once.”");
  assert.deepEqual(told(opened(known, /^Mom/)), [
    ['2024-05-09', "my note: Lunch on the river. Mom's birthday, and it didn't rain for once."],
    ['2022-05-09', 'my note: Mom turned 60. We sang to her in the garden until the neighbors joined in.'],
  ]);
  // a day or two later only what is about it, and the day before only what names her or the day
  const near = (day: string, title: string) => line(made([note(day, title)], chat('Mom', '2026-05-09')), "Mom's birthday");
  assert.equal(near('2025-05-11', 'Pictures from the birthday are finally here'), '2025: “Pictures from the birthday are finally here”');
  assert.equal(near('2025-05-08', "Baked Mom's cake until midnight"), "2025: “Baked Mom's cake until midnight”");
  assert.equal(near('2025-05-10', 'Fixed the bike and rode to the lake'), null);
  assert.equal(near('2025-05-08', 'Fixed the bike and rode to the lake'), null);
  assert.equal(near('2025-05-12', "Pictures from Mom's birthday are here"), null, 'three days later is another time');
  // someone else's birthday on the same day isn't hers
  assert.equal(near('2025-05-09', "Ben's birthday party on the roof, all of us dancing"), null);
  // what is only from that day is there when the row is opened, and doesn't stand for the birthday when it is closed
  const same = made([note('2025-05-09', 'Fixed the bike and rode to the lake')], chat('Mom', '2026-05-09'));
  assert.equal(line(same, "Mom's birthday"), null);
  assert.deepEqual(told(opened(same, "Mom's birthday")), [['2025-05-09', 'my note: Fixed the bike and rode to the lake']]);
  // no more than three years, and fewer when asked
  const often = made([2019, 2020, 2021, 2022, 2023].map((year) => note(`${year}-05-09`, `Mom's birthday number ${year} with a big cake`)), chat('Mom', '2026-05-09'));
  assert.deepEqual(opened(often, "Mom's birthday").map(({ day }) => day.slice(0, 4)), ['2023', '2022', '2021']);
  assert.equal(timesBefore(often, dateOf(often, "Mom's birthday"), 1).length, 1);
});

test('a birthday: the greeting I wrote and how they thanked me, told as what it is', () => {
  const known = made([], chat('Anna Berg', '2026-03-13', ['2025-03-13', true, 'Happy birthday, Anna! Thirty looks good on you.'], ['2025-03-13', false, 'Thank you! You were the first one this morning.'], ['2025-03-13', false, 'ok see you']));
  assert.equal(line(known, "Anna's birthday"), '2025: Anna wrote “Thank you! You were the first one this morning.”');
  assert.deepEqual(told(opened(known, "Anna's birthday")), [
    ['2025-03-13', 'Anna wrote: Thank you! You were the first one this morning.', 'I wrote to Anna: Happy birthday, Anna! Thirty looks good on you.'],
  ]);
  assert.deepEqual(opened(known, "Anna's birthday")[0].lines.map(({ by }) => by), ['Anna', null]);
  // without an answer it is mine, also a day late; another day's message isn't about it
  assert.equal(line(made([], chat('Anna Berg', '2026-03-13', ['2024-03-14', true, 'Happy birthday, Anna! A day late, as always.'])), "Anna's birthday"), '2024: I wrote “Happy birthday, Anna! A day late, as always.”');
  assert.equal(line(made([], chat('Anna Berg', '2026-03-13', ['2024-03-20', true, 'Happy birthday, Anna! A week late, as always.'])), "Anna's birthday"), null);
  assert.equal(line(made([], chat('Anna Berg', '2026-03-13', ['2024-03-13', true, 'Did you see the game last night, what a goal'])), "Anna's birthday"), null);
  // a greeting for her mother, sent to her
  assert.equal(line(made([], chat('Anna Berg', '2026-03-13', ['2024-03-13', true, 'Happy birthday to your mom!'])), "Anna's birthday"), null);
  // Russian
  const ru = made([], chat('Anna Berg', '2026-03-13', ['2025-03-13', true, 'С днём рождения, Аня! Пусть год будет лёгким.'], ['2025-03-13', false, 'Спасибо тебе большое, обнимаю!']));
  assert.equal(line(ru, "Anna's birthday"), '2025: I wrote “С днём рождения, Аня! Пусть год будет лёгким.”');
  assert.deepEqual(opened(ru, "Anna's birthday")[0].lines.map(({ text }) => text), ['С днём рождения, Аня! Пусть год будет лёгким.', 'Спасибо тебе большое, обнимаю!']);
});

test('a birthday: a line with nothing but its name says nothing', () => {
  for (const title of ["Anna's birthday", "Anna's birthday today", 'День рождения Анны', 'Happy birthday', "Anna's 30th birthday"]) {
    const known = made([note('2025-03-13', title)], (f) => { chat('Anna Berg', '2026-03-13')(f); f.calendar.set('2024-03', [['2024-03-13', "Anna's birthday"]]); });
    assert.deepEqual([line(known, /^Anna/), told(opened(known, /^Anna/))], [null, []], title);
  }
});

test('my own birthday: the warmest greeting of the years before', () => {
  const known = made([note('2020-08-02', 'My birthday')], (f) => {
    chat('Anna Berg', '2026-03-13', ['2025-08-02', false, 'happy birthday'])(f);
    chat('Leo Hart', '2026-04-01', ['2025-08-02', false, 'Happy birthday, my love! You make every day better.'])(f);
  });
  const mine = dateOf(known, 'I turn 37', '1990');
  assert.equal(memoryOf(known, mine)?.short, '2025: Leo wrote “Happy birthday, my love! You make every day better.”');
  // never from someone I keep out of Today
  const quiet = { ...known, mine: { [mineKey.personQuiet('Leo Hart')]: 'yes' } };
  assert.ok(!/Leo/.test(memoryOf(quiet, mine)?.whole ?? ''));
  // what I wrote that day is how it went, whatever it is about; someone else's greeting in a group isn't told
  const day = made([note('2020-08-02', 'My birthday')], (f) => {
    f.moods.set('2024-08', [['2024-08-02', 'good']]);
    f.diary.set('2024-08', [['2024-08-02', 'Swam in the lake until the lights came on']]);
    f.said.push(['2024-08-02', 'Hikers (group)', 'Sam', 'Happy birthday, you wonderful person!']);
  });
  assert.equal(line(day, 'My birthday'), '2024: “Swam in the lake until the lights came on”');
});

test('a birthday away from home: where I was, and with how many photos', () => {
  const home = Array.from({ length: 200 }, (_, i) => photo(addDays('2025-01-01', i), 'Berlin')).filter(({ day }) => day < '2025-05-07' || day > '2025-05-11');
  const away = ['2025-05-07', '2025-05-08', '2025-05-09', '2025-05-09', '2025-05-09', '2025-05-10', '2025-05-11'].map((day) => photo(day, 'Lisbon'));
  const known = made([], chat('Mom', '2026-05-09'), { photos: [...home, ...away] });
  assert.equal(line(known, "Mom's birthday"), '2025: in Lisbon, 3 photos');
  assert.equal(opened(known, "Mom's birthday")[0].photoIds.length, 3);
  // at home there is nothing to say, but the photos are there when it is opened
  const there = made([], chat('Mom', '2026-05-09'), { photos: [...home, photo('2025-05-09', 'Berlin')] });
  assert.equal(line(there, "Mom's birthday"), null);
  assert.equal(opened(there, "Mom's birthday")[0].photoIds.length, 1);
});

test('a date of every year that is no birthday: what I wrote about it, and never only its name', () => {
  const known = made([note('2021-06-20', 'Our anniversary'), note('2023-06-20', 'Our anniversary', 'Dinner on the roof with candles and no phones.')], (f) => {
    post('2025-06-20', 'The bus was late again and it rained on everyone')(f); // that day, and not about it
    post('2025-06-21', 'Best anniversary so far, we burned the cake and ate it anyway')(f);
  });
  // my note of the very day before a post of the day after, though it is older
  assert.equal(line(known, /anniversary/i), '2023: “Our anniversary. Dinner on the roof with candles and no phones.”');
  assert.deepEqual(told(opened(known, /anniversary/i)), [
    ['2025-06-20', 'my Facebook post: The bus was late again and it rained on everyone', 'my Facebook post: Best anniversary so far, we burned the cake and ate it anyway'],
    ['2023-06-20', 'my note: Our anniversary. Dinner on the roof with candles and no phones.'],
  ]);
  const ru = made([note('2021-06-20', 'Наша годовщина')], post('2024-06-20', 'Годовщина на крыше со свечами и без телефонов'));
  assert.equal(line(ru, /годовщина/i), '2024: “Годовщина на крыше со свечами и без телефонов”');
});

test('since something began: that day in my words, and the years after when I wrote about it again', () => {
  const known = made([note('2022-06-10', 'Adopted Rex the dog', 'He ate one of my shoes before dinner.')], (f) => {
    post('2022-06-12', 'Rex slept on my feet all night long')(f);
    post('2022-06-13', 'Rex learned to open the kitchen door by himself')(f); // three days later is another story
    post('2022-06-12', 'The new bakery downstairs is really very good')(f); // and this isn't about him
    post('2023-06-10', 'A year with Rex today, and I still have only one shoe')(f);
    post('2024-06-10', 'Rex and I ran ten kilometers in the rain')(f); // about him, and not about how long it has been
  });
  assert.equal(line(known, /Rex/), '“A year with Rex today, and I still have only one shoe”');
  assert.deepEqual(told(opened(known, /Rex/)), [
    ['2023-06-10', 'my Facebook post: A year with Rex today, and I still have only one shoe'],
    ['2022-06-10', 'my Facebook post: Rex slept on my feet all night long'], // the note itself is what the row says when it is opened
  ]);
  assert.equal(line(made([note('2022-06-10', 'Adopted Rex the dog', 'He ate one of my shoes before dinner.')]), /Rex/), '“He ate one of my shoes before dinner.”');
  assert.equal(line(made([note('2022-06-10', 'Adopted Rex the dog')]), /Rex/), null, 'a note of a title and nothing else');
});

test('since someone and I first wrote: what we said that day, and no small talk', () => {
  const first = (...some: string[]) => {
    const known = made([], (f) => {
      const add = (at: string, name: string) => { for (let i = 0; i < 80; i += 1) f.message(i ? addDays('2026-12-20', -(i % 40)) : at, name, i % 2 === 0); };
      add('2017-01-10', 'Ann Lee');
      add('2022-08-03', 'Ben Fox');
      f.held.set('Telegram chats', { first: '2017-01-10', last: '2026-12-20', months: new Map(), people: new Map([['Ann Lee', ['2026-12-20', 80]], ['Ben Fox', ['2026-12-20', 80]]]) });
      some.forEach((text, i) => f.said.push(['2022-08-03', 'Ben Fox', i % 2 ? '' : 'Ben Fox', text]));
    });
    return line(known, 'Five years since Ben and I first wrote to each other');
  };
  assert.equal(first('Hi! Is the blue bike still for sale?', 'Yes, come and see it'), 'Ben wrote “Hi! Is the blue bike still for sale?”');
  assert.equal(first('hey', 'Are you the one with the gray scarf from the tram?'), 'I wrote “Are you the one with the gray scarf from the tram?”');
  assert.equal(first('Привет! Это Бен, мы вчера говорили про велосипед'), 'Ben wrote “Привет! Это Бен, мы вчера говорили про велосипед”');
  for (const small of ['How are you?', 'just got home', 'ok, see you', 'Good morning!', 'Как дела?', 'Are you free tonight or tomorrow?']) assert.equal(first(small), null, small);
});

test('a job and a home whose day is not known: only what is about it, from the month it began', () => {
  const job = (...posts: [string, string][]) => line(made([], (f) => {
    f.work.set('2022-06', [['2022-06', 'Started as Designer at Harbor Books']]);
    posts.forEach(([day, text]) => post(day, text)(f));
  }), 'Five years since I started at Harbor Books');
  assert.equal(job(['2022-06-07', 'First day at the new office and I know nobody yet'], ['2022-06-20', 'The lake is finally warm enough for swimming']), '“First day at the new office and I know nobody yet”');
  assert.equal(job(['2022-07-02', 'A month at Harbor and I know everyone by name']), '“A month at Harbor and I know everyone by name”');
  assert.equal(job(['2022-06-20', 'The lake is finally warm enough for swimming']), null);
  assert.equal(job(['2022-06-07', 'Первый день на новой работе, никого ещё не знаю']), '“Первый день на новой работе, никого ещё не знаю”');
  const homes = [{ place: 'Prague', from: '2010-01', until: '2022-05-09' }, { place: 'Berlin', from: '2022-05', until: '' }] as unknown as KnownThen['homes'];
  assert.equal(line(made([], post('2022-05-14', 'Boxes up to the ceiling and one spoon for two'), { homes }), 'Five years since I moved to Berlin'), '“Boxes up to the ceiling and one spoon for two”');
  assert.equal(line(made([], post('2022-05-14', 'The tulips on the balcony are open today'), { homes }), 'Five years since I moved to Berlin'), null);
});

test('a trip: what I wrote on it, the best line first, and its photos', () => {
  const home = Array.from({ length: 300 }, (_, i) => photo(addDays('2025-01-01', i), 'Berlin')).filter(({ day }) => day < '2025-05-07' || day > '2025-05-12');
  const away = Array.from({ length: 12 }, (_, i) => photo(addDays('2025-05-07', i % 6), 'Lisbon'));
  const known = (add: (f: FileLife) => void, mine = {}) => made([], add, { photos: [...home, ...away], mine });
  const lines = (f: FileLife) => {
    post('2025-05-08', 'We got up at five to see the river without anyone')(f);
    post('2025-05-10', 'Lisbon smells of oranges and warm stone after the rain')(f);
    post('2025-05-20', 'Lisbon is still in my shoes, sand and all of it')(f); // after it
    f.calendar.set('2025-05', [['2025-05-09', 'Lisbon walking tour at ten in the morning']]);
  };
  assert.equal(line(known(lines), 'Two years since Lisbon'), '“Lisbon smells of oranges and warm stone after the rain”');
  const [trip] = opened(known(lines), 'Two years since Lisbon');
  assert.deepEqual([trip.day, trip.until, trip.photoIds.length], ['2025-05-07', '2025-05-12', 4]);
  assert.deepEqual(trip.lines.map(({ day }) => day), ['2025-05-08', '2025-05-10']);
  // in Russian, with the town in another case
  assert.equal(line(known(post('2025-05-09', 'Гуляли по Лиссабону до самой ночи')), 'Two years since Lisbon'), '“Гуляли по Лиссабону до самой ночи”');
  // nothing written: nothing said under the row, and its photos are there when it is opened
  assert.equal(line(known(() => {}), 'Two years since Lisbon'), null);
  assert.equal(opened(known(() => {}), 'Two years since Lisbon')[0].photoIds.length, 4);
});

test('a plan and a line of my calendar: the last time something like it was there', () => {
  const next = (event: string, add: (f: FileLife) => void = () => {}, notes: Note[] = [], more: Rest = {}) => {
    const known = made(notes, add, { events: [['2027-02-10', event]], ...more });
    return [line(known, event), told(opened(known, event))];
  };
  const calendar = (...events: [string, string][]) => (f: FileLife) => events.forEach(([day, text]) => f.calendar.set(day.slice(0, 7), [...(f.calendar.get(day.slice(0, 7)) ?? []), [day, text]]));
  // the newest one, and only its day when I wrote nothing about it
  assert.deepEqual(next('Dentist', calendar(['2025-02-03', 'Dentist'], ['2025-10-03', 'Dentist, Dr. Weiss'])), ['Last time: Oct 3, 2025', [['2025-10-03', 'my calendar: Dentist, Dr. Weiss']]]);
  // with a line of that day about it
  assert.deepEqual(next('Pottery fair', (f) => { calendar(['2026-02-11', 'Pottery fair'])(f); post('2026-02-11', 'Sold four bowls at the pottery fair and bought six')(f); }), [
    'Last time, Feb 11, 2026: “Sold four bowls at the pottery fair and bought six”', [['2026-02-11', 'my Facebook post: Sold four bowls at the pottery fair and bought six']],
  ]);
  // words as general as these are never the same thing again, and one word of several isn't either
  for (const event of ['Meeting', 'Call', 'Dinner with friends', 'Встреча', 'День рождения']) assert.deepEqual(next(event, calendar(['2026-02-11', event])), [null, []], event);
  assert.deepEqual(next('Dentist for Rex', calendar(['2026-02-11', 'Dinner for Rex and Sam'])), [null, []]);
  assert.deepEqual(next('Yoga', calendar(['2027-02-01', 'Yoga'])), [null, []], 'one still to come');
  // «Стоматолог» in Russian
  assert.deepEqual(next('Стоматолог', calendar(['2025-10-03', 'Стоматолог']))[0], 'Last time: Oct 3, 2025');
  // a place: my last trip there, whatever the line is called and in whatever alphabet
  const home = Array.from({ length: 300 }, (_, i) => photo(addDays('2025-01-01', i), 'Berlin')).filter(({ day }) => day < '2025-05-07' || day > '2025-05-12');
  const shots = { photos: [...home, ...Array.from({ length: 12 }, (_, i) => photo(addDays('2025-05-07', i % 6), 'Kraków'))] };
  for (const event of ['Flight to Kraków', 'Krakow with Leo', 'Поездка в Краков', 'Едем в Польшу']) assert.equal(next(event, () => {}, [], shots)[0], `Last time in ${event.includes('Польшу') ? 'Poland' : 'Kraków'}: May 7–12, 2025`, event);
  assert.equal(next('Flight to Kraków', post('2025-05-09', 'He showed me the street he grew up on'), [], shots)[0], 'Last time in Kraków, May 2025: “He showed me the street he grew up on”');
  // a plan of mine, the same way
  const plan = made([note('2027-02-10', 'Pottery fair'), note('2026-02-11', 'Pottery fair', 'Sold four bowls and bought six.')]);
  assert.equal(line(plan, 'Pottery fair'), 'Last time, Feb 11, 2026: “Pottery fair. Sold four bowls and bought six.”');
});

test('nothing hard, no time in care, nobody who has died or whom I keep out, and nothing that is over', () => {
  const mom = (text: string, mine = {}, more: Note[] = []) => {
    const known = made(more, (f) => { chat('Mom', '2026-05-09')(f); post('2025-05-09', text)(f); }, { mine });
    return [line(known, "Mom's birthday"), told(opened(known, "Mom's birthday"))];
  };
  const good = "Mom's birthday, all of us in the garden until midnight";
  assert.equal(mom(good)[0], `2025: “${good}”`);
  // hard words, in English and Russian
  for (const hard of ["Mom's birthday in the hospital, she was very brave", "Mom's birthday and we argued the whole evening until I cried", 'День рождения мамы встретили в больнице, она держалась', "Mom's birthday, the first one since the funeral"]) assert.deepEqual(mom(hard), [null, []], hard);
  // a time I handle with care: the month, or the whole year
  for (const time of ['2025-05', '2025']) assert.deepEqual(mom(good, { [mineKey.care(time)]: 'yes' }), [null, []], time);
  assert.equal(mom(good, { [mineKey.care('2025-04')]: 'yes' })[0], `2025: “${good}”`);
  // a line that names someone who has died, or whom I keep out of Today
  const withSam = "Mom's birthday, and Sam danced with her until midnight";
  assert.equal(mom(withSam)[0], `2025: “${withSam}”`);
  const sam = (mine = {}, notes: Note[] = []) => {
    const known = made(notes, (f) => { chat('Mom', '2026-05-09')(f); chat('Sam Reed', '2026-11-02')(f); post('2025-05-09', withSam)(f); }, { mine });
    return [line(known, "Mom's birthday"), told(opened(known, "Mom's birthday"))];
  };
  assert.equal(sam()[0], `2025: “${withSam}”`);
  for (const key of [mineKey.personGone('Sam Reed'), mineKey.personQuiet('Sam Reed')]) assert.deepEqual(sam({ [key]: 'yes' }), [null, []], key);
  // by my own words, also when I marked nothing
  assert.deepEqual(mom("Mom's birthday, and Rex the dog ate half of the cake", {}, [note('2026-01-10', 'Rex died')]), [null, []]);
  assert.equal(mom("Mom's birthday, and Rex the dog ate half of the cake")[0], "2025: “Mom's birthday, and Rex the dog ate half of the cake”");
  // a trip and a job in a time in care aren't on the page at all, and a calendar line doesn't go back to one
  const known = made([], (f) => f.calendar.set('2025-10', [['2025-10-03', 'Dentist']]), { events: [['2027-02-10', 'Dentist']], mine: { [mineKey.care('2025-10')]: 'yes' } });
  assert.deepEqual([line(known, 'Dentist'), opened(known, 'Dentist')], [null, []]);
});

test('a link, tags and the same thing twice say nothing more', () => {
  const lines = (...posts: string[]) => told(opened(made([], (f) => { chat('Mom', '2026-05-09')(f); posts.forEach((text) => post('2025-05-09', text)(f)); }), "Mom's birthday")).flat().slice(1);
  assert.deepEqual(lines('https://example.com/a/b?c=1', 'www.example.com/video'), []);
  assert.deepEqual(lines('Dancing with Mom on her birthday https://example.com/v/1 #mom #birthday'), ['my Facebook post: Dancing with Mom on her birthday']);
  assert.deepEqual(lines('Dancing with Mom on her birthday', 'Dancing with Mom on her birthday!!', 'Dancing with mom on her birthday, and later the rain came'), ['my Facebook post: Dancing with mom on her birthday, and later the rain came']);
  // nor in two years: a line I write every year is told once, the last time I wrote it
  const often = made([], (f) => { chat('Mom', '2026-05-09')(f); ['2023', '2024', '2025'].forEach((year) => post(`${year}-05-09`, 'To the best mom in the world, with all my love')(f)); });
  assert.deepEqual(told(opened(often, "Mom's birthday")), [['2025-05-09', 'my Facebook post: To the best mom in the world, with all my love']]);
  // nor under two rows of a page: the day we met and her birthday have the same line
  const both = made([note('2021-03-13', 'Met Leo', "At Anna's birthday party on the roof.")], chat('Anna Berg', '2026-03-13'));
  const rows = new Map(page(both) as [string, string | null][]);
  assert.deepEqual([rows.get("Anna's birthday"), rows.get('Six years since I met Leo')], [null, "“At Anna's birthday party on the roof.”"]);
});

test('a long line: whole sentences that fit, or a cut at a word, and all of it for a screen reader', () => {
  const mom = (text: string) => memoryOf(made([], (f) => { chat('Mom', '2026-05-09')(f); post('2025-05-09', text)(f); }), dateOf(made([], chat('Mom', '2026-05-09')), "Mom's birthday"))!;
  const sentences = "Mom's birthday in the garden. We ate at one long table. Then the neighbors came with a cello, two dogs and a cake as big as a wheel.";
  assert.deepEqual([mom(sentences).short, mom(sentences).whole], ["2025: “Mom's birthday in the garden. We ate at one long table.”", `2025: “${sentences}”`]);
  const one = "Mom's birthday in the garden with one long table and the neighbors who came with a cello and two dogs and a cake as big as a wheel";
  const { short, whole } = mom(one);
  assert.equal(whole, `2025: “${one}”`);
  assert.ok(short.length <= 90 && short.endsWith('…”'), short);
  assert.ok(one.startsWith(short.slice(7, -2)) && one[short.length - 9] === ' ', `cut at a word: ${short}`);
  const ru = mom('День рождения мамы в саду за одним длинным столом, и соседи пришли с виолончелью, двумя собаками и тортом размером с колесо');
  assert.ok(ru.short.length <= 90 && ru.short.endsWith('…”') && ru.whole.endsWith('колесо”'), ru.short);
});

test('a life with nothing in it, and one with dates and no words: nothing is said', () => {
  const bare = made([note('2022-03-14', 'Met Sam')], chat('Mom', '2026-05-09'));
  assert.deepEqual(page(bare).map(([, memory]) => memory), page(bare).map(() => null));
  assert.ok(page(bare).length >= 2);
  for (const date of datesOf(bare)) assert.deepEqual(timesBefore(bare, date), [], date.text);
  const nothing = made([]);
  assert.deepEqual(memories(nothing, datesOf(nothing), null, ['2027-01', '2027-02']), { top: null, rows: new Map(), months: new Map() });
});

test('February 29 has its other years on the 28th', () => {
  const known = made([], (f) => { chat('Mom', '2024-02-29')(f); post('2023-02-28', "Mom's birthday, a day that isn't there this year")(f); });
  assert.equal(line(known, "Mom's birthday"), "2023: “Mom's birthday, a day that isn't there this year”");
});

/** The lines of the months that have no date, as the page tells them: the day, and the words. */
const months = (known: KnownThen, year = '2027') => {
  const dates = sureDates(known, `${year}-01-01`, `${year}-12-31`);
  const empty = allMonths(dates, year, TODAY).flatMap(({ month, dates: some }) => (month && !some.length ? [month] : []));
  return [...memories(known, dates, null, empty).months].map(([month, one]) => [month, one.day, one.short]);
};
/** What stands in February of the next year. */
const february = (add: (f: FileLife) => void, more: Rest = {}, notes: Note[] = []) => {
  const [first, ...rest] = months(made(notes, add, more)).filter(([month]) => month === '2027-02');
  assert.equal(rest.length, 0);
  return first ? `${first[1]} ${first[2]}` : null;
};
const posts = (...some: [string, string][]) => (f: FileLife) => some.forEach(([day, text]) => post(day, text)(f));

test('a month with no date has a line of mine from the same month of an earlier year', () => {
  assert.deepEqual(months(irene), [
    ['2027-01', '2021-01-15', '“First real client feedback: "we love it, change everything". Welcome to design.”'],
    // nothing worth saying was ever there in February
    ['2027-08', '2021-08-16', '“Lisbon, you have my heart.”'],
    ['2027-11', '2025-11-17', "“My first bowl that didn't crack”"],
    ['2027-12', '2025-12-24', '“Nine people, one small kitchen, one very interested cat.”'],
  ]);
  // with the photo of that day, when there is one
  const dates = datesOf(irene);
  const august = memories(irene, dates, null, ['2027-08']).months.get('2027-08');
  assert.equal(photos.find(({ id }) => id === august?.photoId)?.day, '2021-08-16');
  // nothing is said twice on the page, whatever is asked for
  const all = memories(irene, dates, countdown(dates, TODAY)!.date, allMonths(dates, '2027', TODAY).map(({ month }) => month!));
  const said = [all.top!, ...all.rows.values(), ...all.months.values()].map(({ whole }) => whole);
  assert.ok(all.months.size > 9 && new Set(said).size === said.length, said.join('\n'));
  assert.ok([...all.months].every(([month, { day }]) => day.slice(5, 7) === month.slice(5) && day < TODAY));
});

test('a month: the best line and not the first or the newest one, and my own sentence before a chat or a place', () => {
  assert.equal(february(posts(['2026-02-20', 'Snow again'], ['2023-02-11', 'We skated on the canal until the lamps came on.'], ['2021-02-02', 'The bus was late and the coffee was cold today'])), '2023-02-11 “We skated on the canal until the lamps came on.”');
  // two as good: the newer one
  assert.equal(february(posts(['2022-02-11', 'We skated on the canal until the lamps came on.'], ['2025-02-08', 'We walked along the river until the lamps came on.'])), '2025-02-08 “We walked along the river until the lamps came on.”');
  const warm = (f: FileLife) => { chat('Anna Berg', '2026-03-13')(f); f.replies.push(['2024-02-10', 'Anna Berg', 'I am so proud of you, you did it all by yourself', 'Thank you, I still shake']); };
  // four years ago: a trip that has no date of its own in the next year
  const home = Array.from({ length: 300 }, (_, i) => photo(addDays('2023-01-01', i), 'Berlin')).filter(({ day }) => day < '2023-02-20' || day > '2023-02-23');
  const away = { photos: [...home, ...['2023-02-20', '2023-02-21', '2023-02-21', '2023-02-21', '2023-02-22', '2023-02-23'].map((day) => photo(day, 'Lisbon'))] };
  assert.equal(february((f) => { warm(f); posts(['2020-02-11', 'We skated on the canal until the lamps came on.'])(f); }, away), '2020-02-11 “We skated on the canal until the lamps came on.”');
  assert.equal(february(warm, away), '2024-02-10 Anna wrote “I am so proud of you, you did it all by yourself”');
  assert.equal(february(() => {}, away), '2023-02-21 In Lisbon, 3 photos');
  // photos at home, a day or two of them away, and photos with no place say nothing
  assert.equal(february(() => {}, { photos: Array.from({ length: 300 }, (_, i) => photo(addDays('2024-01-01', i % 60), 'Berlin')) }), null);
  assert.equal(february(() => {}, { photos: [...home, photo('2023-02-21', 'Lisbon')] }), null);
  assert.equal(february(() => {}, { photos: Array.from({ length: 9 }, () => ({ ...photo('2024-02-21', ''), lat: null, lon: null, place: null })) }), null);
  // what is written every evening is no memory of a month
  for (const text of ['Good night, my dear, sleep well and dream of the sea', 'Happy birthday, my love! You make every day better.', 'С днём рождения, любимая, обнимаю тебя крепко']) assert.equal(february((f) => { chat('Anna Berg', '2026-03-13')(f); f.replies.push(['2024-02-10', 'Anna Berg', text, 'Thank you!']); }), null, text);
  // my own line about a day, and a line in Russian
  assert.equal(february(() => {}, { mine: { [mineKey.day('2025-02-14')]: 'We burned the pancakes and laughed until noon.' } }), '2025-02-14 “We burned the pancakes and laughed until noon.”');
  assert.equal(february(posts(['2022-02-14', 'Мы катались на коньках, пока не стемнело.'])), '2022-02-14 “Мы катались на коньках, пока не стемнело.”');
});

test('a month: no list, no link, no reply, nobody else\'s words, nothing hard and no time in care', () => {
  for (const text of ['https://example.com/a/very/long/link', '@sam have you seen where we parked the car today?', 'Be yourself; everyone else is already taken. — Oscar Wilde', 'Snow again', 'Buy milk, eggs, flour and a new lamp for the hall', 'Купить молоко, яйца и новую лампу', '12:30 4.50 18.20 7.75 total 42.95',
    'milk and eggs for the week\nflour and sugar\na lamp for the hall\nstamps', 'We spent the whole day at the hospital with Dad', 'Grandpa died this morning and I can hardly breathe']) assert.equal(february(posts(['2024-02-10', text])), null, text);
  const good: [string, string] = ['2024-02-10', 'We skated on the canal until the lamps came on.'];
  for (const time of ['2024-02', '2024']) assert.equal(february(posts(good), { mine: { [mineKey.care(time)]: 'yes' } }), null, time);
  // who has died or is kept out of Today: neither their words nor mine about them
  const withSam = (f: FileLife) => { chat('Sam Reed', '2026-11-02')(f); posts(['2024-02-10', 'Sam and I skated on the canal until the lamps came on.'])(f); f.replies.push(['2023-02-10', 'Sam Reed', 'I am so proud of you, you did it all by yourself', 'Thank you, I still shake']); };
  assert.equal(february(withSam), '2024-02-10 “Sam and I skated on the canal until the lamps came on.”');
  for (const key of [mineKey.personGone('Sam Reed'), mineKey.personQuiet('Sam Reed')]) assert.equal(february(withSam, { mine: { [key]: 'yes' } }), null, key);
  // what is over by another line of mine
  assert.equal(february(posts(['2024-02-10', 'Rex the dog ate my left shoe and slept on the right one.'])), '2024-02-10 “Rex the dog ate my left shoe and slept on the right one.”');
  assert.equal(february(posts(['2024-02-10', 'Rex the dog ate my left shoe and slept on the right one.']), {}, [note('2025-06-10', 'Rex died')]), null);
  // a note of a month has no day to open, and my calendar is no line of mine
  assert.equal(february((f) => f.calendar.set('2024-02', [['2024-02-10', 'Skating on the canal with everyone from work']]), {}, [note('2024-02', 'We skated on the canal until the lamps came on')]), null);
  // the lines of a page are from all my years, when they are as good: not twelve from the last one
  const every = (year: number) => Array.from({ length: 12 }, (_, i): [string, string] => [`${year}-${String(i + 1).padStart(2, '0')}-10`, `We walked along the river in ${year} and month ${i + 1} was kind to us.`]);
  const years = months(made([], posts(...[2020, 2021, 2022, 2023].flatMap(every)))).map(([, day]) => String(day).slice(0, 4));
  assert.deepEqual([years.length, new Set(years).size, Math.max(...['2020', '2021', '2022', '2023'].map((year) => years.filter((one) => one === year).length))], [12, 4, 3]);
  // cut at a sentence or a word on the page, whole for a screen reader
  const long = 'We skated on the canal until the lamps came on. Then we found the only open bakery in town and ate everything they had left.';
  const [one] = [...memories(made([], posts(['2024-02-10', long])), [], null, ['2027-02']).months.values()];
  assert.deepEqual([one.short, one.whole], ['“We skated on the canal until the lamps came on.”', `“${long}”`]);
});
