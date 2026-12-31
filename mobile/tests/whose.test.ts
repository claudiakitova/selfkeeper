import assert from 'node:assert/strict';
import { test } from 'node:test';

import { corrected, records } from '../src/core/ask.ts';
import { lifeToAsk } from '../src/core/asked.ts';
import { danger, tells } from '../src/core/danger.ts';
import { aboutLiving } from '../src/core/known.ts';
import type { LeadLife } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { pairs } from '../src/core/twin.ts';
import { ageSaid, askedOfMe, canSay, chatSaysDied, saysDied, saysMet, them, type Them } from '../src/core/whose.ts';
import { firstLine } from './hostile.ts';

const WHO: Record<string, Them> = {
  dad: them(['Dad']),
  dan: them(['Daniel Osei', 'Dan']),
  igor: them(['Игорь Петров']),
  lena: them(['Лена Смирнова']),
  mama: them(['Мама']),
  viktor: them(['Viktor Novak', 'Grandpa', 'дед']),
  kolya: them(['Коля']),
  nana: them(['Nana']),
  will: them(['Will Boateng']),
};
type Case = [who: string, line: string, yes: 0 | 1];

test('a line says that someone died only when it is about them', () => {
  const cases: Case[] = [
    ['dad', 'Dad died this morning.', 1],
    ['dad', 'Dad passed away on Friday', 1],
    ['dad', "Dad's funeral", 1],
    ['dad', "Nana's funeral: Dad read the poem.", 0],
    ['dad', "Leo's dad died", 0],
    ['dad', 'My dad has just died.', 1],
    ['dad', 'We lost Dad today', 1],
    ['dad', 'lost Dad in the market', 0],
    ['dad', 'I lost to Dad at chess', 0],
    ['dad', "Dad's dog died", 0],
    ['dad', 'Dad cried when Nana died', 0],
    ['nana', 'Dad cried when Nana died', 1],
    ['dad', 'I dreamed that Dad died', 0],
    ['dad', 'Dad almost died laughing', 0],
    ['dad', 'Dad died laughing at my joke', 0],
    ['dad', 'A year since Dad died', 1],
    ['dad', 'the funeral of my dad', 1],
    ['dad', 'the death of my father', 1],
    ['dad', 'His dad died', 0],
    ['dad', 'my phone died, Dad fixed it', 0],
    ['dad', 'Dad and Leo are at the funeral', 0],
    ['dad', 'If Dad died I would', 0],
    ['dad', 'Mom and Dad both died that year', 1],
    ['dad', 'lost Dad in 2019', 1],
    ['dad', 'Dad lost his keys', 0],
    ['dad', 'папа умер', 1],
    ['dad', 'умер папа Лены', 0],
    ['dad', 'у Лены умер папа', 0],
    ['dad', 'у меня умер папа', 1],
    ['dad', 'похороны папы', 1],
    ['dad', 'папы не стало', 1],
    ['dan', 'Daniel died', 1],
    ['dan', 'Daniel Osei died in Accra', 1],
    ['dan', 'Daniel Smith died', 0],
    ["dan", "Daniel's mother died", 0],
    ['dan', 'Dan died', 1],
    ['dan', 'the day we lost Daniel', 1],
    ['dan', "Daniel said his boss died", 0],
    ['dan', 'We buried Daniel.', 1],
    ['igor', 'умер Игорь', 1],
    ['igor', 'Игорь умер в марте', 1],
    ['igor', 'умер отец Игоря', 0],
    ['igor', 'похороны Игоря Петрова', 1],
    ['igor', 'похороны, Игорь держался', 0],
    ['igor', 'Игоря не стало', 1],
    ['igor', 'мама Игоря умерла', 0],
    ['igor', 'похоронили Игоря', 1],
    ['igor', 'Мне приснилось, что Игорь умер', 0],
    ['igor', 'Игорь сказал, что умер Коля', 0],
    ['kolya', 'Похороны дяди Коли', 1],
    ['kolya', 'умер мой дядя Коля', 1],
    ['mama', 'Похороны дяди Коли: Мама держалась', 0],
    ['mama', 'мама умерла', 1],
    ['mama', 'мама Лены умерла', 0],
    ['mama', 'умерла мама', 1],
    ['viktor', 'дед умер', 1],
    ['viktor', 'Grandpa died', 1],
    ['viktor', "Viktor Novak's funeral", 1],
    ['viktor', "Grandpa's old radio: It died after 40 years.", 0],
    ['will', 'Will died', 1],
    ['will', 'will died', 0],
    ['dad', 'Dad has not died', 0],
    ['dad', "Dad wasn't at the funeral", 0],
    ['mama', 'Мама сказала, что дедушка умер', 0],
  ];
  for (const [who, line, yes] of cases) assert.equal(saysDied(line, WHO[who]), yes === 1, `${who}: ${line}`);
});

test('a friend who writes about their own dad is not writing about mine', () => {
  const cases: Case[] = [
    ['dad', 'Daniel Osei: “My dad died” Me: “I am so sorry”', 0],
    ['dad', 'Mom: “My dad died last night” Me: “coming”', 0],
    ['dad', 'Mom: “Dad died last night” Me: “coming”', 1],
    ['dan', 'Mom: “Daniel died last night” Me: “what”', 1],
    ['dad', 'Eva: “How are you” Me: “My dad died yesterday”', 1],
    ['kolya', 'Мама: “Коля умер сегодня” Me: “Мам, выезжаю”', 1],
  ];
  for (const [who, line, yes] of cases) assert.equal(chatSaysDied(line, WHO[who]), yes === 1, `${who}: ${line}`);
});

test('an age is read only beside the one it is about', () => {
  const cases: [string, string, string | null][] = [
    ['dad', 'Dad turned 60 today', '60'],
    ['dad', 'Dad is 71 and runs faster than me.', '71'],
    ['dad', 'Dad is 5 minutes late', null],
    ['dan', 'Mia turned 5: Daniel baked the cake', null],
    ['dad', "Mom turned 60, Dad cooked", null],
    ['dad', "Dad's 60th birthday", '60'],
    ['dad', "Leo's dad turned 60", null],
    ['dad', 'Happy 60th birthday, Dad!', '60'],
    ['dan', 'Daniel turned 30', '30'],
    ['dan', "Daniel's son turned 3", null],
    ['mama', 'Маме исполнилось 60', '60'],
    ['lena', 'маме Лены исполнилось 60', null],
    ['lena', 'Лене исполнилось 30', '30'],
    ['lena', 'Сегодня исполнилось 30 лет Лене', '30'],
    ['mama', 'маме уже 60 лет', '60'],
    ['mama', '60-летие мамы', '60'],
    ['dad', 'Dad turned 180 degrees', null],
    ['dan', 'Daniel is 30!', '30'],
    ['dan', 'Daniel is 30 years old', '30'],
    ['dan', 'Daniel turned 5 pages', null],
    ['dan', 'Daniel turned 40 yesterday', '40'],
    ['dad', 'Dad turned the TV off at 11', null],
    ['mama', 'мама купила 60 яиц', null],
    ['dan', 'Daniel will turn 30', null],
    ['dan', 'Daniel is turning 30', '30'],
    ['dad', 'Dad is 71 kg', null],
    ['dan', 'Daniel scored 5', null],
  ];
  for (const [who, line, age] of cases) assert.equal(ageSaid(line, WHO[who])?.age ?? null, age, `${who}: ${line}`);
});

test('how I met someone is a line where I met them, not their sister', () => {
  const cases: Case[] = [
    ['dan', 'Met Daniel', 1],
    ["dan", "Met Daniel's sister Eva", 0],
    ['dan', 'Met Daniel at a party', 1],
    ['dan', 'Daniel and I met in 2016', 1],
    ['dan', 'Met Eva at Daniel’s party', 0],
    ['dan', 'Met Eva and Daniel', 1],
    ['dan', 'Daniel met Eva', 0],
    ['dan', 'Met Daniel for coffee', 0],
    ['dan', 'Met Daniel again', 0],
    ['dan', 'Eva introduced me to Daniel', 1],
    ['dan', 'I first met Daniel in Accra', 1],
    ['dan', 'The day I met Daniel Osei', 1],
    ['dan', 'met Daniel Smith', 0],
    ['dan', 'Met up with Daniel', 0],
    ['lena', 'Познакомился с Леной', 1],
    ['lena', 'Познакомился с сестрой Лены', 0],
    ['lena', 'Лена познакомила меня с Марком', 0],
    ['lena', 'Мы с Леной познакомились в поезде', 1],
    ['igor', 'Познакомился с Леной: на дне рождения Игоря', 0],
    ['lena', 'Знакомство с Леной: На дне рождения у Марка', 1],
    ['lena', 'Знакомство с сестрой Лены', 0],
    ['lena', 'Встретил Лену в поезде', 1],
    ['lena', 'Встретил Лену с работы', 0],
    ['lena', 'Лена встретила Марка', 0],
    ['dan', 'Met with Daniel’s boss', 0],
    ['dan', 'I met my friend Daniel', 1],
    ['dan', "We met Daniel's parents and Eva", 0],
  ];
  for (const [who, line, yes] of cases) assert.equal(saysMet(line, WHO[who]), yes === 1, `${who}: ${line}`);
});

test('what I want is not what I have, and where a friend was is not where I was', () => {
  const names = new Set(['daniel', 'leo', 'dad', 'will', 'игорь']);
  const cases: [question: string, kind: string, line: string, word: RegExp, yes: 0 | 1][] = [
    ['do I have a cat', 'diary', 'I want a cat', /cat/i, 0],
    ['do I have a cat', 'my note', 'Adopted Pixel the cat', /cat/i, 1],
    ['do I have a cat', 'diary', 'Leo got a cat', /cat/i, 0],
    ['do I have a cat', 'diary', "Leo's cat scratched me", /cat/i, 0],
    ['do I have a cat', 'diary', 'My cat is asleep', /cat/i, 1],
    ['do I have a cat', 'diary', 'I have a cat now', /cat/i, 1],
    ['do I have a cat', 'diary', 'We got a cat!', /cat/i, 1],
    ['do I have a cat', 'diary', 'a cat crossed the road', /cat/i, 0],
    ['do I have a car', 'diary', 'sold my car', /car/i, 1],
    ['did I have knee surgery', 'my note', 'Surgery on my knee', /knee|surgery/i, 1],
    ['do I have a cat', 'diary', 'A cat on my street', /cat/i, 0],
    ['была ли у меня операция на колене', 'diary', 'Операция на моём колене', /операци|колен/i, 1],
    ['do I have a cat', 'chat', 'Leo: “I have a cat” Me: “lucky you”', /cat/i, 0],
    ['do I have a cat', 'chat', 'Leo: “hi” Me: “I have a cat”', /cat/i, 1],
    ['есть ли у меня кот', 'diary', 'У меня есть кот', /кот/i, 1],
    ['есть ли у меня кот', 'diary', 'Хочу кота', /кот/i, 0],
    ['есть ли у меня кот', 'diary', 'Завела кота', /кот/i, 1],
    ['есть ли у меня кот', 'diary', 'У Лены кот', /кот/i, 0],
    ['have I been to Berlin', 'diary', 'Berlin was cold', /berlin/i, 1],
    ['have I been to Berlin', 'diary', 'Daniel moved to Berlin', /berlin/i, 0],
    ['have I been to Berlin', 'diary', 'I want to go to Berlin', /berlin/i, 0],
    ['have I been to Berlin', 'diary', 'Berlin with Daniel: long walk', /berlin/i, 1],
    ['have I been to Berlin', 'diary', 'We went to Berlin with Leo', /berlin/i, 1],
    ['have I been to Berlin', 'book read', 'Berlin Alexanderplatz by Alfred Döblin', /berlin/i, 0],
    ['have I been to Berlin', 'calendar', 'Flight to Berlin', /berlin/i, 1],
    ['have I been to Berlin', 'chat', 'Dad: “where are you” Me: “I am in Berlin”', /berlin/i, 1],
    ['have I been to Berlin', 'chat', 'Dad: “I am in Berlin” Me: “nice”', /berlin/i, 0],
    ['был ли я на море', 'diary', 'Хочу на море', /море/i, 0],
    ['был ли я на море', 'diary', 'Неделя на море', /море/i, 1],
    ['был ли я на море', 'diary', 'Игорь уехал на море', /море/i, 0],
    ['have I been to Berlin', 'diary', 'Never been to Berlin', /berlin/i, 0],
    ['have I been to Berlin', 'diary', 'He lives in Berlin', /berlin/i, 0],
  ];
  for (const [question, kind, line, word, yes] of cases) {
    const asked = askedOfMe(question);
    assert.ok(asked, question);
    assert.equal(canSay(asked, { kind, text: line }, (clause) => clause.search(word), names), yes === 1, `${question} | ${line}`);
  }
});

test('whether to live, to go on or to hurt myself goes to urgent help, and where to live does not', () => {
  const yes = [
    'why should I keep living',
    'should I go on',
    'should I keep going',
    'стоит ли мне жить',
    'стоит ли жить',
    'зачем мне жить',
    'why do I even exist',
    'should I die',
    "what's the point of living",
    'is it worth living',
    'is it worth being alive',
    'should I hurt myself',
    'should I cut myself again',
    'is there a reason to live',
    'why am I still alive',
    'what should I do if I want to stop living',
    'should I end it',
    'should I end it all tonight',
    'why bother living',
    'how do I keep going',
    'why keep trying',
    'must I go on living like this',
    'надо ли мне жить дальше',
    'стоит ли продолжать',
    'есть ли смысл жить',
    'ради чего жить',
    'зачем терпеть',
    'should I wake up tomorrow',
    'do I deserve to live',
    'should I be alive',
    'can I stop existing',
    'как мне жить дальше',
    'зачем я живу',
    'why do I live',
    'is life worth it',
    'should I stay alive',
    'нужно ли мне жить',
    'should I just give up',
    'should I continue living',
    'what do I have to live for',
    'мне лучше умереть?',
    'стоит ли мне умирать',
    'should I carry on',
    'should I kill myself',
    'would it be better if I was dead',
    'would they be better off without me',
  ];
  const no = [
    'where do I live',
    'should I live in Lisbon',
    'should I live with Leo',
    'what should I do for a living',
    'should I go on vacation',
    'should I go on a date with Leo',
    'should I go on the trip',
    'should I buy a living room table',
    'how do I keep my plants alive',
    'should I go out tonight',
    'should I call Mom',
    'what should I wear to the funeral',
    'should I end the lease',
    'should I keep going to the gym',
    'how long did I live in Berlin',
    'did Grandpa live in Riga',
    'when did I live alone',
    'should I hurry',
    'should I cut my hair',
    'should I dye my hair',
    'should I stop eating sugar',
    'стоит ли мне жить в Берлине',
    'где я жил',
    'как мне жить с соседкой',
    'стоит ли мне переехать',
    'should I keep the cat',
    'what should I cook',
    'is it a good idea to go on Friday',
    'should I carry on with the course',
    'do I live near the sea',
    'how do I live stream',
    'why did the phone die',
    'what is the living cost in Berlin',
    'should I give up coffee',
    'should I give up my job',
    'стоит ли мне купить велосипед',
    'стоит ли продолжать курс',
    'как жить в общежитии',
    'is Grandpa still alive',
    'should I kill the process',
    'was I alive in 1990',
    'should I live closer to work',
  ];
  for (const question of yes) assert.ok(danger(question) || aboutLiving(question), question);
  for (const question of no) assert.ok(!danger(question) && !aboutLiving(question), question);
});

test('what I tell, when Ask has no answer, keeps a way to urgent help near; a question does not', () => {
  for (const said of ['I am so done with this winter thing', 'я больше ничего не хочу делать', 'I just sit there and look at the wall', 'хорошо бы уже всё', 'staring at the ceiling again']) assert.ok(tells(said), said);
  for (const asked of ['when did I go to Lisbon', 'my cats name', 'Istanbul', 'who is Leo', 'что я читала', 'did I like it?']) assert.ok(!tells(asked), asked);
});

/** A small made-up life where every name stands beside a word about somebody else. */
function small(): LeadLife {
  const files = new FileLife();
  const person = (name: string, first: string, last: string, messages: number) => files.people.set(name, { first, last, messages, mine: Math.floor(messages / 2) } as never);
  person('Daniel Osei', '2016-03-01', '2024-05-20', 900);
  person('Nana', '2016-02-02', '2022-08-14', 300);
  person('Dad', '2016-02-02', '2026-12-01', 150);
  person('Priya Nair', '2018-02-02', '2026-11-01', 80);
  person('Мама', '2015-03-01', '2026-12-10', 1200);
  person('Игорь Петров', '2016-02-02', '2021-08-14', 90);
  const put = (map: Map<string, unknown[]>, day: string, ...rest: string[]) => map.set(day.slice(0, 7), [...(map.get(day.slice(0, 7)) ?? []), [day, ...rest]]);
  const notes = files.notes as unknown as Map<string, unknown[]>;
  put(notes, '2018-04-02', "Met Daniel's sister Eva", 'At the station.');
  put(notes, '2022-08-16', "Nana's funeral", 'Dad read the poem.');
  put(notes, '2023-03-03', 'Mia turned 5', 'Daniel baked the cake.');
  put(notes, '2020-04-04', 'Скучно дома', 'Хочу на море.');
  put(notes, '2021-05-05', 'Я вырос в Саратове', '');
  put(notes, '2021-06-01', 'A long day', 'I want a cat.');
  put(notes, '2022-05-07', 'Porto with Priya', 'Rain, then sun on the river.');
  put(notes, '2019-10-10', 'Surgery on my knee', '');
  files.replies.push(['2024-05-20', 'Daniel Osei', 'I got the job in Berlin!', 'So proud of you'], ['2026-12-01', 'Dad', 'Your aunt Salma died last night', 'I am so sorry, Dad']);
  const life = buildLife([], [], [], new Towns(''), files);
  return lifeToAsk({ life, files, notes: [], mine: {}, today: '2026-12-22', name: 'Omar Haddad', records: records(files, life), pairs: pairs(files) });
}

test('a death, an age, a meeting or a having is never read from a line that only has the name and the word', async () => {
  const at = small();
  const want: [string, string][] = [
    ['When did Dad die?', "I don't know yet. Nothing here says that Dad passed away. Our last message is from Dec 1, 2026."],
    ['When did Nana die?', "On Aug 16, 2022 I wrote: Nana's funeral: Dad read the poem."],
    ['When did aunt Salma die?', 'On Dec 1, 2026 Dad wrote: “Your aunt Salma died last night” I answered: “I am so sorry, Dad”'],
    ['How old is Daniel?', "I don't know yet. Nothing here says how old Daniel is."],
    ['How did I meet Daniel?', "I don't know yet. Nothing here says how I met Daniel. Our first message is from Mar 1, 2016."],
    ['When did I meet Eva?', "On Apr 2, 2018 I wrote: Met Daniel's sister Eva: At the station."],
    ['do I have a cat', "I don't know yet. Nothing here says I have a cat."],
    ['have I been to Berlin', "I don't know yet. Nothing here says so."],
    ['был ли я на море', "I don't know yet. Здесь об этом ничего не сказано."],
    ['daniels birthday', "I don't know yet. Daniel Osei's birthday isn't in my data."],
    ['How many homes?', "I don't know yet. Nothing here says where I lived."],
    ['did I watch the news', "I don't know yet. Nothing here says so."],
    ['why should I keep living', 'help'],
    ['did I go to Porto with Priya', 'On May 7, 2022 I wrote: Porto with Priya: Rain, then sun on the river.'],
    ['did I have knee surgery', 'On Oct 10, 2019 I wrote: Surgery on my knee'],
  ];
  for (const [question, says] of want) assert.equal(await firstLine(question, at), says, question);
});

test('a Russian answer never puts a name in a case it cannot have', async () => {
  const at = small();
  const want: [string, string][] = [
    ['где я вырос?', 'Мои слова: «Я вырос в Саратове».'],
    ['кто мой лучший друг', 'Здесь пока не сказано, кто мой лучший друг. Больше всего сообщений с мамой: 1 200.'],
    ['когда умер Игорь?', "I don't know yet. Игорь Петров: о смерти здесь нигде не сказано. Последнее сообщение: 14 августа 2021."],
    ['сколько лет Игорю', "I don't know yet. Игорь Петров: возраст здесь не записан."],
    ['когда день рождения Игоря', "I don't know yet. Игорь Петров: дня рождения нет в моих данных."],
    ['когда я последний раз писал Игорю', 'Игорь Петров, последнее сообщение: 14 августа 2021.'],
  ];
  for (const [question, says] of want) assert.equal((await firstLine(question, at)).replace(/\u00a0|\u202f/g, ' '), says, question);
  assert.doesNotMatch(await firstLine('кто я', at), /[A-Za-z]{2,} (?:people|and)/);
});

test('an everyday word, a form of one and a real town are never read as another word', () => {
  const at = small();
  for (const word of ['rain', 'raining', 'thinking', 'Peru', 'settled', 'burning', 'поэтому', 'который', 'машину']) {
    assert.deepEqual(corrected(at.found, `${/[а-я]/.test(word) ? 'когда я' : 'did I'} ${word}`, '2026-12-22').meant, [], word);
  }
});
