// "Does Dad love me?", "When did I last tell Mom I love her?", "How often did I say sorry?": words counted in my chats, and what is
// said when nothing of theirs is here.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, irene, none, small } from './small.ts';

const AWAY = '? Dad’s messages aren’t here yet, or they’re under another name. Messages don’t say everything.';
const AWAY_RU = '? Сообщений от папы здесь пока нет, или они под другим именем. Сообщения говорят не всё.';

test('nobody reads "Nothing here says so" about their father: his messages aren’t here yet, and more can be added', async () => {
  await each(irene(), [
    ...['Does Dad love me?', 'does my dad love me', 'Is Dad proud of me?', 'Does dad miss me', 'Why doesn’t Dad love me?', 'What does Dad think of me?', 'Do I love Dad?', 'Has Dad ever said he loves me?', 'When did I last tell Dad I love him?'].map((q): [string, string] => [q, AWAY]),
    // asked as of someone gone: nothing is said to come
    ['Did my father ever love me?', '? Dad’s messages aren’t here, or they’re under another name. Messages don’t say everything.'],
    ...['Папа меня любит?', 'папа любит меня?', 'Любит ли меня папа?', 'Папа гордится мной?', 'Папа по мне скучает?', 'Папа говорил, что любит меня?'].map((q): [string, string] => [q, AWAY_RU]),
    ['Does Grandma love me?', /^\? Grandma’s messages aren’t here yet/], ['does my sister love me?', /^\? My sister’s messages aren’t here yet/], ['Do my kids love me?', /^\? My kids’ messages aren’t here yet/],
    ['Does Bob love me?', '? Bob’s messages aren’t here yet, and messages don’t say everything.'], ['does bob love me', '? Bob’s messages aren’t here yet, and messages don’t say everything.'],
    ['Does Mr Smith like me?', /^\? Mr Smith’s messages aren’t here yet/], ['Боб меня любит?', '? Сообщений от этого человека здесь пока нет, и сообщения говорят не всё.'], ['Сестра меня любит?', /^\? Сообщений от сестры здесь пока нет/],
    // the ones who are here answer as before, and of my parents the one who is
    ['Does Mom love me?', 'Mom wrote me “miss you” 30 times.'], ['Do my parents love me?', 'Mom wrote me “miss you” 30 times.'], ['Why doesn’t Mom love me?', 'Mom wrote me “miss you” 30 times.'],
    ['Does Sofia love me?', /^Not here in those words, and messages don’t say everything\. Sofia and I wrote 188 messages/],
    ['Does my husband love me?', '? I haven’t said who my husband is. I can say it on that person’s page.'], ['Does my best friend love me?', '? I haven’t said who my best friend is. I can say it on that person’s page.'],
  ]);
  const add = await irene()('Does Dad love me?');
  assert.equal(add.kind === 'unknown' && add.more, true, 'the way to add a chat stands under it');
  // a life with no chats at all: photos and a note
  await each(small({ notes: [['2024-05-01', 'Bought a bike']] }), [
    ['Does Dad love me?', '? Dad’s messages aren’t here yet, and messages don’t say everything.'], ['Does Leo love me?', '? Leo’s messages aren’t here yet, and messages don’t say everything.'],
    ['Мама меня любит?', '? Сообщений от мамы здесь пока нет, и сообщения говорят не всё.'], ['Do my parents love me?', '? My parents’ messages aren’t here yet, and messages don’t say everything.'],
  ]);
});

test('someone who has died, a thing, a place and nobody at all are not told about messages', async () => {
  await none(irene(), ['Does the cat love me?', 'does God love me?', 'Does she love me?', 'does work love me', 'Does Berlin love me?', 'Do I love coffee?', 'do i miss berlin', 'Does Dad love fishing?', 'Did Mom love Dad?', 'Did I say I love pizza?', 'Я люблю кофе?', 'папа любит рыбалку', 'Я говорила, что люблю кофе?', 'Does anyone love me?', 'Do people love me?', 'Скучаю ли я по морю?', 'Does Dad hate me?', 'Will Dad love me?'], /messages aren’t here|Сообщений/u);
  // Grandma has died, and nothing of hers is here: as before
  await none(irene({ 'person:Grandma:gone': 'yes' }), ['Did Grandma love me?', 'Бабушка меня любила?'], /aren’t here yet|пока нет/u);
  await none(small({ notes: [['2019-02-03', 'Dad died'], ['2024-05-01', 'Bought a bike']], replies: [['2024-05-02', 'Leo', 'hi', 'hello']] }), ['Did Dad love me?', 'Does Dad love me?'], /aren’t here yet/u);
  // a line that only has the word "love" in it is no answer
  await each(small({ notes: [['2024-05-01', 'Dad would love this bike']], people: ['Leo'] }), [['Does Dad love me?', AWAY]]);
});

test('"she" is the one the question names, and the words are counted with the first and the last day', async () => {
  await each(irene(), [
    ['When did I last tell Mom I love her?', /^Not here in those words, and messages don’t say everything\. Mom and I wrote 880 messages/], ['How often did I tell Mom that I love her?', /^Not here in those words/],
    ['Has Mom ever said she loves me?', 'Not here in those words, and messages don’t say everything. Mom wrote me “miss you” 30 times.'], ['did mom ever say she loves me', /^Not here in those words, .* “miss you” 30 times\.$/],
    ['Did Grandpa ever say he is proud of me?', /^Not here in those words, .* Grandpa and I wrote 983 messages/], ['Is Leo proud of me?', /^Not here in those words/],
    ['How often did Leo say he loves me?', 'Leo wrote me “love you” 16 times here, first on Apr 4, 2021 and last on May 12, 2026.'], ['Did Leo ever tell me he loves me?', /^Leo wrote me “love you” 16 times/], ['Did I ever tell Leo I love him?', /^I wrote Leo “love you” 16 times/],
    ['When did Leo last say I love you?', 'Leo last wrote me “love you” on May 12, 2026: “Love you”'], ['when was the last time i told grandpa i love him', 'I last wrote Grandpa “love you” on Nov 23, 2026: “Love you too, Grandpa”'],
    ['When did Grandpa first say he loves me?', 'Grandpa first wrote me “love you” here on Mar 18, 2020: “Love you too, sweetheart”'], ['Did Leo ever apologize?', /^Leo wrote me “sorry” 21 times here/],
    ['Мама говорила, что любит меня?', 'Такими словами здесь этого нет, но сообщения говорят не всё. Мама мне: «скучаю» 30 раз.'], ['Когда я последний раз говорила маме, что люблю её?', /^Такими словами здесь этого нет/],
    ['Как часто дедушка говорил, что любит меня?', 'Дедушка мне: «люблю» 83 раза, первый раз 18 марта 2020, последний 23 ноября 2026.'], ['Когда я последний раз писала Лео, что скучаю?', /^В моих сообщениях \(Leo\): «скучаю», последний раз 1 февраля 2025\./],
  ]);
  // "Does Leo love me?" and "How often did Leo say he loves me?" are one number
  await each(irene(), [['Does Leo love me?', /^Leo wrote me “love you” 16 times/], ['Does Grandpa love me?', 'Grandpa wrote me “love you” 83 times.'], ['How often did Grandpa write “love you”?', /^Grandpa wrote me “love you” 83 times here/]]);
  await none(irene(), ['Did Mom say she loves the flat?', 'Did I tell Leo I love coffee?', 'Я говорила Лео, что люблю кофе?', 'Мама говорила, что любит кофе?', 'Did Leo tell Mom he is sorry?', 'Did Leo say when he is coming?', 'When did I last write to Mom?', 'How often did I write to Leo?', 'When did Leo say he loves Berlin?', 'Did Leo write back?', 'Сколько раз Лео писал?', 'Когда Лео сказал, что приедет?', 'Did Mom say who she met?'], /“(?:love|miss|proud|sorry)|«(?:люблю|скучаю|прости)|in those words|Такими словами|Nothing here says who/u);
});

test('any words are counted over all my chats, with whom I wrote them to most', async () => {
  const ask = small({ replies: [
    ['2024-01-05', 'Leo', 'where are you?', 'On my way'], ['2024-02-05', 'Leo', 'late again', 'sorry, on my way'], ['2024-03-05', 'Anna', 'call me', 'Sorry!'], ['2024-04-05', 'Leo', 'are you ok?', 'so sorry, tired'],
    ['2024-05-05', 'Mom', 'good night', 'good night, love you'], ['2024-06-05', 'Leo', 'Sorry I forgot', 'it is fine'],
  ] });
  await each(ask, [
    ['How often did I say sorry?', 'I wrote “sorry” 3 times here, first on Feb 5, 2024 and last on Apr 5, 2024. Most often to Leo, 2 times.'], ['how many times did i apologize', /^I wrote “sorry” 3 times/], ['How often did I say sorry to Anna?', 'I wrote Anna “sorry” once here, on Mar 5, 2024.'],
    ['How often did I write \'on my way\'?', 'I wrote “On my way” 2 times here, 1 of them with nothing else, first on Jan 5, 2024 and last on Feb 5, 2024. Most often to Leo, 2 times.'], ['How often did I write "purple elephants"?', '? No message of mine here says “purple elephants”.'],
    ['How often did I say good night to Mom?', 'I wrote Mom “good night” once here, on May 5, 2024.'], ['Did I ever say sorry to Mom?', /^Not here in those words/], ['Did Leo ever say sorry?', 'Leo wrote me “sorry” once here, on Jun 5, 2024.'],
    ['Сколько раз я писала «люблю»?', 'В моих сообщениях: «люблю» 1 раз, 5 мая 2024.'], ['Как часто Лео писал «привет»?', '? Слов «привет» в сообщениях от Leo здесь нет.'], ['Did anyone ever say they are sorry?', /^People wrote me “sorry” once here/],
    ['How often did Bob write “hello”?', '? Bob’s messages aren’t here yet.'],
  ]);
  await each(irene(), [
    ['How often did Grandpa write Come visit soon?', /^Grandpa wrote me “Come visit soon” 92 times here, 91 of them with nothing else, first/], ['What does Grandpa write most?', /Then “Come visit soon”, 91 times\.$/], ['Как часто дедушка писал «приезжай»?', '? Слов «приезжай» в сообщениях от дедушки здесь нет.'],
    ['Has anyone ever told me they love me?', /^People wrote me “love you” 99 times here, .* Most often from Grandpa, 83 times\.$/], ['Кто меня любит больше всех?', /^«люблю» в сообщениях мне: дедушка \(83 раза\) и Leo \(16\)\.$/], ['Кто по мне скучает больше всего?', /^«скучаю» в сообщениях мне: Anna/],
  ]);
  await none(irene(), ['How often did I write in 2022?', 'How often did I write a diary?', 'How often did I text Anna?', 'How often did I tell people about my job?', 'How often did I write letters?', 'How often did Grandpa write letters?', 'How often did I send photos to Mom?'], /I wrote “|here says “|wrote me “/u);
});

test('what was said in a time I handle with care is counted, and neither its day nor its words are told', async () => {
  const ask = small({ mine: { 'care:2024-06': 'yes' }, replies: [['2024-01-05', 'Leo', 'love you', 'love you too'], ['2024-06-05', 'Leo', 'I love you, always', 'love you']] });
  await each(ask, [['How often did Leo say he loves me?', 'Leo wrote me “love you” 2 times here.'], ['When did Leo last say he loves me?', '? That is from a time I handle with care. It is in My story.']]);
  await none(ask, ['Did Leo ever say he loves me?', 'When did I last tell Leo I love him?'], /always|Jun/u);
});
