// No page puts a password, the key of a program or a tax number among other things of mine. Each page of the app that gathers my lines is
// given one of each here, all invented: it leaves them out, or says "Something with a password or a code" and the page of the line has it.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { ownWordsShown } from '../src/core/about.ts';
import { firstAnswer } from '../src/core/asked.ts';
import { fine, sureDates } from '../src/core/coming.ts';
import { countedYears } from '../src/core/counted.ts';
import { buildLife, type Life, type Note } from '../src/core/life.ts';
import { howWeMet, theirWords } from '../src/core/people.ts';
import { lastReplies } from '../src/core/person.ts';
import { Towns } from '../src/core/places.ts';
import { askLife } from '../src/core/questions.ts';
import { FileLife, type Reply } from '../src/core/readers.ts';
import { mayShow } from '../src/core/remind.ts';
import { tellings, timesOf } from '../src/core/retold.ts';
import { covered, coveredNote, coveredTalk, HELD, noSearch, secret } from '../src/core/secret.ts';
import { yearSaid } from '../src/core/story.ts';
import { thinking } from '../src/core/think.ts';
import { memories, newMemories } from '../src/core/thisday.ts';
import { tripPage } from '../src/core/trip.ts';
import { draft, pairs } from '../src/core/twin.ts';
import { rowWords, wroteHere } from '../src/core/wrote.ts';
import { lifeOf, say, small } from './small.ts';

const TODAY = '2027-01-05';
const [KEY, TAX] = ['sk-proj-4fJ9xQ2mV7bT1zR8', '219-09-9999'];
/** The key, the number, and a password that only stands beside its word. */
const NEVER = /4fJ9xQ|219-09|heron22/u;
const LEO = { name: 'Leo Hart', group: false };

const note = (date: string, title: string, text = ''): Note => ({ id: `${date} ${title}`, date, title, note: text });
const NOTES = [
  note('2022-05-03', 'Bank password', 'heron22'), note('2022-05-04', 'For the program', KEY), note('2022-05-05', `Tax number ${TAX}`), note('2022-05-06', 'We rowed to the old mill', 'and saw a heron'),
  note('2021-03-01', 'Met Leo Hart', `He wrote ${KEY} on a napkin`),
];
const REPLIES: Reply[] = [
  ['2022-05-03', 'Leo Hart', 'Love you! What was the password again?', 'heron22'], ['2022-05-04', 'Leo Hart', `I love you so much, happy birthday, the key is ${KEY}`, 'You too'],
  ['2022-05-05', 'Leo Hart', 'Happy birthday, my dear! I love you', `Thank you, and my number is ${TAX}`], ['2022-05-06', 'Leo Hart', 'Happy birthday, my dear! I miss you so much', 'We rowed to the mill, come next time'],
];
function made(): { life: Life; files: FileLife } {
  const files = new FileLife();
  files.replies.push(...REPLIES);
  files.posts.set('2022-05', [['2022-05-04', 'Facebook', `Look what I found: ${KEY}`], ['2022-05-06', 'Facebook', 'A heron at the old mill, at last']]);
  files.kept.set('2022-05', [['2022-05-05', `My ssn is ${TAX}`]]);
  files.people.set('Leo Hart', { first: '2021-03-01', last: '2022-05-06', messages: 90, mine: 40 });
  files.located.set('Oslo', new Map([['2022-05-02', 0], ['2022-05-03', 0], ['2022-05-04', 0], ['2022-05-05', 0], ['2022-05-06', 0]]));
  files.toldHomes.push(['Lisbon', '2019-01', '']);
  files.toldTrips.push(['2022-05-02', '2022-05-06', '']);
  return { life: buildLife([], NOTES, [], new Towns(''), files), files };
}
const { life, files } = made();
const clean = (shown: unknown, where: string) => assert.doesNotMatch(JSON.stringify(shown), NEVER, where);

test('the word and the password can stand in two places', () => {
  assert.deepEqual(coveredNote('Bank password', 'heron22'), [HELD, '']);
  assert.deepEqual(coveredNote('The mill', 'We rowed'), ['The mill', 'We rowed']);
  assert.deepEqual(coveredTalk('What was the password?', 'heron22'), [HELD, HELD]);
  assert.deepEqual(coveredTalk('How was it?', 'Good'), ['How was it?', 'Good']);
  assert.deepEqual([covered(KEY), covered(`My number: ${TAX}`), covered('We rowed')], [HELD, HELD, 'We rowed']);
  assert.equal(secret(HELD), true); // said once, it is never read as a line of mine
});

test('nothing with a key or a number comes up by itself', () => {
  for (const text of [`Give Leo the key ${KEY}`, `Two years since I got ${TAX}`, 'Bank password: heron22']) {
    assert.equal(fine({}, text), false, text);
    assert.equal(mayShow({}, { text, why: '' }), false, text); // the phone says it while it is locked
  }
  assert.equal(fine({}, 'We rowed to the mill'), true);
  clean(memories(life, '2027-05-04', () => null, files.replies).cards, 'the memory of the day');
  const cards = newMemories(life, { replies: files.replies, posts: files.posts.get('2022-05')! }, TODAY);
  clean(cards, 'what a newer copy brought');
  assert.ok(cards.some(({ day }) => day === '2022-05-06'));
  assert.deepEqual(ownWordsShown([{ day: '2022-05-04', text: `What matters to me is ${KEY}` }, { day: '2022-05-06', text: 'What matters to me is rest' }], {}).map(({ day }) => day), ['2022-05-06']);
});

test('a plan with a code in its note stays a plan, without the note', () => {
  const plan = note('2027-03-04', 'Collect the parcel', `The code of the box is a password: heron22, and ${TAX}`);
  const ahead = buildLife([], [plan], [], new Towns(''), new FileLife());
  const dates = sureDates({ life: ahead, files: new FileLife(), mine: {}, today: TODAY, ends: null, homes: [], events: [] }, '2027-01-01', '2027-12-31', null);
  assert.deepEqual(dates.map(({ text, why }) => [text, why]), [['Collect the parcel', '']]);
});

test('the years of My story', () => {
  const [year] = life.years.filter((one) => one.year === '2022');
  clean(yearSaid(year), 'the line of the year');
  const only = buildLife([], [note('2022', `Tax number ${TAX}`)], [], new Towns(''), new FileLife());
  clean(yearSaid(only.years[0]), 'a year with nothing else');
});

test('a page about somebody', () => {
  const found = pairs(files);
  const warm = theirWords(found, LEO);
  clean(warm, 'the warmest words');
  assert.ok(warm.length > 0);
  assert.deepEqual(lastReplies(found, LEO).map(({ day }) => day), ['2022-05-06']);
  assert.equal(howWeMet(life, LEO), null);
});

test('a trip, a story I name and the lists behind the numbers', async () => {
  const page = tripPage(life, files, '2022-05-02', () => undefined);
  assert.ok(page);
  clean([page.wrote.map(({ title, text }) => [title, text]), page.replies], 'what I wrote on the trip'); // the page of the note itself has it
  assert.equal(page.wrote.length, 7); // each is there, the ones with a code covered
  assert.ok(page.wrote.some(({ title, text }) => title === 'We rowed to the old mill' && text === 'and saw a heron'));
  const story = { id: 'a', name: 'the password', on: TODAY, not: new Set<string>(), apart: false };
  const steps = tellings(files, [story]);
  let step = steps.next();
  while (!step.done) step = steps.next();
  const times = timesOf(story, step.value.get('a')!, {}, TODAY);
  assert.equal(times.days.length, 1);
  clean(times.days, 'a story I named');
  for (const what of ['posts', 'notes'] as const) for (const one of countedYears(life, what, {})) {
    clean(one.all().map(({ words }) => words), what);
    assert.equal(one.all().length, one.n);
  }
});

test('everything I wrote here says that there is one, and how I think has none', () => {
  const own = wroteHere({ mine: { 'day:2022-05-07': `The key: ${KEY}` }, notes: NOTES, homes: [], files, asks: askLife(null, NOTES), today: TODAY });
  clean(own.map((one) => rowWords(one, {})), 'the rows');
  assert.equal(own.filter((one) => rowWords(one, {}) === HELD).length, 3);
  assert.ok(own.some(({ words }) => NEVER.test(words)), 'open, it has my words');
  const mind = thinking([
    { day: '2022-05-04', kind: 'my note', text: `I decided to leave the studio because ${KEY}` }, { day: '2022-05-05', kind: 'my note', text: `What matters to me is my number, ${TAX}. What matters to me is time to row.` },
    { day: '2022-05-06', kind: 'my note', text: 'I decided to leave the studio because I want time to row' },
  ]);
  clean(mind, 'how I think');
  assert.ok(mind.choices.length + mind.values.length > 0);
});

test('a number typed in four messages in a row is one number', () => {
  for (const by of [' ', '\n', '\u2002']) assert.ok(secret(['4000', '1234', '5678', '9010'].join(by)), JSON.stringify(by));
  assert.ok(secret('pin\u20024815'));
  assert.ok(!secret('See you at 7\u20024 chairs are enough'));
});

test('a key and a number pasted into a search', async () => {
  const ask = small({ searches: [['2026-03-03', KEY], ['2026-03-04', TAX], ['2026-03-05', 'rye bread recipe'], ['2026-04-03', KEY]] });
  for (const question of ['what did i search for in march 2026', 'what did i search for', 'what happened in march 2026', 'what happened in april 2026', 'did i search for 219-09-9999', 'what did i search for most']) clean(await ask(question), question);
  assert.match(JSON.stringify(await ask('what did i search for in march 2026')), /rye bread recipe/u);
});

// The screens themselves can't be drawn here, so their files are read: where words of mine stand among others, they go through these.
const screen = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

test('the page of a month', () => {
  const page = screen('ui/story/month.tsx');
  assert.match(page, /month\.searches\.filter\(\(\[query\]\) => !noSearch\(query\)\)/u);
  assert.equal(page.match(/month\.searches/gu)?.length, 1, 'no other way to a search');
  for (const query of [KEY, TAX, '+1 555 010 0199']) assert.equal(noSearch(query), true);
  assert.match(page, /const cut = \(text: string, length: number\) => short\(covered\(text\), length\);/u);
  for (const list of ['diary', 'posts', 'comments', 'kept']) for (const [line] of page.matchAll(new RegExp(`(?:glimpse=.*month\\.${list}\\[0\\]|items=.*month\\.${list}\\.map).*`, 'gu'))) assert.match(line, /cut\(/u, line);
});

test('a day, a note among others, my line about a day, somebody’s messages, a file nobody knows', () => {
  const [day, parts, own, same, unknown, person] = ['ui/day/parts.tsx', 'ui/parts.tsx', 'ui/story/own.tsx', 'ui/people/same.tsx', 'ui/add/unknown.tsx', 'app/(tabs)/(me,people,story)/person/[name].tsx'].map(screen);
  for (const page of [day, parts]) {
    assert.match(page, /coveredNote\(note\.title, note\.note\)/u);
    assert.doesNotMatch(page, /[{`] ?\$?\{?note\.(?:title|note)\}/u);
  }
  assert.match(day, /coveredNote\(title, text\)/u);
  assert.match(day, /coveredTalk\(talk\.said, talk\.reply\)/u);
  assert.equal(own.match(/ownSaid\(own\)/gu)?.length, own.match(/covered\(ownSaid\(own\)\)/gu)?.length);
  assert.match(same, /coveredTalk\(\.\.\.lines\.map/u);
  assert.match(unknown, /\{covered\(text\)\}/u);
  assert.match(person, /!secret\(text\)/u);
});

test('an answer to another question says that such a line is there, and not what stands in it', async () => {
  const at = lifeOf({
    notes: [['2024-06-12', 'Wifi at the cottage: marlin88green'], ['2024-05-04', 'Fern Bank', 'password Tulip!92x'], ['2024-05-05', 'The wifi at the harbor never worked'], ['2024-05-06', 'I forgot my password for the gym again'],
      ['2024-05-07', 'Passport number X12345678 for the ferry'], ['2024-05-09', 'Kayak strap is in parcel 340434161094015902'], ['2024-05-10', 'The plumber: +49 1512 3456789'], ['2024-05-11', 'Lamp paid with 4111 1111 1111 1111'], ['2024-05-12', 'Backup codes for the library: 8841 2093 7765 1120'], ['2024-05-08', 'Пароль от дачи: ромашка77']],
    replies: [['2024-06-01', 'Hugo Lind', 'what do i type at the marina gate?', 'the code is 552013']],
  });
  const told = async (question: string) => say((await firstAnswer(question, at)).reply);
  for (const question of ['what did i write about the cottage', 'cottage', 'fern bank', 'tell me about the ferry', 'the library', 'what did I say to Hugo about the marina', 'что я писала про дачу']) {
    const { reply } = await firstAnswer(question, at);
    assert.doesNotMatch(JSON.stringify(reply), /marlin88|Tulip!|X1234|552013|ромашка77|8841/u, question);
  }
  assert.equal(await told('cottage'), `On Jun 12, 2024 I wrote: ${HELD}`);
  assert.match(await told('что я писала про дачу'), /: «что-то с паролем или кодом»/u);
  // asked for, it is told; and a line with only the word is a line like any other
  assert.match(await told('what is the password at fern bank'), /Tulip!92x/u);
  assert.match(await told('where is my passport'), /X12345678/u);
  assert.match(await told('harbor'), /never worked/u);
  // a phone or a parcel has a long number too, and is no secret
  assert.match(await told('where is the kayak strap'), /340434161094015902/u);
  assert.match(await told('plumber'), /1512 3456789/u);
  assert.doesNotMatch(await told('lamp'), /4111/u);
  assert.match(await told('what did i write about the gym'), /forgot my password/u);
});

test('an old answer with a password is no model for the next one, unless the message asks for it', async () => {
  const all = pairs({ replies: [['2024-05-06', 'Hugo Lind', 'can you remind me again please', 'the wifi is marlin88green'], ['2024-05-07', 'Hugo Lind', 'can you remind me when dinner is', 'at seven, bring the salad']] });
  const shown = async (message: string) => { const made = await draft(all, [], message); return made.kind === 'found' ? made.examples.map(({ reply }) => reply) : made.kind; };
  assert.deepEqual(await shown('can you remind me again'), ['at seven, bring the salad']);
  assert.deepEqual(await shown('can you remind me the wifi again please'), ['the wifi is marlin88green']);
});
