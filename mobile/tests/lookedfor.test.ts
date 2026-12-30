// No word of a question gets lost before the nearest lines are looked for (src/core/lookedfor.ts), each is looked for in both languages
// (twotongues.ts), and a line that has none of its words is found by who, by the day or by the trip (besides.ts). The people and
// everything they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { asWords } from '../src/core/closest.ts';
import { lookedFor } from '../src/core/lookedfor.ts';
import { mineKey } from '../src/core/mine.ts';
import { marksOf } from '../src/core/mywords.ts';
import { nearest } from '../src/core/nearest.ts';
import { formsOf, otherTongue, rowsOf, saysIt, soundOf } from '../src/core/twotongues.ts';
import { unasked } from '../src/core/unasked.ts';
import { words } from '../src/core/ask.ts';
import { isCyrillic } from '../src/core/words.ts';
import { lifeOf, say, small, type Made } from './small.ts';

const MARKS = marksOf(undefined);
const NOISE: Made['replies'] = [
  ['2022-01-05', 'Omar Reyes', 'bus is late again', 'take the next one'], ['2022-02-06', 'Omar Reyes', 'soup or pizza', 'pizza'], ['2022-03-07', 'Вера', 'ты дома?', 'да, пью чай'],
  ['2022-04-08', 'Вера', 'во сколько завтра', 'в семь у входа'], ['2022-05-09', 'Priya Nair', 'you up', 'barely'], ['2022-06-10', 'Priya Nair', 'send the pdf', 'sent'],
  ['2022-07-11', 'Omar Reyes', 'the game was awful', 'told you'], ['2022-08-12', 'Вера', 'купи молоко', 'уже'], ['2022-09-13', 'Priya Nair', 'so tired', 'go to bed'],
];
const made = (more: Made): Made => ({ ...more, replies: [...(NOISE ?? []), ...(more.replies ?? [])] });
const first = (life: Made, question: string, most = 1): string => nearest(question, lifeOf(made(life)), MARKS, most).map(({ entry }) => `${entry.day} ${entry.text}`).join('\n');

test('a word of the other language finds the same thing', () => {
  const life: Made = { notes: [['2024-02-03', 'Зонт', 'оставила зонт в трамвае, третий за осень'], ['2024-05-06', 'Lake', 'I swam across the lake before breakfast']], replies: [['2023-08-09', 'Вера', 'что с роялем', 'настройщик придет в среду']] };
  assert.match(first(life, 'where did i leave my umbrella'), /зонт в трамвае/u);
  assert.match(first(life, 'когда я переплыла озеро'), /across the lake/u);
  assert.match(first(life, 'when is the piano getting tuned'), /настройщик/u);
});

test('what sounds the same in both alphabets is the same, and what only looks so is not', () => {
  const same = (a: string, b: string) => soundOf(words(a)[0]) === soundOf(words(b)[0]);
  assert.ok(same('Portugal', 'Португалия') && same('festival', 'фестиваль') && same('clinic', 'клиника') && same('taxi', 'такси') && same('Lumena', 'Люмена'));
  assert.ok(!same('window', 'ведро'));
  const life: Made = { notes: [['2024-02-03', 'Lumena', 'signed the contract with Lumena, three days a week']] };
  assert.match(first(life, 'когда я подписала договор с люменой'), /Lumena/u);
  const is = (asked: string, said: string) => otherTongue(rowsOf(words(asked)[0]), words(said)[0], isCyrillic(asked));
  assert.ok(is('surgery', 'операция') && is('купила', 'bought') && is('зубы', 'teeth'));
  assert.ok(!is('buy', 'купол') && !is('sell', 'продукты') && !is('lost', 'терапия'));
});

test('two letters, a number and a town called like somebody I write with are looked for as well', () => {
  const life: Made = {
    notes: [['2024-06-07', 'Room', 'took a room in London over a bakery'], ['2019-12-31', 'Новый год', 'новый год у соседей, с гармошкой'], ['2024-10-11', 'Telly', 'the TV went black in the middle of the final']],
    replies: [['2024-07-01', 'Hugo Lind', 'so', '214!!! new record']], said: [['2024-03-03', 'Paris Dunn', 'Paris Dunn', 'hi, is the room still free']],
    calendar: [['2024-09-09', 'train to Paris 7:15']],
  };
  assert.match(first(life, 'where was my room in the uk'), /over a bakery/u);
  assert.match(first(life, 'when did my tv break'), /TV went black/u);
  assert.match(first(life, 'when did i get 214'), /214/u);
  assert.match(first(life, 'when did i go to paris'), /train to Paris/u);
});

test('a word no line has is read as the one it is a slip of', () => {
  assert.match(first({ notes: [['2024-01-02', 'Attic', 'found the old accordion in the attic'], ['2024-01-03', 'Hall', 'painted the hall']] }, 'where was the accordian'), /in the attic/u);
});

test('how we met is told by the first message between us, and what was said last by the last one', () => {
  const life: Made = { replies: [['2023-04-05', 'Hugo Lind', "hey, it's Hugo from the climbing wall", 'oh hi!'], ['2023-09-05', 'Hugo Lind', 'nice to meet your cousin', 'they liked you'], ['2024-11-20', 'Hugo Lind', 'left the keys with the porter', 'thanks']] };
  assert.match(first(life, 'how did i meet hugo'), /climbing wall/u);
  assert.match(first(life, 'what was the last thing hugo wrote me'), /porter/u);
});

test('what was said to something stands in another line of that day', () => {
  const life: Made = { replies: [['2024-05-30', 'Omar Reyes', 'how was work', 'i quit today. just walked out'], ['2024-05-30', 'Priya Nair', 'coming over with cake', 'please'], ['2024-08-01', 'Priya Nair', 'did you see the moon', 'huge']] };
  assert.match(first(life, 'what did priya say when i quit', 3), /coming over with cake/u);
});

test('of an entry that comes every year the newest is told, and the one of the year that is asked for', () => {
  const life: Made = { calendar: [['2021-10-04', 'Flu shot'], ['2022-10-06', 'Flu shot'], ['2023-10-03', 'Flu shot'], ['2024-10-08', 'Flu shot']] };
  assert.match(first(life, 'when was my last flu shot'), /^2024-10-08/u);
  assert.match(first(life, 'when was my flu shot in 2022'), /^2022-10-06/u);
  assert.match(first(life, 'when was my first flu shot'), /^2021-10-04/u);
});

test('small words around the question decide nothing', () => {
  const life: Made = { notes: [['2024-03-04', 'Bees', 'the bees moved into the chimney']], replies: [['2024-04-05', 'Omar Reyes', 'i am through with almost everything around here', 'because before it was worse']] };
  assert.match(first(life, 'what kept buzzing around the bees through almost all of march because of me'), /chimney/u);
});

test('a real word that no line has is no slip of another', () => {
  const life = lifeOf(made({ notes: [['2024-01-02', 'Drawer', 'a battery, a palm leaf and a letter from the bank'], ['2024-01-03', 'Полка', 'пальма, банан и письмо из банка']], replies: [['2024-02-03', 'Omar Reyes', 'the actual schedule', 'got the accordion back']] }));
  const readAs = (question: string, word: string) => lookedFor(asWords(question), life, MARKS, question).parts.find(({ stem }) => stem === words(word)[0])?.meant ?? null;
  for (const word of ['butter', 'tank', 'better', 'pilot']) assert.equal(readAs(`where is the ${word}`, word), null, word);
  for (const word of ['пальто', 'баран', 'писарь']) assert.equal(readAs(`где ${word}`, word), null, word);
  assert.ok(readAs('where is the accrodion', 'accrodion') && readAs('the scheddule', 'scheddule'));
});

test('a word is matched in its own forms, not by how it begins', () => {
  const says = (asked: string, text: string) => saysIt(rowsOf(asked), text, isCyrillic(asked));
  assert.ok(says('card', 'нашла карту в кармане') && !says('card', 'купи картошку') && says('friend', 'приехал друг') && !says('friend', 'в другой раз'));
  assert.ok(says('forgive', 'прости меня') && !says('forgive', 'это просто') && !says('friend', 'мы видим друг друга') && !says('курс', 'of course'));
  // what the same letters say elsewhere
  assert.ok(says('sea', 'поедем на море') && !says('sea', 'черный мор') && says('send', 'я пришлю фото') && !says('send', 'мы пришли к вам') && !says('road', 'купи хлеба по дороге') && says('road', 'разбитая дорога'));
  assert.ok(says('голова', 'my head hurts') && !says('голова', 'about to head out') && says('счастье', 'so happy here') && !says('счастье', 'happy birthday, Omar') && says('рождения', 'happy birthday, Omar'));
  const { en, ru } = formsOf('write|писать:пишу:пишет');
  assert.ok(en.has('writing') && ru.has('писала') && ru.has('пишем') && !ru.has('писк'));
});

test('the number of a date is no number of anything, and a town of two words is both of them', () => {
  const life: Made = { notes: [['2024-10-02', 'Party', 'come at 8 with chairs'], ['2024-05-05', 'Race', 'a new record, and new shoes'], ['2024-05-06', 'Trip', 'landed in New Orleans at dawn'], ['2024-07-07', 'School', 'good marks in every subject']], replies: [['2024-10-08', 'Omar Reyes', 'how was it', 'the roof leaked all day']] };
  assert.doesNotMatch(first(life, 'what happened on october 8', 5), /come at 8/u);
  assert.match(first(life, 'when was I in New Orleans'), /at dawn/u);
  assert.deepEqual(nearest('when was i in New Orleans', lifeOf(made(life)), MARKS, 5).filter(({ entry, score }) => /record/u.test(entry.text) && score > 0.5), []);
  const question = 'did I ever thank Mark'; // nobody of this life
  const { parts } = lookedFor(asWords(question), lifeOf(made(life)), MARKS, question);
  assert.ok(parts.some(({ name }) => name?.test('lunch with Mark') && !name.test('good marks')));
});

test('a line of somebody who passed away is not told, nor shown beside an answer, unless they are asked about', () => {
  const life = lifeOf(made({ replies: [['2023-03-04', 'Hugo Lind', 'i fell off the porch again, laugh at me', 'on my way with ice'], ['2023-05-06', 'Omar Reyes', 'the ladder again', 'i fell off it twice']], mine: { [mineKey.personGone('Hugo Lind')]: 'yes' } }));
  const marks = marksOf(life.mine);
  const [his, other] = ['porch', 'ladder'].map((word) => life.found.filter(({ text }) => text.includes(word)));
  assert.ok(his.length && other.length && marks.gone.size);
  const reply = (lines: typeof his, rest: typeof his) => ({ kind: 'answer', say: 'x', from: 'chats', lines, rest }) as never;
  const kind = (question: string, lines: typeof his) => unasked(question, reply(lines, []), life, marks).kind;
  assert.equal(kind('when did i fall', his), 'unknown');
  assert.equal(kind('when did hugo fall', his), 'answer');
  assert.equal(kind('when did i fall', other), 'answer');
  const kept = unasked('when did i fall', reply(other, his), life, marks);
  assert.deepEqual('rest' in kept ? kept.rest : null, []);
});

test('two people can write the same word on one day, and the answer is of the one it names', () => {
  const life = lifeOf(made({ replies: [['2023-05-06', 'Priya Nair', 'Sure', 'the green bowl'], ['2023-05-06', 'Omar Reyes', 'Sure', 'bring two chairs']], mine: { [mineKey.personQuiet('Priya Nair')]: 'yes' } }));
  const lines = life.found.filter(({ day, text }) => day === '2023-05-06' && /Sure/u.test(text));
  const told = (who: string) => unasked('who said sure', { kind: 'answer', say: `${who} wrote to me on May 6, 2023: “Sure”`, from: 'chats', day: '2023-05-06', lines: [], rest: lines } as never, life, marksOf(life.mine));
  assert.equal(told('Omar').kind, 'answer');
  assert.equal(told('Priya').kind, 'unknown');
  const { rest } = told('Omar') as { rest: typeof lines };
  assert.ok(lines.length > rest.length && rest.every(({ text }) => !text.includes('Priya')));
});

test('a slip of a short word, and one only the table knows, find what the right spelling finds', async () => {
  const life = made({ notes: [['2024-01-02', 'Cello', 'the cello needs a new string'], ['2024-02-03', 'Window', 'my poster is in the window of the bakery']] });
  const ask = small(life);
  for (const [slip, right] of [['celo', 'cello'], ['postr', 'poster'], ['виолнчели', 'виолончели']]) {
    assert.match(first(life, slip), right === 'poster' ? /bakery/u : /new string/u, slip);
    assert.equal(say(await ask(slip)), say(await ask(right)), slip);
  }
  const { parts } = lookedFor(asWords('where is the diner'), lifeOf(made({ notes: [['2024-03-04', 'Evening', 'dinner on the roof']] })), MARKS);
  assert.ok(parts.every(({ meant }) => !meant)); // a diner is no dinner
});

test('a name that is a word too needs its capital letter', () => {
  const life = lifeOf(made({ notes: [['2024-01-02', 'Jars', 'i mark every jar with a red pencil'], ['2024-01-03', 'Garden', 'the beds are marked'], ['2024-05-05', 'Lunch', 'lunch with Mark']] }));
  const lines = nearest('when did i see Mark', life, MARKS, 5).filter(({ score }) => score > 1).map(({ entry }) => entry.text);
  assert.ok(lines[0].includes('lunch with Mark') && !lines.some((text) => /mark every jar/u.test(text)), lines.join('|'));
});
