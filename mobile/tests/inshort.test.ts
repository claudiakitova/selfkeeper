// Questions of a word or two, "Was I in Berlin?" about where I live, and everyday lines told to Ask (src/core/inshort.ts, noanswer.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Entry } from '../src/core/ask.ts';
import { inFull, livedThere, movesTold, otherWords } from '../src/core/inshort.ts';
import { saysBorn, saysDied, them, withoutTheName } from '../src/core/whose.ts';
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
  // I moved away, and went there on a trip since
  const back = (question: string) => livedThere(question, ['Berlin', 'Krakow'], LAND, (town, is) => town === 'Berlin' && (is('Berlin') || is('Germany')));
  for (const question of ['When was I last in Berlin?', 'When did I last go to Berlin?', 'When was I last in Germany?', 'Когда я была в Берлине последний раз?']) assert.equal(back(question), question);
  assert.equal(back('Was I in Berlin?'), 'When did I live in Berlin?');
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

test('my wedding, in whatever words I ask, and never somebody else’s', async () => {
  const ours = small({ people: ['Leo Hart'], notes: [['2017-06-17', 'Leo and I got married', '']] });
  for (const question of ['wedding', 'When was our wedding?', 'When did I marry Leo?', 'Когда мы поженились?', 'свадьба']) assert.match(say(await ours(question)), /Leo and I got married/u, question);
  const theirs = small({ people: ['Anna Berg'], notes: [['2018-06-17', "Anna's wedding in Potsdam", '']] });
  for (const question of ['When was our wedding?', 'When did I get married?', 'Когда мы поженились?']) assert.equal((await theirs(question)).kind, 'unknown', question);
  assert.match(say(await theirs("When was Anna's wedding?")), /Potsdam/u);
});

test('only the trips to the place I ask about stand under the answer, and my address is mine', async () => {
  const been = await irene()('Have I been to Portugal?');
  assert.ok(been.kind === 'answer' && been.lines.length === 2 && been.lines.every(({ text }) => /Portugal/u.test(text)) && !been.rest?.some(({ text }) => /Poland/u.test(text)));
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

test('my own notes answer: a death by the family word, an age from a birth, a month’s note, what I quit, and the year I was that old', async () => {
  const ask = small({ people: ['Leo Hart', 'Mom'], said: [['2024-08-10', 'Leo Hart', 'Leo Hart', 'see you on Sunday']], notes: [
    ['1994-05-01', 'I was born in Potsdam', ''], ['2008-09-01', 'Started school in Berlin', ''], ['2018-03-02', 'Grandma Rosa died', 'She was 91.'], ['2022-10-05', 'Oskar was born', 'At 4 in the morning.'],
    ['2019-03-02', 'First day at the bookshop. Smells like paper and coffee.', ''], ['2023-01-20', 'Got my driving license', ''], ['2024-08', 'Two weeks at the lake with Anna', ''], ['2025-11-11', 'Quit coffee', ''], ['2026-03-03', 'Bought the flat on Linden street', ''], ['2026-12-20', 'The dishwasher broke', ''],
  ] });
  for (const [question, found] of [
    ['When did my grandma die?', /Grandma Rosa died/u], ['When did Grandma Rosa die?', /Grandma Rosa died/u], ['Когда умерла бабушка?', /Grandma Rosa died/u],
    ['How old is Oskar?', /^Oskar was born on Oct 5, 2022, and is 4 now\.$/u], ['How old was Oskar in 2025?', /turned 3 in 2025/u], ['How old will Oskar be in 2030?', /turns 8 in 2030/u], ['Сколько лет Оскару?', /^Сейчас 4 года\./u],
    ['What did I do in August 2024?', /Two weeks at the lake/u], ['How long since I quit coffee?', /^One year and one month, since November 11, 2025/u],
    ['When did the dishwasher break?', /dishwasher broke/u], ['When did I buy my apartment?', /Linden street/u], ['When did I get my driving licence?', /driving license/u], ['When did I pass my driving test?', /driving license/u],
    ['What did I do when I was 14?', /^I turned 14 in 2008\. .*Started school/u], ['Что я делала в 14 лет?', /^Мне исполнилось 14 в 2008 году\. .*Started school/u], ['What did I do when I was 40?', /^\? That is still to come: I turn 40 in 2034\.$/u],
    ['When did Mom die?', /^\? Nothing here says that Mom passed away/u], ['How old is my son?', /^\? Nothing here says how old my son is\.$/u], ['How long since I quit smoking?', /^\? Nothing here says so\.$/u],
  ] as [string, RegExp][]) assert.match(say(await ask(question)), found, question);
});

test('a family word with a name after it is still somebody else’s when a line says so', () => {
  const grandma = them(['grandma']);
  assert.equal(saysDied(withoutTheName('Grandma Rosa died', grandma), grandma), true);
  assert.equal(saysDied(withoutTheName('Бабушка Роза умерла', grandma), grandma), true);
  for (const line of ["Leo's grandma Rosa died", "Grandma Rosa's cat died", 'Grandma Rosa came and the car died']) assert.equal(saysDied(withoutTheName(line, grandma), grandma), false, line);
  assert.equal(saysBorn("Oskar's sister was born", them(['Oskar'])), false);
  assert.equal(saysBorn('Оскар родился', them(['Оскар'])), true);
});

test('where I put a thing, what it cost, who asked me to marry them, and Christmas written down the day before', async () => {
  const ask = small({ people: ['Leo Hart', 'Mom'], notes: [
    ['2026-09-10', 'The passport is in the blue folder', ''], ['2026-11-02', 'Leo asked me to marry him', 'On the bridge.'], ['2026-05-30', 'Lost my wallet on the train', ''], ['2026-05-31', 'Found my wallet', 'A man named Viktor brought it.'],
    ['2026-03-03', 'Bought a bike', 'Green, 120 euros.'], ['2025-12-24', 'Christmas at Mom’s', 'Everyone was there.'], ['2025-12-25', 'Slept till noon', ''],
  ] });
  for (const [question, found] of [
    ['Where did I put my passport?', /blue folder/u], ['Where do I keep my passport?', /blue folder/u], ['When did Leo propose?', /On the bridge/u], ['When did we get engaged?', /On the bridge/u], ['Did I find my wallet?', /Viktor/u],
    ['How much did I pay for the bike?', /120 euros/u], ['How much did the bike cost?', /120 euros/u], ['What did I do on Christmas 2025?', /Christmas at Mom’s.*Slept till noon/u], ['Did I buy a car?', /^\? Nothing here says so\.$/u],
  ] as [string, RegExp][]) assert.match(say(await ask(question)), found, question);
});

test('no age is counted for a child who didn’t live, nor from a line that tells of a birth later', async () => {
  const old = async (...notes: [string, string, string?][]) => say(await small({ notes })('How old is Oskar?'));
  const none = '? Nothing here says how old Oskar is.';
  const born: [string, string] = ['2022-10-05', 'Oskar was born'];
  assert.equal(await old(['2022-10-05', 'Oskar was born', '3,2 kg. He sleeps a lot.']), 'Oskar was born on Oct 5, 2022, and is 4 now.');
  for (const more of [['2023-10-06', "Oskar's phone died"], ['2023-10-06', "Anna's cat died"], ['2023-10-06', 'Our cat died']] as [string, string][]) assert.match(await old(born, more), /is 4 now/u, more[1]);
  for (const notes of [
    [['2022-10-05', 'Oskar was born', 'He did not live.']], [['2022-10-05', 'Oskar was born still']], [born, ['2022-10-06', 'Oskar', 'He died at noon.']], [born, ['2023-10-06', 'Our son died', 'Oskar was only one.']], [born, ['2023-10-06', 'We buried our son today']], [born, ['2023-10-06', 'Oskar, our cat, passed away']],
    [['2025-10-05', 'Oskar was born in 1998']], [['2024-10-05', 'Two years since Oskar was born']], [['2024-10-05', 'Oskar was born three weeks ago']],
  ] as [string, string, string?][][]) assert.equal(await old(...notes), none, notes.map(([, ...text]) => text.join(' / ')).join(', '));
  assert.equal(say(await small({ notes: [['2022-10-05', 'Oskar was born', 'He did not live.']] })('How old will Oskar be in 2030?')), none);
});

test('what I did is told by a line that says I did it, not by a wish or somebody else’s day', async () => {
  const ask = small({ people: ['Leo Hart', 'Anna Berg', 'Mom', 'Dad'], notes: [
    ['2025-11-01', 'Leo quit smoking'], ['2025-10-01', 'I want to quit smoking'], ['2025-09-01', 'Can’t quit coffee'], ['2025-08-01', 'If I quit coffee I will sleep better'],
    ['2024-02-01', 'Anna lost her job'], ['2024-03-01', 'Mom sold her car'], ['2024-04-01', 'Dad bought a boat for 2000 euros'], ['2024-05-01', 'Leo’s passport is in the drawer'], ['2024-06-01', 'Lost my keys'],
  ] });
  for (const question of ['How long since I quit smoking?', 'When did I quit smoking?', 'How long since I quit coffee?', 'When did I lose my job?', 'Did I sell my car?', 'How much did I pay for the boat?', 'Where did I put my passport?']) assert.equal(say(await ask(question)), '? Nothing here says so.', question);
  assert.match(say(await ask('When did I lose my keys?')), /Lost my keys/u);
  assert.match(say(await small({ notes: [['2024-10-01', 'Quit coffee'], ['2025-02-01', 'Did not manage to quit coffee']] })('How long since I quit coffee?')), /since October 1, 2024/u);
  assert.match(say(await small({ people: ['Mom'], notes: [['2024-03-01', 'Mom sold our car']] })('When did I sell my car?')), /Mom sold our car/u, 'ours is mine too');
});

test('the last time I did something is the newest line of mine that says so', async () => {
  const notes: [string, string, string?][] = [['2024-03-02', 'Lost my keys'], ['2026-05-02', 'Lost my keys again', 'At the gym.'], ['2026-06-02', 'Leo lost his keys'], ['2026-07-02', 'Nearly lost my keys'], ['2020-03-02', 'Bought the car', 'Red.'], ['2022-03-02', 'Bought the car a new battery'],
    ['2025-02-01', 'I cried at the station'], ['2026-02-01', 'Cried all evening'], ['2023-02-01', 'Lost the baby'], ['2024-02-01', 'Lost the baby again'], ['2026-08-02', 'I want to lose weight'], ['2026-08-03', 'Want to sell the bike'], ['2027-02-01', 'Broke my phone'], ['2023-05-05', 'Потеряла паспорт'], ['2025-05-05', 'Снова потеряла паспорт']];
  const ask = small({ people: ['Leo Hart'], notes });
  for (const question of ['When did I last lose my keys?', 'When was the last time I lost my keys?', 'When did I lose my keys last?']) assert.match(say(await ask(question)), /^On May 2, 2026 I wrote: Lost my keys again/u, question);
  assert.equal(say(await ask('When did I lose my keys?')), 'Here I have Mar 2, 2024 (“Lost my keys”) and May 2, 2026 (“Lost my keys again: At the gym.”).');
  assert.match(say(await ask('When did I last cry?')), /^On Feb 1, 2026 I wrote/u);
  assert.match(say(await ask('Когда я последний раз теряла паспорт?')), /^5 мая 2025/u);
  // something else done to it isn't the same once more, and a loss is told once
  assert.doesNotMatch(say(await ask('When did I buy the car?')), /again/u);
  assert.doesNotMatch(say(await ask('When did I lose the baby?')), /And again/u);
  // what I want, and a day still ahead, are no last time
  for (const question of ['When did I last lose weight?', 'When did I lose weight?', 'When did I sell the bike?', 'When did I last break my phone?']) assert.match(say(await ask(question)), /^\? Nothing here says so/u, question);
  assert.match(say(await ask('When did I want to sell the bike?')), /Want to sell the bike/u);
  // the last one is in a time I handle with care: the one before it isn't the last
  assert.match(say(await small({ people: ['Leo Hart'], notes, mine: { 'care:2026-05': '1' } })('When did I last lose my keys?')), /^\? That is from a time I handle with care/u);
});

test('the last time is told for every verb, for the dentist, and in how long ago it was', async () => {
  const ask = small({ people: ['Leo Hart'], notes: [
    ['2024-03-02', 'Ate sushi with Leo at the harbor'], ['2026-08-11', 'Ate sushi alone'], ['2026-12-20', "Didn't eat sushi, sold out"], ['2024-05-05', 'Ran 10k in 58 minutes'], ['2026-10-04', 'Ran 10k again, slower'], ['2026-11-04', 'Leo ran 10k'],
    ['2025-02-02', 'Took the car to the garage, brakes'], ['2026-09-09', 'Took the car to the garage, oil'], ['2024-04-01', 'Went to the dentist'], ['2026-06-16', 'Went to the dentist, one filling'], ['2025-01-11', 'Got sick, fever all night'], ['2026-02-12', 'Got sick again, only a cold'],
    ['2024-04-02', 'Была у врача'], ['2026-07-17', 'Была у врача, всё хорошо'], ['2025-05-05', 'Забыла зонт'], ['2026-10-10', 'Опять забыла зонт'],
  ] });
  for (const [question, told] of [
    ['When did I last eat sushi?', /^On Aug 11, 2026/u], ['When was the last time I ran 10k?', /^On Oct 4, 2026/u], ['When did I last take the car to the garage?', /^On Sep 9, 2026/u], ['When did I last go to the dentist?', /^On Jun 16, 2026/u],
    ['When was I last at the dentist?', /^On Jun 16, 2026/u], ['When was I last sick?', /^On Feb 12, 2026/u], ['How long since I last ate sushi?', /since August 11, 2026/u], ['How long ago did I last go to the dentist?', /on June 16, 2026/u],
    ['How long since I ate sushi?', /since August 11, 2026/u], ['Когда я последний раз была у врача?', /^17 июля 2026/u], ['Когда я последний раз забывала зонт?', /^10 октября 2026/u],
    ['When did I last take a walk?', /^\? Nothing here says so/u], ['When did I last eat pizza?', /^\? Nothing here says so/u],
  ] as [string, RegExp][]) assert.match(say(await ask(question)), told, question);
});

test('how many times I did something is counted by my own lines, and a line that says I didn’t is no answer', async () => {
  const ask = small({ people: ['Leo Hart', 'Mom'], notes: [
    ['2024-03-02', 'Ate sushi with Leo at the harbor'], ['2026-08-11', 'Ate sushi alone'], ['2026-12-20', "Didn't eat sushi, sold out"], ['2024-05-05', 'Ran 10k in 58 minutes'], ['2026-10-04', 'Leo and I ran 10k'], ['2026-11-04', 'Leo ran 10k'],
    ['2025-01-12', 'Went to the dentist'], ['2026-01-12', 'Mom took me to the dentist'], ['2026-05-05', 'Dentist, one filling'], ['2026-06-28', 'Dentist tomorrow, scared'], ['2026-07-07', 'Leo went to the dentist'],
    ['2025-10-10', "Couldn't sleep"], ['2026-12-12', 'Couldn’t sleep again'], ['2023-08-08', 'Broke my arm'], ['2025-03-03', 'Ела борщ'], ['2026-03-03', 'Мы с Лео ели борщ'],
  ] });
  for (const [question, told] of [
    ['How many times did I eat sushi?', 'I wrote about it twice: on Mar 2, 2024 and Aug 11, 2026.'], ['How many times did I run 10k?', 'I wrote about it twice: on May 5, 2024 and Oct 4, 2026.'], ['How many times did I run 10k in 2026?', 'In 2026 I wrote about it once: on Oct 4, 2026.'],
    ['How often do I go to the dentist?', 'I wrote about it 3 times: on Jan 12, 2025, Jan 12, 2026 and May 5, 2026.'], ['Сколько раз я ела борщ?', 'В моих записях это 2 раза: 3 марта 2025 и 3 марта 2026.'], ['How many times did I lose my keys?', '? Nothing here says so.'],
  ]) assert.equal(say(await ask(question)), told, question);
  for (const [question, told] of [
    ['When did I last go to the dentist?', /^On May 5, 2026/u], ['When did I last see a dentist?', /^On May 5, 2026/u], ['When did I last run 10k?', /^On Oct 4, 2026/u], ['When did I last not sleep?', /^On Dec 12, 2026/u],
    ['Where did I eat sushi?', /at the harbor/u], ['Who did I eat sushi with?', /with Leo/u], ['Did I run in 2025?', /^\? Nothing here from 2025 says so\.$/u],
  ] as [string, RegExp][]) assert.match(say(await ask(question)), told, question);
});

test('whether I still do it is told by the newest line about it', async () => {
  const notes: [string, string][] = [['2026-09-01', 'Started learning Portuguese'], ['2026-12-01', 'Stopped learning Portuguese']];
  assert.match(say(await small({ notes })('Am I still learning Portuguese?')), /^The last I wrote about it is from Dec 1, 2026: “Stopped learning Portuguese\.”/u);
  assert.match(say(await small({ notes: notes.slice(0, 1) })('Am I still learning Portuguese?')), /Started learning Portuguese/u);
  const cello = small({ notes: [['2024-06-01', 'Bought a cello'], ['2025-06-01', 'Sold the cello'], ['2025-05-05', 'Got a library card'], ['2026-04-01', 'Planted tomatoes'], ['2026-08-15', 'First tomatoes']] });
  for (const question of ['Do I have a cello?', 'Do I still have the cello?']) assert.match(say(await cello(question)), /Sold the cello/u, question);
  assert.match(say(await cello('Do I have a library card?')), /Got a library card/u);
  assert.match(say(await cello('When were the first tomatoes?')), /^On Aug 15, 2026/u);
  assert.match(say(await small({ notes: [['2026-03-01', 'Rented a studio'], ['2026-09-01', 'Gave up the studio']] })('Do I still have a studio?')), /Gave up the studio/u);
  const cat: [string, string][] = [['2025-01-01', 'Got a cat, Pixel']];
  assert.match(say(await small({ notes: cat })('Do I have a cat?')), /Got a cat, Pixel/u);
  assert.equal(say(await small({ notes: [...cat, ['2026-11-11', 'Pixel died']] })('Do I have a cat?')), '? Nothing here says so.');
  // a note with a day still ahead in it isn't told as if there were none
  const bank = small({ notes: [['2026-12-20', 'Meeting with the bank on January 7'], ['2026-11-20', 'Dinner with Leo on December 1']] });
  assert.match(say(await bank('When is the bank meeting?')), /^On Dec 20, 2026, my note says/u);
  assert.match(say(await bank('When is the dinner with Leo?')), /^I have no date ahead for it here\./u);
});

test('when I last saw somebody is told by a line of mine that has us together', async () => {
  const notes: [string, string][] = [['2027-01-04', 'Lunch with Anna at the harbor'], ['2026-12-29', 'Skating with Leo'], ['2027-01-02', 'Call with Leo, an hour'], ['2026-12-31', 'Dreamt of Sofia'], ['2025-05-05', 'Sofia came over for tea'], ['2026-12-24', 'Tea at mom’s'], ['2026-10-20', "Party with Nina's friends"], ['2026-11-28', 'Last day at Lumen']];
  const people = ['Leo Hart', 'Anna Berg', 'Sofia Lind', 'Nina Vogel', 'Mom'];
  const ask = small({ people, notes });
  for (const [question, told] of [
    ['When did I last see Anna?', /^The last time we were together in my notes: Jan 4, 2027, “Lunch with Anna at the harbor\.” We last wrote on /u], ['How long ago did I last see Anna?', /Jan 4, 2027/u], ['When did I last see Leo?', /Dec 29, 2026, “Skating with Leo/u], ['When did I last see Sofia?', /May 5, 2025/u], ['When did I last see Mom?', /Dec 24, 2026/u],
    ['When did I last see Nina?', /^My data doesn't say when I last saw Nina/u], ['When was my last day at Lumen?', /^On Nov 28, 2026 I wrote: Last day at Lumen/u],
  ] as [string, RegExp][]) assert.match(say(await ask(question)), told, question);
  // after "Leo died" nothing is counted from the last time we met
  assert.doesNotMatch(say(await small({ people, notes: [...notes, ['2027-01-03', 'Leo died']] })('When did I last see Leo?')), /Skating/u);
  const russian = small({ people: ['Аня Берг', 'Мама', 'Лео Харт'], notes: [['2026-12-24', 'Была у мамы'], ['2026-12-29', 'Созвонились с Лео'], ['2026-05-05', 'Лео приезжал на выходные'], ['2027-01-04', 'Обед с Аней в порту']] });
  for (const [question, told] of [['Когда я последний раз видела маму?', /вместе 24 декабря 2026/u], ['Когда я последний раз видела Лео?', /5 мая 2026/u], ['Когда я последний раз видела Аню?', /^По моим записям, последний раз мы были вместе 4 января 2027: «Обед с Аней в порту»\. Последнее сообщение: /u]] as [string, RegExp][]) assert.match(say(await russian(question)), told, question);
});

test('the same questions in Russian', async () => {
  const ask = small({ people: ['Лео Харт'], notes: [
    ['2024-06-01', 'Купила виолончель'], ['2025-06-01', 'Продала виолончель'], ['2026-09-01', 'Начала учить португальский'], ['2026-12-01', 'Бросила учить португальский'], ['2026-04-01', 'Посадила помидоры'], ['2026-08-15', 'Первые помидоры'],
    ['2024-03-02', 'Ела суши с Лео у моря'], ['2026-08-11', 'Ела суши одна'], ['2026-12-20', 'Не ела суши, всё распродано'], ['2026-10-04', 'Пробежала 10 км'], ['2026-11-04', 'Лео пробежал 10 км'], ['2026-12-12', 'Опять не могла уснуть'], ['2023-08-08', 'Сломала руку'],
  ] });
  for (const [question, told] of [
    ['У меня есть виолончель?', /Продала виолончель/u], ['Я всё ещё учу португальский?', /Бросила учить/u], ['Когда были первые помидоры?', /^15 августа 2026/u], ['Где я ела суши?', /у моря/u], ['С кем я ела суши?', /с Лео/u],
    ['Когда я последний раз бегала 10 км?', /^4 октября 2026/u], ['Когда я последний раз не спала?', /^12 декабря 2026/u], ['Я когда-нибудь ломала руку?', /^8 августа 2023/u],
  ] as [string, RegExp][]) assert.match(say(await ask(question)), told, question);
});

test("somebody else's thing isn't where mine is", async () => {
  const ask = small({ people: ['Leo Hart'], notes: [['2026-03-02', "Leo's passport is in the drawer"], ['2026-03-03', 'My keys are at the office']] });
  assert.match(say(await ask('Where is my passport?')), /^\? Nothing here says so/u);
  assert.match(say(await ask("Where is Leo's passport?")), /drawer/u);
  assert.match(say(await ask('Where are my keys?')), /office/u);
});
