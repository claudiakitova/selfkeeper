// Questions of a word or two, "Was I in Berlin?" about where I live, and everyday lines told to Ask (src/core/inshort.ts, noanswer.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Entry } from '../src/core/ask.ts';
import { inFull, livedThere, movesTold, otherWords } from '../src/core/inshort.ts';
import { typedOut } from '../src/core/hasty.ts';
import { everydayTold } from '../src/core/noanswer.ts';
import { mentions } from '../src/core/person.ts';
import { irene, say, small } from './small.ts';

const LAND = (town: string) => ({ Berlin: 'Germany', Krakow: 'Poland' })[town] ?? '';

test('a word or two is asked in full, and a longer question stays', () => {
  for (const [typed, full] of [['job', 'Where do I work?'], ['Current job?', 'Where do I work?'], ['friends', 'Who are my people?'], ['Birthdays', 'Whose birthday is next?'], ['работа', 'Где я работаю?'], ['мои друзья', 'Кто мои люди?']]) assert.equal(inFull(typed), full);
  for (const typed of ['job interview', 'When did I start this job?', "Anna's friends", 'work in 2021', 'работа в 2021', 'mood in May']) assert.equal(inFull(typed), typed);
});

test('having been where I lived is asked as living there', () => {
  const asked = (question: string) => livedThere(question, ['Krakow', 'Berlin'], LAND);
  for (const question of ['berlin', 'Was I in Berlin?', 'When was I last in Berlin?', 'Have I ever been to Germany?', 'When did I last go to Berlin']) assert.equal(asked(question), 'When did I live in Berlin?', question);
  assert.equal(asked('Have I been to Poland?'), 'When did I live in Krakow?');
  for (const question of ['Когда я была в Берлине?', 'Я была в Германии?', 'берлин']) assert.equal(asked(question), 'Когда я жила в Берлине?', question);
  for (const question of ['Was I in Berlin in May 2021?', 'Was I in Berlin with Anna?', 'What did I do in Berlin?', 'Was I in Lisbon?', 'Berlin photos', 'Я была в Берлине с Анной?', 'Was I happy in Berlin?', '']) assert.equal(asked(question), question);
  assert.equal(livedThere('Was I in Berlin?', [], LAND), 'Was I in Berlin?');
});

test('letters mixed up in the words that ask are put right, and a name stays', () => {
  for (const [typed, written] of [['wen did i meet leo', 'when did i meet leo'], ['Whne did i meet leo', 'When did i meet leo'], ['countrys ive been to', "countries i've been to"], ['whod i talk to most', 'who did i talk to most'], ['i forgot moms birthday', "When is mom's birthday"],
    ['скоко стран я посетила', 'сколько стран я посетила'], ['Кагда я была в Риме', 'Когда я была в Риме'], ['че я делала в мае', 'что я делала в мае']]) assert.equal(typedOut(typed, [{ name: 'Leo Hart' }, { name: 'Mom' }]), written);
  assert.equal(typedOut('wen writes a lot', [{ name: 'Wen Li' }]), 'wen writes a lot');
  assert.equal(typedOut('Ни че не помню', []), 'Ни че не помню');
});

test('everyday lines are no hard day, and nothing else I tell is taken for one', async () => {
  const place = (words: string) => ['lisbon', 'лиссабон'].includes(words);
  for (const line of ['i lost my keys', 'I want pizza', 'i forgot my password', 'I need a haircut', 'i like cats', "I can't find my photos", 'I want to go to Lisbon', 'i want to go to the beach', 'я потеряла ключи', 'Хочу пиццу', 'мне нужна стрижка', 'хочу в Лиссабон'])
    assert.ok(everydayTold(line, place), line);
  for (const line of ['I lost my dog', 'I want my mom', 'I need a drink', 'I need pills', 'I found the pills', 'I bought a rope', 'I want to go to the bridge', 'I want to go home', 'I want to go to sleep', 'I love her', 'I lost my job', 'I lost my mind', 'I want him back', 'I need help',
    'I want pizza with him again', 'I forgot her voice', 'I lost my keys and my will to live', 'Я потеряла маму', 'хочу к нему', 'хочу домой', 'мне нужны таблетки', 'купила верёвку', 'хочу на крышу', 'хочу умереть'])
    assert.ok(!everydayTold(line, place), line);
  const ask = irene();
  const lost = await ask('i lost my keys');
  assert.ok(lost.kind === 'unknown' && lost.everyday && /my data can answer/u.test(lost.why));
  assert.equal((await ask('I need a drink')).kind, 'held');
  assert.equal((await ask('I want to sleep forever')).kind, 'help');
});

test('a name alone leads to their page too, and dark mode to Settings', async () => {
  const ask = irene();
  const leo = await ask('leo');
  assert.ok(leo.kind === 'held' && leo.person === 'Leo Hart' && leo.quote);
  for (const question of ['dark mode', 'How do I turn on dark mode?', 'тёмная тема']) { const reply = await ask(question); assert.ok(reply.kind === 'answer' && reply.open === 'settings', question); }
  assert.match(say(await ask('Did I watch Dark?')), /watched Dark/u);
  assert.match(say(await ask('Have I been to Germany?')), /^From January 2019 .* I lived in Berlin\.$/u);
  assert.match(say(await ask('wen did i meet leo')), /Mar 14, 2021/u);
});

const HOMES: [string, string, string][] = [['Krakow', '2015-01', '2018-12'], ['Berlin', '2019-01', '2026-12']];

test('the same in other words finds what my note says', async () => {
  const ask = small({ people: ['Leo Hart', 'Oskar'], notes: [['2024-03-02', 'Leo and I argued', 'About the move.'], ['2025-05-01', 'Oskar and I broke up', 'By the lake.'], ['2022-02-02', 'Allergic to nuts', 'The doctor said so.']], homes: HOMES });
  for (const [question, found] of [['When did I have the argument with Leo?', /Leo and I argued/u], ['When did I fight with Leo?', /Leo and I argued/u], ['When did Oskar and I break up?', /broke up/u], ['When did I break up with Oskar?', /broke up/u], ['Am I allergic to anything?', /nuts/u], ['How many times have I moved?', /^From town to town once: to Berlin in 2019\./u], ['Сколько раз я переезжала?', /1 раз: Берлин, 2019/u]] as [string, RegExp][])
    assert.match(say(await ask(question)), found, question);
  assert.deepEqual(otherWords("What's my husband's name?"), ['Who is my husband?']);
  assert.deepEqual(otherWords('Как зовут мою сестру?'), ['Кто моя сестра?']);
  for (const question of ['When did I meet Leo?', 'What did I do in May?', 'Я была в Риме?']) assert.deepEqual(otherWords(question), []);
  assert.equal(movesTold('How many times have I moved?', [{ place: 'Berlin', from: '2019-01' }]), 'My data knows one town where I lived, Berlin. A move inside it isn’t counted here.');
  assert.equal(movesTold('When did I move?', [{ place: 'Berlin', from: '2019-01' }]), null);
});

test('only the trips to the place I ask about stand under the answer, and my address is mine', async () => {
  const been = await irene()('Have I been to Portugal?');
  assert.ok(been.kind === 'answer' && been.lines.length === 1 && been.lines.every(({ text }) => /Portugal/u.test(text)) && been.rest.some(({ text }) => /Poland/u.test(text)));
  const ask = small({ people: ['Лёша Громов'], said: [['2026-12-28', 'Лёша Громов', 'Лёша Громов', 'новый адрес: улица Рубинштейна 12']] });
  assert.equal((await ask('мой адрес')).kind, 'unknown');
  assert.match(say(await ask('адрес Лёши')), /Рубинштейна/u);
});

test('a name is found in every Russian case, and a family word in small letters unless it is somebody else’s', () => {
  const lines = (texts: string[]) => texts.map((text): Entry => ({ day: '2020-01-01', kind: 'my note', text }));
  const found = (name: string, ...texts: string[]) => mentions(lines(texts), { name, group: false }).map(({ text }) => text);
  assert.deepEqual(found('Илья', 'Ездили с Ильёй', 'Иль не иль', 'Письмо Илье'), ['Ездили с Ильёй', 'Письмо Илье']);
  assert.deepEqual(found('Мама', 'Подарок маме', 'Мамонт в музее', 'День рождения мамы Лео', 'звонила его мама'), ['Подарок маме']);
  assert.deepEqual(found('Mom', "Dinner at mom's", "Leo's mom called", 'moment of peace', 'Mom called'), ["Dinner at mom's", 'Mom called']);
  assert.deepEqual(found('Will', 'I will go', 'Will came'), ['Will came']);
});
