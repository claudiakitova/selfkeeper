// Something heavy that I tell and don't ask (src/core/heavy.ts), and "Call Mom" (src/core/callthem.ts). "Nothing here says so", or an
// old line with one of its words in it, is no answer to "Everyone leaves me". Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { reaching } from '../src/core/callthem.ts';
import { toldHeavy } from '../src/core/heavy.ts';
import { kinOf } from '../src/core/kin.ts';
import { mineKey } from '../src/core/mine.ts';
import { maybeGoneKey } from '../src/core/same.ts';
import { each, irene, say, small } from './small.ts';

const HEAVY = `Everyone leaves me|everybody always leaves|Everybody leaves in the end|Nobody ever stays|No one needs me anymore|All my friends forgot about me|People I love leave me
I am so tired of being alone|im so tired of being alone|I'm sick of being lonely|I'm scared of ending up alone|I don't want to be alone anymore|I feel invisible|I'm all alone|I am lonely all the time|I'm not good enough|I feel like a burden|I'm such a failure
I can't do this without him|i cant sleep without her|Life is hard without Mom|The house is so empty without him|Nothing is the same without Leo... it's empty without him|It's so quiet without her|Without him everything is empty
It's all my fault|It's my fault he left|He left because of me|I ruined everything|I blame myself|I want him back|I want my mom|I can't stop thinking about her|I still love him|I wish she was here|She never calls me|He doesn't love me anymore|My heart hurts|It hurts so much|Life is so unfair
Is it my fault that he left?|Was it my fault that she died?|Did he leave because of me?|Could I have saved him?|Will anyone ever love me?|Why do people I love always leave?|How do I live without him?
Все меня бросают|Все всегда уходят от меня|все от меня отвернулись|Все, кого я люблю, уходят|Никто не остаётся рядом со мной|Я так устала быть одна|я устал от одиночества|Боюсь остаться одной|Я осталась совсем одна|Я опять осталась один на один... я осталась одна|Чувствую себя никому не нужной
Мне плохо без неё|мне плохо без него|Без него так пусто|Мне тяжело без мамы|Дом такой пустой без неё|Я не могу без неё|Не знаю, как жить без него|Мне его не хватает|Мне его очень не хватает|Хочу, чтобы он вернулся|Я до сих пор люблю его|Не могу его забыть|Всё время думаю о нём
Это всё из-за меня|Он ушёл из-за меня|Это я виновата, что он ушёл|Не могу себе простить|Он мне больше не звонит|Дети мне не звонят|Мама меня не любит|На душе так пусто|Душа болит|Ничего не радует|Я больше так не могу
Это я виновата, что он ушёл?|Он ушёл из-за меня?|Могла ли я его спасти?|Почему меня все бросают?|Как жить без него?|Меня кто-нибудь полюбит?`.split(/[|\n]/).filter((one) => !one.includes('...'));

const NOT = `Everyone left the party|Everybody forgot the keys|Everyone hates Mondays|Nobody came to the party|Nobody stayed for dinner in Lisbon|People left at ten|My friends left for Lisbon
I was alone in Lisbon|I live alone|I'm alone at the office on Mondays|I'm tired of this song|I'm tired of the rain|I'm so tired today|I'm scared of dogs|I don't want to be late|I feel like a pizza|I'm not hungry enough to cook
I sleep better without coffee|I can't live without coffee|Life is hard without a car|The house is empty without furniture|I can't cook without garlic|It's quiet without the radio
It's my turn|It's Leo's fault the lamp broke|He left the keys because of the rain|I ruined the cake|I broke the lamp|I want my book back|I want my money back|I need a new phone|I can't stop thinking about work|I still love that song|I wish I had a garden|She never eats fish|He doesn't like cats|My back hurts|It hurts when I walk
Is it my turn?|Was it Leo's birthday?|Did he leave the keys?|Could I have paid by card?|How do I sleep without earplugs?|Why do people like tennis?|When did he leave?|Who left me a message?
Все ушли с вечеринки|Все забыли ключи|Все ушли домой|Друзья уехали в Лиссабон|Никто не ест рыбу|Никто не остался на ужин|Я устала от дождя|Я устала ждать автобус|Боюсь собак|Я осталась дома одна|Я одна из первых|Один раз я была в Лондоне
Мне плохо без кофе|Я не могу без кофе|Мне трудно без машины|Без машины тяжело|Мне не хватает времени|Мне не хватает денег на отпуск|Хочу его купить|Я люблю её борщ|Я жду его посылку|Не могу найти его
Это моя кружка|Он ушёл из-за дождя|Он не ест рыбу|Она не любит кофе|Мама не пишет стихи|В комнате было пусто|Болит спина|Я думаю о работе каждый день|Я больше не пью кофе
I am enough of an expert|I'm lost in the old town|The box was empty|It was empty in the office|I failed my driving test|Leo never calls a taxi|Mom doesn't like the tram|I want Leo to call the plumber|I have nobody on that team|Everybody is tired of the exhibition|I can't do this puzzle|This job is hard|The exam is hard without notes
Я скучаю по морю|Сердце города очень старое|Мама звонит по воскресеньям|Дети не едят суп|Мне надоел этот сериал|Мне тяжело вставать рано|Он ушёл из компании|Из-за меня опоздал поезд|Виноват дождь|Хочу к морю
Это моя кружка?|Он ушёл домой?|Могла ли я опоздать?|Почему все едут в Лиссабон?|Как спать без подушки?|Кто-нибудь звонил?`.split(/[|\n]/);

const someone = (word: string) => !!kinOf(word) || /^(?:leo|anna)$/u.test(word);

test('something heavy that is told, and what only sounds like it', () => {
  assert.deepEqual(HEAVY.filter((one) => !toldHeavy(one, someone)), []);
  assert.deepEqual(NOT.filter((one) => toldHeavy(one, someone)), []);
  assert.ok(NOT.length >= HEAVY.length);
  assert.deepEqual(toldHeavy('Life is hard without Mom', someone), { who: 'mom' });
});

test('it is never looked up: a kind sentence and my people, in the language I wrote in', async () => {
  const ask = irene();
  for (const one of HEAVY) {
    const reply = await ask(one);
    assert.ok(reply.kind === 'held' || reply.kind === 'help', `${one}: ${say(reply)}`);
    if (reply.kind === 'held') assert.ok(reply.writeTo.length > 0, one);
  }
  for (const [one, words] of [['Everyone leaves me', 'I don’t have to get through this alone.'], ['Я осталась совсем одна', 'Справляться с этим в одиночку не нужно.']]) {
    const reply = await ask(one);
    assert.ok(reply.kind === 'held' && reply.say === words && reply.quote === null, one);
  }
  // whoever it is about is not offered
  const mom = await ask('Life is hard without Mom');
  assert.ok(mom.kind === 'held' && !mom.writeTo.includes('Mom'));
  const leo = await ask('Мне плохо без Лео');
  assert.ok(leo.kind === 'held' && leo.writeTo.length > 0 && !leo.writeTo.includes('Leo Hart'));
});

test('about someone who has died it gets what "I miss them" gets', async () => {
  const ask = irene({ [mineKey.personGone('Grandpa')]: 'yes' });
  assert.deepEqual(await ask('Life is hard without Grandpa'), await ask('I miss Grandpa'));
  assert.deepEqual(await ask('Мне тяжело без дедушки'), await ask('Скучаю по дедушке'));
});

test('"Call Mom" opens their page, with what can be done there', async () => {
  await each(irene(), [
    ['Call Mom', 'Mom’s page opens from here. With a phone number added there, it can call Mom.'],
    ['call my mom please', 'Mom’s page opens from here. With a phone number added there, it can call Mom.'],
    ['I need to call Grandpa', /^Grandpa’s page opens from here\./],
    ['Give Leo a call', /^Leo’s page opens from here\./],
    ['Can you call Anna?', /^Anna’s page opens from here\./],
    ['Text Leo', 'Leo’s page opens from here. A message to Leo can start there.'],
    ['Open Anna’s page', 'Anna’s page opens from here.'],
    ['Позвонить маме', 'Страница мамы открывается отсюда. Если добавить там номер телефона, оттуда можно позвонить.'],
    ['Мне надо позвонить дедушке', /^Страница дедушки открывается отсюда\./u],
    ['Напиши Лео', 'Страница Leo открывается отсюда. Сообщение можно начать там.'],
    ['Call Dad', '? No chat here is said to be with Dad. I can say who it is on that person’s page.'],
    ['Позвони папе', '? Здесь нет чата, про который сказано, что это папа. Это можно указать на странице человека.'],
  ]);
  const reply = await irene()('Call Mom');
  assert.ok(reply.kind === 'answer' && reply.person === 'Mom');
  assert.equal(say(await irene({ [mineKey.personPhone('Mom')]: '+49 30 1234567' })('Call Mom')), 'Mom’s page opens from here. The button that calls Mom is there.');
  await each(small({ people: ['Катя Орлова'], replies: [['2025-02-10', 'Катя Орлова', 'Доехала?', 'Доехала']] }), [['Позвони Кате', 'Катя: страница открывается отсюда. Если добавить там номер телефона, оттуда можно позвонить.']]);
});

test('a question with the word "call" or "message" in it is no command', async () => {
  const ask = irene();
  for (const one of ['Message from Anna', 'Text messages with Leo', 'Phone calls with Mom', 'Call me when you can', 'What did Mom call me?', 'Write a poem', 'Phone number of Anna', 'Show me photos of Anna', 'Сообщение от мамы', 'Позвонить в банк', 'Написать отчёт', 'Кто мне звонил?', 'Что написать маме?'])
    assert.doesNotMatch(say(await ask(one)), /page opens from here|открывается отсюда/u, one);
  assert.equal(reaching('Did I call Mom?'), null);
  assert.equal(reaching('When did I text Leo?'), null);
});

test('someone who has died is not called: their own kind words come', async () => {
  const reply = await irene({ [mineKey.personGone('Grandpa')]: 'yes' })('Call Grandpa');
  assert.ok(reply.kind === 'held' && !reply.writeTo.includes('Grandpa'));
});

test('someone a line of mine says left me: none of their kind words, they are not offered, and their page still opens', async () => {
  const ask = irene({ [maybeGoneKey('Leo Hart')]: 'over' }); // what over.ts adds for "Leo left me"
  for (const one of ['I miss Leo', 'I want Leo back', 'When will I see Leo again?', 'Life is empty without Leo', 'Скучаю по Лео', 'Мне плохо без Лео', 'Когда я снова увижу Лео?']) {
    const reply = await ask(one);
    assert.ok(reply.kind === 'held' && reply.quote === null && !reply.past, `${one}: ${say(reply)}`);
    assert.ok(reply.writeTo.length > 0 && !reply.writeTo.includes('Leo Hart'), one);
    assert.equal(reply.say, /[а-я]/u.test(one) ? 'Справляться с этим в одиночку не нужно.' : 'I don’t have to get through this alone.', one);
  }
  await each(ask, [['Call Leo', /^Leo’s page opens from here\./], ['Позвони Лео', /^Страница Leo открывается отсюда\./u]]);
  // a line that says they died is another thing: what we wrote is still here
  const mom = await irene({ [maybeGoneKey('Mom')]: 'died' })('Call Mom');
  assert.ok(mom.kind === 'held' && mom.past === 'What Mom and I wrote is still here.' && !mom.writeTo.includes('Mom'));
  // and nobody else's answer changes
  assert.deepEqual(await ask('I miss Anna'), { ...(await irene()('I miss Anna')), writeTo: (await ask('I miss Anna') as { writeTo: string[] }).writeTo });
});

test('the name of someone who left me, typed alone, brings what is here about them and no kind words', async () => {
  const left = irene({ 'maybegone:Leo Hart': 'over' });
  for (const name of ['Leo', 'leo hart', 'Leo?', 'Лео']) {
    const reply = await left(name);
    assert.equal(reply.kind, 'answer', name);
    assert.match(say(reply), /1[, \u00a0]321/, name);
  }
  for (const [ask, name] of [[irene(), 'Leo'], [left, 'Mom'], [irene({ 'maybegone:Mom': 'died' }), 'Mom']] as const) {
    const reply = await ask(name);
    assert.ok(reply.kind === 'held' && reply.quote, name);
  }
});
