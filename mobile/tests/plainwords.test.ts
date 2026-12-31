// What is typed in a hurry: what somebody answered, news told and not asked, a job without LinkedIn, questions about the app and slips of
// the keyboard. The people here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, irene, none, say, small } from './small.ts';

const today = '2027-01-05';
/** Dina's chats, calendar and notes. */
const dina = small({
  today,
  notes: [['2026-01-02', 'goals', 'save 5k, sleep more']],
  calendar: [['2024-09-02', 'first day Copper Fern'], ['2027-02-11', 'flight BOS-DEN'], ['2024-08-30', 'last day Bluebird']],
  said: [
    ['2019-03-04', 'Mom', '', 'mom i got the job at the bookstore. Bluebird Books!'], ['2020-11-25', 'Mom', '', 'mom where is my birth certificate'], ['2020-11-26', 'Mom', 'Mom', 'In the green folder, on the shelf'],
    ['2025-07-09', 'Hana Ito', '', 'how was the date'], ['2024-08-01', 'Mom', '', 'i gave notice at Bluebird. new place is called Copper Fern'], ['2026-10-03', 'Rafael Dunn', 'Rafael Dunn', 'they gave me the evening shifts back!!'],
    ['2022-11-21', 'Hana Ito', '', 'evan and i broke up last night'],
  ],
  replies: [
    ['2019-03-04', 'Mom', 'I knew it! What do they pay', 'enough'], ['2019-03-06', 'Mom', 'The cat ran away again', 'again?'], ['2022-11-23', 'Grandma Ruth', 'He was too serious for you anyway', 'haha grandma'],
    ['2025-04-02', 'Hana Ito', 'I got the job at the museum!', 'you did it'], ['2026-12-20', 'Mom', 'Did the box arrive', 'yes thank you'], ['2024-05-05', 'Rafael Dunn', 'we bought a house', 'wow'],
  ],
});

test('what somebody said when I told them is what they wrote then, and not the last thing they wrote', async () => {
  await each(dina, [
    ['what did mom say when i got the job', /^On Mar 4, 2019 I wrote to Mom: .*Bluebird Books.* Mom wrote that day: “I knew it! What do they pay”/u], ['how did mom react when i got the job', /What do they pay/u],
    ['what did grandma ruth say when i broke up with evan', '? Nothing here says so outright. These are the messages of those days.'],
  ]);
});

test('my own question comes with what was answered, and one about them is no answer', async () => {
  await each(dina, [['wheres my birth certificate', /“mom where is my birth certificate” Mom answered: “In the green folder, on the shelf”/u], ['our first date', /^\?/u], ['did rafael get his shifts back', /Rafael wrote: “they gave me the evening shifts back!!”/u]]);
});

test('news I tell can be written down, and nobody’s old line answers it', async () => {
  for (const told of ['im pregnant', "I'm pregnant", 'we got engaged', 'i broke my leg', 'we bought a house', 'its a girl', 'i graduated', 'I said yes', 'мы купили квартиру', 'я беременна', 'меня повысили', 'я поступила', 'я сдала экзамен']) {
    const reply = await dina(told);
    assert.equal(reply.kind, 'held', told);
    if (reply.kind === 'held') { assert.match(reply.say ?? '', /^(?:I can write this down\.|Это можно записать\.)$/u, told); assert.equal(reply.write, told); }
  }
  for (const told of ['im getting divorced', 'я развожусь', 'i was in a car accident']) { const reply = await dina(told); assert.ok(reply.kind === 'held' && /alone|одиночку/u.test(reply.say ?? '') && reply.write === told, told); }
  // the way to urgent help stays near, but not under news to be glad about
  for (const [told, glad] of [['im engaged', true], ['we adopted a dog', true], ['its a girl', true], ['меня повысили', true], ['im pregnant', false], ['i quit', false], ['i broke my leg', false], ['im getting divorced', false], ['i didnt get the job', false], ['я беременна', false]] as const) {
    const reply = await dina(told);
    assert.equal(reply.kind === 'held' && !!reply.glad, glad, told);
  }
  // a question stays one, and so does a search
  for (const asked of ['when did i graduate', 'did we buy a house?', 'i was in Denver', 'photos of the house']) assert.notEqual((await dina(asked)).kind, 'held', asked);
});

test('where I work is the last job my own lines tell of', async () => {
  await each(dina, [
    ['where do i work', /Sep 2, 2024.*first day Copper Fern/u], ['whats my job', /Copper Fern/u], ['where did i work in 2021', /Bluebird Books/u], ['when did i start at copper fern', /Sep 2, 2024/u], ['when did i leave bluebird', /Aug 30, 2024/u],
  ]);
  await none(dina, ['where do i work'], /museum/u);
  const left = small({ today, said: [['2019-03-04', 'Mom', '', 'i got the job at the bookstore']], calendar: [['2024-08-30', 'last day bookstore']] });
  await each(left, [['where do i work', /^Nothing here tells of a job since then\. .*last day bookstore/u]]);
  const vera = small({ today, said: [['2020-02-03', 'Мама', '', 'мам, меня взяли в типографию! завтра первый день'], ['2023-09-01', 'Мама', '', 'первый день в новой школе, дети хорошие']] });
  await each(vera, [['где я работаю', /3 февраля 2020.*взяли в типографию/u]]);
});

test('a question about the app is answered in any words, and one about my life never by the app', async () => {
  const app = /Selfkeeper|digital self|цифров|настройках|странице|страницы|This isn’t right|Это не так|Add to my|Добавить мои|page/u;
  for (const asked of [
    'how much is the subscription', 'how do i hide a person', 'how do i delete something', 'does anyone else see my messages', 'why cant you see my photos', 'how do i fix a wrong date', 'do you learn from my data', 'whats the point of this app',
    'сколько стоит подписка', 'ты чатгпт', 'как спрятать человека', 'как закинуть инсту', 'где взять экспорт телеграма', 'работаешь без интернета', 'ты отправляешь мои чаты в интернет', 'как исправить дату', 'фото не появляются', 'ты следишь за мной',
  ]) { const reply = await dina(asked); assert.ok(reply.kind === 'answer' && reply.from === 'app' && app.test(reply.say), `${asked}: ${say(reply)}`); }
  for (const asked of ['did i cancel my subscription', 'who sent me photos from Lisbon', 'when did i get a new phone', 'did mom see my messages', 'сколько я плачу за подписку', 'когда я купила ноутбук', 'кто видел мой дневник', 'when did i learn english', 'photos with no people', 'what did i change in 2024']) {
    const reply = await dina(asked);
    assert.ok(reply.kind !== 'answer' || reply.from !== 'app', `${asked}: ${say(reply)}`);
  }
});

test('a slip of the keyboard in a small word is read as the word', async () => {
  for (const [slip, right] of [['whens my flihgt', 'whens my flight'], ['wher do i wrok', 'where do i work'], ['whn did i leave bluebird', 'when did i leave bluebird'], ['waht did mom say when i got the job', 'what did mom say when i got the job']]) {
    const reply = say(await dina(slip));
    assert.equal(reply, say(await dina(right)), slip);
    assert.doesNotMatch(reply, /^\?/u, slip);
  }
});

test('Irene is asked the same', async () => {
  const ask = irene();
  for (const told of ['im pregnant', 'мы купили дом']) assert.equal((await ask(told)).kind, 'held', told);
  for (const asked of ['how much is the subscription', 'как спрятать человека']) assert.equal(((await ask(asked)) as { from?: string }).from, 'app', asked);
});

test('a price needs a number, and nobody comes out of a book title', async () => {
  const asks = irene();
  await each(asks, [
    ['how much is the rent', '? Nothing here says so.'], ['how much was the cello', '? Nothing here says so.'], ['how much was the flight to tokyo', '? Nothing here says so.'],
    ['who is coming tomorrow', '? Nothing here says so.'], ['who is comming tomorow', '? Nothing here says so.'],
    ['who wrote tomorrow and tomorrow and tomorrow', /Gabrielle Zevin/u], ['how much do i walk', /steps a day/u],
  ]);
  const priced = small({ today, notes: [['2026-03-01', 'Rent went up to 1,950']] });
  await each(priced, [['how much is the rent', /1,950/u]]);
});

test('where somebody else lives is never my own town', async () => {
  const ask = irene();
  for (const question of ['where do my parents live', 'where do my friends live now', 'what city do my parents live in', 'where does my ex live', 'где живут мои родители', 'где жили друзья']) {
    const reply = await ask(question);
    assert.equal(reply.kind, 'unknown', `${question}: ${say(reply)}`);
  }
  assert.match(say(await ask('where do i live')), /^I live in Berlin/u);
  assert.match(say(await ask('where did we live in 2021')), /^In 2021 I lived in Berlin/u);
  assert.match(say(await ask('где мы жили в 2021')), /Берлин/u);
});

test('what I watch most is counted, and a search for it is nothing told', async () => {
  const ask = irene();
  for (const question of ['what do i watch the most', 'my most watched show', 'what do i watch']) assert.match(say(await ask(question)), /^Dark most of all: \d+ times\./u, question);
  assert.match(say(await ask('what channels do i watch')), /^Dark most of all.* doesn’t say which of it was on YouTube\.$/u);
  assert.match(say(await ask('что я смотрю чаще всего')), /^Больше всего: Dark, \d+ раз/u);
  assert.match(say(await ask('my most played song')), /Fleetwood Mac/u);
  assert.match(say(await ask('what shows have i watched')), /^I watched \d+ shows/u);
  assert.match(say(await ask('what did i watch in 2025')), /^In 2025 I watched/u);
});

test('nobody is called a man or a woman by the name of a town', async () => {
  const ask = irene();
  for (const question of ['в стамбул когда летали', 'когда был стамбул', 'стамбул когда']) assert.doesNotMatch(say(await ask(question)), /(?<!\p{L})Я был/u, question);
  assert.match(say(await ask('когда я ездила в стамбул')), /^Я была в Стамбуле/u);
  assert.match(say(await ask('когда я был в стамбуле')), /^Я был в Стамбуле/u);
});

test('money saved needs a number, and several people are asked about in the plural', async () => {
  const ask = irene();
  assert.equal((await ask('how much have i saved')).kind, 'unknown');
  assert.match(say(await ask('how old are my parents')), /how old my parents are\.$/u);
  assert.match(say(await ask('how old is leo')), /how old Leo is\.$/u);
  assert.match(say(await ask('how much time have i spent in japan')), /^I was in Japan for \d+ days/u);
  assert.match(say(await ask('сколько стран я видел')), /^В моих поездках \d+ стран/u);
});

test('where somebody else went is never told by my own trip, our last message or my packing list', async () => {
  const ask = irene();
  for (const question of ['when did my friends visit', 'where did anna go on vacation', 'did anna go to japan', 'аня была в японии', 'whats my address']) {
    const reply = await ask(question);
    assert.equal(reply.kind, 'unknown', `${question}: ${say(reply)}`);
  }
  assert.match(say(await ask('when did grandpa and i go to krakow')), /Krakow with Grandpa/u);
  assert.match(say(await ask('когда мы с дедом были в кракове')), /Krakow with Grandpa/u);
  assert.match(say(await ask('when was my last vacation')), /^My last trip was to Kraków/u);
});
