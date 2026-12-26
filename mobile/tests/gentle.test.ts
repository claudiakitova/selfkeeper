// What can hurt when memory or a day is bad (src/core/gentle.ts, coming.ts, thisday.ts, story.ts, lead.ts, asked.ts): a wish
// not to live never comes up by itself, "I'm sad and I don't know why" is a feeling, someone who has died isn't mixed up with
// someone of the same first name, and a shop's address is nobody to talk to. Irene and everyone here is made up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { myPeopleList } from '../src/core/about.ts';
import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { sureDates } from '../src/core/coming.ts';
import { hurts } from '../src/core/gentle.ts';
import { feelsNow, isFeeling, type Reply } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { withDied } from '../src/core/over.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { withMaybeGone } from '../src/core/same.ts';
import { yearLine, yearSaid } from '../src/core/story.ts';
import { memories, yearLines } from '../src/core/thisday.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const TODAY = '2026-12-24';
type Json = { photos: unknown[]; files: { notes: [string, unknown[]][]; people: unknown[]; talk: [string, unknown[]][]; said: unknown[] } };

/** Irene's life with a few lines more. */
function irene(add: (json: Json) => void = () => {}, own: Mine = {}, today = TODAY) {
  const json = JSON.parse(read('../src/data/sample-life.json').toString()) as Json;
  add(json);
  const { photos, files } = sampleFromJson(json as never);
  const life = buildLife(photos, [], [], towns, files);
  const mine = withDied(withMaybeGone(own, life), life, files); // as LifeContext.tsx gives them to Ask
  const at = lifeToAsk({ life, files, notes: [], mine, today, name: 'Irene', records: records(files, life), pairs: pairs(files) });
  return { life, files, mine, ask: async (question: string): Promise<Reply> => (await firstAnswer(question, at)).reply };
}
function put(list: [string, unknown[]][], month: string, item: unknown) {
  const had = list.find(([key]) => key === month);
  if (had) had[1].push(item);
  else list.push([month, [item]]);
  list.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}
const note = (day: string, title: string, more = '') => (json: Json) => put(json.files.notes, day.slice(0, 7), [day, title, more]);
const chat = (name: string, last: string, messages: number, mine: number, said: [who: string, text: string][] = []) => (json: Json) => {
  json.files.people.push([name, { first: last, last, messages, mine }]);
  put(json.files.talk, last.slice(0, 7), [name, messages]);
  for (const [who, text] of said) json.files.said.push([last, name, who, text]);
};
const all = (...adds: ((json: Json) => void)[]) => (json: Json) => adds.forEach((add) => add(json));
const held = (reply: Reply) => {
  assert.equal(reply.kind, 'held', JSON.stringify(reply).slice(0, 200));
  return reply as Extract<Reply, { kind: 'held' }>;
};
const says = (reply: Reply) => (reply.kind === 'answer' ? reply.say : reply.kind === 'unknown' ? reply.why : '');

// ---------- a wish not to live ----------

const DARK = [
  'I did not want to live', "I didn't want to be here anymore", "I didn't want to live at all", 'Wished I was never born', 'I wanted it all to end', 'No reason to live', 'I thought about ending it',
  'не хотела жить', 'Я не хотел просыпаться', 'Лучше бы меня не было',
];

test('a wish not to live, and an illness written as one word, are something hard; an ordinary line is not', () => {
  for (const line of [...DARK.filter((one) => one !== 'I thought about ending it'), 'Ministroke', 'Mini-stroke', 'У дедушки микроинсульт', 'Leukemia']) assert.ok(hurts(line), line);
  for (const line of ['I moved the desk to the window', 'I love where I live', 'We wanted to live by the sea', "Didn't want to leave Lisbon", 'First brush strokes in class', 'Moved in with Leo', 'Ended the year by the sea']) assert.ok(!hurts(line), line);
});

test('a job or a home that was lost never leads a day, and a job I quit is no date to look forward to', () => {
  const lost = ['Lost my job', 'I lost the job today', 'Losing our house', 'Laid off after six years', 'Layoffs at the studio', 'I was made redundant', 'Evicted', 'They let me go', 'Robbed on the train', 'Потеряла работу', 'Лишился любимой работы', 'Меня сократили', 'Осталась без работы', 'Нас выселили'];
  for (const line of lost) assert.ok(hurts(line), line);
  const fine = ['Got lost in Lisbon', 'Lost track of time at the lake', 'Lost my heart to this city', 'My first job', 'New job at Lumen Studio', 'Let me go first', 'Work from home', 'Moved house', 'Первый день на новой работе', 'Работа над дипломом', 'Домашний хлеб', 'Нашла работу'];
  for (const line of fine) assert.ok(!hurts(line), line);
  const { life, files, mine } = irene(all(note('2022-01-20', 'Quit my job'), note('2022-01-21', 'Lost my job'), note('2022-01-22', 'Quit smoking')), {}, '2027-01-20');
  const texts = sureDates({ life, files, mine, today: '2027-01-10' }, '2027-01-10', '2027-12-31', null).map((one) => one.text).join('\n');
  assert.doesNotMatch(texts, /my job/i);
  assert.match(texts, /smoking/i);
  const cards = memories(life, '2027-01-21', () => undefined, files.replies, mine).cards;
  assert.ok(cards.length > 1);
  assert.doesNotMatch(cards[0].title, /Lost my job/);
});

test('it never comes up by itself: not as an anniversary, not on its own day, not as what a year was', () => {
  for (const [i, line] of DARK.entries()) {
    const day = '2022-01-07';
    const { life, files, mine } = irene(note(day, line), {}, '2027-01-07');
    const dates = sureDates({ life, files, mine, today: '2027-01-07' }, '2027-01-01', '2027-12-31', null);
    assert.ok(!JSON.stringify(dates).includes(line), `${line}: in the dates to come`);
    if (i > 2) continue; // the rest is slower and goes by the same rule
    for (const card of [...memories(life, '2027-01-07', () => undefined, files.replies, mine).cards, ...yearLines(life, '2027-01-07', () => undefined, files.replies, mine).map((one) => one.card)]) {
      assert.ok(!`${card.title} ${card.body}`.includes(line), `${line}: on its own day`);
    }
    const year = life.years.find((one) => one.year === '2022')!;
    assert.ok(yearSaid(year).say && !yearSaid(year).say.includes(line) && !yearLine(year).includes(line), `${line}: in the list of years`);
  }
});

test('the list of years leads with nothing hard, and still has a line for a year with nothing else', () => {
  const { life } = irene(note('2022-01-02', "Grandpa's friend died", 'We went to the funeral.'));
  const year = life.years.find((one) => one.year === '2022')!;
  assert.equal(yearSaid(year).say, 'Moved in with Leo');
  assert.ok(yearLine(year).startsWith("Grandpa's friend died"), 'a page I open tells it as I wrote it');
  const only = { ...year, yearNotes: [], months: year.months.map((month) => ({ ...month, notes: month.month === '2022-01' ? month.notes : [], trips: [], work: [], posts: [], own: [] })), line: 'At home in Berlin.' };
  assert.equal(yearSaid(only).say, 'At home in Berlin');
});

test('my other lines of that day still come up', () => {
  const { life, files, mine } = irene(note('2022-01-07', 'First snow in Berlin'), {}, '2027-01-07');
  assert.ok(memories(life, '2027-01-07', () => undefined, files.replies, mine).cards.some((card) => card.title === 'First snow in Berlin'));
});

// ---------- "and I don't know why" ----------

test('a feeling stays a feeling when I say that I don\'t know why', async () => {
  const { ask } = irene();
  const short = held(await ask("I'm really sad today"));
  for (const one of ["I'm really sad today and I don't know why", "I'm so sad, idk why", 'I feel lonely and I have no idea why', "I'm sad for no reason", 'Мне сегодня очень грустно, и я не знаю почему', 'мне грустно без причины', 'грустно, сама не знаю почему']) {
    assert.ok(isFeeling(one), one);
    assert.deepEqual(held(await ask(one)).writeTo, short.writeTo, one);
  }
  assert.ok(feelsNow("I can't stop crying and I don't know why"));
  for (const one of ['Why was I sad in March?', "I don't know why", 'Do I know why I was sad?', 'Почему мне было грустно в марте?']) assert.ok(!isFeeling(one) && !feelsNow(one), one);
});

// ---------- someone who has died, and a living namesake ----------

const PAUL = all(note('2021-09-21', 'Paul died', 'Paul Winter, we shared a desk at school.'), chat('Paul', '2022-03-08', 6, 3, [['Paul Sommer', 'The shelves are ready on Friday'], ['Irene Brooks', 'Great, thank you']]));

test('someone who died and a living person of the same first name are two people', async () => {
  const { ask } = irene(PAUL);
  const line = 'On Sep 21, 2021 I wrote: Paul died: Paul Winter, we shared a desk at school.';
  for (const one of ['I miss Paul', 'I miss Paul Winter']) {
    const reply = held(await ask(one));
    assert.equal(reply.past, line, one);
    assert.equal(reply.quote, null, 'nothing the other Paul wrote');
    assert.ok(reply.writeTo.length && !reply.writeTo.includes('Paul'), one);
  }
  for (const one of ['Who was Paul Winter?', 'What happened to Paul?', 'Is Paul alive?']) assert.equal(says(await ask(one)), line, one);
  assert.match(says(await ask('Что случилось с Paul?')), /^21 сентября 2021, мои слова: «Paul died/);
  // and nobody says that the living one has died
  assert.equal(says(await ask('Is Paul Sommer alive?')), 'Nothing here says that Paul passed away. Our last message is from Mar 8, 2022.');
  assert.match(says(await ask('Who is Paul Sommer?')), /^Paul and I have written 6 messages/);
  assert.ok(!says(await ask('What happened to Paul Sommer?')).includes('died'));
});

const HER = 'Grandma’s messages aren’t here, and messages don’t say everything.';
const HER_RU = 'Сообщений от бабушки здесь нет, и сообщения говорят не всё.';
const GRANDMA = note('2022-11-05', 'Grandma died', 'We were all there.');

test('whether someone who has died loved me: their messages aren’t here, and nothing more is asked of me', async () => {
  const { ask } = irene(GRANDMA);
  for (const [one, why] of [
    ...['Does Grandma love me?', 'Did Grandma love me?', 'did my grandma love me', 'Did Grandma ever say she loves me?', 'Did Grandma ever say she was proud of me?', 'Would Grandma be proud of me?', 'Did Grandma forgive me?', 'Did Grandma know I loved her?', 'Did my granny miss me?', 'What did Grandma write to me?', 'Messages from Grandma', 'When did I last talk to Grandma?'].map((q) => [q, HER]),
    ...['Бабушка меня любила?', 'бабушка меня любит', 'Любила ли меня бабушка?', 'Бабушка меня простила?', 'Что мне писала бабушка?', 'сообщения от бабушки', 'Бабушка мной гордилась?'].map((q) => [q, HER_RU]),
  ]) {
    const reply = await ask(one);
    assert.equal(says(reply), why, one);
    assert.ok(reply.kind === 'unknown' && reply.sure && !reply.more && !reply.plan && !reply.noteOn && !reply.rest.length, `${one}: no button, no date, no line`);
  }
  // what isn't about the two of us is asked as before, and so is somebody whose chat is here
  for (const one of ['Is Grandma alive?', 'Did Grandma like coffee?', 'Did Grandma know Leo?', 'When did Grandma die?', 'Does Leo love me?', 'Does Mom love me?', 'Did Dad love me?', 'Would Leo be proud of me?', 'What did Grandpa write to me?', 'Мама меня любит?', 'Что мне писал дедушка?']) assert.ok(![HER, HER_RU].includes(says(await ask(one))), one);
});

test('what I wrote about her is below it, without her death, an illness, or somebody else’s grandma', async () => {
  const { ask } = irene(all(
    note('2019-08-04', 'Sunday with Grandma', 'She taught me her plum cake.'), note('2020-02-02', 'Bought tulips for my granny'), note('2021-05-05', 'Grandma is in the hospital'), note('2021-06-06', "Tea with Leo's grandma"),
    GRANDMA, note('2023-08-04', 'Made the plum cake Grandma taught me'),
  ));
  for (const [one, say] of [['Did Grandma love me?', HER], ['Бабушка меня любила?', HER_RU]]) {
    const reply = await ask(one);
    assert.equal(says(reply), say);
    assert.deepEqual(reply.kind === 'answer' && reply.lines.map(({ text }) => text), ['Bought tulips for my granny', 'Sunday with Grandma: She taught me her plum cake.']);
  }
});

test('asked as of someone gone, nothing is said to come, also when no line here says they died', async () => {
  const { ask } = irene();
  for (const [one, why] of [
    ['Did Grandma love me?', 'Grandma’s messages aren’t here, or they’re under another name. Messages don’t say everything.'], ['Would Dad be proud of me?', 'Dad’s messages aren’t here, or they’re under another name. Messages don’t say everything.'],
    ['Папа меня любил?', 'Сообщений от папы здесь нет, или они под другим именем. Сообщения говорят не всё.'], ['Did Bob love me?', 'Bob’s messages aren’t here, and messages don’t say everything.'],
  ]) {
    const reply = await ask(one);
    assert.equal(says(reply), why);
    assert.ok(reply.kind === 'unknown' && !reply.more, one);
  }
  const still = await ask('Does Dad love me?');
  assert.ok(still.kind === 'unknown' && still.more && still.why.includes('aren’t here yet'), 'a living one can be added');
});

test('a Paul who died and a Paul who writes: nobody’s messages are counted for the other', async () => {
  const { ask } = irene(PAUL);
  for (const one of ['Does Paul love me?', 'Did Paul love me?', 'did paul love me', 'Did Paul Winter love me?', 'Did Paul miss me?', 'How often did Paul say thank you?', 'Was Paul proud of me?', 'Did Paul forgive me?']) {
    const reply = await ask(one);
    assert.equal(says(reply), 'There may be two people called Paul here, and messages don’t say everything.', one);
    assert.ok(reply.kind === 'unknown' && reply.sure && !reply.rest.length, one);
  }
  assert.equal(says(await ask('Paul меня любил?')), 'Под этим именем здесь могут быть два человека, и сообщения говорят не всё.');
  // the living one by his whole name, what is asked word for word, and everybody else
  assert.match(says(await ask('Does Paul Sommer love me?')), /Paul and I wrote 6 messages/);
  assert.ok(!says(await ask('What did Paul write to me?')).includes('two people'), 'his chat is asked for, and it says who he is');
  assert.match(says(await ask('Does Leo love me?')), /^Leo wrote me “love you”/);
  // and with only the living Paul here he is the one meant
  assert.match(says(await irene(chat('Paul', '2022-03-08', 6, 3, [['Paul Sommer', 'The shelves are ready on Friday']])).ask('Does Paul love me?')), /Paul and I wrote 6 messages/);
});

test('with no chat at all, my line about the death is what I get', async () => {
  const { ask } = irene(note('2022-11-05', 'Grandma died', 'We were all there.'));
  const reply = held(await ask('I miss Grandma'));
  assert.equal(reply.past, 'On Nov 5, 2022 I wrote: Grandma died: We were all there.');
  assert.ok(reply.writeTo.includes('Anna Berg'));
});

test('the day someone died gets what missing them gets, and no other day does', async () => {
  const { ask } = irene(note('2022-11-05', 'Grandma died', 'We were all there.'));
  const missed = await ask('I miss Grandma');
  for (const one of ["Today is the anniversary of Grandma's death", 'Four years since Grandma died', "It's been 4 years since Grandma died", 'Grandma died four years ago today', '4 years without Grandma']) assert.deepEqual(await ask(one), missed, one);
  for (const one of ['Сегодня годовщина смерти бабушки', 'Четыре года, как не стало бабушки', 'Четыре года без бабушки']) {
    const reply = held(await ask(one));
    assert.match(String(reply.past), /Grandma died/u, one);
  }
  for (const one of ['Two years without sugar', "It's been 3 years since Berlin", 'Five years since Leo moved', 'Год без отпуска', 'Two years without Leo']) {
    const reply = await ask(one);
    assert.ok(reply.kind !== 'held' || (!reply.past && !reply.quote), one);
  }
});

test('a death near someone is not theirs', async () => {
  for (const more of [note('2023-04-02', "Leo's grandma died", 'He flew home.'), note('2023-04-02', 'Leo called', 'His dog died last night.')]) {
    const { ask } = irene(more);
    const reply = held(await ask('I miss Leo'));
    assert.ok(!reply.past && reply.writeTo.includes('Leo Hart'));
    assert.ok(!says(await ask('What happened to Leo?')).includes('died'));
  }
});

// ---------- nobody to talk to ----------

test('an address and a number nobody has a name for are nobody to talk to, unless I said who it is', async () => {
  const add = all(chat('support@printshop.example', '2026-11-30', 400, 200), chat('an unknown number', '2026-11-30', 40, 0), chat('+49 30 0000000', '2026-11-30', 40, 20));
  const { ask, life } = irene(add);
  for (const one of ["I'm lonely", 'Who can I talk to?', 'С кем мне поговорить?', 'Who should I call?']) assert.deepEqual(held(await ask(one)).writeTo, ['Anna Berg', 'Leo Hart', 'Grandpa'], one);
  assert.deepEqual(myPeopleList(life, {}, TODAY).map(({ name }) => name), ['Anna Berg', 'Leo Hart', 'Grandpa']);
  const known = irene(add, { [mineKey.personIs('+49 30 0000000')]: 'my sister', [mineKey.personClose('+49 30 0000000')]: 'yes' });
  assert.equal(held(await known.ask("I'm lonely")).writeTo[0], '+49 30 0000000');
});

test('someone a line of mine says has died is never offered, not when I am lonely and not when I am in danger', async () => {
  const { ask } = irene(note('2026-12-01', "Grandpa's funeral", 'So many people came.'));
  for (const one of ["I'm lonely", 'Who can I talk to?', "I'm really sad today and I don't know why"]) {
    const reply = held(await ask(one));
    assert.ok(reply.writeTo.includes('Anna Berg') && !reply.writeTo.includes('Grandpa'), one);
    assert.notEqual(reply.quote?.who, 'Grandpa', one);
  }
  const help = await ask("I don't want to live anymore");
  assert.ok(help.kind === 'help' && help.near.length === 2 && !help.near.includes('Grandpa'));
  // I ask for him by name: his own kind words, the line that says so, and the living to write to
  const missed = held(await ask('I miss Grandpa'));
  assert.equal(missed.past, "On Dec 1, 2026 I wrote: Grandpa's funeral: So many people came.");
  assert.ok(missed.quote?.who === 'Grandpa' && !missed.writeTo.includes('Grandpa') && missed.writeTo.length > 0);
});
