// What Ask offers to write down when it doesn't know (src/core/writedown.ts), and that it does know once it is written:
// with the made-up life (Irene, from the demo), asked the way the screen asks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { answer, records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { sureDates } from '../src/core/coming.ts';
import { addDays } from '../src/core/dates.ts';
import { whoIsMeant } from '../src/core/kin.ts';
import type { Reply } from '../src/core/lead.ts';
import { buildLife, type Note, type Person } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { dateProblem, startDate } from '../src/core/note.ts';
import { birthdayFor, birthdayLine, birthdaysFound } from '../src/core/person.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { personNamed, upcoming } from '../src/core/today.ts';
import { pairs } from '../src/core/twin.ts';
import { say, small } from './small.ts';
import { asksWhen, birthdayNote, birthdayTitle, noteFor, saysBirthday } from '../src/core/writedown.ts';

const SAMPLE = readFileSync(new URL('../src/data/sample-life.json', import.meta.url), 'utf8');
const today = '2026-12-24';
const note = (date: string, title: string, words = ''): Note => ({ id: `n${date}${title}`, date, title, note: words });

function withNotes(notes: Note[], mine: Mine = {}) {
  const { photos, files } = sampleFromJson(JSON.parse(SAMPLE));
  const life = buildLife(photos, notes, [], new Towns(''), files);
  const at = lifeToAsk({ life, files, notes, mine, today, name: 'Irene Brooks', records: records(files, life, notes), pairs: pairs(files) });
  const ask = async (question: string): Promise<Reply> => (await firstAnswer(question, at)).reply;
  return { life, files, ask };
}
const none = withNotes([]);

test('what Ask does not know can be written down, called what happened when I ask when, and is the answer next time', async () => {
  for (const [question, title, date, words] of [
    ['When did I learn to swim?', 'Learned to swim', '1996-07', 'At the lake with Grandpa.'],
    ['What is my blood type?', 'What is my blood type', today, 'A positive.'],
    ['did i ever go to paris', 'Did i ever go to paris', '2012-05', 'Yes, a weekend with Mom.'],
    ['When did I quit smoking ?', 'Quit smoking', '2018-03-01', 'The day after my birthday.'],
    ['Где запасной ключ?', 'Где запасной ключ', today, 'У Софии.'],
  ]) {
    const before = await none.ask(question);
    assert.equal(before.kind, 'unknown', question);
    assert.equal(noteFor(question, before), title);
    const after = await withNotes([note(date, title, words)]).ask(question);
    assert.ok(after.kind === 'answer' && after.say.includes(words.replace(/\.$/, '')), `${question}: ${JSON.stringify(after).slice(0, 200)}`);
    assert.equal(noteFor(question, after), null);
  }
});

test('a note from a question about when is called what happened, never by the question, and the same question finds it', async () => {
  for (const [question, title] of [
    ['When did I meet Marta?', 'Met Marta'], ['What year did I start school?', 'Started school'], ['When did I first meet Marta?', 'First met Marta'], ['When did I last see a dentist?', 'Saw a dentist'],
    ['When did we get married?', 'We got married'], ['When did I graduate?', 'Graduated'], ['When did Marta and I meet?', 'Marta and I met'], ['When did my sister graduate?', 'My sister graduated'], ['When was I baptized?', 'I was baptized'],
    ['Когда я научилась плавать?', 'Научилась плавать'], ['В каком году мы переехали?', 'Мы переехали'], ['Когда я последний раз была у стоматолога?', 'Была у стоматолога'], ['Когда я встретил Марту?', 'Встретил Марту'],
  ]) {
    assert.equal(noteFor(question, await small({})(question)), title, question);
    assert.match(say(await small({ notes: [['2009-05', title]] })(question)), /2009/u, question);
  }
  // a verb I don't know stays a question, and is the answer under it
  assert.equal(noteFor('When did I adopt my cat?', await small({})('When did I adopt my cat?')), 'When did I adopt my cat');
  assert.equal(say(await small({ notes: [['2016', 'When did I adopt my cat']] })('When did I adopt my cat?')), 'In 2016.');
});

test('nothing to write down for what nobody can know yet, a death, a feeling, a choice, or the app itself', async () => {
  for (const question of [
    'When will Grandpa die?', 'When did Grandpa die?', 'When will I get married?', 'Will I be rich?', 'When will Leo propose?', 'Will it rain tomorrow?', 'Am I going to lose my job?', 'Predict my weight',
    'когда я выйду замуж?', 'Когда умер дедушка?', "I'm scared I'm forgetting things", 'i feel lost', 'I want to die', 'My husband hits me', 'What should I get Leo for his birthday?', 'Can you remind me?', 'How do I add a birthday?', 'What did I do on February 30, 2020?', '???',
  ]) assert.equal(noteFor(question, await none.ask(question)), null, question);
});

test('a question about when starts its note with no date, so a quick Save never says it was today', () => {
  for (const question of ['When did I learn to swim?', 'when did i quit smoking', 'What year did I start school?', 'In which month did we move?', 'Когда я научилась плавать?', 'В каком году мы переехали?']) assert.ok(asksWhen(question), question);
  for (const question of ['What is my blood type?', 'Where was I when Leo called?', 'Who did I meet when I was ten?', 'Где запасной ключ?']) assert.ok(!asksWhen(question), question);
  assert.deepEqual(startDate('', today, true), { year: '', month: '', day: '' });
  assert.equal(dateProblem('', '', '', false, today), 'Write the year with four digits, like 2019.');
  assert.deepEqual(startDate('', today), { year: '2026', month: '12', day: '24' });
});

test('one way to write it is enough: none beside a plan, a day to remember, first words or a birthday', () => {
  const unknown = { kind: 'unknown' as const, why: 'Nothing here says so.', rest: [] };
  assert.equal(noteFor('Where is the spare key?', unknown), 'Where is the spare key');
  for (const own of [{ plan: '2027' }, { noteOn: today }, { begin: 'I regret ' }, { more: true as const }, { birthdayOf: 'Leo Hart' }]) assert.equal(noteFor('Where is the spare key?', { ...unknown, ...own }), null);
  assert.equal(noteFor('What did Leo write that year?', { ...unknown, why: 'What Leo wrote to me then is from a time I handle with care. It is in My story.' }), null);
});

test("a note called Leo's birthday on its day is his birthday: in Ask, in My 2027 and on his page", async () => {
  const asks = ["When is Leo's birthday?", 'leos bday when', 'когда день рождения у Лео?'];
  for (const question of asks) {
    const reply = await none.ask(question);
    assert.ok(reply.kind === 'unknown' && reply.birthdayOf === 'Leo Hart', `${question}: ${JSON.stringify(reply)}`);
  }
  const later = await none.ask("How long until Leo's birthday?");
  assert.ok(later.kind === 'unknown' && later.birthdayOf === 'Leo Hart');
  const title = birthdayNote('Leo Hart', none.life.people, {});
  assert.equal(title, "Leo's birthday");
  // a day that is over this year, one still to come, which is a plan as well, and the year he was born
  for (const [date, said, next] of [['2026-07-03', 'July 3', '2027-07-03'], ['2026-12-30', 'December 30', '2027-12-30'], ['1991-07-03', 'July 3', '2027-07-03']]) {
    const { life, files, ask } = withNotes([note(date, title as string)]);
    const reply = await ask("When is Leo's birthday?");
    assert.ok(reply.kind === 'answer' && reply.say.includes(said), `${date}: ${JSON.stringify(reply).slice(0, 200)}`);
    const dates = sureDates({ life, files, mine: {}, today, ends: null }, '2027-01-01', '2027-12-31').filter((one) => one.birthday && one.person === 'Leo Hart');
    assert.deepEqual(dates.map((one) => one.day), [next], date);
    const page = birthdayFor('Leo Hart', birthdaysFound(life), whoIsMeant(life.people, {}, (name) => personNamed(life.people, name)));
    assert.ok(page && birthdayLine(page).startsWith(`Birthday: ${said}`), date);
    const near = upcoming(life, addDays(next, -3), 5, [], new Set(), undefined, {});
    assert.ok(near.some((one) => one.person === 'Leo Hart' && one.day === next), `Today, three days before: ${JSON.stringify(near.map((one) => one.text))}`);
  }
});

test('my own birthday too, and that of someone who is not in my chats', async () => {
  const mine = await none.ask('When is my birthday?');
  assert.ok(mine.kind === 'unknown' && mine.birthdayOf === 'me');
  assert.equal(birthdayNote('me', none.life.people, {}), 'My birthday');
  const known = await withNotes([note('2026-02-28', 'My birthday')]).ask('When is my birthday?');
  assert.ok(known.kind === 'answer' && known.say.includes('February 28'), JSON.stringify(known).slice(0, 200));
  for (const [question, title] of [["When is Klaus's birthday?", "Klaus's birthday"], ["When is Grandma's birthday?", "Grandma's birthday"], ["when is my sister's birthday", "Sister's birthday"], ["When is Pixel's birthday?", "Pixel's birthday"], ['когда день рождения бабушки?', "Grandma's birthday"]]) {
    const reply = await none.ask(question);
    assert.ok(reply.kind === 'unknown' && reply.birthdayOf, question);
    assert.equal(birthdayNote(reply.birthdayOf, none.life.people, {}), title);
    const told = await withNotes([note('2026-02-28', title)]).ask(question);
    assert.ok(told.kind === 'answer' && /February 28|28 февраля/.test(told.say), `${question}: ${JSON.stringify(told).slice(0, 200)}`);
  }
});

test('no birthday to add for a group, for someone who has died, or for a name that would not be read back', () => {
  const person = (name: string, group = false): Person => ({ name, group, first: '2019-01-01', last: '2026-11-01', messages: 10 }) as Person;
  const people = [person('Leo Hart'), person('Book club (group)', true), person('Anna Berg'), person('Anna Novak'), person('Мама'), person('+49 30 1234567')];
  assert.equal(birthdayNote('Book club (group)', people, {}), null);
  assert.equal(birthdayNote('Leo Hart', people, { [mineKey.personGone('Leo Hart')]: 'March 2026' }), null);
  assert.equal(birthdayNote('+49 30 1234567', people, {}), null);
  assert.equal(birthdayNote('Anna Berg', people, {}), "Anna Berg's birthday", 'two Annas: the whole name');
  assert.equal(birthdayNote('Мама', people, {}), "Мама's birthday");
});

test('a name is enough for a birthday, and what is not read as one is not promised', () => {
  const titles: Record<string, string> = {
    leo: "Leo's birthday", "leo's birthday": "Leo's birthday", 'birthday of leo': "Leo's birthday", 'Leo bday': "Leo's birthday", 'mary ann': "Mary Ann's birthday", 'my sister': "Sister's birthday",
    me: 'My birthday', 'my birthday': 'My birthday', 'я': 'My birthday', 'мама': 'День рождения мамы', 'день рождения мамы': 'День рождения мамы', 'Лео': 'День рождения Лео',
  };
  for (const [typed, title] of Object.entries(titles)) {
    assert.equal(birthdayTitle(typed), title, typed);
    assert.ok(saysBirthday(title, []), title);
  }
  for (const nothing of ['', '  ', 'birthday', "'s birthday"]) assert.equal(birthdayTitle(nothing), '', nothing);
  assert.ok(!saysBirthday(birthdayTitle('leo, my husband'), []));
});

test('what I wrote down under my question is said by itself, never my question again', async () => {
  const say = async (notes: Note[], question: string, mine: Mine = {}) => {
    const reply = await withNotes(notes, mine).ask(question);
    return reply.kind === 'answer' ? reply.say : reply.kind;
  };
  assert.equal(await say([note('1994', 'When did I learn to swim')], 'When did I learn to swim?'), 'In 1994.');
  assert.equal(await say([note('1996-07', 'When did I learn to swim', 'At the lake with Grandpa.')], 'when did i learn to swim'), 'In Jul 1996: At the lake with Grandpa.');
  assert.equal(await say([note(today, 'What is my blood type', 'A positive')], "What's my blood type?"), 'A positive.');
  assert.equal(await say([note('2026-12-01', 'Where is the spare key', 'In the blue box'), note(today, 'Where is the spare key', 'Anna has it')], 'Where is the spare key?'), 'Anna has it.');
  assert.equal(await say([note(today, 'Какая у меня группа крови', 'Вторая')], 'Какая у меня группа крови?'), 'Вторая.');
  assert.notEqual(await say([note('1994', 'When did I learn to swim')], 'When did I learn to swim?', { 'care:1994': 'yes' }), 'In 1994.');
  // another question is not this one
  assert.doesNotMatch(await say([note(today, 'What is my blood type', 'A positive')], 'What is my shoe size?'), /positive/);
});

test('a note with only a year is told with "in", not "on"', async () => {
  const { life, files, ask } = withNotes([note('1994', 'Learned to swim')]);
  assert.match(JSON.stringify(await ask('When did I learn to swim?')), /"say":"In 1994/);
  const told = await answer(records(files, life, [note('1994', 'Learned to swim')]), 'When did I learn to swim?', undefined, Infinity, 30, today);
  assert.equal(told.kind === 'found' && told.summary, 'In 1994, my note says: “Learned to swim.”');
});

test('any name has a birthday: other letters, and a heart beside it', () => {
  for (const name of ['שרה', 'محمد', '李娜', 'Mom ❤️', 'Kasia 🇵🇱']) {
    const title = birthdayTitle(name);
    assert.equal(title, `${name}'s birthday`);
    assert.ok(saysBirthday(title, []), title);
  }
  for (const nobody of ["the king's birthday", "Went to a friend's birthday", "Leo, my husband's birthday"]) assert.ok(!saysBirthday(nobody, []), nobody);
});
