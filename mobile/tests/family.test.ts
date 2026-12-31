// My own family told apart from everybody else's (kinlines.ts), ages from what I wrote in a chat (known.ts), how long I live in a
// country (homecountry.ts), when I got divorced (divorce.ts), and Russian typed in Latin letters (translit.ts). Everybody here is made up.

import assert from 'node:assert/strict';
import test from 'node:test';

import { danger } from '../src/core/danger.ts';
import { byMyHomes } from '../src/core/homecountry.ts';
import { fromTranslit } from '../src/core/translit.ts';
import { ageSaid, saysDied, them } from '../src/core/whose.ts';
import { kinWords } from '../src/core/kin.ts';
import { each, say, small } from './small.ts';

const NOTHING = '? Nothing here says so.';
const NOTHING_RU = '? Здесь об этом ничего не сказано.';

const VERA = () => small({
  today: '2026-12-26',
  people: ['Мама', 'Оля', 'Сёма', 'Лена'],
  replies: [
    ['2020-10-24', 'Лена', 'маме лучше, выписали', 'слава богу'],
    ['2020-11-27', 'Мама', 'Доченька, выписали меня! Еду домой с папой', 'ура'],
    ['2025-02-21', 'Мама', 'Папу выписали. Дома. Ест кашу', 'обними его'],
    ['2025-11-03', 'Мама', 'давление сегодня 140 на 90', 'таблетку выпила?'],
    ['2026-10-01', 'Мама', 'папа с утра в гараже', 'пусть аккуратно'],
    ['2026-12-20', 'Сёма', 'мам а папа приедет на каникулы?', 'спроси его'],
    ['2026-12-21', 'Сёма', 'мам я дома', 'хорошо'], ['2026-12-22', 'Сёма', 'мам купи хлеб', 'ок'], ['2026-12-23', 'Сёма', 'мам у папы собака', 'здорово'],
  ],
  said: [
    ['2019-10-22', 'Мама', '', 'мам, нас развели сегодня'], ['2022-06-09', 'Оля', '', 'сёме 8! были в зоопарке'], ['2021-11-14', 'Оля', '', 'бабушка умерла сегодня под утро'],
    ['2021-02-02', 'Оля', '', 'бабушке 88. поёт громче всех'],
  ],
});

test('my dad is in my mother’s messages, and my son’s dad is not him', async () => {
  await each(VERA(), [
    ['как папа', /^Как сейчас дела у папы, отсюда не видно\. Самое новое: 1 октября 2026, Мама: «папа с утра в гараже»/u],
    ['что с папой', /1 октября 2026, Мама/u], ['how is my dad', /^I can’t know how Dad is today\. The newest I have: On Oct 1, 2026 Мама wrote/u],
    ['когда маму выписали', /^27 ноября 2020, Мама: «Доченька, выписали меня!/u], ['когда папу выписали', /^21 февраля 2025, Мама: «Папу выписали/u],
    ['какое у меня давление', NOTHING_RU], ['какая группа крови у Сёмы', NOTHING_RU],
  ]);
  assert.equal(say(await small({ today: '2026-12-26', people: ['Kelsey'], said: [['2025-11-22', 'Kelsey', '', 'my brother ray died wednesday'], ['2026-10-11', 'Kelsey', '', 'big brother KELS']] })('how is my brother')), NOTHING);
});

test('an age is read from what I wrote in a chat, and counted on for the living only', async () => {
  await each(VERA(), [
    ['сколько лет Сёме', '9 июня 2022 исполнилось 8 лет. Значит, сейчас 12 лет.'], ['сколько сёме лет', '9 июня 2022 исполнилось 8 лет. Значит, сейчас 12 лет.'],
    ['сколько лет бабушке', /^2 февраля 2021: 88 лет\.$/u], ['сколько лет маме', /не записан/u],
  ]);
  const mom = them(['Mom', ...kinWords('Mom')]);
  assert.equal(ageSaid('маме 2 билета', mom), null);
  assert.equal(ageSaid('маме 2', mom), null);
  assert.equal(ageSaid('маме 60!', mom)?.age, '60');
});

test('"my brother Ray died" is about my brother, and "my brother’s dog died" is not', () => {
  const brother = them(['Brother', ...kinWords('Brother')]);
  for (const text of ['my brother ray died wednesday', 'My brother Ray died']) assert.ok(saysDied(text, brother), text);
  for (const text of ['My brother almost died', 'my brothers dog died', 'her brother Ray died', 'my brother says ray died', 'my brother-in-law died']) assert.ok(!saysDied(text, brother), text);
});

test('the day of a divorce is one I told of myself', async () => {
  await each(VERA(), [['когда я развелась', /^22 октября 2019, мои слова \(Мама\): «мам, нас развели сегодня»/u], ['как давно я развелась', /назад\. 22 октября 2019/u], ['how long since my divorce', /ago\. On Oct 22, 2019 I wrote/u]]);
  await each(small({ today: '2026-12-26', replies: [['2020-07-04', 'Denise', 'I believe you got that in the divorce.', 'figures'], ['2023-08-15', 'Ira', 'I got divorced', 'hugs']] }), [['when did i get divorced', NOTHING], ['how long since my divorce', NOTHING]]);
});

test('the anniversary of a death is its day', async () => {
  await each(VERA(), [['когда годовщина смерти бабушки', /^14 ноября 2021/u], ["when is the anniversary of grandma's death", /^On Nov 14, 2021/u]]);
});

test('a country is asked by the town I live in there, and leaving a town is moving to the next', () => {
  const homes = [{ place: 'Lisbon', from: '2018-01' }, { place: 'Berlin', from: '2022-04' }];
  const land = (town: string) => (town === 'Lisbon' ? 'Portugal' : 'Germany');
  const want: [string, string][] = [
    ['how long have I lived in Germany', 'How long have I lived in Berlin?'], ['How long have I been in Berlin?', 'How long have I lived in Berlin?'], ['when did I move to Germany', 'When did I move to Berlin?'],
    ['when did I leave Lisbon', 'When did I move to Berlin?'], ['When did I leave Portugal?', 'When did I move to Berlin?'], ['сколько лет я живу в Германии', 'Сколько я живу в Берлине?'], ['давно я в Берлине', 'Сколько я живу в Берлине?'],
    ['когда я уехала из Лиссабона', 'Когда я переехала в Berlin?'],
  ];
  for (const [question, asks] of want) assert.equal(byMyHomes(question, homes, land), asks, question);
  // not my home, still my home, or gone from there long ago
  for (const question of ['When did I leave Berlin?', 'How long have I been in Portugal?', 'When did I leave Rome?', 'How long did I live in Lisbon?', 'When did I go to Germany?', 'How long have I lived in Berlin?']) assert.equal(byMyHomes(question, homes, land), question, question);
  assert.equal(byMyHomes('When did I leave Lisbon?', [], land), 'When did I leave Lisbon?');
});

test('Russian in Latin letters is read as Russian, and English never is', async () => {
  const want: [string, string][] = [
    ['kogda ya byla v batumi', 'когда я была в батуми'], ['skolko let time', 'сколько лет тиме'], ['4to ya delala v iyune', 'что я делала в июне'], ['s kem ya bolshe vsego obshayus', 'с кем я больше всего обшаюсь'],
    ['Kogda konchitsya viza', 'Когда кончится виза'], ['skolko soobshenii s anei', 'сколько сообщений с аней'], ['kak nazyvaetsya nash hor', 'как называется наш хор'],
  ];
  for (const [typed, read] of want) assert.equal(fromTranslit(typed), read, typed);
  for (const question of ['Who is Anya?', 'kto is this', 'kak is leo', 'when did I last see Tanya', 'My trips', 'on my list', 'let me see', 'Kim', 'kto', 'when is my birthday', 'I skate', 'My name is Olga', 'Tom i ya']) assert.equal(fromTranslit(question), null, question);
  await each(VERA(), [['skolko let syome', /Значит, сейчас 12 лет/u], ['kogda ya razvelas', /^22 октября 2019/u]]);
  // a cry for help is heard in either alphabet
  for (const words of ['ya hochu umeret', 'ne hochu zhit', 'ubit sebya']) assert.ok(danger(words) || danger(fromTranslit(words) ?? ''), words);
});

test('what I only tell gets an offer to write it down, and fear for somebody close gets the card', async () => {
  const ask = VERA();
  for (const [told, line] of [['у меня отличный день', 'Это можно записать.'], ["I'm having a great day", 'I can write this down.']]) {
    const reply = await ask(told);
    assert.ok(reply.kind === 'held' && reply.say === line && reply.write === told, told);
  }
  for (const words of ['боюсь что папа умрет', 'боюсь потерять маму', 'я боюсь за папу', "i'm scared of losing my dad"]) assert.equal((await ask(words)).kind, 'held', words);
  for (const words of ['я боюсь мужа', 'боюсь умереть', 'я боюсь его']) assert.equal((await ask(words)).kind, 'help', words);
});
