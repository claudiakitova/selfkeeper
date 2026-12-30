// Work, money and homes (src/core/workhome.ts): a job, a pay, a rent, a debt and a home begin, last and end, and are told in passing. A
// question gets the line of its time, and never somebody else's, a wish or a refusal. The people and everything they write here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey } from '../src/core/mine.ts';
import { each, none, say, small, type Made } from './small.ts';

/** A printer's hand who becomes a bookbinder. */
const OONA: Made = {
  notes: [
    ['2025-09-02', 'flat', 'Birgit is our landlady now. The rent stays at 980'],
    ['2026-10-30', 'money', 'my savings are 4300 now, and the goal is 9000'],
    ['2024-02-10', 'Pavel', 'Pavel still owes me 250 for the ferry tickets'],
  ],
  calendar: [
    ['2024-06-28', 'last day print shop'], ['2024-07-15', 'first day bindery'], ['2025-08-30', 'MOVING DAY'], ['2026-04-20', 'Boiler people'],
  ],
  said: [
    ['2021-03-08', 'Mum', '', 'guess who got hired at the print shop. first shift on monday'],
    ['2024-05-30', 'Ines Falk', '', 'i quit the print shop because the new owner cut my hours'],
    ['2022-01-15', 'Tor Lund', 'Tor Lund', 'can you lend me 300 till friday'],
    ['2022-01-15', 'Tor Lund', '', 'sure, sending'],
    ['2022-02-02', 'Tor Lund', 'Tor Lund', 'paid you back, check your bank'],
    ['2023-05-05', 'Jarek Mol', 'Jarek Mol', 'can i borrow 80'],
    ['2023-05-05', 'Jarek Mol', '', 'no, not again'],
    ['2025-08-31', 'Mum', '', 'moved in today! fifth floor, you can see the harbor'],
    ['2026-04-19', 'Ines Falk', '', 'the boiler died, no hot water at all'],
    ['2021-06-03', 'Bosse Landlord', 'Bosse Landlord', 'the stairs get painted on tuesday'],
    ['2024-06-20', 'Ines Falk', '', 'he makes 40 an hour now, imagine'],
    ['2021-09-10', 'Print shop crew (group)', 'Gustav Ek', 'who took the big stapler'],
    ['2021-09-10', 'Print shop crew (group)', 'Lotte Dahl', 'not me'],
  ],
  replies: [
    ['2021-03-09', 'Mum', 'what do they pay you', '14 an hour, and free paper'],
    ['2024-07-02', 'Mum', 'is it more money', '19 an hour, so yes'],
    ['2026-03-01', 'Mum', 'any news from work', 'got a raise, 22 an hour from now on'],
    ['2026-04-20', 'Ines Falk', 'and? how much did they want', '1250, and they came late'],
    ['2023-10-10', 'Jarek Mol', 'how much was your bike', 'i paid 430 for it'],
  ],
  homes: [['Malmo', 'Jan 2019', '']],
};
const oona = small(OONA);

test('a job before and after another one, the first one, and why it ended', async () => {
  await each(oona, [
    ['where did i work before the bindery', /print shop/u],
    ['where did i work after the print shop', /bindery/u],
    ['what was my first job', /print shop/u],
    ['what was my job in 2023', /print shop/u],
    ['how long did i work at the print shop', /Three years and three months.*print shop/u],
    ['why did i quit the print shop', /cut my hours/u],
    ['who did i work with at the print shop', /(?=.*Gustav Ek)(?=.*Lotte Dahl)/u],
  ]);
});

test('what I make now, made then, and nobody else does', async () => {
  await each(oona, [
    ['how much do i make', /22 an hour/u], ['how much was i making in 2022', /14 an hour/u], ['how much did i make at the print shop', /14 an hour/u], ['what was my pay in 2025', /19 an hour/u],
  ]);
  await each(oona, [['when did i get a raise', /Mar 1, 2026/u], ['how much was my raise', /22 an hour/u]]);
  // written years later of another year, and a pay of a job that was long over
  await none(small({ posts: [['2016-04-04', 'Picture it. It is 2003 and my salary is 700 dollars.']], notes: [['2012-02-02', 'cannery', 'my salary is 900 dollars now']], work: [['2012-01', 'Started as packer at Cannery'], ['2013-03', 'Left Cannery']] }), ['how much did i make in 2017', 'how much did i make in 2014'], /700|900/u);
  await none(oona, ['how much do i make', 'what do i earn', 'how much did i make in 2024'], /40 an hour/u);
});

test('savings are what there is, and not the goal', async () => {
  await each(oona, [['how much have i saved', /savings are 4300/u]]);
  await none(small({ notes: [['2026-10-30', 'money', 'goal: save 9000 by spring'], ['2026-11-02', 'dinner', 'saved you a plate, 2 dumplings']] }), ['how much have i saved'], /9000|plate/u);
});

test('the landlord, the rent, the floor and the move are the ones of the home I have now', async () => {
  await each(oona, [
    ['who is my landlord now', /Birgit/u], ['who was my landlord before', /Bosse/u], ['how much is my rent', /rent stays at 980/u],
    ['when did we move', /Aug 3[01], 2025/u], ['what floor are we on', /fifth floor/u], ['how long have we lived in this apartment', /^One year and four months.*(?:fifth floor|August 30, 2025)/u],
  ]);
  // the floor of the home before is not where I live
  const moved = small({ said: [['2020-04-01', 'Mum', '', 'moved in today! fifth floor, no lift'], ['2023-05-27', 'Mum', '', 'we moved again!! a little house by the canal']] });
  await none(moved, ['what floor are we on'], /fifth floor, no lift”?$/u);
  // someone else's move and rent are none of mine
  await none(small({ said: [['2024-04-01', 'Mum', '', 'Ines moved to Bergen, her rent is 1400'], ['2024-05-01', 'Ines Falk', 'Ines Falk', 'we moved in, rent is 1400']] }), ['when did i move', 'how much is my rent'], /1400|Bergen/u);
});

test('a debt: paid back, still open, and one that never was', async () => {
  await each(oona, [
    ['did tor ever pay me back', /can you lend me 300.*Then: .*paid you back/u], ['how much did tor borrow', /300/u], ['when did tor pay me back', /Feb 2, 2022/u],
    ['does pavel still owe me money', /Nothing here says it was paid back.*Pavel still owes me 250/u], ['who owes me money', /Pavel still owes me 250/u],
  ]);
  await none(oona, ['did jarek pay me back', 'how much did jarek borrow'], /80/u);
});

test('a price stands by its thing, or in the talk about it', async () => {
  await each(oona, [['how much was the boiler', /boiler died.*Then: .*1250/u], ['how much did my bike cost', /i paid 430/u], ['when did i get the boiler fixed', /Apr 20, 2026/u]]);
  const more = small({
    diary: [['2025-02-01', 'Got a lamp for 35 dollars and a carpet for 210 dollars. The movers come at 9.'], ['2025-02-27', 'The dentist again. Crowns at last, and the train home took 45 minutes.']],
    said: [['2025-05-01', 'Ines Falk', '', 'the kayak came!'], ['2025-05-01', 'Ines Falk', 'Ines Falk', 'how much was the parking'], ['2025-05-01', 'Ines Falk', '', '40 dollars']],
  });
  await each(more, [['how much was the carpet', /carpet for 210 dollars/u]]);
  await none(more, ['how much did my crowns cost', 'how much was the kayak', 'how much did the movers cost'], /45 minutes|40 dollars|210 dollars/u);
});

test('a price with its number told twice, and never the one of a thing called almost so', async () => {
  const ask = small({
    diary: [['2024-08-09', 'The ferry to the island costs 14 (fourteen) euros and is worth it'], ['2025-02-11', 'We paid $220 for the D4 permit today']],
    said: [['2025-02-12', 'Winter 25', 'Winter 25', 'who brings the sledge'], ['2025-01-20', 'Mum', '', 'rented Birgit’s old flat for the winter, it has a stove']],
  });
  await each(ask, [['how much was the ferry to the island', /14 \(fourteen\) euros/u], ['how much was the d4 permit', /\$220/u], ['whose flat did we rent in winter 25', /Birgit/u]]);
  await none(ask, ['how much was the b7 permit'], /220/u);
});

test('the day I got a job, and why I left one', async () => {
  const ask = small({
    notes: [['2022-05-03', 'They took me at the aquarium', 'Landed my dream job: feeding the otters.'], ['2025-06-30', 'Goodbye to the aquarium', 'Handed in my badge and quit. My knees could not take the wet floors, so tired of the pumps at night.'], ['2025-07-20', 'Otter day', 'Since I quit the aquarium I miss the otters because they were funny.']],
    work: [['2022-05', 'Started as keeper at Aquarium'], ['2025-06', 'Left Aquarium']],
  });
  await each(ask, [['when did i land my dream job', /May 3, 2022/u], ['why did i leave the aquarium', /tired of the pumps/u], ['how long did i work at the aquarium', /Three years and (?:one month|two months)/u], ['who was i working for in 2023', /Aquarium/u]]);
  await each(small({ work: [['2019-03', 'Started as printer at Vektor'], ['2021-08', 'Left Vektor']], said: [['2024-02-02', 'Лида Орлова', '', 'я ушла с вечеринки рано'], ['2021-10-01', 'Лида Орлова', '', 'забрали ключи от новой квартиры!']] }), [['когда я ушла из вектора', /Vektor.*август/u], ['когда мы забрали ключи от квартиры', /1 октября 2021/u]]);
  await none(ask, ['why did i leave the aquarium'], /they were funny/u);
});

test('a sum near a thing is not always its price', async () => {
  const ask = small({
    diary: [['2024-03-03', 'The plumber talked with the neighbor about 900 dollars of damage'], ['2024-05-05', 'Without the insurance a visit is 150 dollars'], ['2024-06-06', 'New windows are in, the parking was 35 dollars'], ['2024-07-07', 'Paid the piano tuner 120 dollars'], ['2024-08-08', 'Got the canoe, it cost me about 640 dollars'], ['2024-09-09', 'Scooters cost 2000 dollars these days']],
    said: [['2024-10-10', 'Ines Falk', '', 'he paid 75 dollars for his umbrella']],
  });
  await each(ask, [['how much did i pay the piano tuner', /120 dollars/u], ['how much was the canoe', /640 dollars/u]]);
  await none(ask, ['how much did i pay the plumber', 'how much was my insurance', 'how much did the windows cost', 'how much did i pay for the scooter', 'how much was my umbrella'], /900|150|35 dollars|2000|75/u);
});

test('asked for a sum, a floor, a reason or a move, a line without it is no answer', async () => {
  const ask = small({
    diary: [['2023-01-05', 'Sent money to Grandpa again'], ['2023-02-06', 'Paid off my car today, what a relief'], ['2021-02-06', 'My debts keep me awake, the car above all'], ['2023-03-07', 'The rented apartment is cold, the baker on the first corner is loud']],
    said: [['2023-04-08', 'Ines Falk', '', 'the parcel to bergen left today'], ['2024-08-01', 'Mum', '', 'we moved to utrecht on friday, boxes everywhere']],
  });
  await each(ask, [['when did i pay off my car', /Feb 6, 2023/u], ['when did we move to utrecht', /Aug 1, 2024/u]]);
  await none(ask, ['how much money did i send grandpa', 'what floor is our apartment on', 'when did we move to bergen'], /Sent money|baker|parcel/u);
});

test('years at one job, counted on from the day somebody said them', async () => {
  const ask = small({
    replies: [['2024-05-20', 'Edda Work', 'so that makes 20 years already', 'and still the same chair'], ['2022-08-01', 'Edda Work', 'Piet is the new supervisor', 'i have 18 years here and he has two']],
  });
  await each(ask, [['how long have i worked there', /20 years already.*about 22 years by now/u]]);
});

test('how somebody and I shared a home', async () => {
  const ask = small({
    said: [['2024-01-20', 'Milo Hart', 'Milo Hart', 'why do we pay for two places, one apartment would do'], ['2019-10-02', 'Sven Berg', '', 'our kitchen smells of your fish again'], ['2020-12-01', 'Sven Berg', 'Sven Berg', 'i left the keys on the shelf. thanks for everything']],
    calendar: [['2024-03-01', 'MOVING DAY']],
  });
  await each(ask, [
    ['when did milo and i move in together', /one apartment would do.*Then: .*Mar 1, 2024/u], ['did sven and i live together', /our kitchen/u], ['when did sven move out', /Dec 1, 2020.*left the keys/u],
  ]);
});

test('по-русски: работа, дом и деньги', async () => {
  const ask = small({
    said: [
      ['2022-06-02', 'Мама', '', 'последний день в типографии, сдаю халат'],
      ['2022-06-26', 'Лида Орлова', '', 'переехали сегодня! заречный район, второй этаж, окна во двор'],
      ['2024-09-04', 'Лида Орлова', '', 'мы снова переехали. теперь слобода, седьмой этаж'],
      ['2025-01-10', 'Глеб Сомов', 'Глеб Сомов', 'одолжи 5000 до пятницы'], ['2025-01-10', 'Глеб Сомов', '', 'ок, перевожу'],
      ['2025-01-18', 'Глеб Сомов', 'Глеб Сомов', 'вернул тебе долг, проверь'],
      ['2024-09-01', 'Мама', '', 'взяли в школу, веду математику с понедельника'],
      ['2025-03-19', 'Лида Орлова', '', 'я теперь получаю 70 тысяч'],
      ['2025-04-03', 'Лида Орлова', '', 'ему платят 200 тысяч, представляешь'],
      ['2025-05-02', 'Мама', '', 'купила пальто за 12 тысяч рублей, буду носить вечно'],
    ],
    posts: [['2022-06-02', 'девять лет в одной типографии, пальцы до сих пор в краске']],
  });
  await each(ask, [
    ['где я работала до этого', /последний день в типографии/u], ['сколько лет я отработала в типографии', /девять лет/u], ['на каком этаже мы живем', /седьмой этаж/u], ['в каком районе мы живем', /слобода/u],
    ['сколько квартир мы сменили', /видно 2.*заречный.*слобода/u], ['сколько я зарабатываю', /получаю 70 тысяч/u], ['вернул ли глеб долг', /одолжи 5000.*Потом: .*вернул тебе долг/u],
    ['сколько стоило пальто', /12 тысяч/u], ['что я преподаю', /математику/u],
    ['когда меня взяли в школу', /1 сентября 2024/u],
  ]);
  await each(small({ said: [['2023-04-04', 'Мама', '', 'глеб съехал вчера, забрал кота']] }), [['когда мы разъехались', /4 апреля 2023/u]]);
  await none(ask, ['сколько я зарабатываю', 'какая у меня зарплата'], /200 тысяч/u);
});

test('people I keep out are not among those I worked with or who owe me', async () => {
  const mine = { ...OONA, mine: { [mineKey.personQuiet('Gustav Ek')]: 'yes' } };
  assert.doesNotMatch(say(await small(mine)('who did i work with at the print shop')), /Gustav Ek\./u);
});
