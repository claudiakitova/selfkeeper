// "Who is Hugo to me?" is asked under an answer only when I haven't said it anywhere (src/core/whoknown.ts), and in the language of the question
// (tellWords in src/ui/ask/say.ts). The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey } from '../src/core/mine.ts';
import { yearProblem, type AskLife, type Question } from '../src/core/questions.ts';
import { boxWords } from '../src/ui/ask/box.ts';
import { opens, tellWords } from '../src/ui/ask/say.ts';
import { small, type Made } from './small.ts';

const PEOPLE: Made = { people: ['Hugo Lind', 'Vera Holm', 'Игорь Рябов'] };
const asks = async (question: string, more: Made = {}) => { const reply = await small({ ...PEOPLE, ...more })(question); return 'tell' in reply ? reply.tell : undefined; };

test('it is asked when nothing says who they are', async () => {
  for (const [question, name] of [['Who is Hugo?', 'Hugo Lind'], ['Расскажи про Игоря', 'Игорь Рябов'], ['Кто такой Игорь?', 'Игорь Рябов'], ['Tell me about Vera', 'Vera Holm']]) assert.equal(await asks(question), `person:${name}`, question);
});

test('it is not asked when the answer has just said it', async () => {
  const notes: Made = { notes: [['2024-04-04', 'Attic', 'My brother Hugo carried the boxes down']] };
  for (const question of ['Who is Hugo?', 'Who is my brother?', 'What is my brother called?', 'Как зовут моего брата?', 'Кто такой Хьюго?']) assert.equal(await asks(question, notes), undefined, question);
  assert.equal(await asks('Как зовут моего брата?', { notes: [['2024-04-04', 'Чердак', 'Мой брат Игорь снёс коробки вниз']] }), undefined);
  assert.equal(await asks('Who is Vera?', notes), 'person:Vera Holm', 'a line about Hugo says nothing of Vera');
});

test('nor when I said it on their page, or a line of mine has it in passing', async () => {
  assert.equal(await asks('Кто такой Игорь?', { mine: { [mineKey.personIs('Игорь Рябов')]: 'мой сосед' } }), undefined);
  assert.equal(await asks('Who is Vera?', { notes: [['2024-04-04', 'June', 'Vera, my cousin, stayed for a week']] }), undefined);
  assert.equal(await asks('Кто такой Игорь?', { notes: [['2024-04-04', 'Июнь', 'Игорь, мой сосед, полил цветы']] }), undefined);
  assert.equal(await asks('Who is Vera?', { notes: [['2024-04-04', 'June', 'I told Vera, my cousin is late']] }), 'person:Vera Holm', 'another sentence begins there');
  assert.equal(await asks('Who is Vera?', { replies: [['2024-04-04', 'Hugo Lind', 'Vera, my cousin, is here', 'tea is ready']] }), 'person:Vera Holm', 'she is a cousin of Hugo');
});

const card = (id: string, words: string, hint: string, person?: string) => ({ id, words, hint, person });
test('under a Russian question the card is in Russian, and the name stays as it is written', () => {
  const who = card('person:Игорь Рябов', 'Who is Игорь Рябов to me?', 'Like: my sister, my friend from school', 'Игорь Рябов');
  assert.deepEqual(tellWords('ru', who), { words: 'Кто для меня Игорь Рябов?', hint: 'Например: моя сестра, друг со школы' });
  assert.deepEqual(tellWords('en', who), { words: who.words, hint: who.hint });
  assert.equal(tellWords('ru', { ...who, person: 'Hugo Lind' }).words, 'Кто для меня Hugo Lind?');
  assert.match(tellWords('ru', who, true).hint, /дедушка/u);
  assert.equal(tellWords('en', { ...who, hint: '' }).hint, 'A few words');
  // none of them tells a man from a woman
  for (const id of ['born', 'grew-up', 'parents']) { const { words, hint } = tellWords('ru', card(id, 'x', 'y')); assert.match(words, /^[^A-Za-z]+\?$/u); assert.doesNotMatch(words, /(?:лся|лась|рос|росла)\?/u); assert.match(hint, /^[А-Я]/u); }
});

test('a year that can’t be is said in Russian under a Russian question', () => {
  const born: Question = { id: 'born', kind: 'fixed', words: 'Where was I born?', hint: 'The town', askYear: true };
  const wrong = (year: string, russian: boolean) => yearProblem(born, 'Bergen', year, {} as AskLife, {}, '2027-01-05', russian);
  for (const year of ['19', '2050', '1700']) { assert.match(wrong(year, true) ?? '', /^[^A-Za-z]+$/u, year); assert.match(wrong(year, false) ?? '', /^[^А-я]+$/u, year); }
  assert.equal(wrong('1990', true), null);
});

test('the field under a Russian answer is in Russian', () => {
  const box = (more: Partial<Parameters<typeof boxWords>[0]> = {}) => boxWords({ mode: 'ask', person: null, drafted: 0, asked: 1, lang: 'ru', ...more });
  assert.deepEqual([box().placeholder, box().label, box().action], ['Спросить ещё', 'Мой вопрос', 'Спросить']);
  assert.ok(box({ large: true }).placeholder.length <= 9);
  assert.equal(box({ lang: 'en' }).placeholder, 'Ask something else');
  assert.equal(box({ mode: 'reply' }).placeholder, 'Paste the message I got');
  assert.equal(opens({ day: '2020-03-13', kind: 'calendar', text: 'x' }, 'ru').hint, 'Откроется этот день');
});
