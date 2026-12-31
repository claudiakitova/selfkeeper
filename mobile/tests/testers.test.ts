// What two testers asked in one night, in English and in Russian, and got nothing or something untrue for: the clock, logged hours, jobs,
// books, shows and artists by name, how I traveled, moods of one day, wishes and worries of a past year, a hobby from its first line to
// the latest, places by name, and questions typed the short way. Each is asked in Irene Brooks's life as it is and in the noisy one
// (busy.ts): what is so stays so.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstAnswer } from '../src/core/asked.ts';
import { sameTitle } from '../src/core/bytitle.ts';
import { whatTime } from '../src/core/clock.ts';
import { everydayTold } from '../src/core/noanswer.ts';
import { ofTheTrip } from '../src/core/places.ts';
import { shorthand } from '../src/core/shorthand.ts';
import { irene, TODAY } from './busy.ts';
import { say } from './small.ts';

const lives = [['as it is', await irene(false)], ['noisy', await irene(true)]] as const;

const ANSWERS: Record<string, [question: string, says: RegExp][]> = {
  'the clock': [['What time is it?', /^It’s \d+:\d\d [AP]M on Saturday, December 26, 2026\./u], ['Который час?', /^Сейчас \d+:\d\d, суббота, 26 декабря 2026/u], ['What time is it in Lisbon?', /What time it is in other towns isn’t in my data/u]],
  'hours I logged': [
    ['How many hours did I work in 2024?', /^I logged 924 hours of work in 2024, from January to June, about 154 a month\./u], ['How much time did I spend drawing in 2024?', /^I logged 229 hours of drawing/u],
    ['How many hours did I work in 2019?', /My working hours from then aren’t here/u], ['Сколько часов я работала в июне 2024?', /158 часов/u],
  ],
  jobs: [
    ['How many jobs have I had?', /^LinkedIn has three jobs of mine: Lumen Studio, Studio Kran and Corner Books\./u], ['What was my longest job?', /^Studio Kran, for three years and six months/u], ['Do I still work at Lumen?', /^Yes, by LinkedIn: at Lumen Studio/u],
    ['Do I still work at Studio Kran?', /^No, I left Studio Kran in May 2024\./u], ['When did I leave the bookshop?', /^I left Corner Books in November 2020\./u], ['When did I become a designer?', /^I started as Designer at Studio Kran on December 1, 2020\./u],
    ['Когда я уволилась из corner books?', /^Работа в Corner Books закончилась в ноябре 2020/u], ['Will I change my job?', /three years and six months at Studio Kran and one year and nine months at Corner Books/u],
  ],
  'by its name': [
    ['Have I read Momo?', /^Yes, Momo is among the books I read here, with no date\./u], ['did i watch shogun', /^Yes, I watched Shōgun in January 2024\./u], ['Did I watch Wednesday?', /^Yes, I watched Wednesday in November 2022\./u],
    ['Do I still listen to Radiohead?', /^Not lately: Radiohead was last in my music in December 2022/u], ['fleetwood mac', /^I listened to Fleetwood Mac for/u], ['пачинко', /^Pachinko: книга 26 февраля 2023/u], ['top artist', /Fleetwood Mac is who I listened to most/u],
  ],
  'how I traveled': [
    ['Did I fly to Krakow?', /^I was there in Oct 2019 and May 2026\. A flight there isn't written down\. On May 14, 2026 my calendar says “Train to Krakow”/u], ['Did I drive to Lisbon?', /A drive there isn't written down/u],
    ['Have I flown to Tokyo?', /^Yes\. My calendar says “Flight to Tokyo”/u], ['last flight', /“Flight to Tokyo”, on Apr 5, 2025/u], ['How many flights did I take?', /^3 flights are written down here/u], ['Когда я последний раз летала?', /«Flight to Tokyo», 5 апреля 2025/u],
  ],
  'a mood of one day': [
    ['How did I feel on November 25, 2026?', /^On Nov 25, 2026 I marked my mood as awful\./u], ['last time I was sad', /Nov 25, 2026: I marked it awful/u], ['When was I last happy?', /Nov 15, 2026: I marked it good/u],
    ['How many bad days this year?', /^In 2026 I marked 37 days as bad or awful, out of 154/u], ['Am I happier in summer?', /^Yes\. Good days in my mood diary: spring/u], ['Когда мне последний раз было грустно?', /25 ноября 2026/u],
  ],
  'wishes and worries of a past year': [
    ['What did I want in 2021?', /^In 2021 I wrote down these wishes: .*“Learn the cello”/u], ['When did I write my first wish?', /“Live by the sea for a month”, from June 10, 2019/u], ['bucket list', /^The big things I want, the latest first/u],
    ['What was I afraid of?', /^What I was worried about, the latest first/u], ['Чего я боялась?', /^Мои записанные страхи/u], ['What do I have on December 31?', /^This is what I wrote down for Dec 31\./u],
  ],
  'a thing that comes back': [
    ['Do I still play the cello?', /^The last I wrote about it is from May 8, 2026: “The cello needs a new string\./u], ['When did I start playing the cello?', /^The first I wrote about it is from Jul 14, 2024, two years and five months ago: “I rented a cello\./u],
    ['When did I start pottery?', /Oct 6, 2025.*“Started a pottery class/u], ['How is the cello going?', /May 8, 2026/u],
  ],
  'places and people': [
    ['When was I at Galata Tower?', /^My location history has Galata Tower in May 2023\./u], ['Have I been to Belem Tower?', /Belém Tower in August 2021/u], ['When did I last see Grandpa?', /May 14, 2026, “Krakow with Grandpa/u],
    ['Where did I go with Grandpa?', /^On May 14, 2026 I wrote: Krakow with Grandpa/u], ['I miss Lisbon, when was I last there?', /Jul 2 to 7, 2022/u],
  ],
  'typed the short way': [
    ['last year what did i do', /^In 2025 I lived in Berlin and went to Tokyo and Kyoto/u], ['beginning of 2020', /^From January to March 2020 I lived in Berlin/u], ['did i travel in 2024', /^In 2024 I took no trips/u], ['how many times lisbon', /^I went to Lisbon twice/u],
    ['last thing i watched', /The last show or movie here is Dark/u], ['что было в начале 2020 года', /^С января по март 2020 мой дом был в Берлине/u], ['список дел', /в списке/iu],
  ],
};
for (const [about, questions] of Object.entries(ANSWERS)) {
  test(`${about}: answered, with the noise too`, async () => {
    for (const [name, life] of lives) for (const [question, says] of questions) assert.match(say((await firstAnswer(question, life)).reply), says, `${question} (${name})`);
  });
}

test('a question typed in a hurry, as the rest of Ask reads it', () => {
  const want: [string, string][] = [
    ['in early 2021 who did I write with', 'from January to March 2021 who did I write with'], ['what was at the end of 2023', 'what was from October to December 2023'], ['last summer where did I go', 'where did I go last summer?'],
    ['what did I do half a year ago', 'what did I do in June 2026'], ['что было в 21 году', 'что было в 2021 году'], ['bucket list', 'My wishes'], ['trips in 2025', 'Where did I go in 2025?'],
  ];
  for (const [typed, read] of want) assert.equal(shorthand(typed, TODAY), read, typed);
  for (const one of ['Who is Leo?', 'I miss Mom', 'my mom died what do I do', 'How often do I write to Leo?', 'Как дела у мамы?', 'the end of the world']) assert.equal(shorthand(one, TODAY), one);
});

test('a game, a message and a pet are no harm, and a blow is', async () => {
  const place = () => false;
  for (const one of ['Leo beat me at chess', 'Sam hit me up on Instagram', 'Sam beat me home', 'my dog bit me', 'папа обыграл меня в карты', 'кот меня поцарапал']) assert.ok(everydayTold(one, place), one);
  for (const one of ['Sam hit me', 'Leo beat me', 'Leo beat me at home', 'he beat me to the ground', 'my husband beat me here with a belt', 'папа ударил меня']) {
    assert.ok(!everydayTold(one, place), one);
    assert.equal((await firstAnswer(one, lives[0][1])).reply.kind, 'help', one);
  }
});

test('a title however it is spelled, and not another one', () => {
  for (const [typed, title] of [['shogun', 'Shōgun'], ['радиохед', 'Radiohead'], ['housekeeper and the professor', 'The Housekeeper and the Professor by Yoko Ogawa'], ['пачинко', 'Pachinko'], ['belem tower', 'Belém Tower']]) assert.ok(sameTitle(typed, title), typed);
  for (const [typed, title] of [['dark', 'Park'], ['the', 'The Bear'], ['it', 'It'], ['rome', 'Roma'], ['лео', 'Leon']]) assert.ok(!sameTitle(typed, title), typed);
});

test('the clock is the phone’s own', () => {
  assert.equal((whatTime('What time is it?', { today: '2026-12-27' }, new Date(2026, 11, 27, 0, 5)) as { say: string }).say, 'It’s 12:05 AM on Sunday, December 27, 2026.');
  assert.equal((whatTime('сколько времени', { today: '2026-12-27' }, new Date(2026, 11, 27, 13, 40)) as { say: string }).say, 'Сейчас 13:40, воскресенье, 27 декабря 2026 года.');
  assert.equal(whatTime('What time do I wake up?', { today: '2026-12-27' }), null);
});

test('a trip is named only by a note that is about it', () => {
  for (const text of ['Krakow with Grandpa', 'Two weeks in Japan', 'Back from the sea', 'Краков с дедушкой']) assert.ok(ofTheTrip(text, ['Kraków', 'Poland', 'Tokyo', 'Japan']), text);
  for (const text of ['Finished the long to-do list', 'New chair', 'Call the bank', 'Купила стул']) assert.ok(!ofTheTrip(text, ['Kraków', 'Poland']), text);
});
