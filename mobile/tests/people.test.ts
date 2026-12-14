// What I said about the people in my life (src/core/people.ts), with the made-up life (Mira, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { buildLife, type Person } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { mentions } from '../src/core/person.ts';
import { pairs, type Pair } from '../src/core/twin.ts';
import {
  goneLine,
  goneWhen,
  isClose,
  isGone,
  isQuiet,
  outOfTouch,
  sourceWords,
  stillInTouch,
  theirWords,
  warmth,
  whoIs,
  whoSuggestions,
} from '../src/core/people.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const lines = records(files, life, [], false);
const who = (name: string) => life.people.find((p) => p.name === name) as Person;
const grandpa = who('Grandpa');

test('who someone is to me: only what I said, trimmed; nothing when I have not said', () => {
  let mine: Mine = {};
  assert.equal(whoIs(mine, 'Grandpa'), null);
  mine = withMine(mine, mineKey.personIs('Grandpa'), '  my grandfather ');
  assert.equal(whoIs(mine, 'Grandpa'), 'my grandfather');
  assert.equal(whoIs(mine, 'Anna Berg'), null);
  mine = withMine(mine, mineKey.personIs('Grandpa'), '');
  assert.equal(whoIs(mine, 'Grandpa'), null);
  // a name that is also a word on every object is still only a name
  assert.equal(whoIs({}, 'constructor'), null);
});

test('who someone is to me: suggested only from my own notes that name them, with the source, never filled in', () => {
  const offers = whoSuggestions(mentions(lines, grandpa));
  assert.deepEqual(offers[0], { day: '2023-06-18', kind: 'my note', words: 'Grandpa turned 90' });
  assert.equal(sourceWords(offers[0].kind, offers[0].day), 'From my note, Jun 18, 2023');
  assert.equal(sourceWords('Instagram post', '2021-03-14'), 'From my Instagram post, Mar 14, 2021');
  // a line that says who they are to me comes first, then the newest; the same words only once
  const made = [
    { day: '2024-01-01', kind: 'my note', text: 'Lunch with Grandpa' },
    { day: '2019-05-01', kind: 'my note', text: 'Visited my grandfather, Grandpa. He showed me the garden.' },
    { day: '2023-01-01', kind: 'my note', text: 'Lunch with Grandpa.' },
  ];
  assert.deepEqual(
    whoSuggestions(made).map((o) => o.words),
    ['Visited my grandfather, Grandpa', 'Lunch with Grandpa'],
  );
  assert.equal(whoSuggestions(made)[1].day, '2024-01-01');
  assert.deepEqual(whoSuggestions([]), []);
});

test('someone who has died: said by me, with when only if I said it, and undone the same way', () => {
  let mine: Mine = {};
  assert.equal(isGone(mine, 'Grandpa'), false);
  mine = withMine(mine, mineKey.personGone('Grandpa'), 'March 2026');
  assert.equal(isGone(mine, 'Grandpa'), true);
  assert.equal(goneWhen(mine, 'Grandpa'), 'March 2026');
  assert.equal(isGone(mine, 'Grandpa Joe'), false);
  mine = withMine(mine, mineKey.personGone('Grandpa'), 'yes');
  assert.equal(isGone(mine, 'Grandpa'), true);
  assert.equal(goneWhen(mine, 'Grandpa'), null);
  mine = withMine(mine, mineKey.personGone('Grandpa'), null);
  assert.equal(isGone(mine, 'Grandpa'), false);
});

test('the line that says it uses my words as I typed them, never "in on" and never a softer word', () => {
  assert.equal(goneLine(grandpa, 'March 2026'), 'Grandpa died in March 2026.');
  assert.equal(goneLine(grandpa, '2026'), 'Grandpa died in 2026.');
  assert.equal(goneLine(grandpa, 'on March 3, 2026.'), 'Grandpa died on March 3, 2026.');
  assert.equal(goneLine(grandpa, 'last spring'), 'Grandpa died last spring.');
  assert.equal(goneLine(grandpa, 'yesterday'), 'Grandpa died yesterday.');
  assert.equal(goneLine(grandpa, 'в марте 2026'), 'Grandpa died в марте 2026.');
  assert.equal(goneLine(grandpa, null), 'Grandpa has died.');
  assert.equal(goneLine(who('Anna Berg'), null), 'Anna has died.');
});

test('kept out of Today, one of my people: my marks, each undone in the same place', () => {
  let mine: Mine = withMine({}, mineKey.personQuiet('Daniel Ross'), 'yes');
  assert.equal(isQuiet(mine, 'Daniel Ross'), true);
  assert.equal(outOfTouch(mine, 'Daniel Ross'), true);
  assert.equal(outOfTouch(mine, 'Anna Berg'), false);
  mine = withMine(mine, mineKey.personGone('Grandpa'), 'yes');
  assert.equal(outOfTouch(mine, 'Grandpa'), true); // gone counts too, without a quiet mark
  assert.equal(isQuiet(mine, 'Grandpa'), false);
  mine = withMine(mine, mineKey.personQuiet('Daniel Ross'), null);
  assert.equal(outOfTouch(mine, 'Daniel Ross'), false);
  mine = withMine(mine, mineKey.personClose('Leo Hart'), 'yes');
  assert.equal(isClose(mine, 'Leo Hart'), true);
  assert.equal(isClose(mine, 'Anna Berg'), false);
});

test("People's Lately never names someone who has died or that I keep out of Today", () => {
  const mine = withMine(withMine({}, mineKey.personGone('Grandpa'), 'March 2026'), mineKey.personQuiet('Daniel Ross'), 'yes');
  const close: [string, number][] = [['Anna Berg', 90], ['Grandpa', 40], ['Leo Hart', 80]];
  assert.deepEqual(stillInTouch(close, ([name]) => name, mine).map(([name]) => name), ['Anna Berg', 'Leo Hart']);
  const drifted = [{ name: 'Daniel Ross', then: 64, now: 3 }];
  assert.deepEqual(stillInTouch(drifted, (d) => d.name, mine), []);
});

const found = pairs(files);

test('their words to me: the warmest things they wrote, each once with its newest day, warmest first', () => {
  const words = theirWords(found, grandpa);
  assert.equal(words[0].said, 'Love you, sweetheart'); // "love you" and "sweetheart": the warmest
  assert.equal(words[0].day, '2025-08-17'); // written many times: once, with the newest day
  assert.equal(new Set(words.map((w) => w.said)).size, words.length);
  assert.ok(words.some((w) => w.said === 'How are you, sweetheart?'));
  assert.ok(!words.some((w) => w.said === 'The tomatoes are ripe')); // kind, but not warm words
  const anna = theirWords(found, who('Anna Berg')).map((w) => w.said);
  assert.ok(anna.includes('I miss you'));
  assert.ok(anna.includes('Happy birthday!!'));
  // nothing warm found: nothing to show, and never for a group chat
  assert.deepEqual(theirWords(found, who('Book club (group)')), []);
  const colleague: Pair[] = [{ day: '2023-07-27', person: 'Daniel Ross', said: 'Thanks, nice work on the layout', reply: 'thank you!' }];
  assert.deepEqual(theirWords(colleague, who('Daniel Ross')), []); // a thank-you alone isn't the warmest
});

test('warm words in English and Russian, as whole words, with hearts', () => {
  assert.ok(warmth('Люблю тебя, родная') >= 3);
  assert.ok(warmth('С днём рождения!') >= 2); // ё read as е
  assert.ok(warmth('Скучаю') >= 3);
  assert.ok(warmth('see you ❤️') >= 2);
  assert.equal(warmth('I love your new flat'), 0); // "love you" inside "love your" is not it
  assert.equal(warmth('The meeting is at 5'), 0);
  assert.equal(warmth('дорогой телефон'), 0);
  assert.equal(warmth('Thanks, nice work on the layout'), 0);
  assert.ok(warmth('Thank you, my dear') > warmth('my dear'));
});

test('their words to me on a life of 20,000 replies: well under a moment', () => {
  const many: Pair[] = [];
  for (let i = 0; i < 20_000; i++) {
    many.push({ day: `20${String(10 + (i % 15))}-0${1 + (i % 9)}-1${i % 9}`, person: i % 3 ? 'Anna Berg' : 'Leo Hart', said: i % 7 ? `see you at ${i}` : `love you ${i % 50}`, reply: 'ok' });
  }
  const start = performance.now();
  const words = theirWords(many, who('Anna Berg'));
  const took = performance.now() - start;
  assert.ok(words.length > 0);
  assert.ok(took < 300, `took ${took} ms`);
});
