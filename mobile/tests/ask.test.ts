// Ask on the phone against ask.py on the computer (fixture demo-ask.json): the same records from Irene's made-up life, the
// same records found for each question, the same instructions for a model, and the same check of what a model writes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import {
  answer,
  askedTime,
  checked,
  corrected,
  dataEnds,
  datesIn,
  examples,
  fitting,
  line,
  NO_ANSWER,
  outsideTime,
  prompt,
  rank,
  records,
  search,
  sentences,
  stem,
  summary,
  SYSTEM,
  words,
  type Entry,
  asking,
} from '../src/core/ask.ts';
import { direct } from '../src/core/direct.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { exportEntries, irene2025 } from './walk.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const want = JSON.parse(read('fixtures/demo-ask.json').toString());
const photos = JSON.parse(read('fixtures/demo-photos.json').toString()).photos;

/** Irene's downloads read by the phone's readers, and her photos as the phone's library gives them. */
async function irene() {
  const files = new FileLife();
  await readFiles(await exportEntries(await irene2025(), files.skipped), [], towns, files);
  return { files, life: buildLife(photos, [], [], towns, files) };
}

const found = (async () => {
  const { files, life } = await irene();
  return records(files, life);
})();

test('the same records as the computer, from the same downloads and photos', async () => {
  const mine = await found;
  assert.deepEqual(
    mine.map((entry) => [entry.day, entry.kind, entry.text]),
    want.records,
  );
  assert.deepEqual(mine.map(line), want.lines);
  assert.ok(want.lines.includes("Mar 14, 2021 · my note · Met Leo: At Anna's birthday party."));
});

test('every question finds the same records, from its words and dates', async () => {
  const mine = await found;
  const numbered = (entries: Entry[]) => entries.map((entry) => mine.indexOf(entry));
  for (const q of want.questions) {
    assert.deepEqual(words(q.question), q.words, q.question);
    const { years, months, spans } = datesIn(q.question, want.today);
    assert.deepEqual([...years].sort(), q.years, q.question);
    assert.deepEqual([...months].sort((a, b) => a - b), q.months, q.question);
    assert.deepEqual(spans, q.spans, q.question);
    assert.deepEqual(numbered(search(mine, q.question, 30, want.today)), q.found, q.question);
    assert.deepEqual(numbered(search(mine, q.question, 10, want.today)), q.closest, q.question);
    assert.equal(askedTime(q.question, want.today), q.asked, q.question);
    assert.equal(outsideTime(search(mine, q.question, 30, want.today), q.question, want.today), q.outside, q.question);
    assert.equal(dataEnds(mine, q.question, want.today), q.ends, q.question);
    assert.deepEqual(corrected(mine, q.question, want.today).meant, q.meant, q.question);
    const said = summary(mine, q.question, want.today);
    assert.equal(said?.text ?? null, q.summary, q.question);
    assert.deepEqual(numbered(said?.records ?? []), q.backing, q.question);
  }
});

test('times as people type them, read as on the computer', () => {
  assert.ok(want.times.length > 45);
  for (const [question, years, months, spans, asked] of want.times) {
    const read = datesIn(question, want.today);
    assert.deepEqual([[...read.years].sort(), [...read.months].sort((a, b) => a - b), read.spans, askedTime(question, want.today)], [years, months, spans, asked], question);
  }
});

test('a question told inside another sentence is read as the question itself, as on the computer', () => {
  assert.ok(want.inside.length > 35);
  for (const [question, itself] of want.inside) {
    assert.equal(direct(question), itself, question);
    assert.equal(direct(itself), itself, itself);
  }
});

test("a tester's everyday questions about Irene, as on the computer", async () => {
  const mine = await found;
  const today = '2026-12-13';
  const best = (question: string, n = 3) => rank(mine, question, n, today);
  // "sleeping" points to the sleep records though "worse" and "used" are in no record: the latest first
  const sleeping = best('am I sleeping worse than I used to?', 5);
  assert.deepEqual(sleeping.map((entry) => [entry.kind, entry.day]), [
    ['sleep', '2025-06'], ['sleep', '2025-05'], ['sleep', '2025-04'], ['sleep', '2025-03'], ['sleep', '2025-02'],
  ]);
  assert.equal(best('Did I ever go to Mars?', 30).length, 0); // a name no record has
  assert.equal(best('Did I read "War and Peace"?', 30).length, 0); // a phrase no record has
  // feelings find the mood diary, not a chat line, and "happy" puts the happiest month first
  assert.equal(line(best('was I happy last year?', 1)[0]), 'Mar 2025 · mood · Mood mostly good (14 days)');
  assert.ok(!best('was I happy last year?', 10).some((entry) => entry.kind === 'chat'));
  assert.match(line(best('How many steps did I walk in April 2025?', 1)[0]), /^Apr 2025 · steps/);
  // everyday times
  assert.deepEqual(datesIn('what was going on with me two summers ago?', today).spans, [['2025-06', '2025-08']]);
  assert.deepEqual(datesIn('позапрошлым летом', today).spans, [['2025-06', '2025-08']]);
  assert.deepEqual(datesIn('last week', '2026-12-03').spans, [['2026-11', '2026-11']]);
  assert.deepEqual(datesIn('since 2023', today).spans, [['2023-01', '2026-12']]);
  // nothing from the time asked: the closest in time, and the answer says which time it was
  const vacation = 'where did I go on vacation last summer?';
  assert.equal(askedTime(vacation, today), 'June to August 2026');
  const shown = await answer(mine, vacation, undefined, Infinity, 30, today);
  assert.ok(shown.kind === 'found' && shown.outside === 'June to August 2026' && shown.instead === 'June to August 2025');
  assert.deepEqual(shown.kind === 'found' && shown.notice, {
    title: 'Nothing from June to August 2026',
    line: 'My data ends in August 2025. These are from the latest summer I have, June to August 2025.',
  });
  const happy = await answer(mine, 'was I happy last year?', undefined, Infinity, 30, today);
  assert.ok(happy.kind === 'found' && happy.outside === undefined);
  const unsure = await answer(mine, vacation, async () => NO_ANSWER, Infinity, 30, today);
  assert.ok(unsure.kind === 'unsure' && unsure.outside === 'June to August 2026');
  // a question that names a person: their record first, the monthly counts of messages after what names them
  const anna = best('how did I end up being friends with Anna?', 5);
  assert.equal(line(anna[0]), 'Jan 7, 2019 · person · Anna Berg: first message Jan 7, 2019, last message Aug 28, 2025, 1,240 messages');
  assert.deepEqual(anna.map((entry) => entry.kind), ['person', 'my note', 'Keep note', 'calendar', 'calendar']);
  assert.match(line(best('When did I meet Leo?', 1)[0]), /^Mar 14, 2021 · my note · Met Leo/);
  assert.match(line(best('Who did I talk to in March 2021?', 1)[0]), /^Mar 2021 · messages · Messages with Leo Hart/);
});

test('questions that need a date find the right record first', async () => {
  const mine = await found;
  const best = (question: string) => line(rank(mine, question, 1)[0]);
  assert.equal(best('When did I meet Leo?'), "Mar 14, 2021 · my note · Met Leo: At Anna's birthday party.");
  assert.equal(best('When did I adopt Pixel?'), 'Mar 9, 2024 · my note · Adopted Pixel the cat');
  assert.equal(best('When did Grandpa turn 90?'), 'Jun 18, 2023 · my note · Grandpa turned 90: The whole family came.');
  assert.equal(search(mine, 'Did I ever go to Mars?').length, 0);
});

test('everyday words find the kind of record they mean, and everyday dates are read as of today', async () => {
  const mine = await found;
  const today = '2026-12-13';
  const best = (question: string, n = 1) => rank(mine, question, n, today).map(line);
  // no trip last summer (Jun to Aug 2026): the latest trip comes first, then the ones before it
  assert.deepEqual(best('where did I go on vacation last summer?', 3), [
    'Apr 5, 2025 · trip · Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 26 photos: Two weeks in Japan',
    'May 19, 2023 · trip · Trip to Istanbul (Turkey), May 19–23, 2023, 5 days, 18 photos',
    'Jul 2, 2022 · trip · Trip to Lisbon, Cascais (Portugal), Jul 2–7, 2022, 6 days, 12 photos',
  ]);
  assert.match(best('when was I in Japan')[0], /^Apr 5, 2025 · trip · Trip to Tokyo/);
  assert.match(best('Where was I in summer 2021?')[0], /^Aug 13, 2021 · trip · Trip to Lisbon, Sintra/);
  assert.match(best('Куда я ездила прошлым летом?')[0], /^Apr 5, 2025 · trip/);
  assert.match(best('What did I watch last year?')[0], /^Feb 2025 · watched/);
  assert.match(best('Who did I talk to most in 2024?')[0], /^Jan 2024 · messages/);
  assert.deepEqual(datesIn('last summer', today).spans, [['2026-06', '2026-08']]);
  assert.deepEqual(datesIn('last summer', '2026-07-01').spans, [['2025-06', '2025-08']]);
  assert.deepEqual(datesIn('this winter', today).spans, [['2026-12', '2027-02']]);
  assert.deepEqual(datesIn('last winter', today).spans, [['2025-12', '2026-02']]);
  assert.equal(search(mine, 'Did I ever go to Mars?', 30, today).length, 0); // a hint alone doesn't answer a question about Mars
});

test('a model gets the same instructions and the same numbered records', async () => {
  const mine = await found;
  assert.equal(SYSTEM, want.system);
  assert.equal(NO_ANSWER, want.no_answer);
  // what answer sends, as the computer's answer sends it: the note behind the sentence first, and the sentence as a fact
  let sent = '';
  await answer(mine, 'When did I meet Leo?', async (_, text) => ((sent = text), NO_ANSWER), Infinity, 30, want.today);
  assert.equal(sent, want.prompt);
  assert.equal(prompt(search(mine, 'Why did I leave Studio Kran?'), 'Why did I leave Studio Kran?'), want.why_prompt);
});

test('a why question also finds what you wrote around the time, even without its words', async () => {
  const mine = await found;
  const why = search(mine, 'Why did I leave Studio Kran?', 10).map(line);
  const when = search(mine, 'When did I leave Studio Kran?', 10).map(line);
  assert.ok(why.includes('Jun 3, 2024 · diary · First day at Lumen. Everyone was kind.'));
  assert.ok(!when.includes('Jun 3, 2024 · diary · First day at Lumen. Everyone was kind.'));
  assert.ok(why.some((text) => text.includes('I want to lead projects of my own')));
  assert.equal(line(rank(mine, 'Почему я ушла из Studio Kran?', 1)[0]), 'May 2024 · LinkedIn · Left Studio Kran');
});

test("a model's answer is checked sentence by sentence, as on the computer", async () => {
  const mine = await found;
  const leo = search(mine, 'When did I meet Leo?');
  assert.deepEqual(
    leo.map((entry) => mine.indexOf(entry)),
    want.leo,
  );
  for (const c of want.checks) {
    assert.deepEqual(sentences(c.answer), c.sentences, c.answer);
    const { text, sources } = checked(c.answer, leo);
    assert.equal(text, c.text, c.answer);
    assert.deepEqual(
      sources.map((entry) => leo.indexOf(entry)),
      c.sources,
      c.answer,
    );
  }
});

test('without a model, the matching records; with one, an answer that cites them', async () => {
  const mine = await found;
  const question = 'How did I meet Leo?';
  const shown = await answer(mine, question);
  assert.equal(shown.kind, 'found');
  assert.ok(shown.kind === 'found' && shown.records.length === 30 && line(shown.top[0]).includes('Met Leo'));
  assert.ok(shown.kind === 'found' && shown.top.length === 5 && shown.top.every((entry) => shown.records.includes(entry)));

  const leo = search(mine, question);
  const note = leo.findIndex((entry) => entry.text.startsWith('Met Leo')) + 1;
  const sent: string[] = [];
  const written = await answer(mine, question, async (system, text) => {
    sent.push(system, text);
    return `You met Leo on Mar 14, 2021 [${note}]. You have been inseparable ever since.`;
  });
  assert.deepEqual(written.kind === 'written' && [written.text, written.sources.map(line)], [
    'You met Leo on Mar 14, 2021 [1].',
    ["Mar 14, 2021 · my note · Met Leo: At Anna's birthday party."],
  ]);
  assert.equal(sent[0], SYSTEM);
  assert.ok(sent[1].endsWith('\n\nQuestion: How did I meet Leo?'));
  assert.ok(sent[1].includes(`[${note}] Mar 14, 2021 · my note · Met Leo`));

  const unsure = await answer(mine, question, async () => "The records don't say");
  assert.equal(unsure.kind, 'unsure');
  assert.ok(unsure.kind === 'unsure' && unsure.records.length === 10);
  const unchecked = await answer(mine, question, async () => 'You met Leo in Paris in 2015.');
  assert.equal(unchecked.kind, 'unchecked');
  assert.equal((await answer(mine, 'Did I ever go to Mars?', async () => 'Yes.')).kind, 'nothing');
});

test('a small model gets as many of the best records as fit', async () => {
  const mine = await found;
  const question = 'What happened in 2021?';
  const all = search(mine, question);
  const some = fitting(mine, question, 2500);
  assert.ok(some.length < all.length && some.length >= 5);
  assert.ok(SYSTEM.length + prompt(some, question).length <= 2500);
  const best = rank(mine, question, some.length);
  assert.deepEqual(new Set(some), new Set(best), 'the best ones, not the oldest ones');
  assert.deepEqual(fitting(mine, question), all);
});

test("notes written in the app are the person's own account, like my_events.csv", async () => {
  const { files, life } = await irene();
  const mine = records(files, life, [{ id: 'n', date: '2025-05-02', title: 'Started piano lessons', note: 'With Leo.' }]);
  assert.equal(line(rank(mine, 'When did I start piano?', 1)[0]), 'May 2, 2025 · my note · Started piano lessons: With Leo.');
});

test('the questions to try come from the life, and each finds what it asks about', async () => {
  const { files, life } = await irene();
  const mine = records(files, life);
  const best = (question: string) => line(rank(mine, question, 1)[0]);
  assert.deepEqual(examples(life), ['When did I first talk to Anna?', 'When did I go to Tokyo?', 'What happened in 2019?']);
  assert.equal(best('When did I first talk to Anna?'), 'Jan 7, 2019 · person · Anna Berg: first message Jan 7, 2019, last message Aug 28, 2025, 1,240 messages');
  assert.match(best('When did I go to Tokyo?'), /^Apr 5, 2025 · /);
  assert.match(best('What happened in 2019?'), /^Mar 1, 2019 · my note · Started at the bookshop/);
  assert.deepEqual(examples(life, 'When did I meet Leo?')[0], 'When did I meet Leo?');
  assert.deepEqual(examples(life, 'When did I meet Leo?', mine), ['When did I meet Leo?', 'Why did I leave Studio Kran?', 'When did I go to Tokyo?']);
});

test('hours are written the way the computer writes them', async () => {
  const files = new FileLife();
  files.hours.set('2021-08', new Map([['Work', 8.5], ['Reading', 9.5], ['Walks', 0.4]]));
  const mine = records(files, { trips: [], months: new Map() });
  assert.deepEqual(mine.map(line), ['Aug 2021 · time · Time spent: Reading (10 h), Work (8 h)']);
});

test('words that every object has by birth are just words', async () => {
  // a chat about code says "constructor" and "toString": they are words like any other, and a typo search still works
  for (const word of ['constructor', 'tostring', 'valueof', 'hasownproperty', '__proto__']) assert.equal(typeof stem(word), 'string', word);
  const found = [
    { day: '2024-05-01', kind: 'chat', text: 'Leo: “what does the constructor do” Me: “it calls toString and valueOf”' },
    { day: '2024-05-02', kind: 'my note', text: 'Lisbon with Leo' },
  ];
  const result = await answer(found, 'lisbn');
  assert.notEqual(result.kind, 'nothing');
});

test("a kind's name from the data is never looked up in a plain object (me.ts keptKinds, checker round 4)", async () => {
  const { keptKinds } = await import('../src/core/me.ts');
  const life = { photos: 0, read: [['toString', 3], ['constructor', 1]], months: new Map() } as unknown as Parameters<typeof keptKinds>[0];
  assert.deepEqual(keptKinds(life).map((kind) => [kind.line, kind.from]), [['3 toString', ''], ['1 constructor', '']]);
});

// "What did Tom write to me?" said "I don't know yet" when "Instagram · Tom" was a Tom too (Dec 23, 2026)
test('a first name means the chat called just that, else the one I wrote with far more; two alike stay two', () => {
  const person = (name: string, messages: string): Entry => ({ day: '2019-01-02', kind: 'person', text: `${name}: first message Jan 2, 2019, last message Oct 1, 2026, ${messages} messages` });
  const found = [person('Tom', '4,000'), person('Instagram · Tom', '900'), person('Tom Reed', '3,900'), person('Nina Hall', '5,000'), person('Nina Cole', '30'), person('Mark Hall', '200'), person('Mark Cole', '150')];
  const named = (question: string) => [...new Set(asking(found, question).names.flat())].sort();
  assert.deepEqual(named('What did Tom write to me?'), ['Tom']);
  assert.deepEqual(named('Что мне писал Том?'), ['Tom']);
  assert.deepEqual(named('What did Tom Reed write to me?'), ['Tom Reed']);
  assert.deepEqual(named('What did Nina write to me?'), ['Nina Hall']);
  assert.deepEqual(named('What did Nina Cole write to me?'), ['Nina Cole']);
  assert.deepEqual(named('What did Mark Hall and Tom write?'), ['Mark Hall', 'Tom']);
  assert.deepEqual(named('Who is Mark?'), ['Mark Cole', 'Mark Hall']);
  assert.equal(summary(found, 'How many messages did I write with Tom?', '2026-12-23')?.text.startsWith('Tom and I wrote 4,000 messages'), true);
  // an old chat called just "Leo" gives way to the Leo I write ten times as much with, and "Mom" is Mom beside "Mom of Kim"
  const more = [person('Leo', '900'), person('Leo Hart', '45,000'), person('Leo Winter', '30'), person('Mom', '40'), person('Mom of Kim', '9,000'), person('Anna Berg', '3,100'), person('Anna Cole', '1,300'), person('Аня Верес', '23,000')];
  const meant = (question: string) => [...new Set(asking(more, question).names.flat())].sort();
  assert.deepEqual(meant('When did I last write to Leo?'), ['Leo Hart']);
  assert.deepEqual(meant('What did Mom write?'), ['Mom']);
  assert.deepEqual(meant('When did I last talk to Anna?'), ['Anna Berg', 'Anna Cole'], 'an Anna before an Аня');
  assert.deepEqual(meant('Когда я писала Ане?'), ['Аня Верес']);
  // the service before a name is no part of it, and neither are the words beside it
  const from = [person('Instagram · Vera Novak', '90'), person('Vera Stone (yoga)', '80'), person('Instagram · Egor Lind', '50'), person('Egor Lind', '40')];
  const who = (question: string) => [...new Set(asking(from, question).names.flat())].sort();
  assert.deepEqual(who('Who is Vera Novak?'), ['Instagram · Vera Novak']);
  assert.deepEqual(who('Who is Vera Stone?'), ['Vera Stone (yoga)']);
  assert.deepEqual(who('Who is Vera?'), ['Instagram · Vera Novak', 'Vera Stone (yoga)']);
  assert.deepEqual(who('Who is Egor?'), ['Egor Lind']);
  assert.deepEqual(who('What did Egor write to me on Instagram?'), ['Instagram · Egor Lind']);
});

// "whose birthday is coming up" had no answer: "coming" was 23 addresses at .com, and "last time" was about Tim (Dec 24, 2026)
test('an everyday word and a place are nobody by themselves, unless it is a first name or the whole name is there', () => {
  const people = ['Tim Hart', 'Don Miller', 'Kate Berlin', 'Anna School', 'Birthday Cakes by Kim', 'help@shop.com', 'Florence Moss', 'Hope Miller', 'Olga Dentist', 'New World', 'Лена Работа', 'Мама', 'Павел Сочи'];
  const found = people.map((name): Entry => ({ day: '2019-01-02', kind: 'person', text: `${name}: first message Jan 2, 2019, last message Oct 1, 2026, 100 messages` }));
  const wanted: [string, string[]][] = [
    ['Whose birthday is coming up?', []],
    ['What did I do last time?', []],
    ['time with tim', ['Tim Hart']],
    ['What did I do in Berlin?', []],
    ['When did I last see Kate Berlin?', ['Kate Berlin']],
    ['What did I learn at school?', []],
    ['what did i write to anna school', ['Anna School']],
    ['help me plan a trip', []],
    ['What did I do in Florence?', []],
    ['What did I write to Florence?', ['Florence Moss']],
    ["Why don't I see Kate anymore?", ['Kate Berlin']],
    ['what did hope say', ['Hope Miller']],
    ['when did I last write to my dentist', ['Olga Dentist']],
    ['what did i write to new world', ['New World']],
    ['what is new in the world', []],
    ['что я писала про работу', []],
    ['что я писала маме', ['Мама']],
    ['Что я делала в Сочи?', []],
  ];
  for (const [question, names] of wanted) assert.deepEqual([...new Set(asking(found, question, '2026-12-24').names.flat())].sort(), names, question);
  const birthday: Entry = { day: '2025-03-13', kind: 'my note', text: "Anna's birthday" };
  assert.equal(summary([...found, birthday], 'Whose birthday is coming up?', '2026-12-24')?.text, "The next birthday is Anna's on March 13.");
});
