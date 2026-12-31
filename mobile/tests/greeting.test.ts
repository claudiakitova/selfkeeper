// How we greet each other, say goodbye and good night, and the name beside a greeting (src/core/greeting.ts). Everybody here is made up,
// and so is every greeting that is in no dictionary.

import assert from 'node:assert/strict';
import test from 'node:test';

import { addDays } from '../src/core/dates.ts';
import { greetAsked, near } from '../src/core/greeting.ts';
import { asWords } from '../src/core/closest.ts';
import { marksOf } from '../src/core/mywords.ts';
import { bySaying } from '../src/core/saying.ts';
import { lifeOf, say, small, type Made } from './small.ts';

const plain = (text: string) => text.replace(/[\u00a0\u202f]/gu, ' ');
const every = async (made: Made, want: [question: string, says: RegExp][]) => { const ask = small(made); for (const [question, says] of want) assert.match(plain(say(await ask(question))), says, question); };
/** Many days of a chat: what each of us wrote on the day, in the order it was written. */
function chat(name: string, from: string, days: number, of: (n: number) => { mine?: string[]; theirs?: string[] }): NonNullable<Made['said']> {
  return Array.from({ length: days }, (_, n) => { const { mine = [], theirs = [] } = of(n); const day = addDays(from, n); return [...mine.map((text) => [day, name, '', text] as [string, string, string, string]), ...theirs.map((text) => [day, name, name, text] as [string, string, string, string])]; }).flat();
}
const [ASIDE, BACK] = [['the bus was late', 'did you water the ferns', 'ok', 'i found the blue cup', 'yes', 'lunch was fine', 'the choir sings on friday', 'no idea'], ['bring the ladder', 'ok', 'the cat sat on my scarf', 'yes', 'my soup is ready', 'the roof leaks', 'what a day']];
const some = (list: string[], n: number, many: number) => Array.from({ length: many }, (_, i) => list[(n * 3 + i) % list.length]);

/** Priya is greeted in words of our own, Vera in everybody's, and Hugo hardly at all. */
const LIFE: Made = {
  today: '2026-12-26',
  people: ['Priya Nair', 'Vera', 'Hugo Lind', 'Mom', 'Irene Brooks'],
  said: [
    ...chat('Priya Nair', '2025-03-01', 40, (n) => ({ mine: [n % 5 === 4 ? 'Hoppity hop 🐸' : `Hop${'p'.repeat(1 + (n % 3))}ity hop, Marzipana!`, ...some(ASIDE, n, 5), 'zibby zoo, marzipana'], theirs: [n % 2 ? 'Good morning my star' : 'gooood morning', ...some(BACK, n, 4), ...(n % 4 ? ['sleep well'] : [])] })),
    ...chat('Vera', '2025-06-01', 14, (n) => ({ mine: [n % 2 ? 'Hey Vera!' : 'hi vera, how was it', ...some(ASIDE, n, 2)], theirs: ['hello', ...some(BACK, n, 3), ...(n < 4 ? ['bye'] : [])] })),
    ['2025-05-02', 'Hugo Lind', '', 'hi Hugo, the keys are with the neighbor'], ['2025-05-02', 'Hugo Lind', 'Hugo Lind', 'the parcel came'], ['2025-05-04', 'Hugo Lind', 'Hugo Lind', 'the parcel is blue'],
    ...chat('Irene Brooks', '2025-07-01', 9, () => ({ mine: ['morning bibs', 'did you lock the shed'], theirs: ['the train is full'] })),
    ['2025-04-02', 'Mom', 'Mom', 'the plums are ripe'], ['2025-04-02', 'Mom', '', 'save me some'],
  ],
  posts: [['2022-02-11', 'Good morning to everybody whose mom greets the snow with a shovel']],
};

test('a greeting that no list has is counted when it opens day after day', async () => {
  await every(LIFE, [
    ['how do i greet priya', /^In our messages I greet Priya with “hoppity hop, marzipana” \(32 times\), “hoppity hop” \(8 times\)\. On .+ I wrote to Priya Nair: “Hop+ity hop, Marzipana!”/u],
    ['How do I usually say hi to Priya Nair?', /“hoppity hop, marzipana” \(32 times\)/u], ['what do i normally start my messages to priya with', /hoppity hop/u], ['how do i open a chat with priya', /hoppity hop/u],
    ['how do i say good night to priya', /^In our messages I say goodbye to Priya with “zibby zoo, marzipana” \(40 times\)/u], ['how do i usually say goodbye to priya', /“zibby zoo, marzipana” \(40 times\)/u],
  ]);
});

test('how they greet me and say good night', async () => {
  await every(LIFE, [
    ['how does priya greet me', /^In our messages Priya greets me with “good morning, my star” \(20 times\), “go+d morning” \(20 times\)\./u], ['how does priya start her messages', /good morning/u],
    ['how does priya say good night to me', /^In our messages Priya says good night to me with “sleep well” \(30 times\)/u], ['how does vera say goodbye to me', /^In our messages Vera says goodbye to me with “bye” \(4 times\)/u],
    ['how do i greet irene', /“morning, bibs” \(9 times\)/u], ['what does vera start her messages with', /“hello” \(14 times\)/u],
    ['how do i greet vera', /with “(?:hey|hi), vera” \(7 times\), “(?:hey|hi), vera” \(7 times\)\./u], ['how do my messages to vera begin', /“hey, vera”/u], ['what is my usual greeting for vera', /“hey, vera”/u],
  ]);
});

test('one greeting is no habit, and where there is none a post about somebody else is no answer', async () => {
  await every(LIFE, [
    ['how do i greet hugo', /^On May 2, 2025 I wrote to Hugo Lind: “hi Hugo, the keys are with the neighbor”$/u],
    ['how does hugo greet me', /^\? /u],
  ]);
  const post = LIFE.posts?.[0][1] ?? '';
  const said = bySaying('how do i greet mom', { kind: 'answer', from: 'post', say: `On Feb 11, 2022 I wrote: ${post}`, lines: [], rest: [] }, lifeOf(LIFE), marksOf({}));
  assert.equal(said?.reply.kind === 'unknown' && said.reply.settled, true);
});

test('the name beside a greeting is what I call them', async () => {
  await every(LIFE, [['what do i call priya', /^In our messages I call Priya “marzipana” \(72 times\)/u], ['what does priya call me', /“my star” \(20 times\)/u]]);
});

const ZOYA: Made = {
  today: '2026-12-26',
  people: ['Зоя', 'Мама', 'Гриша'],
  said: [
    ...chat('Зоя', '2025-03-01', 30, (n) => ({ mine: [n % 3 ? 'Тыдыщщщ, зюзелька!' : 'тыдыщ', 'купи хлеб', 'я на работе', 'автобус опять опоздал', 'ага', 'спокойной ночи, зюзелька'], theirs: ['Привет!', 'ага', 'суп готов', 'кот спит на шарфе', 'сладких снов'] })),
    ...chat('Мама', '2025-05-01', 8, (n) => ({ mine: ['Привет, мам', 'я уже дома', 'ага'], theirs: [n % 2 ? 'Доброе утро, солнышко' : 'доброе утро', 'сливы поспели', 'пиши'] })),
  ],
  posts: [['2024-11-20', 'Мама учила меня: приветствую любой снег, обычно он к урожаю']],
};

test('the same in Russian, with no form that shows who asks', async () => {
  await every(ZOYA, [
    ['Как я обычно приветствую Зою?', /^Мои приветствия Зое в сообщениях: «тыдыщ+, зюзелька» \(20 раз\), «тыдыщ» \(10 раз\)\. 30 марта 2025, мои слова \(Зоя\): «/u],
    ['как я здороваюсь с зоей', /тыдыщ/u], ['как я начинаю сообщения зое', /тыдыщ/u], ['Как я обычно приветствую маму?', /^Мои приветствия маме в сообщениях: «привет, мам» \(8 раз\)/u],
    ['как я желаю зое спокойной ночи', /^Мои слова Зое на ночь в сообщениях: «спокойной ночи, зюзелька» \(30 раз\)/u], ['как я обычно прощаюсь с зоей', /^Мои слова Зое на прощание в сообщениях: «спокойной ночи, зюзелька» \(30 раз\)/u],
    ['как мама здоровается со мной', /^Приветствия от мамы в сообщениях: «доброе утро, солнышко» \(4 раза\), «доброе утро» \(4 раза\)/u], ['как зоя желает мне спокойной ночи', /^Слова Зои на ночь в сообщениях: «сладких снов» \(30 раз\)/u],
    ['как я называю зою', /«зюзелька» \(50 раз\)/u], ['как я ласково называю зою', /«зюзелька»/u],
  ]);
});

test('advice, one goodbye, and people nobody names are other questions', () => {
  const asks = (question: string) => greetAsked(asWords(question), /[а-я]/iu.test(question));
  for (const question of ['did i say goodbye to vera', 'when did i last say hi to vera', 'how should i greet vera', 'how do i write to vera', 'what did i say to vera', 'as i greet vera', 'когда я здоровалась с верой', 'как поздороваться с верой', 'как мне попрощаться с мамой', 'как я попрощалась с мамой', 'поздоровалась ли я с верой']) assert.equal(asks(question), null, question);
  const life = lifeOf(LIFE);
  for (const question of ['how do i greet people in japan', 'how do i say hi to vera in japanese', 'how do i say goodbye to someone who is dying', 'how do i say goodbye to my dying mom', 'how do i greet a new neighbor', 'how did i say goodbye to priya']) assert.equal(bySaying(question, { kind: 'unknown', why: '', rest: [] }, life, marksOf({})), null, question);
});

test('who has passed away: a greeting asked for by name is told as past, and a goodbye is left alone', () => {
  const life = lifeOf(LIFE);
  const marks = { ...marksOf({}), gone: new Map([['Vera', '2026-01-02']]) };
  const ask = (question: string) => { const said = bySaying(question, { kind: 'unknown', why: '', rest: [] }, life, marks); return said?.reply.kind === 'answer' ? plain(said.reply.say) : null; };
  assert.match(ask('how did i greet vera') ?? '', /^In our messages I greeted Vera with “h(?:i|ey), vera” \(7 times\)/u);
  assert.equal(ask('how do i say goodbye to vera'), null);
});

test('one slip of a finger', () => {
  for (const [a, b, is] of [['privet', 'prviet', true], ['hoppity', 'hopity', true], ['hoppity', 'hoppitty', true], ['morning', 'mornign', true], ['hello', 'help', false], ['zibby', 'zabbo', false]] as const) assert.equal(near(a, b), is, `${a} ${b}`);
});
