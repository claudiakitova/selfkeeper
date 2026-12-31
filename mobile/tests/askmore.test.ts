// What else two testers asked and got nothing or something untrue for: trips and what is around them, continents, my own messages, the
// oldest thing here, how two things go together, photos by town, plans of a list, questions in one language about a line in the other,
// a line that shares only an empty word, and short questions that go on from the one before. Asked in Irene Brooks's life as it is and
// in the noisy one (busy.ts): what is so stays so.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { LeadLife } from '../src/core/lead.ts';
import { firstAnswer } from '../src/core/asked.ts';
import { bothWays } from '../src/core/bothways.ts';
import { ofThat } from '../src/core/thatone.ts';
import { irene, TODAY } from './busy.ts';
import { say, small } from './small.ts';

const lives: [string, LeadLife][] = [['as it is', await irene(false)], ['noisy', await irene(true)]];
const NONE = '? Nothing here says so.';
const NONE_RU = '? Здесь об этом ничего не сказано.';

const ANSWERS: Record<string, [question: string, says: RegExp | string][]> = {
  'my trips': [
    ['What were my trips?', /^6 trips: Kraków \(May 2026\), Tokyo and Kyoto \(Apr 2025\), Istanbul \(May 2023\)/u], ['Which trips did I take?', /^6 trips: /u], ['Мои поездки', /^6 поездок: Краков \(май 2026\)/u],
    ['what happened after istanbul', /^After Istanbul \(May 19 to 23, 2023\) I wrote: Jun 18, 2023, “Grandpa turned 90/u], ['where do i go in summer', /^In summer I went to Lisbon and Cascais in July 2022 and to Lisbon and Sintra in August 2021\./u],
    ['do i sleep better when i travel', /^About the same: /u], ['Куда я езжу весной?', /^Весной: /u], ['why did i go to krakow', /^I was in Kraków twice/u], ['where did we stay in lisbon', /^I was in Lisbon twice/u],
    ['Расскажи про поездку в Японию', /^В Японии: 5–18 апреля 2025\. 5 апреля 2025, мои слова: «Two weeks in Japan/u], ['зачем я ездила в краков', /^Я была в Кракове 2 раза/u], ['Tell me everything about Lisbon', /^I was in Lisbon twice/u],
  ],
  continents: [
    ['what continents have i been to', /^Two: Europe \(Germany, Poland, Portugal and Turkey\) and Asia/u], ['have i been to asia', /^Yes: I went to Turkey \(May 2023\) and Japan \(April 2025\)\./u], ['have i been to africa', /^No/u], ['была ли я в африке', /^Нет, /u],
  ],
  'my own messages': [
    ['how many messages did i send this year', /^In 2026 I wrote 3\d\d messages and got 3\d\d\.|^In 2026 I wrote [\d,]+ messages and got [\d,]+\./u], ['How many messages did I send before 2022?', /^Before 2022 I wrote [\d,]+ messages and got [\d,]+\./u],
    ['How many messages did I send Anna before 2022?', /^Before 2022 Anna Berg and I wrote/u],
  ],
  'where my data begins': [['when does my data start', /^My data here begins in January 2019/u], ['what is the oldest thing you have', /The oldest line of my own is from Mar 1, 2019/u], ['С какого года у меня данные?', /2019/u]],
  'two things together': [
    ['do i feel better when i sleep more', /^Not clearly\. After nights I slept more than usual I felt good on 50% of the days, and after shorter nights on 61%\./u], ['do I walk more on trips', /^Yes\. On trips I walked 13,190 steps a day, and at home 6,457\./u],
    ['do I walk less when I travel', /^No, the other way round\./u], ['do i get sad in winter', /^Yes\. Good days in my mood diary: spring/u], ['влияет ли сон на мое настроение', /^Заметной разницы нет\./u], ['мне лучше, когда я больше сплю?', /^Заметной разницы нет\./u],
  ],
  'photos by town': [
    ['where did i take the most photos', /^In Berlin: 194 photos\. Then Lisbon \(34\) and Kraków \(28\)\./u], ['where did I take the most photos on trips', /^In Lisbon: 34 photos\./u], ['which country do I have the most photos from', /^In Germany: 194 photos\./u],
    ['где я сделала больше всего фото', /^Больше всего фото в Берлине: 194\./u],
  ],
  'moods of a week, jobs I changed': [
    ['what was the worst week of 2025', /^By my mood diary, the week of Jan 13 to 19, 2025/u], ['How many times did I change jobs?', /^Twice, by LinkedIn: from Corner Books to Studio Kran on December 1, 2020 and to Lumen Studio on June 3, 2024\./u],
    ['how is work going', /^LinkedIn says I work at Lumen Studio/u], ['как дела на работе', /^По LinkedIn, сейчас моя работа: Lumen Studio/u],
  ],
  'asked in one language, written in the other': [
    ['когда я последний раз была у зубного', /15 января 2020\. «Dentist»/u], ['когда я ходила к стоматологу', /dentist/iu], ['первый мороз', /^27 ноября 2026, мои слова: «First frost/u], ['что лео писал про ключи', /^Leo Hart, .*keys/u], ['что мама писала про шарф', /scarf/u],
    ['Когда я начала играть на виолончели?', /^Первая запись об этом: 14 июля 2024/u], ['я еще играю на виолончели?', /^Последняя запись об этом: 8 мая 2026/u], ['сакура', /Cherry blossoms, finally/u], ['расскажи про каноэ', 'История, которую я рассказываю: The canoe'],
  ],
  'the short way in Russian': [
    ['давно ли я знаю аню', /7 лет и 11 месяцев/u], ['давно я живу в берлине', /^Не меньше семи лет/u], ['сколько я пробыла в японии', /14 дней/u], ['сколько лет мне исполнится в 2027', /исполнится 30 лет/u], ['кто мне пишет чаще всех', /Anna Berg/u],
    ['када я была в токио', /^Я была в Токио 5–18 апреля 2025/u], ['раскажи про 2023', /2023/u], ['куда я ходила в мае 2026', /Краков/u], ['сколько раз аня мне писала скучаю', /^Anna(?: Berg)? мне: «скучаю»/u], ['сколько раз я писала ане скучаю', /^В переписке с Anna(?: Berg)? от меня: «скучаю» 26 раз/u],
    ['сколько деду исполнится', /94/u], ['сколько раз я ходила к врачу', /^(?!.*шаг)/u], ['сколько я ходила в японии', /190 132 шага/u],
  ],
  'what became of somebody': [['what happened to Daniel', /^The last message between Daniel Ross and me was on Jun 25, 2024\.|There is more than one Daniel here: Daniel Ross and Daniel \(plumber\)/u], ['что случилось с даниэлем', /^Последнее сообщение между мной и Daniel Ross: 25 июня 2024|Здесь несколько человек с этим именем/u]],
  'the app itself': [['how do I set a password', /^With the lock in Settings\./u], ['как поставить пароль', /^Замком в настройках\./u], ['Is there a Windows version?', /on GitHub/u], ['What devices does it work on?', 'The iPhone app is in the App Store, and the Android app is in a closed test on Google Play.']],
  // a line that shares a word like "good", "still" or "week" is no answer
  'an empty word is no answer': [['am i in the right job', NONE], ['do i travel better', NONE], ['what do i take on trips', NONE], ['how many pots did i make', NONE], ['сколько будет 2+2', NONE_RU], ['сколько будет стоить билет в лиссабон', NONE_RU], ['последний ужин с лео', NONE_RU], ['Did I watch the news?', NONE]],
};
for (const [about, questions] of Object.entries(ANSWERS)) {
  for (const [which, at] of lives) {
    test(`${about}, in her life ${which}`, async () => {
      const wrong: string[] = [];
      for (const [question, says] of questions) {
        const said = say((await firstAnswer(question, at)).reply);
        if (typeof says === 'string' ? said !== says : !says.test(said)) wrong.push(`${question} => ${said}`);
      }
      assert.deepEqual(wrong, []);
    });
  }
}

const TALKS: [question: string, says: RegExp][][] = [
  [['When did I go to Japan?', /^I was in Japan from Apr 5 to 18, 2025\./u], ['how long', /^I was in Japan for 14 days/u], ['how did i feel', /^On my trip to Tokyo and Kyoto .* I marked my mood/u], ['what did I do there', /I wrote: “Two weeks in Japan/u], ['how many photos did I take', /^I took 26 photos in Japan/u]],
  [['How many trips did I take?', /^I went on 6 trips\./u], ['which ones', /^6 trips: Kraków/u], ['when was the last one', /^My last trip was to Kraków/u], ['which was the longest', /^My longest trip was to Tokyo and Kyoto/u]],
  [['Who is Leo?', /Leo/u], ['when did we meet', /Met Leo/u], ['how long ago was that', /^Five years and nine months ago/u], ['how often do we write', /^Leo Hart and I wrote 150 messages in the last 12 months/u]],
  [['When did I start the cello?', /Jul 14, 2024/u], ['do I still play', /^The last I wrote about it is from May 8, 2026/u]],
  [['What did I do on May 16, 2026?', /^On May 16, 2026/u], ['and the day before', /^On May 15, 2026/u], ['how did I sleep', /^The night before May 15, 2026 I slept/u]],
  [['Когда я была в Японии?', /^Я была в Японии/u], ['сколько дней', /^В Японии я провела 14 дней/u], ['как мне там было', /^Токио и Киото/u]],
  [['Сколько у меня было поездок?', /^У меня 6 поездок/u], ['какие', /^6 поездок: /u], ['какая самая длинная', /^Моя самая долгая поездка: Токио и Киото/u]],
];
test('a few words that go on from the question before are read with it', async () => {
  for (const talk of TALKS) {
    let before: string | undefined;
    for (const [question, says] of talk) {
      const { reply, meant } = await firstAnswer(question, lives[0][1], before);
      assert.match(say(reply), says, `${question} after ${before}`);
      before = meant;
    }
  }
});

test('a question that stands by itself is not read with the one before, and nothing hard goes on by itself', () => {
  const known = { person: null, place: 'Japan', day: null };
  for (const question of ['When is my birthday?', 'What did I do in 2020?', 'Who is Leo?', 'what is there to do', 'Where was I in March?', 'How is Mom?']) assert.equal(ofThat(question, 'When did I go to Japan?', known, TODAY), null, question);
  for (const before of ['When did Grandma die?', 'Когда умер дедушка?', 'How did he die?']) assert.equal(ofThat('how long ago was that', before, { person: 'Grandma', place: null, day: null }, TODAY), null, before);
  assert.equal(ofThat('and him?', 'What is the weather?', { person: null, place: null, day: null }, TODAY), null);
});

test('everyday things in the other language, and a verb is no thing', () => {
  assert.deepEqual(bothWays('когда я была у зубного'), ['когда я была у dentist']);
  assert.deepEqual(bothWays('Did I watch the news?').filter((one) => /час/u.test(one)), []);
  assert.deepEqual(bothWays('What is the meaning of it all?'), []);
});

test('what has died, and a hard day of a trip, are not brought up by the new answers', async () => {
  const rex = small({ notes: [['2022-01-10', 'Adopted Rex'], ['2025-02-02', 'Rex died today']] });
  for (const question of ['How long have I had Rex?', 'When did I get Rex?', 'Do I still have Rex?', 'How is Rex doing?']) assert.doesNotMatch(say(await rex(question)), /The first I wrote|The last I wrote/u, question);
  const oslo = small({ photos: [['2026-10-03', 'Berlin'], ['2026-11-13', 'Oslo'], ['2026-11-14', 'Oslo'], ['2026-11-15', 'Oslo'], ['2026-12-05', 'Berlin']], homes: [['Berlin', '2019-01', '']], notes: [['2026-11-14', 'My aunt died']] });
  assert.doesNotMatch(say(await oslo('Did I travel lately?')), /Oslo|aunt/u);
});

test('a chat a computer’s file calls "Instagram · Vera Novak" is Vera Novak, and one of several Veras', async () => {
  const people = ['Instagram · Vera Novak', 'Vera Stone (yoga)', 'Instagram · Egor Lind', 'Egor Lind', 'Leo Hart'];
  const ask = small({ people, talk: people.flatMap((name, i): [string, string, number][] => [['2024-03', name, 30 + i], ['2024-05', name, 12 + i]]) });
  assert.match(say(await ask('Who is Vera Novak?')), /^Vera Novak and I have written/u);
  assert.match(say(await ask('When did I last talk to Vera Novak?')), /^The last message between Vera Novak and me/u);
  assert.match(say(await ask('Who is Vera Stone?')), /^Vera Stone \(yoga\) and I/u);
  assert.match(say(await ask('Who is Vera?')), /^\? There is more than one Vera here: Vera Novak and Vera Stone \(yoga\)\./u);
  // one person in two places is not two people
  assert.match(say(await ask('Who is Egor?')), /^Egor(?: Lind)? and I have written/u);
});
