// "Tell me about Oslo" (src/core/tellabout.ts), the stays in a place I came back to (lived.ts), who somebody is when a note has our wedding
// (whos.ts), and what a small question lost to a rule that knew less: how long I have known somebody, when I learned something, how many
// posts I wrote. Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey, withMine } from '../src/core/mine.ts';
import { each, none, say, small } from './small.ts';

const HOMES: [string, string, string][] = [['Graz', '1990-02', '2015-08'], ['Oslo', '2015-09', '2016-01'], ['Graz', '2016-02', '2018-04'], ['Oslo', '2018-05', '2022-10'], ['Vienna', '2022-11', '2026-12']];
const life = small({
  today: '2026-12-26', homes: HOMES, people: ['Wanda Moss', 'Leo Hart'],
  work: [['2018-06', 'Started as baker at Harbor Lights'], ['2022-09', 'Left Harbor Lights']],
  notes: [
    ['2018-05-12', 'I came back to Oslo', 'With two bags and the sewing machine.'], ['2019-02-02', 'The night bus in Oslo broke down', 'We walked.'], ['2022-10-20', 'A farewell dinner in Oslo'],
    ['2018-06-04', 'My first morning at Harbor Lights', 'Flour everywhere.'], ['2022-09-15', 'I was let go from Harbor Lights'],
    ['2020-03-08', 'My pottery course began', 'Six of us.'], ['2020-06-01', 'The pottery course ended with a small show'],
    ['2021-07-10', 'Leo decided to leave Vienna for Oslo', 'He was tired of the heat.'], ['2015-06-20', 'Leo and I got married', 'Eleven guests and rain.'], ['2014-01-15', 'I met Leo', 'At the ice rink.'],
    ['2023-04-04', 'I met Omar: a 31-year-old carpenter who whistles'],
  ],
});

test('a town, a job and a course are told by the years and by my titles', async () => {
  await each(life, [
    ['tell me about oslo', /^I lived in Oslo from September 2015 to January 2016 and from May 2018 to October 2022\. From my notes: May 12, 2018, “I came back to Oslo”; .+Oct 20, 2022, “A farewell dinner in Oslo”\.$/u],
    ['расскажи про осло', /^Мой дом был в Осло с сентября 2015 по январь 2016 и с мая 2018 по октябрь 2022\. Из моих записей: /u],
    ['tell me about harbor lights', /^I worked at Harbor Lights as baker, June 2018 to September 2022\. From my notes: Jun 4, 2018, “My first morning at Harbor Lights”; Sep 15, 2022, “I was let go from Harbor Lights”\.$/u],
    ['tell me about the pottery course', 'From my notes: Mar 8, 2020, “My pottery course began”; Jun 1, 2020, “The pottery course ended with a small show”.'],
    ['when did i live in oslo', 'I lived in Oslo from September 2015 to January 2016 and from May 2018 to October 2022.'],
    ['when did i live in vienna', /November 2022/u],
  ]);
  await none(life, ['tell me about my day', 'tell me about my wedding', 'tell me about leo'], /^From my notes/u);
});
test('leaving a place is told by the town I went to, and never by somebody who moved there', async () => {
  await each(life, [['when did i move out of oslo', /Vienna in November 2022/u], ['when was i in oslo for the first time', /2015/u]]);
  await none(life, ['why did i leave oslo'], /leave Vienna for Oslo/u);
});
test('who somebody is begins with how we met and our wedding', async () => {
  assert.match(say(await life('who is leo')), /^(?:I met Leo .+, and we|Leo Hart and I) got married on Jun 20, 2015\. We have written/u);
  const parted = small({ today: '2026-12-26', people: ['Leo Hart'], notes: [['2015-06-20', 'Leo and I got married'], ['2019-10-01', 'Leo and I got divorced']] });
  assert.doesNotMatch(say(await parted('who is leo')), /married/u);
  // "Hugo met Dad" is no day on which I met him
  const kin = small({ today: '2026-12-26', people: ['Dad', 'Hugo Lind'], notes: [['2016-08-11', 'Hugo met Dad', 'They talked about bees.']] });
  assert.doesNotMatch(say(await kin('tell me about my dad')), /I met Dad/u);
});
test('an age is no number of years together, and the day we met may tell one', async () => {
  const ages = small({
    today: '2026-12-26', people: ['Omar Reyes', 'Leo Hart', 'Priya Nair', 'Dad'], notes: [['2023-04-04', 'I met Omar', 'He is a 31-year-old carpenter who whistles.']],
    replies: [['2026-01-15', 'Leo Hart', 'to us', 'Happy anniversary! 12 years since we met'], ['2026-06-09', 'Dad', 'Our neighbors had a baby girl this morning', 'Wow'], ['2026-06-09', 'Priya Nair', 'hi there', 'Priya says hi']],
  });
  await each(ages, [['how old is omar', /^Omar was 31 on Apr 4, 2023, so 34 or 35 now\.$/u]]);
  await none(ages, ['how old is leo'], /12/u);
  await none(ages, ['how old is priya'], /months/u);
  const me = small({ today: '2026-12-26', mine: withMine({}, mineKey.answer('born'), 'March 8, 1992, in Graz'), notes: [['2020-03-08', 'My birthday']] });
  assert.match(say(await me('how old am i')), /^I was born (?:on March 8, 1992\. I’m 34\.|in 1992\. I turn 34 in 2026\.)$/u);
});
test('where somebody lives needs a place, and them living there', async () => {
  const where = small({
    today: '2026-12-26', people: ['Wanda Moss', 'Leo Hart', 'Mom'], notes: [['2016-09-09', 'Mom moved into my little house in Graz', 'With both cats.'], ['2024-02-02', 'I thought about why I moved to Oslo', 'It annoyed me once Leo appeared.']],
    replies: [['2026-08-03', 'Wanda Moss', 'what a strange world we live in', 'it is'], ['2026-08-04', 'Leo Hart', 'my cousin lives in Bergen', 'lucky']],
  });
  await each(where, [['where does mom live', /Mom moved into my little house in Graz/u], ['where does wanda live', /^\? /u], ['where does leo live', /^\? /u]]);
});
test('what an earlier rule knew stays', async () => {
  const one = small({
    today: '2026-12-26', homes: HOMES, people: ['Wanda Moss'], replies: [['2019-06-01', 'Wanda Moss', 'hello from the ferry', 'hello you'], ['2024-05-05', 'Wanda Moss', 'they said it is known for its cheese', 'sounds good']],
    posts: [['2020-05-01', 'Posted my last loaf before the holidays'], ['2021-05-01', 'Rain again'], ['2022-05-01', 'The tram was late']],
    notes: [['1996', 'I started learning German at six', 'My grandmother had me read to her.'], ['2017-10-30', 'Since learning Norwegian I mix up my German articles'], ['2025-10-18', 'Wanda came to see me', 'She slept on the sofa and we repaired the kite.']],
  });
  await each(one, [
    ['how long have i known wanda', /^The first message between Wanda Moss and me here is from Jan 1, 2019/u], ['how many posts did i write', 'I wrote 3 posts.'], ['when did i learn german', /1996/u],
    ['when did i last see wanda', /^The last time we were together in my notes: Oct 18, 2025/u], ['when did i move to vienna', /November 2022/u],
  ]);
});
test('a wedding stands when months of "my husband" follow a breakup, and ends with a divorce', async () => {
  const wed: [string, string, string?] = ['2015-06-20', 'Leo and I got married', 'Eleven guests and rain.'];
  const after: [string, string][] = [['2021-02-03', 'My husband burned the rice'], ['2021-08-09', 'Snow shoes for my husband'], ['2022-05-05', 'My husband sings in the shower']];
  const more = small({ today: '2026-12-26', people: ['Leo Hart'], notes: [wed, ...after, ['2020-07-01', 'We broke up'], ['2023-01-10', 'We broke up'], ['2024-04-04', 'My husband Bertrand laughed', 'A story from a magazine.']] });
  assert.match(say(await more('who is leo')), /^(?:I met Leo .+, and we|Leo Hart and I) got married on Jun 20, 2015\./u);
  for (const last of ['We got divorced', 'My divorce is final']) {
    const over = small({ today: '2026-12-26', people: ['Leo Hart'], notes: [wed, ...after, ['2023-01-10', last]] });
    assert.doesNotMatch(say(await over('who is leo')), /married/u, last);
  }
});
