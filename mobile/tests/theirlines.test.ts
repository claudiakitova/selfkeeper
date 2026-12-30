// A person named in a question (src/core/theirlines.ts) and one name in two spellings (src/core/onename.ts). The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nearParts } from '../src/core/holds.ts';
import { marksOf } from '../src/core/mywords.ts';
import { oneName, saysName } from '../src/core/onename.ts';
import { lifeOf, small, type Ask, type Made } from './small.ts';

const pairs = (text: string): [string, string][] => text.trim().split(/\s*,\s*/u).map((one) => one.split(' ') as [string, string]);

test('one name in two alphabets, by its sound, its Russian tradition, its short form, and in any case', () => {
  const one = pairs(`Felicia Фелиция, Felicia Фелисией, Hugo Хьюго, Hugo Уго, Alice Элис, Alice Алисой, George Джорджем, Giulia Юлия, Giulia Джулия, Julia Юлией, Charlotte Шарлоттой,
    Zhanna Жанна, Cecilia Чечилия, Cecilia Сесилия, Marcia Марсия, Giovanni Джованни, Jean Жан, Jan Ян, Juan Хуан, James Джеймсом, Jane Джейн, Mike Майк, Simon Саймон, Simon Симон,
    Peter Питер, Harry Гарри, Gary Гэри, Hannah Ханной, Anna Анной, Lena Елена, Lena Лене, Walter Уолтер, William Уильям, Rachel Рейчел, Priya Прия, Omar Омаром, Ingrid Ингриду,
    Gulnara Гульнара, Olga Ольгой, Oleg Олегом, Maya Майя, Mia Мия, Søren Сёрен, Фелисия Фелиция, Charlotte Charlotte's`);
  for (const [a, b] of one) { assert.equal(oneName(a, b), 2, `${a} ${b}`); assert.equal(oneName(b, a), 2, `${b} ${a}`); }
  assert.equal(oneName('George', 'Георгий'), 1, 'by tradition only');
});

test('another name is another person, however near it sounds', () => {
  const two = pairs(`Anna Ханна, Hannah Анна, Lena Алина, Elena Алина, Alina Элина, Lana Лена, Lina Лена, Mark Мария, Mark Марта, Maria Марина, Maria Марио, Mario Мария, Dina Диана, Olga Олег,
    Oleg Ольге, Zhanna Анна, Jane Яна, Jane Ян, Jan Жан, Mia Майя, Maya Мия, Gene Гена, Gary Гарри, Harry Гэри, Felicia Феликс, Tina Дина, Nick Ника, Paul Полина,
    Ilya Юлия, Clara Лара, Sasha Маша, Zhenya Аня, John Иван, Jack Джейк, Charles Карл, Karl Карла, Denise Денис, Marcia Мария, Patricia Патрик, Simon Семён, Agnes Анна, Ellen Алёна,
    Анна Ханна, Лена Алина, Марк Мария, Anna Hannah, Mark Maria`);
  for (const [a, b] of two) { assert.equal(oneName(a, b), 0, `${a} ${b}`); assert.equal(oneName(b, a), 0, `${b} ${a}`); }
});

const RUSSIAN: Made = {
  people: ['Vera Holm', 'Omar Reyes', 'Ingrid Lind'],
  diary: [
    ['2016-02-08', 'Сегодня меня посадили рядом с Фелицией, будем вместе работать над витражом.'],
    ['2016-05-19', 'Спорили с Фелицией о цвете стекла, работа встала на неделю.'],
    ['2017-06-27', 'Фелисию перевели в другой цех, а работали душа в душу.'],
    ['2018-01-14', 'Работа идёт медленно, весь день пилил рамы.'],
    ['2018-09-09', 'Работали до утра, сдали заказ.'],
    ['2021-05-30', 'Анна уехала в Берген, а работа осталась мне.'],
    ['2017-09-04', 'Ингрид опять поссорилась с соседями, ей тяжело даются любые перемены.'],
    ['2018-07-19', 'У Ингрид проблемы с деньгами, она заняла до осени.'],
    ['2019-05-23', 'Ингрид посадила у крыльца пионы.'],
    ['2020-08-14', 'Главная проблема старой лодки в том, что она течёт.'],
  ],
  said: [['2022-07-07', 'Vera Holm', '', 'склад закрыли на учёт, работы нет'], ['2023-02-02', 'Omar Reyes', '', 'how is work going']],
};
const ENGLISH: Made = {
  people: ['Omar Reyes', 'Вера Холм'],
  diary: [
    ['2015-03-02', 'New bindery today. Charlotte showed me the presses, we will work side by side.'],
    ['2015-08-24', 'Charlotte and I worked through the night on the atlas.'],
    ['2016-12-16', 'Cake at work for Charlotte, she moves to the paper mill.'],
    ['2017-02-01', 'Work was slow, swept the floor twice.'],
  ],
  notes: [['2019-01-15', 'Work gloves', 'Size 9, blue.']],
};
const [russian, english] = [small(RUSSIAN), small(ENGLISH)];
async function days(ask: Ask, question: string, before?: string): Promise<string[]> {
  const reply = await ask(question, before);
  assert.equal(reply.kind, 'unknown', question);
  return reply.kind === 'unknown' ? reply.rest.map(({ day }) => day) : [];
}

test('when we worked together: the first and the last line that has them beside work, in either alphabet', async () => {
  for (const question of ['When did I work with Felicia', 'how long did I work with felicia', 'Когда я работал с Фелицией', 'Сколько мы проработали вместе с Фелицией?']) assert.deepEqual(await days(russian, question), ['2016-02-08', '2017-06-27'], question);
  for (const question of ['Когда я работала с Шарлоттой', 'сколько мы проработали вместе с Шарлоттой', 'How long did I work with Charlotte?']) assert.deepEqual(await days(english, question), ['2015-03-02', '2016-12-16'], question);
  assert.deepEqual(await days(russian, 'сколько мы проработали вместе', 'Когда я работал с Фелицией'), ['2016-02-08', '2017-06-27'], 'whom the question before it named');
});

test('a line that names nobody asked about is never the closest, and with none nothing stands there', async () => {
  for (const question of ['When did I work with Bruno', 'when did i work with bruno', 'Когда я работал с Бруно', 'When did I work with Hannah', 'how long did I work with Lena']) assert.deepEqual(await days(russian, question), [], question);
  for (const question of ['Когда я работала с Мариной', 'When did I work with Hannah', 'What work did Bruno do']) assert.deepEqual(await days(english, question), [], question);
});

test('asked about their trouble: only lines that name them, the troubles first', async () => {
  for (const question of ['какая главная проблема Ингрид в прошлом', "what was Ingrid's main problem in the past"]) {
    const [first, second, ...more] = await days(russian, question);
    assert.deepEqual([first, second], ['2018-07-19', '2017-09-04'], question);
    assert.ok(!more.includes('2020-08-14'), question);
  }
});

test('a word of every day is nobody, though a short name or a case of one is spelled so', async () => {
  assert.equal(saysName('Или уйти сейчас, или ждать весны', 'Илья'), false);
  const ask = small({ people: ['Vera Holm'], diary: [
    ['2017-05-11', 'Поля засеяли, работа кончена.'], ['2018-04-08', 'Работа стоит, поля под водой.'], ['2020-02-03', 'Полина взяла меня к себе на работу в порт.'], ['2021-08-09', 'Провожали Полину, без неё работа не та.'],
  ] });
  for (const question of ['Сколько я проработал вместе с Полиной', 'how long did I work with Polina']) assert.deepEqual(await days(ask, question), ['2020-02-03', '2021-08-09'], question);
});

test('a question that names nobody keeps its lines', async () => {
  assert.ok((await days(russian, 'когда я работал до утра')).includes('2018-09-09'));
  assert.ok((await days(english, 'why was the atlas late')).length > 0);
});

test('of a long line the page shows the part that names them', async () => {
  const day = `Утром долго искал ключи и опоздал на автобус, потом работа, потом ещё работа до обеда и суп в столовой. ${'Дождь шёл весь день, крыша опять протекла, соседи стучали. '.repeat(3)}Фелиция спросила про эскизы, и мы работали над ними до вечера.`;
  const at = lifeOf({ ...RUSSIAN, diary: [['2016-01-11', day]] });
  const reply = await small({ ...RUSSIAN, diary: [['2016-01-11', day]] })('When did I work with Felicia');
  const shown = nearParts('When did I work with Felicia', reply, at, marksOf(at.mine));
  assert.ok(shown.kind === 'unknown' && /Фелиция/u.test(shown.rest[0].text) && shown.rest[0].text.length < day.length);
});
