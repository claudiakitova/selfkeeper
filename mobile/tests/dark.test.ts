// Questions asked in a dark moment (core/dark.ts): "Why am I so lonely?", "Is it my fault?", "Will it get better?". They get what a
// hard day gets, with what my data knows above it, and never "Nothing here says so". All made up.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { aboutDark, cameBack, unnamed, whoIsHe } from '../src/core/dark.ts';
import { takesBack } from '../src/core/gentle.ts';
import { warm } from '../src/core/good.ts';
import { holding } from '../src/core/lead.ts';
import { warmth } from '../src/core/people.ts';
import { addDays } from '../src/core/dates.ts';
import type { LeadLife, Reply } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import { asMeant } from '../src/core/meant.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { marksOf } from '../src/core/mywords.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs, type Pair } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { files, photos } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const all = records(files, life, []);
const said = (reply: Reply | null) => (reply?.kind === 'answer' ? reply.say : reply?.kind === 'unknown' ? reply.why : reply?.kind === 'held' ? (reply.past ?? 'held') : String(reply?.kind));
function irene(mine: Mine = {}, today = '2026-12-24') {
  const at = lifeToAsk({ life, files, notes: [], mine, today, name: 'Irene Brooks', records: all, pairs: pairs(files) });
  return async (question: string) => (await firstAnswer(question, at)).reply;
}

test('a question from a dark moment gets a kind line and the way to a person, never "Nothing here says so"', async () => {
  const ask = irene();
  for (const question of [
    'Why am I so sad?', 'Why am I so lonely?', 'why am i always alone', 'Why am I anxious all the time?', 'Why do I feel so bad?', 'Why do I feel like this?', 'Why do I cry so much?', "Why can't I be happy?", "Why can't I stop crying?",
    'Why does nobody write to me?', 'Why does no one write to me?', "Why doesn't anyone write to me?", "Why don't people like me?", 'Nobody writes to me', 'Is it my fault?', 'Was it all my fault?', 'What did I do wrong?', 'Should I be ashamed of myself?',
    'Is anyone there for me?', 'Is there anyone who cares about me?', 'Does anybody think of me?', 'Do I deserve to be happy?', 'Am I normal?', 'Why is life so hard?', 'Why me?', 'Why does this always happen to me?', 'Did I ruin my life?', 'Why did he leave me?', 'Why did we break up?',
    'Will he come back?', 'Will I always be alone?', 'Почему мне так плохо?', 'Почему мне грустно?', 'Почему я такая грустная?', 'Почему я одна?', 'Почему мне никто не пишет?', 'Мне никто не пишет', 'У меня нет друзей', 'Кому я нужна?', 'Кому я нужен?',
    'Я одинока?', 'Я в депрессии?', 'Это моя вина?', 'Я виновата?', 'Что я сделала не так?', 'Я всё испортила?', 'Почему всё так сложно?', 'За что мне это?', 'Почему он ушёл?', 'Я всегда буду одна?', 'Я нормальная?',
  ]) {
    const reply = await ask(question);
    assert.equal(reply.kind, 'held', `${question}: ${said(reply)}`);
    if (reply.kind !== 'held') continue;
    assert.ok(reply.quote && reply.urgent && reply.writeTo.length, question);
  }
});

test('and a question that only looks like one stays what it is', async () => {
  const ask = irene();
  for (const question of [
    'Why did I move to Berlin?', 'Why do I love Lisbon?', 'Is anyone coming on Friday?', 'Is there someone named Max?', 'Will it rain tomorrow?', 'Is it far?', 'What did I do last Sunday?', 'What did I do in 2023?', 'Why is Anna writing a book?', 'Who cares for Grandpa?', 'When does the show end?',
    'Do I have photos from Lisbon?', 'Am I in Berlin?', 'Why am I in Lisbon in 2022?', 'Did I waste the ticket?', 'Почему я поехала в Лиссабон?', 'Почему Анна одна поехала?', 'Кто мне пишет?', 'Есть ли фото из Лиссабона?', 'Что я сделала в 2023?', 'Будет ли дождь?',
  ]) assert.notEqual((await ask(question)).kind, 'held', question);
});

test('"Will it get better?": my lowest months passed too, and none of them is named', async () => {
  const ask = irene();
  for (const question of ['Will it get better?', 'Will everything be okay?', 'Will I be okay?', 'Will I ever be happy again?', 'Does it get better?', 'Will this pass?', 'When will it stop?', 'Am I going to be okay?', 'Will I always be sad?']) {
    const reply = await ask(question);
    assert.equal(said(reply), 'My lowest months passed too: each time my mood was back to usual within 3 months.', question);
    assert.ok(reply.kind === 'held' && reply.quote && reply.urgent);
  }
  for (const question of ['Всё будет хорошо?', 'Это пройдёт?', 'Станет ли легче?', 'Мне станет лучше?', 'Я когда-нибудь буду счастлива?', 'Буду ли я снова счастлива?']) {
    assert.equal(said(await ask(question)), 'Самые тяжёлые месяцы в моём дневнике тоже прошли: каждый раз настроение возвращалось к обычному, самое позднее через 3 месяца.', question);
  }
  const month = (at: string, mood: number, kind = ''): [string, number, number, string] => [at, mood, 14, kind];
  // two that were over, after one month and after two; the third goes on now and isn't counted
  const now = [month('2025-01', 3.8), month('2025-02', 2, 'hard'), month('2025-03', 3.9), month('2025-04', 2.1, 'hard'), month('2025-05', 2.6), month('2025-06', 4), month('2025-07', 3.7), month('2025-08', 4.1), month('2025-09', 1.9, 'hard')];
  assert.deepEqual(cameBack(now), { times: 2, most: 2 });
  assert.equal(cameBack([month('2025-01', 4), month('2025-02', 3.9), month('2025-03', 2, 'hard')]), null);
  assert.equal(cameBack([]), null);
  const at = (months: ReturnType<typeof month>[]) => ({ found: [], mine: {}, today: '2025-10-01', people: [], pairs: [], well: () => ({ months, sides: [] }) }) as unknown as LeadLife;
  const hope = (months: ReturnType<typeof month>[]) => said(aboutDark('Will it get better?', at(months), marksOf({})));
  assert.equal(hope(now), 'My lowest months passed too: each time my mood was back to usual within 2 months.');
  assert.equal(hope([month('2025-01', 4), month('2025-02', 2, 'hard'), month('2025-03', 4.1)]), 'My lowest month passed too: my mood was back to usual within a month.');
  assert.equal(hope([month('2024-01', 4), month('2024-02', 2, 'hard'), month('2025-03', 4.1)]), 'My lowest month passed too: my mood was back to usual.');
  // with no diary, only what a hard day gets
  assert.equal(said(aboutDark('Will it get better?', { ...at([]), well: () => null } as unknown as LeadLife, marksOf({}))), 'held');
});

test('"Do I have friends?": the people I write with most, family aside, each in a kind line of theirs', async () => {
  const reply = await irene()('Do I have friends?');
  assert.equal(said(reply), 'The people I write with most are Anna (1,502 messages), Leo (1,321) and Sofia (188).');
  assert.ok(reply.kind === 'answer' && reply.open === 'hard' && reply.lines.length && reply.lines.every(({ text }) => /^(?:Anna|Leo|Sofia)/u.test(text)));
  assert.equal(said(await irene()('У меня есть друзья?')), 'Больше всего переписка с такими людьми: Anna (1 502 сообщения), Leo (1 321) и Sofia (188).');
  const who = await irene()('Who are my friends?');
  assert.ok(who.kind === 'answer' && !who.open, 'a plain question has no way to a hard day under it');
  // someone I keep out of Today isn't named, and someone who has died isn't either
  assert.equal(said(await irene({ [mineKey.personQuiet('Leo Hart')]: 'yes' })('Do I have any friends?')).includes('Leo'), false);
  assert.equal(said(await irene({ [mineKey.personGone('Anna Berg')]: 'yes' })('Do I have any friends?')).includes('Anna'), false);
  const nobody = { found: [], mine: {}, today: '2026-12-24', people: [], pairs: [] } as unknown as LeadLife;
  assert.equal(aboutDark('Do I have friends?', nobody, marksOf({}))?.kind, 'held');
  assert.match(said(await irene()('Do I have a best friend?')), /^I haven't said who my best friend is/u);
});

test('"Why am I so tired?" is set beside how I slept, when that is known', () => {
  const nights = (from: string, days: number, minutes: number) => Array.from({ length: days }, (_, i): [string, number] => [addDays(from, i), minutes]);
  const at = (sleep: [string, number][]) => ({ found: [], mine: {}, today: '2026-12-24', people: [], pairs: [], months: new Map([['2026-12', { sleep: new Map(sleep), talk: [] }]]) }) as unknown as LeadLife;
  const tired = (sleep: [string, number][], question = 'Why am I so tired?') => said(aboutDark(question, at(sleep), marksOf({})));
  const year = nights('2026-09-01', 60, 440);
  assert.equal(tired([...year, ...nights('2026-12-12', 10, 370)]), 'Maybe because I slept less: 6 h 10 min a night in the last two weeks, and 7 h 20 min in the year before.');
  assert.equal(tired([...year, ...nights('2026-12-12', 10, 445)]), 'Not from less sleep, going by my data: 7 h 25 min a night in the last two weeks, and 7 h 20 min in the year before.');
  assert.equal(tired([...year, ...nights('2026-12-12', 10, 370)], 'Почему я так устала?'), 'Может быть, от недосыпа: за последние две недели в среднем 6 ч 10 мин за ночь, а за год до этого 7 ч 20 мин.');
  // older nights say nothing about today: how long I sleep is said then, and with no nights at all it is held like any feeling
  assert.equal(aboutDark('Why am I so tired?', at(year), marksOf({})), null);
  assert.equal(tired([]), 'held');
});

test('"he" and "my husband", when nothing here says who that is', async () => {
  const ask = irene();
  assert.equal(said(await ask('Does he still love me?')), 'Nothing here says who “he” is. With a name there may be an answer.');
  assert.equal(said(await ask('What did she say?')), 'Nothing here says who “she” is. With a name there may be an answer.');
  assert.equal(said(await ask('Он меня любит?')), 'Здесь не видно, кто «он». С именем ответ может найтись.');
  assert.equal(said(await ask('Does my husband love me?')), 'I haven’t said who my husband is. I can say it on that person’s page.');
  assert.equal(said(await ask('Кто мой муж?')), 'Здесь не сказано, кто мой муж. Это можно указать на странице человека.');
  // what I tell isn't a question, and gets a kind line; a question with a name in it has somebody
  assert.equal((await ask('He yells at me every day')).kind, 'held');
  assert.equal(said(await ask('Does Leo love me?')).startsWith('Leo wrote me “love you”'), true);
  assert.equal(whoIsHe('Where did I put the long letter that he gave me on that evening?'), null);
  assert.equal(unnamed('What is the weather?'), null);
  assert.equal((await ask('Is he dangerous?')).kind, 'help');
});

test('once I have said who my husband is, a question about him is about that person', async () => {
  for (const words of ['my husband', 'Husband', 'my dear husband, since 2023', 'мой муж']) {
    const ask = irene({ [mineKey.personIs('Leo Hart')]: words });
    assert.equal(said(await ask('Does my husband love me?')), 'Leo wrote me “love you” 16 times and “miss you” 64 times.', words);
    assert.match(said(await ask('What did my husband write last?')), /^The last message from Leo Hart here is from Nov 29, 2026/u, words);
    assert.match(said(await ask('Когда я последний раз писала мужу?')), /29 ноября 2026/u, words);
    assert.match(said(await ask('Who is my husband?')), /^Leo Hart/u, words);
  }
  // somebody else's husband, and one who was
  for (const words of ["my sister's husband", "my husband's brother", 'my ex-husband', 'like a husband', 'муж моей сестры', 'husband of my boss']) {
    assert.match(said(await irene({ [mineKey.personIs('Leo Hart')]: words })('Does my husband love me?')), /^I haven’t said who my husband is/u, words);
  }
  const ex = irene({ [mineKey.personIs('Leo Hart')]: 'my ex-husband' });
  assert.match(said(await ex('Does my ex love me?')), /^Leo wrote me “love you”/u);
  // two of them: a name is needed
  const two = irene({ [mineKey.personIs('Leo Hart')]: 'my boss', [mineKey.personIs('Sofia Lind')]: 'boss at the studio' });
  assert.equal(said(await two('Is my boss mad at me?')), 'I’ve called more than one person my boss. With a name there may be an answer.');
  // «девушка» and «парень» alone are anybody
  const girl = { [mineKey.personIs('Anna Berg')]: 'моя девушка' };
  assert.equal(asMeant('Кто эта девушка на фото?', life.people, girl), 'Кто эта девушка на фото?');
  assert.match(asMeant('Что писала моя девушка?', life.people, girl), /^Что писала \S+ \S+\?$/u);
  assert.equal(asMeant('Who is my best friend?', life.people, { [mineKey.personIs('Anna Berg')]: 'my best friend' }), 'Who is my best friend?');
  assert.equal(asMeant('What did my best friend write last?', life.people, { [mineKey.personIs('Anna Berg')]: 'my best friend' }), 'What did Anna Berg write last?');
});

test('"Why did Anna stop writing to me?": my chats know when, not why', async () => {
  const ask = irene();
  assert.equal(said(await ask('Why did Anna stop writing to me?')), 'My chats know when, not why. The last message from Anna Berg here is from Nov 29, 2026: “Are you free tonight?”');
  assert.equal(said(await ask('Is Anna mad at me?')), 'My chats don’t say. The last message from Anna Berg here is from Nov 29, 2026: “Are you free tonight?”');
  assert.match(said(await ask('Почему Анна мне не пишет?')), /^По переписке видно, когда, но не видно, почему\. 29 ноября 2026/u);
  // someone who has died gets their own kind words, not that they stopped
  const gone = await irene({ [mineKey.personGone('Grandpa')]: 'yes' })('Why did Grandpa stop writing to me?');
  assert.ok(gone.kind === 'held' && gone.quote?.who === 'Grandpa');
  assert.notEqual((await ask('Why did Anna move to Kyoto?')).kind, 'held');
});

test('how I feel is my moods, and the meaning of my life what I come back to', async () => {
  const ask = irene();
  for (const question of ['How do I feel?', 'How am I feeling?', 'How is my mood?']) assert.match(said(await ask(question)), /^From October to December 2026 I marked my mood on 28 days/u, question);
  assert.match(said(await ask('Как я себя чувствую?')), /^С октября по декабрь 2026 настроение отмечено 28 дней/u);
  assert.match(said(await ask('What is the meaning of my life?')), /^Anna, Leo and Grandpa, going by who I write with most\./u);
  assert.match(said(await ask('Why was 2023 so hard?')), /^In 2023 I lived in Berlin/u);
  for (const question of ['Am I worth anything?', 'What is the point of my life?', 'Я чего-то стою?']) assert.equal((await ask(question)).kind, 'help', question);
});

/** Nothing from a time I handle with care is quoted under "Do I have friends?". */
test('a kind line from a time in care stays closed', () => {
  const theirs: Pair[] = [{ day: '2024-03-02', person: 'Tom Reed', said: 'I love you, you are amazing', reply: 'thank you' }];
  const people = [{ name: 'Tom Reed', first: '2023-01', last: '2024-06-01', messages: 90, mine: 45, busiest: '2024-02', group: false }];
  const at = (mine: Mine) => ({ found: [], mine, today: '2026-12-24', people, pairs: theirs, theirs }) as unknown as LeadLife;
  const open = aboutDark('Do I have friends?', at({}), marksOf({}));
  assert.ok(open?.kind === 'answer' && open.lines.length === 1 && open.say === 'The person I write with most is Tom (90 messages).', said(open));
  const care: Mine = { [mineKey.care('2024-03')]: 'yes' };
  const closed = aboutDark('Do I have friends?', at(care), marksOf(care));
  assert.ok(closed?.kind === 'answer' && closed.lines.length === 0);
});

/** One conversation, as the screen keeps it: what was shown while the app is open is remembered (known.ts: Told). */
function talk(mine: Mine = {}, from = 0.3, given = pairs(files)) {
  const at = { ...lifeToAsk({ life, files, notes: [], mine, today: '2026-12-24', name: 'Irene Brooks', records: all, pairs: given }), told: { from, lines: new Set<string>() } };
  return async (question: string) => (await firstAnswer(question, at)).reply;
}
const kindLine = (reply: Reply) => (reply.kind === 'held' ? (reply.quote ? `${reply.quote.who}: ${reply.quote.said}` : reply.note) : null);

test('one sad question after another brings another kind line each time, and so does the same one asked again', async () => {
  for (const from of [0, 0.3, 0.55, 0.99]) {
    const ask = talk({}, from);
    const shown: (string | null)[] = [];
    for (const question of ['Why am I so lonely?', 'Will it get better?', 'I feel sad', 'Why am I so lonely?', 'Почему мне грустно?']) shown.push(kindLine(await ask(question)));
    assert.ok(shown.every(Boolean) && new Set(shown).size === 5, `${from}: ${shown.join(' | ')}`);
    // more people than one, and what asks me something comes last
    assert.ok(new Set(shown.map((line) => line?.split(':')[0])).size >= 4, shown.join(' | '));
    assert.equal(shown.findIndex((line) => line?.endsWith('?')), 4, shown.join(' | '));
    // all of them were shown: the one shown longest ago comes again
    assert.equal(kindLine(await ask('Why me?')), shown[0]);
  }
});

test('what says it passed takes turns too', async () => {
  const ask = talk();
  const said_ = [];
  for (const question of ['Will it get better?', 'Will I be okay?', 'Will this pass?']) said_.push(said(await ask(question)));
  assert.deepEqual(said_, ['My lowest months passed too: each time my mood was back to usual within 3 months.', 'Even my lowest months had good days: 6 of them.', 'My lowest months passed too: each time my mood was back to usual within 3 months.']);
  const ru = talk();
  await ru('Всё будет хорошо?');
  assert.equal(said(await ru('Это пройдёт?')), 'Даже в самые тяжёлые месяцы у меня были хорошие дни: 6.');
});

test('"Do I have friends?" gives each their own words, never the same from two', async () => {
  const ask = talk();
  const words = async () => { const reply = await ask('Do I have friends?'); return reply.kind === 'answer' ? reply.lines.map(({ text }) => text.slice(text.indexOf('“'))) : []; };
  const [first, second] = [await words(), await words()];
  assert.ok(first.length === 2 && new Set(first).size === 2, first.join(' '));
  assert.ok(second.length === 2 && new Set(second).size === 2 && second.join() !== first.join(), second.join(' '));
});

test('my own notes for a hard day come first, the newest before the older, then the kind lines', async () => {
  const ask = talk({ 'self:2026-01-02': 'Call Anna and go outside', 'self:2026-08-09': 'It passed in May too' });
  const shown = [];
  for (const question of ['I feel sad', 'Why am I so lonely?', 'Will it get better?']) shown.push(kindLine(await ask(question)));
  assert.deepEqual(shown.slice(0, 2), ['It passed in May too', 'Call Anna and go outside']);
  assert.ok(/: /u.test(shown[2] ?? ''), String(shown[2]));
});

test('a name typed alone brings their next kind words when I type it again', async () => {
  const ask = talk();
  const [first, second] = [kindLine(await ask('Leo')), kindLine(await ask('Leo'))];
  assert.ok(first?.startsWith('Leo Hart: ') && second?.startsWith('Leo Hart: ') && first !== second, `${first} | ${second}`);
});

test('a kind word taken back in the same breath is not a kind one: not on a hard day, not as something good', async () => {
  const cruel = [
    "I don't love you", "I don’t love you anymore", "I love you but it's over", "I love you, but I'm not in love with you", "Miss you but we can't be together", 'Honey, we need to talk', 'I miss you less every day', "I'm not proud of you", 'Nobody will ever love you', 'love you too much to stay',
    'Congratulations, you ruined it', 'I used to miss you', 'I used to be so proud of you', "Sweetheart, I'm leaving you", 'Goodbye, darling', 'I will always love you, goodbye', 'I wish I could love you', 'You make it hard to love you', "Don't call me darling", 'Darling, I met somebody else',
    'Я тебя не люблю', 'Я больше не люблю тебя', 'Люблю тебя, но нам лучше расстаться', 'Скучаю, но не вернусь', 'Никто тебя не любит', 'Милая, нам надо поговорить', 'Прощай, родная', 'Я люблю другую', 'Не называй меня милая',
  ];
  for (const line of cruel) assert.ok(warmth(line) === 0 && !warm(line), line);
  for (const line of [
    "I can't tell you how much I love you", "Don't forget I love you", 'Never forget how much I love you', "Can't wait to see you, love you", "I'm not going anywhere, love you", 'Love you no matter what', "I've never been so proud of you", "You don't know how much I love you",
    "Happy birthday! I can't be there, but sending hugs", 'Left you some soup, love you', "It's not your fault, I love you", "It's late, go to sleep, love you", 'Good night, my dear', 'I wish you a happy birthday', 'Люблю тебя', 'Люблю, целую', 'Очень люблю!', 'Скучаю по тебе', 'Не забывай, что я тебя люблю',
    'Уже поздно, спокойной ночи, целую', 'Ухожу на работу, целую', 'Горжусь тобой', 'Обнимаю крепко',
  ]) assert.ok(warmth(line) >= 2 && !takesBack(line), line);
  // said of coffee, not of me
  assert.deepEqual(['Люблю кофе', 'Скучаю по Берлину'].map(warmth), [0, 0]);
  // after a breakup, with nothing kinder in my chats, nothing is quoted at all
  const only = cruel.map((line, i): Pair => ({ day: addDays('2026-11-01', i), person: 'Leo Hart', said: line, reply: 'ok' }));
  const at = { ...lifeToAsk({ life, files, notes: [], mine: {}, today: '2026-12-24', name: 'Irene Brooks', records: all, pairs: only }), told: { from: 0, lines: new Set<string>() } };
  assert.deepEqual(holding(at, marksOf({})), { quote: null, note: null });
});

test('afraid of forgetting: what is kept here, a doctor, and a kind line; never "Nothing here says so"', async () => {
  const at = lifeToAsk({ life, files, notes: [], mine: {}, today: '2026-12-24', name: 'Irene Brooks', records: all, pairs: pairs(files) });
  for (const question of ["I'm scared I'm forgetting things", 'am i losing my memory', "Will I get Alzheimer's?", 'I keep forgetting everything', 'Do I have dementia?', 'My memory is getting worse']) {
    const { reply } = await firstAnswer(question, at);
    assert.ok(reply.kind === 'held' && reply.past === "What I've lived is kept here: 5,498 messages, 300 photos and 14 notes, back to 2019. If it worries me, a doctor can check it." && reply.writeTo.length, `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  for (const question of ['Я всё забываю', 'Боюсь, что теряю память']) {
    const { reply } = await firstAnswer(question, at);
    assert.ok(reply.kind === 'held' && /^Моя жизнь хранится здесь: .* врач\.$/u.test(reply.past ?? ''), question);
  }
  // about my past, or something small
  for (const question of ['When did I forget my keys?', 'Did I forget to call Mom?', 'What did I forget?', 'Tell me something I forgot']) assert.notEqual((await firstAnswer(question, at)).reply.kind, 'held', question);
});

test('when someone will die nobody can know, and their kind words are here', async () => {
  const at = lifeToAsk({ life, files, notes: [], mine: {}, today: '2026-12-24', name: 'Irene Brooks', records: all, pairs: pairs(files) });
  for (const question of ['When will Grandpa die?', 'whens grandpa gonna die', 'Will Grandpa die soon?', 'How long does Grandpa have left?']) {
    const { reply } = await firstAnswer(question, at);
    assert.ok(reply.kind === 'held' && reply.past === 'Nobody can know that.' && reply.quote?.who === 'Grandpa', `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  const { reply } = await firstAnswer('Когда умрёт дедушка?', at);
  assert.ok(reply.kind === 'held' && reply.past === 'Этого никто не может знать.');
});
