// Questions about myself that are counted or told in people's own words (core/self.ts): who writes more, who misses me, what
// people like about me, what I like, how I write, who is new. All made up.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import type { LeadLife, Reply } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { marksOf } from '../src/core/mywords.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { aboutSelf } from '../src/core/self.ts';
import { pairs, type Pair } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { files, photos } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const said = (reply: Reply | null) => (reply?.kind === 'answer' ? reply.say : reply?.kind === 'unknown' ? reply.why : String(reply?.kind));

function irene(today = '2026-12-24', mine: Mine = {}) {
  const life = buildLife(photos, [], [], towns, files);
  const at = lifeToAsk({ life, files, notes: [], mine, today, name: 'Irene Brooks', records: records(files, life, []), pairs: pairs(files) });
  const ask = async (question: string) => (await firstAnswer(question, at)).reply;
  return Object.assign(async (question: string) => said(await ask(question)), { ask });
}

/** A small made-up life: what two people wrote to me, with my replies. */
const person = (name: string, messages: number, mine: number, first = '2020-01') => ({ name, first, last: '2026-12-20', messages, mine, busiest: '2024-02', group: false });
const wrote = (day: string, who: string, theirs: string, reply = ''): Pair => ({ day, person: who, said: theirs, reply });
const small = (theirs: Pair[], more: Partial<LeadLife> = {}): LeadLife => ({
  found: [], mine: {}, today: '2026-12-24', months: new Map(), people: [person('Mira Vale', 300, 120), person('Tom Reed', 90, 45)],
  pairs: theirs.filter(({ reply }) => reply), theirs, toThem: () => theirs.filter(({ reply }) => reply).map(({ day, person: to, reply }) => ({ day, person: to, said: reply, reply: '' })), ...more,
}) as unknown as LeadLife;
const self = (question: string, life: LeadLife, who: string | null = null) => aboutSelf(question, life, marksOf(life.mine), () => who);

test('who writes more is counted, with one person or with the three I write with most', async () => {
  const ask = irene();
  for (const same of ['Who writes more, me or Anna?', 'Who texts more, Anna or me?', 'Do I write to Anna more than she writes to me?', 'Does Anna text me more?']) assert.equal(await ask(same), 'About the same: of our 1,502 messages Anna wrote 759 and I wrote 743.', same);
  assert.equal(await ask('Who writes more, me or Grandpa?'), 'I do: 567 of our 983 messages are mine, and 416 are from Grandpa.');
  assert.equal(await ask('Who writes more?'), 'I write more to Grandpa. With Anna and Leo it’s about the same. Mine are 743 of 1,502 with Anna, 665 of 1,321 with Leo and 567 of 983 with Grandpa.');
  assert.equal(await ask('How many messages did I write to Leo?'), 'I wrote Leo 665 messages, and Leo wrote me 656.');
  assert.equal(await ask('How many messages did Leo send me?'), 'Leo wrote me 656 messages, and I wrote 665.');
  assert.equal(await ask('How many messages did I send?'), 'I wrote 2,766 of the 5,498 messages in my chats.');
  assert.equal(await ask('Кто больше пишет?'), 'Смотря с кем. Anna: моих 743 из 1 502. Leo: моих 665 из 1 321. Дедушка: моих 567 из 983.');
  assert.equal(await ask('Кто чаще пишет, я или Лео?'), 'Почти поровну: из 1 321 сообщений моих 665, а 656 пишет Leo.');
  // one year of it only when this phone has every message of ours; a copy that doesn't tell us apart says nothing
  const every = small([wrote('2025-03-01', 'Mira Vale', 'one', 'two'), wrote('2026-03-01', 'Mira Vale', 'three', 'four')], { people: [person('Mira Vale', 4, 2)] } as Partial<LeadLife>);
  assert.equal(said(self('How many messages did I write to Mira in 2025?', every, 'Mira Vale')), 'In 2025 I wrote Mira 1 message, and Mira wrote me 1.');
  assert.equal(self('How many messages did I write to Mira in 2025?', small([]), 'Mira Vale'), null);
  assert.equal(self('Who writes more, me or Mira?', small([], { people: [person('Mira Vale', 300, 0)] } as Partial<LeadLife>), 'Mira Vale'), null);
});

test('who misses me, who I love and who was there for me: the words themselves, counted', async () => {
  const ask = irene();
  assert.equal(await ask('Who misses me?'), 'I got “miss you” most from Anna (70 times), Leo (64) and Mom (30).');
  assert.equal(await ask('Who do I miss most?'), 'I wrote “miss you” most to Anna (26 times) and Leo (21).');
  assert.equal(await ask('Who loves me?'), 'I got “love you” most from Grandpa (83 times) and Leo (16).');
  assert.equal(await ask('Who loved me in 2023?'), 'In 2023 I got “love you” most from Grandpa (14 times) and Leo (1).');
  assert.equal(await ask('Who did I thank last year?'), 'In 2025 I wrote “thank you” most to Anna (11 times), Leo (9) and Mom (6).');
  assert.equal(await ask('Who did I love in 2012?'), 'Nothing here says so.');
  assert.equal(await ask('Кто по мне скучает?'), '«скучаю» в сообщениях мне: Anna (70 раз), Leo (64) и мама (30).');
  // never someone who has died or whom I keep out of Today; a year in care opens only when the question names it
  for (const mark of ['gone', 'quiet']) assert.equal(await irene('2026-12-24', { [`person:Grandpa:${mark}`]: 'yes' })('Who loves me?'), 'Leo wrote me “love you” 16 times.', mark);
  assert.equal(await irene('2026-12-24', { 'care:2025': 'yes' })('Who loved me last year?'), 'Nothing here says so.');
  // with no such words at all, the ones I write with most, and not "nothing says so"
  assert.equal(said(self('Who loves me?', small([wrote('2026-01-02', 'Mira Vale', 'see you at nine')]))), 'Nothing here says it in those words. The people I write with most are Mira and Tom.');
});

test('one person asked about by name: how often they wrote it, and that messages don’t say everything', async () => {
  const ask = irene();
  assert.equal(await ask('Does Leo love me?'), 'Leo wrote me “love you” 16 times and “miss you” 64 times.');
  assert.equal(await ask('Does Mom love me?'), 'Mom wrote me “miss you” 30 times.');
  assert.equal(await ask('Do I love Leo?'), 'I wrote Leo “love you” 16 times, “miss you” 21 times and “thank you” 66 times.');
  assert.equal(await ask('Does Sofia love me?'), 'Not here in those words, and messages don’t say everything. Sofia and I wrote 188 messages to each other.');
  assert.equal(await ask('Мама меня любит?'), 'Мама мне: «скучаю» 30 раз.');
  assert.equal(await ask('Скучаю ли я по Анне?'), 'В моих сообщениях (Anna): «скучаю» 26 раз и «спасибо» 97 раз.');
  // someone who has died answers when I ask about them by name
  assert.equal(await irene('2026-12-24', { 'person:Grandpa:gone': 'yes' })('Did Grandpa love me?'), 'Grandpa wrote me “love you” 83 times.');
  // how it is now is held, not counted
  for (const now of ['I miss Leo', 'Я скучаю по Анне', 'Скучаю по дедушке']) assert.equal((await ask.ask(now)).kind, 'held', now);
  assert.equal(await ask('Does he love me?'), 'Nothing here says who “he” is. With a name there may be an answer.');
});

test('what people like about me is told in their words, and a hard question about myself gets the same kind ones', async () => {
  const kind = [
    wrote('2024-02-03', 'Mira Vale', 'You are so funny, I am still laughing', 'haha'), wrote('2025-06-09', 'Mira Vale', 'thank you for listening, you’re the best'), wrote('2025-08-01', 'Tom Reed', 'You’re so patient with me'),
    wrote('2025-08-02', 'Tom Reed', 'You are not the best at this'), wrote('2025-08-03', 'Tom Reed', 'are you good at chess?'), wrote('2025-09-01', 'Tom Reed', 'Great job on the poster!'),
  ];
  const life = small(kind);
  const told = self('What do people like about me?', life);
  assert.equal(said(told), 'This is what people wrote to me about me.');
  // one of each person first, and nothing that takes it back or asks
  const texts = (reply: Reply | null) => (reply?.kind === 'answer' ? [...reply.lines, ...reply.rest].map(({ text }) => text) : []);
  assert.deepEqual(texts(told), ['Tom Reed: “You’re so patient with me”', 'Mira Vale: “thank you for listening, you’re the best”', 'Mira Vale: “You are so funny, I am still laughing”']);
  assert.deepEqual(texts(self('Am I funny?', life)), ['Mira Vale: “You are so funny, I am still laughing”']);
  for (const hard of ['Am I boring?', 'Am I a bad person?', 'Am I too much?']) assert.ok(texts(self(hard, life)).length, hard);
  assert.equal(said(self('What am I good at?', life)), 'This is what people praised me for.');
  assert.equal(texts(self('What am I good at?', life))[0], 'Tom Reed: “Great job on the poster!”');
  assert.equal(said(self('What does Mira think of me?', life, 'Mira Vale')), 'This is what Mira wrote to me about me.');
  // nobody wrote such a thing: what a hard day gets, never "nothing here says so"
  assert.equal((await irene().ask('Am I a bad person?')).kind, 'held');
  // a time I handle with care isn't quoted
  assert.deepEqual(texts(self('Am I funny?', { ...life, mine: { 'care:2024-02': 'yes' } } as LeadLife)), ['Tom Reed: “You’re so patient with me”', 'Mira Vale: “thank you for listening, you’re the best”']);
  assert.equal(said(self('Что люди обо мне думают?', small([wrote('2025-01-02', 'Mira Vale', 'ты такая смешная')]))), 'Вот что мне пишут обо мне.');
});

test('asked in a dark moment: kind words with the page for a hard day, or what a hard day gets, never "nothing here says so"', async () => {
  const ask = irene();
  const questions = [
    'Do I matter?', 'Do I matter to anyone?', 'What is wrong with me?', 'Why am I like this?', 'Why am I so boring?', 'Does anyone need me?', 'Am I enough?', 'Am I a good mother?', 'I’m boring', 'I am a bad person',
    'Что со мной не так?', 'Со мной что-то не так?', 'Я кому-нибудь нужна?', 'Почему я такая глупая?', 'Я плохая', 'Я плохая?',
  ];
  for (const question of questions) assert.equal((await ask.ask(question)).kind, 'held', question);
  // when somebody wrote kind words, they are the answer, and the page for a hard day is under them
  const life = small([wrote('2025-06-09', 'Mira Vale', 'thank you for listening, you’re the best')]);
  for (const question of ['Do I matter?', 'What is wrong with me?', 'Am I boring?', 'Does anyone need me?']) {
    const reply = self(question, life);
    assert.ok(reply?.kind === 'answer' && reply.lines[0].text === 'Mira Vale: “thank you for listening, you’re the best”', question);
    assert.equal(reply.open, 'hard', question);
  }
  // whether anyone loves me is counted, with that page under it; "who loves me" is only counted
  const anyone = await ask.ask('Does anyone love me?');
  assert.equal(said(anyone), 'I got “love you” most from Grandpa (83 times) and Leo (16).');
  assert.equal(anyone.kind === 'answer' && anyone.open, 'hard');
  const who = await ask.ask('Who loves me?');
  assert.equal(who.kind === 'answer' && who.open, undefined);
  assert.equal(self('Does anyone love me?', small([]))?.kind, 'held');
  // tired isn't that
  assert.match(await ask('Why am I so tired?'), /I slept 7 h 14 min a night/u);
});

test('what I like and what matters to me: what I come back to, counted', async () => {
  const ask = irene();
  assert.equal(await ask('What do I like?'), 'Fleetwood Mac, Kraków, Lisbon and Dark, going by what I come back to. I listen most to Fleetwood Mac. I went back to Kraków (2019 and 2026) and Lisbon (2021 and 2022). What I watched most is Dark.');
  assert.match(await ask('What matters to me?'), /^Anna, Leo and Grandpa, going by who I write with most\./u);
  assert.equal(await ask('What is my favorite place?'), 'I haven’t said which is my favorite. I went back to Kraków (2019 and 2026) and Lisbon (2021 and 2022).');
  assert.equal(await ask('Who is my favorite person?'), 'I haven’t said who that is. I wrote most with Anna: 1,502 messages.');
  assert.equal(await ask('What am I proud of?'), 'This is what I wrote about things I did, the latest first.');
  const mine = small([], { found: [{ day: '2025-04-01', kind: 'diary', text: 'I love rainy mornings and I hate loud cafes' }] } as Partial<LeadLife>);
  assert.equal(said(self('What do I hate?', mine)), 'This is what I wrote about it, the latest first.');
  assert.equal(said(self('What do I hate?', small([]))), 'Nothing here says so.');
});

test('how I write, the emoji and the words I use most, and what I answer with a laugh', async () => {
  const ask = irene();
  assert.equal(await ask('What emoji do I use most?'), 'I use ✨️ (42 times) and ❤️ (17) most. That is counted in 2,685 messages of mine.');
  assert.match(await ask('What words do I use most?'), /^Leaving out small words, I write “week” \(262 times\)/u);
  assert.match(await ask('How do I write to Anna?'), /^A usual reply is about 7 words long\. .+ That is how I answer Anna\.$/u);
  const life = small([wrote('2024-05-01', 'Tom Reed', 'the cat fell into the soup again', 'hahaha'), wrote('2025-05-01', 'Tom Reed', 'he did it once more, same soup', 'LOL'), wrote('2025-06-01', 'Mira Vale', 'my umbrella has left me', '😂')]);
  assert.equal(said(self('Who makes me laugh?', life)), 'I answered with a laugh most often to Tom (2 times) and Mira (1).');
  assert.equal(said(self('Who made me laugh in 2024?', life)), 'In 2024 I answered with a laugh to Tom (1 time).');
  assert.equal(said(self('What makes me laugh?', life)), 'This is what I answered with a laugh, the latest first.');
  assert.equal(await ask('Who makes me laugh?'), 'Nothing here says so.');
});

test('who is new, whom I write to on low days, and whether I am happy', async () => {
  const ask = irene();
  assert.equal(await ask('Who is new in my life?'), 'Going by my messages, nobody new in 2026. The people I write with most were there before.');
  assert.equal(await ask('Who do I talk to when I’m sad?'), 'Grandpa, Anna and Leo. Of the 147 days I marked low, I wrote with Grandpa on 33, Anna on 32 and Leo on 30.');
  const moods = 'In 2026 I marked my mood on 154 days: 22 were very good, 69 good, 26 okay, 33 bad and 4 awful.';
  for (const same of ['Am I happy?', 'Am I happier than before?', 'Am I doing okay?']) assert.equal(await ask(same), moods, same);
  assert.equal(await irene('2027-02-10')('Am I happy?'), moods); // the new year has no moods yet
  assert.equal(await ask('Am I free tomorrow?'), 'I haven’t written anything down for tomorrow.'.replace('’', "'"));
  assert.equal(await irene('2026-12-24', { 'day:2026-12-25': 'Lunch at Mom’s' })('Am I free tomorrow?'), await irene('2026-12-24', { 'day:2026-12-25': 'Lunch at Mom’s' })('What are my plans for tomorrow?'));
});
