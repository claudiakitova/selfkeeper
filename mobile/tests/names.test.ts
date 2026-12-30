// Names that are no first name (src/core/names.ts): "Aunt Rose" isn't Aunt, "Dr. Smith" isn't Dr., and the word "my" in a
// line isn't My Love.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { linesFor } from '../src/core/drafting.ts';
import { buildLife } from '../src/core/life.ts';
import { namedPlainly } from '../src/core/meant.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { marksOf } from '../src/core/mywords.ts';
import { firstOf, wordOf } from '../src/core/names.ts';
import { todaysQuestions } from '../src/core/offer.ts';
import { firstName } from '../src/core/person.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { memories } from '../src/core/thisday.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const NEW: [string, string][] = [['Nina Vogel', 'Aunt Rose Miller'], ['Daniel Ross', 'Dr. Smith'], ['Sofia Lind', 'My Love']];
const { photos, files } = sampleFromJson(JSON.parse(NEW.reduce((all, [from, to]) => all.replaceAll(from, to), read('../src/data/sample-life.json').toString('utf8'))));
const life = buildLife(photos, [], [], towns, files);
const TODAY = '2026-12-24';
const quiet: Mine = { [mineKey.personQuiet('My Love')]: 'yes' };
const ask = async (question: string, mine: Mine = {}) => {
  const found = records(files, life, []);
  const { reply } = await firstAnswer(question, lifeToAsk({ life, files, notes: [], mine, today: TODAY, name: 'Irene Brooks', records: found, pairs: pairs(files), guessFrom: '2026-12-01' }));
  return reply;
};

test('the word of a name that says something by itself', () => {
  for (const [name, word] of [
    ['Leo Hart', 'Leo'], ['Aunt Rose', 'Aunt'], ['Grandpa Joe', 'Grandpa'], ['Мама Тани', 'Мама'], ['My Love ❤️', 'My Love'], ['Dr. Smith', 'Dr. Smith'], ['New Neighbor', 'New Neighbor'],
    ['The Millers', 'The Millers'], ['❤️ Anna', 'Anna'], ['Мой Лев', 'Мой Лев'], ['Mom', 'Mom'], ['My', 'My'],
  ]) assert.equal(wordOf(name), word, name);
});

test('the questions under "Ask myself" say whole names, and get an answer', async () => {
  const asked = new Set<string>();
  for (let day = 1; day <= 28; day += 1) for (const q of todaysQuestions({ life, files, notes: [], mine: {}, today: `2026-12-${String(day).padStart(2, '0')}` })) if (q.startsWith('What did ')) asked.add(q);
  assert.ok(asked.has('What did Aunt Rose write to me?'), [...asked].join('\n'));
  for (const q of asked) {
    assert.doesNotMatch(q, /What did (?:Aunt|Dr\.?|My) write/);
    assert.equal((await ask(q))!.kind, 'answer', q);
  }
});

test('someone called My Love who is kept out of Today takes no other line with "my" in it along', async () => {
  const words = marksOf(quiet);
  const all = records(files, life, []);
  const own = (mine: Mine) => linesFor(all, null, marksOf(mine)).filter(({ text }) => /\bmy\b/i.test(text) && !text.includes('My Love')).length;
  assert.ok(own({}) > 5);
  assert.equal(own(quiet), own({}));
  assert.ok(words.quiet.has('My Love'));
  assert.equal((await ask('Tell me something I forgot', quiet))!.kind, 'answer');
  // nor from a day's memories
  const places = (id: string) => photos.find((photo) => photo.id === id)?.place;
  const told = (mine: Mine) => Array.from({ length: 28 }, (_, i) => memories(life, `2026-05-${String(i + 1).padStart(2, '0')}`, places, files.replies, mine).cards.length).reduce((a, b) => a + b, 0);
  assert.ok(told(quiet) >= told({}) - 6, `${told(quiet)} of ${told({})}`);
});

test('a name from a computer keeps its service beside it, and is called by the name', () => {
  assert.equal(firstOf('Instagram · Leo Hart'), 'Leo');
  assert.equal(firstOf('Facebook Marketplace · Kim'), 'Kim');
  assert.equal(firstOf('Instagram'), 'Instagram');
  assert.equal(wordOf('Instagram · Leo Hart'), 'Leo');
  assert.equal(firstName({ name: 'Book club (group)', group: false }), 'Book club');
});

test('two aunts, and a city that begins like a neighbor', () => {
  const people = ['Aunt Rose Miller', 'Aunt Kim', 'New Neighbor', 'Leo Hart'].map((name) => ({ name, group: false }));
  assert.equal(namedPlainly('What did Aunt Rose write about the wedding?', people), 'Aunt Rose Miller');
  assert.equal(namedPlainly('What did Aunt write?', people), null);
  assert.equal(namedPlainly('What did Aunt write?', people.slice(1)), 'Aunt Kim');
  assert.equal(namedPlainly('Where did I live in New York?', people), null);
  assert.equal(namedPlainly('What did the New Neighbor say?', people), 'New Neighbor');
  assert.equal(firstOf('Aunt Rose Miller'), 'Aunt Rose');
});

test('several people of one first name: the answer says which one it means, or that there are several', async () => {
  const json = JSON.parse(read('../src/data/sample-life.json').toString('utf8').replaceAll('Nina Vogel', 'Leo Winter').replaceAll('Sofia Lind', 'Daniel Cole'));
  const more = sampleFromJson(json);
  const theirs = buildLife(more.photos, [], [], towns, more.files);
  const found = records(more.files, theirs, []);
  const said = async (question: string) => (await firstAnswer(question, lifeToAsk({ life: theirs, files: more.files, notes: [], mine: {}, today: TODAY, name: 'Irene Brooks', records: found, pairs: pairs(more.files) }))).reply;
  const leo = await said('When did I last write to Leo?');
  assert.match(leo.kind === 'answer' ? leo.say : '', /^I last wrote to Leo Hart on /);
  const daniel = await said('What did Daniel say about the wedding?');
  assert.match(daniel.kind === 'unknown' ? daniel.why : '', /^There is more than one Daniel here: Daniel (?:Ross|Cole) and Daniel (?:Ross|Cole)\. I can ask with the last name\.$/);
});

test('a ring I lost is no death, and a dog or a person may be', async () => {
  for (const question of ['Where did I lose my ring?', 'Did I lose my umbrella?', 'When did I lose my wedding ring?']) {
    const reply = await ask(question);
    assert.doesNotMatch(reply.kind === 'unknown' ? reply.why : reply.kind === 'answer' ? reply.say : '', /passed away/, question);
  }
  for (const question of ['Did I lose Leo?', 'Did I lose my dog?', 'Did I lose my uncle?']) {
    const reply = await ask(question);
    assert.match(reply.kind === 'unknown' ? reply.why : '', /^Nothing here says that .+ passed away\./, question);
  }
});

test('a number nobody saved a name for is told whole', () => {
  assert.equal(firstOf('+1 555 010 1234'), '+1 555 010 1234');
  assert.equal(firstOf('+7 (900) 000-00-00'), '+7 (900) 000-00-00');
  assert.equal(firstOf('Anna 2'), 'Anna');
});
