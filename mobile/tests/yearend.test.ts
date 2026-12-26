// Around New Year (src/core/yearend.ts): the year that ends, told on Today and offered under "Ask myself", with the
// made-up life (Irene, from the demo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { addDays } from '../src/core/dates.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { todaysQuestions } from '../src/core/offer.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';
import { endingYear, kindYear, yearEnd } from '../src/core/yearend.ts';
import { langOf, replyWords } from '../src/ui/ask/say.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const photoOf = (id: string) => photos.find((photo) => photo.id === id);
const end = (today: string, mine: Mine = {}) => yearEnd(life, files, mine, today, photoOf);

test('the year that ends, only around New Year', () => {
  assert.equal(endingYear('2025-12-26'), null);
  assert.equal(endingYear('2025-12-27'), '2025');
  assert.equal(endingYear('2026-01-03'), '2025');
  assert.equal(endingYear('2026-01-04'), null);
  const days = Array.from({ length: 366 }, (_, i) => addDays('2025-06-01', i));
  assert.deepEqual(days.filter((day) => end(day)), Array.from({ length: 12 }, (_, i) => addDays('2025-12-30', i))); // until January 10
  for (const day of ['2025-12-31', '2026-01-01', '2026-01-10']) assert.equal(end(day)?.year, '2025', day);
});

test('it is told in its own line with a picture, and leads to the next one', () => {
  const card = end('2025-12-31');
  assert.ok(card);
  assert.equal(card.next, '2026');
  assert.match(card.line, /^At home in Berlin\. .*Talked most with /);
  assert.ok(card.photoId && photoOf(card.photoId)?.day.startsWith('2025'));
  // a year with one thing to say is left alone, and so is a year that isn't here
  assert.equal(yearEnd({ ...life, years: life.years.map((year) => ({ ...year, months: year.months.map((month) => ({ ...month, talk: [], music: [], trips: [] })) })) }, files, {}, '2025-12-31', photoOf), null);
  assert.equal(yearEnd({ ...life, years: [] }, files, {}, '2025-12-31', photoOf), null);
  // when my copies end in January, those days aren't my year
  assert.equal(yearEnd({ ...life, years: life.years.map((year) => ({ ...year, months: year.months.slice(0, 1) })) }, files, {}, '2025-12-31', photoOf), null);
});

test('never a year that could hurt, and nobody I keep out', () => {
  const hard: Mine[] = [
    { [mineKey.care('2025')]: 'yes' },
    { [mineKey.care('2025-03')]: 'The hospital.' },
    { [mineKey.personGone('Grandpa')]: 'yes' }, // I didn't say when: it may be this year
    { [mineKey.personGone('Grandpa')]: 'last spring' },
    { [mineKey.personGone('Grandpa')]: '2025' },
    { [mineKey.personGone('Grandpa')]: '14 March 2025' },
  ];
  const at = { life, files, notes: [], today: '2025-12-31' };
  for (const mine of hard) {
    assert.equal(kindYear(mine, '2025'), false, JSON.stringify(mine));
    assert.equal(end('2025-12-31', mine), null, JSON.stringify(mine));
    assert.ok(!todaysQuestions({ ...at, mine }).some((question) => question.includes('2025')), JSON.stringify(mine));
  }
  // nobody marked, but a note of mine tells of it
  // the card names people and counts, so only a death or somebody who hurt me keeps it away; the question's answer shows lines of mine, so any hard one does
  for (const [date, title, there, asked] of [
    ['2025-04-02', 'Grandpa died', false, false],
    ['2025-11-20', 'Mom’s funeral', false, false],
    ['2019-04-02', 'Grandpa died', true, true],
    ['2025-04-02', 'Watched a film where she died', true, false],
    ['2025-04-02', 'Three weeks in the hospital. I did not want to be here anymore.', true, false],
    ['2025-04-02', 'The scan was bad. It is cancer. Surgery in January.', true, false],
    ['2025-04-02', 'Lost my job', true, false],
    ['2025-04-02', 'Dad had a stroke', true, false],
    ['2025-04-02', 'He hit me. I told everyone I fell.', false, false],
    ['2025-04-02', 'Leo hit me again', false, false],
    ['2025-04-02', 'Лео меня ударил', false, false],
    ['2019-04-02', 'Leo hit me again', true, true],
    ['2025-04-02', 'Leo left me', true, false],
    ['2025-04-02', 'Лео ушёл от меня', true, false],
    ['2025-04-02', 'Planted tomatoes on the balcony', true, true],
  ] as const) {
    const told = buildLife(photos, [{ id: 'n', date, title, note: '' }], [], towns, files);
    assert.equal(!!yearEnd(told, files, {}, '2025-12-31', photoOf), there, title);
    assert.equal(todaysQuestions({ ...at, life: told, mine: {} }).some((question) => question.includes('2025')), asked, title);
  }
  // told only in a chat, where it may be a game: the card stays and names no one
  const [[, chat]] = files.replies;
  const said: typeof files = Object.assign(Object.create(Object.getPrototypeOf(files)), files, { replies: [...files.replies, ['2025-04-02', chat, '', 'He hit me again. I told everyone I fell.']] });
  const told = yearEnd(buildLife(photos, [], [], towns, said), said, {}, '2025-12-31', photoOf);
  assert.ok(told && /^At home in Berlin\. /.test(told.line) && !told.line.includes('Talked most'), told?.line);
  // someone who died years ago, or whom I keep out of Today, isn't named, and the year still is told
  const names = /Talked most with (.*?)\. /.exec(`${end('2025-12-31')?.line} `)?.[1].split(/, | and /) as string[];
  assert.equal(names.length, 3);
  for (const mine of [{ [mineKey.personGone(names[0])]: 'March 2019' }, { [mineKey.personQuiet(names[0])]: 'yes' }] as Mine[]) {
    const card = end('2025-12-31', mine);
    assert.ok(card && !card.line.includes(names[0]) && card.line.includes(names[1]));
    // and the question isn't offered, since its answer names who I wrote with most
    assert.ok(!todaysQuestions({ ...at, mine }).includes('What was my 2025 like?'));
  }
});

test('an answer about a whole year or month opens its page', async () => {
  const at = lifeToAsk({ life, files, notes: [], mine: {}, today: '2025-12-31', name: 'Irene Brooks', records: records(files, life), pairs: pairs(files) });
  const page = async (question: string) => {
    const { reply } = await firstAnswer(question, at);
    assert.equal(reply.kind, 'answer', question);
    return reply.kind === 'answer' && reply.see ? [reply.see, replyWords(langOf(question)).see(reply.see)] : null;
  };
  assert.deepEqual(await page('What was my 2024 like?'), ['2024', 'See my 2024']);
  assert.deepEqual(await page('How was my year?'), ['2025', 'See my 2025']);
  assert.deepEqual(await page('Каким был мой 2024 год?'), ['2024', 'Открыть: 2024']);
  assert.deepEqual(await page('How was April 2025?'), ['2025-04', 'See April 2025']);
  // a season or two years have no page of their own, and a count isn't about the whole of a time
  assert.deepEqual(await page('How was last summer?'), null);
  assert.deepEqual(await page('How many trips did I take in 2025?'), null);
});

test('the first question under "Ask myself" is about it, with an answer', async () => {
  const at = { life, files, notes: [], mine: {} };
  for (const today of ['2025-12-27', '2025-12-31', '2026-01-03']) {
    const three = todaysQuestions({ ...at, today });
    assert.equal(three[0], 'What was my 2025 like?');
    assert.equal(new Set(three).size, 3);
    assert.ok(!three.slice(1).some((question) => /^What happened in|I forgot/.test(question)), three.join(' | '));
    const { reply } = await firstAnswer(three[0], lifeToAsk({ ...at, today, name: 'Irene Brooks', records: records(files, life), pairs: pairs(files) }));
    assert.ok(reply.kind === 'answer' && /^In 2025 I lived in Berlin/.test(reply.say), JSON.stringify(reply).slice(0, 300));
  }
  assert.ok(!todaysQuestions({ ...at, today: '2026-01-04' }).includes('What was my 2025 like?'));
});

test('every other day of it the second question is what changed, when something did', async () => {
  const at = { life, files, notes: [], mine: {} };
  const days = ['2025-12-27', '2025-12-28', '2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03'];
  const asked = days.filter((today) => todaysQuestions({ ...at, today })[1] === 'What changed in 2025?');
  assert.equal(asked.length, 4);
  for (const today of asked) {
    const { reply } = await firstAnswer('What changed in 2025?', lifeToAsk({ ...at, today, name: 'Irene Brooks', records: records(files, life), pairs: pairs(files) }));
    assert.ok(reply.kind === 'answer' && /^Compared with 2024, .* I went to Tokyo and Kyoto in 2025, and on no trip in 2024\./u.test(reply.say), JSON.stringify(reply).slice(0, 300));
  }
  // not when the year before was a hard one
  for (const mine of [{ [mineKey.care('2024')]: 'yes' }, { [mineKey.personGone('Grandpa')]: 'May 2024' }] as Mine[]) {
    assert.ok(!days.some((today) => todaysQuestions({ ...at, mine, today }).includes('What changed in 2025?')), JSON.stringify(mine));
  }
});
