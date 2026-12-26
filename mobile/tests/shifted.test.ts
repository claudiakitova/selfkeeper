// What changed while I wasn't looking (core/shifted.ts): the rule for a slow change, tried on made-up lives where nothing changed and
// on ones where something did; the language of a search (core/tongues.ts); and what may be shown of it (core/onscreen.ts). All made up.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import type { Life } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { forAnyone, isPrivate } from '../src/core/onscreen.ts';
import type { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { goesUntil, inShort, MOST, noteOf, oneFrom, shifts, slow, type Monthly } from '../src/core/shifted.ts';
import { everyday, tongueOf } from '../src/core/tongues.ts';

const TODAY = '2026-12-10';
type Files = Pick<FileLife, 'searches' | 'asked' | 'music' | 'held'>;
const nobody = { people: [] } as unknown as Life;
const known = (...names: string[]) => ({ people: names.map((name) => ({ name, group: false })) }) as unknown as Life;

/** The same chances every time: a made-up life must not differ from one run to the next. */
function chance(seed: number) {
  let at = seed;
  return () => {
    at = (at + 0x6d2b79f5) | 0;
    let t = Math.imul(at ^ (at >>> 15), 1 | at);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const monthsOf = (from: string, until: string) => {
  const out: string[] = [];
  for (let [y, m] = from.split('-').map(Number); `${y}-${String(m).padStart(2, '0')}` <= until; m === 12 ? ((y += 1), (m = 1)) : (m += 1)) out.push(`${y}-${String(m).padStart(2, '0')}`);
  return out;
};
const TOWNS = ['ulm', 'bonn', 'ghent', 'turku', 'porto', 'graz', 'lyon', 'split', 'cork', 'tartu'];
const EN = ['train timetable', 'weather in', 'best museums in', 'how to repair a bike in', 'garden shop in', 'where to buy a lamp in'];
const DE = ['zug nach', 'wetter morgen', 'fahrrad kaufen', 'öffnungszeiten museum', 'wanderung bei', 'rezepte aus'];

type Made = { from?: string; until?: string; german?: (month: string, i: number) => number; chats?: (month: string, i: number) => number; fresh?: (month: string, i: number) => number; a?: number };
/** A life that searches, asks an AI and plays music, with shares I choose for every month, and moods of its own: a month or two on one subject. */
function made(seed: number, { from = '2020-01', until = '2026-11', german, chats, fresh, a = 60 }: Made): Files {
  const next = chance(seed);
  const files: Files = { searches: new Map(), asked: new Map(), music: new Map(), held: new Map() };
  let mood = 0;
  const played: string[] = [];
  monthsOf(from, until).forEach((month, i) => {
    mood = 0.6 * mood + 0.16 * (next() - 0.5); // months in a row are alike
    const much = Math.round(a * (0.5 + next()));
    const queries = new Map<string, number>();
    for (let k = 0; k < much; k++) {
      const list = next() < (german?.(month, i) ?? 0) + (german ? mood : 0) ? DE : EN;
      queries.set(`${list[Math.floor(next() * list.length)]} ${TOWNS[Math.floor(next() * TOWNS.length)]} ${TOWNS[Math.floor(next() * TOWNS.length)]}`, 1);
    }
    files.searches.set(month, queries);
    const share = chats?.(month, i) ?? 0;
    const n = Math.round((share + (share ? mood : 0)) * much);
    if (n > 0) files.asked.set(month, Array.from({ length: n }, (_, k): [string, string] => [`${month}-${String((k % 27) + 1).padStart(2, '0')}`, 'Herb garden on a balcony']));
    if (fresh) {
      const heard = new Map<string, number>();
      const part = Math.max(0, fresh(month, i) + mood);
      for (let k = 0; k < 40; k++) {
        const isNew = next() < part || played.length < 30;
        const artist = isNew ? `Band ${played.length}` : played[Math.floor(next() * 30)];
        if (isNew) played.push(artist);
        heard.set(artist, (heard.get(artist) ?? 0) + 10 + next() * 20);
      }
      files.music.set(month, heard);
    }
  });
  return files;
}

test('a life where nothing changed has nothing here', () => {
  let found = 0;
  const lives = 300;
  for (let seed = 1; seed <= lives; seed++) {
    const next = chance(seed * 7919);
    const [g, c, f] = [0.1 + 0.8 * next(), 0.05 + 0.6 * next(), 0.1 + 0.5 * next()];
    const from = `${2017 + Math.floor(next() * 7)}-0${1 + Math.floor(next() * 9)}`;
    found += shifts(made(seed, { from, german: () => g, chats: () => c, fresh: () => f, a: 15 + 120 * next() }), {}, TODAY).length;
  }
  // three things looked at in each: 900 chances to be wrong
  assert.ok(found <= 4, `${found} changes in ${lives} lives without one`);
});

test('a life where something changed says so, with its years', () => {
  let found = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const all = shifts(made(seed, { from: '2021-06', german: (_, i) => Math.min(0.85, 0.05 + i * 0.015) }), {}, TODAY);
    if (all.some(({ id }) => id === 'searches:de')) found += 1;
  }
  assert.ok(found >= 95, `found in ${found} of 100`);
  const [one] = shifts(made(5, { from: '2021-01', german: (month) => ({ 2021: 0.1, 2022: 0.12, 2023: 0.3, 2024: 0.5, 2025: 0.7, 2026: 0.85 })[month.slice(0, 4)]! }), {}, TODAY);
  assert.equal(one.title, 'I look things up in German now');
  assert.equal(one.measure, 'Searches in German, out of a hundred');
  assert.deepEqual(one.bars.map(({ year }) => year), ['2021', '2022', '2023', '2024', '2025', '2026']);
  assert.ok(one.bars[0].n < 25 && one.bars[5].n > 70 && one.bars[5].n <= 100);
  assert.equal(one.over('2026'), 'One from 2026, in German:');
});

test('less than half is "more than I used to", and only the language that rose is told', () => {
  const [one, ...others] = shifts(made(3, { from: '2021-01', german: (month) => (month < '2024' ? 0.03 : 0.33) }), {}, TODAY);
  assert.equal(one.title, 'I look more up in German than I used to');
  assert.deepEqual(others, []); // not "less in English"
});

test('a search read wrong now and then is not a language I left', () => {
  const files: Files = { searches: new Map(), asked: new Map(), music: new Map(), held: new Map() };
  const odd = ['fark', 'flori', 'kopen', 'hylla', 'puut', 'hegyek', 'szlak', 'vlak', 'fiori', 'ruta'];
  for (const month of monthsOf('2021-01', '2026-11')) files.searches.set(month, new Map(Array.from({ length: 20 }, (_, k): [string, number] => [k < (month < '2024' ? 6 : 1) ? `${odd[(k + Number(month.slice(5))) % 10]} ${k}` : `train to ${TOWNS[k % 10]} ${k}`, 1])));
  assert.deepEqual(shifts(files, {}, TODAY), []);
});

test('AI chats beside searches: more of them is told, fewer isn’t', () => {
  const more = shifts(made(8, { from: '2019-01', chats: (month) => (month < '2023' ? 0 : month < '2024' ? 0.05 : month < '2025' ? 0.3 : 0.6) }), {}, TODAY);
  assert.deepEqual(more.map(({ id, title }) => [id, title]), [['asked', 'I start more AI chats than I used to']]);
  assert.deepEqual(more[0].bars.map(({ year }) => year), ['2023', '2024', '2025', '2026']); // from the first year with one
  const most = shifts(made(8, { from: '2019-01', chats: (month) => (month < '2023' ? 0 : month < '2024' ? 0.3 : 3) }), {}, TODAY);
  assert.equal(most[0].title, 'I start more AI chats than I search');
  assert.deepEqual(shifts(made(8, { chats: (month) => (month < '2024' ? 2 : 0.1) }), {}, TODAY), []);
});

test('longer searches, and music I already know', () => {
  const files = made(4, { from: '2021-01' });
  for (const [month, queries] of files.searches) if (month < '2024') files.searches.set(month, new Map([...queries].map(([query], i) => [i % 9 ? query.split(' ').slice(-2).join(' ') : query, 1])));
  // two towns by two: as many as a month needs
  for (const [month, queries] of files.searches) for (let k = 0; k < 12; k++) queries.set(`${month < '2024' ? 'soup recipes' : 'how to make a soup for'} ${TOWNS[k % 10]} ${k}`, 1);
  assert.deepEqual(shifts(files, {}, TODAY).map(({ title }) => title), ['My searches got longer']);
  const [music] = shifts(made(6, { fresh: (month) => (month < '2024' ? 0.5 : 0.05) }), {}, TODAY);
  assert.equal(music.title, 'I play more of the music I already know');
  assert.equal(music.bars[0].year, '2022'); // the first two years only say what I knew
});

test('the rule: too few years, too small, by chance, and back again', () => {
  const life = (shares: Record<string, number>, all = 40): Monthly => new Map(Object.entries(shares).flatMap(([year, share]) => monthsOf(`${year}-01`, `${year}-12`).map((month, i): [string, [number, number]] => [month, [Math.round(all * share + (i % 2 ? 1 : -1)), all]])));
  assert.equal(slow(life({ 2025: 0.1, 2026: 0.9 }), 50, 5), null); // two years
  assert.ok(slow(life({ 2024: 0.1, 2025: 0.4, 2026: 0.9 }), 50, 5)?.up);
  assert.equal(slow(life({ 2024: 0.5, 2025: 0.5, 2026: 0.6 }), 50, 5), null); // ten points
  assert.equal(slow(life({ 2023: 0.1, 2024: 0.8, 2025: 0.2, 2026: 0.6 }), 50, 5), null); // there and back
  assert.equal(slow(life({ 2024: 0.1, 2025: 0.4, 2026: 0.9 }, 3), 50, 5), null); // three searches a month
  assert.equal(slow(life({ 2024: 0.9, 2025: 0.6, 2026: 0.2 }), 50, 5)?.up, false);
  // one wild month doesn't make a year another one
  const wild = life({ 2024: 0.2, 2025: 0.2, 2026: 0.2 });
  wild.set('2026-05', [900, 1000]);
  assert.equal(slow(wild, 50, 5), null);
});

test('a time I handle with care is no part of it, and an old copy says nothing about now', () => {
  const german = (month: string) => ({ 2021: 0.1, 2022: 0.12, 2023: 0.3, 2024: 0.5, 2025: 0.7, 2026: 0.85 })[month.slice(0, 4)]!;
  const files = made(5, { from: '2021-01', german });
  const mine: Mine = { 'care:2024': 'yes' };
  const [one] = shifts(files, mine, TODAY);
  assert.deepEqual(one.bars.map(({ year }) => year), ['2021', '2022', '2023', '2025', '2026']);
  assert.equal(oneFrom(one, '2024', nobody, mine), null);
  assert.deepEqual(shifts(files, {}, '2028-03-01'), []);
  assert.equal(goesUntil([one], files, '2026-11-30'), '');
  assert.equal(goesUntil([one], files, '2027-02-03'), 'My searches here go until November 2026.');
});

test('the language of a search', () => {
  const at = (text: string) => { const found = tongueOf(text); return found && ('tongue' in found ? found.tongue : found.script); };
  for (const [text, tongue] of [
    ['zug berlin krakau', 'de'], ['wetter morgen', 'de'], ['how to say tschüss in german', 'en'], ['a train to berlin', 'en'], ['vols paris rome', 'fr'], ['recette soupe', 'fr'], ['receta de sopa', 'es'], ['como hacer pan', 'es'],
    ['ricetta pasta al forno', 'it'], ['receita de bolo', 'pt'], ['tweedehands fiets kopen', 'nl'], ['przepis na pierogi', 'pl'], ['mercimek çorbası tarifi', 'tr'], ['как связать шарф', 'ru'], ['розклад потягів київ', 'uk'],
    ['東京の天気', 'ja'], ['서울 날씨', 'ko'], ['מתכון לחלה', 'he'], ['погода львов', 'cyrillic'], ['東京 天気', 'han'],
  ] as const) assert.equal(at(text), tongue, text);
  // names, brands and words of many languages say nothing
  for (const text of ['berlin krakau', 'youtube', 'minecraft', 'anna berg', 'van gogh', 'booking.com', 'pizza', 'rammstein lyrics', '1234', 'chi square', 'regal']) assert.equal(at(text), null, text);
  assert.deepEqual(everyday('zug berlin krakau'), { about: true, unknown: 2 });
});

test('the alphabet two languages share goes by the rest of the year', () => {
  const files: Files = { searches: new Map(), asked: new Map(), music: new Map(), held: new Map() };
  for (const month of monthsOf('2022-01', '2026-11')) {
    const late = month >= '2024';
    files.searches.set(month, new Map(Array.from({ length: 12 }, (_, k): [string, number] => [k < (late ? 10 : 1) ? (k % 2 ? `погода ${TOWNS[k % 10]}` : `де купити квитки ${k}`) : `train to ${TOWNS[k % 10]} ${k}`, 1])));
  }
  assert.equal(shifts(files, {}, TODAY)[0]?.title, 'I look things up in Ukrainian now'); // never "Russian", from "погода"
});

test('one real search from the year, and nothing that isn’t for a screen someone else can see', () => {
  const year = (queries: string[]) => ({ id: 'searches:de', from: new Map([['2026', queries.map((text): [string, string] => ['2026-03', text])]]) }) as unknown as Parameters<typeof oneFrom>[0];
  assert.equal(oneFrom(year(['berlin krakau', 'zug berlin krakau']), '2026', nobody, {}), 'zug berlin krakau');
  assert.equal(oneFrom(year(['zug berlin krakau']), '2025', nobody, {}), null);
  assert.equal(oneFrom(year(['zug berlin krakau']), '2026', nobody, { 'care:2026-03': 'yes' }), null);
  // someone I know, by first or last name, and family
  assert.equal(oneFrom(year(['musik von mira', 'konzert vale berlin']), '2026', known('Mira Vale'), {}), null);
  assert.equal(oneFrom(year(['garden gift for mom']), '2026', nobody, {}), null);
  for (const text of [
    'hausarzt wetter', 'zug zur klinik', 'fahrplan krankenhaus und schmerzen', 'kredit für möbel', 'kino mit freundin', 'scheidung wohnung markt', 'gehalt bibliothek', 'garten abnehmen',
    'train to the hospital', 'salary of a museum guide', 'garden therapy', 'dating at the museum', 'movie after breakup', 'cheap flights bankruptcy', 'park near rehab', 'recipes to lose weight', 'pregnancy recipes', 'library jobs near me', 'walk with my ex',
    'поезд в больницу', 'рецепт от кашля', 'рецепты для похудения', 'фильм про развод', 'кино с девушкой', 'музей зарплата', 'карта кредит',
    'recette régime', 'train hôpital lyon', 'receta para adelgazar', 'tren al hospital', 'ricetta dimagrire', 'przepis dieta', 'park depresja', 'tarifi kilo verme diyet', 'map 52.5200 13.4050', 'weather 10115 berlin 12345', 'museum tickets me@example.com',
  ]) assert.equal(oneFrom(year([text]), '2026', nobody, {}), null, text);
});

test('what says it only in two words, or sounds like a dish: a prescription, a test, somebody who does not write', () => {
  for (const text of [
    'рецепт на антибиотики срок действия', 'электронный рецепт как получить', 'анализ крови расшифровка', 'группа крови', 'мрт головы цена', 'геморрой мазь', 'тест на отцовство', 'он мне не пишет', 'почему он молчит', 'я толстая', 'как уволиться', 'дом престарелых цены',
    'prescription refill online', 'antibiotics and wine', 'blood test results', 'x-ray near me', 'mole changed color', 'why is he silent', 'does she like me', 'can’t sleep', 'nursing home prices', 'how to say no to my mother', 'yeast infection',
  ]) assert.ok(isPrivate(text), text);
  for (const text of ['рецепт пирога с вишней', 'как посадить тюльпаны', 'кровать из дерева', 'sourdough starter', 'yeast for bread', 'sweater pattern', 'treasure chests for kids', 'baldachin bed']) assert.ok(!isPrivate(text), text);
});

test('ordinary things are not private', () => {
  for (const text of ['how to center clay on a wheel', 'zug berlin krakau', 'wetter morgen in ulm', 'best museums in berlin', 'рецепт борща', 'расписание электричек', 'recette soupe à l’oignon', 'horarios del museo', 'tomato seedlings light', 'warsaw krakow train', 'how to fire clay', 'pottery wheel for a beginner'])
    assert.ok(!isPrivate(text) && forAnyone({}, text), text);
});

test('the note "Keep this in my 2026" writes has the sentence and its numbers, and its own id', () => {
  const [one] = shifts(made(5, { from: '2024-01', german: (month) => (month < '2025' ? 0.1 : month < '2026' ? 0.5 : 0.9) }), {}, TODAY);
  const note = noteOf(one);
  assert.equal(note.id, 'shifted:searches:de:2026');
  assert.equal(note.date, '2026');
  assert.equal(note.title, 'I look things up in German now');
  assert.match(note.note, /^Searches in German, out of a hundred: \d+ in 2024, \d+ in 2025 and \d+ in 2026\.$/);
});

test('at most three, and no em dash anywhere', () => {
  const files = made(5, { from: '2020-01', german: (month) => (month < '2024' ? 0.1 : 0.8), chats: (month) => (month < '2023' ? 0 : month < '2025' ? 0.05 : 0.8), fresh: (month) => (month < '2024' ? 0.6 : 0.05) });
  const all = shifts(files, {}, TODAY);
  assert.equal(all.length, MOST);
  assert.equal(inShort(all), 'German, AI chats, music I know');
  assert.ok(!JSON.stringify(all.map((one) => [one.title, one.measure, one.note, noteOf(one)])).includes('—'));
});

test('Irene looks things up in German now, and starts more AI chats than she searches', () => {
  const { files } = sampleFromJson(JSON.parse(readFileSync(new URL('../src/data/sample-life.json', import.meta.url), 'utf8')));
  const people = [{ name: 'Leo Hart' }, { name: 'Anna Berg' }] as Life['people'];
  const found = shifts(files, {}, '2026-12-01');
  assert.deepEqual(found.map(({ title, bars }) => [title, ...bars.map(({ year, n }) => `${year}: ${n}`)]), [
    ['I look things up in German now', '2021: 5', '2022: 12', '2023: 29', '2024: 47', '2025: 67', '2026: 84'],
    ['I start more AI chats than I search', '2023: 7', '2024: 14', '2025: 30', '2026: 52'],
  ]);
  assert.equal(inShort(found), 'German, AI chats');
  assert.equal(goesUntil(found, files, '2027-01-05'), 'My searches and my AI chats here go until November 2026.');
  // each year has something of its own to show
  for (const one of found) {
    const shown = one.bars.map(({ year }) => oneFrom(one, year, { people }, {}));
    assert.ok(shown.every(Boolean) && new Set(shown).size === shown.length, shown.join('; '));
  }
  // a year and a half on, her copies are old and nothing is said of now
  assert.deepEqual(shifts(files, {}, '2028-06-01'), []);
});

test('a big life is read quickly', () => {
  const files = made(9, { from: '2016-01', german: (_, i) => i / 140, chats: () => 0.2, a: 400 });
  const began = performance.now();
  shifts(files, {}, TODAY);
  assert.ok(performance.now() - began < 1500);
});
