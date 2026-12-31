// Plain facts about somebody of mine (ofthem.ts): their work, where they live, what a pet is called, a grade, a visit, a price; ages from
// a greeting (agetold.ts); my son and my daughter among those I write with (mychild.ts). Everybody here is made up.

import assert from 'node:assert/strict';
import test from 'node:test';

import { ageTold } from '../src/core/agetold.ts';
import { each, none, small } from './small.ts';

const NOTHING = '? Nothing here says so.';
const NOTHING_RU = '? Здесь об этом ничего не сказано.';

const HAL = () => small({
  today: '2026-12-26',
  people: ['Kate', 'Ty', 'Joan', 'Walt Work'],
  homes: [['Dayton', '2015-01', '2026-12']],
  replies: [
    ['2017-07-24', 'Kate', 'Dad I got the job!!! City Hospital, 5th floor', 'thats my girl. when do you start'],
    ['2018-04-21', 'Kate', 'WHAT', 'beagle mix. from the shelter. named buster, came with it'],
    ['2018-06-01', 'Ty', 'buster looks fat', 'hes big boned'],
    ['2019-03-02', 'Kate', 'we moved to Toledo, finally unpacked', 'send pictures'],
    ['2020-05-05', 'Kate', 'whose is that', 'guy at works daughter'],
    ['2025-04-07', 'Ty', 'started at mile high mechanical today', 'hell yeah'],
    ['2026-06-18', 'Kate', 'please be careful with the gutters', 'i inspect ladders for a living'],
    ['2022-09-01', 'Joan', 'how is the little one', 'mia started first grade today, new shoes and all'],
    ['2023-05-02', 'Walt Work', 'how much do you charge for a deck', '45 an hour'],
    ['2024-07-04', 'Joan', 'who is there', 'ty came over with ribs'],
    ['2026-02-02', 'Kate', 'dad call me', 'ok'], ['2026-02-03', 'Kate', 'dad?', 'yes'], ['2026-02-04', 'Kate', 'dad i sent it', 'got it'],
  ],
  said: [['2018-04-21', 'Kate', '', 'well i did it. got a dog'], ['2020-11-09', 'Ty', '', 'hb son'], ['2024-11-09', 'Ty', '', 'happy bday ty 26 already'], ['2026-06-09', 'Kate', '', 'happy birthday kate. 32 today wow']],
});

test('what somebody does for a living is told by a line that says it, and mine too', async () => {
  await each(HAL(), [
    ['what does kate do for a living', /Kate wrote: “Dad I got the job!!! City Hospital/u], ['where does ty work', /Ty wrote: “started at mile high mechanical today”/u],
    ['what does my son do for work', /mile high mechanical/u], ['what does my daughter do', /I got the job/u], ['what does joan do', NOTHING],
    ['what do i do for a living', /“i inspect ladders for a living”/u],
  ]);
});

test('where somebody lives is never where I live', async () => {
  await each(HAL(), [['where does kate live', /we moved to Toledo/u], ['where does my daughter live', /we moved to Toledo/u], ['where does my son live', NOTHING], ['where does joan live', NOTHING]]);
});

test('a pet has the name my own line gives it', async () => {
  await each(HAL(), [["what is my dog's name", /^My dog’s name is Buster\./u], ['what did we name the dog', /Buster/u], ["what's my cat's name", NOTHING]]);
  await each(small({ today: '2026-12-26', people: ['Мама', 'Аня'], replies: [['2022-10-08', 'Аня', 'что', 'нашли под машиной кошку. рыжая, злая, назвали буся'], ['2023-01-10', 'Мама', 'а хомяка', 'нас съест буся']] }), [['как зовут кошку', /^Буся\. 8 октября 2022/u]]);
  await none(small({ today: '2026-12-26', posts: [['2024-10-27', 'Three months of cello, and the cat listens now.']] }), ["what is my cat's name"], /And/u);
});

test('ages come from a birthday greeting, for my son and my daughter too', async () => {
  await each(HAL(), [
    ['how old is ty', 'Ty turned 26 on Nov 9, 2024, so 28 now.'], ['how old is my son', 'Ty turned 26 on Nov 9, 2024, so 28 now.'], ['how old is my daughter', /^Kate turned 32 on Jun 9, 2026/u],
    ['who is my son', 'Going by my messages, it’s Ty.'], ["what is my daughter's name", 'Going by my messages, it’s Kate.'], ['how old is my grandson', '? Nothing here says how old my grandson is.'],
  ]);
  const line = (text: string) => ({ day: '2025-08-30', kind: 'chat', text });
  assert.deepEqual(ageTold(line('Me to Мама: “мамочка с днем рождения, 68 и ни годом больше!”'), 'Мама'), { age: '68', turned: true });
  assert.deepEqual(ageTold(line('Оля: “кажется??” Me: “его зовут леван, ему 44, архитектор”'), 'Леван'), { age: '44', turned: false });
  assert.deepEqual(ageTold({ day: '2025-05-23', kind: 'my note', text: 'Анин юбилей: Сорок лет, танцы на кухне.' }, 'Аня Левина'), { age: '40', turned: true });
  for (const text of ['Me to Мама: “с днем рождения! буду в 18:30”', 'Me to Мама: “с днем рождения, перевела 50 лари”', 'Me to Мама: “68 рублей”', 'Мама: “с днем рождения, 38!!”']) assert.equal(ageTold(line(text), 'Мама'), null, text);
});

test('a grade is counted on from the day a line said it', async () => {
  const ask = small({ today: '2026-12-26', people: ['Mia', 'Joan'], replies: [['2022-09-01', 'Joan', 'how is the little one', 'mia started first grade today'], ['2024-01-01', 'Mia', 'mom look', 'wow']] });
  await each(ask, [['what grade is mia in', /“mia started first grade today”.* That makes it 5th grade now\.$/u], ['what grade is joan in', NOTHING]]);
  await each(small({ today: '2026-12-26', people: ['Мама', 'Гришка'], replies: [['2022-09-15', 'Мама', 'как вы', 'гриша пошел во второй класс, школа рядом с домом'], ['2024-01-01', 'Гришка', 'мам смотри', 'ого']] }), [['в каком классе гриша', /Значит, сейчас 6-й класс\.$/u]]);
});

test('when somebody came to see me, and what I charge', async () => {
  await each(HAL(), [['when did ty come over', /“ty came over with ribs”/u], ['when did my daughter visit', NOTHING], ['how much do i charge for a deck', /“45 an hour”/u], ['how much do i charge for a fence', NOTHING]]);
  await each(small({ today: '2026-12-26', people: ['Мама'], replies: [['2018-06-27', 'Мама', 'тетя Галя с Витей приезжали, посидели', 'как они']] }), [['когда мама приезжала', NOTHING_RU]]);
});
