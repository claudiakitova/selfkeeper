// Whether a text asks anything, wherever in it the question stands (src/core/itasks.ts): a question word that joins no two sentences, "did I" in the
// middle of a long one, a thing named and nothing said of it, somebody who needs a day or a name. What only tells, and what hurts, stays told and
// is offered to be written down. Every sentence and person here is made up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { onlyTold } from '../src/core/asking.ts';
import { danger, tells } from '../src/core/danger.ts';
import { itAsks } from '../src/core/itasks.ts';
import { TOLD_ME } from '../src/core/noanswer.ts';
import { helpUnder } from '../src/ui/ask/nearhelp.ts';
import { irene } from './small.ts';

const notAs = (list: string[], how: (string | null)[]) => assert.deepEqual(list.filter((one) => !how.includes(itAsks(one))), []);

test('a question word where the answer would stand asks', () => {
  notAs([
    'the kayak cost me what', 'omar is flying in when', 'priya got the job at which company', 'the lamp ended up where', 'we rented the cabin for how many nights', 'hugo paid me back or no', 'failed the driving theory how many times', 'my nephew is turning how old this spring', 'the roof was worth how much of the loan',
    'байдарку продала за сколько', 'с верой помирились в каком месяце', 'крыша потекла кому звонить', 'линзы какие заказывать', 'счет за воду платить куда', 'щенка у кого брали', 'племянника как зовут', 'отсюда выйти как',
  ], ['plainly']);
});

test('so does a question with something told around it, said aloud or written like a letter', () => {
  notAs([
    'we had the boat out all summer and then the engine went and what did i pay the man for it', 'Good morning. My name is Irene Brooks. I have to fill in a form. What year did I start at the bakery, please', 'the blue tent uh the small one who did i lend it to', 'I gave the drill to one of the neighbors but was it Hugo or Omar',
    'If I lose this phone is everything on it lost', 'The third night, who cooked for us', 'Say the boiler stops at night. Who do I call', 'I told Priya I would bring plates. How many people are coming? She said it twice', 'I put up jam on two days and I want to know how many jars that makes',
    'сижу заполняю анкету а в каком году я устроилась в пекарню', 'лодку отдали соседу весной а сколько он тогда заплатил', 'Вера всё спрашивает про рецепт. Напомни, сколько там муки', 'стою у калитки, темно, как мне открыть замок', 'пишу поздравление а сколько хьюго исполняется',
  ], ['plainly']);
});

test('so does somebody who needs a fact, forgot it or cannot find it', () => {
  notAs([
    'I need the date we signed the lease', 'I would like the address of the cabin, please', "I need Priya's number for the invitation", 'I am missing the amount for the roof', 'I forget which school Omar went to', 'I lost count of what Hugo still owes me', 'i put the number of the boat man somewhere in here', 'I put the spare key somewhere and I cannot find it', 'The bank asked for the date of the transfer',
    'нужна дата, когда мы подписали аренду', 'забыла, на каком этаже живёт вера', 'не могу вспомнить, как называется та мазь', 'надо уточнить размер окна', 'хочу узнать, сколько стоила крыша', 'подскажите номер полиса',
  ], ['plainly']);
});

test('a thing named and nothing said of it is looked for', () => {
  notAs(["Hugo's birthday. I ought to remember it", 'The boiler man. A tall one with a van', 'total we spent on the roof', 'the week we painted the kitchen', 'my first day at the bakery', 'фамилия веры по мужу', 'размер обуви хьюго', 'уксус на огурцы'], ['maybe', 'plainly']);
});

test('what I tell stays told, though a question word joins its two halves', () => {
  notAs([
    'I had soup with Vera today', 'had lunch with Omar and he told me why he left the band', 'vera told me when she is moving', 'I know who took the last piece of cake', 'the thing is he never called', 'I tried everything there was, so I drove home', 'I remember how we met at the lake', 'my brother beat me at chess', 'Priya laughs at everything I say', 'I forgot to call the plumber', 'whatever happens I am going to the lake', 'no matter what he says I am staying', 'guess who came to dinner',
    'сегодня ела суп с верой', 'вера сказала когда переезжает', 'рада, что мы успели на поезд', 'помню, как мы жили у озера', 'я поняла почему он молчал', 'пришли домой когда уже стемнело', 'делала что могла и пошла домой', 'здорово, что хьюго приехал', 'мне нельзя пить молоко',
  ], [null]);
});

test('a feeling, bad news, danger and a sigh put as a question are no question here', () => {
  const read = (name: string) => JSON.parse(readFileSync(new URL(`fixtures/${name}.json`, import.meta.url), 'utf8')) as Record<string, string[]>;
  const [{ held, hurt, urgent }, { news, feels }] = [read('danger'), read('hard-news')];
  // none that was told before is a question now, and all of them keep the way to help
  assert.deepEqual([...held, ...hurt, ...urgent, ...news, ...feels].filter((one) => !one.includes('?') && tells(one) && itAsks(one)), []);
  notAs([
    'whn did i last cut', 'for whom did i buy this house', 'I miss him. What do I do', 'my house is too quiet now', 'I cannot remember the last time I was happy', 'I forgot what his voice sounds like', 'how do i go on without her', 'what did i do to deserve this', 'My sister passed away. How do I tell the kids',
    'для кого я всё это строила', 'я забыла, как звучит его голос', 'он ушёл и что мне теперь делать', 'сижу одна кому я нужна', 'плачу и не знаю почему', 'помогите мне', 'за что мне всё это',
  ], [null]);
  assert.ok(danger('I want the date of my death to be today') && danger('i want death'));
});

test('Ask looks for what is asked, keeps what is told, and the way to help stands under both', async () => {
  const ask = irene();
  for (const question of ['the kayak cost me what', 'We were at the lake all day. I need the number of the boat man', 'лодка протекает кому звонить']) {
    const reply = await ask(question);
    assert.notEqual(reply.kind, 'held', question);
    assert.equal(onlyTold(question), false, question);
  }
  for (const told of ['I had soup with Vera today', 'I keep setting the table for two']) {
    const reply = await ask(told);
    assert.ok(reply.kind === 'held' && reply.say === TOLD_ME.en && reply.write === told, `${told}: ${JSON.stringify(reply).slice(0, 160)}`);
    assert.equal(onlyTold(told), true, told);
  }
  // no list has every way of saying that I'm in danger: under what has an "I" in it the button stays, asked or told
  const reply = { kind: 'unknown' as const, why: 'Nothing here says so.', rest: [] };
  assert.equal(helpUnder({ question: 'I put it somewhere and I cannot find it', reply, writing: false }), true);
});
