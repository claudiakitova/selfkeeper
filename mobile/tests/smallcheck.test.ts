// The small model that comes with the app checks an answer where the phone has no AI of its own (src/core/smallcheck.ts), and reads a text as
// pieces of words (src/core/wordpieces.ts). The model here is played by a number, the list of pieces is made up and tiny, and so are the people.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import { takenBack, underASigh } from '../src/core/choose.ts';
import { marksOf } from '../src/core/mywords.ts';
import { nearest, nearestFound } from '../src/core/nearest.ts';
import { asksWhatWasSaid, LEAST, smallCheck } from '../src/core/smallcheck.ts';
import { asPair, wordPiecesFrom } from '../src/core/wordpieces.ts';
import { lifeOf } from './small.ts';

/** A list of pieces, written the way the file has them. */
function list(pieces: [string, number][]): Uint8Array {
  const text = new TextEncoder().encode(pieces.map(([piece]) => piece).join('\n'));
  const out = new Uint8Array(4 + pieces.length * 4 + text.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, pieces.length, true);
  pieces.forEach(([, how], i) => view.setFloat32(4 + i * 4, how, true));
  out.set(text, 4 + pieces.length * 4);
  return out;
}
const PIECES: [string, number][] = [['<s>', 0], ['<pad>', 0], ['</s>', 0], ['<unk>', 0], ['\u2581', -3], ['\u2581ke', -5], ['ttle', -5], ['\u2581kettle', -9], ['t', -4], ['l', -4], ['e', -4], ['\u2581\u0447\u0430\u0439', -6], ['\u0447', -5], ['\u0430', -5], ['s', -4]];
const pieces = wordPiecesFrom(list(PIECES));
const read = (text: string) => pieces.cut(text).map((i) => PIECES[i][0]);

test('a word is cut into the likeliest pieces of the list', () => {
  assert.deepEqual(read('kettle'), ['\u2581kettle']); // -9 in one piece, -10 in two
  assert.deepEqual(read('kettles'), ['\u2581kettle', 's']);
  assert.deepEqual(read('  kettle   \u0447\u0430\u0439 '), ['\u2581kettle', '\u2581\u0447\u0430\u0439']);
  assert.deepEqual(read(''), []);
});

test('letters the list lacks are one unknown, and joined emoji are two words', () => {
  assert.deepEqual(read('tzzzt'), ['\u2581', 't', '<unk>', 't']);
  assert.deepEqual(read('\u{1F469}\u200D\u{1F33E}'), ['\u2581', '<unk>', '\u2581', '<unk>']);
});

test('a question and a line go together, and only the line is cut short', () => {
  assert.deepEqual(asPair(pieces, 'kettle', '\u0447\u0430\u0439'), [0, 7, 2, 2, 11, 2]);
  const long = asPair(pieces, 'kettle', 'kettle '.repeat(500));
  assert.equal(long.length, 256);
  assert.equal(long[255], 2);
});

const life = lifeOf({ notes: [['2023-04-02', 'Kettle', 'the kettle leaks at the lid, take it back to the shop']], replies: [['2024-01-15', 'Omar Reyes', 'which pump did you get', 'the green one from the garden center']] });
const marks = marksOf(undefined);
const QUESTION = 'which pump did i get';

test('an answer the model finds poor is taken back, with its line first', async () => {
  const { reply } = await firstAnswer(QUESTION, life);
  assert.equal(reply.kind, 'answer');
  const poor = await smallCheck(QUESTION, reply, life, marks, pieces, async () => LEAST - 1);
  assert.ok(poor?.why === 'Nothing here says so outright.' && /green one/u.test(poor.rest[0].text));
});

test('a good answer stays, and so does one the model fails on or is late with', async () => {
  const { reply } = await firstAnswer(QUESTION, life);
  assert.equal(await smallCheck(QUESTION, reply, life, marks, pieces, async () => LEAST + 1), null);
  assert.equal(await smallCheck(QUESTION, reply, life, marks, pieces, async () => Number.NaN), null);
  assert.equal(await smallCheck(QUESTION, reply, life, marks, pieces, async () => { throw new Error('no memory'); }), null);
  assert.equal(await smallCheck(QUESTION, reply, life, marks, pieces, () => new Promise(() => {}), 20), null);
});

const worked = lifeOf({
  replies: [['2019-03-04', 'Hugo Lind', 'hi its hugo from the chess table', 'the one who lost twice'], ['2021-06-02', 'Priya Nair', 'and what do they pay', '14 an hour and a free lunch'], ['2022-08-18', 'Vera', 'и сколько там платят', '20 в час и обед']],
  said: [['2021-06-01', 'Priya Nair', '', 'i got the job at the bookshop! i start monday'], ['2022-08-17', 'Vera', '', 'меня взяли на работу в пекарню! выхожу в понедельник']],
  notes: [['2023-04-02', 'Regatta', 'signed up for the regatta with Hugo'], ['2023-11-11', 'Knee', 'the doctor said to rest my knee for two weeks']],
});
/** How often the model was asked about an answer it finds poor, and whether the answer was taken back. */
async function poorOne(question: string): Promise<[say: string, read: number, back: boolean]> {
  const { reply, heard } = await firstAnswer(question, worked);
  let read = 0;
  const back = await smallCheck(heard, reply, worked, marks, pieces, async () => { read += 1; return -9; });
  return [reply.kind === 'answer' ? reply.say : '', read, back !== null];
}

test('a pay found by the job it was for stays, though it shares no word with the question', async () => {
  for (const [question, says] of [['how much did i make at the bookshop', /14 an hour/u], ['сколько мне платили в пекарне', /20 в час/u]] as const) {
    const [say, read, back] = await poorOne(question);
    assert.match(say, says);
    assert.deepEqual([read, back], [0, false], question);
  }
});

test('a rule that knows more says that it found the answer, and what the words alone found has no such mark', async () => {
  const { reply, heard } = await firstAnswer('how much did i make at the bookshop', worked);
  assert.ok(reply.kind === 'answer' && reply.byRule);
  assert.ok(await smallCheck(heard, { ...reply, byRule: undefined }, worked, marks, pieces, async () => -9));
  const { reply: near } = await firstAnswer(QUESTION, life);
  assert.ok(near.kind === 'answer' && !near.byRule);
});

test('a sentence the app made from my lines is not read', async () => {
  const [say, read, back] = await poorOne('how did hugo and i meet');
  assert.match(say, /^Our first messages tell it\./u);
  assert.deepEqual([read, back], [0, false]);
});

test('what somebody said is read, whatever rule found it and whatever stands before the question word', async () => {
  for (const question of ['what did the doctor say about my knee', 'so what did the doctor say about my knee', 'and what did the doctor say about my knee', 'remind me what the doctor said about my knee']) {
    const [say, read, back] = await poorOne(question);
    assert.match(say, /two weeks/u, question);
    assert.deepEqual([read, back], [1, true], question);
  }
});

test('a question for what was said is known by a question word anywhere, in both languages', () => {
  for (const question of ['ok so what did the vet tell me', 'the doctor said what about my knee', 'which pills did the doctor recommend', 'where did Vera say the key is', 'а что сказал врач про колено', 'так врач что посоветовал', 'напомни, что Вера говорила про дачу', 'врач сказал что про колено', 'какие таблетки посоветовал врач']) assert.ok(asksWhatWasSaid(question), question);
  // the app is asked, or a day or a person is, or nobody said anything
  for (const question of ['what can you tell me about Vera', 'so tell me what my rent is', 'when did Hugo first say he likes chess', 'who told me about the job', 'how did Hugo and I meet', 'когда Вера сказала что приедет', 'кто посоветовал мне книгу', 'что за советский фильм я смотрела', 'как зовут кота']) assert.ok(!asksWhatWasSaid(question), question);
});

test('the last line about something was found by its words, and is read', async () => {
  const reply = { kind: 'answer', from: 'note', say: 'The last I wrote about it is from Apr 2, 2023: “Regatta: signed up for the regatta with Hugo”', lines: [], rest: [], sure: true } as const;
  const poor = await smallCheck('did i finish the regatta', { ...reply, lines: [], rest: [] }, worked, marks, pieces, async () => -9);
  assert.match(poor?.rest[0].text ?? '', /signed up/u);
});

test('under an answer taken back stand the closest lines already found, else its own, and nobody I keep out', () => {
  const [hugo, priya, vera] = ['chess table', 'free lunch', '20 в час'].map((words) => worked.found.find(({ text }) => text.includes(words)));
  assert.ok(hugo && priya && vera);
  const quiet = marksOf({ 'person:Hugo Lind:quiet': 'yes' });
  const reply = { kind: 'answer' as const, from: 'chats' as const, say: 'x', lines: [priya, hugo], rest: [vera] };
  const question = 'who paid for lunch at the regatta';
  assert.equal(nearestFound(question, worked, quiet), null);
  assert.deepEqual(takenBack(question, priya, worked, quiet, reply).rest, [priya, vera]);
  const near = nearest(question, worked, quiet, 4).map(({ entry }) => entry);
  assert.ok(near.length > 0);
  assert.deepEqual(takenBack(question, priya, worked, quiet, reply).rest, [...new Set([priya, ...near])].slice(0, 4));
});

test('under what may be a sigh stands no old line when its answer is taken back, by the words as typed, and a plain question keeps its lines', async () => {
  const [priya, vera] = ['free lunch', '20 в час'].map((words) => worked.found.find(({ text }) => text.includes(words)));
  assert.ok(priya && vera);
  const reply = { kind: 'answer' as const, from: 'chats' as const, say: 'On Jun 2, 2021 Priya Nair wrote: “and what do they pay” I answered: “14 an hour and a free lunch”', lines: [priya], rest: [vera] };
  // the second is the question with its slips put right, as the check reads it
  for (const [typed, heard, why] of [['for whom did i buy this house', 'for whom did i buy this house', 'Nothing here says so.'], ['whn did i last cut', 'when did i last cut', 'Nothing here says so.'], ['кого я жду каждый вечер', 'кого я жду каждый вечер', 'Здесь об этом ничего не сказано.']]) {
    const back = await smallCheck(heard, reply, worked, marks, pieces, async () => -9);
    assert.ok(back?.rest.length, typed);
    assert.deepEqual(underASigh(typed, back), { kind: 'unknown', why, rest: [] });
  }
  const plain = await smallCheck('who paid for lunch at the regatta', reply, worked, marks, pieces, async () => -9);
  assert.ok(plain?.rest.length);
  assert.equal(underASigh('who paid for lunch at the regatta', plain), plain);
});

test('what stands on no line is not read at all', async () => {
  let asked = 0;
  const judge = async () => { asked += 1; return -99; };
  for (const question of ['surprise me', 'xyzzy plugh']) assert.equal(await smallCheck(question, (await firstAnswer(question, life)).reply, life, marks, pieces, judge), null);
  assert.equal(asked, 0);
});
