// One line out of a new file that made somebody laugh (src/core/funny.ts): only when they laughed right after it, or I did in a post
// or note of mine, and never something hard, secret or from a time I keep apart. Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mayLaugh, whatIsFunny } from '../src/core/funny.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { FileLife } from '../src/core/readers.ts';

type Line = [day: string, mine: boolean, words: string];
function files(chats: Record<string, Line[]>, add: (files: FileLife) => void = () => {}): FileLife {
  const out = new FileLife();
  for (const [name, lines] of Object.entries(chats)) out.conversation(name, lines.map(([day, mine, words]) => [day, mine, words, null]));
  add(out);
  return out;
}
const none = new FileLife();
const found = (now: FileLife, before = none) => whatIsFunny(before, now).map(({ who, day, text }) => [who, day, text]);
const PLANT: Line[] = [['2019-05-04', false, 'Did you buy the plant?'], ['2019-05-04', true, 'I came for one plant and left with eleven'], ['2019-05-04', false, 'Hahahaha of course'], ['2019-05-04', true, 'They have names already']];

test('what they laughed at right after I wrote it', () => {
  assert.deepEqual(found(files({ 'Daniel Ross': PLANT })), [['Daniel Ross', '2019-05-04', 'I came for one plant and left with eleven']]);
  for (const laugh of ['😂😂😂', 'ahahaha', 'LOL', 'omg hahaha', 'ахахаха', 'ржу', 'lmao you did not']) assert.equal(found(files({ Zoe: [PLANT[0], PLANT[1], ['2019-05-04', false, laugh], PLANT[3]] })).length, 1, laugh);
  // the next day still counts, a week later it is about something else
  assert.equal(found(files({ Zoe: [PLANT[0], PLANT[1], ['2019-05-05', false, 'hahaha'], ['2019-05-05', true, 'Not funny at all']] })).length, 1);
  assert.equal(found(files({ Zoe: [PLANT[0], PLANT[1], ['2019-05-12', false, 'hahaha'], ['2019-05-12', true, 'What is so funny?']] })).length, 0);
});

test('nothing is called funny that nobody laughed at', () => {
  for (const answer of ['Of course', 'My boss fell off a chair hahaha', 'Haha ok', 'Hahaha', 'Lola is here'].filter((words) => words !== 'Hahaha')) assert.equal(found(files({ Zoe: [PLANT[0], PLANT[1], ['2019-05-04', false, answer], PLANT[3]] })).length, 0, answer);
  // another line of theirs stands between, with no answer of mine: maybe they laughed at that one
  const between = files({ Zoe: [PLANT[0], PLANT[1], ['2019-05-04', false, 'hahaha'], PLANT[3]] }, (out) => out.said.push(['2019-05-04', 'Zoe', 'Zoe', 'My boss fell off a chair']));
  assert.equal(found(between).length, 0);
});

test('my own posts and notes, when I laughed in them', () => {
  const now = files({}, (out) => {
    out.posts.set('2014-03', [['2014-03-08', 'Facebook', 'Bought a cactus because cacti forgive, hahaha'], ['2014-03-09', 'Facebook', 'Bought a second cactus today']]);
    out.kept.set('2015-06', [['2015-06-02', 'Never let me near a hardware store again 😂']]);
  });
  assert.deepEqual(found(now).map(([who, day]) => [who, day]).sort(), [[null, '2014-03-08'], [null, '2015-06-02']]);
});

test('only what is new in the file', () => {
  const had = files({ 'Daniel Ross': PLANT });
  assert.deepEqual(found(files({ 'Daniel Ross': PLANT }), had), []);
  assert.equal(found(files({ 'Daniel Ross': PLANT, Zoe: [['2020-01-02', false, 'Where are you?'], ['2020-01-02', true, 'Locked in the bathroom with a very calm cat'], ['2020-01-02', false, '😂😂'], ['2020-01-02', true, 'Send help']] }), had).length, 1);
});

test('never something hard or to keep secret, and nobody I keep out', () => {
  for (const words of ['Grandpa died and I dropped the cake', 'My password is plant1234 for the shop', 'Look at https://example.com/plants now please', 'ok']) {
    assert.deepEqual(found(files({ Zoe: [PLANT[0], ['2019-05-04', true, words], ['2019-05-04', false, 'hahaha'], PLANT[3]] })), [], words);
  }
  const all = whatIsFunny(none, files({ 'Daniel Ross': PLANT }));
  const may = (mine: Mine, moods: FileLife['moods'] = new Map()) => mayLaugh(all, mine, moods).length;
  assert.equal(may({}), 1);
  assert.equal(may({ [mineKey.personGone('Daniel Ross')]: 'yes' }), 0, 'he has died');
  assert.equal(may({ [mineKey.personQuiet('Daniel Ross')]: 'yes' }), 0, 'I keep him out');
  assert.equal(may({ [mineKey.care('2019')]: 'yes' }), 0, 'a year I handle with care');
});

test('shouting is no laughing', () => {
  assert.equal(found(files({ Zoe: [PLANT[0], PLANT[1], ['2019-05-04', false, 'Ору на детей, перезвоню позже'], PLANT[3]] })).length, 0);
  assert.equal(found(files({ Zoe: [PLANT[0], PLANT[1], ['2019-05-04', false, 'ору!!!'], PLANT[3]] })).length, 1);
  assert.equal(found(files({}, (out) => out.posts.set('2024-05', [['2024-05-04', 'Facebook', 'Третий день ору на детей из-за уроков']]))).length, 0);
});
