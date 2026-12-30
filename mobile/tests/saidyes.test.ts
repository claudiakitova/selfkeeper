// "Is this it?" in Ask, and my yes or no that is kept for that question and that line (src/core/saidyes.ts). The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Entry } from '../src/core/ask.ts';
import { firstAnswer } from '../src/core/asked.ts';
import { check, choose } from '../src/core/choose.ts';
import { asksHard, isHard } from '../src/core/hard.ts';
import { lineOf } from '../src/core/holds.ts';
import type { LeadLife, Reply } from '../src/core/lead.ts';
import { IS_IT, mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { marksOf } from '../src/core/mywords.ts';
import { allIsIt, isIt, isItKey, orIsIt, saidOf, withoutIsIt, withoutMyNo, type YesOrNo } from '../src/core/saidyes.ts';
import { typedFile, typedFrom, withTyped } from '../src/core/typed.ts';
import { wroteHere } from '../src/core/wrote.ts';
import { askLife } from '../src/core/questions.ts';
import { FileLife } from '../src/core/readers.ts';
import { lifeOf, TODAY, type Made } from './small.ts';

const MADE: Made = {
  posts: [['2026-05-08', 'The accordion needs a new strap. The shop by the canal has them.'], ['2026-03-22', 'The accordion and I got along today.']],
  notes: [['2024-02-01', 'The lamp in the hall', 'the bulb is the small round kind'], ['2025-03-01', 'Rent', 'the rent is 900 now']],
  diary: [['2025-06-14', 'Отнесла самовар в починку, мастер живёт у вокзала.']],
  replies: [['2025-01-20', 'Priya Nair', 'who has the drill', 'it is in the blue box at Omar’s']],
};
const QUESTION = 'Where can I get an accordion strap?';
const STRAP = 'needs a new strap';
const at = (life: LeadLife, words: string): Entry => { const its = life.found.find(({ text }) => text.includes(words)); assert.ok(its, words); return its; };
const says = (which: YesOrNo, question: string, words: string, made: Made = MADE): Mine => withMine(made.mine ?? {}, ...isIt(question, question, at(lifeOf(made), words), which, TODAY));
const found = async (question: string, made: Made): Promise<{ reply: Reply; line: Entry | undefined; life: LeadLife }> => {
  const life = lifeOf(made);
  const { reply } = await firstAnswer(question, life);
  return { reply, line: reply.kind === 'answer' ? lineOf(reply, life) : undefined, life };
};

test('a yes picks nothing: the search answers the same with it and without it', async () => {
  for (const [question, words] of [[QUESTION, STRAP], [QUESTION, 'got along'], ['how much is my rent', 'the rent is 900'], ['who has the drill', 'who has the drill'], ['где самовар', 'самовар']])
    assert.deepEqual((await found(question, { ...MADE, mine: says('yes', question, words) })).reply, (await found(question, MADE)).reply, question);
});

test('something newer is told, whatever I said yes to before', async () => {
  const later: Made = { ...MADE, notes: [...(MADE.notes ?? []), ['2026-12-01', 'Rent', 'the rent is 1400 now']] };
  const question = 'how much is my rent';
  const { reply, line, life } = await found(question, { ...later, mine: says('yes', question, 'the rent is 900') });
  assert.ok(reply.kind === 'answer' && reply.say.includes('1400'), JSON.stringify(reply).slice(0, 200));
  assert.ok(line);
  assert.equal(saidOf(life.mine, question, line), null, 'the newer line is checked like any other');
});

test('it is known again however the question is typed, and only for that question and that line', () => {
  const mine = says('yes', QUESTION, STRAP);
  const life = lifeOf(MADE);
  for (const typed of [QUESTION, 'where can i get an accordion strap', ' Where can I get  an accordion strap ?? ', 'WHERE CAN I GET AN ACCORDION STRAP']) assert.equal(saidOf(mine, typed, at(life, STRAP)), 'yes', typed);
  assert.equal(saidOf(mine, 'Where can I get an accordion?', at(life, STRAP)), null);
  assert.equal(saidOf(mine, QUESTION, at(life, 'got along')), null);
  const [first, second] = ['Где самовар?', 'где самовар'].map((question) => isItKey(question, at(life, 'самовар')));
  assert.equal(first, second);
  assert.notEqual(isItKey('what is c++', at(life, STRAP)), isItKey('what is c', at(life, STRAP)));
});

test('nothing of the line is kept, no word, no number and no sum of it', () => {
  const made: Made = { notes: [['2024-01-01', 'Shed', 'the lock opens with 4417'], ['2024-01-01', 'Shed', 'the lock opens with 9320']] };
  const life = lifeOf(made);
  const [one, other] = ['4417', '9320'].map((words) => isIt('how do i open the shed', 'how do i open the shed', at(life, words), 'yes', TODAY));
  // two codes of the same length leave the very same behind, so none can be guessed from it
  assert.deepEqual(one, other);
  assert.ok(!/4417|lock|opens/u.test(one.join(' ')));
  assert.match(one[0], /^isit:how do i open the shed\nmy note\|2024-01-01\|\d+$/u);
});

test('a line I said no to is never the answer to that question again, nor among its closest', async () => {
  for (const [question, words] of [[QUESTION, STRAP], ['где самовар', 'самовар']]) {
    const before = await found(question, MADE);
    assert.ok(before.reply.kind === 'answer' && before.line === at(before.life, words), question);
    const mine = says('no', question, words);
    const { reply, life } = await found(question, { ...MADE, mine });
    const marks = marksOf(life.mine);
    const own = withoutMyNo(question, reply, life, marks, mine);
    assert.ok(own.kind === 'unknown', question);
    assert.match(own.why, /^(?:Nothing here says so outright|Прямо об этом здесь не сказано)\.$/u);
    assert.ok(!own.rest.some(({ text }) => text.includes(words)), question);
    // under another question it is a line like any other
    assert.equal(withoutMyNo(`${question} 2`, reply, life, marks, mine), reply);
  }
});

test('and among the closest under "I don’t know yet" there is none of them', () => {
  const life = lifeOf(MADE);
  const [strap, along] = [at(life, STRAP), at(life, 'got along')];
  const reply: Reply = { kind: 'unknown', why: 'Nothing here says so.', rest: [strap, along] };
  const own = withoutMyNo(QUESTION, reply, life, marksOf({}), says('no', QUESTION, STRAP));
  assert.deepEqual(own.kind === 'unknown' && own.rest, [along]);
  assert.equal(withoutMyNo(QUESTION, reply, life, marksOf({}), says('yes', QUESTION, STRAP)), reply);
});

const TAKEN = (line: Entry) => ({ kind: 'unknown' as const, why: 'Nothing here says so outright.', rest: [line] });
const ANSWER = (say: string): Reply => ({ kind: 'answer', from: 'note', say, lines: [], rest: [] }) as Reply;

test('the answer that was taken back is handed on with its line, and stays while a better one is looked for', async () => {
  const life = lifeOf(MADE);
  const marks = marksOf(undefined);
  const line = at(life, STRAP);
  const answer = { kind: 'answer', from: 'post', say: 'On May 8, 2026 I wrote: The accordion needs a new strap. The shop by the canal has them.', lines: [], rest: [], day: '2026-05-08' } as Reply;
  const taken = await check(QUESTION, answer, life, marks, async () => 'no');
  assert.ok(taken);
  const asked = orIsIt(QUESTION, taken, answer);
  assert.deepEqual(asked.maybe, { answer, line });
  assert.equal(asked.rest[0], line);
  const after = await choose(QUESTION, asked, life, marks, async (instructions) => (instructions.includes('number') ? '1' : 'no'), undefined, line);
  assert.ok(after === null || (after.kind === 'unknown' && after.maybe?.line === line && after.rest[0] === line));
  assert.equal(orIsIt(QUESTION, { kind: 'unknown', why: 'Nothing here says so.', rest: [] }, answer).maybe, undefined);
});

test('"Is this it?" never comes over something hard, in the question or in the line', () => {
  const hard = ['We lost her this morning.', 'We lost him today', 'Omar’s dad passed away this morning', 'The doctor called, it came back positive.', 'He hit me again and I locked the door.', 'He left me for good, the keys are on the table.', 'Everyone would be happier if I was not around',
    'We lost the baby in the spring', 'Hugo and I broke up', 'The funeral was at noon', 'Threw up twice, told nobody.',
    'Мы его потеряли сегодня утром.', 'Врач сказал, что тест положительный.', 'Он меня опять ударил', 'Он меня ударил, я закрылась в ванной.', 'Не хочу никого видеть, всё зря.', 'Мы расстались', 'У меня был выкидыш'];
  for (const text of hard) {
    assert.ok(isHard(text), text);
    const line: Entry = { day: '2026-05-08', kind: 'my note', text };
    assert.equal(orIsIt('what happened on that day', TAKEN(line), ANSWER(`I wrote: ${text}`)).maybe, undefined, text);
  }
  for (const text of ['She passed\u2002away', 'Hugo and I broke\u2002up']) assert.ok(isHard(text), text); // said in two messages
  const plain: Entry = { day: '2026-05-08', kind: 'my note', text: 'The accordion needs a new strap' };
  assert.equal(orIsIt('and when was that?', TAKEN(plain), ANSWER(plain.text), 'when did Grandpa pass away').maybe, undefined, 'the question before it was hard');
  for (const question of ['When did she die?', 'when did Grandpa pass away?', 'how did Grandma pass', 'when did we lose the baby', 'when did he leave me', 'where is Grandpa buried', 'Когда не стало бабушки?', 'когда хоронили дедушку', 'когда мы потеряли собаку', 'when did we break up', 'Когда умер дедушка?', 'when was my miscarriage', 'когда мы расстались']) assert.equal(orIsIt(question, TAKEN(plain), ANSWER('I wrote it')).maybe, undefined, question);
  for (const question of ['when did I pass my driving test', 'did I pass', 'when did I lose my keys', 'when did we leave the party', 'when did I put the kettle on', 'когда я потеряла зонт', 'когда мы ушли из театра', 'когда я изменила прическу']) assert.ok(!asksHard(question) && orIsIt(question, TAKEN(plain), ANSWER(plain.text)).maybe, question);
  for (const text of ['The accordion needs a new strap', 'We lost the match, two to one', 'He left at noon with the keys', 'Lost my umbrella again', 'The parcel came back', 'Мы проиграли вчера', 'Самовар в починке', 'Потеряла зонт', 'I put the kettle on'])
    assert.ok(!isHard(text) && orIsIt(QUESTION, TAKEN({ ...plain, text }), ANSWER(text)).maybe, text);
});

test('nor when it is said in quieter words', () => {
  for (const text of ['Grandma is no longer with us', 'we scattered his ashes by the river', 'the cat crossed the rainbow bridge', 'he threw a cup at me', 'she doesn’t love me anymore', 'the wedding is off', 'he is on a ventilator',
    'дедушки больше нет', 'сорок дней как её нет', 'собаку усыпили', 'сестре делают химию', 'он ушёл к другой', 'она больше не любит меня']) assert.ok(isHard(text), text);
  for (const question of ['when did he move out', 'why did she leave?', 'когда он ушёл']) assert.ok(asksHard(question), question);
  for (const text of ['молока больше нет', 'сорок дней до отпуска', 'we said goodbye to the old couch', 'I threw the ball at noon', 'he moved out of the way', 'I love these shoes']) assert.ok(!isHard(text), text);
  for (const question of ['when did he leave for Lisbon', 'когда он ушёл с работы']) assert.ok(!asksHard(question), question);
});

test('both are in the file of what I typed and come back from it, and no word of a chat is in it', () => {
  const mine = { ...says('yes', 'who is the one with the tool', 'who has the drill'), ...says('no', QUESTION, STRAP) };
  const file = typedFile({ mine, notes: [], homes: [] }, [], 'Irene Brooks', TODAY);
  assert.ok(!/blue box|drill|canal/u.test(file));
  const came = typedFrom(file);
  assert.ok(came);
  assert.deepEqual(withTyped({ mine: {}, notes: [], homes: [] }, came).typed.mine, mine);
});

test('each can be taken back on "Everything I wrote", also when its line is gone', () => {
  const mine = { ...says('yes', QUESTION, STRAP), ...says('no', 'Где самовар?', 'самовар') };
  const none = lifeOf({});
  assert.equal(none.found.length, 0);
  const files = new FileLife();
  const wrote = (typed: Mine) => wroteHere({ mine: typed, notes: [], homes: [], files, asks: askLife(null), today: TODAY }).filter(({ part }) => part === 'isit');
  const all = wrote(mine);
  assert.deepEqual(new Set(all.map(({ words, under }) => `${words} ${under}`)), new Set([`${QUESTION} I said yes to a line from May 8, 2026, on Jan 5, 2027`, 'Где самовар? I said no to a line from Jun 14, 2025, on Jan 5, 2027']));
  let left: Mine = mine;
  for (const { gone, key } of all) { assert.equal(key, null); for (const [its, words] of gone) left = withMine(left, its, words); }
  assert.deepEqual(left, {});
  assert.deepEqual(allIsIt({ ...mine, [`${IS_IT}x\ny`]: 'something else' }).length, 2);
});

test('a yes or a no changes nothing else: my life isn’t put together again for it', () => {
  const mine: Mine = { [mineKey.personIs('Hugo Lind')]: 'my neighbor' };
  const steady = withoutIsIt(mine);
  for (const which of ['yes', 'no'] as const) assert.equal(withoutIsIt({ ...mine, ...says(which, QUESTION, STRAP) }), steady);
  assert.equal(withoutIsIt({ ...mine }), steady);
  assert.notEqual(withoutIsIt({ ...mine, [mineKey.self('1')]: 'Breathe' }), steady);
  assert.deepEqual(withoutIsIt({ ...mine, [mineKey.self('1')]: 'Breathe', ...says('no', QUESTION, STRAP) }), { ...mine, [mineKey.self('1')]: 'Breathe' });
});
