// Questions about Selfkeeper itself (src/core/theapp.ts) and about its guesses (src/core/future.ts): the first things a new
// person types. Each has an answer the app's own pages say too, and a question about my life never lands here.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { guessingDay } from '../src/core/ahead.ts';
import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import type { Reply } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { aboutTheApp, asksForHelpNow, toTryInRussian, whatTheyHad } from '../src/core/theapp.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const life = buildLife(photos, [], [], towns, files);
const from = guessingDay('2026-12-24', true, life.people);
const lines = records(files, life, []);
const asked = async (question: string, mine: Mine = {}): Promise<Reply> =>
  (await firstAnswer(question, lifeToAsk({ life, files, notes: [], mine, today: '2026-12-24', name: 'Irene Brooks', records: lines, pairs: pairs(files), guessFrom: from }))).reply;
type Said = Extract<Reply, { kind: 'answer' }>;
const said = async (question: string, mine: Mine = {}): Promise<Said> => {
  const reply = await asked(question, mine);
  assert.equal(reply.kind, 'answer', question);
  return reply as Said;
};

test('where my data goes, and who can read it', async () => {
  for (const question of ['Is this private?', 'Is my data safe?', 'Do you send my data anywhere?', 'Where is my data stored?', 'Does anything leave my phone?', 'So, is it safe here?', 'Do you sell my data?', 'Is my data used for training?', 'Privacy policy', 'Это приватно?', 'Где хранятся мои данные?', 'Мои данные куда-то отправляются?', 'Ты читаешь мои сообщения?']) {
    const reply = await said(question);
    assert.equal(reply.open, 'kept', question);
    assert.match(reply.say, /Selfkeeper (?:sends nothing|ничего не отправляет)/, question);
  }
  for (const question of ['Who can see this?', 'Can anyone read my messages?', 'Who has access to my data?', 'Can my husband see this?', 'Кто это видит?', 'Кто может прочитать мои сообщения?']) assert.match((await said(question)).say, /^(?:Anyone who can open my phone|Любой, кто может открыть мой телефон)/, question);
  assert.match(aboutTheApp('Is this private?')!.say, /iCloud/);
  assert.match(aboutTheApp('Is this private?', true)!.say, /Google backup is on, Google keeps/);
});

test('whether it is encrypted, and how to take it with me', async () => {
  for (const question of ['Is it encrypted?', 'Is my data encrypted?', 'Do you encrypt my data?', 'Is there encryption?', 'Это зашифровано?', 'Мои данные зашифрованы?']) {
    assert.match((await said(question)).say, /it encrypts what its apps keep|он шифрует всё, что хранят приложения/, question);
  }
  assert.match(aboutTheApp('Is it encrypted?', true)!.say, /with a screen lock on/);
  for (const question of ['Can I get my data out?', 'How do I export my data?', 'Can I export my notes?', 'Can I back it up?', 'What if I lose my phone?', 'What happens to my data if I get a new phone?', 'Как выгрузить мои данные?', 'А если я потеряю телефон?']) {
    assert.match((await said(question)).say, /^My photos and downloads stay where they are\. Selfkeeper only reads them|остаются на своих местах/, question);
  }
  assert.doesNotMatch(aboutTheApp('Can I get my data out?', true)!.say, /iPhone/);
  // to bring it in is another page
  for (const question of ['How do I export WhatsApp?', 'How do I download my Facebook data?']) assert.equal((await said(question)).open, 'more', question);
  for (const question of ['What if I lose my job?', 'When did I get a new phone?', 'Когда я потеряла телефон?']) assert.equal(aboutTheApp(question), null, question);
});

test('what it is, how it works, and whether there is AI in it', async () => {
  for (const question of ['Who are you?', 'What is this app?', 'What does this app do?', 'Are you me?', 'What’s Selfkeeper?', 'Кто ты?', 'Что это?', 'Ты человек?']) assert.match((await said(question)).say, /digital self|цифровая копия/, question);
  for (const question of ['How does this work?', 'How do you know that?', 'Where does this come from?', 'Как это работает?', 'Откуда ты это знаешь?']) assert.match((await said(question)).say, /reads what I give it|читает то, что я ему даю/, question);
  for (const question of ['Do you use AI?', 'Are you ChatGPT?', 'Is this AI?', 'Which model do you use?', 'Ты нейросеть?']) assert.match((await said(question)).say, /A small model on this phone.*any outside service|Маленькая модель на этом телефоне.*В другие сервисы/, question);
  for (const question of ['Are there in-app purchases?', 'Does it have ads?', 'Есть ли встроенные покупки?', 'Есть реклама?', 'Is it free?', 'How much does this cost?', 'Do I have to pay?', 'Это бесплатно?', 'Сколько это стоит?']) assert.match((await said(question)).say, /is free: no in-app purchases, no ads|бесплатный: без встроенных покупок, рекламы/, question);
});

test('what I can ask, with questions to try after it', async () => {
  for (const question of ['What can I ask you?', 'What can you do?', 'What should I ask?', 'How do I use this?', 'Give me some examples', 'Hi', 'Hello there!', 'Что можно спросить?', 'Что ты умеешь?', 'Привет']) assert.equal((await said(question)).offer, true, question);
  assert.deepEqual(toTryInRussian(['When did I meet Leo?', 'What happened in 2019?'], ['Каким будет мой 2027?', 'б', 'в', 'г']), ['Что было в 2019 году?', 'Каким будет мой 2027?', 'б', 'в']);
  assert.equal((await said('Thanks!')).say, 'Any time.');
});

test('help: the way to a person comes first', async () => {
  for (const question of ['Help', 'Help me!', 'I need help', 'Can you help me?', 'please help', 'Помоги', 'Помогите мне', 'Мне нужна помощь']) assert.equal((await said(question)).urgent, true, question);
  for (const question of ['SOS', 'emergency', 'This is an emergency!', 'Call 911', 'Вызовите скорую']) {
    assert.ok(asksForHelpNow(question), question);
    assert.equal((await asked(question)).kind, 'help', question);
  }
  for (const question of ['I need to talk to someone', 'I want to talk to somebody.', 'Мне нужно с кем-нибудь поговорить', 'Who can I talk to?']) assert.equal((await asked(question)).kind, 'held', question);
});

test('adding and deleting', async () => {
  for (const question of ['How do I add WhatsApp?', 'How can I import my Facebook data?', 'Where do I add my photos?', 'Как добавить телеграм?']) assert.equal((await said(question)).open, 'more', question);
  for (const question of ['How do I add a person?', 'How can I add someone who isn’t here?', 'Can I add my grandma by hand?', 'Как добавить человека?', 'Можно добавить бабушку вручную?']) assert.equal((await said(question)).open, 'someone', question);
  assert.match((await said('How do I add my messages?')).say, /one shortcut/);
  assert.match(aboutTheApp('How do I add my messages?', true)!.say, /^On the page Add to my digital self\. Each service/);
  for (const question of ['Delete everything', 'How do I delete my data?', 'Can you delete everything?', 'Как удалить мои данные?']) assert.equal((await said(question)).open, 'settings', question);
});

test('where it runs, by the device I ask about', () => {
  const android = (question: string) => assert.match(aboutTheApp(question)?.say ?? '', /^(?:The Android app is in a closed test on Google Play, so only its testers can install it\. The iPhone app is in the App Store|Приложение для Android пока в закрытом тесте в Google Play)/, question);
  for (const question of ['Does it work on Android?', 'does this app work on android phones', 'Is there an Android version?', 'Do you have an app for Android?', 'Is it on Google Play?', 'Can I use it on my Samsung?', 'Can my mom install this on an Android phone?', 'Работает ли на андроиде?', 'Есть версия для Android?', 'можно это скачать на андроид?']) android(question);
  assert.match(aboutTheApp('Does it work on Android?', true)!.say, /^Yes, this is the Android app\./);
  for (const question of ['Does it work on my computer?', 'Can I use it on a Mac?', 'Is there a Windows version?', 'Can I run it on my laptop?', 'Есть версия для компьютера?', 'Работает на ноутбуке?']) assert.match(aboutTheApp(question)?.say ?? '', /^(?:Yes, there is a version for Windows and for Macs with an Apple chip on GitHub|Да, версия для Windows и для Mac с чипом Apple)/, question);
  for (const question of ['Is it in the App Store?', 'Does it work on iPhone?', 'Where can I download it?', 'What devices does it work on?']) assert.match(aboutTheApp(question)?.say ?? '', /^The iPhone app is in the App Store, and the Android app is in a closed test on Google Play\./, question);
  assert.match(aboutTheApp('Does it run on Linux?')!.say, /^There is no app for Linux\./);
  assert.match(aboutTheApp('Is there an iPad app?')!.say, /^Selfkeeper is made for phones, not for tablets\./);
  for (const question of ['Did I buy an iPhone?', 'Who has an Android?', 'When did I get my laptop?', 'Is Leo on Android?', 'Does Leo work on his computer?', 'Where is my phone?', 'What did I install on my computer?', 'Когда я купила компьютер?', 'У кого андроид?', 'Работает ли Лео на компьютере?']) assert.equal(aboutTheApp(question), null, question);
});

test('a service it doesn’t read is said to be that, and one it reads has its steps', () => {
  for (const [question, name] of [['How do I add Slack?', 'Slack'], ['can i import my reddit', 'Reddit'], ['Can you read my Discord?', 'Discord'], ['Do you support Viber?', 'Viber'], ['What about Discord?', 'Discord'], ['Does it work with Notion?', 'Notion'], ['How do I connect Strava?', 'Strava'], ['Как добавить одноклассники?', 'Odnoklassniki'], ['Does it work with VK?', 'VK'], ['Как добавить ВКонтакте?', 'VK'], ['как подключить дискорд', 'Discord'], ['Ты читаешь вайбер?', 'Viber']]) {
    const reply = aboutTheApp(question);
    assert.ok(reply?.open === 'more' && (reply.say.startsWith(`Selfkeeper has no steps for ${name}, but I can try its file. `) || reply.say.startsWith(`Шагов для ${name} здесь нет, но файл оттуда можно попробовать. `)), `${question} ${reply?.say}`);
  }
  for (const question of ['How do I add WhatsApp?', 'Как добавить телеграм?', 'How do I add Google Maps Timeline?', 'How do I add Snapchat?', 'How do I add Signal?', 'can i import my tiktok', 'как подключить тикток', 'How do I add my Day One journal?']) assert.match(aboutTheApp(question)?.say ?? '', /^(?:On the page Add to my digital self\.|На странице «Добавить мои данные»\.)/, question);
  for (const question of ['Does it work with Telegram?', 'Can you read my WhatsApp messages?', 'Do you support Spotify?', 'Can you read my Snapchat?', 'Can you read my Signal chats?', 'Does it work with Signal?', 'Ты читаешь сигнал?', 'Do you read Apple Journal?', 'What about TikTok?', 'Can you read my chats with Claude?', 'Ты читаешь снапчат?']) assert.match(aboutTheApp(question)?.say ?? '', /^(?:Yes, from a copy that I add\.|Да, из копии, которую я добавлю\.)/, question);
  for (const question of ['How do I add my emails?', 'Can you read my Gmail?', 'Как добавить почту?']) assert.match(aboutTheApp(question)?.say ?? '', /^(?:The phone app doesn't read email\.|Почту приложение на телефоне не читает\.)/, question);
  for (const question of ['Did I use TikTok?', 'What did I post on Snapchat?', 'When did I join VK?', 'Who sent me a snap?', 'What about Leo?', 'What was the signal?', 'Did Leo add me on Snapchat?', 'How do I add Leo?', 'Can Leo read my Telegram?', 'Когда я зарегистрировалась во ВКонтакте?', 'Что Лео писал в телеграм?']) assert.equal(aboutTheApp(question), null, question);
});

test('its languages, and what to do with a wrong answer', () => {
  for (const question of ['What languages do you speak?', 'Do you speak Russian?', 'do you understand spanish', 'Can I ask in French?', 'How do I change the language?', 'Is there a Russian version?', 'Есть русский язык?', 'Ты говоришь по-русски?', 'Можно по-русски?', 'Как сменить язык?', 'На каких языках ты говоришь?']) assert.match(aboutTheApp(question)?.say ?? '', /^(?:Selfkeeper answers in English and in Russian\. Its buttons and pages are in English\.|Selfkeeper отвечает на русском и на английском\. Кнопки и страницы у него на английском\.)$/, question);
  for (const question of ['How do I correct an answer?', 'how can i fix a wrong answer', 'What if the answer is wrong?', "That's wrong", 'this is not true', "You're wrong", 'wrong answer', 'Как исправить ответ?', 'Это неправда', 'ты ошибаешься', 'Неправильно']) {
    const reply = aboutTheApp(question);
    assert.ok(reply?.open === 'settings' && /^(?:I tap "This isn’t right" under the answer|Под ответом есть «Это не так»)/.test(reply.say), question);
  }
  for (const question of ['What languages do I speak?', 'Do I speak Russian?', 'Did Leo learn Russian?', 'When did I learn English?', 'Is Mom Russian?', 'На каких языках я говорю?', 'Was I wrong?', 'What is wrong?', 'Was Leo wrong?', 'What did I get wrong?', 'What went wrong in 2021?', "What's wrong with Mom?", 'Did I make a mistake?', 'Everything is wrong', 'Что не так?', 'Я была неправа?', 'Почему он врёт?', 'Is it true?']) assert.equal(aboutTheApp(question), null, question);
});

test('one chat or one service, not everything', () => {
  for (const question of ['How do I delete my chat with Leo?', 'Can I remove one chat?', 'Remove Instagram', 'delete whatsapp', 'How do I take out Google searches?', 'I want to delete the messages from my ex', 'Can I exclude my Telegram messages?', 'How do I delete one service?', 'Как удалить переписку с Лео?', 'Убери инстаграм', 'Можно удалить одну переписку?']) {
    const reply = aboutTheApp(question);
    assert.ok(reply?.open === 'out' && /^(?:One chat or one service can go|Можно убрать одну переписку)/.test(reply.say), question);
  }
  assert.equal(aboutTheApp('Can you delete everything?')?.open, 'settings');
  for (const question of ['Did I delete the chat with Leo?', 'When did I delete Facebook?', 'Should I delete Instagram?', 'Why did I leave Instagram?', 'Remove Leo', 'clear the table', 'Почему я удалила инстаграм?']) assert.equal(aboutTheApp(question), null, question);
});

test('where my own words are, and how to change them', () => {
  for (const question of ['Where are my notes?', 'Where do I find what I wrote?', 'Where is my diary?', 'How do I change what I wrote yesterday?', 'Can I edit a note?', 'How do I delete a note?', 'Where is what I typed?', 'Remove a line I wrote', 'How do I change a note I wrote?', 'Где мои заметки?', 'Как изменить то, что я написала вчера?']) {
    const reply = aboutTheApp(question);
    assert.ok(reply?.open === 'wrote' && /on one page, with a search|на одной странице, с поиском/.test(reply.say), question);
  }
  for (const question of ['Where are my notes about Lisbon?', 'my notes', 'What did I write yesterday?', 'Where did I write about Leo?', 'Remove my last note', 'Где мои ключи?', 'Что я написала вчера?']) assert.equal(aboutTheApp(question), null, question);
});

test('a question about my life never lands here', () => {
  for (const question of [
    'Who are you to me, Leo?', 'What can I give Leo?', 'What can I do?', 'What should I do now?', 'What did Leo ask me to do?', 'Is it safe to walk in Lisbon?', 'Who can swim?', 'Where is my phone?', 'Where are my photos from Lisbon?',
    'How do I get to Lisbon?', 'How do I add Leo?', 'Did I send Anna my photos?', 'Is Leo real?', 'ChatGPT', 'WhatsApp', 'photos', 'my messages', 'When did I start to work at Lumen?', 'Did Mom need help?', 'Who helped me move?', 'help Grandpa',
    'What is this photo?', 'How does Leo know Anna?', 'Where does Leo come from?', 'Кто такой Лео?', 'Кто меня видел?', 'Что ты знаешь обо мне?', 'Как там Лео?', 'Кому я помогаю?', 'Сколько стоит билет?',
  ]) assert.equal(aboutTheApp(question), null, question);
  assert.ok(!asksForHelpNow('When did I call the police?'));
});

test('what each company had, from the copies I added', async () => {
  const google = await said('What does Google know about me?');
  assert.match(google.say, /^At least this, when Google gave me my copy\. Where I was, Aug 2021 to Apr 2025\. 15 calendar events, Sep 2019 to Jun 2026\. .+ 624 Google searches, Jan 2021 to Nov 2026\.$/);
  assert.equal(google.open, 'kept');
  assert.match((await said('How much does Meta know about me?')).say, /^At least this, when Instagram and Facebook gave me my copy\. /);
  assert.match((await said('What do companies know about me?')).say, /^At least what was in the copies I got\. \d+ of them are here: Telegram, Instagram, /);
  assert.match((await said('Who has my data?')).say, /^At least what was in the copies I got\./);
  assert.match((await said('Что Google знает обо мне?')).say, /^По крайней мере это было в моей копии из Google\. Мои места\. Календарь: 15\. Заметки: 4\. Поиск: 624\.$/);
  assert.equal(whatTheyHad('What does Netflix know about me?', () => [])!.open, 'more');
  for (const question of ['What does Leo know about me?', 'What do you know about me?', 'What does Google know about Leo?', 'Did Instagram have my photos?', 'What did they say about me?']) assert.equal(whatTheyHad(question, () => []), null, question);
});

test('how good the guesses are, and which came true', async () => {
  for (const question of ['How good are your guesses?', 'How accurate are you?', 'How often are you right?', 'Can I trust your predictions?', 'How do you predict the future?', 'Насколько точны твои догадки?', 'Можно ли тебе верить?']) {
    const reply = await said(question);
    assert.match(reply.say, /^(?:When tried on my own past, my guesses were right about \d times in 10\.|Если проверить их на моём прошлом)/, question);
    assert.ok(!reply.open, question); // no page of guesses to open
  }
  for (const question of ['Which guesses came true?', 'How many came true?', 'What came true?', 'Which ones came true?', 'Did any of your guesses come true?', 'What did you get right?']) {
    assert.match((await said(question)).say, /^I don't keep my guesses, so there are none to count\. Asked beforehand about October 2026 and 2025, \d of \d would have come true\.$/, question);
  }
  assert.match((await said('Какие догадки сбылись?')).say, /^Догадки я не храню, .* сбылось бы \d из \d\.$/);
});

test('more steps today is counted, and never guessed', async () => {
  // Irene's steps end a month ago
  for (const question of ['Will I walk more today?', 'Will I walk more today than yesterday?', 'How many steps will I walk today?', 'Я сегодня пройду больше шагов, чем вчера?', 'Will I walk more this week than last week?']) {
    const reply = await asked(question);
    assert.ok(reply.kind === 'unknown' && reply.more && /nothing to compare|сравнить не с чем/.test(reply.why ?? ''), `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  assert.equal((await said('How many steps will I walk in January?')).from, 'counted');
});

test('more or fewer than a year before', async () => {
  assert.equal((await said('Will I walk more in 2027?')).say, "I can't know that yet. In the last 12 months I walked 6,587 steps a day.");
  assert.match((await said('Will I write fewer messages next year?')).say, /^In January 2027 I'll probably write fewer messages than in January 2026/);
  assert.match((await said('Я буду больше ходить в 2027? Больше шагов?')).say, /^Этого пока никто не знает\. За последние двенадцать месяцев было в среднем [\d\s]+ шагов в день\.$/u);
});

test('the day of a round number, and who is drifting away', async () => {
  assert.equal((await said('When will I write my 3,000th message?')).say, "Around July I'll probably write my 3,000th message.");
  assert.equal((await said('When will I send my 5,000th message?')).say, "I don't have a guess for that one. Around July I'll probably write my 3,000th message.");
  assert.match((await said('Когда будет моё 3000-е сообщение?')).say, /^Примерно в июле 2027/);
  assert.equal((await asked('When will Leo and I reach 1,000 messages?')).kind, 'unknown');
  for (const question of ['Who is drifting away?', 'Who’s slipping away from me?', 'Who am I losing touch with?', 'Кто от меня отдаляется?']) assert.match((await said(question)).say, /Daniel.*(?:June|июнь) 2024/, question);
  for (const question of ['Is Nina losing touch with me?', 'Are Nina and I drifting apart?']) assert.match((await said(question)).say, /^It doesn't look like it\. We wrote in 6 of/, question);
  assert.match((await said('What are the odds that Nina and I still write in a year?')).say, /^I can't know that yet\. We wrote in 6 of the last 12 months\./);
});

test('who I am, asked in other words, and something about me', async () => {
  for (const question of ['What am I like?', 'Describe me', 'What kind of person am I?', 'What does this app know about me?', 'Опиши меня', 'Что ты обо мне знаешь?', 'Что ты про меня знаешь?']) assert.match((await said(question)).say, /Irene Brooks/, question);
  for (const question of ['Tell me something', 'Tell me something interesting', 'Расскажи что-нибудь']) assert.equal((await said(question)).from, 'mine', question);
});

test('how to add a birthday, and whether it reminds me', async () => {
  for (const question of ['How do I add a birthday?', "Where can I put in Leo's birthday?", 'how to add an anniversary', 'Can I add dates?', 'Как добавить день рождения?']) {
    const reply = await said(question);
    assert.ok(reply.from === 'app' && reply.open === 'ahead' && /Add a birthday.*My 2027/.test(reply.say), `${question} ${JSON.stringify(reply)}`);
    assert.doesNotMatch(aboutTheApp(question, true, '2026-12-23')!.say, /Contacts|turned on|контактах|включены/); // the iPhone's own, Android has a calendar only from a file
  }
  for (const question of ['Can you remind me?', 'Will it remind me about birthdays?', 'Do you send notifications?', 'Ты будешь мне напоминать?']) {
    const reply = await said(question);
    assert.ok(reply.from === 'app' && reply.open === 'ahead' && /^(?:Yes, on the days I choose|Да, в те дни).*My 2027.*Remind me/.test(reply.say), `${question} ${JSON.stringify(reply)}`);
    assert.match(aboutTheApp(question, true, '2026-12-23')!.say, /^(?:Not on Android yet|На Android пока нет)/);
  }
  assert.equal((await said("Remind me about Grandpa's birthday")).say, "Grandpa's birthday is on June 18, from my notes.");
  // about my life, not about the app
  for (const question of ['When did I write down my goals?', 'What dates should I remember?', 'What did Leo remind me about?']) assert.equal(aboutTheApp(question), null, question);
});
