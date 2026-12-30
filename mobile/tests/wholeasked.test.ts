// A rule's answer is held against the whole question (src/core/wholeasked.ts): a word the rule doesn't know has to be in what it tells, what is
// asked for has to be there, and a goal is nothing that was done. The people here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, none, say, small, type Made } from './small.ts';

const LIFE: Made = {
  notes: [
    ['2024-01-03', 'goals', 'learn to sail, sleep more, call Grandpa on Sundays'],
    ['2025-02-10', 'Allergies', 'pollen and wool'],
    ['2025-06-02', 'flat stuff', 'landlady is Vera Holm, rent 1100, bins on Tuesday'],
    ['2022-05-14', 'We got married', 'at the town hall, then soup at the harbor'],
  ],
  calendar: [['2023-08-31', 'last day print shop'], ['2027-02-20', 'Priya baby due date'], ['2025-06-01', 'MOVING DAY']],
  said: [
    ['2020-09-01', 'Bo Landlord', 'Bo Landlord', 'the boiler man comes at ten'],
    ['2021-03-02', 'Priya Nair', '', 'i have the flu, day one'],
    ['2021-03-06', 'Priya Nair', '', 'the flu is gone, 4 days in bed'],
    ['2022-06-01', 'Hugo Lind', 'Hugo Lind', 'no tennis with this shoulder, says the doctor'],
    ['2023-10-03', 'Omar Reyes', 'Omar Reyes', 'that was careless of the movers, two plates broke'],
    ['2024-04-04', 'Hugo Lind', '', 'the doctor says my shoulder needs rest, no lifting'],
    ['2024-05-17', 'Omar Work', 'Omar Work', 'twenty years at the depot, congratulations'],
    ['2024-05-17', 'Omar Work', '', 'thank you, the soup was good'],
    ['2025-09-09', 'Hugo Lind', 'Hugo Lind', 'my boss said i work too slowly'],
    ['2025-10-10', 'Hugo Lind', '', 'told my boss that the work is far from home'],
  ],
};
const ask = small(LIFE);

test('a word the rule does not know has to be in its line', async () => {
  await none(ask, ['who is allergic to nuts', 'who is allergic to the cat'], /pollen/u);
  await none(ask, ['when is the rent due'], /baby/u);
  await none(ask, ['when did i start learning dutch', 'when did i start painting'], /depot|2004/u);
  await none(ask, ['who was my worst landlord'], /Bo Landlord/u);
  await none(ask, ['what is wrong with my kitchen'], /flu|pollen/u);
  await each(ask, [['who is allergic to wool', /pollen and wool/u], ['when did i have the flu', /Mar 2, 2021/u]]);
});

test('what is asked for has to be there', async () => {
  await none(ask, ['what did i wear to the wedding', 'what was i wearing at my wedding'], /town hall/u);
  await none(ask, ['when did i get fired'], /last day/u);
  await each(ask, [['when did i get married', /May 14, 2022/u]]);
});

test('a goal is nothing that was done', async () => {
  await none(ask, ['when did i learn to sail', 'when did i start learning to sail'], /^On Jan 3, 2024/u);
});

test("somebody else's doctor and boss are theirs", async () => {
  await each(ask, [['what did the doctor say about my shoulder', /needs rest/u]]);
  await none(ask, ['what did my boss say about my work'], /too slowly|told my boss/u);
  await none(ask, ['who said i was careless'], /movers/u);
});

const OLD: Made = {
  notes: [['2022-01-26', '', 'I bought a Fairphone, the phone with the green back'], ['2020-05-05', 'pool', 'Grandma taught me to swim in that lake'], ['2021-06-06', '', 'first cooking class, all of it in German']],
  calendar: [['2024-08-01', 'MOVING DAY']],
  said: [
    ['2021-06-17', 'Bo Landlord', 'Bo Landlord', 'the boiler man comes at ten'],
    ['2024-07-28', 'Bo Landlord', 'Bo Landlord', 'leave the keys on the table, thank you for three years'],
    ['2025-10-14', 'Mom', '', 'dad got me a kettle as a present, it whistles'],
  ],
};
const askOld = small(OLD);
const NOTED: Made = { notes: [['2025-06-02', 'flat stuff', 'our landlady is birgitta, she lives downstairs']], calendar: [['2025-06-01', 'MOVING DAY']], said: [['2020-09-01', 'Bo Landlord', 'Bo Landlord', 'the boiler man comes at ten'], ['2025-05-20', 'Bo Landlord', 'Bo Landlord', 'thank you and good luck']] };
// "landlady is birgitta" and "landlord is grumpy" look the same, so the line is shown and not told as the answer (whatrole.ts), however old it is
test('the newest one is the nearest line, and not the one of the home before', async () => {
  for (const question of ['who is my landlord now', 'who is my landlord']) {
    const reply = await small(NOTED)(question);
    assert.equal(say(reply), '? Nothing here says so outright.');
    assert.match(reply.kind === 'unknown' ? reply.rest[0].text : '', /birgitta/u);
  }
  await none(small({ notes: [['2025-02-08', 'work', 'my boss is bonkers']] }), ['who is my boss'], /bonkers/u);
});
test('a question about now is told how old its line is, and by nobody of the home before', async () => {
  await none(askOld, ['who is my landlord', 'who is my landlord now'], /^Bo Landlord/u);
  await each(askOld, [['what phone do i have', /^The last I have about it is 5 years old\. .*Jan 26, 2022.*Fairphone/u]]);
  await each(askOld, [['who was my landlord in 2022', /Bo Landlord/u]]);
});
test('what somebody taught me long ago, and a course held in a language, tell no day I learned it', async () => {
  await none(askOld, ['when did i learn to swim'], /^On May 5, 2020/u);
  await none(askOld, ['when did i start learning german'], /^On Jun 6, 2021 I wrote/u);
  await none(askOld, ['what gift did i give mom'], /kettle/u);
});

const IN_RUSSIAN: Made = {
  notes: [['2021-09-01', '', 'в первый класс! сам застегнул пальто'], ['2024-02-08', 'аллергия', 'на пыльцу'], ['2020-07-11', 'свадьба', 'расписались, потом ели уху на причале']],
  calendar: [],
  said: [
    ['2023-04-04', 'Вера Лунд', '', 'кардиолог сказал пить меньше кофе'],
    ['2024-05-30', 'Гоша', 'Гоша', 'мой начальник сказал что я медленно работаю'],
    ['2024-06-01', 'Гоша', '', 'Вера вышла замуж в субботу'],
    ['2022-02-02', 'Вера Лунд', 'Вера Лунд', 'я родила! девочка'],
  ],
};
const askRu = small(IN_RUSSIAN);
const PLACES: Made = {
  notes: [['2024-07-07', '', 'Vera sang on the radio all day. the lake was empty'], ['2023-06-06', '', 'Вера весь день пела по радио. озеро пустое'], ['2022-05-05', '', 'щенка взяли из приюта, на прогулку зовут всех'], ['2022-05-06', '', 'Кнопка сгрызла тапок. Кнопка спит']],
  said: [['2022-05-05', 'Гоша', '', 'у нас щенок! зовут Кнопка'], ['2022-05-05', 'Гоша', '', 'соседи зовут нас на шашлыки, щенка возьму']], people: ['Vera Lund', 'Вера Лунд'],
};
test('who went with me is somebody beside me, and a name is no pronoun', async () => {
  await none(small(PLACES), ['who did i go to the lake with', 'с кем я ездила на озеро', 'с кем я была на озере'], /radio|радио/u);
  await each(small(PLACES), [['как зовут щенка', /Кнопка/u]]);
  // «нашли» is no «наш»
  await none(small({ notes: [['2023-03-03', '', 'ключи нашли под машиной соседа']] }), ['есть ли у меня машина'], /соседа/u);
  await none(small(PLACES), ['как зовут щенка'], /^(?:Меня|Его|Гулять)/iu);
});
test('the same in Russian', async () => {
  await none(askRu, ['у кого аллергия на орехи', 'у кого аллергия на кота'], /пыльц/u);
  await none(askRu, ['что сказала психолог'], /кофе/u);
  await none(askRu, ['в чем я была на свадьбе', 'во что я была одета на свадьбе'], /причал/u);
  await none(askRu, ['когда я пошла в школу'], /пальто/u);
  await none(askRu, ['что начальник сказал про мою работу'], /медленно/u);
  await none(askRu, ['когда рожать'], /девочка/u);
  await each(askRu, [['что сказал кардиолог', /меньше кофе/u]]);
});

const LIKE_THEM: Made = {
  notes: [['2025-03-02', 'pills', 'side effects of the new ones: dizzy, no sleep'], ['2025-06-02', '', 'eye doctor is Dr. Holm, bring the card'], ['2024-03-01', '', 'Grandma passed away this morning'], ['2025-04-02', 'велосипед', 'проблема была в цепи, поменяли']],
  replies: [['2024-03-02', 'Priya Nair', 'i am so sorry about your grandma, i am coming over', 'thank you, please come']],
  said: [['2025-03-03', 'Вера Лунд', '', 'причина ссоры деньги, как всегда'], ['2025-06-05', 'Вера Лунд', '', 'визу ждали месяца три']],
};
test('a question that only looks like one of them keeps its answer', async () => {
  await each(small(LIKE_THEM), [
    // "which side" asks for left or right, and "side effects" don't
    ['what side effects did i get from the new pills', /dizzy/u], ['what eye doctor do i go to', /Holm/u],
    // «в чем была причина» asks of no clothes
    ['в чем была причина ссоры', /деньги/u], ['в чем была проблема с велосипедом', /цепи/u],
    // «месяца три» is a length as «три месяца» is
    ['сколько мы ждали визу', /месяца три/u],
    // "after" and "away" are read by the rule that tells who was there for me
    ['who comforted me after grandma died', /so sorry about your grandma/u], ['who was there for me when my grandma passed away', /so sorry about your grandma/u],
  ]);
});

const ILL_AND_WELL: Made = {
  notes: [['2024-03-01', '', 'Grandma passed away this morning']],
  said: [
    ['2024-08-05', 'Hugo Lind', '', 'migraine again today'], ['2025-02-11', 'Hugo Lind', '', 'dad is in the hospital, his heart'], ['2025-02-21', 'Hugo Lind', '', 'dad is home from the hospital, eating soup'],
    ['2023-04-05', 'Вера Лунд', '', 'у меня гипотиреоз, теперь таблетки каждое утро'],
  ],
};
test('a word that only asks for a day or a length asks for nothing more', async () => {
  const well = small(ILL_AND_WELL);
  await each(well, [
    ['around when did dad go to the hospital', /his heart/u], ['what date did dad go to the hospital', /his heart/u], ['how many days did dad spend in the hospital', /^10 days/u], ['сколько времени папа провел в больнице', /^10 дней/u],
    // the first line of an illness tells when it began, and one with a remedy in it when the remedy did
    ['when did my migraines start', /migraine again/u], ['when did i start taking pills for my thyroid', /гипотиреоз/u], ['когда я начала пить таблетки от щитовидки', /гипотиреоз/u],
    // the day itself tells how long somebody has been gone
    ['how long has grandma been gone', /passed away/u],
  ]);
  await none(well, ['when did i start taking pills for migraines', 'when did i start swimming with my migraine'], /migraine again/u);
});
