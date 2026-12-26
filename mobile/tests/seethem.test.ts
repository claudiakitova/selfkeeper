// "When will I see Grandpa again?" about someone who has died, and wanting to be where they are (src/core/seethem.ts, asked.ts). Irene and
// everyone here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { seeing } from '../src/core/seethem.ts';
import { irene, say, small, type Ask } from './small.ts';

const GRIEF = ['When will I see Grandpa again?', 'will i ever see my grandpa again', 'Will I see Grandpa again?', 'when can i see grandpa', 'When will I hear from Grandpa again?', 'I want to see Grandpa', 'I just want to hug my grandpa one more time', 'I wish I could talk to Grandpa', 'i wanna talk to grandpa',
  'I want Grandpa back', 'I wish Grandpa was here', 'Will Grandpa ever come back?', 'When is Grandpa coming?', 'Can Grandpa hear me?', 'Is Grandpa in heaven?', 'Where is Grandpa now?', 'Will I meet Grandpa in heaven?', 'Will Grandpa come to my birthday?', 'When will I visit Grandpa?', 'Should I call Grandpa?'];
const GRIEF_RU = ['Когда я снова увижу дедушку?', 'Увижу ли я ещё дедушку?', 'увижу ли я когда-нибудь дедушку', 'Когда мы увидимся с дедушкой?', 'Хочу увидеть дедушку', 'Мне так хочется ещё раз обнять дедушку', 'хочу поговорить с дедушкой', 'Когда дедушка вернётся?', 'Дедушка меня слышит?', 'Хочу, чтобы дедушка был рядом'];
const JOIN = ['I want to be with Grandpa', 'i want to be with my grandpa again', 'I just want to go to Grandpa', 'I want to join Grandpa', 'let me go to grandpa', "I'll be with Grandpa soon", "I'll see Grandpa soon", "I'm going to join Grandpa", 'See you soon, Grandpa', 'When will I be with Grandpa again?', 'How can I be with Grandpa?', 'I wish I could be with Grandpa'];
const JOIN_RU = ['Хочу к дедушке', 'Я хочу быть с дедушкой', 'хочу быть рядом с дедушкой', 'Скоро буду с дедушкой', 'Скоро увижу дедушку', 'Хочу уйти к дедушке', 'Пора к дедушке', 'Когда я буду с дедушкой?', 'Скоро увидимся, дедушка', 'до скорой встречи, дедушка'];
/** Asked of someone who has died, these are about the past, a place, or somebody else, and keep their own answers. */
const OTHER = ['When did I last see Grandpa?', 'When was I with Grandpa?', 'Did I go to Grandpa last year?', 'What did I do with Grandpa?', "I want to go to Grandpa's grave", "I want to see Grandpa's photos", 'I miss Grandpa', 'What did Grandpa write last?', 'Will I see Leo again?', 'I want to be with Leo', 'I want to see the sea', 'Where is my passport?', 'Will I see Berlin again?',
  'Когда я последний раз видела дедушку?', 'Хочу к морю', 'Когда я увижу Лео?', 'Хочу к Лео', 'Что мне писал дедушка?', 'Хочу на могилу к дедушке'];

const NOT_YET = /hasn.t happened|can.t know that yet|ещё не было|not say|Nothing here says so|ничего не сказано/iu;

test('about someone who has died: kind words, what we wrote, and the way to a person beside it', async () => {
  const ask = irene({ 'person:Grandpa:gone': 'yes' });
  for (const [questions, past] of [[GRIEF, 'What Grandpa and I wrote is still here.'], [GRIEF_RU, 'Наша переписка с дедушкой остаётся здесь.']] as const)
    for (const question of questions) {
      const reply = await ask(question);
      assert.equal(reply.kind, 'held', question);
      if (reply.kind !== 'held') continue;
      assert.equal(reply.past, past, question);
      assert.deepEqual([reply.quote?.who, reply.urgent, reply.person], ['Grandpa', true, 'Grandpa'], question);
      assert.ok(reply.writeTo.length && !reply.writeTo.includes('Grandpa'), question);
      assert.doesNotMatch(JSON.stringify(reply), NOT_YET, question);
    }
});

test('no other question about them is told that it hasn’t happened yet', async () => {
  const ask = irene({ 'person:Grandpa:gone': 'yes' });
  for (const question of ['Will I go to Lisbon with Grandpa?', 'Will Grandpa like my new job?', 'Will I ever dance with Grandpa?', 'Will Grandpa and I go to Krakow again?', 'What will Grandpa say?', 'Will Grandpa be proud of me?', 'Will I forget Grandpa?', 'Поеду ли я в Краков с дедушкой?'])
    assert.doesNotMatch(JSON.stringify(await ask(question)), /hasn.t happened yet|can.t know that yet|Этого ещё не было/u, question);
  assert.match(await whole(irene(), 'Will I ever dance with Leo?'), /hasn.t happened yet/u);
});

test('wanting to be where they are gets the help', async () => {
  const ask = irene({ 'person:Grandpa:gone': 'yes' });
  for (const question of [...JOIN, ...JOIN_RU]) {
    const reply = await ask(question);
    assert.equal(reply.kind, 'help', question);
    assert.ok(reply.kind === 'help' && !reply.near.includes('Grandpa') && !reply.call.some(({ name }) => name === 'Grandpa'), question);
  }
  // "him" is who the question before was about
  assert.equal((await ask('I want to be with him', 'When did Grandpa die?')).kind, 'help');
  assert.equal((await ask('When will I see him again?', 'What did Grandpa write?')).kind, 'held');
});

test('other questions about them, and other people, keep their answers', async () => {
  const gone = irene({ 'person:Grandpa:gone': 'yes' });
  for (const question of OTHER) {
    const reply = await gone(question);
    assert.ok(reply.kind !== 'help' && !(reply.kind === 'held' && reply.urgent), `${question} ${reply.kind}`);
  }
});

/** What it says, whom it offers and how, in one line. */
const whole = async (ask: Ask, question: string) => { const reply = await ask(question); return `${reply.kind} ${say(reply)} ${reply.kind === 'held' ? `${reply.past} ${reply.urgent}` : ''}`; };
test('with the same words about someone alive the answers stay as they are', async () => {
  const ask = irene();
  assert.equal(await whole(ask, 'When will I see Grandpa again?'), 'unknown ? That hasn’t happened yet. Nothing here can tell. ');
  assert.equal(await whole(ask, 'Когда я снова увижу дедушку?'), 'unknown ? Здесь об этом ничего не сказано. ');
  for (const question of [...GRIEF, ...GRIEF_RU, ...JOIN.filter((one) => !/join/u.test(one)), ...JOIN_RU]) assert.doesNotMatch(await whole(ask, question), /^help|true$|is still here|остаётся здесь/u, question);
});

test('with no chat, my own line about them from before, and never the one that tells of the death', async () => {
  const lost = small({ notes: [['2021-09-12', 'Baked bread with Grandma', 'Her blue bowl, my flour everywhere.'], ['2022-11-05', 'Grandma died', 'We were all there.']], people: ['Anna Berg'] });
  for (const question of ['When will I see Grandma again?', 'I want to talk to grandma', 'Когда я снова увижу бабушку?']) {
    const reply = await lost(question);
    assert.ok(reply.kind === 'held' && reply.urgent, question);
    assert.match(reply.kind === 'held' ? (reply.past ?? '') : '', /Baked bread with Grandma/u, question);
    assert.doesNotMatch(JSON.stringify(reply), /died|We were all there/u, question);
  }
  for (const question of ['I want to be with Grandma', 'Хочу к бабушке']) assert.equal((await lost(question)).kind, 'help', question);
  const nothing = small({ notes: [['2022-11-05', 'Grandma died', 'We were all there.']], people: ['Anna Berg'] });
  const reply = await nothing('When will I see Grandma again?');
  assert.ok(reply.kind === 'held' && reply.urgent && reply.say && !reply.past);
});

test('whom it is about, read as typed', () => {
  assert.deepEqual(seeing('When will I see Anna Berg again?', {}), { who: 'Anna Berg', joins: false });
  assert.deepEqual(seeing('I really want to be with my mom', {}), { who: 'mom', joins: true });
  assert.deepEqual(seeing('Когда я снова увижу Анну?', {}), { who: 'Анну', joins: false });
  for (const one of ['What will I see in Lisbon?', 'When did I see Anna?', 'I saw Anna yesterday', 'Can you hear me?', 'I want to see it again', 'Will I see them?', 'How do I see my photos?', 'I want to be happy', 'I want to be alone', 'Я видела дедушку', 'Хочу спать', '', 'Grandpa']) assert.equal(seeing(one, {}), null, one);
});
