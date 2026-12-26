// What I said about the people in my life (src/core/people.ts), with the made-up life (Irene, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { typed, withTyping } from '../src/core/about.ts';
import { records } from '../src/core/ask.ts';
import { buildLife, type Person } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { findPeople, personRowLine } from '../src/core/me.ts';
import { lately } from '../src/core/moments.ts';
import { busiestMonths, byYear, lastReplies, latelyInCare, mentions } from '../src/core/person.ts';
import { pairs, type Pair } from '../src/core/twin.ts';
import {
  beforeCall,
  goneLine,
  howWeMet,
  talkedLine,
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
  GONE_TYPING,
  diedWords,
  remembered,
  outOfCare,
  keepTheirWords,
  theirWordsKept,
  WHO_TYPING,
  whenWeTalked,
  askGone,
  asksGone,
  whoWords,
  whoSuggestions,
  alsoCalled,
  calledNames,
  dayLines,
  eachOnce,
  numberProblem,
  numberWords,
  phoneOf,
} from '../src/core/people.ts';
import { joining, namesKey } from '../src/core/same.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { quickest } from './quickest.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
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
  const offers = whoSuggestions(mentions(lines, grandpa), grandpa);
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
    whoSuggestions(made, grandpa).map((o) => o.words),
    ['Visited my grandfather, Grandpa', 'Lunch with Grandpa'],
  );
  assert.equal(whoSuggestions(made, grandpa)[1].day, '2024-01-01');
  assert.deepEqual(whoSuggestions([], grandpa), []);
  // my note "Met Leo: At Anna's birthday party." names Anna, but its line is about Leo: never offered for Anna
  const anna = who('Anna Berg');
  assert.ok(!whoSuggestions(mentions(lines, anna), anna).some((o) => o.words === 'Met Leo'));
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

test('the line that says it uses my words as I typed them, never "in on"', () => {
  assert.equal(goneLine(grandpa, 'March 2026'), 'Grandpa passed away in March 2026.');
  assert.equal(goneLine(grandpa, '2026'), 'Grandpa passed away in 2026.');
  assert.equal(goneLine(grandpa, 'on March 3, 2026.'), 'Grandpa passed away on March 3, 2026.');
  // a day is "on", a month or a year is "in", however I wrote the day
  assert.equal(goneLine(grandpa, 'March 14, 2026'), 'Grandpa passed away on March 14, 2026.');
  assert.equal(goneLine(grandpa, '14 March 2026'), 'Grandpa passed away on 14 March 2026.');
  assert.equal(goneLine(grandpa, '2026-03-14'), 'Grandpa passed away on Mar 14, 2026.');
  assert.equal(goneLine(grandpa, '2026-03'), 'Grandpa passed away in Mar 2026.');
  assert.equal(goneLine(grandpa, 'last spring'), 'Grandpa passed away last spring.');
  assert.equal(goneLine(grandpa, 'last spring'), 'Grandpa passed away last spring.');
  assert.equal(goneLine(grandpa, 'yesterday'), 'Grandpa passed away yesterday.');
  assert.equal(goneLine(grandpa, 'в марте 2026'), 'Grandpa passed away в марте 2026.');
  assert.equal(goneLine(grandpa, null), 'Grandpa has passed away.');
  assert.equal(goneLine(who('Anna Berg'), null), 'Anna has passed away.');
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
  assert.equal(words[0].day, '2025-08-16'); // written many times: once, with the newest day they wrote it
  assert.equal(new Set(words.map((w) => w.said)).size, words.length);
  assert.ok(words.some((w) => w.said === 'How are you, sweetheart?'));
  assert.ok(!words.some((w) => w.said === 'The tomatoes are ripe')); // kind, but not warm words
  const anna = theirWords(found, who('Anna Berg')).map((w) => w.said);
  assert.ok(anna.includes('I miss you'));
  assert.ok(!anna.includes('Did the bakery reopen?')); // kind, but not warm words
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
  assert.ok(theirWords(many, who('Anna Berg')).length > 0);
  const took = quickest(() => theirWords(many, who('Anna Berg')));
  assert.ok(took < 300, `took ${took} ms`);
});

test('before I call: the last thing we said and when, in sentences; both dates when my last answer is older', () => {
  const anna = who('Anna Berg');
  const last = { day: '2025-08-21', said: 'Coffee on Saturday?', reply: 'yes! the usual place at 11?' };
  const card = beforeCall({ ...anna, last: '2025-08-21' }, last, null);
  assert.equal(card.last, 'Last time, Aug 21, 2025');
  assert.equal(card.theirs, 'Anna wrote: Coffee on Saturday?');
  assert.equal(card.mine, 'I answered: yes! the usual place at 11?');
  assert.equal(card.met, null); // a line with nothing is left out
  // our last message is newer than my last answer: "last time" never claims more than the life has
  const older = beforeCall(anna, last, null);
  assert.equal(older.last, 'We last wrote on Aug 28, 2025.');
  assert.equal(older.before, 'From Aug 21, 2025:');
  assert.equal(older.theirs, 'Anna wrote: Coffee on Saturday?');
  assert.equal(card.before, null);
  // unless the last words are on this phone: then they stand there, by whoever wrote them
  const any = { day: '2025-08-28', mine: false, text: 'Any time' };
  assert.deepEqual([beforeCall(anna, last, null, any), beforeCall(anna, last, null, { ...any, mine: true })].map(({ last: top, before, theirs, mine }) => [top, before, theirs, mine]), [
    ['Last time, Aug 28, 2025', null, 'Anna wrote: Any time', null], ['Last time, Aug 28, 2025', null, null, 'I wrote: Any time']]);
  assert.equal(beforeCall(anna, last, null, { ...any, day: '2025-08-24' }).last, 'We last wrote on Aug 28, 2025.', 'and never an older one as the last');
  const none = beforeCall(anna, null, null);
  assert.equal(none.last, 'We last wrote on Aug 28, 2025.');
  assert.equal(none.theirs, null);
});

test('how we met, only when a note of mine says I met them', () => {
  const leo = howWeMet(life, who('Leo Hart'));
  assert.deepEqual(leo, { day: '2021-03-14', words: "Met Leo: At Anna's birthday party." });
  assert.equal(
    beforeCall(who('Leo Hart'), null, leo).met,
    "How we met, from my note of Mar 14, 2021: Met Leo: At Anna's birthday party.",
  );
  // the same note names Anna, but it's how I met Leo
  assert.equal(howWeMet(life, who('Anna Berg')), null);
  assert.equal(howWeMet(life, grandpa), null);
  const note = (date: string, title: string) => ({ id: date, date, title, note: '' });
  const months = (titles: [string, string][]) => new Map([['2019-01', { notes: titles.map(([d, t]) => note(d, t)) }]]) as unknown as Parameters<typeof howWeMet>[0]['months'];
  assert.equal(howWeMet({ months: months([['2019-01-05', 'Anna and I met at school']]) }, who('Anna Berg'))?.day, '2019-01-05');
  assert.equal(howWeMet({ months: months([['2019-01-05', 'met with Anna for coffee'], ['2018-02-01', 'Met Anna']]) }, who('Anna Berg'))?.day, '2018-02-01');
  assert.equal(howWeMet({ months: months([['2019-01-05', 'Met Annabel']]) }, who('Anna Berg')), null);
});

test('the numbers go into When we talked; for someone who has died, only when we wrote', () => {
  const leo = who('Leo Hart');
  assert.equal(talkedLine(leo, false), 'Since Mar 14, 2021 · 1,122 messages · last on Aug 28, 2025');
  assert.match(talkedLine(grandpa, true), /^We wrote (?:from \d{4} to \d{4}|in \d{4})\.$/);
  assert.doesNotMatch(talkedLine(grandpa, true), /message|last|\d{5}|,/);
  assert.equal(talkedLine({ first: '2021-03-14', last: '2021-09-01', messages: 40 }, true), 'We wrote in 2021.');
});

test('the page of someone who has died says the years we wrote in words, and keeps the years and months in the fold', () => {
  const years = byYear(files.talk, 'Grandpa');
  const months = busiestMonths(files.talk, 'Grandpa');
  assert.ok(years.length && months.length, 'Irene writes with Grandpa in more than one month');
  const living = whenWeTalked(grandpa, years, months, {});
  assert.equal(living.fold, true);
  assert.ok(living.years.length && living.months.length);
  const gone = whenWeTalked(grandpa, years, months, withMine({}, mineKey.personGone('Grandpa'), 'March 2026'));
  assert.deepEqual([gone.fold, gone.years, gone.months], [true, living.years, living.months]);
  assert.equal(gone.line, `We wrote from ${grandpa.first.slice(0, 4)} to ${grandpa.last.slice(0, 4)}.`);
  assert.doesNotMatch(gone.line, /\d{5}|message|,/);
});

test('after I wrote that someone died, their page asks whether to keep them with the people I remember', () => {
  const leo = { name: 'Leo Hart', group: false, short: 'Leo' };
  assert.deepEqual(askGone(leo, { day: '2026-11-21', role: null }), { said: 'On Nov 21, 2026 I wrote that Leo died.', ask: 'Keep Leo with the people I remember?', yes: 'Yes, Leo has passed away', no: 'Leo didn’t die', later: 'Not now. Leo’s page stays quiet', laterDone: 'Leo’s page stays quiet.' });
  assert.deepEqual([askGone(leo, { day: '2026-11', role: 'husband' })].map(({ said, ask, no }) => [said, ask, no]), [['In Nov 2026 I wrote that my husband died.', 'Was that Leo?', 'No, not Leo']]);
  // "Not now" is not an answer: it is asked again when I open the page a month later
  assert.equal(asksGone({}, 'Leo Hart', '2027-01-05'), true);
  const later = { [mineKey.personAskLater('Leo Hart')]: '2027-01-05' };
  assert.deepEqual(['2027-01-05', '2027-02-03', '2027-02-04'].map((day) => asksGone(later, 'Leo Hart', day)), [false, false, true]);
});

test('who someone is to me is asked in the past tense once I said they have died, everywhere it is said', () => {
  const living = whoWords('Anna', false);
  assert.deepEqual(living, { ask: 'Who is Anna to me?', field: 'Who is Anna to me', change: 'Change who Anna is to me', close: 'One of my people: Anna' });
  const gone = whoWords('Grandpa', true);
  assert.deepEqual(gone, { ask: 'Who was Grandpa to me?', field: 'Who was Grandpa to me', change: 'Change who Grandpa was to me', close: 'One of my people: Grandpa' });
  for (const words of Object.values(gone)) assert.doesNotMatch(words, /\bis\b/);
  assert.equal(whoWords('Book club', false, true).ask, 'What is this group?');
});

test("what I type about someone before Keep is kept per field and per person: two Annas and a name with a colon never share it", () => {
  const anna = mineKey.personIs('Anna Berg');
  const other = mineKey.personIs('Anna Novak');
  const colon = mineKey.personIs('Lena: Brno office');
  const lena = mineKey.personIs('Lena');
  assert.equal(new Set([anna, other, colon, lena]).size, 4);
  assert.notEqual(WHO_TYPING, GONE_TYPING);
  // what I typed for Anna Berg, left before Keep, comes back for her and for no one else
  let typing = withTyping({}, anna, 'my friend from Brno');
  typing = withTyping(typing, colon, 'my colleague in Brno');
  assert.equal(typed(typing, anna), 'my friend from Brno');
  assert.equal(typed(typing, other), null);
  assert.equal(typed(typing, lena), null);
  assert.equal(typed(typing, colon), 'my colleague in Brno');
  // the same words as kept are not typing; Keep or Cancel forgets it
  assert.equal(typed(withTyping(typing, anna, 'my friend', 'my friend'), anna), null);
  // the marks of a name with a colon stay with that name
  const mine = withMine({}, mineKey.personGone('Lena: Brno office'), 'yes');
  assert.equal(isGone(mine, 'Lena: Brno office'), true);
  assert.equal(isGone(mine, 'Lena'), false);
});

test("their words to me are worked out once per person and kept, the same as reading them fresh", () => {
  const anna = who('Anna Berg');
  const fresh = pairs(files);
  assert.equal(theirWordsKept(fresh, anna.name), undefined);
  const warm = keepTheirWords(fresh, anna);
  assert.deepEqual(warm, theirWords(fresh, anna));
  assert.equal(theirWordsKept(fresh, anna.name), warm);
  assert.equal(theirWordsKept(fresh, 'Leo Hart'), undefined); // another person's are not taken for hers
  assert.equal(keepTheirWords(fresh, anna), warm);
});

test('the marks hold: no one gone or quiet, and nothing from a year or a month in care, comes out unless I asked by name', () => {
  let mine: Mine = withMine({}, mineKey.personGone('Grandpa'), 'March 2026');
  mine = withMine(mine, mineKey.personQuiet('Daniel Ross'), 'yes');
  mine = withMine(mine, mineKey.care('2021'), 'yes');
  mine = withMine(mine, mineKey.care('2024-09'), 'a hard month');
  const marked = (name: string) => name === 'Grandpa' || name === 'Daniel Ross';
  const cared = (day: string) => day.startsWith('2021') || day.startsWith('2024-09');

  // People: Lately never names them
  const recent = lately(life, '2026-12-13');
  assert.ok(recent && recent.people.some(([name]) => name === 'Grandpa'), 'Irene wrote with Grandpa lately');
  assert.ok(!stillInTouch(recent.people, ([name]) => name, mine).some(([name]) => marked(name)));
  assert.ok(!stillInTouch(recent.drifted, (d) => d.name, mine).some((d) => marked(d.name)));
  assert.ok(!stillInTouch(recent.newer, (name) => name, mine).some(marked));
  // Lately is not shown when its months, or the same months a year before, are in care
  assert.equal(latelyInCare(recent.since, recent.until, mine), false);
  assert.equal(latelyInCare(recent.since, recent.until, withMine(mine, mineKey.care('2025-07'), 'yes')), true);
  assert.equal(latelyInCare(recent.since, recent.until, withMine(mine, mineKey.care('2024-07'), 'yes')), true);
  assert.equal(latelyInCare(recent.since, recent.until, withMine(mine, mineKey.care('2025'), 'yes')), true);
  // a row on People: nothing for someone who has died that reads as if they might still write
  assert.equal(personRowLine(grandpa, null, isGone(mine, 'Grandpa')), '');

  // a person's page: nothing from a time in care, and no counts for someone who has died
  for (const person of life.people) {
    for (const pair of lastReplies(found, person, mine)) assert.ok(!cared(pair.day), `${person.name}: my answer of ${pair.day}`);
    for (const warm of outOfCare(theirWords(found, person), mine)) assert.ok(!cared(warm.day), `${person.name}: words of ${warm.day}`);
    const named = mentions(lines, person, mine);
    for (const entry of named) assert.ok(!cared(entry.day), `${person.name}: my note of ${entry.day}`);
    for (const offer of whoSuggestions(named, person)) assert.ok(!cared(offer.day));
    const met = howWeMet(life, person, mine);
    assert.ok(!met || !cared(met.day));
    const card = beforeCall(person, lastReplies(found, person, mine)[0] ?? null, met);
    assert.doesNotMatch([card.before, card.theirs, card.mine, card.met].join(' '), /2021|Sep \d+, 2024/);
    const talked = whenWeTalked(person, byYear(files.talk, person.name), busiestMonths(files.talk, person.name), mine);
    assert.ok(!talked.years.some((y) => cared(y.year)) && !talked.months.some((m) => cared(m.month)), person.name);
    if (person.name === 'Grandpa') assert.deepEqual([talked.fold, /\d{5}|,|message/.test(talked.line)], [true, false]);
  }
  // the ones the care marks hide are really there without them
  assert.ok(lastReplies(found, who('Leo Hart'), {}, 1000).some((p) => cared(p.day)));
  assert.ok(theirWords(found, who('Anna Berg')).some((w) => cared(w.day)));
  assert.equal(howWeMet(life, who('Leo Hart'))?.day, '2021-03-14');
  assert.ok(life.people.some((person) => mentions(lines, person).some((e) => cared(e.day))), 'my notes name someone in a care time');
  assert.equal(howWeMet(life, who('Leo Hart'), mine), null);

  // where I ask by name: finding him, choosing him, his own page saying it in my words
  assert.deepEqual(findPeople(life.people, 'Grandpa').people.map((p) => p.name), ['Grandpa']);
  assert.deepEqual(findPeople(life.people, 'Daniel').people.map((p) => p.name), ['Daniel Ross']);
  assert.equal(goneLine(grandpa, goneWhen(mine, 'Grandpa')), 'Grandpa passed away in March 2026.');
});

test('saying that someone has passed away: the words of its own page, and who is on it', () => {
  assert.deepEqual(diedWords(), {
    back: 'I can take this back at any time.',
    ask: 'When it was, in my words, if I want to say.',
    field: 'When it was, if I want to say',
    example: 'For example, March 2024',
    save: 'Yes, they have passed away',
    change: 'Save when it was',
  });
  assert.deepEqual(remembered({ 'person:Will:gone': 'yes', 'person:Grandpa:gone': 'March 2026', 'person:Leo Hart:quiet': 'yes' }), ['Grandpa', 'Will']);
});

test('the number I typed: called while they live, never once I said they have died, back when that was a mistake', () => {
  let mine: Mine = withMine({}, mineKey.personPhone('Leo Hart'), ' +1 202 555 0143 ');
  assert.equal(phoneOf(mine, 'Leo Hart'), '+1 202 555 0143');
  assert.equal(phoneOf(mine, 'Anna Berg'), null);
  mine = withMine(mine, mineKey.personGone('Leo Hart'), 'yes');
  assert.equal(phoneOf(mine, 'Leo Hart'), null);
  mine = withMine(mine, mineKey.personGone('Leo Hart'), null);
  assert.equal(phoneOf(mine, 'Leo Hart'), '+1 202 555 0143');
  // what can't be called says so; empty takes the number off
  assert.equal(numberProblem('+1 202 555 0143'), null);
  assert.equal(numberProblem('  '), null);
  for (const no of ['Leo', '12', '*21*123#', '555 ext 4']) assert.match(numberProblem(no) as string, /call that/, no);
  assert.match(numberWords('Leo').once, /sends the number nowhere.*own dialer/);
});

test('my own line about a day that names someone reaches their page, by any name I call them', () => {
  // Dana: "Anna came over with soup" was in Ask and nowhere on Anna's page
  const anna = who('Anna Berg');
  let mine: Mine = withMine({}, mineKey.day('2026-12-22'), 'Long day at work. Anna came over with soup');
  mine = withMine(mine, mineKey.day('2026-12-20'), 'Anya called');
  mine = withMine(mine, mineKey.day('2026-12-21'), 'Гуляли с Аней в парке');
  mine = withMine(mine, mineKey.day('2026-12-19'), 'Nothing much. Annabel wrote');
  mine = withMine(mine, mineKey.day('2026-12-18'), 'Миссис Берг принесла пирог');
  const page = (m: Mine, people = life.people) => mentions(dayLines(m), { ...anna, also: calledNames(m, anna, people) }).map((e) => e.day);
  assert.deepEqual(page(mine), ['2026-12-20', '2026-12-21', '2026-12-22']);
  for (const entry of dayLines(mine)) assert.equal(entry.kind, 'my line');
  // a name I typed for her, and one I joined to hers
  mine = withMine(mine, namesKey('Anna Berg'), 'Миссис Берг, Annie ');
  assert.deepEqual(alsoCalled(mine, 'Anna Berg'), ['Миссис Берг', 'Annie']);
  assert.equal(page(mine)[0], '2026-12-18');
  let joined: Mine = withMine({}, mineKey.day('2026-12-22'), 'Coffee with Nyura');
  assert.deepEqual(page(joined), []);
  for (const [key, words] of joining(joined, 'Nyura K.', 'Anna Berg')) joined = withMine(joined, key, words);
  assert.deepEqual(page(joined), ['2026-12-22']);
  // another Anna in my chats: a short form is anyone's, so it is on neither page
  const two = [...life.people, { ...anna, name: 'Anya Novak' }];
  assert.ok(!calledNames({}, anna, two).includes('Anya'));
  // a time I handle with care stays out
  assert.deepEqual(mentions(dayLines(mine), anna, withMine(mine, mineKey.care('2026-12'), 'yes')), []);
});

test('a Russian name is found in every case, a small-letter name in either, an everyday word never', () => {
  const line = (text: string) => [{ day: '2026-01-01', kind: 'my note', text }];
  const named = (name: string, text: string, also: string[] = []) => mentions(line(text), { name, group: false, also }).length === 1;
  for (const text of ['У Ани день рождения', 'Позвонила Аня', 'Письмо Ане', 'Кино с Аней']) assert.ok(named('Аня', text), text);
  assert.ok(!named('Аня', 'Анкара зимой') && !named('Аня', 'баня'));
  assert.ok(named('Grandpa', 'Дед приехал', ['дед']) && named('Grandpa', 'рыбалка с дедом', ['дед']) && !named('Grandpa', 'дедлайн', ['дед']));
  const bill = who('Leo Hart');
  assert.ok(!calledNames({}, { ...bill, name: 'William Hart' }, []).includes('Will'));
  assert.deepEqual(calledNames({}, who('Book club (group)'), life.people), []);
});

test("someone's names over 45,000 lines are looked for without a pattern per line", () => {
  const many = Array.from({ length: 45_000 }, (_, i) => ({ day: '2020-01-01', kind: 'my note', text: `Line ${i} about an ordinary day in the city, with lunch and a long walk home` }));
  many.push({ day: '2021-01-01', kind: 'my note', text: 'Soup with Anya' });
  const anna = who('Anna Berg');
  const start = performance.now();
  assert.equal(mentions(many, { ...anna, also: calledNames({}, anna, life.people) }).length, 1);
  const took = performance.now() - start;
  assert.ok(took < 600, `took ${took} ms`);
});

test('each exchange shows once on a page: the card, then their warm words, then my other replies', () => {
  // Milo and Iris: Grandpa's last exchange three times; "My last answers to Anna" repeated the card
  for (const person of life.people.filter((p) => !p.group)) {
    const replies = lastReplies(found, person, {}, 200);
    for (const card of [replies[0] ?? null, null]) {
      const once = eachOnce(card, theirWords(found, person), replies);
      const all = [...(card ? [card.said] : []), ...once.warm.map((w) => w.said), ...once.replies.map((p) => p.said)].map((text) => text.toLowerCase());
      assert.equal(new Set(all).size, all.length, person.name);
      assert.ok(once.replies.length <= 3);
    }
  }
  const replies = lastReplies(found, grandpa, {}, 200);
  // his page after the mark has no card, so his warmest words lead
  assert.equal(eachOnce(null, theirWords(found, grandpa), replies).warm[0].said, 'Love you, sweetheart');
  assert.ok(!eachOnce(replies[0], theirWords(found, grandpa), replies).warm.some((w) => w.said === 'Love you, sweetheart'));
  assert.equal(eachOnce(replies[0], theirWords(found, grandpa), replies).replies[0].said, 'Come visit soon');
});

test("Daniel's card: the words shown are never taken for the last thing we wrote", () => {
  const daniel = who('Daniel Ross');
  const card = beforeCall(daniel, lastReplies(found, daniel)[0], null);
  assert.deepEqual([card.last, card.before, card.theirs], ['We last wrote on Jun 25, 2024.', 'From Nov 16, 2023:', 'Daniel wrote: Lunch?']);
});
