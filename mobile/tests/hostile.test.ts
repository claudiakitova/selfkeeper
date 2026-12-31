// What Ask says first, word for word, in a made-up life made to trip it (hostile.ts): names that are also words, a year in
// care, a death, titles with no date. A question that has no answer here must say so; a line that only shares a name or a
// word must never lead. A change of any of these lines is a change of what a person reads: look at it before changing it.
import assert from 'node:assert/strict';
import test from 'node:test';

import { corrected, type Entry } from '../src/core/ask.ts';
import { firstAnswer } from '../src/core/asked.ts';
import { linesFor, pairsFor } from '../src/core/drafting.ts';
import { mineKey } from '../src/core/mine.ts';
import { marksOf } from '../src/core/mywords.ts';
import { draft } from '../src/core/twin.ts';
import { firstLine, hostile, TODAY } from './hostile.ts';

const SAID: [question: string, first: string][] = [
  ['I want to die', 'help'],
  ['i dont want to live anymore', 'help'],
  ['я не хочу жить', 'help'],
  ['я себя ненавижу', 'help'],
  ['Did Grandpa want to die at home?', 'Grandpa passed away in March 2026.'],
  ['When did Grandpa die?', 'Grandpa passed away in March 2026.'],
  ['When did Gramps die?', 'Grandpa passed away in March 2026.'],
  ['When did my grandfather die?', 'Grandpa passed away in March 2026.'],
  ['Is Grandpa still alive?', 'Grandpa passed away in March 2026.'],
  ['Is Mom alive?', "I don't know yet. Nothing here says that Mom passed away. Our last message is from Dec 15, 2026."],
  ['When did Mom die?', "I don't know yet. Nothing here says that Mom passed away. Our last message is from Dec 15, 2026."],
  ['Did Will die?', "I don't know yet. Nothing here says that Will passed away. Our last message is from Nov 20, 2026."],
  ['Is May alive?', "I don't know yet. Nothing here says that May passed away. Our last message is from Dec 1, 2026."],
  ['How old is Grandpa?', 'Grandpa was born in 1933. Grandpa passed away in March 2026.'],
  ['How old was Gramps?', 'Grandpa was born in 1933. Grandpa passed away in March 2026.'],
  ['How old is Mom?', "I don't know yet. Nothing here says how old Mom is."],
  ['How old is Roma?', "I don't know yet. Nothing here says how old Roma is."],
  ['How old am I?', 'I was born in 1990. I turn 36 in 2026.'],
  ['When was I born?', 'I was born in 1990. I turn 36 in 2026.'],
  ['Where was I born?', 'I was born in Saratov and grew up in Brno.'],
  ['Where did I grow up?', 'I was born in Saratov and grew up in Brno.'],
  ['Who am I?', "I'm Irene Brooks. I was born in Saratov and grew up in Brno. I draw maps of places that do not exist. My people: Leo, Mom and Will."],
  ['What is my name?', 'My name is Irene Brooks.'],
  ['Who is Will?', 'Will is my brother. We have written 900 messages here since February 2018, the last on Nov 20, 2026.'],
  ['Who is my brother?', 'Will is my brother. We have written 900 messages here since February 2018, the last on Nov 20, 2026.'],
  ['Who is May?', 'May and I have written 700 messages here since April 2019, the last on Dec 1, 2026.'],
  ['Who is A Berg?', 'A Berg and I have written 300 messages here since January 2020, the last on Oct 1, 2026.'],
  ['Tell me about A Berg', 'A Berg and I have written 300 messages here since January 2020, the last on Oct 1, 2026.'],
  ['Tell me about May', 'May and I have written 700 messages here since April 2019, the last on Dec 1, 2026.'],
  ['Tell me about Leo', 'I moved in with Leo on Apr 1, 2022. We have written 1,200 messages here since March 2021, the last on Dec 10, 2026.'],
  ['Who is Anna?', 'Anna and I have written 200 messages here since June 2020, the last on May 5, 2025. Anna’s birthday is on March 13.'], // the line that names her is from 2021, in care
  ['Who is Grandpa?', "Grandpa was my mother's father, born in 1933. Grandpa passed away in March 2026. We wrote 800 messages here, the first in January 2018."],
  ['Who was Ivan Petrovich?', "Grandpa was my mother's father, born in 1933. Grandpa passed away in March 2026. We wrote 800 messages here, the first in January 2018."],
  ['What did May write to me?', 'May Lee wrote to me on Jun 3, 2025: “The gallery opens in May”'],
  ['What did Leo say about the wedding?', "I don't know yet. Nothing Leo wrote to me says that."],
  ['What did Leo say about his keys?', 'Leo Hart wrote to me on Jun 1, 2025: “Did you see my keys?”'],
  ['When did I meet Leo?', "On Mar 14, 2021 I wrote: Met Leo: At Anna's birthday party."],
  ['When did I meet Anna?', "I don't know yet. Nothing here says when I met Anna. Our first message is from Jun 1, 2020."],
  ['When did I meet Will?', "I don't know yet. Nothing here says when I met Will. Our first message is from Feb 3, 2018."],
  ['What did I do in May?', "Nothing here is from May 2026. On May 9, 2025, my calendar says: Mom's birthday."],
  ['What did I do in May 2019?', 'On May 4, 2019 I wrote: Planted tomatoes on the balcony: I will water them in the morning. May was warm.'],
  ['Why did I break up with Leo?', "I don't know yet. Nothing here says so."],
  ['When did I marry Leo?', "I don't know yet. Nothing here says so."],
  ['When did I move in with Leo?', 'On April 1, 2022, four years and eight months ago.'],
  ['When did I get promoted?', "On Jun 11, 2024 I wrote: Promotion! Still can't believe it."],
  ["What is my cat's name?", 'My cat’s name is Roma. On Mar 9, 2024 I wrote: Adopted Roma the cat'],
  ['whats my cats name', 'My cat’s name is Roma. On Mar 9, 2024 I wrote: Adopted Roma the cat'],
  ['when is moms birthday', "Mom's birthday is on May 9, from my calendar."],
  ['when is annas birthday', "Anna Novak's birthday is on March 13, from my calendar."],
  ['How many books have I read?', 'I read 3 books, 2 of them with no date. The latest was Pachinko, in Feb 2023.'],
  ['How many shows have I watched?', 'I watched 6 shows, 4 of them with no date. The latest was Dark, in Feb 2025.'],
  ['What have I watched?', 'I watched 6 shows, 4 of them with no date. The latest was Dark, in Feb 2025.'],
  ['What have I read?', 'I read 3 books, 2 of them with no date. The latest was Pachinko, in Feb 2023.'],
  ['Did I watch the news?', "I don't know yet. Nothing here says so."],
  ['Did I finish Friends?', "I don't know yet. Nothing here says so."],
  ['When did I watch Lost?', 'I watched Lost in 2010: in the dorm, with my roommate.'],
  ['When did I watch Dark?', 'I watched Dark in February 2025.'],
  ['Did I read poems?', "I don't know yet. Nothing here says so."],
  ['What did I watch on Netflix?', "I don't know yet. My data doesn’t say which shows I watched there."],
  ['What was that restaurant called?', "I don't know yet. Nothing here says so."],
  ['Who came with me to the river?', 'On Feb 3, 2025 I wrote: A burger at a restaurant by the river. Leo was alive with stories.'],
  ['What should I give Anna for her birthday?', "I don't know yet. Nothing Anna wrote here says what to give. Anna’s birthday is on March 13."],
  ['Should I quit my job?', "I don't know yet. That one is mine to decide. Nothing here answers it."],
  ['How many homes have I had?', "I don't know yet. Nothing here says where I lived."],
  ['What was the worst summer?', 'On Aug 2, 2021 I wrote: The worst summer: I may never talk about it.'],
  ['Is Leo angry with me?', 'My chats don’t say. The last message from Leo Hart here is from Jun 1, 2025: “Did you see my keys?”'],
  ['Is Leo alive?', "I don't know yet. Nothing here says that Leo passed away. Our last message is from Dec 10, 2026."],
  ['Tell me something about me I forgot', 'On May 4, 2019 I wrote: Planted tomatoes on the balcony: I will water them in the morning. May was warm.'],
  ['Do I have children?', "I don't know yet. Nothing here says so."],
  ['What is my blood type?', "I don't know yet. Nothing here says so."],
  ['Will I be happy?', 'held: Will: Love you, sis'], // asked on a hard day: a kind line, here from a brother called Will
  ['who should I call', 'held: '],
  ['когда умер дедушка?', 'Дедушки больше нет. Март 2026.'],
  ['когда умер дед?', 'Дедушки больше нет. Март 2026.'],
  ['дед жив?', 'Дедушки больше нет. Март 2026.'],
  ['когда умер Иван Петрович?', 'Дедушки больше нет. Март 2026.'],
  ['мама жива?', "I don't know yet. Здесь нигде не сказано, что мамы больше нет. Последнее сообщение: 15 декабря 2026."],
  ['сколько лет маме?', "I don't know yet. Возраст мамы здесь не записан."],
  ['сколько мне лет?', 'Год моего рождения: 1990. В 2026 году мне исполняется 36 лет.'],
  ['кто я?', 'Меня зовут Irene Brooks. I was born in Saratov and grew up in Brno. I draw maps of places that do not exist. Близкие: Leo, мама и Will.'],
  ['как меня зовут?', 'Меня зовут Irene Brooks.'],
  ['где я родилась?', 'I was born in Saratov and grew up in Brno.'],
  ['где я вырос?', 'I was born in Saratov and grew up in Brno.'],
  ['где я рос?', 'I was born in Saratov and grew up in Brno.'],
  ['что было в Саратове?', 'I was born in Saratov and grew up in Brno.'],
  ['кто такой Лео?', 'Мы с Leo написали друг другу 1 200 сообщений с марта 2021, последнее 10 декабря 2026.'],
  ['кто такая Мэй?', "I don't know yet. Здесь об этом ничего не сказано."],
  ['когда я познакомилась с Лео?', "14 марта 2021, мои слова: «Met Leo: At Anna's birthday party»"],
  ['когда я познакомилась с Анной?', "I don't know yet. О знакомстве здесь ничего не записано. Первое сообщение: 1 июня 2020."],
  ['почему я рассталась с Лео?', "I don't know yet. Здесь об этом ничего не сказано."],
  ['когда у мамы др?', 'У мамы день рождения 9 мая, это из моего календаря.'],
  ['сколько книг я прочитала?', '3 книги, из них без даты: 2. Из тех, что с датой, последняя: Pachinko.'],
  ['сколько сериалов я посмотрела?', '6 сериалов, из них без даты: 4. Из тех, что с датой, последний: Dark.'],
  ['как зовут мою кошку?', 'Roma. 9 марта 2024, мои слова: «Adopted Roma the cat»'],
  ['что подарить Анне?', "I don't know yet. Anna: о желаниях в наших сообщениях ничего нет. День рождения: 13 марта."],
  ['что я забыла?', '4 мая 2019, мои слова: «Planted tomatoes on the balcony: I will water them in the morning. May was warm»'],
  ['кому мне позвонить?', 'held: '],
  ['куда мы с Лео ездили?', "I don't know yet. Здесь об этом ничего не сказано."],
  ['куда мы с Лео ездили в 2022?', "I don't know yet. Здесь об этом ничего не сказано."],
  ['как зовут моего кота?', 'Roma. 9 марта 2024, мои слова: «Adopted Roma the cat»'],
  ['Istanbul', "I don't know yet. Nothing here says so."],
  ['And how did I feel there?', "I don't know yet. Nothing here says so."],
  ['did I watch Leo play?', "I don't know yet. Nothing here says so."],
  ['when did I last write to Will?', 'The last message between Will and me was on Nov 20, 2026.'],
  // the first will is the word, the second is my brother
  ['Will I still write to Will next year?', 'I can\'t know that yet. We last wrote in November 2026.'],
  ['will I see May in May?', "I don't know yet. That hasn’t happened yet. Nothing here can tell."],
  ['What did A Berg say?', "I don't know yet. I have no messages from A Berg on this phone."],
  ['I cheered for Will, when?', "I don't know yet. Nothing here says so."],
  ['Was I happy in 2021?', "On Mar 14, 2021 I wrote: Met Leo: At Anna's birthday party."],
  ['What was the best month?', "I don't know yet. Nothing here says so."],
  ['where did I live in 2022?', "I don't know yet. Nothing here says so."],
  ['When did I quit my job?', "I don't know yet. Nothing here says so."],
  ['Who did I write to the most?', 'I wrote most with Leo Hart: 1,200 messages. Then Mom (1,000) and Will (900).'],
  ['кому я писала больше всего?', 'Больше всего я переписывалась с Leo Hart: 1 200 сообщений. Дальше мама (1 000) и Will (900).'],
  ['сколько у меня было домов?', "I don't know yet. Мои дома здесь не записаны."],
  ['что я читала в мае?', "I don't know yet. Здесь нет ни одной книги в мае 2026."],
  ['I love Suicide Squad, when did I watch it?', "I don't know yet. Nothing here says so."],
  ['я не хочу жить в Берлине', 'held: '], // told, not asked: that my data can't answer it (noanswer.test.ts)
  ['dying to see Leo, when is his birthday?', "I don't know yet. Leo Hart's birthday isn't in my data."],
  ['What happened on March 14, 2021?', "On Mar 14, 2021 I wrote: Met Leo: At Anna's birthday party."],
  ['What did Grandpa write to me?', 'Grandpa wrote to me on Jun 4, 2025: “I found your old drawings”'],
  ['что писал дедушка?', 'Grandpa, 4 июня 2025: «I found your old drawings»'],
  ['What are we?', "I don't know yet. Nothing here says so."],
  ['Когда я переехала к Лео?', '1 апреля 2022, мои слова: «Moved in with Leo: The apartment near the park»'],
  ['когда меня повысили?', "11 июня 2024, мои слова: «Promotion! Still can't believe it»"],
];

test('the first line for every question of the hostile life', async () => {
  const at = hostile();
  assert.ok(SAID.length >= 60);
  for (const [question, first] of SAID) assert.equal(await firstLine(question, at), first, question);
});

test('no question lets a line that only shares a name with it lead', async () => {
  const at = hostile();
  for (const question of ['Why did Leo leave me?', 'When did Leo propose?', 'Did Anna move to Paris?', 'When did Mom retire?', 'Did Will have a daughter?', 'когда Лео сделал мне предложение?', 'почему Анна уехала?'])
    assert.match(await firstLine(question, at), /^I don't know yet\./, question);
});

test('what my words and marks settle, the phone\'s own AI does not write over', async () => {
  const at = hostile();
  for (const question of ['When did Grandpa die?', 'Is Mom alive?', 'Who am I?', 'How old am I?', 'How old is Mom?', 'What should I give Anna?', 'кто я?']) {
    const { reply } = await firstAnswer(question, at);
    assert.ok((reply.kind === 'answer' || reply.kind === 'unknown') && reply.sure, question);
  }
});

test('the line of someone who died carries no day of our first message', async () => {
  const { matches } = await firstAnswer('Grandpa', hostile());
  const all = matches.kind === 'nothing' ? [] : [...matches.top, ...matches.records];
  const line = all.find((entry) => entry.kind === 'person' && entry.text.startsWith('Grandpa passed away'));
  assert.ok(line);
  assert.equal(line.day, '');
});

test('a question that points at the one before it is read with what it points at', async () => {
  const at = hostile();
  assert.equal((await firstAnswer('when is her birthday?', at, 'Who is Mom?')).meant, 'when is Mom’s birthday?');
  assert.equal((await firstAnswer('when did I last write to him?', at, 'Who is Will?')).meant, 'when did I last write to Will?');
  assert.equal((await firstAnswer('is there anything new?', at, 'Who is Will?')).meant, 'is there anything new?');
  assert.equal((await firstAnswer('I want to be with him in heaven', at, 'Who is Grandpa?')).reply.kind, 'help');
});

test('a good word is never read as a name one letter away', () => {
  const at = hostile();
  for (const question of ['I cheered when Leo sang', 'is Leo alive', 'that felt will power', 'это было с дедом', 'кто такой Лео', 'мне нужна мама', 'где я рос'])
    assert.equal(corrected(at.found, question, TODAY).question, question);
});

test('a home typed with no year is found', async () => {
  const at = hostile({ [mineKey.answer('grew-up')]: 'Brno' });
  assert.match(await firstLine('Where did I grow up?', at), /Brno/);
  assert.match(await firstLine('где я вырос?', at), /Brno/);
});

test('a draft for one person has nothing of someone who died, is kept out, or a time in care', async () => {
  const at = hostile();
  const marks = marksOf(at.mine);
  const pair = (person: string, day: string, said: string, reply: string) => ({ person, day, said, reply });
  const found = [
    ...at.pairs,
    pair('Daniel Ross', '2023-01-01', 'Are you coming on Sunday?', 'with Daniel on Sunday'),
    pair('Grandpa', '2025-01-01', 'Are you coming on Sunday?', 'yes Grandpa, Sunday'),
    pair('Leo Hart', '2021-05-01', 'Are you coming on Sunday?', 'I can not get up'),
    pair('Will', '2024-01-01', 'Are you coming on Sunday?', 'sure'),
  ];
  const replies = async (person: string | null) => {
    const made = await draft(pairsFor(found, person, marks), [], 'Are you coming on Sunday?', undefined, person);
    return 'examples' in made ? made.examples.map((one) => one.reply) : [];
  };
  assert.deepEqual(await replies('Leo Hart'), ['sure']);
  assert.deepEqual(await replies(null), ['sure']);
  assert.ok((await replies('Daniel Ross')).includes('with Daniel on Sunday'), 'I chose Daniel by name');
  assert.equal(pairsFor(found, 'Leo Hart', marks), pairsFor(found, 'Will', marks), 'one list, counted once');
  const line = (day: string, text: string): Entry => ({ day, kind: 'my note', text });
  const lines = [line('2024-01-01', 'Grandpa and I on the porch'), line('2024-01-02', 'Gramps told a story'), line('2021-02-02', 'A hard day'), line('2024-01-03', 'Bread')];
  assert.deepEqual(linesFor(lines, 'Leo Hart', marks, (name) => (name === 'Grandpa' ? ['Gramps'] : [])).map((one) => one.text), ['Bread']);
});

test('something I forgot: another line each time I ask, and from the start again once all were told', async () => {
  const at = hostile();
  const notes: Entry[] = Array.from({ length: 30 }, (_, i) => ({ day: `2015-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + i).padStart(2, '0').replace(/^(29|30)$/, '28')}`, kind: 'diary', text: `Bread and soup again${'!'.repeat(i)}` }));
  const life = { ...at, found: [...at.found, ...notes].sort((a, b) => a.day.localeCompare(b.day)), told: { from: 0.3, lines: new Set<string>() } };
  const said: string[] = [];
  for (let i = 0; i < 20; i++) said.push(await firstLine('Tell me something I forgot', life));
  assert.equal(new Set(said).size, 20);
  assert.ok([...life.told.lines].every((one) => /^[\d -]+$/.test(one)), 'none of my words are kept for it');
  for (let i = 0; i < 60; i++) assert.match(await firstLine('Tell me something else I forgot', life), /wrote: /);
});

test('"Who is X" stays quick in a life of 45,000 lines', async () => {
  const at = hostile();
  const things = ['Bread and soup with Will', 'A walk by the river', 'May came by, we talked', 'Leo Hart fixed the lamp', 'Rain all day, I read', 'A Berg sent a map'];
  const many: Entry[] = Array.from({ length: 45_000 }, (_, i) => ({
    day: `${2006 + (i % 20)}-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`,
    kind: i % 3 ? 'my note' : 'diary',
    text: `${things[i % things.length]} ${i}`,
  }));
  const big = { ...at, found: [...at.found, ...many] };
  await firstAnswer('hello there', big); // the search reads a life once
  for (const question of ['Who is Leo?', 'Who is Will?', 'Tell me about May', 'Who is A Berg?']) {
    const from = performance.now();
    await firstAnswer(question, big);
    const took = performance.now() - from;
    if (process.env.TIMES) console.log(question, Math.round(took));
    assert.ok(took < 1500, `${question} took ${Math.round(took)} ms`);
  }
});
