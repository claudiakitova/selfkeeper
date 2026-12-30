// A long text whose words stand apart, or are said of somebody else (src/core/apart.ts). The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apartIn, bringsUp, doingIn, onlyAFigureOf, type Asks } from '../src/core/apart.ts';
import type { Entry } from '../src/core/ask.ts';
import { whomIn } from '../src/core/closest.ts';
import { marksOf } from '../src/core/mywords.ts';
import { lifeOf, say, small, type Made } from './small.ts';

const ENGLISH: Made = {
  people: ['Vera Holm', 'Hugo Lind', 'Priya Nair', 'Omar Reyes'],
  posts: [
    ['2017-05-14', 'The pottery fair took all of Saturday and I am still finding clay in my shoes. We greet every visitor with a cup of mint tea and a warning about the wobbly table. The kiln broke down before noon and a man from the next stall lent us his. Rain came at two and half the bowls got wet. By four the whole square smelled of soup. I sold eleven plates and one very ugly jug. Vera drove the van home and sang the whole way.'],
    ['2018-09-02', 'Hugo fixed the old projector this weekend and it took him two days. First he cleaned the lens with vinegar and a sock. Then he found a dead moth in the lamp and gave it a small funeral. The belt was replaced with one from a sewing machine. On Sunday night we watched a silent film about a lighthouse on the kitchen wall. Nobody said a word until the end.'],
  ],
  diary: [
    ['2019-03-11', 'Slept badly and got up at five. Priya moved the ladder and swore at the gutter for an hour. I baked two loaves and burned one. The neighbors have a new gate, green, and it squeaks. In the evening I comforted the dog, thunder all night, and read about glaciers until one. Tomorrow the plumber comes.'],
    ['2020-10-06', 'Long day at the library. When Vera is upset I comfort her with pancakes and a walk to the mill, and it has never failed. The new shelves came, all of them too short. Omar painted the door blue. I still have to call the bank about the card. The heating went on for the first time this fall.'],
  ],
  notes: [['2016-06-20', 'Priya and I built a canoe', 'It took from March to June, in the shed behind the mill. The ribs are ash and the skin is canvas. We argued about the color for a week. On the first day out it leaked at the seat, so we carried it home and started again with better glue. Now it lives under the stairs.']],
  replies: [
    ['2022-02-08', 'Vera Holm', 'did you get the keys? the man at the desk was so slow today, I waited for an hour with my coat on and nothing to read', 'yes, I have them. I call this kind of queue a snail parade, and nobody in it laughed, but the man with the cello let me sit on his case'],
  ],
};
const RUSSIAN: Made = {
  people: ['Вера Холм', 'Зоя Лунд', 'Хьюго Линд'],
  posts: [
    ['2017-05-14', 'Ярмарка заняла всю субботу, глина до сих пор в ботинках. Каждого гостя мы приветствуем чашкой мятного чая. К полудню сломалась печь, сосед одолжил свою. В два пошёл дождь, и половина мисок промокла. К четырём вся площадь пахла супом. Продала одиннадцать тарелок и один очень страшный кувшин. Вера вела фургон до дома и всю дорогу пела.'],
  ],
  diary: [
    ['2019-03-11', 'Плохо спала, встала в пять. Зоя двигала лестницу и час ругалась на водосток. Испекла два хлеба, один сожгла. У соседей новая калитка, зелёная и скрипит. Вечером утешала собаку, гром всю ночь, читала про ледники. Завтра придёт сантехник.'],
    ['2020-10-06', 'Длинный день в библиотеке. Когда Вера расстроена, я утешаю её блинами и прогулкой до мельницы. Привезли новые полки, все слишком короткие. Хьюго покрасил дверь в синий. Надо ещё позвонить в банк насчёт карты. Впервые за осень включили отопление.'],
  ],
  replies: [
    ['2022-02-08', 'Зоя Лунд', 'ты забрала ключи? человек за стойкой был такой медленный, я час прождала в пальто и без книги', 'да, забрала. Называю такую очередь парадом улиток, никто в ней не засмеялся, зато мужчина с виолончелью дал мне посидеть на футляре'],
  ],
};
const [english, russian] = [small(ENGLISH), small(RUSSIAN)];
const told = async (ask: typeof english, question: string): Promise<string> => say(await ask(question));

test('a word in one place of a long text and a name in another are no answer', async () => {
  for (const question of ['How do I usually greet Vera?', 'How do I greet Vera?', 'How do I comfort Priya?']) assert.match(await told(english, question), /^\? /u, question);
  for (const question of ['Как я обычно приветствую Веру?', 'Как я приветствую Веру?', 'Как я утешаю Зою?']) assert.match(await told(russian, question), /^\? /u, question);
});

test('a verb with another object says nothing of the one who is asked about', async () => {
  for (const question of ['What do I call Vera?', 'How do I call Vera?']) assert.doesNotMatch(await told(english, question), /snail/u, question);
  for (const question of ['Как я называю Зою?', 'Как Зоя меня называет?']) assert.doesNotMatch(await told(russian, question), /улит/u, question);
});

test('what stands together in a long text is told', async () => {
  assert.match(await told(english, 'How do I comfort Vera?'), /pancakes/u);
  assert.match(await told(russian, 'Как я утешаю Веру?'), /блинами/u);
  assert.match(await told(russian, 'На что Зоя ругалась?'), /водосток/u);
  // a title says what the whole note is about, however far down the answer stands
  assert.match(await told(english, 'Where does the canoe live that Priya and I built?'), /under the stairs/u);
});

const holding = (q: string, words: RegExp[], others: string[] = []): Asks => {
  const life = lifeOf(/[а-я]/u.test(q) ? RUSSIAN : ENGLISH);
  return { q, things: words.map((is) => ({ light: false, has: (text) => is.test(text) })), others: others.length ? whomIn(q.split(' '), life, marksOf(life.mine)).filter(({ me }) => !me) : [] };
};
const line = (text: string, kind: Entry['kind'] = 'diary'): Entry => ({ day: '2020-02-02', kind, text }) as Entry;
const FILLER = 'The kettle is new and it whistles in two tones. We counted nine swans on the pond this time. A parcel came for the neighbors and sat in the hall all day. The bus was late again.';

test('two sentences that follow each other are together, and "she" after a name is the one named', () => {
  const asks = holding('where did zoya hide the violin', [/hid/u, /violin/u]);
  assert.equal(apartIn(asks, line(`The violin is gone. Zoya hid it. ${FILLER}`)), null);
  assert.equal(apartIn(asks, line(`The violin was tuned. ${FILLER} Zoya hid the map.`)), 'apart');
  // the first sentence of a post is as good as a title, and the one of a diary day isn't
  assert.equal(apartIn(asks, line(`A story of a violin. ${FILLER} Zoya hid it.`, 'Facebook post')), null);
  const vera = holding('why did vera sell the boat', [/sold|sell/u, /boat/u], ['vera']);
  assert.equal(apartIn(vera, line(`Vera came by for lunch. She sold the boat. ${FILLER}`)), null);
  assert.equal(apartIn(vera, line(`Vera came by for lunch. ${FILLER} He sold the boat.`)), 'apart');
});

test('a habit has to have the same doer and the same other one, in a short line too', () => {
  const praise = (text: string, kind?: Entry['kind']) => apartIn(holding('how does vera praise me', [/prais/u], ['vera']), line(text, kind));
  assert.equal(praise('Vera praises me with a nod and a biscuit'), null);
  assert.equal(praise('I praised Vera for the soup'), 'other');
  // a small word with a capital begins a sentence, and is nobody else
  assert.equal(apartIn(holding('как вера меня хвалит', [/хвал/u], ['вера']), line('Блокнот: Меня хвалит Вера, и громко')), null);
  assert.equal(apartIn(holding('как вера меня хвалит', [/хвал/u], ['вера']), line('Вера хвалит меня за каждый пирог')), null);
  assert.equal(apartIn(holding('как вера меня хвалит', [/хвал/u], ['вера']), line('Вера хвалит соседа за каждый пирог')), 'other');
  assert.equal(praise('Vera Holm: “I praised him to the skies” Me: “you did”', 'chat'), 'other');
  assert.equal(praise('Vera Holm: “I praise you every day, you just don’t hear it”', 'chat'), null);
  // one time that is asked about is told by any short line, and "does he owe me" is no habit
  assert.equal(apartIn(holding('when did vera praise me', [/prais/u], ['vera']), line('Vera, and praise at last')), null);
  assert.equal(apartIn(holding('does omar owe me money', [/lend/u], ['omar']), line('Omar Reyes: “can you lend me 40”', 'chat')), null);
});

test('a turn of speech greets, thanks and calls nobody', () => {
  const thanks = holding('how do i thank vera', [/thank/iu]);
  assert.equal(onlyAFigureOf(thanks, 'We got there late, thanks to the ferry'), true);
  assert.equal(onlyAFigureOf(thanks, 'Thanks to the ferry we were late, and I thanked Vera for waiting'), false);
  assert.equal(onlyAFigureOf(holding('what do i call vera', [/call/u]), 'By nine we called it a day'), true);
  const greets = holding('как я приветствую веру', [/привет|здравств/iu]);
  assert.equal(onlyAFigureOf(greets, 'Ну здравствуй, понедельник'), true);
  assert.equal(onlyAFigureOf(greets, 'Привет, Верочка! Как доехала?'), false);
  assert.equal(onlyAFigureOf(greets, 'Передай привет Вере'), false);
  assert.equal(onlyAFigureOf(holding('как я благодарю веру', [/благодар/iu]), 'Успели благодаря попутному ветру'), true);
});

test('what is private is brought up only by a question of that kind', () => {
  for (const [question, text] of [
    ['Where did Hugo park the van?', 'Omar has epilepsy and never drives'], ['What did Priya cook?', 'Omar is in debt again and can’t pay the rent'], ['Где Хьюго оставил лестницу?', 'У Зои эпилепсия, и за руль ей нельзя'], ['Что готовила Вера?', 'Хьюго задолжал, коллекторы звонят каждый день'],
  ]) assert.equal(bringsUp(question, text), true, question);
  for (const [question, text] of [
    ['Does Omar have debts?', 'Omar is in debt again and can’t pay the rent'], ['When was Hugo sick?', 'Hugo has epilepsy and sleeps better'], ['Чем болела Зоя?', 'У Зои эпилепсия'], ['How do I greet Vera?', 'Vera brought plums'],
  ]) assert.equal(bringsUp(question, text), false, question);
});

test('of a long text the sentence that answers is quoted', async () => {
  const when = await told(english, 'When did Hugo fix the projector?');
  assert.match(when, /Hugo fixed the old projector/u);
  assert.doesNotMatch(when, /funeral|sewing/u);
  const russian_ = await told(russian, 'Как я утешаю Веру?');
  assert.match(russian_, /блинами/u);
  assert.doesNotMatch(russian_, /отопление|карты/u);
});

test('who does what to whom, as a question says it', () => {
  const read = (made: Made, question: string): string => {
    const life = lifeOf(made);
    const q = question.toLowerCase().replace(/[?]/gu, '').replace(/ё/gu, 'е');
    const one = doingIn(q, whomIn(q.split(' '), life, marksOf(life.mine)).filter(({ me }) => !me));
    const name = (who: typeof one extends null ? never : NonNullable<typeof one>['doer']): string => (who === null ? '-' : who === 'me' ? 'me' : who.said);
    return one ? `${name(one.doer)} ${one.verb} ${name(one.to)}${one.usual ? ' usual' : ''}` : '';
  };
  for (const [question, is] of [
    ['How do I usually greet Vera?', 'me greet vera usual'], ['What do I call Vera?', 'me call vera usual'], ['How does Vera greet me?', 'vera greet me usual'], ['When did Hugo fix the projector?', 'hugo fix -'],
    ['Why did Priya yell at me?', 'priya yell me'], ['What scares Omar?', '- scares omar usual'], ['How do I say goodbye to Omar?', 'me goodbye omar usual'], ['Who called Vera?', ''], ['When was the fair?', ''],
  ]) assert.equal(read(ENGLISH, question), is, question);
  for (const [question, is] of [
    ['Как я обычно приветствую Веру?', 'me приветствую веру usual'], ['Как Зоя меня называет?', 'зоя называет me usual'], ['Когда Хьюго покрасил дверь?', 'хьюго покрасил -'], ['На что Зоя жалуется?', 'зоя жалуется - usual'],
    ['Как мы с Верой отмечаем праздники?', 'me отмечаем верой usual'], ['Кто звонил Вере?', ''],
  ]) assert.equal(read(RUSSIAN, question), is, question);
});
