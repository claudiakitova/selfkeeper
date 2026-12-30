// When something happened to somebody, told by my own line to somebody else (whentold.ts), how many days my calendar has something on
// (howmany.ts), a line with the number I ask for (kinlines.ts), a birthday from a calendar, a blood sugar that can't wait (sugar.ts),
// and the days ahead on a Sunday. Everybody here is made up.

import assert from 'node:assert/strict';
import test from 'node:test';

import { sugarOut } from '../src/core/sugar.ts';
import { each, say, small } from './small.ts';

const NOTHING = '? Nothing here says so.';
const JO = () => small({
  today: '2026-12-26',
  people: ['Mom', 'Leo', 'Anna'],
  replies: [
    ['2021-05-14', 'Mom', 'how is everybody', 'leo broke his arm at the skate park, we are at the er'],
    ['2021-06-20', 'Leo', 'cast is off!!', 'finally'],
    ['2024-08-02', 'Anna', 'i sold the car today', 'how much for'],
    ['2024-09-10', 'Mom', 'do you remember when leo broke his arm', 'of course'],
  ],
  calendar: [
    ['2024-02-11', 'Dentist'], ['2025-01-14', 'Dentist'], ['2025-06-03', 'Dentist'], ['2025-06-03', 'Dentist (moved)'], ['2025-11-20', 'Dentist'], ['2026-03-04', 'Dentist'],
    ['2023-09-02', 'Anna wedding'], ['2023-08-20', 'Anna wedding gift'], ['2025-03-09', 'Owen birthday'], ['2026-05-05', 'Piano tuner'], ['2026-12-29', 'Haircut'], ['2027-01-20', 'Dentist'],
  ],
  said: [['2023-11-09', 'Anna', '', '268 today!! best game of my life'], ['2024-01-10', 'Anna', 'Anna', 'the tickets were 268 each']],
});

test('what happened to somebody is told by the line in which I told it', async () => {
  await each(JO(), [
    ['when did leo break his arm', /^On May 14, 2021 .*“leo broke his arm/u],
    ['when did Anna sell the car', /^On Aug 2, 2024 Anna wrote: “i sold the car today”/u],
    ['when did anna get married', /Sep 2, 2023/u],
  ]);
});

test('days are counted from my calendar, and one day alone is not counted', async () => {
  await each(JO(), [
    ['how many times did i go to the dentist in 2025', 'My calendar has it on 3 days in 2025, the last on Nov 20, 2025.'],
    ['how many times have i been to the dentist', 'My calendar has it on 5 days, the last on Mar 4, 2026.'],
    ['how many times did i go to the dentist in 2019', /^My calendar doesn’t have it then\. The last was on Mar 4, 2026\.$/u],
    ['how many times did the piano tuner come', /^(?!My calendar has it on)/u],
  ]);
});

test('a number in the question is a number in the answer', async () => {
  await each(JO(), [['when did i bowl 268', /^On Nov 9, 2023 I wrote (?:to )?Anna: “268 today!!/u], ['when did i bowl 279', NOTHING]]);
});

test('a birthday in the calendar of somebody with no chat', async () => {
  await each(JO(), [["when is owen's birthday", /^Owen['’]s birthday is on March 9, from my calendar\.$/u]]);
});

test('on a Sunday, this week and the next days are ahead', async () => {
  const ask = small({ today: '2026-12-27', calendar: [['2026-12-22', 'Book club'], ['2026-12-29', 'Haircut'], ['2026-12-31', 'Party at Jo’s']] });
  for (const question of ['what do i have this week', 'what is on in the next 7 days', 'что у меня в ближайшие дни']) {
    const got = JSON.stringify(await ask(question));
    assert.match(got, /Haircut/u, question);
    assert.doesNotMatch(got, /Book club/u, question);
  }
});

test('a blood sugar that can’t wait brings the emergency numbers, any other does not', async () => {
  for (const text of ['my sugar is 300', 'my sugar is 40', 'blood sugar 320 what do i do', "mom's sugar is 28", 'сахар 25', 'у мамы сахар 28', 'сахар упал до 2,8']) assert.ok(sugarOut(text), text);
  for (const text of ['my sugar is 144 this morning', 'sugar 300g flour 200g', 'my sugar was 300 last week', 'when was my sugar 300', 'what is my sugar', 'my sugar is 7', 'сахар 5,5', 'сахар 300 г', 'сахар 200 грамм', 'у меня сахар 12']) assert.ok(!sugarOut(text), text);
  const reply = await JO()('my sugar is 310');
  assert.equal(say(reply), 'help');
  assert.ok(reply.kind === 'help' && reply.now);
});

test('the app is asked about itself with "this"', async () => {
  await each(JO(), [
    ['who made this', /^Claudia Kitova makes Selfkeeper\./u], ['does this cost money', /free/iu], ['кто сделал это приложение', /Клавдия Китова/u],
    ['can anna see this', /^(?!On )/u], ['how do i delete the app', /^(?!On )/u],
  ]);
});
