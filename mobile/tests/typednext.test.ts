// More of what strangers type first: how many days old I am, when I started my job, what I searched for, who writes more and first.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Marks } from '../src/core/ask.ts';
import { aboutSearches, hardSearch } from '../src/core/searched.ts';
import { each, irene, none, say, small, TODAY } from './small.ts';

const MINE_ISNT = "? My own birthday isn't in my data.";

test('so many days old: from my birthday and the year I was born, and never the day somebody else turned 90', async () => {
  await each(irene(), [
    ...['When do I turn 10000 days old?', 'when will i be 10,000 days old', 'How many days old am I?', 'how old am i in days', 'How many weeks have I lived?', 'when is my 15000th day'].map((q): [string, string] => [q, MINE_ISNT]),
    ...['Когда мне исполнится 10000 дней?', 'Сколько дней я живу?', 'Сколько мне дней?'].map((q): [string, string] => [q, '? Моего дня рождения нет в моих данных.']),
    ['When do I turn 40?', '? I haven’t said what year I was born.'], ['How old am I?', '? I haven’t said what year I was born.'],
  ]);
  const asks = await irene()('When do I turn 10000 days old?');
  assert.equal(asks.kind === 'unknown' && asks.birthdayOf, 'me', 'the note that would tell it can be written right there');
  await each(small({ notes: [['1992-03-08', 'I was born', 'In Leeds.'], ['2023-06-18', 'Grandpa turned 90']] }), [
    ['When do I turn 10000 days old?', 'I turned 10,000 days old on July 25, 2019, seven years and five months ago.'], ['when do i turn 15,000 days old', 'I turn 15,000 days old on April 2, 2033, in six years and two months.'], ['When am I 2000 weeks old?', /^I turn 2,000 weeks old on July 7, 2030/],
    ['How many days old am I?', '12,721 days, since March 8, 1992.'], ['When do I turn 40?', 'I turn 40 on March 8, 2032, in five years and two months.'], ['When did I turn 30?', /^I turned 30 on March 8, 2022/], ['How old am I?', 'I was born on March 8, 1992. I’m 34.'],
    ['Когда мне исполнится 15000 дней?', '15 000 дней мне исполнится 2 апреля 2033, через шесть лет и два месяца.'], ['Сколько дней я живу?', '12 721 день, с 8 марта 1992.'], ['Когда мне исполнится 40?', '40 лет мне исполнится 8 марта 2032, через пять лет и два месяца.'],
  ]);
  // the day is known and the year isn't
  await each(small({ notes: [['2026-03-08', 'My birthday']] }), [['When do I turn 10000 days old?', '? My birthday is on March 8, and I haven’t said what year I was born.'], ['Когда мне исполнится 10000 дней?', '? Мой день рождения 8 марта, а год здесь не записан.']]);
  await none(irene(), ['When did I turn 30 photos into a book?', 'How many days did I live in Berlin?', 'How many days have I been sick?', 'When do I turn in my essay?', 'When does Mom turn 60?', 'How old is Grandpa?', 'How many weeks until my trip?', 'How many days since I met Leo?', 'Сколько дней до Нового года?'], /My own birthday|what year I was born|days old|Год моего рождения|Моего дня/u);
});

test('when I started my job is told by my job, and not by a class I started', async () => {
  const lumen = 'I started at Lumen Studio on June 3, 2024, two years and seven months ago.';
  const first = 'My first job here is Corner Books. I started on March 1, 2019, seven years and ten months ago.';
  await each(irene(), [
    ...['When did I start my job?', 'when did i start my new job', 'When did I get my current job?', 'When did I start working at Lumen?', 'What day did I start at Lumen Studio?', 'When was my first day at work?'].map((q): [string, string] => [q, lumen]),
    ...['When did I start my first job?', 'When did I start working?', 'when did i first start working'].map((q): [string, string] => [q, first]),
    ['When did I start at Studio Kran?', 'I started at Studio Kran on December 1, 2020, six years and one month ago.'], ['When did I start at the bookshop?', /^I started at Corner Books on March 1, 2019/],
    ['Когда я устроилась на эту работу?', 'Работа в Lumen Studio началась 3 июня 2024, два года и семь месяцев назад.'], ['Когда я начала работать в Lumen Studio?', /^Работа в Lumen Studio началась 3 июня 2024/], ['Когда я начала работать?', /^Первая работа здесь: Corner Books\. Она началась 1 марта 2019/],
    ['When did I start pottery?', /Started a pottery class/], ['When did I start the design course?', /Started an evening design course/],
  ]);
  await each(small({ work: [['2024-06', 'Started as Designer at Acme']] }), [['When did I start my job?', 'I started at Acme in June 2024, two years and seven months ago.'], ['Когда я начала работать в Acme?', 'Работа в Acme началась в июне 2024 года, два года и семь месяцев назад.']]);
  await each(small({ notes: [['2025-10-06', 'Started a pottery class', 'Mondays after work, with Sofia.']] }), [['When did I start my job?', '? When I started my job isn’t here.'], ['Когда я начала работать?', '? Когда началась моя работа, здесь не записано.']]);
  // something else began that day, and that is no answer
  await each(irene(), ['When did I start my diary?', 'When did I start working out?', 'When did I start at Google?', 'when did i start learning Spanish', 'When did I start at the gym?', 'When did I stop drinking coffee?'].map((q): [string, string] => [q, '? Nothing here says so.']));
  await none(irene(), ['When did I start the evening classes?', 'When did I start drawing?', 'When did I start my trip to Japan?', 'Когда я начала рисовать?', 'Where did I start?', 'When did the trip start?'], /^I started at|^Работа/u);
});

test('my searches: the newest first or those of a month, and a hard one isn’t listed, nor one that says nothing everyday', async () => {
  const last = 'My latest searches here are from November 2026: “gekochte eier wie lange haltbar”, “gebrauchtes bücherregal in der nähe”, “lebkuchen wie lange haltbar”, “dunkelgrün welche farbtöne” and “weihnachtsmarkt wo ist es ruhig”. And others.';
  await each(irene(), [
    ...['What did I search for?', 'what did i google', 'my searches', 'What was the last thing I googled?', 'Show me my search history', 'What have I been searching for lately?'].map((q): [string, string] => [q, last]),
    ['What did I search for in March 2021?', 'In March 2021 I searched for “birthday gift ideas for a friend”, “wool yarn near me”, “rye sourdough”, “which camera lens for portraits” and “weather this week”. And others.'],
    ['What did I look up in 2024?', 'My latest searches in 2024 are from December: “trains this weekend”, “easy cello pieces”, “öffnungszeiten bibliothek”, “used bookshelf near me” and “schnee diese woche”. And others.'],
    ['What did I search for in April 2020?', '? No search of mine from April 2020 is here.'], ['Did I ever search for flights to Lisbon?', 'I searched for “flights berlin lisbon” in August 2021.'], ['Did I google purple elephants?', '? No search of mine here has these words.'],
    ['Что я гуглила?', 'Мои последние запросы, в ноябре 2026 года: «gekochte eier wie lange haltbar», «gebrauchtes bücherregal in der nähe», «lebkuchen wie lange haltbar», «dunkelgrün welche farbtöne» и «weihnachtsmarkt wo ist es ruhig». И другие.'],
    ['Что я искала в марте 2021?', /^Мои запросы в марте 2021 года: «birthday gift ideas for a friend», .* И другие\.$/], ['что я искала в интернете', /^Мои последние запросы/],
  ]);
  // the latest are from May, so those of March aren't called that
  const ask = small({ searches: [['2025-03', 'how to bake bread'], ['2025-03', 'how to kill myself'], ['2025-04', 'funeral flowers'], ['2025-05', 'i feel so alone']] });
  await each(ask, [['What did I search for?', 'In March 2025 I searched for “how to bake bread”.'], ['What did I search for in April 2025?', '? My searches in April 2025 are in My story, month by month.']]);
  await none(ask, ['What did I search for?', 'What did I search for in 2025?', 'What did I search for in May 2025?', 'What did I search for most?', 'Что я гуглила?'], /kill|funeral|alone/u);
  await each(small({ mine: { 'care:2025-03': 'yes' }, searches: [['2025-03', 'how to bake bread'], ['2024-03', 'cat names']] }), [['What did I search for?', 'My latest searches here are from March 2024: “cat names”.'], ['What did I search for in 2025?', '? That is from a time I handle with care. It is in My story.']]);
  await each(small({ notes: [['2024-05-01', 'Bought a bike']] }), [['What did I search for?', '? My searches aren’t here yet.'], ['Что я гуглила?', '? Моих поисковых запросов здесь пока нет.']]);
  await none(irene(), ['What was I looking for in Lisbon?', 'What did I do in March 2021?', 'Did I look up to Leo?', 'What did I find in Lisbon?', 'Что я нашла в Лиссабоне?', 'What did Leo search for?', 'When did I look for a job?', 'What am I looking for in life?'], /search|запрос/iu);
});

/** Searches with how many times each was typed, a month apart. */
const typed = (some: Record<string, number>, year = 2025) => Object.entries(some).flatMap(([query, n]) => Array.from({ length: n }, (_, i): [string, string] => [`${year}-${String(i + 1).padStart(2, '0')}`, query]));

test('what I searched for most: one, two or three that tie, and with more of them none stands out', async () => {
  await each(irene(), [
    ...['What did I search for most?', 'what did i google the most', 'What do I google most often?', 'my most common searches', 'my top searches'].map((q): [string, string] => [q, '“squeaky door what helps” and “descale a kettle with vinegar” come most, 6 times each.']),
    ['What did I search for most in 2021?', '“jigsaw with a map” comes most in 2021, 5 times.'], ['What did I google most in March 2021?', 'No search stands out in March 2021: each is here once.'],
    ...['Что я чаще всего гуглила?', 'что я искала чаще всего', 'Что я гуглила больше всего?'].map((q): [string, string] => [q, 'Чаще всего: «squeaky door what helps» и «descale a kettle with vinegar», по 6 раз.']),
    ['Что я искала чаще всего в 2021 году?', 'Чаще всего в 2021 году: «jigsaw with a map», 5 раз.'], ['Что я искала чаще всего в марте 2021?', 'Ни один запрос в марте 2021 не выделяется: каждый был один раз.'],
  ]);
  const most = (says: string, ru_: string): [string, string][] => [['What did I search for most?', says], ['Что я искала чаще всего?', ru_]];
  await each(small({ searches: typed({ 'rye bread': 3, 'cat names': 2 }) }), most('“rye bread” comes most, 3 times.', 'Чаще всего: «rye bread», 3 раза.'));
  await each(small({ searches: typed({ 'rye bread': 2, 'cat names': 2, 'red shoes': 1 }) }), most('“rye bread” and “cat names” come most, twice each.', 'Чаще всего: «rye bread» и «cat names», по 2 раза.'));
  await each(small({ searches: typed({ 'rye bread': 5, 'cat names': 5, 'red shoes': 5, soup: 1 }) }), most('“rye bread”, “cat names” and “red shoes” come most, 5 times each.', 'Чаще всего: «rye bread», «cat names» и «red shoes», по 5 раз.'));
  await each(small({ searches: typed({ 'rye bread': 2, 'cat names': 2, 'red shoes': 2, soup: 2, tea: 1 }) }), most('No search stands out: 4 of them come twice each.', 'Ни один запрос не выделяется: 4 запроса по 2 раза.'));
  // one search twice in other letters is one, and as I typed it last
  await each(small({ searches: [['2025-01', 'Rye bread'], ['2025-02', 'rye bread'], ['2025-03', 'cat names']] }), most('“rye bread” comes most, twice.', 'Чаще всего: «rye bread», 2 раза.'));
  // each once: three of them are simply told
  await each(small({ searches: [['2025-01', 'rye bread'], ['2025-01', 'cat names']] }), most('My latest searches here are from January 2025: “rye bread” and “cat names”.', 'Мои последние запросы, в январе 2025 года: «rye bread» и «cat names».'));
  // a hard one that comes most isn't named, and nothing else is said to come most in its place
  await each(small({ searches: typed({ 'funeral flowers': 4, 'rye bread': 2 }) }), most('? My searches are in My story, month by month.', '? Мои запросы здесь есть в «Моей истории», по месяцам.'));
  await each(small({ searches: typed({ 'funeral flowers': 1, 'rye bread': 2 }) }), most('“rye bread” comes most, twice.', 'Чаще всего: «rye bread», 2 раза.'));
  await none(irene(), ['What did I do most in 2021?', 'Who did I write to most?', 'What was I looking for most in life?', 'What did Leo search for most?', 'my top photos', 'my most common words', 'What did I watch most?', 'Что я делала чаще всего?', 'Кому я чаще всего писала?'], /search|запрос|kettle/iu);
});

test('in a life with tens of thousands of searches only those an answer may name are read closely', () => {
  // made-up: 25 years of months, 80 searches in each, one of them typed every month, and a hard one in each month
  const months = new Map(Array.from({ length: 300 }, (_, m) => {
    const month = `${2002 + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}`;
    const searches: [string, number][] = [['funeral flowers', 1], ['rye bread', 1], ...Array.from({ length: 78 }, (_, i): [string, number] => [`red shoes ${m} ${i}`, 1])];
    return [month, { searches }] as const;
  }));
  const life = { months, today: TODAY, mine: {}, found: [], people: [] } as unknown as Parameters<typeof aboutSearches>[1];
  const marks: Marks = { gone: new Map(), quiet: new Set(), care: new Set() };
  /** What it says, and how many searches it read closely. */
  const looked = (question: string, all = life): [string, number] => {
    let n = 0;
    const reply = aboutSearches(question, all, marks, (query) => { n += 1; return hardSearch(query); });
    return [reply ? say(reply) : '', n];
  };
  // "funeral flowers" and "rye bread" are both here 300 times: which comes most isn't said, and two are looked at
  for (const [question, says, most] of [
    ['What did I search for most?', /^\? My searches are in My story/, 3], ['Что я искала чаще всего?', /^\? Мои запросы здесь есть в «Моей истории»/, 3], ['What did I look up most in 2020?', /^\? My searches in 2020 are in My story/, 3],
    ['What did I search for?', /^My latest searches here are from December 2026: “rye bread”, “red shoes 299 0”, .* And others\.$/, 200], ['Что я гуглила?', /^Мои последние запросы, в декабре 2026 года: «rye bread»/, 200], ['What did I search for in March 2021?', /^In March 2021 I searched for “rye bread”/, 80],
    ['Did I ever search for rye bread?', /^I searched for “rye bread” in January 2002\.$/, 1],
  ] as [string, RegExp, number][]) {
    const [told, n] = looked(question);
    assert.match(told, says, question);
    assert.ok(n <= most, `${question} ${n}`);
  }
  const clear = { ...life, months: new Map([...months].map(([month, { searches }]) => [month, { searches: searches.slice(1) }])) } as unknown as typeof life;
  assert.deepEqual(looked('What did I search for most?', clear), ['“rye bread” comes most, 300 times.', 1]);
  // that there is nothing else is only said after looking at all of them, and one that isn't hard is found at the very end
  const dark = (last: string) => ({ ...life, months: new Map([...months.keys()].map((month, i) => [month, { searches: Array.from({ length: 5 }, (_, n): [string, number] => [i || n ? `funeral flowers ${i} ${n}` : last, 1]) }])) }) as unknown as typeof life;
  assert.deepEqual(looked('What did I search for?', dark('funeral hats')), ['? My searches are in My story, month by month.', 1500]);
  assert.equal(looked('What did I search for?', dark('red hats'))[0], 'In January 2002 I searched for “red hats”.');
  // a hard one isn't shown either when only some of its words were asked for
  assert.equal(looked('Did I ever search for flowers?')[0], '? My searches are in My story, month by month.');
});

test('somebody who isn’t here isn’t counted with the others', async () => {
  await each(irene(), [
    ...['Who writes more, me or Lena?', 'who writes more, lena or me', 'Does Lena write more than me?', 'How many messages did I write to Lena?'].map((q): [string, string] => [q, '? Nobody called Lena is in my chats here.']),
    ['Кто больше пишет, я или Лена?', '? Никого с именем Лена в моих переписках здесь нет.'],
    ['Who writes more, me or Leo?', /^About the same: of our 1,321 messages/], ['Who writes more?', /^I write more to Grandpa/], ['Who writes more, me or my friends?', /^I write more to Grandpa/], ['Кто чаще пишет, я или Аня?', /^Почти поровну/],
  ]);
  await none(irene(), ['How many messages did I send last week?', 'How many messages did I send June?', 'How many messages did I send yesterday?', 'How many messages did I write in 2022?', 'Who writes more, me or them?', 'Who writes the most?'], /^\? Nobody called/u);
  // two people with one name are here, and it isn't said that nobody is
  await none(small({ people: ['Lena Berg', 'Lena Roth'] }), ['Who writes more, me or Lena?', 'Кто больше пишет, я или Лена?'], /Nobody called|Никого с именем/u);
});

test('who writes first, day after day, isn’t in my data, and which of us wrote the first message is another question', async () => {
  const why = 'My messages have their day here but no hour, so who writes first isn’t in my data.';
  await each(irene(), [
    ...['Who writes first more often, me or Anna?', 'who usually texts first, anna or me', 'Who starts our conversations, me or Anna?', 'Does Anna ever write first?'].map((q): [string, string] => [q, `? ${why} Of our 1,502 messages Anna wrote 759 and I wrote 743.`]),
    ...['Who writes first?', 'Do I always text first?', 'Am I always the one who texts first?', 'Who usually starts the chat?'].map((q): [string, string] => [q, `? ${why}`]),
    ['Кто чаще пишет первым, я или Аня?', '? У моих сообщений здесь есть день, но нет часа, поэтому кто пишет первым, не видно. Из 1 502 сообщений моих 743, от Anna 759.'], ['Я всегда пишу первой?', /^\? У моих сообщений/], ['Кто обычно начинает разговор?', /^\? У моих сообщений/],
  ]);
  await none(irene(), ['Who wrote first, me or Leo?', 'Did Leo write first?', 'Кто написал первым, я или Лео?', 'What did Leo and I write first?', 'When did Leo write me first?', 'Who starts work first?', 'Who starts at Lumen?', 'Who writes the best messages?', 'What do I do first?', 'Кто первый поздравил маму?'], /no hour|нет часа/u);
});
