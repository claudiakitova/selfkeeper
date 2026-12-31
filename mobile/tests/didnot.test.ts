// "When did I buy a boat" told by "My sister bought a boat", "Thinking of buying a boat" or "Sold the boat": every rule that finds a line by its
// words can bring such a line, so the last look asks whether it is what I did (src/core/didnot.ts, whodid.ts). And "when did Omar hit me" was
// told by Omar's own "he hit me again".

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { say, small } from './small.ts';

const PEOPLE = ['Omar Reyes', 'Dana Cole'];
const asked = (question: string, ...notes: string[]) => small({ people: PEOPLE, notes: notes.map((text, i) => [`2026-0${i + 3}-03`, text]) })(question);
const none = async (question: string, texts: string[]) => {
  for (const text of texts) {
    const reply = await asked(question, text, 'Made soup');
    assert.equal(reply.kind, 'unknown', `${question}: ${say(reply)}`);
    assert.equal(reply.kind === 'unknown' && reply.rest.some((line) => line.text === text), true, `${text}: still among the closest`);
  }
};

test('what somebody else did is not what I did', async () => {
  await none('when did I buy a boat', ['My sister bought a boat', 'The neighbors just bought a boat', 'My boss bought a boat', 'Hugo bought a boat']);
  await none('did I sell the bike', ['My sister sold the bike', 'Omar sold the bike']);
  await none('when did I learn to swim', ['Mom learned to swim']);
  await none('когда я купила лодку', ['Гриша купил лодку', 'Начальник купил лодку', 'Дана купила лодку', 'Сестра купила лодку']);
  await none('я продала велосипед?', ['Соседи продали велосипед', 'Гриша продал велосипед']);
});

test('what I only thought of or dreamed is not done', async () => {
  await none('when did I buy a boat', ['Thinking of buying a boat', 'Dreamed that I bought a boat', 'If I bought a boat, Mom would laugh', 'Watched a movie where a man bought a boat', 'Can’t afford to buy a boat', 'Decided not to buy a boat', 'Almost bought a boat today']);
  await none('did I paint the kitchen', ['Thinking of painting the kitchen', 'I wish I had painted the kitchen', 'Dreamed that I painted the kitchen']);
  await none('когда я купила лодку', ['Хочу купить лодку', 'Думаю о покупке лодки', 'Приснилось, что я купила лодку', 'Не могу позволить себе купить лодку']);
  await none('когда я завела собаку', ['Так хочется завести собаку', 'Смотрела фильм, где героиня завела собаку']);
});

test('what was called off is no day I was there', async () => {
  await none('when was I last at the dentist', ['Dentist canceled']);
  await none('когда я была у стоматолога', ['Стоматолога отменили']);
  assert.match(say(await asked('did I go to the dentist', 'Dentist canceled')), /Dentist canceled/u);
});

test('nor is the other way round', async () => {
  await none('when did I buy a boat', ['Sold the boat']);
  await none('when did I start running', ['Stopped running, my knee hurts']);
  await none('когда я купила машину', ['Продала машину']);
  await none('когда я начала бегать', ['Бросила бегать']);
});

test('what was done to them is not what they did to me', async () => {
  const omar = (theirs: string, mine: string) => small({ replies: [['2026-05-05', 'Omar Reyes', theirs, mine]] });
  const omarRu = (theirs: string, mine: string) => small({ replies: [['2026-05-05', 'Омар Рейес', theirs, mine]] });
  for (const [ask, question, kind] of [
    [omar('he hit me again last night', 'where are you'), 'when did Omar hit me', 'unknown'],
    [omar('my boss paid me today', 'at last'), 'did Omar pay me', 'unknown'],
    [omar('I helped my sister', 'nice'), 'when did Omar help me', 'unknown'],
    [omarRu('он меня ударил вчера', 'ужас'), 'когда Омар меня ударил', 'unknown'],
    [omarRu('брат помог мне с диваном', 'супер'), 'когда Омар мне помог', 'unknown'],
    [omar('sorry I hit you', 'it’s fine'), 'when did Omar hit me', 'answer'],
    [omar('how is the sofa', 'you helped me, remember'), 'when did Omar help me', 'answer'],
    [omarRu('я тебе помог с диваном', 'спасибо'), 'когда Омар мне помог', 'answer'],
  ] as const) { const reply = await ask(question); assert.equal(reply.kind, kind, `${question}: ${say(reply)}`); }
});

test('what I did is told as before, and before a line that only thinks of it', async () => {
  for (const text of ['Bought a boat', 'I bought a boat!', 'Finally bought a boat', 'Omar and I bought a boat', 'We bought a boat, Mom laughed', 'Always wanted to buy a boat, finally did it', 'Sold the car and bought a boat', 'My sister came over, bought a boat with her']) {
    const reply = await asked('when did I buy a boat', text);
    assert.equal(reply.kind, 'answer', `${text}: ${say(reply)}`);
  }
  for (const text of ['Купила лодку', 'Я наконец купила лодку', 'Мы с Омаром купили лодку', 'Дана приехала, купила с ней лодку']) assert.equal((await asked('когда я купила лодку', text)).kind, 'answer', text);
  assert.match(say(await asked('did I buy a boat', 'Bought a boat, named her Luna', 'Thinking of buying a boat for Dad')), /named her Luna/u);
  // a plain no answers "did I", and Mom cut my hair, not her own
  assert.match(say(await asked('did I buy a boat', 'Decided not to buy a boat')), /Decided not/u);
  assert.match(say(await asked('when did I cut my hair', 'Mom cut my hair')), /Mom cut/u);
  assert.match(say(await asked('when did I want to buy a boat', 'I want to buy a boat')), /want to buy/u);
});
