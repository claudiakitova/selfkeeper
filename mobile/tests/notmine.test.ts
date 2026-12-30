// What is somebody else's was told as mine: "what medicine do I take" by "Mom is on insulin", "how long have I had the cat" by "Omar got a cat",
// "what is my shoe size" by Vera's own "my shoe size is 38", "who gave me the scarf" by "I gave Omar the scarf". In Russian any words might stand
// before the one looked for, for \W takes a Cyrillic letter too.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { say, small } from './small.ts';

const people = ['Omar Reyes', 'Дана Коль', 'Vera Lind'];
const DAY = '2026-03-03';
const note = async (question: string, text: string) => say(await small({ people, notes: [[DAY, text]] })(question));
const TOLD = /2026/u;

async function each(question: string, theirs: string[], mine: string[]) {
  for (const text of theirs) assert.doesNotMatch(await note(question, text), TOLD, `${question}: ${text}`);
  for (const text of mine) assert.match(await note(question, text), TOLD, `${question}: ${text}`);
}

test('a fact of somebody’s health is never told as mine', async () => {
  await each('what medicine do I take', ['Omar takes aspirin', 'My sister takes insulin', 'Mom is on insulin'], ['Took aspirin', 'On aspirin since May', 'Dr Moss put me on aspirin', 'I take aspirin, Omar takes insulin']);
  await each('какие лекарства я принимаю', ['Омар принимает аспирин', 'Сестра принимает инсулин', 'Врач назначил Омару аспирин'], ['Пью аспирин', 'Врач назначил аспирин', 'Мне назначили аспирин']);
  await each('на что у меня аллергия', ['У Омара аллергия на орехи', 'Аллергия у Омара на орехи', 'У сестры аллергия на кошек', 'Лекарство от аллергии для Даны'], ['Аллергия на орехи', 'У меня аллергия на орехи', 'Нашли аллергию на пыльцу']);
  await each('какой у меня рост', ['Рост Омара 185 см', 'У сына рост 120 см', 'Записала рост Лео на стене'], ['Мой рост 170 см', 'Рост 170']);
  await each('какие у меня были операции', ['Омару сделали операцию на колене'], ['Мне сделали операцию на колене', 'Сделали операцию на колене']);
  await each('какая у меня группа крови', ['У Омара вторая положительная группа крови'], ['У меня вторая группа крови']);
});

test('how long I have had it isn’t counted from the day somebody else got one', async () => {
  await each('how long have I had the cat', ['Omar got a cat', 'My neighbors got a cat'], ['Got a cat']);
  await each('how long have I had my boat', ['Omar bought a boat', 'My sister bought a boat'], ['Bought a boat', 'Omar and I bought a boat']);
  await each('как давно у меня лодка', ['Дана купила лодку', 'Соседи купили лодку'], ['Купила лодку']);
  // nor from a day I only dreamed of it
  await each('how long have I had the boat', ['Dreamed I bought a boat', 'Have not bought a boat yet'], ['Finally bought a boat, dreamed of it for years']);
  await each('как давно у меня лодка', ['Мечтала, что купила лодку', 'Лодку так и не купила'], ['Вчера купила лодку', 'Мечтала о лодке и купила лодку']);
});

test('"my shoe size is 38" is told when it is mine, and not when Vera writes it of herself', async () => {
  await each('what is my shoe size', ['Omar’s shoe size is 38', 'Leo has shoe size 38'], ['My shoe size is 38', 'Shoe size: 38']);
  await each('what is my blood type', ['Omar’s blood type is A+'], ['My blood type is A+', 'Blood type A+']);
  await each('какой у меня размер обуви', ['У Омара размер обуви 38'], ['Размер обуви 38', 'У меня размер обуви 38']);
  const vera = (theirs: string) => small({ replies: [[DAY, 'Vera Lind', theirs, 'ok, thanks for telling']] });
  for (const thing of ['shoe size', 'blood type', 'locker number']) {
    const value = thing === 'blood type' ? 'B+' : '38';
    assert.doesNotMatch(say(await vera(`my ${thing} is ${value}`)(`what is my ${thing}`)), TOLD, thing);
    assert.match(say(await vera(`your ${thing} is ${value}`)(`what is my ${thing}`)), TOLD, thing);
  }
});

test('who gave it to me isn’t told by what I gave', async () => {
  await each('who gave me the green scarf', ['I gave Omar the green scarf', 'Gave Omar the green scarf'], ['Omar gave me the green scarf']);
  await each('кто подарил мне зеленый шарф', ['Я подарила Омару зеленый шарф', 'Подарила Дане зеленый шарф'], ['Дана подарила мне зеленый шарф', 'Подарили зеленый шарф на работе']);
});

test('a Russian line with «когда» or «где» in the middle is no question, and is counted', async () => {
  for (const text of ['Переехала в Берген, где раньше жила Дана', 'Переехала в Берген, когда шел дождь']) assert.match(await note('сколько раз я переезжала', text), TOLD, text);
});

test('how I am isn’t told by how somebody else is', async () => {
  await each('what is my blood pressure', ['Omar’s blood pressure is 140 over 90', 'Mom’s blood pressure is 140/90'], ['My blood pressure is 120/80', 'Blood pressure 120/80']);
  await each('am I pregnant', ['My sister is pregnant'], ['I am pregnant', 'Mom knows I am pregnant']);
  await each('what is my rent', ['Omar’s rent is 1200'], ['Rent is 1200, Omar pays half']);
  await each('what is my diagnosis', ['Omar’s diagnosis is asthma'], ['My diagnosis is asthma']);
  await each('какое у меня давление', ['У Омара давление 140 на 90', 'У мамы давление 140 на 90'], ['Мама померила мне давление, 120 на 80', 'Давление 120 на 80']);
  await each('какой у меня диагноз', ['Маме поставили диагноз астма'], ['У меня диагноз астма']);
  assert.doesNotMatch(say(await small({ people, replies: [[DAY, 'Vera Lind', 'how are things', 'Омар работает в порту']] })('где я работаю')), TOLD);
});
