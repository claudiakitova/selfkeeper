// The first and the last words of a chat, and what someone keeps writing (src/core/firstlast.ts), what is asked for a day
// to come, and the first questions of an ordinary day: the search gave a line that only has the words.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import type { Reply } from '../src/core/lead.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { Towns, type ToldHome } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const life = buildLife(photos, [], [], towns, files);
const TODAY = '2026-12-25';
const all = records(files, life);
const theirs = pairs(files);
const say = (reply: Reply) => (reply.kind === 'answer' ? reply.say : reply.kind === 'unknown' ? `? ${reply.why}` : reply.kind);

/** Asking the made-up life of the app. */
function irene(mine: Mine = {}, today = TODAY) {
  const at = lifeToAsk({ life, files, notes: [], mine, today, name: 'Irene Brooks', records: all, pairs: theirs });
  return async (question: string) => say((await firstAnswer(question, at)).reply);
}

type Made = { notes?: [day: string, title: string, note?: string][]; calendar?: [day: string, title: string][]; work?: [month: string, text: string][]; diary?: [day: string, text: string][]; posts?: [day: string, text: string][]; periods?: string[]; people?: string[]; said?: [day: string, chat: string, by: string, text: string][]; replies?: [day: string, who: string, theirs: string, mine: string][]; homes?: ToldHome[]; mine?: Mine };
/** Asking a small life of a few lines. */
function small({ notes = [], calendar = [], work = [], diary = [], periods = [], people = [], said = [], replies = [], homes, mine = {} }: Made) {
  const f = new FileLife();
  const add = <T,>(map: Map<string, T[]>, key: string, item: T) => { if (!map.has(key)) map.set(key, []); map.get(key)?.push(item); };
  for (const [day, text] of diary) add(f.diary, day.slice(0, 7), [day, text]);
  for (const [day, title] of calendar) add(f.calendar, day.slice(0, 7), [day, title]);
  for (const [month, text] of work) add(f.work, month, [month, text]);
  for (const day of periods) add(f.periods as Map<string, string[]>, day.slice(0, 7), day);
  for (const name of people) f.people.set(name, { first: '2019-01-01', last: '2026-12-01', messages: 100, mine: 50 });
  for (const one of said) f.said.push(one);
  for (const one of replies) f.replies.push(one);
  const mineOwn: Note[] = notes.map(([date, title, note = '']) => ({ id: `${date} ${title}`, date, title, note }));
  const built = buildLife([], mineOwn, (homes ?? []).map((home, n) => ({ ...home, id: String(n) })), towns, f);
  const at = lifeToAsk({ life: built, files: f, notes: mineOwn, mine, today: TODAY, name: 'Irene Brooks', records: records(f, built, mineOwn), pairs: pairs(f), homes });
  return async (question: string) => say((await firstAnswer(question, at)).reply);
}
async function each(ask: (question: string) => Promise<string>, want: [question: string, says: string | RegExp][]) {
  for (const [question, says] of want) {
    const got = (await ask(question)).replace(/[\u00a0\u202f]/gu, ' ');
    if (typeof says === 'string') assert.equal(got, says, question);
    else assert.match(got, says, question);
  }
}

test('the first and the last words are the ones on the first and the last day', async () => {
  await each(irene(), [
    ['What did Leo and I write first?', 'The first words between Leo Hart and me here are from Mar 14, 2021. Some of them: Leo wrote: “Any time”'],
    ['What was the last message in Book club?', 'The last message in Book club here is from Dec 22, 2023. Anna wrote: “Loved the ending”'],
    ['What was the first message in Book club?', /^The first messages in Book club here are from Jun 5, 2019\./],
    ['When did Daniel and I stop writing?', 'The last message between Daniel Ross and me was on Jun 25, 2024.'],
    ['When did I stop writing to Daniel?', 'The last message between Daniel Ross and me was on Jun 25, 2024.'],
    ['Which is my oldest chat?', /^My oldest chat here is with Mom, since Jan 2, 2019\./],
    ['Что мы с Лео написали сначала?', /14 марта 2021 \(Leo Hart\)\. Leo: «Any time»$/],
  ]);
});

test('who wrote first is said only when it is known', async () => {
  const [Leo] = ['Leo Hart'];
  await each(irene(), [['Who wrote first, me or Leo?', 'The first messages between Leo Hart and me are from Mar 14, 2021. Which of us wrote first isn’t in my data.']]);
  await each(small({ people: [Leo], replies: [['2019-01-01', Leo, 'Is this Irene?', 'It is!'], ['2020-05-05', Leo, 'Hi', 'Hey']] }), [
    ['Who wrote first, me or Leo?', 'Leo wrote first, on Jan 1, 2019: “Is this Irene?”'],
    ['What did Leo and I write first?', 'The first words between Leo Hart and me here are from Jan 1, 2019. Leo wrote: “Is this Irene?” I answered: “It is!”'],
  ]);
  // the words here start later than the chat did
  await each(small({ people: [Leo], replies: [['2023-02-03', Leo, 'Coffee?', 'Yes']] }), [
    ['Who wrote first, me or Leo?', 'The first messages between Leo Hart and me are from Jan 1, 2019. Which of us wrote first isn’t in my data.'],
    ['What did Leo and I write first?', /We first wrote on Jan 1, 2019\.$/],
  ]);
});

test('with nobody named, it asks who, and never tells about the cat', async () => {
  const ask = irene();
  // the one I live with is who "we" are, where a line says how we met
  assert.match(await ask('When did we meet?'), /^On Mar 14, 2021 I wrote: Met Leo/);
  for (const question of ['What was our first message?', 'what did we write first', 'When did we stop talking?']) assert.match(await ask(question), /^\? Nothing here says who “we” is\. With a name there may be an answer/, question);
  assert.match(await ask('Когда мы познакомились?'), /^14 марта 2021, мои слова: «Met Leo/u);
  // not the ones it knows an answer to
  assert.match(await ask('How long have we been together?'), /^Five years and nine months, since March 14, 2021\./);
  assert.match(await ask('When did we get together?'), /^Five years and nine months, since March 14, 2021\./);
  // and the name it offers is nobody who has died
  assert.match(await irene({ 'person:Anna Berg:gone': 'yes' })('When did we stop talking?'), /“When did Leo and I meet\?”$/);
});

test('what someone writes again and again is counted, and a promise is in their own words', async () => {
  await each(irene(), [
    ['Who wrote “love you” last?', /^Grandpa wrote it last, on Nov 23, 2026: “Love you, sweetheart”$/],
    ['What does Grandpa write most?', /^Of Grandpa’s messages here, “All good, the knee is better” comes most, 106 times\. Then “Come visit soon”/],
    ['How often did Grandpa write “Come visit soon”?', /^Grandpa wrote me “Come visit soon” 92 times here, 91 of them with nothing else, first on Mar 7, 2020 and last on Nov 2, 2026\.$/],
    ['How often did Grandpa write “purple elephants”?', '? No message from Grandpa here says “purple elephants”.'],
    // I promised her, she promised nothing
    ['What did Mom promise me?', '? No message from Mom here says “I promise”.'],
  ]);
  await each(small({ people: ['Mom'], said: [['2024-05-01', 'Mom', 'Mom', 'I promise to teach you the soup'], ['2024-05-02', 'Mom', '', 'I promise to call']] }), [['What did Mom promise me?', 'On May 1, 2024 Mom wrote: “I promise to teach you the soup”']]);
  // a question about a time is no question about words
  assert.match(await irene()('How often did Leo write in 2022?'), /^Leo Hart and I wrote 285 messages in 2022/);
});

test('words from a time I handle with care stay closed', async () => {
  assert.match(await irene({ 'care:2021-03': '2021-03' })('What did Leo and I write first?'), /^\? That is from a time I handle with care\./);
});

test('a day to come: what is over says so first', async () => {
  await each(irene(), [
    ['When is the dentist?', 'I have no date ahead for it here. On Jan 15, 2020, my calendar says: Dentist'],
    ['When is my next trip?', /^No trip is written down yet\. /u],
    ["When is Mom's birthday?", /^Mom's birthday is on May 9/],
    ['When did I go to the dentist?', 'On Jan 15, 2020, my calendar says: Dentist'],
  ]);
});

test('the first questions of a day', async () => {
  const ask = irene();
  for (const question of ['What day is it?', "What is today's date?", 'What year is it?', 'What month is it?']) assert.equal(await ask(question), 'Today is Friday, December 25, 2026.', question);
  for (const question of ['Какое сегодня число?', 'Какой сейчас год?']) assert.equal(await ask(question), 'Сегодня 25 декабря 2026 года, пятница.', question);
  await each(ask, [
    ['Who are my people?', 'My people: Anna, Leo and Grandpa.'],
    ['Кто мои близкие?', 'Близкие: Anna, Leo и дедушка.'],
    ['Who is my husband?', '? I haven’t said who my husband is. I can say it on that person’s page.'],
    ['What city do I live in?', "I've lived in Berlin since January 2019."],
    ['What did I even do last year?', /^In 2025 I lived in Berlin and went to Tokyo and Kyoto in April\./],
  ]);
  // someone who has died is remembered, and someone a line says has died is not brought up
  assert.equal(await irene({ 'person:Grandpa:gone': 'yes' })('Who are my people?'), 'My people: Anna and Leo. I remember Grandpa.');
  assert.equal(await irene({ 'maybegone:Grandpa': '2026-11-30' })('Who are my people?'), 'My people: Anna and Leo.');
});

test('"Whose birthday is next?" leaves out someone a line of mine says has died, and says nothing of it', async () => {
  assert.match(await irene()('Whose birthday is next?'), /Grandpa's on June 18/);
  const said = await irene({ 'maybegone:Grandpa': '2026-11-30' })('Whose birthday is next?');
  assert.match(said, /Anna's on March 13/);
  assert.doesNotMatch(said, /Grandpa|died|passed/);
  // asked by name it is still told
  assert.match(await irene({ 'maybegone:Grandpa': '2026-11-30' })("When is Grandpa's birthday?"), /June 18/);
});

test('"my husband" is no neighbor\'s husband', async () => {
  const post = (text: string) => small({ notes: [['2024-03-03', text]] })('Who is my husband?');
  assert.equal(await post("My neighbor's husband repairs old clocks. I could listen to them all day."), '? I haven’t said who my husband is. I can say it on that person’s page.');
});

test('my last period, with and without one here', async () => {
  assert.equal(await irene()('When did my last period start?'), '? Nothing here says so.');
  assert.equal(await small({ periods: ['2026-10-28', '2026-11-25'] })('When did my last period start?'), 'My last period here started on Wednesday, November 25, 2026.');
});

test('jobs: only a year, a hard day in the first weeks, a new title, and leaving', async () => {
  const years = small({ work: [['2014', 'Started as Assistant at Brooks Prints'], ['2015', 'Left Brooks Prints']] });
  await each(years, [['How long did I work at Brooks Prints?', 'From 2014 to 2015. The months aren\'t here.'], ['How long ago did I quit Brooks Prints?', 'In 2015. The month isn\'t here.']]);
  const nordlicht: [string, string][] = [['2016-04', 'Started as Intern at Nordlicht Press'], ['2017-08', 'Left Nordlicht Press']];
  const long = 'One year and five months, from April 2016 to August 2017.';
  for (const diary of [[['2016-04-20', 'Started work late, my back was in pain again.']], [['2016-03-10', 'Started work at nine, a quiet day in the library.']]] as [string, string][][]) assert.equal(await small({ work: nordlicht, diary })('How long did I work at Nordlicht Press?'), long, diary[0][1]);
  assert.equal(await small({ work: [['2016-04', 'Started as Intern at Nordlicht Press'], ['2016-11', 'Left Nordlicht Press'], ['2016-11', 'Started as Editor at Nordlicht Press'], ['2017-08', 'Left Nordlicht Press']] })('How long did I work at Nordlicht Press?'), long);
  for (const verb of ['leave', 'quit']) assert.match(await irene()(`How long ago did I ${verb} Studio Kran?`), /^Two years and seven months ago, in May 2024\./, verb);
  await each(irene(), [['why did I quit Corner Books', '? Nothing here says so.'], ['why did I quit Lumen Studio', '? Nothing here says so.'], ['why did I quit Studio Kran', /^On May 27, 2024 I wrote: Last week at the studio\./]]);
});

test('birthdays: mine from the day I was born, and a mother-in-law is not my mother', async () => {
  assert.match(await small({ notes: [['1992-03-08', 'I was born']] })('When is my birthday?'), /March 8/);
  assert.equal(await irene()("When is my mother-in-law's birthday?"), "? My mother-in-law's birthday isn't in my data.");
});

test('my diary on one day, and where I went with an address among my people', async () => {
  for (const question of ['What did I write in my diary on May 27, 2024?', 'What did I write on May 27, 2024?']) assert.match(await irene()(question), /Last week at the studio/, question);
});

test('homes: a line with the word "live" is not where I live, and a move is mine', async () => {
  const homes: ToldHome[] = [
    { place: 'Berlin', from: '2019-01', until: '2020-06' }, { place: 'Leipzig', from: '2020-07', until: '2020-12' }, { place: 'Berlin', from: '2021-01', until: '2022-12' },
    { place: 'Leipzig', from: '2023-01', until: '2025-03' }, { place: 'Berlin', from: '2025-04', until: '' },
  ];
  const ask = small({ homes, notes: [['2026-11-20', 'My new poster is ready: a fox who lives in a teapot.'], ['2022-05-02', 'Leo moved to Berlin', 'His boxes are still in the hall.']], people: ['Leo Hart'] });
  await each(ask, [
    ['Where do I live?', "I've lived in Berlin since April 2025."],
    ['where do i live now', "I've lived in Berlin since April 2025."],
    ['What city do I live in?', "I've lived in Berlin since April 2025."],
    ['When did I move to Leipzig?', 'I moved to Leipzig in July 2020, and again in January 2023.'],
    ['How long did I live in Leipzig?', /^Two years and three months, from January 2023 to March 2025\. And before that from July 2020 to December 2020\.$/],
  ]);
  assert.equal(await irene()('When did I move to Berlin?'), 'My data begins in January 2019, when Berlin was already my home.');
});

/** The app's made-up life with something else in its file. */
type Sample = { photos: [id: string, day: string][]; files: { located: [string, [string, number][]][]; countries: [string, string][]; people: [string, object][]; read: [string, number][]; held: [string][] } };
function changed(change: (data: Sample) => void) {
  const data = JSON.parse(read('../src/data/sample-life.json').toString('utf8')) as Sample;
  change(data);
  const made = sampleFromJson(data);
  const built = buildLife(made.photos, [], [], towns, made.files);
  const at = lifeToAsk({ life: built, files: made.files, notes: [], mine: {}, today: TODAY, name: 'Irene Brooks', records: records(made.files, built), pairs: pairs(made.files) });
  return async (question: string) => say((await firstAnswer(question, at)).reply);
}

test('where I was: a month with no photo says so, the file knows the country, and an address is no place', async () => {
  const august = 'Where was I in August 2025?';
  assert.equal(await irene()(august), 'In August 2025 I took no trips; home was Berlin.');
  assert.equal(await changed((data) => { data.photos = data.photos.filter(([, day]) => !day.startsWith('2025-08')); })(august), 'Nothing here says where I was in August 2025. Home was Berlin.');
  const countries = 'How many countries have I been to?';
  assert.match(await changed(({ files: f }) => { f.located.push(['Toledo', [['2023-09-12', 2], ['2023-09-13', 1]]]); f.countries = [['Toledo', 'Spain']]; })(countries), /^I went to 5 countries on my trips: Poland, Portugal, Turkey, Spain and Japan\./);
  assert.match(await changed(({ files: f }) => { f.located.push(['Boston', [['2023-09-12', 2]]], ['Pine Hollow Mill', [['2023-09-14', 2]]]); f.countries = [['Boston', 'United States'], ['Pine Hollow Mill', 'USA']]; })(countries), /^I went to 5 countries on my trips: Poland, Portugal, Turkey, United States and Japan\./);
  const vienna = await changed(({ files: f }) => { f.located.push(['Vienna', [['2023-09-12', 2], ['2023-09-13', 1]]]); f.people.push(['vienna@hotel.example', { first: '2023-08-02', last: '2023-08-02', messages: 3, mine: 3 }]); })('When was I in Vienna?');
  assert.equal(vienna, 'I was in Vienna from Sep 12 to 13, 2023.');
});

test('jobs from another program are not said to be from LinkedIn', async () => {
  const other = changed(({ files: f }) => { f.read = f.read.map(([what, n]) => [what === 'LinkedIn positions' ? 'jobs' : what, n]); f.held = f.held.filter(([what]) => what !== 'LinkedIn positions'); });
  for (const question of ['Where do I work?', 'Who am I?']) {
    assert.match(await irene()(question), /LinkedIn says I work at Lumen Studio/, question);
    assert.doesNotMatch(await other(question), /LinkedIn/, question);
  }
});
