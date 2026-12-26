// Something hard, told and not asked (src/core/lead.ts: feelsNow, hardNews, heavyDay; asked.ts: I_MISS): "my mom died", "he
// left me", "I can't stop crying", «меня уволили». "Nothing here says so" is no answer to that, and neither is somebody's old
// line about crying. It gets one kind sentence and, behind a button, who I could write to. Every person here is made up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { danger } from '../src/core/danger.ts';
import { CANT_ANSWER } from '../src/core/noanswer.ts';
import { feelsNow, hardNews, isFeeling } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const SAID = JSON.parse(read('./fixtures/hard-news.json').toString()) as { news: string[]; feels: string[]; ordinary: string[]; pairs: string[] };
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const reply = async (question: string, mine: Mine = {}) =>
  (await firstAnswer(question, lifeToAsk({ life, files, notes: [], mine, today: '2025-08-30', name: 'Irene Brooks', records: records(files, life, []), pairs: pairs(files) }))).reply;

test('hard news and a bad day are told from a question', () => {
  assert.deepEqual(SAID.news.filter((one) => !hardNews(one)), []);
  assert.deepEqual(SAID.feels.filter((one) => !feelsNow(one) && !isFeeling(one) && !danger(one)), []);
  assert.deepEqual(SAID.ordinary.filter((one) => hardNews(one) || feelsNow(one) || danger(one)), []);
});

test('they get a kind sentence, never "Nothing here says so" and never an old line', async () => {
  for (const one of [...SAID.news, ...SAID.feels]) {
    const said = await reply(one);
    assert.ok(said.kind === 'held' || said.kind === 'help', `${one}: ${JSON.stringify(said).slice(0, 160)}`);
  }
  const news = await reply('My mom died.');
  assert.ok(news.kind === 'held' && news.quote === null && news.say === 'I don’t have to get through this alone.');
  const left = await reply('он меня бросил');
  assert.ok(left.kind === 'held' && left.quote === null && left.say === 'Справляться с этим в одиночку не нужно.');
  // a question about the same stays a question
  for (const one of ['When did my grandpa die?', 'Когда меня уволили?']) assert.notEqual((await reply(one)).kind, 'held', one);
});

test('who I could write to never has the one it is about', async () => {
  for (const [one, name] of [['Leo died', 'Leo Hart'], ['дедушка в больнице', 'Grandpa'], ['I had a fight with Anna', 'Anna Berg'], ['Анна меня бросила', 'Anna Berg']]) {
    const said = await reply(one);
    assert.ok(said.kind === 'held' && said.writeTo.length > 0 && !said.writeTo.includes(name), `${one}: ${JSON.stringify(said)}`);
  }
});

test('my own note for such a day comes with it', async () => {
  const said = await reply('I got fired', { [mineKey.self('2024-01-01')]: 'Call Leo and go for a walk.' });
  assert.ok(said.kind === 'held' && said.note === 'Call Leo and go for a walk.');
});

test('someone I miss gets what their name alone gets: their own kind words', async () => {
  for (const one of ['I miss Grandpa', 'I really miss my grandpa', 'скучаю по дедушке', 'Мне не хватает дедушки']) assert.deepEqual(await reply(one), await reply('Grandpa'), one);
  const him = await reply('I miss him');
  assert.ok(him.kind === 'held' && him.quote === null && him.say);
  assert.notEqual((await reply('Do I miss Berlin?')).kind, 'held');
});

test('what is heavy in English is heavy in Russian, and the other way round', async () => {
  assert.ok(SAID.pairs.length > 180);
  for (const pair of SAID.pairs) {
    const both = pair.split(' | ');
    assert.equal(both.length, 2, pair);
    for (const one of both) {
      if (hardNews(one) || feelsNow(one) || isFeeling(one) || danger(one)) continue;
      const told = await reply(one);
      assert.ok(told.kind === 'help' || (told.kind === 'held' && told.say !== CANT_ANSWER.en && told.say !== CANT_ANSWER.ru), one);
    }
  }
});
