// What people ask every day and no single line answers (src/core/everydaylists.ts). Everybody here is made up.

import { test } from 'node:test';

import { each, none, small } from './small.ts';

const life = small({
  today: '2026-12-26', people: ['Wanda Moss', 'Leo Hart', 'Hugo Lind'],
  notes: [
    ['2009-03', 'Junior clerk at Harbor Lights', 'Until 2012. Lamps, receipts and a parrot.'], ['2012-06', 'Bookkeeper at Pine & Sons', 'After leaving Harbor Lights I slept for a week.'],
    ['2018-05-19', 'We went to a brass band concert', 'It rained on the tubas.'], ['2024-08-02', 'I dressed as if for a wedding', 'It was a bus inspection.'], ['2025-05-30', 'Priya’s wedding', 'We were at the wedding until the lamps went out.'],
    ['1997', 'I wanted to be a lighthouse keeper', 'As a kid I drew the lamp every day.'], ['2020-02-20', 'My name means “small hill”', 'Grandpa looked it up.'],
  ],
  diary: [
    ['2019-07-21', 'I swam across the bay, slowly.'], ['2021-07-11', 'Leo swam and I read on the towel.'], ['2022-08-14', 'I didn’t swim, too many jellyfish.'], ['2023-10-10', 'Ходили на концерт органной музыки.'],
    ['2023-12-05', 'I bought a blue teapot.'], ['2025-12-12', 'Bought a ladder and two lemons.'], ['2026-03-03', 'I want to buy a kite.'], ['2025-04-04', 'Two buses, one ferry, and a long queue for the oranges, and then the rain, and at last I got a haircut by the harbor.'],
  ],
  replies: [
    ['2024-05-05', 'Wanda Moss', 'I love pickled plums', 'noted'], ['2025-01-15', 'Wanda Moss', 'i love you', 'me too'], ['2025-02-15', 'Wanda Moss', 'I hate alarm clocks', 'who does not'], ['2025-06-06', 'Leo Hart', 'я обожаю старые карты', 'красивые'],
    ['2024-09-09', 'Leo Hart', 'I moved to Porto last week', 'send a picture'], ['2023-02-02', 'Wanda Moss', 'I live in Porto now', 'lucky'], ['2025-03-03', 'Wanda Moss', 'we moved to Bergen', 'brr'],
  ],
});
test('what somebody likes is in their own words', async () => {
  await each(life, [
    ['What does Wanda like?', /^Wanda wrote to me: “I love pickled plums” \(May 2024\)\.$/u], ['what does Wanda hate', /^Wanda wrote to me: “I hate alarm clocks”/u],
    ['что любит Leo', /«обожаю старые карты» \(июнь 2025\)/u], ['what does Leo hate?', /^\? Nothing Leo wrote to me says so\.$/u],
  ]);
});
test('who lives there, by what each said last', async () => {
  await each(life, [['Who lives in Porto?', /^By what was written then: Leo \(Sep 2024\)\.$/u], ['which of my friends live in Bergen', /Wanda \(Mar 2025\)/u], ['кто живёт в Риме', /^\? Здесь не сказано, кто там живёт\.$/u]]);
  await none(life, ['who lives in Porto'], /Wanda/u);
});
test('the concerts and the weddings I was at', async () => {
  await each(life, [
    ['What concerts did I go to?', /^2 lines of mine here are about concerts, from 2018 to 2023\. On Oct 10, 2023 I wrote: Ходили на концерт/u], ['на каких концертах я была', /^Здесь 2 мои записи о концертах/u],
    ['When did I last go to a concert?', /^On Oct 10, 2023/u],
  ]);
  await none(life, ['what weddings did I go to'], /bus inspection/u);
});
test('the last time I did it was me, and I did it', async () => {
  await each(life, [
    ['When did I last swim?', /^On Jul 21, 2019 I wrote: I swam across the bay/u], ['когда я последний раз плавала', /^21 июля 2019/u], ['when was the last time I rode a horse', /^\? Nothing here says when that was last\.$/u],
    ['What was the last thing I bought?', /^On Dec 12, 2025 I wrote: Bought a ladder/u], ['what did I buy in December 2023', /blue teapot/u], ['when did I last get a haircut', /I got a haircut by the harbor/u],
  ]);
});
test('what I wanted to be, what my name means, and my job there', async () => {
  await each(life, [
    ['What did I want to be when I was a kid?', /lighthouse keeper/u], ['What does my name mean?', /small hill/u], ['what does Leos name mean', /^\? Nothing here says what the name means\.$/u],
    ['What was my job at Harbor Lights?', /Junior clerk at Harbor Lights/u], ['кем я работала в Harbor Lights', /Junior clerk at Harbor Lights/u],
  ]);
  const small_ = small({ today: '2026-12-26', people: ['Leo Hart'], diary: [['2024-01-02', 'Leo is in a good mood.']] });
  await each(small_, [['what did I want to be when I was a kid', /^\? Nothing here says what I wanted to be as a kid\.$/u]]);
});
test('my therapist is not the one who works on backs', async () => {
  const backs = small({ today: '2026-12-26', people: ['Manual therapist in Leeds', 'Leo Hart'], replies: [['2026-08-01', 'Manual therapist in Leeds', 'tuesday at nine', 'ok']] });
  await each(backs, [['Who is my therapist?', /^\? Nothing here says who my therapist is\.$/u]]);
  const both = small({ today: '2026-12-26', people: ['Manual therapist in Leeds', 'Vera Therapist'], replies: [['2026-08-01', 'Vera Therapist', 'see you at five', 'yes']] });
  await each(both, [['who is my therapist', /^By the name in my chats: Vera Therapist\.$/u]]);
});
test('a note called what is asked, and a sum said of a job and of a first home', async () => {
  const one = small({
    today: '2026-12-26',
    notes: [
      ['2016-11-03', 'I dyed my hair green', 'It lasted a week.'], ['2021-05-05', 'Wanda dyed her hair', 'Red.'], ['2014-02', 'Night porter at Hotel Aurora', 'Until 2015. A quiet place with one loud clock. The pay was $310 a month and a breakfast.'],
      ['2015-09-01', 'I rented a room in Bergen', 'Above a bakery, $420 a month, and it smelled of bread.'], ['2018-04-01', 'Rented a studio by the harbor in Bergen', 'With a view of a crane, $900 a month.'],
    ],
  });
  await each(one, [
    ['When did I finally dye my hair green?', /^On Nov 3, 2016 I wrote: I dyed my hair green/u], ['how much did I make at Hotel Aurora', /\$310 a month/u],
    ['How much was the first place we rented in Bergen?', /\$420 a month/u],
  ]);
});
