// A wrong answer is worse than none: whose job, whose words and whose baby a line tells of, and what it only looks like
// (src/core/holds.ts, everydaylists.ts, kinfacts.ts). Everybody here is made up.

import { test } from 'node:test';

import { each, small } from './small.ts';

const today = '2026-12-26';

test('somebody else’s job isn’t told by mine', async () => {
  const life = small({ today, people: ['Hugo Lind'], notes: [['2014-09-02', 'My job at the lighthouse', 'Hugo came by with a ladder and a lamp.']], lasts: { 'Hugo Lind': '2026-05-20' } });
  await each(life, [["What was Hugo's job in 2014?", /^\? /u]]);
});
test('what somebody said is told by a line with their words', async () => {
  const life = small({
    today, people: ['Wanda Moss'], lasts: { 'Wanda Moss': '2026-05-20' },
    notes: [['2015-06-07', 'I went to the kite parade', 'I left Wanda at the station with the sandwiches.'], ['2016-03-04', 'The lake froze over', 'Wanda said the lake sounded like a violin.']],
  });
  await each(life, [['What did Wanda say about the kite parade?', /^\? /u], ['What did Wanda say about the lake?', /sounded like a violin/u]]);
});
test('a thing I bought has a name', async () => {
  const life = small({ today, posts: [['2018-08-20', 'The shop was open. Bought!'], ['2018-04-04', 'I bought a green accordion on the pier.'], ['2019-04-04', 'Долго думала у витрины. Купила.']] });
  await each(life, [['What did I buy in 2018?', /green accordion/u], ['что я купила в 2019', /^(?!.*Купила)/u]]);
});
test('«потеряли» is something they did', async () => {
  const life = small({ today, posts: [['2018-08-20', 'В гардеробе потеряли чей-то цилиндр.'], ['2019-08-20', 'Я потеряла красный зонт в трамвае.']] });
  await each(life, [['что я потеряла в 2018', /^(?!.*цилиндр)/u], ['что я потеряла в 2019', /красный зонт/u]]);
});
test('who had a baby that year is told by that year alone', async () => {
  const life = small({ today, notes: [['2023-07-19', 'The aquarium has a baby octopus', 'It hides in a teacup.'], ['2020-05-05', 'A quiet spring', 'Rain on the roof.']] });
  await each(life, [['Who had a baby in 2020?', /^\? /u]]);
});
test('whom I lived with needs somebody in it', async () => {
  const life = small({ today, notes: [['2013-11-08', 'Living in Tromsø above a bakery', 'The dark is soft there.'], ['2016-02-03', 'I lived with two trombonists', 'They practiced at night.']] });
  await each(life, [['Who did I live with in 2013?', /^\? /u], ['with whom did I live in 2016', /two trombonists/u]]);
});
test('asking about it isn’t doing it', async () => {
  const life = small({ today, notes: [['2012-05-03', 'I asked about the tango course', 'The desk was closed.'], ['2014-10-01', 'I took the tango course', 'My shoes squeaked.']] });
  await each(life, [['When did I take the tango course?', /Oct 1, 2014/u]]);
});
test('the one I wrote with most is named when only the number is open', async () => {
  const names = Array.from({ length: 12 }, (_, n) => `Friend ${'ABCDEFGHIJKL'[n]}${'abcdefghijkl'[n]}`);
  const life = small({
    today, people: ['Priya Nair', ...names],
    talk: [['2019-02', 'Priya Nair', 400], ...names.map((name, n): [string, string, number] => ['2019-03', name, 20 + n]), ['2019-04', 'Priya Nair', 300]],
    lasts: { 'Priya Nair': '2026-05-20' },
  });
  await each(life, [['Who did I write with most in 2019?', /^In 2019 I wrote most with Priya Nair: (?:at least )?700 messages\./u], ['who was i closest to in 2019', /Priya Nair/u], ['с кем я больше всего переписывалась в 2019', /Priya|Прией/u]]);
});
test('a birthday in either order of the words', async () => {
  const life = small({
    today, people: ['Vera'], lasts: { Vera: '2026-05-20' },
    calendar: [['2026-09-15', "Vera's birthday"]], said: [['2024-10-03', 'Vera', 'Vera', 'У Агнес родились близнецы, оба рыжие']],
  });
  await each(life, [['когда у Веры день рождения', /15 сентября/u], ['когда день рождения у Веры', /15 сентября/u]]);
});
test('a gift for somebody else, a gift that is only asked about and a promise to myself', async () => {
  const life = small({
    today, people: ['Agnes Bell', 'Leo Hart'], lasts: { 'Agnes Bell': '2026-05-20', 'Leo Hart': '2026-06-21' },
    replies: [['2024-07-07', 'Agnes Bell', 'I found a present for Hugo, a brass kettle', 'he will polish it daily'], ['2024-11-30', 'Agnes Bell', 'is the drum a present?', 'no, a table']],
    said: [['2023-02-02', 'Leo Hart', '', 'I promised myself a week without trombones']],
  });
  await each(life, [['What did Agnes give me?', /^\? /u], ['What did I promise Leo?', /^(?!.*trombones)/u]]);
});
test('one word taken for another', async () => {
  const life = small({
    today,
    posts: [['2020-02-11', 'Зонтик из листьев пальмы, купила у моряка на пристани.']],
    notes: [['2021-08-08', 'The recipe cards are on Google Drive', 'All forty of them.'], ['2022-03-03', 'I drove the ice cream van', 'It played a waltz.'], ['2017-05-05', 'Ночью готовилась к экзамену по гончарному делу', 'Глина была везде.']],
  });
  await each(life, [['где я купила пальто', /^\? /u], ['When did I learn to drive?', /^\? /u], ['что я готовила в 2017', /^(?!.*экзамен)/u], ['что я ела вчера', /^\? (?!Eli)/u]]);
});
test('who taught me, who did it for me, and how I felt', async () => {
  const life = small({
    today, people: ['Omar Reyes'], lasts: { 'Omar Reyes': '2026-05-20' },
    notes: [['2016-01-20', 'An angry goose at the gate', 'It would not let the mail in.'], ['2018-02-02', 'Priya taught me to juggle', 'Three lemons.']],
    posts: [['2015-09-09', 'По тому, как кто жонглирует, видно, у какого клоуна он учился жонглировать.']],
  });
  await each(life, [['Who was I angry at in 2016?', /^\? /u], ['Who taught me to juggle?', /Priya taught me/u], ['кто научил меня жонглировать', /^(?!.*клоун)/u]]);
});
test('a word in a link was said by nobody, and childhood is long ago', async () => {
  const life = small({
    today, people: ['Priya Nair'], lasts: { 'Priya Nair': '2026-05-20' }, mine: { 'about:born': '1984' } as never,
    replies: [['2025-05-05', 'Priya Nair', 'https://shop.example/umbrella-oslo-7-large', 'which one is it?']],
    notes: [['2019-10-10', 'I was afraid of the diving board', 'A child behind me counted to ten.'], ['2015-04-04', 'I was afraid of owls as a child', 'They lived in the barn.']],
  });
  await each(life, [['What did Priya say about Oslo?', /^(?!.*shop\.example)/u], ['What was I afraid of as a child?', /owls/u]]);
});
test('how long I worked at a firm whose name is a word', async () => {
  const life = small({ today, work: [['2019-03', 'Clerk at Magnolia · Mar 2019 – Aug 2020']] });
  await each(life, [['What did I love as a child?', /^(?!.*wrote this)/u]]);
});
test('a last look at every answer', async () => {
  const life = small({
    today, people: ['Priya Nair', 'Hugo Lind'], lasts: { 'Priya Nair': '2026-05-20', 'Hugo Lind': '2026-05-21' },
    replies: [['2021-04-04', 'Hugo Lind', 'я люблю в операх только антракт', 'и буфет'], ['2025-05-05', 'Priya Nair', 'https://shop.example/poems-and-paper', 'which one is it?']],
    notes: [['2022-07-07', "Hugo's mom sailed to the lighthouse", 'She steered with her elbow.'], ['2020-01-01', 'How to change a life jacket', 'A book about boats.']],
  });
  await each(life, [['что Прия любит есть', /^\? /u], ['What did Priya say about my poems?', /^\? /u], ['When did Mom and I sail to the lighthouse?', /^\? /u], ['Which book changed my life?', /^\? /u]]);
});
test('a blood type is told by a line that has one', async () => {
  const life = small({
    today, people: ['Hugo Lind'], lasts: { 'Hugo Lind': '2026-05-20' },
    replies: [['2025-03-03', 'Hugo Lind', 'the regatta form has a box for my blood type', 'leave the box empty and draw a whale']],
    notes: [['2017-10-10', 'Donor card', 'Blood type AB negative, valid for ten years.']],
  });
  await each(life, [['what is my blood type', /AB negative/u], ["what's my blood type?", /AB negative/u]]);
  const none = small({ today, people: ['Hugo Lind'], lasts: { 'Hugo Lind': '2026-05-20' }, replies: [['2025-03-03', 'Hugo Lind', 'какая у тебя группа крови', 'понятия не имею']] });
  await each(none, [['какая у меня группа крови', /^\? /u]]);
});
test('what somebody else did isn’t told as mine', async () => {
  const life = small({
    today, people: ['Hugo Lind', 'Priya Nair'], lasts: { 'Hugo Lind': '2026-05-20', 'Priya Nair': '2026-05-21' },
    replies: [['2022-07-07', 'Hugo Lind', 'i sprained my ankle at the sack race', 'oh no. ice it'], ['2021-06-06', 'Priya Nair', 'ready for the regatta', 'i sprained my thumb on the oar']],
  });
  await each(life, [['when did i sprain my ankle', /^\? /u], ['when did i sprain my thumb', /thumb on the oar/u], ['when did Hugo sprain his ankle', /sack race/u]]);
});
