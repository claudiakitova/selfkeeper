// Answers from my numbers (answers.ts) against the computer's (answers.py), and the words Ask reads differently since
// seven testers tried it on Mira's made-up life. The fixture demo-ask.json holds what the toolkit says for every
// question; here each shape's sentence is also written out, word for word, and its numbers are counted again.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { answer, corrected, dataEnds, datesIn, line, outsideTime, prompt, rank, records, search, summary, type Entry } from '../src/core/ask.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { exportEntries, folderFiles } from './walk.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const photos = JSON.parse(read('fixtures/demo-photos.json').toString()).photos;
const TODAY = '2026-12-13';

const found = (async () => {
  const files = new FileLife();
  await readFiles(await exportEntries(folderFiles(new URL('../../demo/exports', import.meta.url)), files.skipped), [], towns, files);
  return records(files, buildLife(photos, [], [], towns, files));
})();

/** What each shape says about Mira, word for word, as tests/test_answers.py has it. */
const SAID: [string, string][] = [
  ["who do i text the most", "I wrote most with Anna Berg: 1,240 messages. Then Leo Hart (1,122) and Grandpa (821)."],
  ["who did I talk to least", "I wrote least with Sofia Lind: 111 messages. Then Daniel Ross (181) and Mom (732)."],
  ["who did I talk to most in 2024", "In 2024 I wrote most with Anna Berg: 187 messages. Then Leo Hart (173) and Grandpa (145)."],
  ["who did I talk to least in 2025", "In 2025 I wrote least with Sofia Lind: 32 messages. Then Mom (94) and Grandpa (95)."],
  ["who did I talk to least in 2024", "In 2024 I wrote least with Daniel Ross: 26 messages. Then Sofia Lind (44) and Mom (91)."],
  ["Who did I talk to most in March 2021?", "In March 2021 I wrote most with Leo Hart: 39 messages. Then Grandpa (18) and Anna Berg (17)."],
  ["what was my last trip", "My last trip was to Tokyo and Kyoto (Japan), Apr 5 to 18, 2025, 14 days."],
  ["what was my first trip", "My first trip was to Kraków (Poland), Oct 11 to 14, 2019, 4 days."],
  ["what was my longest trip", "My longest trip was to Tokyo and Kyoto (Japan), Apr 5 to 18, 2025, 14 days."],
  ["what was my shortest trip", "My shortest trip was to Kraków (Poland), Oct 11 to 14, 2019, 4 days."],
  ["when did I last go to Lisbon", "My last trip to Lisbon was to Lisbon and Cascais (Portugal), Jul 2 to 7, 2022, 6 days."],
  ["how many trips did I take", "I went on 5 trips. The latest was to Tokyo and Kyoto (Japan), Apr 5 to 18, 2025, 14 days."],
  ["how many trips did I take in 2023", "I went on 1 trip in 2023: to Istanbul (Turkey), May 19 to 23, 2023, 5 days."],
  ["how many countries have I been to", "I went to 4 countries on my trips: Poland, Portugal, Turkey and Japan."],
  ["how many countries did I visit in 2025", "I went to 1 country on my trips in 2025: Japan."],
  ["how many books did I read in 2023", "I read 1 book in 2023: Pachinko by Min Jin Lee."],
  ["how many books have I read", "I read 6 books. The latest was Kitchen by Banana Yoshimoto."],
  ["how many posts did I write in 2021", "I wrote 4 posts in 2021."],
  ["how many facebook posts did I write", "I wrote 11 Facebook posts."],
  ["how many notes did I write in 2025", "I wrote 2 notes in 2025: Japan and Two weeks in Japan."],
  ["how many calendar events in 2021", "My calendar has 2 events in 2021: Anna's birthday party and Flight to Lisbon."],
  ["how many AI chats did I start in 2023", "I started 2 AI chats in 2023: Explain color contrast rules simply and Toast for a grandfather's 90th birthday."],
  ["how many photos did I take in 2025", "I took 42 photos in 2025."],
  ["how many photos in summer 2021", "I took 28 photos from June to August 2021."],
  ["how many messages did I get in 2025", "In 2025 there were 459 messages in my chats."],
  ["how many messages did I send Anna in 2020", "In 2020 Anna Berg and I wrote 204 messages to each other."],
  ["how many msgs with mum in 2021", "In 2021 Mom and I wrote 126 messages to each other."],
  ["how many messages with Leo", "Leo Hart and I wrote 1,122 messages to each other."],
  ["When did I first talk to Anna Berg?", "The first message between Anna Berg and me was on Jan 7, 2019."],
  ["When did I last talk to Sofia?", "The last message between Sofia Lind and me was on Aug 24, 2025."],
  ["when did I last text my mum", "The last message between Mom and me was on Aug 28, 2025."],
  ["when was I happiest", "My mood diary covers 32 months: 2 mostly rad, 22 mostly good, 5 mostly meh and 3 mostly bad. The best months were May 2023 and Apr 2025 (mostly rad), and the hardest months were Dec 2023, Nov 2024 and Jan 2025 (mostly bad)."],
  ["when was i sad", "My mood diary covers 32 months: 2 mostly rad, 22 mostly good, 5 mostly meh and 3 mostly bad. The hardest months were Dec 2023, Nov 2024 and Jan 2025 (mostly bad), and the best months were May 2023 and Apr 2025 (mostly rad)."],
  ["was I happy last year?", "In 2025 my mood diary covers 8 months: 1 mostly rad, 5 mostly good, 1 mostly meh and 1 mostly bad. The best month was Apr 2025 (mostly rad), and the hardest month was Jan 2025 (mostly bad)."],
  ["Was I stressed in the spring of 2024?", "From March to May 2024 my mood diary covers 3 months, all mostly good."],
  ["how did I feel in May 2024", "In May 2024 my mood diary covers 1 month, mostly good."],
  ["am I sleeping worse than I used to?", "In my latest 3 months with a sleep record, Apr 2025 to Jun 2025, I slept 7 h 16 min a night on average. In the 15 months with a record before that, Jan 2024 to Mar 2025, I slept 7 h 10 min. That is about the same as before."],
  ["do I walk less than before", "In my latest 3 months with a steps record, Apr 2025 to Jun 2025, I walked 7,431 steps a day on average. In the 15 months with a record before that, Jan 2024 to Mar 2025, I walked 6,514 steps. That is more than before."],
  ["which year did I take the most photos", "I took the most photos in 2021: 45."],
  ["which year did I post the most", "I wrote the most posts in 2019 and 2021: 4 each."],
  ["which year did I travel the most", "I went on the most trips in 2019, 2021, 2022, 2023 and 2025: 1 each."],
  ["which year did I text the most", "My chats had the most messages in 2021: 975. Then 2022 (837)."],
  ["How does this year compare with last year?", "In 2025 my records have 1 trip, 2 notes, 3 posts and 459 messages. 2026 has nothing yet."],
  ["How do 2024 and 2023 compare?", "In 2023 my records have 1 trip, 1 note and 3 posts. In 2024 my records have no trips, 1 note, 3 posts and 666 messages."],
];

test('each shape says exactly what the computer says', async () => {
  const mine = await found;
  for (const [question, said] of SAID) assert.equal(summary(mine, question, TODAY)?.text, said, question);
  for (const question of ['what did I do last Christmas', 'what happened', 'when did I get my cat?', 'lisbn', 'did i ever go to brazil',
    'When did I meet Leo?', 'what was my last trip with Leo', 'How many hours did I work in 2024?', 'Мне было грустно недавно?']) {
    assert.equal(summary(mine, question, TODAY), null, question);
  }
});

test('the numbers are counted straight from the lines', async () => {
  const mine = (await found).filter((entry) => entry.kind !== 'chat');
  const of = (kind: string, year = '') => mine.filter((entry) => entry.kind === kind && entry.day.startsWith(year));
  const numbers = (text: string) => (text.match(/\d[\d,]*/g) ?? []).map((n) => Number(n.replace(/,/g, '')));
  const people = of('person')
    .filter((entry) => !entry.text.includes('(group)'))
    .map((entry) => Number(/([\d,]+) messages$/.exec(entry.text)?.[1].replace(/,/g, '')))
    .sort((a, b) => b - a);
  assert.deepEqual(numbers(summary(mine, 'who do i text the most', TODAY)?.text ?? ''), people.slice(0, 3));
  const anna = of('messages', '2020').reduce((sum, entry) => sum + Number(/Anna Berg \((\d+)\)/.exec(entry.text)?.[1] ?? 0), 0);
  assert.deepEqual(numbers(summary(mine, 'how many messages did I send Anna in 2020', TODAY)?.text ?? ''), [2020, anna]);
  const taken = of('photos', '2025').reduce((sum, entry) => sum + Number(/^(\d+) photo/.exec(entry.text)?.[1] ?? 0), 0);
  assert.deepEqual(numbers(summary(mine, 'how many photos did I take in 2025', TODAY)?.text ?? ''), [taken, 2025]);
  const moods = of('mood', '2025').map((entry) => /mostly (\w+)/.exec(entry.text)?.[1]);
  const many = (word: string) => moods.filter((said) => said === word).length;
  assert.deepEqual(numbers(summary(mine, 'was I happy last year?', TODAY)?.text ?? '').slice(0, 6), [2025, moods.length, many('rad'), many('good'), many('meh'), many('bad')]);
  assert.deepEqual(numbers(summary(mine, 'how many trips did I take', TODAY)?.text ?? '')[0], of('trip').length);
});

test('the answer puts the summary first, with the lines behind it first among the matches', async () => {
  const mine = await found;
  const shown = await answer(mine, 'who do i text the most', undefined, Infinity, 30, TODAY);
  assert.ok(shown.kind === 'found');
  assert.equal(shown.summary, 'I wrote most with Anna Berg: 1,240 messages. Then Leo Hart (1,122) and Grandpa (821).');
  assert.deepEqual(shown.top.slice(0, 3).map((entry) => entry.text.split(':')[0]), ['Anna Berg', 'Leo Hart', 'Grandpa']);
  assert.ok(shown.top.length === 5 && shown.top.every((entry) => shown.records.includes(entry)));
  const last = await answer(mine, 'what was my last trip', undefined, Infinity, 30, TODAY);
  assert.ok(last.kind === 'found' && line(last.top[0]).startsWith('Apr 5, 2025 · trip · Trip to Tokyo'));
  // a model is told the summary as a fact, and the answer keeps it
  const sent: string[] = [];
  const unsure = await answer(mine, 'who do i text the most', async (_, text) => (sent.push(text), "The records don't say."), Infinity, 30, TODAY);
  assert.ok(unsure.kind === 'unsure' && unsure.summary?.startsWith('I wrote most with Anna Berg'));
  assert.ok(sent[0].includes('Counted from these records, and true: I wrote most with Anna Berg: 1,240 messages.'));
  assert.ok(prompt([], 'q', 'Fact.').endsWith('Question: q\n\nCounted from these records, and true: Fact. Do not contradict it.'));
  // a summary when the search itself finds nothing
  const trip: Entry = { day: '2025-04-05', kind: 'trip', text: 'Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 26 photos' };
  assert.deepEqual(search([trip], 'how many countries', 30, TODAY), []);
  assert.deepEqual(await answer([trip], 'how many countries', undefined, Infinity, 30, TODAY), {
    kind: 'found', records: [trip], top: [trip], summary: 'I went to 1 country on my trips: Japan.',
  });
});

test("the testers' questions find better lines", async () => {
  const mine = await found;
  const best = (question: string, n = 3) => rank(mine, question, n, TODAY).map(line);
  assert.deepEqual(new Set(rank(mine, 'what was my last trip', 5, TODAY).map((entry) => entry.kind)), new Set(['trip']));
  // a holiday with nothing in it, and a question that asks for nothing: the latest lines, my own words first
  assert.deepEqual(best('what happened'), [
    'Apr 5, 2025 · my note · Two weeks in Japan: Tokyo and a day in Kyoto.',
    'Apr 15, 2025 · Facebook post · Two weeks in Japan, and I want to stay forever.',
    'Apr 8, 2025 · Instagram post · Cherry blossoms, finally',
  ]);
  assert.deepEqual(best('what did I do last Christmas'), best('what happened'));
  const christmas = await answer(mine, 'what did I do last Christmas', undefined, Infinity, 30, TODAY);
  assert.ok(christmas.kind === 'found' && christmas.outside === 'December 2025' && christmas.latest === 'August 2025');
  const recently = await answer(mine, 'what have I been up to recently', undefined, Infinity, 30, TODAY);
  assert.ok(recently.kind === 'found' && recently.outside === 'October to December 2026' && recently.latest === 'August 2025');
  assert.equal(dataEnds(mine, 'what did I do in 2010', TODAY), null);
  assert.equal(outsideTime(search(mine, 'what did I do in 2010', 30, TODAY), 'what did I do in 2010', TODAY), '2010');
  // my own note before a month of searches; a feeling word ranks the moods on its side
  assert.deepEqual(best('when did I get my cat?', 2), [
    'Mar 9, 2024 · my note · Adopted Pixel the cat',
    'Mar 2024 · searches · Searched for kitten first week; is my cat allowed cheese; cat names',
  ]);
  assert.deepEqual(best('when was i sad'), [
    'Dec 2023 · mood · Mood mostly bad (14 days)',
    'Nov 2024 · mood · Mood mostly bad (14 days)',
    'Jan 2025 · mood · Mood mostly bad (14 days)',
  ]);
  // typos and short forms
  assert.deepEqual(corrected(mine, 'lisbn', TODAY), { question: 'lisbon', meant: [['lisbn', 'lisbon']] });
  assert.deepEqual(corrected(mine, 'When did I mvoe?', TODAY), { question: 'When did I move?', meant: [['mvoe', 'move']] });
  assert.deepEqual(corrected(mine, 'what did grandma say', TODAY).meant, []);
  const typo = await answer(mine, 'lisbn', undefined, Infinity, 30, TODAY);
  assert.ok(typo.kind === 'found' && typo.meant?.[0][1] === 'lisbon' && line(typo.top[0]) === 'Aug 13, 2021 · calendar · Flight to Lisbon');
  assert.ok(best('what did i do for my bday').join(' ').includes('birthday'));
  // "did I ever" with a word no record has: nothing, in any case
  for (const question of ['did i ever go to brazil', 'Did I ever go to Brazil?', 'have I ever been to Peru']) {
    assert.equal((await answer(mine, question, undefined, Infinity, 30, TODAY)).kind, 'nothing', question);
  }
  // holidays are times
  assert.deepEqual(datesIn('last Christmas', TODAY).spans, [['2025-12', '2025-12']]);
  assert.deepEqual(datesIn('last Thanksgiving', '2026-11-20').spans, [['2025-11', '2025-11']]);
  assert.deepEqual(datesIn('Easter 2024', TODAY).spans, [['2024-03', '2024-03']]);
  assert.deepEqual(datesIn('last Easter', TODAY).spans, [['2026-04', '2026-04']]);
  assert.deepEqual(datesIn('в прошлое Рождество', TODAY).spans, [['2026-01', '2026-01']]);
  assert.deepEqual([...datesIn('Что я делала на Новый год?', TODAY).months], [1]);
});
