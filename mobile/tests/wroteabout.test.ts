// "What did I ask the AI about bread?" is told by the titles of those chats, and "What did I write about the canoe first?" by the
// first of my own lines with that word. In English and Russian.

import { test } from 'node:test';

import { each, irene, none, small } from './small.ts';

test('what I asked the AI about something', async () => {
  const two = 'Two AI chats: “Bread for a picnic” on Aug 8, 2024 and “Why bread sinks in the middle” on Jun 9, 2023.';
  await each(irene(), [
    ['What did I ask the AI about bread?', two],
    ['what did i ask chatgpt about bread', two],
    ['Did I ask the AI about bread?', two],
    ['How many times did I ask the AI about bread?', two],
    ['my AI chats about bread', two],
    ['When did I first ask the AI about bread?', 'The first one was “Why bread sinks in the middle” on Jun 9, 2023.'],
    ['What did I ask the AI about bread in 2023?', 'One AI chat: “Why bread sinks in the middle” on Jun 9, 2023.'],
    ['Did I ever ask ChatGPT about golf?', '? No AI chat of mine has these words in its title.'],
    ['What did I ask the AI?', /^My latest AI chats: /u],
    ['What did I ask the AI in May 2024?', /^My latest AI chats in May 2024: “Rewrite my portfolio intro” on May 20, 2024/u],
    ['Что я спрашивала у ИИ?', /^Мои последние чаты с ИИ: /u],
    ['Что я спрашивала у ИИ про bread?', '2 чата с ИИ: «Bread for a picnic», 8 августа 2024; «Why bread sinks in the middle», 9 июня 2023.'],
    ['что я спрашивала у чатгпт про хлеб', '? Таких слов в названиях моих чатов с ИИ здесь нет.'],
  ]);
});

test('a hard title isn’t read out, and neither is one from a time in care', async () => {
  const asked: [string, string][] = [['2024-02-03', 'Zither tuning'], ['2024-03-03', 'Symptoms of depression and a zither'], ['2024-04-03', 'Zither for beginners']];
  await none(small({ asked }), ['What did I ask the AI about a zither?', 'What did I ask the AI?', 'What did I ask the AI about depression?', 'Что я спрашивала у ИИ?'], /depress/iu);
  await none(small({ asked, mine: { 'care:2024-04': 'yes' } }), ['What did I ask the AI about a zither?', 'What did I ask the AI?'], /beginners/u);
  await each(small({}), [['What did I ask the AI about bread?', '? My AI chats aren’t here yet.'], ['Что я спрашивала у ИИ про хлеб?', '? Моих чатов с ИИ здесь пока нет.']]);
});

test('what I asked people is not what I asked the AI', async () => {
  await none(irene(), ['What did I ask Leo about bread?', 'What did Anna ask me about bread?', 'What did I ask Anna?', 'What did I say about the AI?', 'How many AI chats did I start in 2023?', 'Что я спрашивала у Анны про хлеб?', 'Что я спрашивала у мамы?', 'Who asked me about bread?'], /^(?:Two|My latest|One|\d+) AI chats?\b|чат\p{L}* с ИИ:/u);
  // Claude is a person here
  await none(small({ asked: [['2024-02-03', 'Bread']], replies: [['2024-02-04', 'Claude Weber', 'Is there bread?', 'yes']] }), ['What did I ask Claude about bread?'], /AI chat/u);
});

test('the first and the last thing I wrote about something', async () => {
  const [first, last] = [/^My first post or note about it is from Jul 21, 2019\. “The canoe went down the river without Anna and me today/u, /^My latest post or note about it is from Mar 8, 2026\. “Heard the canoe story/u];
  await each(irene(), [
    ['What did I write about the canoe first?', first],
    ['What did I first write about the canoe?', first],
    ['When did I first write about the canoe?', first],
    ['When did I write about the canoe for the first time?', first],
    ['What was the first thing I wrote about the canoe?', first],
    ['my first post about the canoe', first],
    ['What did I write about the canoe last?', last],
    ['my last post about the canoe', last],
    ['Что я впервые написала про canoe?', /^Первая моя запись об этом: 21 июля 2019\. «The canoe went down/u],
    ['Мой первый пост про canoe', /^Первая моя запись об этом: 21 июля 2019/u],
    ['Когда я последний раз писала про canoe?', /^Последняя моя запись об этом: 8 марта 2026/u],
  ]);
  const ask = small({ posts: [['2024-01-02', 'Bought a zither'], ['2025-02-03', 'The zither is out of tune']], diary: [['2023-12-24', 'Somebody played a zither on the train']], replies: [['2023-01-01', 'Nina', 'What is that?', 'a zither']] });
  await each(ask, [['What did I first write about the zither?', /Dec 24, 2023\. “Somebody played a zither on the train\.”/u]]);
  await each(small({ posts: [['2024-01-02', 'Bought a zither'], ['2025-02-03', 'The zither is out of tune']], mine: { 'care:2024-01': 'yes' } }), [['What did I first write about the zither?', /Feb 3, 2025/u]]);
});

test('without first or last, about somebody, or about nothing of mine it is another question', async () => {
  await none(irene(), ['What did I write about the canoe?', 'What did I first write about Leo?', 'What did I first write to Anna?', 'What did Anna write about the canoe first?', 'What did I write about golf first?', 'What did I read about the canoe first?', 'Что я писала про canoe?', 'Что Анна впервые написала про canoe?', 'What did I first do in Lisbon?'], /post or note about it|моя запись об этом/u);
});
