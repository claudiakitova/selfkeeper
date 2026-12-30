// "What do I regret?" and the same for a year (src/core/regrets.ts): only my own words about a choice of mine. The opposite, comfort for
// somebody, a slip at work and a shop's promise are none, and a year with nothing in it says so. Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { regretIn, regretsAsked } from '../src/core/regrets.ts';
import { small, type Made } from './small.ts';

const today = '2026-12-27';
const NONE = /^\? /u;
/** What is told and shown for a question. */
const told = async (made: Made, question: string): Promise<string> => {
  const reply = await small({ today, ...made })(question);
  return reply.kind === 'answer' ? [reply.say, ...reply.lines.map(({ text }) => text)].join(' | ') : reply.kind === 'unknown' ? `? ${reply.why} ${reply.rest.map(({ text }) => text).join(' | ')}`.trim() : reply.kind;
};

test('a choice of mine that I regret, said in so many words', () => {
  for (const text of [
    'I regret selling the kayak.', 'I really regret not learning Czech', "I wish I'd gone to the concert", 'wish i had taken the earlier boat', 'Moving to the island was a terrible idea.', 'It was a mistake to lend him the drill',
    'I shouldn’t have quit the choir', 'My biggest regret is the piano', 'If only I had asked', 'I made the mistake of buying cheap paint', 'No regrets about the paint, but I regret the carpet.',
    'Жалею, что не выучила чешский', 'До сих пор жалею о проданном пианино', 'Зря я продала лодку', 'Не надо было продавать лодку', 'не стоило бросать хор', 'Плохая была идея ехать ночью', 'Я пожалел, что не взял весла',
    'Уйти из хора было большой ошибкой', 'Единственное, о чём жалею: мало фотографий', 'My answer to “What do I regret?”: selling the piano',
  ]) assert.ok(regretIn(text), text);
  // a softer word counts only when nothing plainer is there
  for (const text of ['I should have asked for the recipe', 'Жаль, что я не купила ту карту', 'Лучше бы я осталась в Гданьске']) assert.ok(!regretIn(text) && regretIn(text, false, true), text);
});

test('the opposite, comfort, manners, a slip at work and a worry for nothing are none', () => {
  for (const text of [
    'No regrets.', 'Zero regrets about the haircut', 'I never regretted it', "I don't regret a thing", 'I regret nothing', "You won't regret it!", 'I regret to inform you the ferry is full', "I'm so sorry for your loss", 'So sorry, I deeply regret your trouble',
    'I wish I had a boat', 'I wish I could fly', 'I should have it by Friday', 'There was a mistake in the invoice', 'Typo on the harbor map, my mistake', "It wasn't a bad idea at all", 'That was not a mistake', 'Do I regret it?', 'His move was a bad idea', 'It would be a mistake to sell',
    'Hugo said “I regret selling it”', 'My answer to “What do I regret?”: nothing',
    'Не жалею', 'Ни о чём не жалею', 'Ни капли не жалею, что уехала', 'Вы не пожалеете!', 'Жаль, что так вышло', 'К сожалению, паром отменили', 'Сожалею о вашей утрате', 'Сожалею, что так получилось', 'Зря я переживала, всё дошло',
    'Зря я злилась на кондуктора', 'Не зря я туда поехала', 'жалею соседку', 'Вера пожалела, что продала дом', 'Она жалеет, что уехала', 'Тебе не надо было ехать', 'Его переезд был ошибкой', 'Ошибка в отчёте, исправила', 'не надо было беспокоиться', 'мне не нужно было ждать, паром уже стоял', 'Не надо соли', 'Неплохая была идея', 'Жаль, что я левша',
  ]) assert.ok(!regretIn(text) && !regretIn(text, false, true), text);
  // to somebody only the plain words count
  for (const text of ["I shouldn't have sold it", 'moving here was a bad idea', 'зря я продала лодку', 'жалею, что не поехала']) assert.ok(regretIn(text, true), text);
  for (const text of ["oh, you shouldn't have", 'I should have told you', 'ой, не надо было', 'не надо было ехать', 'ой, жалею!', "sorry, I shouldn't have said that", "I'm sorry, I wish I had known"]) assert.ok(!regretIn(text, true), text);
});

test('the question with a time in it is the same question for that time', () => {
  const days = (question: string) => { const asked = regretsAsked(question, today); return asked && (asked.when ? ['2026-12-01', '2026-11-05', '2025-07-02', '2024-05-05'].filter(asked.when).join(' ') : 'any'); };
  for (const [question, is] of [
    ['what do i regret', 'any'], ['my regrets for 2026', '2026-12-01 2026-11-05'], ['what did i regret last year', '2025-07-02'], ['my biggest regrets of 2024', '2024-05-05'], ['my regrets last summer', '2025-07-02'],
    ['о чем я жалею', 'any'], ['о чем я жалею в 2026', '2026-12-01 2026-11-05'], ['о чем я жалела прошлым летом', '2025-07-02'], ['о чем я жалею в прошлом месяце', '2026-11-05'], ['мои сожаления за 2024 год', '2024-05-05'],
    ['do i regret moving', null], ['what do i regret about leo', null], ['о чем жалеет вера', null],
  ]) assert.equal(days(question as string), is, question as string);
});

const LIFE: Made = {
  notes: [['2024-06-01', 'Kayak', 'I regret selling the green kayak.'], ['2026-03-02', 'Reading', 'Finished the atlas. No regrets.']],
  posts: [['2026-05-02', 'Cut my hair to two inches. Zero regrets!'], ['2025-02-02', 'I wish I had learned to sail before thirty.']],
  diary: [['2026-08-02', 'Typo on the harbor map, my mistake. Printed it again.'], ['2026-09-02', 'I should not have quit the choir in spring.']],
  replies: [['2023-04-05', 'Omar Reyes', 'I regret moving to the city', 'moving to the island was a bad idea too']],
};
test('my own lines of that time, the latest first, and what I wrote for myself before what I wrote to others', async () => {
  assert.match(await told(LIFE, 'What do I regret?'), /^This is what I wrote about it, the latest first\. \| I should not have quit the choir in spring\. \| I wish I had learned to sail before thirty\. \| Kayak: I regret selling the green kayak\.$/u);
  assert.match(await told(LIFE, 'my regrets for 2026'), /first\. \| I should not have quit the choir in spring\.$/u);
  assert.match(await told(LIFE, "What's my regrets for 2026"), /first\. \| I should not have quit the choir in spring\.$/u);
  assert.match(await told(LIFE, 'What did I regret last year?'), /first\. \| I wish I had learned to sail before thirty\.$/u);
  assert.match(await told(LIFE, 'what did i regret in 2023'), /first\. \| Me to Omar Reyes: “moving to the island was a bad idea too”$/u);
  assert.equal(await told(LIFE, 'what did i regret in 2022'), '? Nothing here says so.');
  const russian: Made = { diary: [['2026-02-02', 'Жалею, что не взяла палатку побольше.'], ['2025-04-02', 'Не надо было продавать пианино.'], ['2026-06-02', 'Подстриглась и ни о чём не жалею.']] };
  assert.match(await told(russian, 'О чём я жалею в 2026?'), /последние\. \| Жалею, что не взяла палатку побольше\.$/u);
  assert.match(await told(russian, 'о чём я жалела в прошлом году'), /последние\. \| Не надо было продавать пианино\.$/u);
  assert.equal(await told(russian, 'мои сожаления за 2024'), '? Здесь об этом ничего не сказано.');
});

test('nobody who passed away and no time in care is brought up', async () => {
  for (const [line, more] of [
    ['I wish I had asked Grandpa more about the harbor.', { posts: [['2025-03-01', 'My grandfather passed away last night.']] }], ['I regret that I never got to say goodbye to Nina.', {}], ['Жалею, что с ней не попрощалась.', {}], ['I regret not calling Nina Lind.', { mine: { 'person:Nina Lind:gone': 'yes' }, people: ['Nina Lind'] }],
    ['I regret selling the kayak.', { mine: { 'care:2024': 'yes' } }], ['I wish I had never been born', {}],
  ] as [string, Made][]) assert.match(await told({ ...more, diary: [['2024-06-01', line]] }, /[а-я]/u.test(line) ? 'О чём я жалею?' : 'What do I regret?'), NONE, line);
});
