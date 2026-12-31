// The phone's own AI chooses one of the nearest lines by its number, and writes nothing (src/core/choose.ts). Whatever it gives back that
// is no number of ours, comes too late or picks a line that doesn't hold leaves the answer as it was. The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import { ANSWERS, answersPrompt, check, choicePrompt, choose, CHOOSE, linesToChoose, mayCheck, mayChoose, numberIn, withMe } from '../src/core/choose.ts';
import { marksOf } from '../src/core/mywords.ts';
import { phrase, type Reply } from '../src/core/lead.ts';
import { nearest } from '../src/core/nearest.ts';
import { lifeOf, say, type Made } from './small.ts';

const LIFE: Made = {
  notes: [['2024-02-01', 'Heating', 'press the reset under the boiler for ten seconds']],
  replies: [
    ['2024-05-04', 'Priya Nair', 'how is the flat hunt', 'nothing yet, everything is taken'],
    ['2024-06-11', 'Hugo Lind', 'did you hear back from the studio people', 'they said no, someone with more years'],
    ['2024-08-19', 'Priya Nair', 'and the studio people?', 'signed today!!'],
  ],
  said: [['2024-08-20', 'Hugo Lind', '', 'what time do the studio people open']],
};
const life = lifeOf(LIFE);
const marks = marksOf(undefined);
const QUESTION = 'when did i sign with the studio people';
const NOTHING: Reply = { kind: 'unknown', why: 'Nothing here says so.', rest: [] } as Reply;
/** An AI that gives a number, and then says yes to that line, twice. */
const gives = (number: string, first = 'Yes.', second = 'yes') => async (instructions: string) => (instructions === CHOOSE ? number : instructions === ANSWERS ? first : second);
const lines = (question = QUESTION, its = life, not?: (typeof life.found)[number]) => linesToChoose(question, its, marks, not);
const at = (words: string) => lines().findIndex(({ entry }) => entry.text.includes(words)) + 1;

test('the line it chose is quoted as it is, with its day', async () => {
  const n = at('signed today');
  assert.ok(n > 0);
  for (const given of [`${n}`, ` ${n}. `, `Number: ${n}`, `Line ${n}`]) {
    const chosen = await choose(QUESTION, NOTHING, life, marks, gives(given));
    assert.ok(chosen?.kind === 'answer' && chosen.chosen && /Aug 19, 2024/u.test(chosen.say) && /signed today!!/u.test(chosen.say), `${given}: ${chosen && say(chosen)}`);
  }
});

test('what is no number of ours changes nothing', async () => {
  for (const given of ['0', 'Number: 0', '', '99', '-', 'none', '1 or 2', 'They signed on Aug 19, 2024.', 'I think the best line is number 2 because it says that they signed the papers'])
    assert.equal(await choose(QUESTION, NOTHING, life, marks, gives(given)), null, given);
});

test('a line that doesn’t pass both checks is only shown among the closest', async () => {
  const n = at('signed today');
  const { entry } = lines()[n - 1];
  for (const [first, second] of [['No', 'yes'], ['Yes', 'no'], ['', 'yes'], ['yes', 'maybe']]) {
    const chosen = await choose(QUESTION, NOTHING, life, marks, gives(String(n), first, second));
    assert.ok(chosen?.kind === 'unknown' && chosen.rest.includes(entry), `${first}, ${second}`);
  }
});

test('it is asked about one line alone only after it gave a number, and never a fourth time', async () => {
  for (const [number, first, asks] of [['0', 'yes', 1], ['1', 'no', 2], ['1', 'yes', 3]] as [string, string, number][]) {
    let asked = 0;
    await choose(QUESTION, NOTHING, life, marks, async (instructions) => { asked += 1; return gives(number, first)(instructions); });
    assert.equal(asked, asks, `${number}, ${first}`);
  }
});

test('an answer that stands is left alone', async () => {
  const its = life.found.find(({ text }) => text.includes('signed today'));
  assert.ok(its);
  const told = { kind: 'answer', from: 'chats', say: phrase(its, false), lines: [], rest: [] } as unknown as Reply;
  assert.equal(await choose(QUESTION, told, life, marks, async () => { throw new Error('asked'); }), null);
});

test('an AI that fails or takes too long changes nothing', async () => {
  assert.equal(await choose(QUESTION, NOTHING, life, marks, async () => { throw new Error('language'); }), null);
  assert.equal(await choose(QUESTION, NOTHING, life, marks, () => new Promise<string>((done) => { setTimeout(() => done('1'), 200); }), 20), null);
});

test('a line that only asks is no answer, whoever chose it', async () => {
  const asks = 'what time do the studio people open';
  assert.ok(nearest(asks, life, marks, 14).some(({ entry }) => entry.text.includes('what time do')));
  for (const { reply } of lines(asks)) assert.ok(!/what time do the studio people open”?$/u.test(reply.say), reply.say);
});

test('it is asked only where nothing said so', () => {
  const answer = (from: string, sure?: boolean) => ({ kind: 'answer', from, say: 'x', lines: [], rest: [], sure }) as unknown as Reply;
  assert.ok(mayChoose(NOTHING));
  assert.ok(!mayChoose(answer('chats')) && !mayChoose(answer('chats', true)) && !mayChoose(answer('counted')) && !mayChoose({ ...NOTHING, settled: true } as Reply) && !mayChoose({ kind: 'held' } as Reply) && !mayChoose({ kind: 'help' } as Reply));
});

test('what it reads is short: four lines at most, each as it would be told', () => {
  const long = lifeOf({ replies: Array.from({ length: 400 }, (_, i) => [`2024-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`, 'Priya Nair', `the studio people ${'again and again '.repeat(12)}${i}`, `studio ${'later '.repeat(30)}${i}`] as [string, string, string, string]) });
  const some = lines(QUESTION, long);
  assert.ok(some.length > 1 && some.length <= 4, `${some.length}`);
  assert.equal(new Set(some.map(({ entry }) => entry)).size, some.length);
  assert.ok(choicePrompt(QUESTION, some.map(({ reply }) => reply.say.repeat(20)), long.today).length < 1500);
  assert.ok(answersPrompt(QUESTION, 'studio '.repeat(900)).length < 900);
  assert.equal(numberIn('12', 11), null);
});

test('danger never comes to it', async () => {
  for (const question of ['i want to die', 'he hits me']) {
    const { reply } = await firstAnswer(question, life);
    assert.ok(!mayChoose(reply) && !mayCheck(reply), question);
  }
});

const TOLD = (words: string, more: object = {}): Reply => {
  const its = life.found.find(({ text }) => text.includes(words));
  assert.ok(its, words);
  return { kind: 'answer', from: 'chats', say: phrase(its, false), lines: [its], rest: [], day: its.day, ...more } as Reply;
};

test('an answer the AI says no to is one no more, and its line stays the first of the closest', async () => {
  const told = TOLD('more years');
  for (const no of ['No', 'no.', ' No, it is about something else.', '"No"']) {
    const after = await check(QUESTION, told, life, marks, async () => no);
    assert.ok(after?.kind === 'unknown' && after.why === 'Nothing here says so outright.' && /more years/u.test(after.rest[0].text), no);
    assert.equal(new Set(after.rest).size, after.rest.length);
  }
  const russian = await check('когда я подписала договор со студией', told, life, marks, async () => 'no');
  assert.equal(russian?.why, 'Прямо об этом здесь не сказано.');
});

test('one no is not enough: the second wording has to say it too', async () => {
  const told = TOLD('more years');
  const both = (first: string, second: string) => async (instructions: string) => (instructions === ANSWERS ? first : second);
  for (const [first, second, gone] of [['no', 'no', true], ['no', 'yes', false], ['yes', 'no', false], ['no', '', false]] as [string, string, boolean][]) assert.equal((await check(QUESTION, told, life, marks, both(first, second))) !== null, gone, `${first}, ${second}`);
});

test('a list, a number that isn’t shown and a question that anything answers are never asked about', async () => {
  const asks = async () => { throw new Error('asked'); };
  const told = TOLD('signed today');
  assert.ok(told.kind === 'answer');
  assert.equal(await check(QUESTION, { ...told, say: 'This is what I wrote about it, the latest first.', day: undefined }, life, marks, asks), null);
  assert.equal(await check(QUESTION, { ...told, say: `${told.say} [card number hidden]` }, life, marks, asks), null);
  let asked = 0;
  for (const question of ['surprise me', "What's new with Priya?", 'whats new with priya', 'удиви меня', 'что нового у Прии', 'как там Прия', "how's Priya"]) await check(question, told, life, marks, async () => { asked += 1; return 'no'; });
  assert.equal(asked, 0);
  await check('how old is Priya', told, life, marks, async () => { asked += 1; return 'yes'; });
  assert.equal(asked, 1);
});

test('an answer stays when the AI says yes, says anything else, fails or takes too long', async () => {
  const told = TOLD('signed today');
  for (const other of ['Yes', 'yes.', '', 'Not sure', 'I cannot help with that', 'None', '0']) assert.equal(await check(QUESTION, told, life, marks, async () => other), null, other);
  assert.equal(await check(QUESTION, told, life, marks, async () => { throw new Error('language'); }), null);
  assert.equal(await check(QUESTION, told, life, marks, () => new Promise<string>((done) => { setTimeout(() => done('no'), 200); }), 20), null);
});

test('it reads the question and the words that would be shown, and nothing else', async () => {
  const told = TOLD('signed today');
  let read = '';
  await check(QUESTION, told, life, marks, async (_, prompt) => { read += prompt; return 'no'; });
  assert.ok(told.kind === 'answer' && read.includes(told.say) && read.includes(QUESTION) && !read.includes('boiler') && !read.includes('more years'));
});

test('my own name in a line is marked as me, and nobody else’s', () => {
  assert.equal(withMe('Priya brings the salad, Irene the bread', 'Irene Brooks'), 'Priya brings the salad, Irene (me) the bread');
  assert.equal(withMe('Вера берет палатку, Верочка чай', 'Вера'), 'Вера (me) берет палатку, Верочка чай');
  for (const name of [null, undefined, '', 'I', 'A.']) assert.equal(withMe('Priya brings the salad', name), 'Priya brings the salad');
});

test('what a rule made for the question, a count, a page of the app and what isn’t an answer are never asked about', async () => {
  const asks = async () => { throw new Error('asked'); };
  for (const more of [{ ruled: true }, { chosen: true }, { from: 'counted' }, { from: 'app' }, { from: 'guess' }, { from: 'trips' }, { titles: true }, { urgent: true }, { plan: 'x' }]) {
    const reply = TOLD('signed today', more);
    assert.equal(mayCheck(reply), false, JSON.stringify(more));
    assert.equal(await check(QUESTION, reply, life, marks, asks), null);
  }
  assert.equal(mayCheck(NOTHING), false);
  assert.equal(mayCheck({ kind: 'help' } as Reply), false);
  assert.equal(mayCheck(TOLD('signed today', { sure: true })), true);
});

test('the line it said no to isn’t chosen again', async () => {
  const no = await check(QUESTION, TOLD('signed today'), life, marks, async () => 'no');
  assert.ok(no);
  const refused = no.rest[0];
  const some = lines(QUESTION, life, refused);
  assert.ok(some.every(({ entry }) => entry !== refused));
  for (let i = 1; i <= some.length; i += 1) {
    const chosen = await choose(QUESTION, no, life, marks, gives(String(i)), undefined, refused);
    assert.ok(chosen === null || chosen.kind === 'unknown' || (chosen.kind === 'answer' && !/signed today/u.test(chosen.say)), String(i));
  }
});
