// What is read letter by letter or through an index has to say the same as the plain way of asking (core/ask.ts, words.ts, vocabulary.ts,
// lookedfor.ts). Everybody here is invented.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { timesIn, words, wordsIn } from '../src/core/ask.ts';
import { alike, GROUPS, inGroup, rootOf } from '../src/core/closest.ts';
import { hasIt, hasThem, lookedFor } from '../src/core/lookedfor.ts';
import { marksOf } from '../src/core/mywords.ts';
import { mayBeLike, vocabularyOf } from '../src/core/vocabulary.ts';
import { CYRILLIC, isCyrillic } from '../src/core/words.ts';
import { lifeOf } from './small.ts';

const at = lifeOf({
  notes: [
    ['2026-03-14', 'Boat', 'We painted the boat and rented a trailer for the harbor'],
    ['2026-04-02', 'Dentist', 'Dentist, one filling, paid 90 dollars'],
    ['2026-08-23', 'Диван', 'Диван привезли, заплатила 41 000 рублей, зубной врач перенёс запись'],
    ['2026-07-11', 'Поезд', 'Ехали поездом к озеру, живы и здоровы, живём в палатке'],
  ],
  replies: [['2026-06-02', 'Priya Nair', 'is the boat dry yet', 'almost, the paint takes a week'], ['2026-06-09', 'Олег Дронов', 'когда поедем на озеро', 'в субботу утром']],
});

test('every letter there is stands in a word or between two, as the pattern has it', () => {
  for (let n = 1; n < 0x3000; n++) {
    const letter = String.fromCodePoint(n);
    const inside = /[\p{L}\p{N}]/u.test(letter);
    assert.equal(words(`boat${letter}harbor`).length, inside ? 1 : 2, n.toString(16));
    assert.equal(isCyrillic(letter), CYRILLIC.test(letter), n.toString(16));
  }
  assert.deepEqual(words('boat 😀harbor'), words('boat harbor'));
  assert.equal(words('boat𝐀harbor').length, 1);
  assert.deepEqual(words(''), []);
});

test('the index leaves out no word that is the same or means it', () => {
  const its = vocabularyOf(at.found);
  const all = [...wordsIn(at.found, false), ...wordsIn(at.found, true)];
  for (const stem of [...all, ...words('ships lake weekend cost dentists couch sofa pay train живу лодка деньги врача субботы')]) {
    const [root, groups] = [rootOf(stem), GROUPS.filter((group) => inGroup(stem, group))];
    const some = mayBeLike(stem, root, groups, its);
    for (const word of all) if (alike(stem, root, groups, word)) assert.ok(some.has(word), `${stem}: ${word}`);
  }
});

test('all the parts of a question at once say what each says alone', () => {
  for (const question of ['how much did I pay for the couch and who painted the boat with Priya', 'сколько я заплатила за диван и когда мы поедем на озеро с Олегом', 'where is the trailer 90']) {
    const { parts } = lookedFor(question, at, marksOf(undefined));
    assert.ok(parts.length > 1);
    for (const { text } of at.found) assert.deepEqual(hasThem(parts, text, words(text)), parts.map((part) => hasIt(part, text, words(text))), `${question}: ${text}`);
  }
});

test('the times of a question are given anew each time: a rule that changes its own changes nobody else’s', () => {
  const first = timesIn('what did I do in March 2026', '2026-12-30');
  first.times.length = 0;
  assert.equal(timesIn('what did I do in March 2026', '2026-12-30').times.length, 1);
});
