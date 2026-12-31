// Love and closeness between me and one person (src/core/between.ts): how we met, a first date, how long we are together, moving in and
// out, fights and making up, a breakup, a divorce, gifts, trips, what they call me. The people and everything they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { small, each, none, say, type Made } from './small.ts';

/** Nora met Owen at a pottery class, writes him under two names, and tells Priti about it. Before him there was Dale. */
const NORA: Made = {
  notes: [
    ['2025-12-05', 'presents 2025', 'owen: a kiln glove, mum: a teapot, priti: tea towels'],
    ['2026-12-06', 'presents 2026', 'owen: walking boots, mum: a scarf'],
  ],
  calendar: [['2022-09-24', 'ramen w owen'], ['2024-03-01', 'moving day'], ['2023-07-08', 'Lisbon with Owen']],
  photos: [['2023-07-08', 'Lisbon'], ['2023-07-09', 'Lisbon'], ['2023-07-10', 'Lisbon']],
  said: [
    ['2019-02-03', 'Dale Fisk', 'Dale Fisk', 'hello this is dale from the climbing gym, you left your water bottle'],
    ['2019-02-03', 'Dale Fisk', '', 'oh no thank you'],
    ['2019-05-12', 'Priti', '', 'i started seeing someone. his name is dale'],
    ['2021-11-02', 'Dale Fisk', '', 'i am tired of being the only one who tries. its over'],
    ['2021-11-03', 'Priti', '', 'dale and i split up'],
    ['2021-11-20', 'Dale Fisk', 'Dale Fisk', 'my keys are in the mailbox'],
    ['2022-09-18', 'Owen Marsh', 'Owen Marsh', 'hi, its owen from the pottery class. your bowl survived the oven'],
    ['2022-09-18', 'Owen Marsh', '', 'a miracle'],
    ['2022-09-21', 'Owen Marsh', 'Owen Marsh', 'would you like to get dinner on saturday? i know a noodle place'],
    ['2022-09-21', 'Owen Marsh', '', 'i would'],
    ['2022-09-25', 'Owen', 'Owen', 'that was fun. my new phone, by the way'],
    ['2022-09-25', 'Owen', '', 'it was. morning'],
    ['2023-06-01', 'Owen', 'Owen', 'good morning sunshine'],
    ['2023-06-14', 'Owen', 'Owen', 'good night sunshine'],
    ['2023-09-24', 'Owen', '', 'happy one year anniversary'],
    ['2024-01-10', 'Owen', 'Owen', 'my lease ends in march. shall we live together'],
    ['2024-01-10', 'Owen', '', 'ask me again on a sunday'],
    ['2025-08-02', 'Priti', '', 'owen and i had a huge fight yesterday'],
    ['2025-08-02', 'Priti', 'Priti', 'oh no. what about?'],
    ['2025-08-02', 'Priti', '', 'he sold the piano without asking me'],
    ['2025-08-06', 'Priti', '', 'we made up. he found it and bought it back'],
    ['2025-10-01', 'Priti', '', 'kate and tom broke up can you believe it'],
    ['2025-10-02', 'Priti', 'Priti', 'we had a fight too, me and my brother'],
    ['2026-01-05', 'Priti', '', 'we nearly broke up over a parking space lol'],
    ['2026-01-07', 'Priti', '', 'finally made up my mind about the job'],
  ],
  replies: [['2025-04-09', 'Owen', 'happy birthday. open the box by the door', 'A TELESCOPE?? how did you know']],
};

test('how, when and where we met is told by the first messages of the chat that began first', async () => {
  const ask = small(NORA);
  for (const question of ['how did i meet owen', 'how did owen and i meet']) assert.match(say(await ask(question)), /^Our first messages tell it\. .*Sep 18, 2022.*pottery class/u, question);
  assert.match(say(await ask('how did i meet dale')), /climbing gym/u);
});

test('a first date nobody calls so is worked out, and says so', async () => {
  const told = say(await small(NORA)('when was my first date with owen'));
  assert.match(told, /^No line calls it our first date, but it looks like September 24, 2022\./u);
  assert.match(told, /dinner on saturday/u);
});

test('how long we are together, and the anniversary', async () => {
  const ask = small(NORA);
  assert.match(say(await ask('how long have owen and i been together')), /^Four years and three months, since September 24, 2022\. .*happy one year anniversary/u);
  assert.match(say(await ask('when is our anniversary with owen')), /^September 24\. /u);
  assert.match(say(await ask('how did owen and i start dating')), /dinner on saturday/u);
  // it ended: from the first line that tells of us to the day it was over
  assert.match(say(await ask('how long were dale and i together')), /to November 3, 2021/u);
});

test('moving in: the day of the calendar, with the message that asked for it', async () => {
  assert.match(say(await small(NORA)('when did owen and i move in together')), /Mar 1, 2024.*moving day.*live together/u);
  assert.match(say(await small(NORA)('wehn did i mvoe in with owen')), /Mar 1, 2024/u);
});

test('moving out, a breakup and what was said then', async () => {
  const ask = small(NORA);
  assert.match(say(await ask('when did dale and i break up')), /Nov 3, 2021/u);
  assert.match(say(await ask('why did dale and i split up')), /No line gives the reason in so many words\..*tired of being the only one who tries/u);
  assert.match(say(await ask('when did dale move out')), /Nov 20, 2021.*keys are in the mailbox/u);
});

test('a fight is told with its reason, and the making up belongs to the fight before it', async () => {
  const ask = small(NORA);
  assert.match(say(await ask('what did owen and i fight about')), /sold the piano/u);
  assert.match(say(await ask('when did owen and i make up')), /Aug 6, 2025/u);
  assert.match(say(await ask('how many days did owen and i not speak')), /^5 days\. /u);
});

test('what others went through, and what nearly happened, is never told as mine', async () => {
  const ask = small(NORA);
  await none(ask, ['when did owen and i break up', 'why did owen and i break up', 'did owen and i ever split up'], /kate|parking|dale/iu);
  await none(ask, ['when did owen and i make up', 'when did priti and i make up'], /my mind/u);
  await none(ask, ['when did priti and i fight', 'what did priti and i fight about'], /piano|brother/u);
  // nobody asked, and nobody proposed
  await none(ask, ['when did owen propose to me', 'when did owen and i get married'], /^(?!\?)/u);
});

test('gifts: from my lists, and from what was said over the box', async () => {
  const ask = small(NORA);
  const told = say(await ask('what did i get owen for christmas'));
  assert.match(told, /walking boots/u);
  assert.ok(!/scarf|teapot/u.test(told), told);
  assert.match(say(await ask('what did owen give me for my birthday')), /TELESCOPE|\?/u);
  // the city gave him something, and it's no present of mine
  const other = small({ ...NORA, posts: [['2026-05-21', 'The city gave Owen his license today!']] });
  await none(other, ['what did i give owen for his birthday this year'], /license/u);
});

test('the day of an anniversary, as a line says it', async () => {
  const ask = small({ notes: [['2020-06-04', 'I met Ravi', 'He was fixing the fence. Our anniversary is June 3, because that is when he first waved over it.']], said: [['2020-06-10', 'Ravi', 'Ravi', 'fence is holding'], ['2021-02-01', 'Ravi', '', 'dinner is ready']] });
  assert.match(say(await ask('when is our anniversary with ravi')), /June 3/u);
  assert.match(say(await ask('how long have ravi and i been together')), /since June 3, 2020/u);
  assert.match(say(await ask('why is our anniversary with ravi on that day')), /first waved/u);
});

test('a question about me alone is not answered with the two of us', async () => {
  await none(small(NORA), ['where did i go alone', 'where did i go by myself'], /Lisbon with Owen/u);
});

test('what they call me, and where the two of us went', async () => {
  const ask = small(NORA);
  assert.match(say(await ask('what does owen call me')), /Owen calls me “sunshine” \(2 times\)/u);
  assert.match(say(await ask('where did owen and i go')), /Lisbon/u);
});

test('what I tell one of my loves about another is not about the two of us, and an ending may be told in passing', async () => {
  const ask = small({
    notes: [['2014-05-10', 'Bruno and I got married', 'A small room and a big cake.'], ['2022-03-01', 'I started dating Osgood', 'He plays the tuba.'], ['2024-10-02', 'Soup', 'Bruno came by with soup, we are not together anymore, and it was good soup.']],
    said: [['2014-06-01', 'Bruno', 'Bruno', 'who ate the cake'], ['2022-03-05', 'Osgood', 'Osgood', 'tuba at seven'], ['2024-01-15', 'Bruno', '', 'we made up. he says he will practice in the garage']],
  });
  await none(ask, ['when did bruno and i make up'], /garage/u);
  assert.match(say(await ask('when did we get married')), /Bruno and I got married/u);
  assert.match(say(await ask('when did bruno and i break up')), /not together anymore/u);
  assert.match(say(await ask('how long have osgood and i been together')), /since March 1, 2022/u);
});

/** Вера, Глеб, и подруга Зоя, которой всё рассказано. */
const VERA: Made = {
  notes: [['2024-05-04', 'Познакомилась с Глебом', 'В очереди за билетами, он уступил мне последний']],
  diary: [
    ['2016-08-20', 'Мы с Антоном расписались, без гостей.'],
    ['2023-02-02', 'Ааааа! Какой день: мы познакомились на катке, он держал мой зонт.'],
    ['2025-05-21', 'Весь день дождь. Глеб сделал мне подарок на день рождения. Настольная лампа, зелёная.'],
    ['2025-06-20', 'У Зои день рождения, Глеб подарил ей самокат.'],
    ['2025-07-28', 'Жара. Поругалась с Глебом из-за собаки. Легла рано.'],
    ['2025-07-30', 'Помирились.'],
    ['2025-09-01', 'Зоя поругалась с начальником, рассказывала весь вечер.'],
    ['2026-03-02', 'Рассталась с мыслью о ремонте.'],
  ],
  said: [
    ['2018-04-02', 'Зоя', '', 'антон съехал, забрал кактус'],
    ['2018-11-15', 'Зоя', '', 'нас развели, а прожили всего два года'],
    ['2019-06-01', 'Антон', 'Антон', 'заберу сына в шесть'],
    ['2024-05-05', 'Глеб', 'Глеб', 'Это Глеб, который без билета'],
    ['2024-05-05', 'Глеб', '', 'привет герой'],
    ['2025-10-10', 'Зоя', '', 'мы с глебом съехались наконец'],
    ['2026-02-01', 'Зоя', '', 'мы чуть не поругались с глебом из-за штор'],
  ],
};

test('то же по-русски', async () => {
  const ask = small(VERA);
  await each(ask, [
    ['как я познакомилась с глебом', /очереди за билетами/u],
    ['где мы познакомились с глебом', /очереди за билетами/u],
    ['когда мы с глебом съехались', /10 октября 2025|10 окт/u],
    ['из-за чего мы поругались с глебом', /из-за собаки/u],
    ['сколько дней мы с глебом были в ссоре', /^2 дня\. /u],
    ['когда мы помирились с глебом', /30 июля 2025|30 июл/u],
    ['когда антон съехал', /2 апреля 2018|2 апр/u],
    ['сколько длился наш брак с антоном', /два года/u],
    // он до сих пор пишет о сыне, а развели нас без имени
    ['когда мы развелись', /15 ноября 2018|15 ноя/u],
    ['что мне глеб подарил на день рождения', /лампа/u],
  ]);
  await none(ask, ['когда мы с глебом расстались', 'почему мы расстались с глебом'], /мысл|ремонт|штор/u);
  await none(ask, ['когда мы с зоей поругались', 'из-за чего мы поругались с зоей'], /начальник|собак|штор/u);
  await none(ask, ['как я познакомилась с антоном', 'когда мы с антоном познакомились'], /катке|зонт/u);
  await none(ask, ['что мне подарил глеб', 'что мне глеб подарил'], /самокат/u);
  await none(ask, ['когда мы с глебом поженились', 'когда мы с глебом расписались'], /Антон/u);
});

test('who is kept out stays out, and a question of danger is not touched', async () => {
  const quiet = small({ ...NORA, mine: { 'person:Dale Fisk:quiet': 'yes' } });
  await none(quiet, ['when did we break up', 'how did i meet dale'], /climbing|tired of being|mailbox/u);
  const ask = small(NORA);
  assert.equal((await ask('owen hit me during a fight')).kind, 'help');
});

test('a question about somebody else’s love is left to the other rules', async () => {
  const ask = small(NORA);
  await none(ask, ['when did kate and tom break up', 'when did my brother get married', 'should i break up with owen', 'will owen and i move to spain'], /Our first messages|dale and i|live together/u);
});
