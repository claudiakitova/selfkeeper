// What stands over the closest lines (src/core/nearsaid.ts): that Ask isn't sure, and never that nothing here says so, for the line under it may
// say it. The people and the lines are made up.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import { closest, notFound, overLines, saidOver, saidWithout, unsure } from '../src/core/nearsaid.ts';
import { lifeOf, type Made } from './small.ts';

const OVER = { en: ['This line comes closest', 'These lines come closest'], ru: ['Эта строка ближе всего', 'Эти строки ближе всего'] };
/** What stands under "I'm not sure": the answer may be in them, or not. */
const THESE = { en: 'These lines come closest. The answer may not be in them', ru: 'Эти строки ближе всего. Ответа в них может не быть' };
const THIS = { en: 'This line comes closest. The answer may not be in it', ru: 'Эта строка ближе всего. Ответа в ней может не быть' };
/** Words of a no, in both languages. */
const A_NO = /(?<!\p{L})(?:nothing|not|no|don’t|isn’t|ничего|не|нет|нигде)(?!\p{L})/iu;

test('the words are true whether or not the line answers: they say no, and yes, to nothing', () => {
  for (const russian of [false, true]) for (const shown of [1, 2, 4]) {
    const words = closest(shown, russian);
    assert.ok(OVER[russian ? 'ru' : 'en'].includes(words), words);
    assert.ok(!A_NO.test(words) && !/[.?!\u2014]$/u.test(words), words);
  }
});

test('over them stands that Ask isn’t sure, and a screen reader says both', () => {
  assert.deepEqual([unsure('Nothing here says so.', 3, false), unsure('Здесь об этом ничего не сказано.', 1, true)], ['I’m not sure', 'Точно сказать не могу']);
  assert.equal(saidOver('Nothing here says so.', 1, false), `I’m not sure. ${THIS.en}.`);
  assert.equal(saidOver('Nothing here says who was with me in Bergen.', 3, false), `I’m not sure. ${THESE.en}.`);
  assert.equal(saidOver('Здесь об этом ничего не сказано.', 2, true), `Точно сказать не могу. ${THESE.ru}.`);
  // where the reason is told, or what the lines are, it is sure of what it says; and without lines nothing stands over them
  const day = 'Nothing here says so outright. These are the messages of that day.';
  assert.deepEqual([unsure(day, 3, false), saidOver(day, 3, false)], [null, 'These are the messages of that day.']);
  for (const [why, shown] of [['That hasn’t happened yet. Nothing here can tell.', 2], ['Nothing here says so.', 0]] as const) assert.deepEqual([unsure(why, shown, false), saidOver(why, shown, false)], [null, null]);
});

test('a reason that only says no gives way to them, whatever it is about', () => {
  for (const why of ['Nothing here says so.', 'Nothing here says so outright.', 'Nothing here says so about me.', 'Nothing here says who was with me in Bergen.', 'Nothing here says how old Hugo is.', 'Nothing here from Dec 25, 2025 says so.',
    'Nothing Hugo wrote to me says that.', 'Nothing Dr. Lind wrote to me says that.', 'Nothing I wrote to Priya says that.', 'Nothing Priya and I wrote says that.', 'Nothing here says that Vera passed away.'])
    assert.equal(overLines(why, 2, false), THESE.en, why);
  for (const why of ['Здесь об этом ничего не сказано.', 'Прямо об этом здесь не сказано.', 'Здесь нигде об этом не сказано.', 'О таком у меня здесь ничего не сказано.', 'За 25 декабря 2025 здесь об этом ничего нет.', 'В моих сообщениях этого нет.',
    'В сообщениях от Веры этого нет.', 'Hugo Lind: в сообщениях этого нет.', 'В нашей переписке этого нет (Вера).', 'Здесь не сказано, кто был со мной в Бергене.', 'Сколько лет Вере, здесь не сказано.', 'Возраст здесь не записан.'])
    assert.equal(overLines(why, 1, true), THIS.ru, why);
});

test('a reason that says more is told as it is', () => {
  for (const why of ['That hasn’t happened yet. Nothing here can tell.', 'That one is mine to decide. Nothing here answers it.', 'Nothing here says that Vera passed away. Our last message is from May 3, 2024.', 'I haven’t said what year I was born.',
    'Nothing here says my address since my last move.', 'Hugo’s messages aren’t here yet.', 'I can write this down.', 'No job is written down here in 2012.', 'This phone has nothing Hugo and I wrote.'])
    assert.equal(overLines(why, 2, false), null, why);
  for (const why of ['Этого ещё не было. Здесь этого не узнать.', 'Это могу решить только я. Здесь на это ответа нет.', 'Здесь нигде не сказано, что Веры больше нет. Последнее сообщение: 3 мая 2024.', 'Здесь не сказано, кто мой сын. Это можно указать на странице человека.',
    'Это можно записать.', 'Работы в 2012 году здесь не записано.', 'На 1 января 2027 пока ничего не записано.'])
    assert.equal(overLines(why, 2, true), null, why);
});

test('messages of one day are said to be that, and the first ones to be the first', () => {
  assert.equal(overLines('Nothing here says so outright. These are the messages of that day.', 3, false), 'These are the messages of that day');
  assert.equal(overLines('Прямо об этом здесь не сказано. Вот сообщения тех дней.', 3, true), 'Вот сообщения тех дней');
  assert.equal(overLines('Nothing here says how I met Hugo. Our first message here is from May 3, 2024.', 2, false), 'Our first message here is from May 3, 2024');
  assert.equal(overLines('О знакомстве здесь ничего не записано. Первое сообщение: 3 мая 2024.', 2, true), 'Первое сообщение: 3 мая 2024');
});

const NOT_FOUND = { title: 'I couldn’t find it here', line: 'Try other words: a name, a place or a year' };
const NOT_FOUND_RU = { title: 'Здесь этого не нашлось', line: 'Можно спросить другими словами: имя, место или год' };
test('where nothing is shown, it is said that the search found nothing, and never that nothing here says so', () => {
  for (const why of ['Nothing here says so.', 'Nothing here says so outright.', 'Nothing here says how old Hugo is.', 'Nothing here says how tall I am.', 'Nothing here says what medicine I take.', 'Nothing here says I have a car.', 'Nothing here from Dec 25, 2025 says so.', 'Nothing Hugo wrote to me says that.'])
    assert.deepEqual([overLines(why, 0, false), notFound(why, false)], [null, NOT_FOUND], why);
  for (const why of ['Здесь об этом ничего не сказано.', 'Прямо об этом здесь не сказано.', 'Рост здесь не записан.', 'Здесь не сказано, какие лекарства я принимаю.', 'В нашей переписке этого нет (Вера).']) assert.deepEqual([overLines(why, 0, true), notFound(why, true)], [null, NOT_FOUND_RU], why);
  assert.equal(saidWithout('Nothing here says so.', false), 'I couldn’t find it here. Try other words: a name, a place or a year.');
});

test('a reason that says more is told under the old heading', () => {
  for (const why of ['That hasn’t happened yet. Nothing here can tell.', 'That one is mine to decide. Nothing here answers it.', 'I haven’t said who my son is. I can say it on that person’s page.', 'The weather isn’t in my data.', 'Hugo’s messages aren’t here yet.', 'Nothing here says my address since my last move.'])
    assert.deepEqual([notFound(why, false), saidWithout(why, false)], [null, why], why);
  for (const why of ['Этого ещё не было, и здесь не сказано, что будет.', 'Погоды в моих данных нет.', 'Здесь не сказано, кто мой сын. Это можно указать на странице человека.']) assert.deepEqual([notFound(why, true), saidWithout(why, true)], [null, why], why);
});

test('a miss is no fact about a death or my health', () => {
  const day = 'I couldn’t find that day here';
  assert.deepEqual(notFound('Nothing here says that Vera passed away.', false, 'When did Vera pass away?'), { title: day, line: NOT_FOUND.line });
  assert.deepEqual(notFound('Nothing here says that Vera passed away. Our last message is from May 3, 2024.', false, 'what year did vera die'), { title: day, line: 'Our last message is from May 3, 2024' });
  // "Is Vera alive?" asks for no day
  assert.deepEqual(notFound('Nothing here says that Vera passed away. Our last message is from May 3, 2024.', false, 'Is Vera alive?'), { title: NOT_FOUND.title, line: 'Our last message is from May 3, 2024' });
  assert.deepEqual(notFound('Здесь нигде не сказано, что Веры больше нет. Последнее сообщение: 3 мая 2024.', true, 'когда умерла Вера'), { title: 'Здесь не нашлось, когда это было', line: 'Последнее сообщение: 3 мая 2024' });
  assert.deepEqual(notFound('Hugo Lind: о смерти здесь нигде не сказано.', true, 'Hugo жив?'), NOT_FOUND_RU);
  assert.deepEqual(notFound('Nothing here says I have an allergy.', false), { title: 'I couldn’t find an allergy here', line: 'That doesn’t mean I have none' });
  assert.deepEqual(notFound('Об аллергии здесь ничего не сказано.', true), { title: 'Здесь не нашлось ничего про аллергию', line: 'Это не значит, что её нет' });
  assert.deepEqual(notFound('My own lines tell of no surgery of mine.', false), { title: 'I couldn’t find a surgery here', line: 'That doesn’t mean I had none' });
  assert.deepEqual(notFound('В моих записях нет моей операции.', true), { title: 'Здесь не нашлось ничего про операцию', line: 'Это не значит, что её не было' });
});

test('who “she” is: that it isn’t clear, and to say the name', () => {
  assert.deepEqual(notFound('Nothing here says who “she” is. With a name there may be an answer.', false), { title: 'It isn’t clear who “she” is', line: 'Try it with the name' });
  assert.deepEqual(notFound('Nothing here says who “we” is. With a name there may be an answer, like “When did Hugo and I meet?”', false), { title: 'It isn’t clear who “we” are', line: 'Try it with the name, like “When did Hugo and I meet?”' });
  assert.deepEqual(notFound('Здесь не видно, кто «она». С именем ответ может найтись.', true), { title: 'Непонятно, о ком или о чём речь', line: 'Можно спросить с именем или названием' });
});

test('the sentences of the rules are the ones known here, asked of a small life', async () => {
  const ask = async (question: string) => { const { reply } = await firstAnswer(question, lifeOf(LIFE)); assert.equal(reply.kind, 'unknown', question); return notFound(reply.kind === 'unknown' ? reply.why : '', /\p{Script=Cyrillic}/u.test(question), question)?.title; };
  for (const [question, title] of [['When did Hugo die?', 'I couldn’t find that day here'], ['Is Hugo alive?', NOT_FOUND.title], ['когда умерла Вера?', 'Здесь не нашлось, когда это было'], ['Am I allergic to anything?', 'I couldn’t find an allergy here'], ['на что у меня аллергия?', 'Здесь не нашлось ничего про аллергию'],
    ['When did she arrive?', 'It isn’t clear who “she” is'], ['когда она приехала?', 'Непонятно, о ком или о чём речь'], ['How tall am I?', NOT_FOUND.title], ['did I have a surgery', 'I couldn’t find a surgery here']] as const) assert.equal(await ask(question), title, question);
});

test('no words of a no have a period after them, a long dash, or a form that shows who asks', () => {
  const all = [NOT_FOUND, NOT_FOUND_RU, ...['Nothing here says I have an allergy.', 'My own lines tell of no surgery of mine.', 'Nothing here says who “he” is. With a name there may be an answer.'].map((why) => notFound(why, false)), ...['Об аллергии здесь ничего не сказано.', 'В моих записях нет моей операции.'].map((why) => notFound(why, true))];
  for (const one of all) for (const words of [one?.title ?? '', one?.line ?? '']) assert.ok(words && !/[.\u2014]$|\u2014/u.test(words), words);
});

const LIFE: Made = {
  people: ['Hugo Lind', 'Priya Nair', 'Вера Холм'],
  notes: [['2023-06-10', 'Shoes for the garden are in the blue box'], ['2024-02-02', 'Ключи от сарая висят у печки']],
  replies: [['2024-05-04', 'Hugo Lind', 'did the piano fit through the door', 'no, the piano went back to the shop'], ['2024-08-19', 'Вера Холм', 'лодка ещё стоит у причала?', 'лодку забрал сосед, пусть плавает']],
  said: [['2025-03-03', 'Priya Nair', 'Priya Nair', 'the swimming class moved to Tuesday']],
};
test('asked of a small life, no line stands under a no', async () => {
  const at = lifeOf(LIFE);
  let shown = 0;
  for (const question of ['why did we give back the piano', 'who carried the piano', 'how much was the piano', 'why did I stop swimming', 'where are the shoes for the wedding', 'почему я отдал лодку', 'сколько стоила лодка', 'где ключи от машины']) {
    const { reply } = await firstAnswer(question, at);
    if (reply.kind !== 'unknown' || !reply.rest.length) continue;
    shown += 1;
    const over = overLines(reply.why, reply.rest.length, /\p{Script=Cyrillic}/u.test(question));
    assert.ok(over && !A_NO.test(over.split('. ')[0]), `${question}: ${over ?? reply.why}`);
    assert.ok(unsure(reply.why, reply.rest.length, false), `${question}: ${reply.why}`);
  }
  assert.ok(shown >= 4, `only ${shown} of them have lines without an answer`);
});

test('the page and its screen reader take the words from here', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const [card, page] = [read('../src/ui/ask/reply.tsx'), read('../src/app/(tabs)/(me,people,story)/ask.tsx')];
  for (const file of [card, page]) assert.match(file, /saidOver\(reply\.why, /u);
  for (const words of [/overLines\(reply\.why, /u, /unsure\(reply\.why, /u]) assert.match(card, words);
  for (const file of [card, page, read('../src/ui/ask/say.ts')]) assert.doesNotMatch(file, /comes? closest['.]|ближе всего['.]|I’m not sure|Точно сказать не могу/u);
});

test('all three lines are on the page at once', () => {
  const [card, best] = ['../src/ui/ask/reply.tsx', '../src/core/bestthree.ts'].map((path) => readFileSync(new URL(path, import.meta.url), 'utf8'));
  const [shown, left] = [/^const NEAR = (\d+);/mu.exec(card)?.[1], /^const MOST = (\d+);/mu.exec(best)?.[1]];
  assert.ok(left && shown === left, `${shown} of ${left}`);
});
