// When, how many times, how long and what is ahead (src/core/whencount.ts). What people ask about are events, and a line tells one in other
// words than the question has, on another day, or of somebody else. The people and everything they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dayTold } from '../src/core/whencount.ts';
import { say, small, type Made } from './small.ts';

const TODAY = '2027-01-05';
const EN: Made = {
  today: TODAY,
  notes: [
    ['2021-05-17', 'I got my first office job at Bluebird', 'they called while I was at the market'],
    ['2022-10-03', 'We rented an apartment on Elm Street', 'we looked at nine of them and signed the lease on Monday'],
    ['2023-08-12', 'Dad came to see me', 'he stayed with me until the 16th'],
    ['2025-03-02', 'My dad visited for the weekend', 'we ate pancakes twice'],
    ['2025-09-20', "Dad's knee surgery", 'it took three hours'],
  ],
  calendar: [
    ['2020-02-03', 'first day Harbor Books'],
    ['2021-04-30', 'last day Harbor Books'],
    ['2024-06-01', 'MOVE IN'],
    ['2025-10-09', 'haircut 4pm'],
    ['2027-03-14', 'baby Junie due date'],
    ['2027-03-01', 'baby shower for June'],
  ],
  posts: [['2024-02-10', 'Tried ice climbing for the first time today, my arms are noodles']],
  replies: [
    ['2020-11-08', 'Theo Marsh', 'how is the hand', 'which one'],
    ['2022-04-02', 'Rosa Lind', 'keys are on the kitchen table. take care of the plants', 'ok. drive safe'],
    ['2022-07-19', 'June Marsh', 'i broke my wrist yesterday. skateboard', 'oh no'],
    ['2023-01-15', 'June Marsh', 'is it crazy to cut my hair myself', 'yes'],
    ['2023-05-09', 'Theo Marsh', 'are you up', 'huge fight last night, june and i'],
    ['2024-09-03', 'June Marsh', 'when are you home', 'late, theo had a heart attack, he is stable'],
    ['2025-02-11', 'June Marsh', 'why are you up', 'the dog ate a sock, hes in surgery right now'],
    ['2025-05-19', 'June Marsh', 'a short break and then i call you up', 'ok'],
    ['2025-07-22', 'Theo Marsh', 'what do they want', 'a form for people whose passport is lost or ran out'],
    ['2025-07-10', 'Bea Marsh', 'happy birthday!! 31 years, look at you', 'thank you bea'],
    ['2026-07-10', 'Theo Marsh', 'happy birthday kid', 'thanks!! i made myself a lemon cake'],
    ['2026-07-10', 'June Marsh', 'HAPPY BIRTHDAY', 'thank you june'],
    ['2026-12-20', 'Theo Marsh', 'i want to come in april, is the couch free', 'always'],
    ['2026-12-28', 'Bea Marsh', 'getting married you guys. september 2027', 'BEA'],
  ],
};
const ask = small(EN);
const all = async (cases: [question: string, says: RegExp][], of = ask) => { for (const [question, says] of cases) assert.match(say(await of(question)), says, question); };

test('an event is told in other words than it is asked in', () => all([
  ['when did rosa move out', /Apr 2, 2022/u],
  ['when did june break her wrist', /Jul 19, 2022.*July 18, 2022/u],
  ['when did i land my first office job', /May 17, 2021/u],
  ['when did we get the apartment on elm street signed', /Oct 3, 2022/u],
  ['when did i first try ice climbing', /Feb 10, 2024/u],
  ['when was dads knee surgery', /Sep 20, 2025/u],
  ['when did i last get my hair cut', /Oct 9, 2025/u],
]));

test('how long and how long ago are counted from the lines of its start and its end', () => all([
  ['how long did i work at harbor books', /^One year and two months.*first day Harbor Books.*last day (?:Harbor Books|there was April 30, 2021)/u],
  ['how long ago did june break a wrist', /^Four years and five months ago/u],
]));

test('what was written down is counted, and it says "at least"', () => all([
  ['how many times did my dad visit me', /^At least twice: Aug 12, 2023.*Mar 2, 2025/u],
  ['how many times did june break a wrist', /^At least once/u],
]));

test('somebody else’s event, a question and a wish are no answer', async () => {
  for (const question of ['when did i break my wrist', 'when was my heart attack', 'when did june cut her hair', 'when did june have surgery', 'when did i move out', 'how many times did i break my wrist', 'when was my knee surgery', 'when did june and i break up', 'when did i lose my passport'])
    assert.doesNotMatch(say(await ask(question)), /\b(?:19|20)\d\d\b/u, question);
});

test('a day to come that is only told in a message', () => all([
  ["when is bea's wedding", /september 2027.*September 2027/u],
  ['when is theo coming', /april.*April 2027/u],
  ['how many days until the baby', /^68 days.*due date/u],
]));

test('my birthday by the greetings, and how old I am', () => all([
  ['when is my birthday', /July 10, going by the greetings/u],
  ['how old will i be on my next birthday', /turn 33 on Jul(?:y)? 10, 2027/u],
  ['how many people wished me happy birthday', /Theo Marsh and June Marsh.*at least 2/u],
  ['what did i do on my birthday last year', /July 10, 2026.*lemon cake/u],
]));

test('the next holiday is one to come', () => all([
  ['whats the next holiday', /Valentine’s Day: February 14, 2027, in 40 days/u],
  ['какой следующий праздник', /Рождество: 7 января 2027 года, через 2 дня/u],
]));

const RU: Made = {
  today: TODAY,
  notes: [['2024-05-11', 'Bought a red bike', 'from a man in the next town'], ['2025-07-03', 'I tried surfing for the first time', 'the board won'], ['2016-11-08', 'I dyed my hair green', 'for the school play']],
  diary: [['2025-06-26', 'Жарко. Зато волосы перекрасила, сидим на балконе']],
  calendar: [['2023-06-10', 'прилет Глаши'], ['2025-02-14', 'прилет Глаши']],
  replies: [
    ['2021-03-04', 'Глаша Рябова', 'как дела', 'егор сломал ногу, на катке. едем в травму'],
    ['2022-09-08', 'Мама', 'что с дедушкой', 'деда увезли на скорой, инфаркт'],
    ['2019-11-12', 'Мама', 'ты где', 'в полиции, у меня украли телефон прямо в трамвае'],
    ['2022-09-20', 'Мама', 'дедушку выписали! дома', 'ура!!'],
    ['2022-10-01', 'Глаша Рябова', 'как там', 'егор пошел в первый класс. с букетом'],
    ['2023-10-15', 'Глаша Рябова', 'а вы', 'егор пошел во второй класс, школа рядом с домом'],
    ['2023-10-20', 'Мама', 'ну что там', 'черт ногу сломит, одни коробки'],
    ['2022-11-30', 'Глаша Рябова', 'я родила! девочка, 3200', 'ГЛАША!!!'],
    ['2023-01-05', 'Егор Рябов', 'мы вчера поругались, а теперь опять мир', 'с кем'],
    ['2024-10-10', 'Глаша Рябова', 'ну что', 'мы с егором помирились'],
    ['2026-12-19', 'Мама', 'Хочу к тебе в марте приехать', 'приезжай!!'],
  ],
};
const askRu = small(RU);
test('the same in Russian, and across the two languages', () => all([
  ['когда егор сломал ногу', /4 марта 2021/u],
  ['сколько раз егор ломал ногу', /^(?:Как минимум 1 раз|Здесь есть 1 такой случай)/u],
  ['когда глаша родила', /30 ноября 2022/u],
  ['когда дедушку выписали', /20 сентября 2022/u],
  ['сколько раз приезжала глаша', /^Как минимум 2 раза: 10 июня 2023.*14 февраля 2025/u],
  ['когда мы помирились с егором', /10 октября 2024/u],
  ['когда мама хочет приехать', /19 декабря 2026.*март 2027/u],
  ['когда я купила велосипед', /11 мая 2024/u],
  ['when did they steal my phone', /Nov 12, 2019/u],
  // it is told last in the other language
  ['how long ago did i color my hair', /^One year and six months ago.*Jun 26, 2025/u],
  ['когда егор пошел в школу', /1 октября 2022/u],
  ['когда я первый раз встала на серф', /3 июля 2025/u],
], askRu));
test('in Russian it is nobody else’s either', async () => {
  for (const question of ['когда я сломала ногу', 'сколько раз я ломала ногу', 'когда я родила']) assert.doesNotMatch(say(await askRu(question)), /\b(?:19|20)\d\d\b/u, question);
});

test('a day in a line is counted from the day it was written', () => {
  const day = (text: string, from: string, ahead = false) => dayTold(text, from, ahead)?.day ?? null;
  assert.equal(day('she broke it yesterday', '2024-03-01'), '2024-02-29');
  assert.equal(day('moving on the 20th', '2024-12-28', true), '2025-01-20');
  assert.equal(day('we moved on the 20th', '2025-01-05'), '2024-12-20');
  assert.equal(day('see you friday', '2027-01-05', true), '2027-01-08');
  assert.equal(day('it was friday', '2027-01-05'), '2027-01-01');
  assert.equal(day('next friday works', '2027-01-05', true), null);
  assert.equal(day('two years ago', '2024-06-01'), '2022');
  assert.equal(day('getting married in october', '2026-11-28', true), '2027-10');
  assert.equal(day('приеду послезавтра', '2026-12-30', true), '2027-01-01');
  assert.equal(day('в среду сдаю', '2027-01-05', true), '2027-01-06');
  assert.equal(day('через две недели', '2027-01-05', true), '2027-01-19');
  assert.equal(day('хочу к вам в мае', '2026-12-15', true), '2027-05');
  assert.equal(day('nothing here', '2026-12-15'), null);
});
