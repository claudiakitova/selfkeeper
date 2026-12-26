// Something good (src/core/good.ts), with the made-up life (Irene, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import {
  allowed,
  glad,
  goneWithWords,
  goneWordsKey,
  goodKindWords,
  goodName,
  goodOrder,
  goodThings,
  LONGEST,
  notThisKey,
  takenOut,
  warm,
  type Good,
} from '../src/core/good.ts';
import { hurts } from '../src/core/gentle.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { lowMonths } from '../src/core/well.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const photoMap = new Map(photos.map((p) => [p.id, p]));
const OWN = [
  { day: '2024-02-11', text: 'I want to make things, not just sell them.' },
  { day: '2023-05-02', text: 'We wanted a home with room for both our desks.' },
];
const gather = { life, replies: files.replies, photos: photoMap, moods: files.moods, ownWords: OWN };
const goods = goodThings(gather);
const low = lowMonths(files.moods);
const words = (list: Good[]) => list.flatMap((g) => (g.kind === 'words' ? [`${g.person}: ${g.said}`] : []));

test('kind words, in English and Russian; not a "not", not a word that only starts the same', () => {
  for (const text of ['Proud of you, kid', 'Loved your story!', 'Love you, sweetheart', 'Thanks for today', 'Горжусь тобой', 'Спасибо, родная']) {
    assert.ok(warm(text), text);
  }
  for (const text of ["I don't love it", 'Я не люблю такое', 'The glove is lost', 'Is the poster ready?', 'Did you get home safely?', 'huge news', 'I miss you', 'Скучаю', "Love you, I'm so sorry about the funeral"]) {
    assert.ok(!warm(text), text);
  }
});

test("Irene's kind words: each said once, the newest time, with who wrote it", () => {
  const found = words(goods);
  assert.ok(found.includes('Grandpa: Come visit soon'));
  assert.ok(found.includes('Grandpa: Love you, sweetheart'));
  assert.ok(found.includes('Sofia Lind: Loved your story!'));
  assert.ok(found.includes('Daniel Ross: Nice work on the layout'));
  assert.ok(!found.some((line) => line.includes('Movie tonight')));
  assert.equal(found.length, new Set(found).size);
  const visit = goods.find((g) => g.kind === 'words' && g.said === 'Come visit soon');
  const newest = files.replies.filter(([, person, said]) => person === 'Grandpa' && said === 'Come visit soon').map(([day]) => day).sort().pop();
  assert.equal(visit?.kind === 'words' && visit.day, newest);
});

test('nothing from my lowest months, whichever kind it is', () => {
  assert.ok(low.size > 3);
  for (const good of goods) assert.ok(!low.has(good.day.slice(0, 7)), `${good.key}, ${good.day}`);
  assert.ok(goods.every((good) => good.kind !== 'trip' || !low.has(good.until.slice(0, 7))));
  // the photo a tester was shown on a bad day: from a December whose diary says it was a low one
  assert.ok(low.has('2023-12'));
  assert.ok(photos.some((photo) => photo.day.startsWith('2023-12')));
  assert.ok(!goods.some((good) => good.day.startsWith('2023-12')));
  // without a mood diary nothing is known to be low, and everything else still shows
  assert.ok(goodThings({ ...gather, moods: new Map() }).length > goods.length);
});

test('one photo a month at most, with its day and place; trips with theirs; and glad lines of my own', () => {
  const plain = goods.filter((g) => g.kind === 'photo');
  assert.equal(new Set(plain.map((g) => g.day.slice(0, 7))).size, plain.length);
  assert.ok(plain.length && plain.every((g) => g.kind === 'photo' && g.day.length === 10 && g.place));
  const trips = goods.filter((g) => g.kind === 'trip');
  assert.ok(trips.length && trips.every((g) => g.kind === 'trip' && g.place && g.until >= g.day));
  for (const g of trips) {
    if (g.kind !== 'trip' || !g.photoId) continue;
    const day = photoMap.get(g.photoId)?.day ?? '';
    assert.ok(day >= g.day && day <= g.until, 'the picture of a trip is from that trip');
    assert.ok(!plain.some((p) => p.kind === 'photo' && p.photoId === g.photoId), 'and shows once');
  }
  const mine = goods.flatMap((g) => (g.kind === 'mine' ? [g.text] : []));
  assert.ok(mine.includes('I want to make things, not just sell them.'));
  assert.ok(!mine.includes('We wanted a home with room for both our desks.'));
  assert.ok(mine.every((text) => !hurts(text) && text.length <= LONGEST));
});

test('a line that speaks of something hard is not something good, in English and Russian', () => {
  for (const text of ['Happy birthday in heaven, I still cry', 'So happy it is over, the hospital was the worst', 'Люблю тебя, прости']) assert.ok(hurts(text) && !glad(text) && !warm(text), text);
  for (const text of ['Best day of the year', 'Such a happy, sunny week', 'Счастливый день у моря']) assert.ok(glad(text), text);
  for (const text of ['I was not happy with it', 'A normal Tuesday', 'She studied until late', 'The diet starts Monday']) assert.ok(!glad(text), text);
  assert.ok(!hurts('She studied until late') && !hurts('The diet starts Monday'), 'only from the start of a word');
});

test('never from someone kept quiet or a time marked care', () => {
  let mine: Mine = withMine({}, mineKey.personQuiet('Sofia Lind'), 'yes');
  mine = withMine(mine, mineKey.care('2023'), 'yes');
  mine = withMine(mine, mineKey.care('2024-05'), 'yes');
  const order = goodOrder(goods, mine, '2026-12-13');
  assert.ok(order.length && !words(order).some((line) => line.startsWith('Sofia Lind')));
  assert.ok(order.every((g) => !g.day.startsWith('2023') && !g.day.startsWith('2024-05')));
  assert.equal(allowed({ kind: 'mine', key: 'm', text: 'x', day: '2025-01-02' }, mine), true);
  // a line of my own from a time in care stays there, and so does a trip that ends in one
  assert.equal(allowed({ kind: 'mine', key: 'm', text: 'x', day: '2023-06' }, mine), false);
  assert.equal(allowed({ kind: 'trip', key: 't', photoId: null, day: '2022-12-28', until: '2023-01-02', place: 'Porto', days: 6 }, mine), false);
});

test("someone who died: their words only when I chose them, and never the ones that ask for an answer", () => {
  let mine: Mine = withMine({}, mineKey.personGone('Grandpa'), 'March 2026');
  const his = (now: Mine) => words(goodOrder(goods, now, '2026-12-13')).filter((line) => line.startsWith('Grandpa'));
  assert.deepEqual(his(mine), []);
  assert.deepEqual(goneWithWords(goods, mine), [{ name: 'Grandpa', shown: 'Grandpa', chosen: false }]);
  assert.equal(allowed({ kind: 'mine', key: 'm', text: 'I love the garden Grandpa made.', day: '2024-02-01' }, mine), false, 'nor a line of mine that names him');
  mine = withMine(mine, goneWordsKey('Grandpa'), 'yes');
  assert.ok(his(mine).includes('Grandpa: Love you, sweetheart'));
  assert.ok(!his(mine).includes('Grandpa: Come visit soon'));
  // keeping him out of Today is the stronger word
  mine = withMine(mine, mineKey.personQuiet('Grandpa'), 'yes');
  assert.deepEqual(his(mine), []);
  assert.deepEqual(goneWithWords(goods, mine), []);
});

test('"Not this one" never comes back, until I take it back; nothing else changes its place', () => {
  const before = goodOrder(goods, {}, '2026-12-13', 2);
  const no = before[0];
  const mine = withMine({}, notThisKey(no), no.day);
  assert.deepEqual(goodOrder(goods, mine, '2026-12-13', 2).filter((g) => g.kind !== 'photo').map((g) => g.key).sort(), before.slice(1).filter((g) => g.kind !== 'photo').map((g) => g.key).sort());
  for (let turn = 0; turn < 20; turn++) assert.ok(!goodOrder(goods, mine, '2027-01-02', turn).some((g) => g.key === no.key));
  assert.deepEqual(takenOut(mine, goods), [[notThisKey(no), goodName(no)]]);
  assert.ok(goodOrder(goods, withMine(mine, takenOut(mine)[0][0], null), '2026-12-13', 2).some((g) => g.key === no.key));
});

test('what somebody wrote is not kept beside what I typed when I hide it; its name is read from the chat while it is there', () => {
  for (const kind of ['words', 'mine', 'trip', 'photo'] as const) {
    const no = goods.find((good) => good.kind === kind);
    if (!no) continue;
    const mine = withMine({}, notThisKey(no), no.day);
    const text = no.kind === 'words' ? no.said : no.kind === 'mine' ? no.text : '';
    if (text) for (const word of [text, text.toLowerCase(), 'person' in no ? no.person : text]) assert.ok(!JSON.stringify(mine).includes(word), kind);
    assert.deepEqual(takenOut(mine, goods).map(([, name]) => name), [goodName(no)]);
    assert.match(takenOut(mine)[0][1], /^(?:Kind words|My own words|A trip|A photo), \w{3} \d/u, 'the chat is gone');
    assert.ok(!allowed(no, mine));
  }
});

test('it begins with another card and another kind each time, and the first cards are of more than one kind', () => {
  const kinds = new Set<string>();
  let last: string | null = null;
  for (let turn = 0; turn < 12; turn++) {
    const order = goodOrder(goods, {}, '2026-12-13', turn, last);
    assert.notEqual(order[0].key, last, 'never the card I saw last');
    assert.equal(new Set(order.map((g) => g.key)).size, order.length, 'each thing once');
    assert.ok(new Set(order.slice(0, 4).map((g) => g.kind)).size >= 3);
    kinds.add(order[0].kind);
    last = order[0].key;
  }
  assert.ok(kinds.size >= 3);
  // even in a life with one good thing, that one shows
  assert.equal(goodOrder([goods[0]], {}, '2026-12-13', 1, goods[0].key).length, 1);
});

test('each card says which kind of good it is', () => {
  const said = new Set(goods.map(goodKindWords));
  for (const words of ['Kind words', 'A trip of mine', 'My own words']) assert.ok(said.has(words), words);
  assert.ok(said.has('A photo of mine') || said.has('From one of my best months'));
  for (const good of goods) assert.ok(goodName(good).trim());
});

test('a life with nothing has nothing good to show, and says so instead of failing', () => {
  assert.deepEqual(goodThings({ life: null, replies: [], photos: new Map(), moods: new Map() }), []);
  assert.deepEqual(goodOrder([], {}, '2026-12-13'), []);
});

test('kind words with a password in them, and a link alone, are no good thing to open a page with', () => {
  const from = (said: string) => words(goodThings({ life: null, replies: [['2026-02-03', 'Leo Hart', said, 'thanks', '2026-02-03']], photos: new Map(), moods: new Map() }));
  assert.deepEqual(from('Love you, sweetheart'), ['Leo Hart: Love you, sweetheart']);
  assert.deepEqual(from('Love you. The wifi password is tulip'), []);
  assert.deepEqual(from('Люблю тебя. Пароль tulip'), []);
  assert.deepEqual(from('https://example.com/love-you'), []);
});
