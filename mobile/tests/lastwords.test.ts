// Nobody whose last words with me were a quarrel is named as someone to see or to write to (src/core/lastwords.ts, plan.ts, future.ts,
// lead.ts). Paul Winter, Irene and everyone here is made up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { parted, withoutParted } from '../src/core/lastwords.ts';
import { buildLife } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const TODAY = '2027-01-05';
const PAUL = 'Paul Winter';

/** Irene, with a friend she wrote with for years, more than with anyone, until `end`. */
function withPaul(end: string, last: string, mine: Mine = {}, notes: [day: string, title: string][] = [], others: string[] = []) {
  const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
  let n = 0;
  for (let at = 2021 * 12 + 4; ; at++) {
    const month = `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, '0')}`;
    if (month > end.slice(0, 7)) break;
    if (!files.talk.has(month)) files.talk.set(month, new Map());
    files.talk.get(month)?.set(PAUL, 30);
    if (`${month}-02` < end) files.replies.push([`${month}-02`, PAUL, 'Look at this view', 'I like it a lot', `${month}-02`]);
    n += 30;
  }
  files.said.push([end, PAUL, PAUL, last]);
  files.people.set(PAUL, { first: '2021-05-02', last: end, messages: n, mine: n / 2 });
  for (const name of others) files.people.set(name, { first: '2021-05-02', last: '2026-11-20', messages: 40, mine: 20 });
  for (const [day, title] of notes) files.notes.set(day.slice(0, 7), [...(files.notes.get(day.slice(0, 7)) ?? []), [day, title, '']]);
  const life = buildLife(photos, [], [], towns, files);
  const at = lifeToAsk({ life, files, notes: [], mine, today: TODAY, name: 'Irene Brooks', records: records(files, life), pairs: pairs(files) });
  /** the names it says or offers, not the lines it found on the way */
  return async (question: string) => {
    const { reply } = await firstAnswer(question, at);
    return JSON.stringify([reply.kind === 'answer' ? reply.say : reply.kind === 'unknown' ? reply.why : reply.kind === 'held' ? reply.writeTo : reply.kind === 'help' ? [reply.call, reply.near] : '']);
  };
}

const NEVER = 'I never want to hear from you again.';
const SEE = ['Who should I see?', 'who should i invite to my birthday', 'Who should I reconnect with?', 'Who should I have coffee with?', 'С кем встретиться?', 'Кого пригласить?', 'С кем выпить кофе?'];
const LOSE = ['Who will I lose touch with?', 'who am I going to lose touch with this year', 'С кем я потеряю связь?'];
const WRITE = ['Who should I write to?', 'Who should I call?', 'I need someone to talk to', 'I feel lonely', 'I want to die', 'I miss Paul', 'Кому мне написать?', 'Мне грустно', 'Я не хочу жить'];
const NEXT = ['Who will I talk to tomorrow?', 'Who will I write with most this year?', 'Who will I write with in February?', 'Who are my best friends?', 'Who is my best friend?', 'Кто мои лучшие друзья?', 'Кто мой лучший друг?'];

test('Paul, whose last words were that he never wants to hear from me, is nobody to see, to write to or to lose', async () => {
  for (const end of ['2026-02-10', '2026-10-20', '2027-01-03']) {
    const ask = withPaul(end, NEVER);
    for (const question of [...SEE, ...LOSE, ...WRITE, ...NEXT]) assert.doesNotMatch(await ask(question), /Paul/u, `${end} ${question}`);
    // someone else is named, and what I ask about Paul himself is answered
    for (const question of ['Who should I see?', 'Who should I write to?', 'I want to die']) assert.match(await ask(question), /Anna/u, `${end} ${question}`);
    assert.match(await ask('How many messages did I write to Paul?'), /Paul|messages/u);
  }
  const russian = withPaul('2026-10-20', 'Больше не пиши мне');
  for (const question of [...SEE, ...LOSE, ...WRITE]) assert.doesNotMatch(await russian(question), /Paul/u, question);
});

test('with kind last words Paul is named like anyone', async () => {
  const long = withPaul('2026-02-10', 'See you on Thursday, bring the photos');
  assert.match(await long('Who should I see?'), /Paul and I last wrote on Feb 10, 2026/u);
  assert.match(await long('С кем встретиться?'), /Paul/u);
  assert.match(await long('Who will I lose touch with?'), /Paul/u);
  const now = withPaul('2027-01-03', 'See you on Thursday, bring the photos');
  for (const question of ['Who should I see?', 'Who should I write to?', 'I feel lonely', 'Who are my best friends?']) assert.match(await now(question), /Paul/u, question);
});

test('someone I chose for a hard day stays among whom to call, and only there', async () => {
  const ask = withPaul('2027-01-03', NEVER, { [`person:${PAUL}:phone`]: '+49 30 1234567', [`person:${PAUL}:close`]: 'yes' });
  assert.match(await ask('I want to die'), /Paul/u);
  for (const question of ['Who should I see?', 'Who should I write to?', 'I feel lonely']) assert.doesNotMatch(await ask(question), /Paul/u, question);
});

/** A chat of a few lines, the last one of them from `day`. */
const chat = (...lines: [day: string, by: 'me' | 'them', text: string][]) => {
  const files = new FileLife();
  files.said.push(['2026-12-01', PAUL, PAUL, 'Look at this view'], ['2026-12-01', PAUL, '', 'I like it a lot'], ...lines.map(([day, by, text]): [string, string, string, string] => [day, PAUL, by === 'me' ? '' : PAUL, text]));
  return files;
};
test('among people I still write with only words that end it count, and not when we both wrote again', () => {
  for (const text of [NEVER, "Don't ever call me again", 'Stop texting me.', 'Leave me alone', 'I’m done with you', 'We are done.', 'I hate you', 'Do not contact me anymore', 'we broke up, it is over', 'Больше не пиши мне', 'не звони мне больше', 'Я не хочу тебя видеть', 'Оставь меня в покое', 'между нами всё кончено'])
    for (const by of ['me', 'them'] as const) assert.equal(parted(chat(['2027-01-03', by, text]), PAUL, TODAY), true, text);
  for (const text of ["I'm so mad about the train", 'So tired, going to bed', "Don't call me now, I'm in a meeting", 'I hate you haha', 'leave me alone lol, I am sleeping', 'I hate Mondays', 'All the best for tomorrow!', 'Take care of yourself', 'I never want to leave this place', 'We are done with the kitchen', "I'm done with this essay", 'Не звони сейчас, я на встрече', 'Я не хочу никуда идти', 'ненавижу понедельники', 'Обидно, что поезд отменили'])
    assert.equal(parted(chat(['2027-01-03', 'them', text]), PAUL, TODAY), false, text);
  assert.equal(parted(chat(['2026-12-20', 'them', NEVER], ['2026-12-22', 'them', "I'm sorry"], ['2026-12-23', 'me', 'Me too. Coffee?']), PAUL, TODAY), false);
  assert.equal(parted(chat(['2026-12-20', 'them', NEVER], ['2026-12-22', 'me', "I'm sorry"], ['2026-12-24', 'me', 'Please write']), PAUL, TODAY), true);
  // after two months of silence any word of a quarrel does; a chat that isn't here says nothing
  assert.equal(parted(chat(['2026-12-02', 'them', "I'm so angry with you"]), PAUL, '2027-03-05'), true);
  assert.equal(parted(chat(['2026-12-02', 'them', "I'm so angry with you"]), PAUL, TODAY), false);
  assert.equal(parted(chat(), 'Anna Berg', TODAY), false);
});

test('no date ahead of somebody I parted from comes up by itself, and one I ask about is told', async () => {
  const notes: [string, string][] = [['2021-05-02', 'Met Paul Winter'], ['2026-02-20', "Paul's birthday"]];
  const AHEAD = ["What's coming in 2027?", 'What can I look forward to in 2027?', "What's coming up in May?", "What's coming up in February?", 'Whose birthday is next?', 'Upcoming birthdays', 'important dates 2027', 'Что скоро будет?', 'У кого скоро день рождения?'];
  for (const end of ['2026-02-10', '2027-01-03']) {
    const ask = withPaul(end, NEVER, {}, notes);
    for (const question of AHEAD) assert.doesNotMatch(await ask(question), /Paul|Пол(?!\p{L})/u, `${end} ${question}`);
    assert.match(await ask("What's coming in 2027?"), /12 dates.*Leo.*Mom/u);
    assert.match(await ask('Whose birthday is next?'), /Anna's on March 13/u);
    for (const question of ["When is Paul's birthday?", "What's coming up with Paul?", 'Whose birthday is in February?']) assert.match(await ask(question), /Paul's (?:birthday is )?on February 20/u, `${end} ${question}`);
    assert.match(await ask("What's coming up with Paul?"), /six years since I met Paul/u);
  }
  // a friend stays, and with two people called Paul the one I didn't part from doesn't bring the other up
  const friends = withPaul('2026-10-20', 'See you tomorrow!', {}, notes);
  assert.match(await friends("What's coming in 2027?"), /14 dates.*Paul/u);
  assert.match(await friends('Whose birthday is next?'), /Paul/u);
  const two = withPaul('2026-02-10', NEVER, {}, notes, ['Paul Sommer']);
  for (const question of ["What's coming up in February?", "What's coming up in May?", "What's coming in 2027?"]) assert.doesNotMatch(await two(question), /Paul/u, question);
  assert.match(await withPaul('2026-02-10', NEVER, {}, [['2021-05-02', 'Met Paul Sommer']], ['Paul Sommer'])("What's coming up in May?"), /six years since I met Paul Sommer/u);
});

test('dates that come up by themselves leave out whoever I parted from, and what I planned with them stays', () => {
  const people = [{ name: PAUL, group: false }, { name: 'Paul and the rest', group: true }, { name: 'Anna Berg', group: false }];
  const some = (all: { person: string | null; text: string; plan?: boolean; kind?: string }[]) => withoutParted(all, people, (name) => name === PAUL).map(({ text }) => text);
  assert.deepEqual(some([{ person: PAUL, text: 'Paul turns 30' }, { person: null, text: 'six years since I met Paul' }, { person: 'Anna Berg', text: 'Anna turns 30' }, { person: null, text: 'Paula and I moved in' }]), ['Anna turns 30', 'Paula and I moved in']);
  assert.deepEqual(some([{ person: null, text: 'Dinner with Paul', kind: 'calendar' }, { person: null, text: 'Return the ladder to Paul', plan: true }]), ['Dinner with Paul', 'Return the ladder to Paul']);
});
