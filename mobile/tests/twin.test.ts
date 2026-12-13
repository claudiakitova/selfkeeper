// The twin on the phone against twin.py on the computer (fixture demo-twin.json): the same past replies for the same
// message, the same notes on how Mira writes, the same words sent to a model, and the same check of what it writes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records, type Entry } from '../src/core/ask.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, latestReplies, readFiles, type Reply } from '../src/core/readers.ts';
import { checked, draft, latest, loose, pairs, similar, SYSTEM, tokens, voice, type Pair } from '../src/core/twin.ts';
import { boxWords } from '../src/ui/ask/box.ts';
import { exportEntries, folderFiles } from './walk.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const want = JSON.parse(read('fixtures/demo-twin.json').toString());
const photos = JSON.parse(read('fixtures/demo-photos.json').toString()).photos;

async function mira(): Promise<{ found: Pair[]; life: Entry[] }> {
  const files = new FileLife();
  await readFiles(await exportEntries(folderFiles(new URL('../../demo/exports', import.meta.url)), files.skipped), [], towns, files);
  return { found: pairs(files), life: records(files, buildLife(photos, [], [], towns, files), [], false) };
}

test('the same past replies for the same message as the computer', async () => {
  const { found } = await mira();
  const numbered = (some: Pair[]) => some.map((pair) => found.indexOf(pair));
  assert.equal(found.length, want.count);
  assert.deepEqual(numbered(latest(found)), want.latest);
  for (const { message, person, tokens: words, similar: close, loose: closest, draft: shown } of want.messages) {
    assert.deepEqual(tokens(message), words, message);
    assert.deepEqual(numbered(similar(found, message, person)), close, message);
    assert.deepEqual(numbered(loose(found, message, person)), closest, message);
    const result = await draft(found, [], message, undefined, person);
    assert.ok(result.kind === 'found');
    assert.deepEqual({ examples: numbered(result.examples), loose: result.loose ?? false }, shown, message);
  }
  const first = similar(found, 'See you at 7?')[0];
  assert.deepEqual([first.person, first.reply.split('\n')[0]], ['Leo Hart', "yes! I'll bring wine"]);
});

test('when no message is close enough, the closest ones that share a word, marked loose', async () => {
  const { found, life } = await mira();
  const result = await draft(found, life, 'Hey! Are you free for coffee on Saturday?', undefined, 'Anna Berg');
  assert.ok(result.kind === 'found' && result.loose === true);
  assert.ok(result.kind === 'found' && result.examples.some((pair) => pair.reply === 'after 7, yes'));
  assert.deepEqual(await draft(found, life, 'hey!'), { kind: 'found', examples: [] }); // a greeting isn't a shared word
  const how = await draft(found, life, 'how are you?');
  assert.ok(how.kind === 'found' && how.examples.length > 0 && !how.loose); // close enough: not marked
  const sent: string[] = [];
  const written = await draft(found, life, 'Hey! Are you free for coffee on Saturday?', async (_, asked) => (sent.push(asked), 'yes'), 'Anna Berg');
  assert.ok(written.kind === 'written' && written.loose === true);
  assert.ok(sent[0].includes('They replied: after 7, yes')); // the model gets the closest ones too
});

test('how she writes is counted the same way', async () => {
  const { found } = await mira();
  assert.deepEqual(voice(found), want.voice);
  for (const { replies, voice: lines } of want.voices) assert.deepEqual(voice(replies.map((reply: string) => ({ reply }))), lines);
});

test('a model is sent the same words, whole and cut to a phone', async () => {
  const { found, life } = await mira();
  const sent: Record<string, string> = {};
  const whole = await draft(found, life, 'When did you meet Leo?', async (system, asked) => {
    Object.assign(sent, { system, prompt: asked });
    return "in 2021, at Anna's party";
  }, 'Anna Berg', [['hi', 'hey'], ['how are you', 'good, you?']]);
  assert.equal(sent.system, want.system);
  assert.equal(sent.system, SYSTEM);
  assert.equal(sent.prompt, want.prompt);
  assert.equal(whole.kind, 'written');
  if (whole.kind === 'written') {
    assert.deepEqual(
      { kind: whole.kind, text: whole.text, examples: whole.examples.map((pair) => found.indexOf(pair)), records: whole.records.map((entry) => [entry.day, entry.kind, entry.text]) },
      want.written,
    );
  }
  const talk: [string, string][] = [['one', '1'], ['two', '2'], ['three', '3'], ['four', '4']];
  await draft(found, life, 'See you at 7?', async (_, asked) => (sent.short = asked) && 'yes', 'Leo Hart', talk, [...SYSTEM].length + 700);
  assert.equal(sent.short, want.short);
  await draft(found, life, 'zzz', async (_, asked) => (sent.unknown = asked) && 'yes');
  assert.equal(sent.unknown, want.unknown);
});

test('a reply keeps only what the model was given', async () => {
  for (const { written, evidence, text } of want.checks) assert.equal(checked(written, evidence), text, written);
  const { found, life } = await mira();
  assert.deepEqual(await draft([], life, 'Lunch?'), { kind: 'nothing' });
  assert.equal((await draft(found, life, 'See you at 7?')).kind, 'found');
  assert.deepEqual(await draft(found, life, 'zzz'), { kind: 'found', examples: [] });
  assert.equal((await draft(found, life, 'See you at 7?', async () => 'at 9:30, with 12 friends')).kind, 'unchecked');
});

test('a pause splits a run of messages: my reply goes with the last burst only', () => {
  const life = new FileLife();
  life.conversation('Bo', [
    ['2021-05-01', false, 'Yes, after 8', 0], ['2021-05-01', false, 'Look at this view', 3600], ['2021-05-01', false, 'the lake!', 4000],
    ['2021-05-01', true, 'wow', 4100], ['2021-05-01', true, 'later: home now', 9000],
  ]);
  life.conversation('Zoë', [ // no time of day: what one side writes that day is one message
    ['2021-05-01', false, 'Yes, after 8', null], ['2021-05-01', false, 'Look at this view', null],
    ['2021-05-01', true, 'wow', null], ['2021-05-01', true, 'so pretty', null],
  ]);
  assert.deepEqual(life.replies, [
    ['2021-05-01', 'Bo', 'Look at this view\nthe lake!', 'wow'],
    ['2021-05-01', 'Zoë', 'Yes, after 8\nLook at this view', 'wow\nso pretty'],
  ]);
});

test('the phone keeps the latest replies, in the order found', () => {
  const many: Reply[] = Array.from({ length: 50 }, (_, n) => [`20${String(n % 20).padStart(2, '0')}-01-01`, 'Leo', 'hi', String(n)]);
  assert.deepEqual(latestReplies(many, 3), [many[19], many[38], many[39]]);
  assert.equal(latestReplies(many, 50), many);
});

test('the reply box stays a reply box until I close it, and the screen says which mode it is in', () => {
  const reply = boxWords({ mode: 'reply', person: null, drafted: 0, asked: 0 });
  assert.deepEqual([reply.title, reply.placeholder, reply.action, reply.returnKey], ['Draft my reply', 'Paste the message I got', 'Show how I’d answer', 'go']);
  assert.equal(boxWords({ mode: 'reply', person: 'Leo Hart', drafted: 0, asked: 0 }).placeholder, 'Paste what Leo Hart wrote');
  // after a draft (and after a question asked before it) the box is still for a message
  for (const asked of [0, 2]) {
    const after = boxWords({ mode: 'reply', person: 'Leo Hart', drafted: 1, asked });
    assert.deepEqual([after.title, after.placeholder], ['Draft my reply', 'Paste another message']);
  }
  // closed with the x: Ask at once, even before a question
  const ask = boxWords({ mode: 'ask', person: 'Leo Hart', drafted: 1, asked: 0 });
  assert.deepEqual([ask.title, ask.placeholder, ask.action], ['Ask', 'Ask something else', 'Ask']);
  assert.equal(boxWords({ mode: 'ask', person: null, drafted: 0, asked: 0 }).placeholder, 'Ask about my life');
  // nothing is ever sent: no mode names its button "Send"
  for (const mode of ['ask', 'reply', 'first'] as const) {
    for (const drafted of [0, 1]) {
      const words = boxWords({ mode, person: null, drafted, asked: 0 });
      assert.notEqual(words.action, 'Send');
      if (mode !== 'ask') assert.notEqual(words.placeholder, 'Ask something else');
    }
  }
});
