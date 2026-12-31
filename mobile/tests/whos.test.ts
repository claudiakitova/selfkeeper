// Questions that ask for a person (src/core/whos.ts): in the made-up life of the app, and in small ones where nothing says it. Everybody
// here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey } from '../src/core/mine.ts';
import { sameWho } from '../src/core/whos.ts';
import { each, irene, none, small } from './small.ts';

const TODAY = '2026-12-26';
const her = irene({}, TODAY);
const MOVED = 'I moved in with Leo on Apr 1, 2022. Nothing here says that has changed.';

test('who I live with is told by the day I moved in, and never by a wish to live somewhere', async () => {
  await each(her, [['Who do I live with?', MOVED], ['who lives with me', MOVED], ['Do Leo and I live together?', MOVED], ['Do I live with Leo?', MOVED], ['Do I live alone?', MOVED], ['Do I live with Anna?', '? Nothing here says that I live with Anna.'], ['С кем я живу?', /^1 апреля 2022, мои слова: «Moved in with Leo: The apartment near the park»\. О том, что это изменилось, здесь ничего нет\.$/u]]);
  const life = (...notes: string[]) => small({ people: ['Leo Hart', 'Anna Berg'], notes: notes.map((text, i) => [`2024-0${i + 1}-10`, text] as [string, string]), today: TODAY });
  await each(life('I wish I lived with Leo', 'Anna and Leo moved in together'), [['Who do I live with?', '? Nothing here says who I live with.']]);
  await each(life('Moved in with Leo', 'Leo moved out'), [['Who do I live with?', '? Nothing here says who I live with.']]);
  await each(life('Moved in with Leo', 'We broke up'), [['Who do I live with?', '? Nothing here says who I live with.'], ['Am I single?', /^\?/u]]);
  await each(life('Съехались с Лео'), [['С кем я живу?', /Съехались с Лео/u]]);
});

test('somebody I marked as gone or keep out is not who I live with', async () => {
  const at = (mine: Record<string, string>) => small({ people: ['Leo Hart'], notes: [['2024-01-10', 'Moved in with Leo']], today: TODAY, mine });
  for (const mine of [{ [mineKey.personGone('Leo Hart')]: 'yes' }, { 'person:Leo Hart:quiet': 'yes' }]) await none(at(mine), ['Who do I live with?', 'Who lives with me?', 'Am I single?', 'Who is my family?'], /Leo/u);
});

test('my friends and my family', async () => {
  await each(her, [
    ['list my friends', 'The people I write with most are Anna (1,502 messages), Leo (1,321) and Sofia (188).'],
    ['Who is my family?', 'From my family, I write with Grandpa (983 messages) and Mom (880).'],
    ['Кто моя семья?', 'Моя семья в переписке: дедушка (983 сообщения) и мама (880).'],
    ['Who was my best friend in 2020?', /^In 2020 I wrote most with Anna Berg: 204 messages\./u],
    ['Who ghosted me?', /^I haven't written with Daniel Ross since Jun 25, 2024\./u],
  ]);
  await each(small({ people: ['Kim'], today: TODAY }), [['Who is my family?', '? Nothing here says who my family is.']]);
});

test('love that nobody wrote down is told by what I did write', async () => {
  const said = "I haven't said so here. I moved in with Leo on Apr 1, 2022.";
  await each(her, [['Am I single?', said], ['Do I have a boyfriend?', said], ['Am I in a relationship?', said]]);
  await each(small({ people: ['Kim'], today: TODAY }), [['Am I single?', /^\? /u]]);
});

test('who says something to me, by their messages', async () => {
  await each(her, [
    ['Who calls me sweetheart?', 'Grandpa, in 96 messages here, the last on Nov 23, 2026.'],
    ['Who says good morning to me?', 'Leo, in 15 messages here, the last on May 23, 2026.'],
    ['Кто называет меня sweetheart?', 'Дедушка: 96 сообщений с этими словами, последнее 23 ноября 2026.'],
  ]);
  await none(her, ['Who calls me first?', 'Who said that?', 'Who wrote to me yesterday?'], /in \d+ messages? here/u);
});

test('who was there: a line of mine that has us together, else that nothing says it', async () => {
  await each(her, [
    ["who was at grandpas 90th", 'On Jun 18, 2023 I wrote: Grandpa turned 90: The whole family came.'],
    ['who was with me in krakow', 'On May 14, 2026 I wrote: Krakow with Grandpa: He showed me the street he grew up on.'],
    ['Who did I go to Lisbon with?', '? Nothing here says who was with me in Lisbon.'],
    ['С кем я ездила в Лиссабон?', '? Здесь не сказано, кто был со мной в Лиссабоне.'],
    ['Who was in the canoe with me?', '? Nothing here says who was there.'], // "Told Leo about the canoe" is no word of who was in it
    ['Who did I spend Christmas with?', '? Nothing here says who I spent Christmas with.'],
  ]);
  const party = small({ people: ['Leo Hart', 'Nina Vogel'], notes: [['2024-12-25', 'Christmas at home with Nina'], ['2025-03-08', "Anna's wedding"]], today: TODAY });
  await each(party, [['Who did I spend Christmas with in 2024?', 'On Dec 25, 2024 I wrote: Christmas at home with Nina'], ['Who was at my wedding?', '? Nothing here says who was there.']]);
});

test('somebody’s knee, name and cat, and my last words to them', async () => {
  await each(her, [
    ['how is grandpas knee', 'On Nov 28, 2026 Grandpa wrote: “All good, the knee is better.”'],
    ["What's my mom's name?", "? Nothing here says it. In my chats it's “Mom”."],
    ['Who is Pixel?', 'Pixel is my cat. On Mar 9, 2024 I wrote: Adopted Pixel the cat'],
    ['When did I last write to Daniel?', 'I last wrote to Daniel Ross on Jun 9, 2024: “are you free this week?” The last message from Daniel is from Jun 25, 2024.'],
    ['Who is Leo?', /^I met Leo on Mar 14, 2021, and we moved in together on Apr 1, 2022\. We have written 1,321 messages here/u],
  ]);
  await none(her, ['How is Leo doing?', "When is Leo's birthday?", "Who is Leo's mom?"], /the knee|wrote: “.*(?:doing|birthday)/u);
});

test('what we talk about, by what comes up in our messages', async () => {
  await each(her, [
    ['What do Anna and I talk about?', /^Something Anna and I write about: books \(19 messages\)\. I wrote to Anna Berg on /u],
    ['What do Grandpa and I talk about?', /^Things Grandpa and I write about: the garden \(153 messages\) and drawing and painting \(14\)\. /u],
  ]);
  await none(her, ['What do Mom and I talk about?', 'What did Leo and I talk about in 2022?'], /and I write about: .*\([1-4] messages\)/u);
});

test('new people of a year whose chat begins in it', async () => {
  await each(her, [
    ['Did I meet anyone new in 2023?', 'My first message with Sofia here is from February 2023. We may have known each other before.'],
    ['Did I meet anyone new in 2024?', /^Going by my messages, nobody new in 2024\./u],
  ]);
});

test('the same question in other words', () => {
  for (const [asked, same] of [['list of my friends', 'Who are my closest friends?'], ['who havent i spoken to in ages', 'Who did I lose touch with?'], ['the story of how I met Leo', 'How did I meet leo?'], ['when was grandpa born', 'How old is grandpa?'], ['last msg from leo', 'What did leo write last?'], ['с кем я давно не общалась', 'С кем я перестала общаться?']]) assert.equal(sameWho(asked), same, asked);
  for (const other of ['When was I born?', 'Who is Leo?', 'What did Leo write last week?', 'How did we meet up yesterday?']) assert.equal(sameWho(other), null, other);
});

test('a question about me isn’t answered by what others wrote of themselves', async () => {
  const chat = (words: string) => small({ replies: [['2024-02-10', 'Florence Reed', words, 'Wow']], today: TODAY });
  await none(chat('We got married in Rome'), ['Am I married?', 'Did I get married?'], /Rome/u);
  await none(chat('I moved to Paris'), ['Did I move to Paris?', 'When did I move to Paris?'], /wrote/u);
  await each(chat('We got married in Rome'), [['What did Florence write about Rome?', /We got married in Rome/u]]);
  await each(chat('You left your umbrella in Rome'), [['Where did I leave my umbrella?', /You left your umbrella/u]]);
});

test('an event with the name of a town in it is no trip', async () => {
  const ask = (event: string) => small({ calendar: [['2024-02-10', event]], today: TODAY });
  await none(ask('Paris team standup'), ['Have I been to Paris?', 'Была ли я в Париже?'], /standup/u);
  await each(ask('Flight to Paris'), [['Have I been to Paris?', /Flight to Paris/u]]);
  await none(ask('Birthday party of the twins (kids of a client)'), ['Do I have kids?', 'Do I have twins?'], /client/u);
});
