// Three things that could hurt (Dec 24, 2026): a baby that didn't come, someone I'm no longer with, someone who has died.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { myPeopleList } from '../src/core/about.ts';
import { hardDay } from '../src/core/hardday.ts';
import { letGo } from '../src/core/letgo.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { isQuiet, quietKept, warmOfGone, withEx } from '../src/core/people.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { HEAVY, mayMention, memories } from '../src/core/thisday.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const top = (title: string) => {
  const notes: Note[] = [{ id: 'n', date: '2023-05-20', title, note: '' }];
  return memories(buildLife(photos, notes, [], towns, files), '2026-05-20', () => undefined, files.replies, {}).cards[0].title;
};

test('a note about a baby on the way never leads Today', () => {
  for (const words of ['Miscarried today', 'I miscarried', 'We had a miscarriage', 'Baby due', 'Due date', '12 week scan', '20-week scan', 'First ultrasound', 'Pregnant!', 'We lost the baby', 'IVF, day 5', 'First chemo', 'Выкидыш', 'Беременна', 'УЗИ, 12 недель'])
    assert.notEqual(top(words), words, words);
  // what only sounds like it stays
  for (const words of ['Scanned old photos', 'Rent is due', 'Baby shower for Anna', 'Week 12 of the course', 'Узнала про работу'])
    assert.equal(HEAVY.test(words), false, words);
  assert.equal(top('Baby shower for Anna'), 'Baby shower for Anna');
});

test('"my ex" ticks "Keep out of Today", also when I wrote it long ago, and a tick I take off stays off', () => {
  const name = 'Leo Hart';
  const is = (words: string): Mine => ({ [mineKey.personIs(name)]: words });
  const change = (mine: Mine, on: boolean): Mine => Object.fromEntries(Object.entries({ ...mine, ...Object.fromEntries(quietKept(withEx(mine), name, on, '2027-01-05')) }).filter(([, words]) => words !== null)) as Mine;
  for (const words of ['my ex', 'my ex-boyfriend', 'мой бывший', 'бывший муж']) assert.ok(isQuiet(withEx(is(words)), name), words);
  for (const words of ['my boyfriend', 'my friend from school', 'an example to me', 'my ex-boss', 'бывший коллега', 'бывшая соседка']) assert.ok(!isQuiet(withEx(is(words)), name), words);
  // taken off, it stays off, and I can tick it again
  const off = change(is('my ex'), false);
  assert.ok(!isQuiet(withEx(off), name));
  assert.ok(isQuiet(withEx(change(off, true)), name));
  // the tick goes with the words, unless I ticked it myself
  assert.ok(!isQuiet(withEx({ ...is('my ex'), ...is('my friend') }), name));
  assert.ok(isQuiet(withEx({ ...change(is('my friend'), true) }), name));
  // nothing is added to what is kept
  const kept = is('my ex');
  withEx(kept);
  assert.deepEqual(Object.keys(kept), [mineKey.personIs(name)]);
});

test('someone I call my ex is never offered on a hard day, and never leads Today', () => {
  const life = buildLife(photos, [], [], towns, files);
  const mine = withEx({ [mineKey.personIs('Leo Hart')]: 'my ex' });
  const offered = (words: Mine) => {
    const page = hardDay(life, words, '2026-05-20', {});
    return [page.first, ...page.others].map((person) => person?.name);
  };
  assert.ok(offered({}).includes('Leo Hart'));
  assert.ok(!offered(mine).includes('Leo Hart'));
  assert.ok(offered(mine)[0]);
  assert.ok(mayMention(mine, 'Coffee with Anna') && !mayMention(mine, 'Coffee with Leo'));
});

test('the page of someone who has died keeps their warm words and no question', () => {
  const said = ['Love you, sweetheart', 'How are you, sweetheart?', 'When are you coming, my dear??', 'Miss you ❤️?', 'Happy birthday, my dear!'].map((words) => ({ said: words }) as never);
  assert.deepEqual(warmOfGone(said).map((one: { said: string }) => one.said), ['Love you, sweetheart', 'Happy birthday, my dear!']);
});

test('"Don\'t show me Leo any more" points to the box on Leo\'s page, never to a count of our messages', () => {
  const people = buildLife(photos, [], [], towns, files).people;
  const at = (words: string, mine: Mine = {}) => letGo(words, people, mine);
  for (const words of ["Don't show me Leo any more", 'Stop showing me Leo', 'I broke up with Leo', 'Leo and I split up', 'Leo left me', 'Hide Leo', 'Не показывай мне больше Leo', 'Я рассталась с Leo'])
    assert.equal(at(words)?.person, 'Leo Hart', words);
  assert.match(at('Hide Leo')?.say ?? '', /Don’t bring Leo up/);
  assert.match(at('Hide Leo', { [mineKey.personQuiet('Leo Hart')]: 'yes' })?.say ?? '', /anymore/);
  // a question, a game, a place, or someone who has died: not this answer
  for (const words of ['When did I break up with Leo?', 'Did Leo and I split up?', 'Leo left me a note', 'Hide and seek with Leo', 'Stop showing me photos of Berlin', 'Stop by at the bakery with Leo'])
    assert.equal(at(words), null, words);
  assert.equal(at('Hide Leo', { [mineKey.personGone('Leo Hart')]: 'yes' }), null);
});

test('"My people" on Me doesn\'t guess someone I call my ex, and keeps them when I chose them myself', () => {
  const life = buildLife(photos, [], [], towns, files);
  const mine = (words: Mine) => myPeopleList(life, words, '2026-05-20').map((person) => person.name);
  const ex = { [mineKey.personIs('Leo Hart')]: 'my ex' };
  assert.ok(mine({}).includes('Leo Hart'));
  assert.ok(!mine(ex).includes('Leo Hart'));
  assert.ok(mine({ ...ex, [mineKey.personClose('Leo Hart')]: 'yes' }).includes('Leo Hart'));
});
