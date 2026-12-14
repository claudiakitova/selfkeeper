// What I said about the people in my life (src/core/people.ts), with the made-up life (Mira, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { buildLife, type Person } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { mentions } from '../src/core/person.ts';
import { sourceWords, whoIs, whoSuggestions } from '../src/core/people.ts';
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
