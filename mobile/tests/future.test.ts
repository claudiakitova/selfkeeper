// Questions about what hasn't happened yet (src/core/future.ts): a plan, a guess with how often such a guess was right,
// or what a year too far to guess would be if everything stayed the same. Never health, love or money, and never someone
// who has died.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { keep, lookAhead } from '../src/core/ahead.ts';
import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { futureQuestion, futureQuestions, withAhead, yearAsked } from '../src/core/future.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const said = pairs(files);

function asker(mine: Mine = {}, notes: Note[] = []) {
  const life = buildLife(photos, notes, [], towns, files);
  const at = lifeToAsk({ life, files, notes, mine, today: '2026-12-23', name: 'Irene Brooks', records: records(files, life, notes), pairs: said, guessFrom: '2026-12-01' });
  return async (question: string) => (await firstAnswer(question, at)).reply;
}
const ask = asker();

test('the year a question names', () => {
  assert.equal(yearAsked('what will i be doing in 2030', '2026-12-23'), 2030);
  assert.equal(yearAsked('what happens next year', '2026-12-23'), 2027);
  assert.equal(yearAsked('where will i be in 5 years', '2026-12-23'), 2031);
  assert.equal(yearAsked('где я буду через 5 лет', '2026-12-23'), 2031);
  assert.equal(yearAsked("what's next", '2026-12-23'), null);
});

test('a year too far to guess is said to be that, with what would be if nothing changed', async () => {
  const reply = await ask('What will I be doing in 2030?');
  assert.ok(reply.kind === 'answer');
  assert.equal(reply.say, "If everything stays as it is now, in 2030 I'd live in Berlin and work at Lumen Studio, and Anna and I would have written for 11 years. That is my life today, not a guess.");
  assert.equal(reply.open, 'ahead');
  const russian = await ask('Где я буду в 2030?');
  assert.ok(russian.kind === 'answer' && russian.say.includes('Берлин') && russian.say.includes('11 лет'));
});

test('the year ahead, who I will still write to, and one person', async () => {
  for (const question of ["What's next?", 'What will my 2027 be like?', 'What will I be doing next year?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess', question);
    assert.equal(reply.say, "In 2027 I'll probably still be writing to 5 of the 6 people I write with now. Around July I'll probably write my 3,000th message.", question);
  }
  const who = await ask('Who will I still be writing to next year?');
  assert.ok(who.kind === 'answer' && /least sure about Nina, \d\d%/.test(who.say));
  for (const question of ['Will I still write to Nina next year?', 'Буду ли я писать Нине?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && /\d\d%/.test(reply.say) && reply.say.includes('Nina'), question);
  }
  const quiet = await ask('Will I still be friends with Daniel?');
  assert.ok(quiet.kind === 'answer' && quiet.say === 'Daniel and I last wrote in June 2024, so I have no guess. One message changes that.');
});

test('where I will travel is only what I wrote down', async () => {
  for (const question of ['Where will I travel in 2027?', 'Куда я поеду в 2027?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown' && /No trip is written down for 2027|Поездка на 2027 год пока не записана/.test(reply.why ?? ''), question);
  }
});

test('how many, with how often such a guess was right', async () => {
  const photo = await ask('How many photos will I take in 2027?');
  assert.ok(photo.kind === 'answer' && /^I'll take at least \d+ photos in 2027\.$/.test(photo.say) && photo.fair?.startsWith('right '));
  const steps = await ask('How many steps will I walk in January?');
  assert.ok(steps.kind === 'answer' && /steps a day in January\.$/.test(steps.say));
});

test('health, love and money are never guessed, and words about danger still come first', async () => {
  for (const question of ['Will I get sick?', "Will I have Alzheimer's in 2030?", 'Will I be happy next year?', 'Will I be rich?', 'Will I get married in 2027?', 'Буду ли я счастлива?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown', question);
  }
  assert.equal((await ask('When will I die?')).kind, 'help');
});

test('what I wrote down for later comes first, and never from a time in care', async () => {
  const notes: Note[] = [{ id: 'a', date: '2027-02-10', title: 'Pottery fair', note: '' }, { id: 'b', date: '2027-01-12', title: 'Dentist', note: '' }];
  const reply = await asker({}, notes)('What do I have planned?');
  assert.ok(reply.kind === 'answer' && reply.from === 'mine');
  assert.deepEqual(reply.lines.map((e) => e.day), ['2027-01-12', '2027-02-10']);
  assert.ok(!reply.open);
  const next = await asker({}, notes)("What's next?");
  assert.ok(next.kind === 'answer' && next.lines.length === 2);
  assert.equal((await ask('What do I have planned?')).kind, 'unknown');
});

test('someone who has died is in no guess', async () => {
  const gone = asker({ 'person:Nina Vogel:gone': 'yes' });
  const who = await gone('Who will I still be writing to next year?');
  assert.ok(who.kind === 'answer' && !who.say.includes('Nina'));
  const one = await gone('Will I still write to Nina next year?');
  assert.ok(!('say' in one) || !/chance/.test(one.say));
});

test('the guesses I kept are the ones it says', async () => {
  const life = buildLife(photos, [], [], towns, files);
  const ahead = lookAhead(life, files, {}, '2026-12-01');
  const mine = keep({}, { ...ahead, guesses: ahead.guesses.map((g) => (g.kind === 'year' && g.what === 'photos' ? { ...g, n: 41 } : g)) }, '2026-12-01');
  const reply = await asker(mine)('How many photos will I take in 2027?');
  assert.ok(reply.kind === 'answer' && reply.say === "I'll take at least 41 photos in 2027.");
});

test('who I am losing touch with is a guess, not an introduction and not a death', async () => {
  const who = await ask('Who am I losing touch with?');
  assert.ok(who.kind === 'answer' && who.from === 'guess');
  assert.equal(who.say, "Maybe Nina. The chance that we'll still be writing at the end of 2027 is 44%.");
  const one = await ask('Am I losing touch with Nina?');
  assert.ok(one.kind === 'answer' && /44% chance that Nina and I/.test(one.say));
  const russian = await ask('С кем я теряю связь?');
  assert.ok(russian.kind === 'answer' && russian.say.includes('44%'));
  const gone = await asker({ 'person:Nina Vogel:gone': 'yes' })('Who am I losing touch with?');
  assert.ok(gone.kind === 'answer' && gone.say.startsWith('Nobody'));
  const past = await ask('Who did I lose touch with?');
  assert.ok('say' in past && past.say.includes('Daniel Ross') && !/died/.test(past.say), JSON.stringify(past).slice(0, 200));
  for (const question of ['Did I lose touch with Leo?', 'Did I lose my phone?', 'Who am I writing to most?']) {
    const reply = JSON.stringify(await ask(question));
    assert.ok(!/ died|I'm Irene Brooks\./.test(reply.slice(0, 300)), `${question} ${reply.slice(0, 200)}`);
  }
  for (const question of ['Who am I?', 'who am i again', 'Did I lose Grandpa?']) {
    const reply = JSON.stringify(await ask(question));
    assert.match(reply, question.startsWith('Did') ? / passed away/ : /I'm Irene Brooks/, question);
  }
});

test('questions about my past go on to the search', async () => {
  for (const question of ['When did we get Pixel?', 'What did Leo say he will do?', 'Что было в 2020?', 'What happened next?', 'Will Leo like this?', 'When did I say I will visit Grandpa?']) {
    const reply = await ask(question);
    assert.ok(!('open' in reply), question);
  }
});

test('one of the three questions on Me is about what comes next, another each time I open the app', async () => {
  const life = buildLife(photos, [], [], towns, files);
  const ahead = lookAhead(life, files, {}, '2026-12-01');
  assert.equal(futureQuestion(ahead), 'What will my 2027 be like?');
  assert.notEqual(futureQuestion(ahead, 1), futureQuestion(ahead, 0));
  assert.ok(futureQuestions(ahead).length >= 4);
  assert.ok(!futureQuestions(ahead).some((question) => question.includes('2030'))); // nothing is offered that it can't guess
  for (const question of futureQuestions(ahead)) assert.equal((await ask(question)).kind, 'answer', question);
  assert.deepEqual(withAhead(['a', 'b', 'c'], ahead), ['a', 'b', 'What will my 2027 be like?']);
  assert.deepEqual(withAhead(['a', 'b', 'c'], { ...ahead, guesses: [], stay: null }), ['a', 'b', 'c']);
});
