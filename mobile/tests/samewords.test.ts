// The same question in other words (src/core/samewords.ts), calls (calls.ts), "Tell me more", and the hours I worked (workmost.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { callsAsked } from '../src/core/calls.ts';
import { typedOut } from '../src/core/hasty.ts';
import { sameWords } from '../src/core/samewords.ts';
import { each, irene, none, say, small } from './small.ts';

const NAMES = ['Leo', 'leo', 'Anna', 'anna', 'mom', 'Mom', 'dad', 'Лео', 'мамой', 'мамы', 'Аней', 'маме', 'Grandpa'];
const same = (question: string) => sameWords(question, '2027-01-05', (who) => (NAMES.includes(who) ? who : null));
const all = (questions: string[], asked: string | null) => { for (const one of questions) assert.equal(same(one), asked ?? one, one); };

test('what is still to come, however it is asked', () => {
  all(['What can I look forward to?', 'what should i look forward to', 'Is there anything to look forward to?', 'What do I have to look forward to?', 'important dates', 'Upcoming events', 'What are my important dates?', "What's next for me?"], "What's coming up?");
  all(['What can I look forward to in 2027?', 'important dates 2027', 'Important dates in 2027', 'What are the key dates for 2027?', 'important dates this year'], "What's coming in 2027?");
  all(['what can i look forward to in march', 'What should I look forward to in March?'], "What's coming in March?");
  all(['Что скоро будет?', 'что скоро', 'Важные даты', 'какие важные даты впереди'], 'Что впереди?');
  all(['важные даты 2027', 'Важные даты в этом году', 'Чего мне ждать в 2027?'], 'Что меня ждёт в 2027?');
});

test('a time that is over, somebody else’s, and a feeling are other questions', () => {
  all(['Important dates in 2021', 'important dates last year', 'What was I looking forward to in 2021?', 'What did I look forward to?', 'important dates in my relationship', 'important dates with Leo', 'What does Leo look forward to?', "I'm looking forward to summer", 'What was the most important day of 2021?', 'big days out',
    'Important messages', 'What is important to me?', 'Важные даты в 2021', 'Что было важно?', 'Важные сообщения', 'Что скоро закончится?', 'Кого мне ждать?', 'Чего ждала мама?'], null);
});

test('who drifted away, what came first in a chat, when we saw each other', () => {
  all(['Who did I drift from?', 'Who have I drifted apart from?', 'who did i drift away from', 'Which friends have I grown apart from?', 'Who have I lost touch with?', 'who drifted away from me', "Who don't I talk to anymore?", 'who am i not talking to anymore'], 'Who did I stop talking to?');
  all(['С кем я больше не общаюсь?', 'кому я больше не пишу', 'От кого я отдалилась?', 'с кем мы отдалились'], 'С кем я перестала общаться?');
  assert.equal(same('show me old messages from mom'), 'What did mom write first?');
  assert.equal(same('The oldest texts from Anna'), 'What did Anna write first?');
  assert.equal(same('old chats with Leo'), 'What was our first message with Leo?');
  assert.equal(same('покажи старые сообщения от мамы'), 'первое сообщение от мамы');
  assert.equal(same('show me my chat with Anna'), 'messages from Anna');
  all(['When did me and Anna last meet?', 'When did Anna and I last see each other?', 'when did we last meet with Anna'], 'When did I last see Anna?');
  assert.equal(same('Когда мы последний раз виделись с Лео?'), 'Когда я последний раз видела Лео?');
  all(['Когда мы с Лео последний раз виделись?', 'Когда мы с Лео виделись в последний раз?', 'когда я видела Лео в последний раз'], 'Когда я последний раз видела Лео?');
  assert.equal(same('When did I start living with Leo?'), 'When did I move in with Leo?');
  all(['How long have we been dating?', 'how long have we been going out', 'How long have we been a couple?'], 'How long have we been together?');
  // others
  all(['Who did I drift from in 2021?', 'Did I drift off?', 'Who did I lose?', 'What did I lose?', 'Who lost my keys?', 'old messages', 'old messages about coffee', 'old photos of mom', 'my oldest friend', 'show me old photos with Leo', 'old messages from the bank', 'show me my chat with Bob', 'When did we last meet?', 'When did I start living in Berlin?', 'Who do I talk to?', "Who didn't I invite?", 'С кем я больше всего общаюсь?', 'С кем я общаюсь?', 'Когда я видела море в последний раз?', 'When did we last eat together?',
    'When did Mom and Dad last meet?', 'How long have Mom and Dad been dating?', 'how long have we been going out of business', 'Кого я потеряла?', 'старые фото мамы', 'старые сообщения', 'Когда мы последний раз ссорились с Лео?', 'Когда мы последний раз виделись?', 'Когда последний раз шёл дождь?'], null);
});

test('last month and last week are told as what was in them', () => {
  assert.equal(same('What changed last month?'), 'What did I do last month?');
  assert.equal(same('what changed in my life this week'), 'What did I do this week?');
  assert.equal(same('Что изменилось в прошлом месяце?'), 'Что было в прошлом месяце?');
  all(['What changed in 2025?', 'What changed last year?', 'What changed since last month at work?', 'How have I changed?', 'What changed my mind last month?', 'Что изменилось в 2025?', 'Что изменилось за год?', 'Что изменилось?'], null);
});

test('and what they are answered', async () => {
  const ask = irene();
  for (const [other, usual] of [['What can I look forward to in 2027?', "What's coming in 2027?"], ['important dates', "What's coming up?"], ['что скоро будет', 'Что впереди?'], ['Who did I drift from?', 'Who did I stop talking to?'], ['Когда мы последний раз виделись с Лео?', 'Когда я последний раз видела Лео?'], ['What changed last month?', 'What did I do last month?']]) {
    assert.equal(say(await ask(other)), say(await ask(usual)), other);
  }
  await each(ask, [['show me old messages from mom', /^The first message from Mom here is from Jan 6, 2019/], ['What changed last month?', '? Nothing here is from December 2026.'], ['Who have I drifted apart from?', /Daniel Ross/]]);
  // somebody who has died stays out, however it is asked
  await none(irene({ 'person:Daniel Ross:gone': 'yes' }), ['Who did I drift from?', 'Who have I lost touch with?', 'От кого я отдалилась?'], /Daniel/u);
});

test('"tg" is together only where nothing else can be meant', () => {
  const people = [{ name: 'Leo Hart' }];
  for (const [typed, out] of [['how long have me and leo been tg', 'how long have me and leo been together'], ['how long have we been tgt', 'how long have we been together'], ['when did we get tg?', 'when did we get together?'], ['are we tg', 'are we together'], ['how long 2gether', 'how long together'],
    ['how many messages in tg', 'how many messages in tg'], ['my tg chats', 'my tg chats'], ['what did leo write in TG', 'what did leo write in TG'], ['been on tg all day', 'been on tg all day'], ['who is tg', 'who is tg']]) assert.equal(typedOut(typed, people), out);
});

const isHere = (word: string) => /^(?:mom|leo|anna|dad|grandpa|маме|мама|лео|мамы|аня)$/iu.test(word);
test('a question about who called whom, said as one about messages', () => {
  for (const [question, wrote] of [
    ['did i call mom on her birthday', 'Did I write to mom on her birthday?'], ['When did I last call Mom?', 'When did I last write to Mom?'], ['How often do I call my mom?', 'How often do I write to my mom?'], ['Did Leo call me on Christmas?', 'Did Leo write to me on Christmas?'],
    ['Have I called Anna this week?', 'Have I written to Anna this week?'], ['has dad ever called me', 'Has dad ever written to me?'], ['Did I phone Grandpa yesterday?', 'Did I write to Grandpa yesterday?'], ['Who called me yesterday?', 'Who wrote to me yesterday?'],
    ['Я звонила маме?', 'Я писала маме?'], ['Когда мне последний раз звонил Лео?', 'Когда мне последний раз писал Лео?'], ['как часто я звоню маме', 'как часто я пишу маме'], ['Кто мне звонил вчера?', 'Кто мне писал вчера?'], ['Мама мне позвонила?', 'Мама мне написала?'],
    ['show me my calls', ''], ['my call history', ''], ['How many calls did I make?', ''], ['мои звонки', ''],
  ]) assert.equal(callsAsked(question, isHere), wrote, question);
  for (const question of ['What did I call my cat?', 'Did I call in sick?', 'Did I call the doctor?', 'Did I call a cab?', 'Did I call Bob?', 'Who can I call?', 'Who should I call when I am sad?', 'Can I call Mom?', 'Did Mom call the bank?', 'Did I call Leo names?', 'Why did Leo call me crazy?', 'Did Mom call me lazy?', 'What is Leo called?', 'Is there a call today?',
    'Do I have a call with Anna?', 'Call me when you can', 'What did I call it?', 'Did I call it off?', 'Кому мне позвонить?', 'Когда мне позвонить маме?', 'Звонил будильник?', 'Я звонила врачу?', 'Кто звонил в дверь?', 'Как звали кота?', 'Я звонила в банк?', 'Позвони маме']) assert.equal(callsAsked(question, isHere), null, question);
});

test('with no calls here that is said first, and then what our messages say', async () => {
  await each(irene(), [
    ['did i call mom on her birthday', 'My calls aren’t here. Nothing I wrote to Mom on May 9, 2026 is here. On May 9, 2021 I wrote: “Happy birthday, Mom. Thank you for everything.”'],
    ['When did I last call Mom?', 'My calls aren’t here. The last message between Mom and me was on Nov 29, 2026.'], ['Did I call Mom yesterday?', '? My calls aren’t here.'], ['Did I ever call Nina?', /^My calls aren’t here\. Nina Vogel and I wrote 136 messages/], ['Did Dad call me?', '? My calls aren’t here.'], ['Show me my calls', '? My calls aren’t here.'],
    ['Кто мне звонил вчера?', '? Моих звонков здесь нет.'], ['Я звонила маме на день рождения?', /^\? Моих звонков здесь нет\.$/],
  ]);
  await none(irene(), ['Did I call in sick?', 'What did I call my cat?', 'Who can I call?', 'Did I write to Mom on her birthday?', 'Кому мне позвонить?'], /calls aren’t|звонков/u);
});

test('"Tell me more" is about whom the question before it was, else that this is missing', async () => {
  const ask = irene();
  assert.equal(say(await ask('Tell me more', 'When did I last write to Leo?')), say(await ask('Who is Leo?')));
  assert.equal(say(await ask('tell me more', 'What did I do in 2021?')), say(await ask('What was it like in 2021?')));
  assert.equal(say(await ask('Подробнее', 'Когда я последний раз писала маме?')), say(await ask('Расскажи про Mom')));
  await each(ask, [['Tell me more', '? With a name, a place or a year there may be an answer, like “Tell me about Anna”.'], ['more please', /^\? With a name/], ['Расскажи подробнее', /^\? С именем, местом или годом/]]);
  await none(ask, ['Tell me more about Leo', 'Who writes more?', 'Did I sleep more in 2025?', 'more photos of Leo', 'Кто больше пишет?'], /With a name, a place|местом или годом/u);
  await none(irene({ 'person:Anna Berg:quiet': 'yes' }), ['Tell me more'], /Anna/u);
});

test('when I worked most is told by the hours I logged, and how productive I am by nothing', async () => {
  await each(irene(), [
    ['When am I most productive?', 'How productive I am isn’t kept anywhere here. The month with the most hours of work I logged is June 2024, with 158.'], ['what is my most productive time of the day', /^How productive I am isn’t kept/],
    ['When did I work the most?', 'The month with the most hours of work I logged is June 2024, with 158.'], ['Which month did I work the most in 2024?', /June 2024, with 158/], ['When did I work the most in 2019?', '? My working hours from then aren’t here.'],
    ['Когда я продуктивнее всего?', 'Продуктивность здесь нигде не записана. Больше всего рабочих часов у меня записано в июне 2024 года: 158.'], ['Когда я больше всего работала?', /в июне 2024 года: 158/],
  ]);
  await each(small({ notes: [['2025-10-06', 'Started a pottery class']] }), [['When am I most productive?', '? How productive I am isn’t kept anywhere here.'], ['When did I work the most?', '? My working hours aren’t here.'], ['Когда я больше всего работала?', '? Моих рабочих часов здесь нет.']]);
  await none(irene(), ['When did I start working?', 'Where did I work most?', 'Who did I work with most?', 'When did I walk the most?', 'When am I most happy?', 'When did I read the most?', 'Когда я начала работать?', 'Где я больше всего работала?', 'Когда я больше всего спала?'], /hours of work|working hours|рабочих часов|productive|Продуктивность/u);
  await none(irene({ 'care:2024-06': 'yes' }), ['When did I work the most?'], /June 2024/u);
});

test('"Do you love me?" is said to the app, and is answered by who does', async () => {
  await each(irene(), [
    ...['do you love me?', 'Do you even like me?', 'hey, do u love me', 'I love you', 'love you', 'love you too!'].map((q): [string, RegExp] => [q, /^Selfkeeper is an app, and an app can’t love\. I got “love you” most from Grandpa/]),
    ...['Ты меня любишь?', 'ты скучаешь по мне?', 'я тебя люблю', 'Люблю тебя'].map((q): [string, RegExp] => [q, /^Selfkeeper это приложение, а приложения любить не умеют\. .*дедушка/]),
  ]);
  await each(small({ notes: [['2024-05-01', 'Bought a bike']] }), [['do you love me', 'Selfkeeper is an app, and an app can’t love.']]);
  await none(irene(), ['Does Leo love me?', 'Do you think Leo loves me?', 'Do you like my photos?', 'Would you like me to go?', 'Who do you love?', 'Do I love me?', 'I love you, Grandpa', 'love Leo', 'Who wrote love you?', 'When did Leo say love you?', 'Я люблю Лео', 'Ты любишь кофе?', 'Мама меня любит?'], /an app can’t|приложения/u);
});
