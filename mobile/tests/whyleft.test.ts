// "Why did I leave Lumen Studio?" (src/core/whyleft.ts), questions typed the way people type them (src/core/saidplainly.ts), and a stay in a
// hospital that was somebody else's (src/core/kinfacts.ts). Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { leftAsked } from '../src/core/whyleft.ts';
import { each, none, small } from './small.ts';

const life = small({
  today: '2026-12-26', homes: [['Oslo', '2012-01', '2018-04'], ['Bergen', '2018-05', '2026-12']], people: ['Leo Hart'],
  work: [['2014-03', 'Started as illustrator at Lumen Finance'], ['2019-06', 'Left Lumen Finance'], ['2019-09', 'Started as art director at Paper Boat']],
  notes: [
    ['2014-03-03', 'I started as illustrator at Lumen Finance', 'I left the old studio for it, because it was closer.'], ['2019-06-14', 'I was laid off from Lumen Finance', 'The whole floor packed boxes. The reason was that the biggest client had left.'],
    ['2018-04-20', 'I left Oslo for Bergen', 'The rent had doubled, and I wanted to wake up near the sea.'], ['2020-02-02', 'Leo left Bergen for Oslo', 'He wanted a bigger stage.'], ['1999-01-01', 'Astrid was my favorite writer', 'I read every book twice.'],
  ],
  posts: [['2026-11-11', 'The kettle sings again']],
});
test('why I left is told by my note about it, with the reason', async () => {
  await each(life, [
    ['why did i leave lumen finance', /The reason was that the biggest client had left/u], ['why did i leave my last job', /biggest client/u], ['why was i laid off', /biggest client/u], ['почему я уволилась', /biggest client/u],
    ['почему меня уволили из люмен', /biggest client/u], ['why did i move out of oslo', /near the sea|rent had doubled/u], ['почему я уехала из осло', /^20 апреля 2018, мои слова: «I left Oslo for Bergen/u],
  ]);
  await none(life, ['why did i leave bergen', 'why did i leave paper boat'], /bigger stage|biggest client/u);
  for (const [question, from] of [['why did i quit my job', 'my job'], ['почему я ушла с работы', 'работы'], ['почему я уволился', ''], ['why did leo leave oslo', null], ['why did i leave the door open', 'the door open'], ['почему я уехала так рано', null]] as const) assert.equal(leftAsked(question), from, question);
});
test('a question as people type it is read as the one the rules know', async () => {
  await each(life, [
    ['what was the last thing i posted', /The kettle sings again/u], ['who is my favorite author', /Astrid was my favorite writer/u], ['сколько я работаю в пейпер боут', /./u],
    ['когда я начала работать в люмен финанс', /март[ае]? 2014|2014/u],
  ]);
  await each(life, [['surprise me', /^On .+ I wrote: /u], ['удиви меня', /мои слова: «/u]]);
});
test('a friend in the hospital is not me', async () => {
  const mine = small({ today: '2026-12-26', diary: [['2015-10-21', 'Поход отменили. Марта в реанимации. Чинила велосипед.']] });
  await none(mine, ['when was i in the hospital', 'когда я лежала в больнице'], /Марта/u);
  const me = small({ today: '2026-12-26', diary: [['2023-03-03', 'Второй день в больнице, кормят сносно.']] });
  await each(me, [['когда я лежала в больнице', /Второй день в больнице/u]]);
});
test('an illness is told by the note called by it, and a cat isn’t called like a friend', async () => {
  const ill = small({
    today: '2026-12-26', people: ['Leo Hart'], homes: [['Oslo', '2012-01', '2018-04'], ['Bergen', '2018-05', '2026-12']],
    notes: [
      ['2011-11-19', 'Bad bronchitis kept me in bed', 'Two weeks of tea.'], ['2016-09-14', 'A walk by the lake', 'I thought of my recovery from bronchitis years ago.'], ['2021-05-05', 'Leo had pneumonia', 'He read all of the sea novels.'],
      ['2019-09-09', 'My neighbor showed me her tattooed forearm', 'A whale.'], ['2013-02-12', 'I started therapy', 'The waiting room had a parrot in it.'],
    ],
    posts: [['2022-04-04', 'Вешу 61 кг, старое платье снова застегнулось'], ['2025-02-02', 'на площади рисуют тату хной, очередь до самого фонтана']],
    replies: [['2026-08-01', 'Leo Hart', 'hi! my name is Leo and this is my cat', 'My name is Leo too, says the cat'], ['2021-10-10', 'Leo Hart', 'сколько?', 'Я вешу 64 кг пока']],
  });
  await each(ill, [
    ['when did i have bronchitis', /^On Nov 19, 2011 I wrote/u], ['когда у меня был бронхит', /^19 ноября 2011/u], ['сколько я вешу', /61 кг/u], ['when did i start seeing a psychologist', /I started therapy/u], ['когда я начала ходить к психологу', /I started therapy/u],
    ['в каких городах я жила', /Осло.+Берген/u], ['which cities have i lived in', /Oslo.+Bergen/u], ['when did i arrive in bergen', /May 2018/u],
  ]);
  await none(ill, ['when did i have pneumonia', 'when did i get my tattoo', 'сколько у меня татуировок', "what is my cat's name", 'когда лео переехал в осло'], /Leo had|tattooed|татуиров|is Leo|переехал\p{L}* в Осло в/u);
});
test('a present is from the one who gave it', async () => {
  const gifts = small({ today: '2026-12-26', people: ['Leo Hart', 'Priya Nair'], mine: {}, notes: [['2022-03-14', 'A birthday present', 'Priya gave me a blue teapot as a present, and Leo carried it up the stairs.']] });
  await none(gifts, ['what did leo give me for my birthday'], /teapot/u);
  await each(gifts, [['what did priya give me', /teapot/u]]);
});
