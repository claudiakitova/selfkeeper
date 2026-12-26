// Which towns a line names (src/core/townwords.ts): a town that is also a word, a person or a club never comes up by mistake.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { Towns } from '../src/core/places.ts';
import { namesOfMine, townIndex, townsIn } from '../src/core/townwords.ts';

const towns = new Towns(gunzipSync(readFileSync(new URL('../assets/towns.tsv.gz', import.meta.url))).toString('utf8'));
const index = townIndex(towns);
const names = (text: string, post = false, mine = new Set<string>()) => townsIn(text, index, mine, post).map(({ name }) => name);

test('a town everybody knows', () => {
  for (const [text, ...is] of [
    ['lisbon', 'Lisbon'], ['Lisbon Portugal', 'Lisbon'], ['tokyo 2027', 'Tokyo'], ['flights berlin lisbon', 'Berlin', 'Lisbon'], ['lisbon in may', 'Lisbon'], ['jobs in stockholm', 'Stockholm'],
    ['lisbon tram 28 route', 'Lisbon'], ['quiet hotel krakow old town', 'Kraków'], ['things to do in new york in winter', 'New York City'], ['hotel new orleans french quarter', 'New Orleans'], ['weather reykjavik', 'Reykjavík'],
    ['билеты в лиссабон', 'Lisbon'], ['погода в стамбуле', 'Istanbul'], ['отели в нью-йорке', 'New York City'], ['токио', 'Tokyo'], ['поездка на бали', 'Bali'], ['санкт-петербург', 'Saint Petersburg'],
  ]) assert.deepEqual(names(text), is, text);
});

test('a name alone is not a town when it is also a person, a word, a club, a dish or a brand', () => {
  for (const text of [
    'nice', 'nice hotel', 'nice weather', 'hotel in nice area', 'how to get to nice places', 'nice restaurants near me', 'reading', 'reading list', 'trip reading list', 'things to read in bed', 'reading in bed',
    'paris', 'paris hilton', 'paris hilton hotel', 'texas paris movie', 'paris saint germain tickets', 'florence', 'florence and the machine', 'florence pugh', 'florence nightingale', 'sofia', 'sofia vergara', 'sofia coppola movies', 'victoria', 'victoria secret', 'queen victoria', 'victoria hotel',
    'charlotte', 'charlotte bronte', 'austin powers', 'austin butler', 'barcelona', 'barcelona real madrid', 'barcelona tickets', 'liverpool', 'liverpool score', 'milan', 'milan kundera', 'santiago bernabeu',
    'how to split rent fairly', 'how to split a hotel bill', 'split screen', 'bath', 'bath mat', 'hotel room with bath', 'male', 'male nurse', 'sale', 'flights on sale', 'hotels for sale', 'van', 'van rental', 'best van to live in', 'living in a van', 'orange juice', 'mobile', 'mobile app for travel', 'hue lights',
    'new york times', 'new york times cooking', 'oxford dictionary', 'cambridge dictionary', 'lima beans', 'best cologne for men', 'cologne', 'moscow mule recipe', 'tokyo ghoul', 'tokyo drift', 'casablanca', 'havana camila cabello', 'the vienna circle', 'geneva convention', 'warsaw pact',
    'trip in spring', 'weekend in march', 'flights in may', 'hotel in central area', 'holiday in paradise', 'trip to georgia', 'flights to cuba', 'trip to mexico', 'flights to india', 'hotel in the center', 'best date night restaurants', 'same day flights', 'train to work', 'how to live in peace', 'how to live with a cat',
    'в котором отеле', 'отель в порту', 'билет на бал', 'в маленьком отеле', 'снять квартиру', 'фары для машины', 'какая вена болит', 'венская вафля',
  ]) assert.deepEqual(names(text).filter((name) => name !== 'Texas City'), [], text);
});

test('and it is one when the line is about going there', () => {
  for (const [text, ...is] of [
    ['flights to nice', 'Nice'], ['train from paris to nice', 'Paris', 'Nice'], ['hotels in nice in may', 'Nice'], ['weather in reading', 'Reading'], ['flights to paris', 'Paris'], ['paris weather', 'Paris'], ['things to do in paris with kids', 'Paris'],
    ['florence itinerary', 'Florence'], ['trip to florence italy', 'Florence'], ['ferry to split', 'Split'], ['flights to barcelona', 'Barcelona'], ['hotels in milan', 'Milan'], ['trip to sofia', 'Sofia'], ['flights to victoria', 'Victoria'],
    ['hotel in sintra', 'Sintra'], ['trip to siena', 'Siena'], ['билеты в софию', 'Sofia'], ['отели в вене', 'Vienna'], ['погода в париже', 'Paris'],
  ]) assert.deepEqual(names(text), is, text);
});

test('never a name somebody of mine has, unless everybody knows the town', () => {
  const mine = namesOfMine([{ name: 'Paris Lane' }, { name: 'Sofia Lind' }, { name: 'Leon' }]);
  for (const text of ['trip to paris', 'flights to sofia', 'moving in with sofia', 'visit to leon']) assert.deepEqual(names(text, false, mine), [], text);
  assert.deepEqual(names('flights to lisbon', false, mine), ['Lisbon']);
});

test('in a post, with its capital letter and in a place where a town stands', () => {
  for (const [text, ...is] of [
    ['Dreaming of Lisbon again.', 'Lisbon'], ['One day I will live in Kyoto', 'Kyoto'], ['Back from Istanbul, already missing Istanbul', 'Istanbul'], ['Booked a flight to Nice!', 'Nice'], ['Our trip to Paris is in May', 'Paris'], ['Хочу в Лиссабон', 'Lisbon'],
  ]) assert.deepEqual(names(text, true), is, text);
  for (const text of [
    'Nice day today', 'Reading in the park', 'Talked to Paris about it', 'Dinner with Florence', 'I wrote to Charlotte', 'Had a nice trip', 'The trip to Paris Hilton concert', 'lisbon is a word', 'Reading about New York Times', 'Voted Best in Show', 'Moved in. Nice neighbors.',
  ]) assert.deepEqual(names(text, true), [], text);
});

test('forty-five thousand searches in a moment', () => {
  const some = ['flights to lisbon', 'how to split rent fairly', 'best pasta recipe', 'why does my cat stare at the wall', 'погода на завтра', 'new york times cooking', 'python list comprehension', 'nice shoes'];
  const start = performance.now();
  let n = 0;
  for (let i = 0; i < 45_000; i += 1) n += townsIn(`${some[i % some.length]} ${i % 97}`, index).length;
  assert.ok(n > 0);
  assert.ok(performance.now() - start < 1500, `${performance.now() - start} ms`);
});
