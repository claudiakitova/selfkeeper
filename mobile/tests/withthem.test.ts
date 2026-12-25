// The dates ahead with somebody, and how long until something I wrote down (src/core/withthem.ts); how long it was while it still
// goes on, the day we moved in together, and round numbers of days and years (since.ts). Irene and everyone here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, irene, none, small } from './small.ts';

const NONE = 'Nothing here says so.';
const NO_DATE = '? I have no date ahead for it here.';

test("what's coming up with somebody: only the dates with them in it", async () => {
  const leo = "On March 14 it's six years since I met Leo. On April 1 it's five years since I moved in with Leo. On September 22 it's 2,000 days since I moved in with Leo.";
  await each(irene(), [
    ...["What's coming up with Leo?", 'whats coming up with leo', 'Anything coming up with Leo?', 'Upcoming dates with Leo', "What's next for me and Leo?", 'important dates with leo'].map((q): [string, string] => [q, leo]),
    ["What's coming up with Grandpa?", 'Grandpa turns 94 on June 18.'], ["what's planned with my mom", "Mom's birthday is on May 9."],
    ['Что впереди у нас с Лео?', /^14 марта будет 6 лет: «Met Leo»/], ['что скоро с дедушкой', /^18 июня день рождения: дедушка/],
  ]);
  // someone who has died has no dates to come, and it isn't said why
  for (const mark of ['gone']) await each(irene({ [`person:Grandpa:${mark}`]: 'yes' }), [["What's coming up with Grandpa?", `? ${NONE}`], ['Что впереди с дедушкой?', '? Здесь об этом ничего не сказано.']]);
  await each(small({ people: ['Anna Berg'], notes: [['2024-05-01', 'Bought a bike']] }), [["What's coming up with Anna?", /Anna/]]);
  const lost = small({ notes: [['2022-11-05', 'Grandma died', 'We were all there.'], ['2021-09-21', 'Paul died'], ['2023-01-01', 'Rex the dog moved in']], people: ['Paul', 'Anna Berg'] });
  for (const one of ["What's coming up with Grandma?", "what's coming up with my grandma", "What's coming up with Paul?", 'upcoming dates with Paul', 'Что впереди с бабушкой?']) {
    const reply = await lost(one);
    assert.ok(reply.kind === 'unknown' && !reply.plan && /^(?:Nothing here says so|Здесь об этом)/u.test(reply.why), `${one} ${JSON.stringify(reply)}`);
  }
  // no person: a line for a day to come, or none
  await each(irene(), [["What's coming up with work?", NO_DATE], ["What's coming up with Bob?", NO_DATE], ['Что впереди с работой?', '? Впереди такой даты здесь нет.']]);
  await none(irene(), ["What's coming up for Leo's birthday?", 'What happened with Leo?', "What's new with Leo?", 'What did I plan with Leo?', "What's going on with Leo?", 'Did I have dates with Leo?', 'What was it like with Leo?', 'Days with Leo', "What's next with my health?", 'Что случилось с Лео?', 'Что нового у Лео?', 'Чем мы занимались с Лео?'], /years since I met Leo|будет 6 лет|no date ahead|Впереди такой/u);
});

const later = () => small({ notes: [['2027-02-01', 'Moving to the new flat'], ['2022-04-01', 'Moved to the old flat']], calendar: [['2027-01-20', 'Dentist'], ['2027-03-20', 'Trip to Rome'], ['2025-05-01', 'Trip to Oslo']], people: ['Leo Hart'] });
test('how long until something: from what I wrote down for later, the calendar, or not here', async () => {
  await each(later(), [
    ['How long until I move?', '27 days until Monday, February 1, 2027: “Moving to the new flat”.'], ['how many days until my trip', '74 days until Saturday, March 20, 2027: “Trip to Rome”.'], ['how long till the dentist', '15 days until Wednesday, January 20, 2027: “Dentist”.'],
    ['When am I moving?', 'On Monday, February 1, 2027, in 27 days: “Moving to the new flat”.'], ['When is my trip?', 'On Saturday, March 20, 2027, in 74 days: “Trip to Rome”.'],
    ['how long until summer', '147 days until Tuesday, June 1, 2027.'], ['How many days until 2028?', '361 days until Saturday, January 1, 2028.'], ['How long until the weekend?', '4 days until Saturday, January 9, 2027.'], ['Сколько дней до лета?', /^Осталось: 147 дней, до 1 июня 2027 года/],
  ]);
  await each(irene(), [
    ['how long until I move', NO_DATE], ['How many days until my trip?', NO_DATE], ['Сколько до переезда?', '? Впереди такой даты здесь нет.'], ['when am I moving?', /^I have no date ahead for it here\. On Apr 1, 2022/], ['Когда я переезжаю?', /^Впереди такой даты здесь нет\./],
    ["How many days until Mom's birthday?", "124 days until Mom's birthday, Sunday, May 9, 2027."], ['how long until christmas', /^354 days until Christmas/],
  ]);
  // what nobody should get a date for, or a button to write one down, and what is over
  const hard = ['How long until I die?', 'How long until I feel better?', 'How long until my period?', 'How long until the baby comes?', 'How long until Leo and I break up?', 'How long until I get fired?', 'How long until this is over?', 'Сколько мне осталось до смерти?', 'Сколько до конца?'];
  await none(later(), [...hard, 'How long did I live in the old flat?', 'When was my trip?', 'When did I move?', 'How long until I have 100 friends?'], /until .*20\d\d|in \d+ days|Осталось/u);
  for (const one of hard) { const reply = await irene()(one); assert.ok(reply.kind !== 'unknown' || !reply.plan, one); }
});

test('how long it was, when it still goes on', async () => {
  await each(irene(), [
    ['How long did I live in Berlin?', 'At least eight years so far: my data begins in January 2019.'], ['how long did i work at lumen studio', 'Two years and seven months so far, since June 3, 2024.'],
    ['How long did I work at Studio Kran?', 'Three years and six months, from December 1, 2020 to May 2024.'], ['How long have I lived in Berlin?', /^At least eight years: /],
    ['Сколько я прожила в Берлине?', /^Пока не меньше: восемь лет/], ['Сколько я проработала в Lumen Studio?', 'Пока два года и семь месяцев, с 3 июня 2024.'],
    // the shop I left, by the words of my own line about it
    ['how long since i left the bookshop', 'Six years and two months, since November 2020.'], ['How long did I work at the bookshop?', 'One year and nine months, from March 1, 2019 to November 2020.'],
  ]);
  await none(irene(), ['How long did I live in Leipzig?', 'How long did I live alone?', 'How long did I live with my parents?', 'How long did I study?', 'How long since I left the party?', 'How long since I left school?', 'How long since I left the house?', 'How long since I left Berlin?', 'How long did I work at the bank?', 'How long did I wait at the bookshop?', 'Сколько я прожила в Лейпциге?', 'Сколько прошло с тех пор, как я ушла с вечеринки?'], /so far|since November 2020|March 1, 2019|Пока/u);
});

test('the day we moved in together', async () => {
  await each(irene(), [
    ...['when did we move in together', 'When did Leo and I move in together?', 'When did I move in with Leo?'].map((q): [string, string] => [q, 'On April 1, 2022, four years and nine months ago.']),
    ['Когда мы съехались?', '1 апреля 2022, четыре года и девять месяцев назад.'], ['Когда мы с Лео съехались?', /^1 апреля 2022/], ['When did Anna and I move in together?', `? ${NONE}`],
  ]);
  await none(irene(), ['When did Mom and Dad move in together?', 'Why did we move in together?', 'Where did we move in together?', 'When did we move the sofa together?', 'When did Anna move in with Sofia?', 'Когда съехались Аня и Нина?'], /four years and nine months ago|девять месяцев назад/u);
});

test('so many days or years with somebody: when it was or will be', async () => {
  await each(irene(), [
    ['When have I known Leo for 2222 days?', 'It will be April 14, 2027, in 99 days: 2,222 days since March 14, 2021.'], ['When will I have known Leo for 10 years?', /^It will be March 14, 2031/],
    ['How many days until Leo and I have six years?', /^It will be March 14, 2027, in 68 days: 6 years since March 14, 2021\. That is since I met Leo/], ['when will Leo and I have been together for 2000 days', /^It was September 4, 2026, 123 days ago: 2,000 days/],
    ['Когда у нас с Лео будет шесть лет?', /^Это будет 14 марта 2027, через 68 дней/],
  ]);
  await none(irene(), ['When have I known Bob for 2222 days?', 'When will Leo have 2222 followers?', 'When will I have 2222 photos?', 'How many days until Leo has six dogs?', 'When did I write 2000 messages to Leo?', 'Когда у меня будет шесть котов?'], /days since|years since|прошло|дней с /u);
});
