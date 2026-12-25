// A question about my own birthday isn't answered with somebody else's (src/core/mybirthday.ts), and what I got for it only by a line
// about a gift (gifts.ts). Irene and everyone here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { notMine, onMine } from '../src/core/mybirthday.ts';
import { each, irene, none, small } from './small.ts';

const MISSING = "? My own birthday isn't in my data.";
const MISSING_RU = '? Моего дня рождения нет в моих данных.';

test('without my birthday in my data a line about somebody else’s is no answer', async () => {
  await each(irene(), [
    ...['Did Mom write to me on my birthday?', 'did leo text me on my bday', 'Where was I on my birthday in 2023?', 'Where did I celebrate my birthday?', 'What did I say about my birthday?', 'How old was I on my last birthday?'].map((q): [string, string] => [q, MISSING]),
    ...['Мама писала мне в мой день рождения?', 'Где я была в день рождения?', 'что я делала в день рождения', 'Где я была в день рождения в 2023 году?'].map((q): [string, string] => [q, MISSING_RU]),
    // somebody else's is told as before
    ["When is Mom's birthday?", /May 9/], ["What did I do on Mom's birthday?", /May 9/], ['Где я была в день рождения мамы?', /9 мая/], ["When was Anna's birthday party?", /^Anna's birthday is on March 13/], ['Did I say happy birthday to Mom on her birthday?', /С днём рождения, мама/],
  ]);
  await none(irene(), ["When is Mom's birthday?", "How was Anna's birthday?", "Did Mom write to me on Leo's birthday?", 'When is my wedding?', 'Whose birthday is next?', 'Когда день рождения у мамы?', 'Что писала мама в день рождения Анны?'], /My own birthday|Моего дня рождения/u);
});

const known = (more = {}) => small({ notes: [['2026-03-08', 'I turned 34', 'Cake on the balcony.']], posts: [['2021-05-09', 'Happy birthday, Mom!']], people: ['Leo Hart', 'Mom'], ...more });
test('with my birthday here, the answer is of that day or says it is about mine', async () => {
  await each(known(), [['What did I do on my birthday?', /^On Mar 8, 2026 I wrote: I turned 34/], ['Where was I on my birthday?', /Mar 8, 2026|Nothing here/], ['When is my birthday?', /^My birthday is on March 8/]]);
  await none(known(), ['Did Mom write to me on my birthday?', 'What did I say about my birthday?', 'Did I cry on my birthday?', 'Where was I on my birthday in 2021?', 'What did I get for my birthday?', 'Мама писала мне в мой день рождения?'], /Happy birthday, Mom/u);
  // the line itself says it is about mine, and a day or two around it is still that birthday
  const at = { birthday: () => '03-08' } as unknown as Parameters<typeof notMine>[2];
  const line = (say: string) => ({ kind: 'answer', say, from: 'diary', lines: [], rest: [] }) as unknown as Parameters<typeof notMine>[1];
  for (const say of ['On Jul 1, 2024 I wrote: “My birthday was the best day of the year.”', 'On Mar 9, 2025 I wrote: “Leo and I danced.”', 'On Mar 6, 2025 I wrote: “Baking.”']) assert.equal(notMine('Was my birthday good?', line(say), at), null, say);
  for (const say of ['On May 9, 2021 I wrote: “Happy birthday, Mom.”', 'On Mar 14, 2021 I wrote: Met Leo: At Anna’s birthday party.']) assert.equal(notMine('Was my birthday good?', line(say), at)?.kind, 'unknown', say);
  assert.equal(notMine('Was Mom’s birthday good?', line('On May 9, 2021 I wrote: “Happy birthday, Mom.”'), at), null);
});

test('«в день рождения» with nobody named is my own', () => {
  const nobody = () => null;
  assert.equal(onMine('Что я делала в день рождения?', nobody), 'Что я делала в мой день рождения?');
  assert.equal(onMine('кто мне писал в день рождения в 2023 году', nobody), 'кто мне писал в мой день рождения в 2023 году');
  for (const one of ['Когда день рождения?', 'Что я делала в день рождения мамы?', 'Что я делала в мой день рождения?', 'Что было в день рождения Анны?', 'Что я подарила на день рождения папе?', 'Did I sleep on my birthday?']) assert.equal(onMine(one, nobody), one);
  assert.equal(onMine('Что я писала маме в день рождения?', () => 'Mom'), 'Что я писала маме в день рождения?');
});

test('what I got for my birthday: a line about a gift around that day, or that nothing tells it', async () => {
  for (const life of [irene(), known()])
    await each(life, [
      ...['What did I get for my birthday?', 'what gifts did i get for my 30th birthday', 'What presents did I get for my birthday?'].map((q): [string, RegExp] => [q, /^\? Nothing here says what(?: gifts)? I got for my birthday\.$/]),
      ['What did Leo give me for my birthday?', '? Nothing here says what Leo gave me for my birthday.'], ['Что мне подарили на день рождения?', '? О подарках мне на день рождения здесь ничего не написано.'], ['Что Лео подарил мне на день рождения?', '? О подарке на день рождения от Leo здесь ничего не написано.'],
    ]);
  await each(irene(), [['What presents did I get for Christmas?', '? Nothing here says what I got for Christmas.'], ['What presents did I get Leo for Christmas?', '? Nothing here says what I gave Leo for Christmas.']]);
  const gift = known({ diary: [['2025-03-09', 'Leo gave me a watch, the best gift.'], ['2025-07-09', 'Mom gave me a gift, a red scarf.']] });
  await each(gift, [['What did I get for my birthday?', 'On Mar 9, 2025 I wrote: “Leo gave me a watch, the best gift.”'], ['What did Leo give me for my birthday?', /a watch/], ['Что мне подарили на день рождения?', /a watch/], ['What did Mom give me for my birthday?', '? Nothing here says what Mom gave me for my birthday.']]);
  // what I gave, what I want, and what is given for another day are other questions
  await none(irene(), ['What did I give Mom for her birthday?', 'What do I want for my birthday?', 'What did I get done on my birthday?', 'What did I get Leo for Christmas?', 'Что я подарила маме на день рождения?', 'What should I get Leo for his birthday?'], /for my birthday\.$|подарках мне/u);
});
