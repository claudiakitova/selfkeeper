// What I studied and where (src/core/studied.ts), and what my own lines say of my body (src/core/body.ts): surgeries, height, allergies and
// medicine. Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, none, say, small } from './small.ts';

const life = small({
  today: '2026-12-26', people: ['Hugo Lind', 'Priya Nair', 'Mom'],
  notes: [
    ['1996-09', 'I started school', 'The bell was a cow bell.'], ['2007-05-30', 'I finished school', 'The hat did not fit.'], ['2007-09', 'I got into Bergen Harbor College', 'With a borrowed umbrella.'],
    ['2012-06-21', 'I graduated from university', 'My diploma from Bergen Harbor College says I trained as a chart maker. The gulls came too.'], ['2020', 'Doctorate in oceanography', 'Until May 2024. There was cake at the defense.'],
    ['2022-03-08', 'A slow spring', 'My thesis is about herring and old maps, and I wrote it in a boathouse.'], ['2021-10-12', 'Hugo got into Tromso University', 'He bought a globe.'], ['2023-02-03', 'I got a job painting the gym at Lantern School', 'Yellow.'],
  ],
});
test('where and what I studied', async () => {
  await each(life, [
    ['what university did I go to', /^On Jun 21, 2012 I wrote: .*Bergen Harbor College/u], ['where did I study', /Bergen Harbor College/u], ['в каком университете я училась', /^21 июня 2012, мои слова: .*Bergen Harbor College/u],
    ['what did I study', /as a chart maker.*Doctorate in oceanography/u], ['кто я по образованию', /chart maker/u], ['do I have a PhD', /cake at the defense/u], ['what was my thesis about', /herring and old maps/u],
    ['when did I graduate', /^On Jun 21, 2012/u], ['when did I start university', /^In Sep 2007/u], ['when did I finish school', /^On May 30, 2007/u], ['когда я пошла в школу', /^сентябрь 1996/u], ['what school did I go to', '? Nothing here names my school.'],
  ]);
  await none(life, ['where did I go to school', 'what school did I go to', 'where did I study'], /Lantern|Tromso/u);
});
test('surgeries, height, allergies and medicine are told by lines about me', async () => {
  const one = small({
    today: '2026-12-26', people: ['Hugo Lind', 'Mom'],
    notes: [['2013-11-04', "Mom's hip surgery", 'I brought her a kite magazine.'], ['2018-08-15', 'I had surgery on my elbow', 'The cast was green.'], ['2022-01-19', 'They took out my appendix', 'On a Wednesday.']],
    diary: [['2019-04-02', 'I am 171 cm and the door is 170'], ['2024-05-05', 'started sertraline today, the box has a moon on it'], ['2026-10-10', 'Выпила мелатонин и проспала автобус']],
    posts: [['2020-06-06', 'I am allergic to kiwi, please stop'], ['2021-07-07', 'the desk is 140 cm, my knees are not']],
  });
  await each(one, [
    ['what surgeries did I have', 'From my own lines: “They took out my appendix” (Jan 2022); “I had surgery on my elbow” (Aug 2018).'], ['when was my last surgery', /^On Jan 19, 2022/u], ['какие у меня были операции', /^Из моих записей: «They took out my appendix» \(январь 2022\)/u],
    ['how tall am I', /171 cm/u], ['какой у меня рост', /171 cm/u], ['what am I allergic to', /kiwi/u], ['am I allergic to cats', '? Nothing here says I have an allergy.'],
    ['what medicine do I take', /^On Oct 10, 2026 I wrote: Выпила мелатонин/u], ['what antidepressants did I take', /^On May 5, 2024 I wrote: started sertraline/u], ['какие лекарства я принимала', 'Из моих записей: мелатонин (октябрь 2026), сертралин (май 2024).'],
  ]);
  const none_ = small({ today: '2026-12-26', people: ['Hugo Lind'], notes: [['2013-11-04', "Hugo's hip surgery", 'He asked for soup.']], posts: [['2021-07-07', 'the desk is 140 cm, my knees are not']] });
  assert.equal(say(await none_('did I have surgery')), '? My own lines tell of no surgery of mine.');
  assert.equal(say(await none_('what is my height')), '? Nothing here says how tall I am.');
});
test('what annoys me and what makes me cry, in my own lines', async () => {
  const one = small({ today: '2026-12-26', posts: [['2021-03-03', 'The neighbor’s accordion drives me crazy'], ['2017-10-19', 'опять меня бесит этот лифт']], diary: [['2023-05-05', 'I cried at the end of the penguin film']] });
  for (const question of ['what annoys me', 'что меня бесит', 'what do I complain about']) { const reply = await one(question); assert.ok(reply.kind === 'answer' && /accordion/u.test(JSON.stringify(reply.lines)) && /лифт/u.test(JSON.stringify(reply.lines)), question); }
  const sad = await one('what makes me cry');
  assert.ok(sad.kind === 'answer' && /penguin/u.test(JSON.stringify(sad.lines)));
  assert.equal(say(await small({ today: '2026-12-26', posts: [['2021-03-03', 'soup']] })('what annoys me')), '? I haven’t written here what annoys me.');
});
