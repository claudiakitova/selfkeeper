// Questions about the app itself as people really ask them (src/core/appasked.ts), and questions about a life that share their words.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { appAsked } from '../src/core/appasked.ts';
import { SAYS, sayOf, type About } from '../src/core/appsays.ts';

const TODAY = '2026-12-30';
const said = (question: string, android = false) => appAsked(question, android, TODAY)?.say ?? null;
/** Each question gets this answer, in its own language. */
const gets = (what: About, ...questions: string[]) => {
  for (const question of questions) assert.equal(said(question), SAYS[what][/[а-я]/iu.test(question) ? 'ru' : 'en'], question);
};

test('whether somebody is there, with a greeting before it or a story around it', () => {
  gets('nobody', 'is anybody there', 'hello is this a real person or a robot', 'Good morning, this is Hugo Lind. Am I talking to a human being?', 'who am i writing to', 'тут есть живой человек?', 'алло, с кем я разговариваю', 'это робот отвечает или человек');
  assert.match(said('Good evening. This is Omar Reyes')!, /^Hi\./u);
  assert.equal(appAsked('is anybody there', false, TODAY)?.offer, true);
  for (const question of ['is there somebody who still owes me money', 'is Vera a real person', 'who was the person there with Hugo', 'who is this Omar', 'Is anyone there for me?', 'с кем я общаюсь чаще всего', 'кто этот человек на фото']) assert.equal(said(question), null, question);
});

test('who sees what I type', () => {
  gets('seen', 'does my wife get to see what i write in here', 'can priya read my questions from her phone', 'Will Hugo know what I asked you', 'муж увидит что я тут пишу?', 'а дочка может прочитать мои вопросы');
  assert.match(said('I keep my bank things in here. Is it safe to put my passwords in here?')!, /stays on this phone/u);
  for (const question of ['did my mom see my post', 'who read my message about the wedding', 'did anyone see what I wrote on the card', 'what does Priya see in him', 'мама видела мой пост', 'кто читал мою диссертацию', 'do you see what I wrote to Vera']) assert.equal(said(question), null, question);
});

test('what it costs, also with a reason after it', () => {
  for (const question of ['are you going to charge my card', 'Will I get a bill for this', 'Do I have to pay for this? My son set it up and I worry', 'с меня деньги снимут?', 'сколько это стоит в месяц']) assert.match(said(question)!, /^Selfkeeper (?:is free|бесплатный)/u, question);
  // what was told before it is what "this" means
  for (const question of ['They fixed my tooth. Do I have to pay for this?', 'does this ring cost more than the other one', 'did they charge my card twice for the hotel', 'do I have to pay the deposit for the flat', 'are you free this week', 'сколько стоит абонемент в зал', 'сколько денег сняли с карты за билеты']) assert.equal(said(question), null, question);
});

test('a phone that breaks, and an app that goes', () => {
  gets('lost', 'if my phone breaks do i lose all of this', 'what if somebody steals my phone, is everything here lost', 'если телефон сломается все пропадет?');
  gets('removed', 'will everything be gone if i delete the app', 'если удалить приложение, данные останутся?');
  assert.match(said('if my phone breaks do i lose all of this', true)!, /Google backup/u);
  for (const question of ['when did my phone break', 'what did I lose when my phone fell in the lake', 'where did I lose my phone', 'где я потеряла телефон', 'когда сломался телефон']) assert.equal(said(question), null, question);
});

test('bigger letters, a voice for my questions, and one for the answers', () => {
  gets('letters', 'how do I make the letters bigger', 'the print is so tiny i cant read it', 'как сделать буквы крупнее', 'шрифт мелкий ничего не вижу');
  gets('speak', 'can I speak instead of typing', 'where is the microphone', 'можно голосом спросить', 'где микрофон');
  gets('aloud', 'can you read the answers out loud to me', 'а ты вслух читать умеешь');
  gets('listens', 'are you listening to me all the time');
  assert.doesNotMatch(said('how do I make the letters bigger', true)!, /Brightness/u);
  for (const question of ['how big were the letters on the sign', 'where are the letters from my grandma', 'did I speak at the wedding', 'who talks the most in our group', "I don't want to talk to you", "I can't talk, Vera is asleep", 'где письма от бабушки', 'кому я отправляла голосовое']) assert.equal(said(question), null, question);
});

test('what is not here, and why it knows nothing', () => {
  gets('missing', 'where are my other chats', 'why is half of my stuff missing', 'где остальные мои переписки', 'почему нет моего инстаграма');
  gets('whatsapp', 'why isnt my whatsapp all here', 'почему в вотсапе не все');
  gets('knows', 'why dont you know anything', 'ты вообще ничего не знаешь');
  for (const question of ['how do i get my old messages into this app', 'как сюда перетащить мои переписки']) assert.match(said(question) ?? '', /Add to my digital self|Добавить мои данные/u, question);
  for (const question of ['where is my other shoe', 'why was half of the money missing', 'where are my other two cousins now', 'где остальные ключи', 'почему не все пришли на свадьбу', 'почему Вера ничего не знает']) assert.equal(said(question), null, question);
});

test('what it does not do: call, send, look things up, bring back', () => {
  gets('call', 'how do i call somebody from here', 'can you call Hugo for me', 'как отсюда позвонить');
  gets('send', 'can you send a text to priya for me', 'можешь отправить сообщение Вере');
  gets('online', 'can you look it up on the internet', 'погугли мне рецепт');
  gets('deleted', 'can you see the messages i deleted', 'ты видишь удаленные сообщения');
  gets('twice', 'will my old messages double if i add a new export', 'если добавить чат второй раз, сообщения повторятся?');
  gets('answers', 'can i download your answers as a csv', 'можно сохранить твои ответы в файл');
  gets('talk', 'do you remember what i asked yesterday', 'где мои прошлые вопросы');
  gets('mixed', 'can i ask in russian and english at once', 'можно спрашивать и по русски и по английски вперемешку');
  gets('support', 'how do i contact support', 'this app keeps crashing, who do i write to', 'приложение вылетает, куда писать');
  assert.match(said('вайбер можно подключить или только ватсап')!, /Viber/u);
  for (const question of ['can I call her', "what is Hugo's number, I want to call him", 'did I send the text to Priya', 'what did I google last week', 'which messages did I delete', 'do you remember what I said to Vera at the station', 'when did my app crash at the demo', 'кому позвонить насчет крана', 'кто удалил сообщения', 'помнишь что я говорила Вере']) assert.equal(said(question), null, question);
});

test('what can be asked, and how it works', () => {
  for (const question of ['what do i do with this thing', 'i dont get how this works', 'what am i supposed to type here', 'что мне тут писать', 'не понимаю как этим пользоваться']) assert.match(said(question)!, /my own words|своими словами/u, question);
  for (const question of ['how do u even work', 'как ты ищешь ответы']) assert.match(said(question)!, /^Selfkeeper (?:reads|читает)/u, question);
  // no way out of a hard moment is a question about an app
  for (const question of ['не знаю что делать', "i don't know what to do", 'what can I ask my landlord about the rent', 'what should I ask at the interview', 'what do I always write', 'что можно спросить у врача', 'how does Hugo work from home', 'как работает Вера сейчас']) assert.equal(said(question), null, question);
  // a question of my life beside it is the question
  assert.equal(said('is this a person? when did I buy the tractor'), null);
});

test('in any order of the words, where no other word is left', () => {
  gets('lost', 'is all this gone if i drop my phone in the pool', 'а вдруг телефон утонет');
  gets('moves', 'i am getting a new phone, do i start again from scratch', 'куплю новый телефон, все это сохранится?');
  gets('letters', 'My eyes are bad. Any larger print?', 'поменять шрифт можно?');
  gets('speak', 'which button do i press to talk', 'куда тут говорить');
  gets('aloud', 'can you say it louder', 'ты разговаривать умеешь');
  gets('listens', 'yo is this app recording me', 'приложение меня слушает?');
  gets('phones', "can i put this on my wife's phone also", 'можно поставить это на телефон мужа');
  gets('send', 'will you text my dad for me', 'напиши маме за меня');
  gets('call', 'can u ring my brother', 'можешь папе позвонить');
  gets('talk', 'erase the question i asked', 'убери мой вопрос');
  gets('invents', 'how do i know you are not lying to me', 'ты мне не врешь?');
  for (const [question, like] of [['do i need the wifi', /without the internet/u], ['а инет тебе нужен', /без интернета/u], ['where does all this get stored', /stays on this phone/u], ['is this thing on?', /^Hi\./u], ['эта штука сколько стоит', /бесплатный/u]] as const) assert.match(said(question) ?? '', like, question);
  // the same words, and it is my life that is asked about
  for (const question of ['i need to talk', 'no one listens to me', 'can I trust him', 'if my dads phone is dead who do I call', 'what if my dad dies', 'how do i start again', 'is the sink working', 'who do i talk to when i am sad', 'do i text my sister more than my brother', "i can't believe it", 'will she write back', 'где мой телефон', 'мне надо поговорить', 'мне никто не отвечает', 'куда уходит время', 'сколько стоит телефон', 'кто меня видит', 'с кем я говорю чаще всего', 'я никому не нужна', 'когда мне купили новый телефон']) assert.equal(said(question), null, question);
});

test('what may be said in a hard hour is no question about an app', () => {
  for (const question of ["They say it passes. I don't think I will see it", 'I will not need this phone when I am gone', 'nobody reads this anyway', 'does anybody read what i write or am i alone', 'who can i talk to', "it's not working out", 'everything is broken', 'никто это не прочитает', 'все сломалось', 'когда меня не станет, кто это прочитает', 'мне не с кем говорить']) assert.equal(said(question), null, question);
});

test('every sentence is short, in both languages, and says no word it may not', () => {
  for (const what of Object.keys(SAYS) as About[]) {
    for (const android of [false, true]) {
      for (const russian of [false, true]) {
        const { say } = sayOf(what, russian, android);
        assert.doesNotMatch(say, /[\u2013\u2014!]|small AI|Gemini|ChatGPT|you\b/iu, what);
        assert.equal(/[а-я]/iu.test(say), russian, what);
        assert.ok(say.split(/[.!?]\s+/u).length <= 3 && say.split(/\s+/u).length <= 46, `${what}: ${say}`);
        if (android) assert.doesNotMatch(say, /iPhone|iCloud/u, what);
      }
    }
  }
});
