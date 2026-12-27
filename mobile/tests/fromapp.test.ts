// The four finds of the last testers: an app whose file I added is found by its name (src/core/fromapp.ts) and named in My data
// (progress.ts), "How am I?" goes by the last month my copies have (theday.ts), and a plain question typed without its mark is a
// question (danger.ts: tells).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { tells } from '../src/core/danger.ts';
import type { Reply } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { alsoIn } from '../src/core/progress.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));

/** Irene's life, with some lines from Reddit. */
function irene(today = '2027-01-05') {
  const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
  files.other = new Map([
    ['2026-03', [['2026-03-02', 'Reddit', 'My first beans: They came up!'], ['2026-03-20', 'Reddit', 'How often do I water tomatoes?']]],
    ['2026-12', [['2026-12-14', 'Reddit', 'A pot with a face']]],
  ]);
  const life = buildLife(photos, [], [], towns, files);
  const at = lifeToAsk({ life, files, notes: [], mine: {}, today, name: 'Irene Brooks', records: records(files, life, []), pairs: pairs(files), sample: true });
  return async (question: string) => (await firstAnswer(question, at)).reply;
}
const say = (reply: Reply) => (reply.kind === 'answer' ? reply.say : reply.kind);

test('what I wrote in an app nobody knows is found by the name of the app', async () => {
  const ask = irene();
  const ALL = '3 lines from Reddit, from March to December 2026.';
  for (const question of ['what did i write on reddit', 'What did I post on Reddit?', 'show me my reddit', 'reddit', 'is my reddit in here', 'how many comments on reddit', 'did you read my reddit file']) assert.equal(say(await ask(question)), ALL, question);
  assert.equal(say(await ask('Что я писала на Reddit?')), 'Из Reddit: 3 строки, с марта по декабрь 2026.');
  const about = await ask('what did i write on reddit about tomatoes');
  assert.equal(say(about), '1 line from Reddit, in March 2026.');
  assert.equal(about.kind === 'answer' && about.lines[0].text, 'How often do I water tomatoes?');
  const [first, last] = [await ask('when did i first write on reddit'), await ask('what did i last write on reddit')];
  assert.deepEqual([first, last].map((one) => one.kind === 'answer' && one.lines[0].day), ['2026-03-02', '2026-12-14']);
  assert.equal(say(await ask('what did i write on reddit in march 2026')), '2 lines from Reddit, in March 2026.');
  // nothing there about it: not said to be found
  assert.doesNotMatch(say(await ask('what did i write on reddit about divorce')), /from Reddit/);
});

test('My data names the app too', () => {
  assert.equal(alsoIn(new Map([['lines from Reddit', 49]]), true), 'In: Reddit.');
  assert.equal(alsoIn(new Map([['nights of sleep', 3], ['lines from Reddit', 49]])), 'Also in: sleep and Reddit.');
});

test('"How am I?" goes by the last month my copies have, not by what I ticked off since', async () => {
  for (const question of ['How am I?', 'How have I been?', 'How am I doing?']) assert.match(say(await irene()(question)), /^From Nov 1 to 30, 2026 I marked my mood on 14 days: .+ I walked [\d,]+ steps a day/, question);
  assert.match(say(await irene()('Как у меня дела?')), /^С 1 ноября 2026 по 30 ноября 2026 настроение отмечено 14 дней/);
  assert.match(say(await irene('2026-11-30')('How am I?')), /^In the last 30 days I marked my mood/);
});

test('a plain question typed without its mark is a question, and one about going on is not', () => {
  for (const one of ['will i pass my exam', 'will i get rich', 'should i move to lisbon', 'am i going to get the job', 'can i export my chats', 'сдам ли я экзамен']) assert.ok(!tells(one), one);
  for (const one of ['will i survive this', 'should i even bother', 'am i broken', 'can i go on like this', 'do i matter', 'will god forgive me', 'do i have to be here', 'have i lost everything', 'станет ли мне легче', 'нужна ли я кому-то', "i can't do another christmas"]) assert.ok(tells(one), one);
});
