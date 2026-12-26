// Places that keep coming up (src/core/wanted.ts): in two of three months, not where I live or was, and how often I went, counted
// over my own past.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { sureDates } from '../src/core/coming.ts';
import { buildLife, type Note, type PhotoRecord } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { beenThere, cameWords, decided, lines, monthAfter, othersWords, planMonths, findPlaces, planNote, sampleSearches, wantedLine, wantedPlaces, wentThere as wentSlowly, wentWords, type Looked } from '../src/core/wanted.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const TODAY = '2027-01-08';

/** Photos every few days in a town, so that it is a home or a trip. */
let n = 0;
const photos = (place: string, ...days: string[]): PhotoRecord[] => {
  const [lat, lon] = towns.where(place) as [number, number];
  return days.flatMap((day) => [0, 1, 2].map((): PhotoRecord => ({ id: `p${(n += 1)}`, day, lat, lon, place }) as PhotoRecord));
};
const monthly = (from: string, count: number) => Array.from({ length: count }, (_, i) => [3, 9, 15, 21, 26].map((d) => `${monthAfter(from, i)}-${String(d).padStart(2, '0')}`)).flat();

function made({ searches = [], posts = [], pictures = [], notes = [], mine = {}, people = [] }: { searches?: [string, string][]; posts?: [string, string][]; pictures?: PhotoRecord[]; notes?: Note[]; mine?: Mine; people?: string[] }): Looked {
  const files = new FileLife();
  for (const [month, query] of searches) files.searches.set(month, (files.searches.get(month) ?? new Map()).set(query, 1));
  for (const [day, text] of posts) files.posts.set(day.slice(0, 7), [...(files.posts.get(day.slice(0, 7)) ?? []), [day, 'Instagram', text]]);
  for (const name of people) for (let i = 0; i < 40; i += 1) files.message(i ? '2026-12-05' : '2020-01-05', name, i % 2 === 0);
  return { life: buildLife(pictures, notes, [], towns, files), towns, mine, today: TODAY };
}
/** All of a work that stops now and then. */
function whole<T>(work: Generator<void, T>): T {
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}
const wentThere = (at: Looked) => whole(wentSlowly(at));
const names = (at: Looked) => wantedPlaces(at).map(({ name }) => name);

test('a place that came up in two of the last three months, and not one I looked up once', () => {
  const at = made({ searches: [['2026-11', 'flights to lisbon'], ['2026-12', 'lisbon in may'], ['2027-01', 'flights to oslo'], ['2026-09', 'tallinn'], ['2026-08', 'tallinn hotel']] });
  assert.deepEqual(names(at), ['Lisbon']);
  const [lisbon] = wantedPlaces(at);
  assert.equal(cameWords(lisbon), 'It came up in November and December.');
  assert.deepEqual(lines(lisbon, TODAY), [{ text: 'lisbon in may', when: 'I looked it up in December' }, { text: 'flights to lisbon', when: 'I looked it up in November' }]);
});

test('my posts count too, with their day; not one I wrote when I was there', () => {
  const at = made({ searches: [['2026-12', 'lisbon']], posts: [['2026-11-03', 'Dreaming of Lisbon again']] });
  assert.deepEqual(names(at), ['Lisbon']);
  assert.equal(lines(wantedPlaces(at)[0], TODAY)[1].when, 'I wrote it on November 3');
});

test('not where I live, nor the next town over, nor where I was in these months', () => {
  const home = photos('Berlin', ...monthly('2025-01', 24));
  const searches: [string, string][] = ['2026-11', '2026-12'].flatMap((month): [string, string][] => [[month, 'weather berlin'], [month, 'potsdam weather'], [month, 'lisbon weather'], [month, 'krakow weather']]);
  assert.deepEqual(names(made({ searches, pictures: home })), ['Kraków', 'Lisbon']);
  const trip = photos('Lisbon', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13');
  assert.deepEqual(names(made({ searches, pictures: [...home.filter(({ day }) => !(day as string).startsWith('2026-11-1')), ...trip] })), ['Kraków']);
});

test('never by a word, a name, or somebody of mine', () => {
  const twice = (query: string): [string, string][] => [['2026-11', query], ['2026-12', `${query} `]];
  for (const query of ['nice hotel', 'reading list', 'paris hilton', 'how to split rent fairly', 'florence and the machine', 'new york times', 'best date ideas']) assert.deepEqual(names(made({ searches: twice(query) })), [], query);
  assert.deepEqual(names(made({ searches: twice('trip to paris') })), ['Paris']);
  assert.deepEqual(names(made({ searches: twice('trip to paris'), people: ['Paris Lane'] })), []);
});

test('nothing about a funeral, a clinic, a lawyer, or someone who has died or whom I keep out', () => {
  const twice = (query: string): [string, string][] => [['2026-11', query], ['2026-12', `${query} `]];
  for (const query of ['flights to krakow for the funeral', 'cancer clinic in vienna', 'divorce lawyer in warsaw', 'shelter in vienna']) assert.deepEqual(names(made({ searches: twice(query) })), [], query);
  for (const mark of [mineKey.personGone('Viktor Novak'), mineKey.personQuiet('Viktor Novak')]) {
    assert.deepEqual(names(made({ searches: twice('flights to krakow with viktor'), people: ['Viktor Novak'], mine: { [mark]: 'yes' } })), [], mark);
  }
});

test('a month or a trip I handle with care is left out of the list, the count and what it says of a place', () => {
  const searches: [string, string][] = [['2026-11', 'lisbon'], ['2026-12', 'lisbon']];
  assert.deepEqual(names(made({ searches, mine: { [mineKey.care('2026-12')]: 'yes' } })), []);
  const pictures = [...photos('Berlin', ...monthly('2025-01', 24).filter((day) => !day.startsWith('2025-06'))), ...photos('Lisbon', '2025-06-10', '2025-06-11', '2025-06-12')];
  assert.equal(beenThere(made({ pictures }), 'Lisbon'), 'I’ve been there once, in June 2025.');
  assert.equal(beenThere(made({ pictures, mine: { [mineKey.care('2025-06')]: 'yes' } }), 'Lisbon'), null, 'it does not say that I was never there');
  assert.equal(beenThere(made({ pictures }), 'Oslo'), 'Nothing here says I’ve been there.');
  assert.match(beenThere(made({ pictures }), 'Berlin') ?? '', /^I lived there/);
});

test('searches that end long ago are not now', () => {
  assert.deepEqual(names(made({ searches: [['2025-11', 'lisbon'], ['2025-12', 'lisbon']] })), []);
  assert.deepEqual(names(made({ searches: [['2026-08', 'lisbon'], ['2026-09', 'lisbon']] })), ['Lisbon'], 'a copy a few months old still tells');
  assert.deepEqual(names(made({})), []);
});

test('I went there: by the first of every month, half a year on, and the last half year left out', () => {
  // Lisbon three months in a row each spring, and a trip there each July; Oslo looked up once each fall, and never seen
  const searches: [string, string][] = [];
  const trips: PhotoRecord[] = [];
  for (const year of ['2021', '2022', '2023', '2024', '2025', '2026']) {
    for (const month of ['03', '04', '05']) searches.push([`${year}-${month}`, 'flights to lisbon']);
    searches.push([`${year}-10`, 'flights to oslo']);
    trips.push(...photos('Lisbon', `${year}-07-04`, `${year}-07-05`, `${year}-07-06`));
  }
  const at = made({ searches, pictures: [...photos('Berlin', ...monthly('2021-01', 72).filter((day) => !/-07-0/.test(day))), ...trips] });
  const count = wentThere(at);
  // on the first of May, June and July it was on the list, each time with a trip to come. Six years, all of them over, without the
  // first May, which had not three months before it
  assert.deepEqual(count?.top, { yes: 17, all: 17 });
  assert.ok(count?.others && count.others.yes / count.others.all < 0.5);
  // never gone, or no more often than elsewhere: it says nothing
  assert.equal(wentThere(made({ searches, pictures: photos('Berlin', ...monthly('2021-01', 72)) })), null);
  assert.equal(wentThere(made({ searches })), null, 'without places in my photos nothing says where I went');
  assert.equal(wentThere(made({ searches: searches.slice(0, 4), pictures: [...photos('Berlin', ...monthly('2021-01', 12)), ...trips.slice(0, 9)] })), null, 'too few');
  assert.equal(othersWords({ others: { yes: 0, all: 20 } }), 'Any other place I looked up: not once.');
});

test('a plan is a note of mine that My 2027 shows, and it ends with the note or its month', () => {
  const note = planNote('Lisbon', '2027-05');
  const mine = { [mineKey.part('place', 'Lisbon', 'plan')]: '2027-05' };
  assert.deepEqual(decided(mine, [note], 'Lisbon', TODAY), { kind: 'plan', month: '2027-05' });
  assert.deepEqual(decided(mine, [{ ...note, date: '2027-06-14' }], 'Lisbon', TODAY), { kind: 'plan', month: '2027-06' }, 'I changed its day in the note');
  assert.equal(decided(mine, [], 'Lisbon', TODAY), null, 'I deleted the note');
  assert.equal(decided(mine, [note], 'Lisbon', '2027-06-01'), null);
  assert.deepEqual(decided({ [mineKey.part('place', 'Lisbon', 'dream')]: TODAY }, [], 'Lisbon', TODAY), { kind: 'dream' });
  const files = new FileLife();
  const life = buildLife([], [note], [], towns, files);
  assert.ok(sureDates({ life, files, mine: {}, today: TODAY }, '2027-01-01', '2027-12-31').some(({ plan, text }) => plan && text.includes('A trip to Lisbon')));
  assert.deepEqual([planMonths('2026-12-25')[0].title, planMonths('2026-12-25')[1].title, planMonths('2026-12-25').length], ['December', 'January 2027', 12]);
});

test('the line on Me names what I have not decided about', () => {
  const at = made({ searches: ['2026-11', '2026-12'].flatMap((month): [string, string][] => [[month, 'lisbon'], [month, 'tallinn'], [month, 'kyoto']]) });
  assert.equal(wantedLine(wantedPlaces(at), () => null), 'Kyoto, Lisbon, Tallinn');
  assert.equal(wantedLine(wantedPlaces(at), (name) => (name === 'Kyoto' ? { kind: 'dream' } : null)), 'Lisbon, Tallinn');
  assert.equal(wantedLine(wantedPlaces(at), () => ({ kind: 'dream' })), 'My daydreams: Kyoto, Lisbon, Tallinn');
  assert.equal(wantedLine(wantedPlaces(at), () => ({ kind: 'out' })), null);
});

test("Irene's: three places, one she knows, and a count of her past", () => {
  const { photos: hers, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
  const life = buildLife(hers, [], [], towns, files);
  for (const today of ['2026-12-25', '2027-01-01', '2027-08-15']) {
    const at: Looked = { life, towns, mine: {}, today, more: sampleSearches(today) };
    assert.deepEqual(names(at), ['Lisbon', 'Kyoto', 'Tallinn'], today);
    assert.equal(beenThere(at, 'Lisbon'), 'I’ve been there twice, in August 2021 and July 2022.');
    assert.equal(beenThere(at, 'Tallinn'), 'Nothing here says I’ve been there.');
    const count = wentThere(at); // the introduction (src/ui/intro.tsx) has this count too
    assert.ok(count, today);
    assert.match(wentWords(count), /about four times in five/, wentWords(count));
    assert.match(othersWords(count) ?? '', /one time in/);
  }
});

test('forty-five thousand searches over fifteen years, once', () => {
  const words = ['flights to lisbon', 'how to split rent fairly', 'best pasta recipe', 'why does my cat stare', 'nice shoes', 'oslo weather', 'python list comprehension', 'hotel in krakow'];
  const files = new FileLife();
  for (let i = 0; i < 45_000; i += 1) {
    const month = monthAfter('2012-01', i % 180);
    files.searches.set(month, (files.searches.get(month) ?? new Map()).set(`${words[i % words.length]} ${i}`, 1));
  }
  const at: Looked = { life: buildLife(photos('Berlin', ...monthly('2012-01', 180)), [], [], towns, files), towns, mine: {}, today: TODAY };
  wantedPlaces(at);
  const start = performance.now();
  wentThere(at);
  const took = performance.now() - start;
  assert.ok(took < 6000, `${took} ms`);
  const again = performance.now();
  wentThere(at);
  assert.ok(performance.now() - again < took, 'my searches are read once');
});

test('the places and the count are worked out a month at a time, so that the page can show first', () => {
  const at = made({ searches: monthly('2021-01', 72).filter((_, i) => i % 5 === 0).map((day, i): [string, string] => [day.slice(0, 7), `lisbon ${i}`]), pictures: photos('Berlin', ...monthly('2021-01', 72)) });
  let stops = 0;
  const work = wentSlowly(at);
  while (!work.next().done) stops += 1;
  assert.ok(stops > 55, `${stops} stops`);
  assert.deepEqual(whole(findPlaces(at)), wantedPlaces(at));
});
