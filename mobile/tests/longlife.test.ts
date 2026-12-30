// Ask on a long life: sixty thousand lines, as twenty years of chats and notes have. Each rule of Ask may look through all of them, and a
// new rule that reads every line in its own way doubles the wait on a phone, where the same work takes ten times as long as here. The
// measure is how long this computer takes to count the words of all the lines once. The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import { readAhead } from '../src/core/readahead.ts';
import { lifeOf, type Made } from './small.ts';

const today = '2027-01-05';
const NAMES = ['Mom', 'Leo Hart', 'Nora Berg', 'Priya Nair', 'Мама Оли', 'Тамара', 'Marcus Webb', 'Hana Ito', 'Grandma Ruth', 'Денис', 'Rafael Dunn', 'Вера Ким'];
const WORDS = (
  'we moved the boat to a new harbor and dinner was late again tomorrow maybe call me when you land the train is slow today bring your blue coat ' +
  'my sister found keys under old piano rent went up in March coffee at noon he works near river lamp broke again nice photo of garden rain all week doctor said rest ' +
  'мы вчера гуляли у реки потом купили хлеб завтра приеду поздно привези книгу работа снова до ночи дождь весь день кот спит на окне билеты уже есть позвони вечером'
).split(' ');
const EN = ['ba', 'ren', 'tol', 'mi', 'sha', 'dor', 'kel', 'vin', 'po', 'lus', 'gar', 'ne', 'thi', 'wom', 'cre', 'fil'];
const RU = ['ба', 'рен', 'тол', 'ми', 'ша', 'дор', 'кел', 'вин', 'по', 'лус', 'гар', 'не', 'сти', 'вом', 'кре', 'фил'];
/** The same numbers every time. */
const dice = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

function long(): Made {
  const next = dice(7);
  const pick = <T>(all: T[]): T => all[Math.floor(next() * all.length)];
  // half of what is written are everyday words, half are any of ten thousand others, and some begin with a capital letter
  const other = () => { const of = next() < 0.5 ? EN : RU; const word = pick(of) + pick(of) + (next() < 0.5 ? pick(of) : ''); return next() < 0.15 ? word[0].toUpperCase() + word.slice(1) : word; };
  const line = (n: number) => Array.from({ length: 3 + Math.floor(next() * n) }, () => (next() < 0.5 ? pick(WORDS) : other())).join(' ');
  const day = () => `${2007 + Math.floor(next() * 20)}-${String(1 + Math.floor(next() * 12)).padStart(2, '0')}-${String(1 + Math.floor(next() * 28)).padStart(2, '0')}`;
  const days = (n: number) => Array.from({ length: n }, day).sort();
  return {
    today,
    notes: days(4000).map((at) => [at, `${line(5)} ${pick(NAMES)}`, line(20)]),
    calendar: days(3000).map((at) => [at, line(4)]),
    replies: days(20000).map((at) => [at, pick(NAMES), line(12), line(10)]),
    said: days(20000).map((at) => { const who = pick(NAMES); return [at, who, next() < 0.5 ? who : '', line(12)]; }),
  };
}

const ASKED = [
  'when did i last see the harbor', 'когда мы переехали', 'how much is the rent', 'who is coming tomorrow', 'what did mom say when i moved', 'where are my keys',
  'сколько лет маме', 'how many days between moving in with Leo and dinner with Nora', 'how long since dinner with nora', 'im engaged', 'how do i hide a person', 'What did I do on Christmas Eve and Christmas?', 'who is my dentist', 'whens the trian', 'what was 2019 like',
  'who was my favorite singer as a kid', 'what did my son say about school', 'как зовут моего сына', 'when did i start running',
];

test('a question about a long life is answered soon, whatever it asks', { timeout: 240_000 }, async () => {
  const life = lifeOf(long());
  const began = performance.now();
  const steps = readAhead(life);
  while (!steps.next().done);
  const once = performance.now() - began;
  await firstAnswer('hello', life);
  const slow: string[] = [];
  let all = 0;
  for (const question of ASKED) {
    const at = performance.now();
    await firstAnswer(question, life);
    const took = performance.now() - at;
    all += took;
    if (process.env.TIMES) console.log(Math.round(took), question);
    if (took > once * 4) slow.push(`${question}: ${Math.round(took)} ms`);
  }
  if (process.env.TIMES) console.log(`the lines once ${Math.round(once)} ms, ${ASKED.length} questions ${Math.round(all)} ms`);
  assert.deepEqual(slow, []);
  assert.ok(all < once * 20, `${ASKED.length} questions took ${Math.round(all)} ms, the lines once ${Math.round(once)} ms`);
});
