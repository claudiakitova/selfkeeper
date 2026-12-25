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
  for (const question of ['Do you use AI?', 'Are you ChatGPT?', 'Is this AI?', 'Which model do you use?', 'Ты нейросеть?']) assert.match((await said(question)).say, /Nothing goes to ChatGPT|В ChatGPT/, question);
  for (const question of ['Is it free?', 'How much does this cost?', 'Do I have to pay?', 'Это бесплатно?', 'Сколько это стоит?']) assert.match((await said(question)).say, /is free|бесплатный/, question);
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
  assert.match((await said('How do I add my messages?')).say, /one shortcut/);
  assert.match(aboutTheApp('How do I add my messages?', true)!.say, /^On the page Add to my digital self\. Each service/);
  for (const question of ['Delete everything', 'How do I delete my data?', 'Can you delete everything?', 'Как удалить мои данные?']) assert.equal((await said(question)).open, 'settings', question);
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
  assert.match(google.say, /^At least this, when Google gave me my copy\. Where I was, Aug 2021 to Apr 2025\. 14 calendar events, .+ 624 Google searches, Jan 2021 to Nov 2026\.$/);
  assert.equal(google.open, 'kept');
  assert.match((await said('How much does Meta know about me?')).say, /^At least this, when Instagram and Facebook gave me my copy\. /);
  assert.match((await said('What do companies know about me?')).say, /^At least what was in the copies I got\. \d+ of them are here: Telegram, Instagram, /);
  assert.match((await said('Who has my data?')).say, /^At least what was in the copies I got\./);
  assert.match((await said('Что Google знает обо мне?')).say, /^По крайней мере это было в моей копии из Google\. Мои места\. Календарь: 14\. Заметки: 4\. Поиск: 624\.$/);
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
  }
  for (const question of ['Can you remind me?', 'Will it remind me about birthdays?', 'Do you send notifications?', 'Ты будешь мне напоминать?']) {
    const reply = await said(question);
    assert.ok(reply.from === 'app' && /no reminders|напоминаний Selfkeeper не присылает/.test(reply.say), `${question} ${JSON.stringify(reply)}`);
  }
  assert.equal((await said("Remind me about Grandpa's birthday")).say, "Grandpa's birthday is on June 18, from my notes.");
  // about my life, not about the app
  for (const question of ['When did I write down my goals?', 'What dates should I remember?', 'What did Leo remind me about?']) assert.equal(aboutTheApp(question), null, question);
});
