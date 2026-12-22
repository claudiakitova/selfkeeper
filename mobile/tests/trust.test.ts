// What Selfkeeper says about where my life is: one sentence, the same wherever it is said (src/core/me.ts: staysWords).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { START_OVER, staysWords } from '../src/core/me.ts';

const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const ME = 'app/(tabs)/(home,story,people,me)';
const intro = read('ui/intro.tsx');
const kept = read(`${ME}/kept.tsx`);
const settings = read(`${ME}/settings.tsx`);
/** Without the comments: only what a person can read. */
const shown = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test("that nothing is sent and that the phone's backup makes a copy are said together", () => {
  for (const android of [true, false]) {
    const words = staysWords(android);
    assert.match(words, /sends nothing/);
    assert.match(words, /backup/);
    assert.equal(words.split('.').length, 3, 'two short sentences, never one without the other');
  }
  assert.match(staysWords(true), /Google/);
  assert.match(staysWords(false), /iCloud/);
});

test("the introduction, the first pages and What's kept all use that one sentence, and none promises more", () => {
  assert.ok(intro.split('staysWords(android)').length > 2, 'on the first page about it and in the full introduction');
  assert.ok(kept.includes('staysWords(android)'));
  for (const code of [intro, kept, settings]) {
    assert.doesNotMatch(shown(code), /nothing leaves|never leaves (my|the) phone|is sent anywhere|no cloud|\bserver\b|under the hood|in my hands|gone when I say/i);
  }
});

test("What's kept says who can read it, points to the lock, and says other people's words are here", () => {
  assert.match(kept, /Anyone who can open my phone can read this/);
  assert.match(kept, /lock in Settings/);
  assert.match(kept, /Other people's words are here too/);
});

test('starting over says my own notes, people and numbers go too, in Settings and in the question', () => {
  for (const word of ['notes to myself', 'answers', 'people', 'numbers', 'photos and files stay']) assert.ok(START_OVER.includes(word), word);
  assert.equal(shown(settings).split('START_OVER').length, 4, 'imported, asked, and said');
});
