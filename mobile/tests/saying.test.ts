// Who said what, and what I know of others from their own words (src/core/saying.ts). Everybody here is made up.

import assert from 'node:assert/strict';
import test from 'node:test';

import { marksOf } from '../src/core/mywords.ts';
import { bySaying } from '../src/core/saying.ts';
import { each, lifeOf, small, type Made } from './small.ts';

const NOTHING = 'Nothing here says so.';
/** What the rule says by itself, when what comes before it found nothing: "-" when it stays out. */
function alone(made: Made): (question: string) => string {
  const life = lifeOf(made);
  return (question) => { const said = bySaying(question, { kind: 'unknown', why: NOTHING, rest: [] }, life, marksOf(life.mine)); return !said ? '-' : said.reply.kind === 'answer' ? said.reply.say : `? ${said.reply.kind === 'unknown' ? said.reply.why : said.reply.kind}`; };
}
const all = (ask: (question: string) => string, want: [question: string, says: RegExp | string][]) => { for (const [question, says] of want) { const got = ask(question).replace(/[\u00a0\u202f]/gu, ' '); if (typeof says === 'string') assert.equal(got, says, question); else assert.match(got, says, question); } };

const NORA: Made = {
  today: '2026-12-26',
  people: ['Theo', 'Aunt Bea', 'Lucia', 'Gwen'],
  replies: [
    ['2021-03-02', 'Theo', 'the landlord wants the keys back by friday', 'ugh ok'],
    ['2021-05-10', 'Lucia', 'any news about the audition', 'they said no. i sat on the stairs for an hour'],
    ['2021-05-10', 'Lucia', 'oh no im so sorry. they dont deserve you', 'thank you lu'],
    ['2021-05-11', 'Theo', 'did you water the ferns', 'yes'],
    ['2022-01-20', 'Aunt Bea', 'Good night, sunshine', 'night'], ['2022-02-11', 'Aunt Bea', 'thank you sunshine', 'any time'], ['2022-03-01', 'Aunt Bea', 'Did you eat, sunshine?', 'yes'],
    ['2022-04-02', 'Aunt Bea', 'You were the kindest child I ever knew and you still are. I love you', 'love you too'],
    ['2022-06-05', 'Gwen', 'they hired me at the harbor clinic, i start monday', 'YES'],
    ['2023-01-31', 'Gwen', 'we moved to Portland, boxes everywhere', 'send pics'],
    ['2024-08-09', 'Gwen', 'quit my job. taking the summer off', 'good for you'],
    ['2023-05-20', 'Gwen', 'my roof leaks again, what a week', 'oh no'], ['2023-05-28', 'Theo', 'love it when the bus is empty', 'same'],
    ['2023-06-01', 'Theo', 'i put the parrot costume on the snowman and the mailman saluted it', 'hahaha i am crying'],
    ['2024-01-05', 'Theo', 'my wife Dana says hi', 'hi Dana'],
    ['2025-10-01', 'Lucia', 'she is here!! 3 kilos', 'omg what did you name her'],
    ['2025-10-01', 'Lucia', 'Matilda', 'perfect'],
  ],
  said: [
    ['2021-08-14', 'Theo', '', 'i sold the canoe today, 200 bucks'],
    ['2021-12-01', 'Lucia', '', 'eggs, cream for sore elbows, two lemons'], ['2021-12-02', 'Lucia', '', 'my elbow clicks when i row, no idea why'], ['2022-09-15', 'Choir (group)', 'Ivo', 'does anybody have a spare lamp'],
    ['2021-09-30', 'Choir (group)', 'Petra', 'the bus to the festival leaves at seven, dont be late'],
    ['2022-09-30', 'Choir (group)', 'Petra', 'the soloist lost her voice again'],
    ['2022-10-02', 'Choir (group)', 'Ivo', 'i can bring the piano stool'],
    ['2023-01-10', 'Gwen', '', 'foot dr says its a sprain, two weeks off the ice'], ['2024-02-20', 'Gwen', '', 'dentist on thursday'],
  ],
};

test('what they said about it is quoted, from a chat or a group', () => {
  all(alone(NORA), [
    ['what did theo say about the landlord', /Theo wrote: “the landlord wants the keys/u],
    ['what did petra say about the soloist', /Petra wrote in Choir: “the soloist lost her voice again”/u],
    ['who asked for a spare lamp', /Ivo wrote in Choir/u], ['what did i tell lucia about my elbow', /clicks when i row/u],
    ['who offered to bring the piano stool', /Ivo wrote in Choir: “i can bring the piano stool”/u],
    ['who told me the soloist lost her voice', /Petra wrote in Choir/u],
    ['what did i tell theo about the canoe', /I wrote to Theo: “i sold the canoe today/u],
  ]);
});

test('what they said when it happened is their answer to my news', () => {
  all(alone(NORA), [['what did lucia say when i told her about the audition', /so sorry\. they dont deserve you/u]]);
});

test('somebody who writes no line here is quoted by the line that tells it', () => {
  all(alone(NORA), [['what did the foot doctor say', /I wrote to Gwen: “foot dr says its a sprain/u], ['what did the dentist say', '-'], ['what did the vet say', '-']]);
});

test('a line that only shares words is left alone', () => {
  all(alone(NORA), [
    ['what did theo say about the audition', '-'], ['what did gwen say about the canoe', '-'], ['what did petra say about the landlord', '-'], ['who told me the canoe sank', '-'], ['what did i tell gwen about the canoe', '-'],
    ['what did gwen say about my roof', '-'], ['something nice theo wrote to me', '-'], ['what does petra call me', '-'], ['what does aunt bea do for work', '-'], ['where does theo live', '-'], ['who is gwen married to', '-'], ['whats theos baby called', '-'],
  ]);
});

test('what they call me is counted in their messages', () => {
  all(alone(NORA), [['what does aunt bea call me', /^In Aunt Bea’s messages I am “sunshine” \(3 times\)\. On Mar 1, 2022 Aunt Bea wrote/u]]);
});

test('something they wrote: kind, funny, the first and the last, also of a group', () => {
  all(alone(NORA), [
    ['show me something nice aunt bea wrote', /the kindest child I ever knew/u], ['what is the funniest thing theo ever said', /parrot costume.* I answered: “hahaha i am crying”/u],
    ['first message from petra', /^The first message from Petra in Choir here is from Sep 30, 2021/u], ['the last thing petra said', /^The last message from Petra in Choir here is from Sep 30, 2022/u],
  ]);
});

test('work, home, a wife and a baby are told by the newest line that says it', () => {
  all(alone(NORA), [
    ['what does gwen do for work', /^The newest line I have about it: on Aug 9, 2024 Gwen wrote: “quit my job/u], ['where does gwen live now', /we moved to Portland/u], ['does gwen still live in portland', /we moved to Portland/u],
    ['whats theos wifes name', /my wife Dana says hi/u], ['what did lucia name the baby', /Lucia wrote: “Matilda”/u],
  ]);
});

const VERA: Made = {
  today: '2026-12-26',
  people: ['Мама', 'Глеб', 'Зоя', 'Рената'],
  replies: [
    ['2022-02-01', 'Мама', 'сантехник придёт в среду, кран опять течёт', 'хорошо'],
    ['2022-05-06', 'Мама', 'доброе утро, ласточка', 'доброе'], ['2022-06-06', 'Мама', 'спокойной ночи, ласточка', 'спокойной'], ['2022-07-07', 'Мама', 'ласточка, ты поела?', 'да'],
    ['2023-03-03', 'Зоя', 'как экзамен', 'завалила я этот экзамен'],
    ['2023-03-03', 'Зоя', 'держись, пересдашь, я с тобой', 'спасибо'],
    ['2023-09-09', 'Глеб', 'устроился в пекарню на углу, выхожу с понедельника', 'ура'],
    ['2024-04-04', 'Рената', 'мы переехали в Самару, приезжай', 'приеду'],
    ['2025-05-05', 'Зоя', 'моя кошка наступила на рояль и сыграла похоронный марш', 'ахахаха не могу'],
  ],
  said: [['2022-08-08', 'Глеб', '', 'палатка протекла, спали в машине'], ['2023-07-01', 'Поход (group)', 'Марк', 'могу взять котелок и топор'], ['2023-06-20', 'Поход (group)', 'Рита', 'у кого есть второй фонарь']],
};

test('the same is asked in Russian', () => {
  all(alone(VERA), [
    ['что мама говорила про сантехника', /Мама: «сантехник придет в среду|Мама: «сантехник придёт в среду/u], ['как меня называет мама', /^Мама в сообщениях мне: «ласточка» \(3 раза\)/u], ['что я писала глебу про палатку', /мои слова \(Глеб\): «палатка протекла/u],
    
    ['что сказала зоя когда я рассказала про экзамен', /держись, пересдашь/u], ['кто просил фонарь', /Рита/u], ['кто предлагал взять котелок', /Марк \(Поход\): «могу взять котелок/u], ['кем работает глеб', /устроился в пекарню/u], ['где сейчас живет рената', /переехали в Самару/u],
    ['что самое смешное написала зоя', /похоронный марш.*мой ответ: «ахахаха не могу»/u], ['что глеб говорил про экзамен', '-'], ['где живет глеб', '-'], ['кем работает зоя', '-'], ['что мама говорила про палатку', '-'],
  ]);
});

test('the app says it too', async () => {
  await each(small(NORA), [['who asked for a spare lamp', /Ivo wrote in Choir/u], ['what does aunt bea call me', /“sunshine” \(3 times\)/u], ['what did petra say about the soloist', /lost her voice again/u]]);
});
