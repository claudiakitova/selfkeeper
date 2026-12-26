// One person under two names (src/core/same.ts), with the made-up life of Irene: suggestions, joining, marks, undo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { sameOff, setSameOff } from '../src/core/comesup.ts';
import { buildLife, type Person } from '../src/core/life.ts';
import { mineKey, withMine, type Mine, wayBack } from '../src/core/mine.ts';
import { alsoCalled, isClose, isGone, isOff, isQuiet, offPeople, phoneOf, whoIs } from '../src/core/people.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import {
  alreadyNamed,
  betterName,
  directlyJoined,
  hideJoined,
  isHandle,
  joinedInto,
  joining,
  joins,
  joinSame,
  keptName,
  joiningAll,
  laterKey,
  skipKey,
  likelyPairs,
  sounds,
  maybeGone,
  nameWords,
  namedHere,
  nameTyped,
  namesKey,
  notSameKey,
  otherNames,
  parting,
  questionsIn,
  renaming,
  saidAbout,
  sameKey,
  sameLine,
  oneQuestion,
  sameSuggestions,
  joinWords,
  suggestWords,
  worthAsking,
  sameText,
  withMaybeGone,
} from '../src/core/same.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));

const person = (name: string, messages = 10): Person => ({ name, first: '2021-01-01', last: '2024-01-01', messages, mine: 5, busiest: '2021', group: name.endsWith(' (group)') });
const names = (people: string[]) => likelyPairs(people.map((n) => person(n)));
const has = (pairs: { keep: string; join: string }[], a: string, b: string) => pairs.some((p) => (p.keep === a && p.join === b) || (p.keep === b && p.join === a));
const apply = (mine: Mine, writes: [string, string | null][]) => writes.reduce((m, [key, words]) => withMine(m, key, words), mine);

/** Irene's chats: Leo in WhatsApp as "Leo Hart" and on Instagram as "Leo H.", Anna on Instagram as a handle. */
function ireneFiles(): FileLife {
  const files = new FileLife();
  const say = (day: string, who: string, n: number, mine = false) => {
    for (let i = 0; i < n; i++) files.message(day, who, mine);
  };
  say('2021-03-14', 'Leo Hart', 3);
  say('2021-03-20', 'Leo Hart', 2, true);
  say('2023-07-02', 'Leo Hart', 4);
  say('2020-11-05', 'Leo H.', 2); // earlier than Leo Hart's first
  say('2023-07-10', 'Leo H.', 1, true); // the same month as Leo Hart's
  say('2025-01-03', 'Leo H.', 1); // later than his last
  say('2022-05-01', 'Anna Berg', 6);
  say('2022-05-02', 'anna.berg.design', 2);
  say('2022-05-02', 'Book club (group)', 5);
  files.replies.push(['2021-03-20', 'Leo Hart', 'Coffee?', 'Yes, at ten']);
  files.replies.push(['2023-07-10', 'Leo H.', 'Did you see the photo?', 'I did, it made me laugh']);
  return files;
}

// ---------- suggestions ----------

test('a name and the same name with a surname, an initial or a handle with the surname are suggested', () => {
  const pairs = names(['Leo Hart', 'Leo H.', 'Anna Berg', 'anna.berg.design', 'Sofia Lind', 'Sofia', 'Daniel Ross', 'aberg_studio']);
  assert.ok(has(pairs, 'Leo Hart', 'Leo H.'));
  assert.ok(has(pairs, 'Anna Berg', 'anna.berg.design'));
  assert.ok(has(pairs, 'Sofia Lind', 'Sofia'));
  assert.ok(has(pairs, 'Anna Berg', 'aberg_studio'), 'a handle with her last name that starts with her first letter');
});

test('short forms meet: Anya is Anna, Dan is Daniel; accents and case do not matter', () => {
  const pairs = names(['Anna Berg', 'Anya Berg', 'Daniel Ross', 'dan ross', 'José Lind', 'Jose L.']);
  assert.ok(has(pairs, 'Anna Berg', 'Anya Berg'));
  assert.ok(has(pairs, 'Daniel Ross', 'dan ross'));
  assert.ok(has(pairs, 'José Lind', 'Jose L.'));
  assert.deepEqual(nameWords('José María'), ['jose', 'maria']);
});

test('who is not suggested: two surnames that differ, a group, a stranger handle, an unknown name', () => {
  const pairs = names(['Anna Berg', 'Anna Smith', 'Leo Hart', 'Leo (group)', 'pixel_and_me', 'an unknown number', 'Mom', 'Grandpa']);
  assert.ok(!has(pairs, 'Anna Berg', 'Anna Smith'));
  assert.ok(!pairs.some((p) => p.keep.endsWith('(group)') || p.join.endsWith('(group)')));
  assert.ok(!pairs.some((p) => p.keep === 'pixel_and_me' || p.join === 'pixel_and_me'));
  assert.ok(!pairs.some((p) => p.join.startsWith('an unknown')));
  assert.equal(pairs.length, 0);
});

test('a bare first name that fits too many people is not suggested', () => {
  const pairs = names(['Anna', 'Anna Berg', 'Anna Smith', 'Anna Kim', 'Anna Lee']);
  assert.equal(pairs.length, 0);
  assert.ok(has(names(['Anna', 'Anna Berg', 'Anna Smith']), 'Anna', 'Anna Berg'));
});

test('the name kept is a name over a handle, then the one I wrote with more', () => {
  const [pair] = likelyPairs([person('anna.berg.design', 900), person('Anna Berg', 10)]);
  assert.deepEqual(pair, { keep: 'Anna Berg', join: 'anna.berg.design' });
  const [second] = likelyPairs([person('Sofia', 500), person('Sofia Lind', 3)]);
  assert.deepEqual(second, { keep: 'Sofia', join: 'Sofia Lind' });
  // a last name cut to its initial is not the one to keep, and with as many messages the longer name stays
  assert.deepEqual(likelyPairs([person('Leo H.', 900), person('Leo Hart', 10)])[0], { keep: 'Leo Hart', join: 'Leo H.' });
  assert.deepEqual(names(['Sofia', 'Sofia Lind'])[0], { keep: 'Sofia Lind', join: 'Sofia' });
  assert.ok(isHandle('pixel_and_me') && isHandle('leohart') && !isHandle('Leo Hart') && !isHandle('Mom'));
});

test('a service before the name is not a part of it', () => {
  const all = [person('Leo', 900), person('Leo HART', 2), person('Instagram · Leo Hart', 90), person('LinkedIn · Leo Hart', 9)];
  const pairs = likelyPairs(all);
  for (const other of ['Leo HART', 'Instagram · Leo Hart', 'LinkedIn · Leo Hart']) assert.ok(pairs.some((p) => p.keep === 'Leo' && p.join === other), other);
  assert.ok(has(pairs, 'Instagram · Leo Hart', 'LinkedIn · Leo Hart'));
  assert.deepEqual(names(['Instagram · anna.berg.design', 'Anna Berg']), [{ keep: 'Anna Berg', join: 'Instagram · anna.berg.design' }]);
  // the service itself is no first name, and several names, a listing or a closed account are not one person
  assert.equal(names(['Instagram · Anna Berg', 'Instagram · Leo Hart', 'Instagram', 'LinkedIn · Leo Hart, Tom Lee', 'Facebook Marketplace · Leo · a lamp', 'Instagram · deleted account (May 2024)', 'X · unknown']).length, 0);
});

test('a No is remembered, the dead are never paired with the living, Later waits a month', () => {
  const pairs = names(['Leo Hart', 'Leo H.', 'Sofia Lind', 'Sofia']);
  assert.equal(sameSuggestions(pairs, {}, '2026-12-23').length, 2);
  const no = withMine({}, notSameKey('Leo H.', 'Leo Hart'), 'yes');
  assert.deepEqual(sameSuggestions(pairs, no, '2026-12-23').map((p) => p.keep), ['Sofia Lind']);
  assert.equal(notSameKey('a', 'b'), notSameKey('b', 'a'));
  const gone = withMine({}, mineKey.personGone('Sofia'), 'March 2024');
  assert.deepEqual(sameSuggestions(pairs, gone, '2026-12-23').map((p) => p.keep), ['Leo Hart']);
  const bothGone = withMine(gone, mineKey.personGone('Sofia Lind'), 'yes');
  assert.equal(sameSuggestions(pairs, bothGone, '2026-12-23').length, 2);
  const put = withMine({}, laterKey('Sofia', 'Sofia Lind'), '2026-12-23');
  assert.deepEqual(sameSuggestions(pairs, put, '2027-01-10').map((p) => p.keep), ['Leo Hart']);
  assert.equal(sameSuggestions(pairs, put, '2027-01-22').length, 2);
});

test('a pair I skipped is never asked about again, and nothing is said about whether they are one person', () => {
  const pairs = names(['Leo Hart', 'Leo H.', 'Sofia Lind', 'Sofia']);
  const skipped = withMine({}, skipKey('Leo H.', 'Leo Hart'), '2026-12-25');
  assert.deepEqual(sameSuggestions(pairs, skipped, '2026-12-25').map((p) => p.keep), ['Sofia Lind']);
  assert.deepEqual(sameSuggestions(pairs, skipped, '2036-12-25').map((p) => p.keep), ['Sofia Lind']);
  assert.equal(skipKey('a', 'b'), skipKey('b', 'a'));
  // it isn't a No: a newer copy of one chat may still bring them together
  assert.equal(saidAbout(skipped).apart('Leo H.', 'Leo Hart'), false);
  assert.equal(saidAbout(withMine({}, notSameKey('Leo H.', 'Leo Hart'), 'yes')).apart('Leo H.', 'Leo Hart'), true);
  // nor when one of the two is joined to a third name since
  const joinedOne = withMine(withMine({}, skipKey('Leo H.', 'Instagram · Leo Hart'), '2026-12-25'), sameKey('Instagram · Leo Hart'), 'Leo Hart');
  assert.deepEqual(sameSuggestions(pairs, joinedOne, '2026-12-25').map((p) => p.keep), ['Sofia Lind']);
  // and I can still join them on a page
  assert.deepEqual([...joins(apply(skipped, joining(skipped, 'Leo H.', 'Leo Hart')))], [['Leo H.', 'Leo Hart']]);
});

test('nobody I took off People is asked about, and the one they are joined to stays on', () => {
  const pairs = names(['Leo Hart', 'Leo H.', 'Sofia Lind', 'Sofia']);
  const off = apply({}, offPeople({}, 'Leo H.', true));
  assert.deepEqual(sameSuggestions(pairs, off, '2026-12-25').map((p) => p.keep), ['Sofia Lind']);
  const both = apply(off, joining(off, 'Leo H.', 'Leo Hart'));
  assert.deepEqual([isOff(both, 'Leo Hart'), isQuiet(both, 'Leo Hart')], [false, false]);
  // another name for someone who is off: still off
  assert.equal(isOff(apply(off, renaming(off, 'Leo H.', 'Nobody I know')), 'Nobody I know'), true);
});

test('one person with several names is one question, and one answer settles it', () => {
  const all = [person('Leo', 900), person('Leo HART', 2), person('Instagram · Leo Hart', 90), person('LinkedIn · Leo Hart', 9), person('Sofia Lind', 5), person('Sofia', 3)];
  const pairs = likelyPairs(all);
  const question = oneQuestion(sameSuggestions(pairs, {}, '2026-12-23'));
  assert.equal(question?.keep, 'Leo');
  assert.deepEqual([...(question?.join ?? [])].sort(), ['Instagram · Leo Hart', 'Leo HART', 'LinkedIn · Leo Hart']);
  // yes: every name is Leo, with what I said about any of them
  let mine: Mine = withMine({}, mineKey.personIs('LinkedIn · Leo Hart'), 'my partner');
  mine = apply(mine, joiningAll(mine, question!.join, question!.keep));
  assert.deepEqual([...joins(mine).values()], ['Leo', 'Leo', 'Leo']);
  assert.equal(mine[mineKey.personIs('Leo')], 'my partner');
  // Undo puts every key back as it was
  const before = withMine({}, mineKey.personIs('LinkedIn · Leo Hart'), 'my partner');
  assert.deepEqual(apply(mine, wayBack(before, joiningAll(before, question!.join, question!.keep))), before);
  // two bare first names are never put together with a third
  assert.deepEqual(oneQuestion(likelyPairs([person('Anna Berg', 9), person('Anna', 3)])), { keep: 'Anna Berg', join: ['Anna'] });
  assert.equal(oneQuestion([]), null);
});

test('a name with only one or two messages is not asked about, unless its card is asked anyway', () => {
  const people = [person('Leo Hart', 900), person('Leo H.', 2), person('Sofia Lind', 40), person('Sofia', 3), person('Anna Berg', 1), person('aberg', 1)];
  const count = (list: Person[]) => (name: string) => list.find((p) => p.name === name)?.messages ?? 0;
  const pairs = likelyPairs(people);
  assert.equal(pairs.length, 3);
  assert.deepEqual(worthAsking(pairs, count(people)), [{ keep: 'Sofia Lind', join: 'Sofia' }]);
  // spelled the same as a name I am asked about: on that card too, so one answer settles both
  const more = [person('Leo', 900), person('Leo HART', 2), person('Instagram · Leo Hart', 90)];
  const question = oneQuestion(worthAsking(sameSuggestions(likelyPairs(more), {}, '2026-12-25'), count(more)));
  assert.deepEqual([question?.keep, [...(question?.join ?? [])].sort()], ['Leo', ['Instagram · Leo Hart', 'Leo HART']]);
  assert.deepEqual(worthAsking([], () => 0), []);
});

test('a No holds after one of the two is joined to a third name', () => {
  const pairs = likelyPairs([person('Leo Hart', 900), person('Leo H.', 5)]);
  const mine = withMine(withMine({}, notSameKey('Leo H.', 'Instagram · Leo Hart'), 'yes'), sameKey('Instagram · Leo Hart'), 'Leo Hart');
  assert.equal(sameSuggestions(pairs, mine, '2026-12-23').length, 0);
});

test('1,200 people: suggestions are found fast and only for likely pairs', () => {
  const first = ['Anna', 'Leo', 'Sofia', 'Daniel', 'Irene', 'Ivan', 'Olga', 'Tom', 'Kate', 'Sam'];
  const people: Person[] = [];
  for (let i = 0; i < 1200; i++) people.push(person(`${first[i % first.length]} Surname${i}`, i));
  people.push(person('leo.surname1.photos'), person('Leo S.'));
  const t = performance.now();
  const pairs = likelyPairs(people);
  assert.ok(performance.now() - t < 500);
  assert.ok(has(pairs, 'Leo Surname1', 'leo.surname1.photos'));
  assert.ok(!pairs.some((p) => p.join === 'Leo S.' || p.keep === 'Leo S.'), 'Leo S. could be any of 120 Leos');
  assert.ok(!has(pairs, 'Leo Surname1', 'Leo Surname11'));
});

// ---------- joining ----------

test('joined, they are one person: counts add up, first and last days, talk per month, replies, the year line', () => {
  const files = ireneFiles();
  const mine = withMine({}, sameKey('Leo H.'), 'Leo Hart');
  const joined = joinSame(files, sameText(mine));
  assert.ok(!joined.people.has('Leo H.'));
  assert.deepEqual(joined.people.get('Leo Hart'), { first: '2020-11-05', last: '2025-01-03', messages: 13, mine: 3 });
  assert.equal(joined.talk.get('2023-07')?.get('Leo Hart'), 5);
  assert.ok(!joined.talk.get('2023-07')?.has('Leo H.'));
  assert.equal(joined.talk.get('2020-11')?.get('Leo Hart'), 2);
  assert.deepEqual(joined.replies.map((r) => r[1]), ['Leo Hart', 'Leo Hart']);
  // what was given is never changed
  assert.ok(files.people.has('Leo H.'));
  assert.equal(files.talk.get('2023-07')?.get('Leo Hart'), 4);
  assert.equal(files.replies[1][1], 'Leo H.');

  const life = buildLife([], [], [], towns, joined);
  const before = buildLife([], [], [], towns, files);
  assert.equal(life.people.length, before.people.length - 1);
  assert.equal(life.messages, before.messages);
  assert.equal(life.people.find((p) => p.name === 'Leo Hart')?.messages, 13);
  assert.match(life.years.find((y) => y.year === '2023')?.line ?? '', /Leo Hart/);
});

test('nothing joined: the same files back; a group chat is never joined', () => {
  const files = ireneFiles();
  assert.equal(joinSame(files, sameText({})), files);
  const group = withMine({}, sameKey('Book club (group)'), 'Anna Berg');
  assert.equal(sameText(group), '');
  assert.equal(joinSame(files, sameText(group)), files);
  assert.deepEqual(joining({}, 'Book club (group)', 'Anna Berg'), []);
});

test('chains follow to the end; a loop joins nobody', () => {
  const mine = { [sameKey('aberg_studio')]: 'anna.berg.design', [sameKey('anna.berg.design')]: 'Anna Berg' };
  assert.equal(joins(mine).get('aberg_studio'), 'Anna Berg');
  assert.equal(keptName(mine, 'aberg_studio'), 'Anna Berg');
  assert.deepEqual(joinedInto(mine, 'Anna Berg'), ['aberg_studio', 'anna.berg.design']);
  assert.deepEqual(directlyJoined(mine, 'Anna Berg'), ['anna.berg.design']);
  assert.equal(joins({ [sameKey('A')]: 'B', [sameKey('B')]: 'A' }).size, 0);
  // a name joined to one in a loop stays with that one
  assert.deepEqual([...joins({ [sameKey('A')]: 'B', [sameKey('B')]: 'A', [sameKey('C')]: 'A' })], [['C', 'A']]);
  // joining into a name that is itself joined goes to where it shows
  assert.deepEqual(joining(mine, 'Leo H.', 'anna.berg.design').at(-1), [sameKey('Leo H.'), 'Anna Berg']);
});

// ---------- my words follow the kept name ----------

test('marks follow the kept name; the kept name wins a conflict; the joined name\'s own words are hidden, not lost', () => {
  let mine: Mine = {};
  mine = withMine(mine, mineKey.personIs('Leo Hart'), 'my friend from the climbing gym');
  mine = withMine(mine, mineKey.personIs('Leo H.'), 'Leo on Instagram');
  mine = withMine(mine, mineKey.personClose('Leo H.'), 'yes');
  mine = withMine(mine, mineKey.personQuiet('Leo H.'), 'yes');
  const writes = joining(mine, 'Leo H.', 'Leo Hart');
  mine = apply(mine, writes);
  const shown = hideJoined(mine, sameText(mine));
  assert.equal(whoIs(shown, 'Leo Hart'), 'my friend from the climbing gym');
  assert.ok(isClose(shown, 'Leo Hart'));
  assert.ok(isQuiet(shown, 'Leo Hart'));
  assert.ok(!isClose(shown, 'Leo H.'));
  assert.equal(whoIs(shown, 'Leo H.'), null);
  assert.ok(!Object.keys(shown).some((key) => key.startsWith('person:Leo H.:')));
  // taking off a mark on the kept page takes it off: nothing hidden brings it back
  const unticked = withMine(mine, mineKey.personClose('Leo Hart'), null);
  assert.ok(!isClose(hideJoined(unticked, sameText(unticked)), 'Leo Hart'));
  const plain = { a: 'b' };
  assert.equal(hideJoined(plain, ''), plain);
});

test('someone I said has died, joined by hand to another name: the kept name has died too', () => {
  let mine: Mine = withMine({}, mineKey.personGone('Grandpa'), 'March 2024');
  mine = apply(mine, joining(mine, 'Grandpa', 'Grandpa Novak'));
  assert.ok(isGone(hideJoined(mine, sameText(mine)), 'Grandpa Novak'));
});

test('who may be someone who died: likely names only, and not a first name that could be anyone', () => {
  const left = (gone: string, people: string[], mine: Mine = {}) => {
    const life = { ...buildLife([], [], [], towns, new FileLife()), people: people.map((name) => person(name)) };
    const seen = withMaybeGone(withMine(mine, mineKey.personGone(gone), 'yes'), life);
    return people.filter((name) => maybeGone(seen, name));
  };
  assert.deepEqual(left('Anna Berg', ['Anna Berg', 'Anna Smith', 'Anya', 'anna.berg.design', 'Anna (group)', 'Leo']), ['Anya', 'anna.berg.design']);
  assert.deepEqual(left('Anna', ['Anna', 'Anna Berg', 'Anna Smith']), ['Anna Berg', 'Anna Smith']);
  assert.deepEqual(left('Anna', ['Anna Berg', 'Anna Smith', 'Anna Lind', 'Anna Ross']), []);
  assert.deepEqual(left('Anna Berg', ['Anna', 'Anna Smith', 'Anna Lind', 'Anna Ross', 'Anna Hall']), ['Anna']);
  assert.deepEqual(left('Anna Berg', ['Anna'], { [notSameKey('Anna', 'Anna Berg')]: 'yes' }), []);
  assert.deepEqual(left('Book club (group)', ['Book']), []);
});

// ---------- undo ----------

test('"These are two different people": each is back with their own messages and words', () => {
  const files = ireneFiles();
  let mine: Mine = withMine({}, mineKey.personIs('Leo H.'), 'Leo on Instagram');
  mine = apply(mine, joining(mine, 'Leo H.', 'Leo Hart'));
  assert.equal(whoIs(hideJoined(mine, sameText(mine)), 'Leo Hart'), 'Leo on Instagram');
  const apart = part(mine, 'Leo H.');
  assert.equal(sameText(apart), '');
  const back = joinSame(files, sameText(apart));
  assert.equal(back, files);
  assert.equal(back.people.get('Leo H.')?.messages, 4);
  assert.equal(whoIs(hideJoined(apart, sameText(apart)), 'Leo H.'), 'Leo on Instagram');
  assert.deepEqual(directlyJoined(apart, 'Leo Hart'), []);
});

/** The store after "These are two different people", from what the screens see (the joined name's words hidden). */
const part = (mine: Mine, joined: string) => parting(hideJoined(mine, sameText(mine)), joined).reduce((m, [key, words]) => withMine(m, key, words), mine);

test('the number I typed under the other name is found under the kept one, and parting gives each their own back', () => {
  let mine: Mine = withMine({}, mineKey.personPhone('Leo H.'), '+1 202 555 0143');
  mine = withMine(mine, namesKey('Leo H.'), 'Lion');
  const before = mine;
  mine = apply(mine, joining(mine, 'Leo H.', 'Leo Hart'));
  const shown = hideJoined(mine, sameText(mine));
  assert.equal(phoneOf(shown, 'Leo Hart'), '+1 202 555 0143');
  assert.deepEqual(alsoCalled(shown, 'Leo Hart'), ['Lion']);
  assert.equal(phoneOf(shown, 'Leo H.'), null); // listed once
  // apart: nothing lost, and Leo Hart is not left with another person's number
  const apart = { [notSameKey('Leo H.', 'Leo Hart')]: 'yes' }; // and I'm not asked about them again
  assert.deepEqual(part(mine, 'Leo H.'), { ...before, ...apart });
  // a number I typed after the join is Leo Hart's own and stays
  const typed = withMine(mine, mineKey.personPhone('Leo Hart'), '+1 202 555 0199');
  assert.equal(phoneOf(part(typed, 'Leo H.'), 'Leo Hart'), '+1 202 555 0199');
  assert.equal(phoneOf(part(typed, 'Leo H.'), 'Leo H.'), '+1 202 555 0143');
  // both had one: the page I keep keeps its own, the other waits
  let both = withMine(before, mineKey.personPhone('Leo Hart'), '030 1234');
  const own = both;
  both = apply(both, joining(both, 'Leo H.', 'Leo Hart'));
  assert.equal(phoneOf(hideJoined(both, sameText(both)), 'Leo Hart'), '030 1234');
  assert.deepEqual(part(both, 'Leo H.'), { ...own, ...apart });
});

test('two names joined by mistake, one of them of someone who has died: parting brings the living one back', () => {
  let mine: Mine = withMine({}, mineKey.personGone('Sofia'), 'March 2024');
  mine = apply(mine, joining(mine, 'Sofia', 'Sofia Lind'));
  mine = part(mine, 'Sofia');
  assert.ok(isGone(mine, 'Sofia') && !isGone(mine, 'Sofia Lind'));
});

// ---------- the words on screen ----------

test('the words: one line per name, which name it will show, no em dashes', () => {
  assert.equal(sameLine({ messages: 1122, first: '2021-03-14', last: '2025-08-28' }), '1,122 messages, 2021 to 2025');
  assert.equal(sameLine({ messages: 1, first: '2024-02-01', last: '2024-05-01' }), '1 message, in 2024');
  const words = joinWords('Leo Hart', 'Leo H.');
  assert.equal(words.keepHere, 'Show as Leo Hart');
  assert.equal(words.keepOther, 'Show as Leo H.');
  assert.equal(suggestWords({ keep: 'Anna Berg', join: 'anna.berg.design' }), "If they are one person, I'll see them as Anna Berg.");
  for (const line of [words.line, suggestWords({ keep: 'a', join: 'b' })]) assert.ok(!line.includes('\u2014') && !line.includes('!'));
});

// ---------- another name for someone ----------

const write = (mine: Mine, words: [string, string | null][]) => words.reduce((m, [key, said]) => withMine(m, key, said), mine);
const shownAs = (mine: Mine) => hideJoined(mine, sameText(mine));

test('a new name shows everywhere, with all my words, and the chat keeps the name it has', () => {
  const files = ireneFiles();
  let mine: Mine = withMine(withMine({}, mineKey.personIs('Leo H.'), 'my climbing friend'), mineKey.personPhone('Leo H.'), '+1 202 555 0143');
  const before = mine;
  mine = write(mine, renaming(shownAs(mine), 'Leo H.', 'Leo Instagram'));
  const named = joinSame(files, sameText(mine));
  assert.deepEqual([named.people.has('Leo H.'), named.people.get('Leo Instagram')?.messages], [false, 4]);
  assert.equal(whoIs(shownAs(mine), 'Leo Instagram'), 'my climbing friend');
  assert.equal(keptName(mine, 'Leo H.'), 'Leo Instagram');
  assert.deepEqual(namedHere(mine, 'Leo Instagram'), ['Leo H.']);
  // changed again, with a word I said since: nothing is left under the name in between
  mine = withMine(mine, mineKey.personIs('Leo Instagram'), 'we climbed in Lisbon');
  mine = write(mine, renaming(shownAs(mine), 'Leo Instagram', 'Leo the climber'));
  assert.deepEqual([...joins(mine)], [['Leo H.', 'Leo the climber']]);
  assert.ok(!Object.keys(mine).some((key) => key.includes('Leo Instagram')) && !Object.values(mine).includes('Leo Instagram'));
  assert.equal(phoneOf(shownAs(mine), 'Leo the climber'), '+1 202 555 0143');
  // and back to what the chat says, with what I said last
  mine = write(mine, renaming(shownAs(mine), 'Leo the climber', 'Leo H.'));
  assert.deepEqual(mine, { ...before, [mineKey.personIs('Leo H.')]: 'we climbed in Lisbon' });
  assert.equal(joinSame(files, sameText(mine)), files);
});

test('someone joined to them goes along with a new name, and can still be taken apart', () => {
  let mine: Mine = withMine({}, mineKey.personPhone('Leo H.'), '+1 202 555 0143');
  mine = apply(mine, joining(mine, 'Leo H.', 'Leo Hart'));
  mine = write(mine, renaming(shownAs(mine), 'Leo Hart', 'Leo'));
  assert.equal(joinSame(ireneFiles(), sameText(mine)).people.get('Leo')?.messages, 13);
  assert.deepEqual(otherNames(shownAs(mine), new Map(), 'Leo'), ['Leo H.', 'Leo Hart']);
  assert.equal(phoneOf(shownAs(mine), 'Leo'), '+1 202 555 0143');
  const apart = part(mine, 'Leo H.');
  assert.deepEqual([...joins(apart)], [['Leo Hart', 'Leo']]);
  assert.equal(phoneOf(shownAs(apart), 'Leo'), null, 'the number was the other one\'s');
  // the name I joined can be the one to show, without a name of my own in between
  const swapped = write(mine, renaming(shownAs(mine), 'Leo', 'Leo H.'));
  assert.deepEqual([[...joins(swapped)], namedHere(swapped, 'Leo H.')], [[['Leo Hart', 'Leo H.']], []]);
});

test('a name someone else has already is asked about, not joined', () => {
  const people = ['Leo Hart', 'Leo H.', 'Anna Berg'].map((name) => person(name));
  assert.equal(alreadyNamed({}, people, 'Leo H.', 'Leo Hart')?.name, 'Leo Hart');
  assert.equal(alreadyNamed({}, people, 'Leo H.', 'leo hart')?.name, 'Leo Hart');
  assert.equal(alreadyNamed({}, people, 'Leo H.', 'Leo'), null);
  assert.equal(alreadyNamed({}, people, 'Leo H.', 'LEO H.'), null, 'the same one in other letters');
  const joinedOnce = apply({}, joining({}, 'Leo H.', 'Leo Hart'));
  assert.equal(alreadyNamed(joinedOnce, people, 'Anna Berg', 'Leo H.')?.name, 'Leo Hart');
  assert.equal(alreadyNamed(joinedOnce, people, 'Leo Hart', 'Leo H.'), null);
});

test('a name as I type it: one line, a group stays a group, nothing for nothing', () => {
  assert.equal(nameTyped('  Leo \n Hart ', false), 'Leo Hart');
  assert.equal(nameTyped('Leo (group)', false), 'Leo');
  assert.equal(nameTyped('Climbers', true), 'Climbers (group)');
  assert.equal(nameTyped('   ', true), '');
  assert.deepEqual(renaming({}, 'Leo H.', ''), []);
  assert.deepEqual(renaming({}, 'Climbing (group)', 'Climbers'), []);
  assert.deepEqual([...joins(write({}, renaming({}, 'Climbing (group)', 'Climbers (group)')))], [['Climbing (group)', 'Climbers (group)']]);
});

test('one first name on a service is the same first name, also among many of them', () => {
  assert.deepEqual(likelyPairs([person('Oliver', 90), person('Instagram · Oliver', 4)]), [{ keep: 'Oliver', join: 'Instagram · Oliver' }]);
  const crowd = ['Oliver Hart', 'Oliver Berg', 'Oliver Lind', 'Oliver Ross', 'Oliver Kim'].map((name) => person(name));
  assert.deepEqual(likelyPairs([...crowd, person('Oliver', 90), person('Instagram · Oliver', 4)]), [{ keep: 'Oliver', join: 'Instagram · Oliver' }]);
});

test('Skip hides one pair and the next one is asked about, and what is left is counted', () => {
  const two = [{ keep: 'Leo Hart', join: 'Leo H.' }, { keep: 'Anna Berg', join: 'anna.berg.design' }];
  const skipped: Mine = { [skipKey('Leo Hart', 'Leo H.')]: '2026-12-25' };
  assert.deepEqual(oneQuestion(sameSuggestions(two, {}, '2026-12-26')), { keep: 'Leo Hart', join: ['Leo H.'] });
  assert.deepEqual(oneQuestion(sameSuggestions(two, skipped, '2026-12-26')), { keep: 'Anna Berg', join: ['anna.berg.design'] });
  assert.equal(sameOff(skipped), false, 'the section stays');
  assert.equal(questionsIn([{ keep: 'Leo Hart', join: 'Leo H.' }, { keep: 'Anna Berg', join: 'anna.berg.design' }]), 2);
  assert.equal(questionsIn([]), 0);
});

test('joined by hand, the name I know them by is offered first, from whichever page I started', () => {
  const [leo, insta, cut] = [person('Leo Hart', 90), person('Instagram · Leo Hart', 400), person('Leo H.', 500)];
  for (const [here, other] of [[leo, insta], [insta, leo], [leo, cut], [cut, leo]]) assert.equal(betterName(here, other), 'Leo Hart');
  assert.equal(betterName(person('Book club (group)'), leo), 'Book club (group)');
});

test('hiding the section keeps what I answered, and it comes back as it was', () => {
  const skipped: Mine = { [skipKey('Leo Hart', 'Leo H.')]: '2026-12-25' };
  const hidden = withMine(skipped, ...setSameOff(true));
  assert.deepEqual([sameOff({}), sameOff(hidden)], [false, true]);
  assert.deepEqual(withMine(hidden, ...setSameOff(false)), skipped);
});

test('one name in two alphabets, the last name first, and Mom in two languages are asked about', () => {
  const asked = (people: string[]) => names(people).map(({ keep, join }) => [keep, join].sort().join(' = ')).sort();
  assert.deepEqual(asked(['Аня Верескова', 'Anya Vereskova', 'Marta Lind']), ['Anya Vereskova = Аня Верескова']);
  assert.deepEqual(asked(['Alexey Khokhlov', 'Алексей Хохлов']), ['Alexey Khokhlov = Алексей Хохлов']);
  assert.deepEqual(asked(['Anna Berg', 'Berg Anna']), ['Anna Berg = Berg Anna']);
  assert.deepEqual(asked(['Mom', 'Мама']), ['Mom = Мама']);
  assert.deepEqual(asked(['Игорь', 'Igor']), ['Igor = Игорь']);
  // two people, or anybody's name
  assert.deepEqual(asked(['Мария Иванова', 'Marina Ivanova']), []);
  assert.deepEqual(asked(['Игорь', 'Igor', 'Igor Lind', 'Игорь Котов']).filter((pair) => pair === 'Igor = Игорь'), []);
  assert.deepEqual(asked(['Мама Лео', 'Mom']), []);
  assert.equal(sounds('дмитрий'), sounds('dmitry'));
});
