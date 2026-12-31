// What anybody would ask about themselves first (src/core/mybasics.ts). Everybody here is made up.

import { test } from 'node:test';

import { each, small } from './small.ts';

const life = small({
  today: '2026-12-26', people: ['Wanda Moss', 'Leo Hart'],
  notes: [
    ['1998-05', 'My first love was Hugo Lind', 'He played the triangle.'], ['2016-04-10', 'I started Italian lessons', 'The teacher sings.'], ['2017-01-15', 'The parrot knows some strange language', 'Mostly about ladders.'],
    ['2018-10-04', 'A film about kids and balloons', 'Choose a balloon.'], ['2021-03-06', 'I am an atheist', 'I said it to the choir, and we went on singing.'], ['2019-06-06', 'Leo became my boyfriend', 'On a ferry.'],
  ],
  diary: [['2022-09-12', 'A long day of forms and queues, three phones that rang at once, nobody at the desk, and by the evening I knew that I want to have kids one day.']],
  replies: [['2026-05-20', 'Wanda Moss', 'the ferry leaves at six', 'i am at the pier'], ['2026-06-21', 'Leo Hart', 'soup is ready', 'and you are the best']],
  lasts: { 'Wanda Moss': '2026-05-20', 'Leo Hart': '2026-06-21' },
});
test('who wrote last is told by the newest message', async () => {
  await each(life, [['Who texted me last?', /^Leo Hart, on Jun 21, 2026\. That's the newest message in my chats here\.$/u], ['кто мне писал последним', /^Leo Hart, 21 июня 2026\./u]]);
});
test('what I think of children and of God is in my own words', async () => {
  await each(life, [['Do I want kids?', /I want to have kids one day/u], ['do I believe in God', /I am an atheist/u]]);
  const bare = small({ today: '2026-12-26', notes: [['2018-10-04', 'A film about kids and balloons', 'Choose a balloon.']] });
  await each(bare, [['do I want kids?', /^\? Nothing here says whether I want kids\.$/u], ['верю ли я в бога', /^\? Здесь не сказано, верю ли я в Бога\.$/u]]);
});
test('the first one is called the first', async () => {
  await each(life, [['Who was my first love?', /My first love was Hugo Lind/u], ['who was my first boyfriend', /^\? Nothing here says who my first boyfriend was\.$/u]]);
});
test('why I didn’t is told by the sentence that says so, and the one after it', async () => {
  const one = small({
    today: '2026-12-26',
    notes: [['2019-10-12', 'Two tickets for the glass museum', 'Wanda had won them. I couldn’t make it to the museum. The goat had eaten the map. Soup for dinner.'], ['2020-01-05', 'A postcard from the glass museum', 'Wanda sent it.']],
  });
  await each(one, [["Why didn't I make it to the glass museum?", /make it to the museum\. The goat had eaten the map\.$/u], ['why didnt i go to the glass museum', /The goat had eaten the map/u]]);
});
test('what I thought of a film, in either alphabet', async () => {
  const one = small({ today: '2026-12-26', posts: [['2017-03-03', 'Посмотрела «Паддингтона». Плакала над мармеладом.'], ['2018-08-08', 'I watched Paterson on the ferry. The dog is the best actor.'], ['2019-09-09', 'Paddington station, again.']] });
  await each(one, [['What did I think of Paddington?', /Плакала над мармеладом/u], ['как мне Паддингтон', /Плакала над мармеладом/u], ['did I like Paterson', /The dog is the best actor/u]]);
});
test('what is said by the way is left out of a question about a thing, and nothing else is', async () => {
  const one = small({ today: '2026-12-26', people: ['Leo Hart'], notes: [['2007', 'I bought a Motorola at the flea market', 'It sang when it fell.']] });
  await each(one, [
    ['what was that phone I had in 2007, I loved it', /Motorola/u], ['что за телефон у меня был в 2007 я его обожала', /Motorola/u],
  ]);
});
test('a short sentence about two people is not cut in the middle of the next one', async () => {
  const one = small({ today: '2026-12-26', people: ['Hugo Lind'], notes: [['2011-08-19', 'I met Hugo Lind; the two of us painted a rowboat: It was orange for a week, and then the rain took the paint off, and we painted it green, with stars on it and a moon.']] });
  await each(one, [['when did I meet Hugo', /I met Hugo Lind; the two of us painted a rowboat…$/u]]);
});
