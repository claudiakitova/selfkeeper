// A question about one day (core/theday.ts): the days it means, and what Ask says to it. All made up: Irene's life, and a few small ones.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import type { Reply } from '../src/core/lead.ts';
import { buildLife, type Note, type PhotoRecord } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import type { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { dayAsked, easter } from '../src/core/theday.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { files, photos } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const TODAY = '2026-12-24'; // a Thursday
const byId = new Map(photos.map((photo) => [photo.id, photo]));

/** Ask, for a life with these marks and notes. */
function asker({ mine = {}, notes = [], from = files, shots = photos, today = TODAY }: { mine?: Mine; notes?: Note[]; from?: FileLife; shots?: PhotoRecord[]; today?: string } = {}) {
  const life = buildLife(shots, notes, [], towns, from);
  const at = lifeToAsk({ life, files: from, notes, mine, today, name: 'Irene Brooks', records: records(from, life, notes), pairs: pairs(from), placeOf: (id) => byId.get(id)?.place });
  return async (question: string): Promise<Reply> => (await firstAnswer(question, at)).reply;
}
const irene = asker();
const said = (reply: Reply) => (reply.kind === 'answer' ? reply.say : reply.kind === 'unknown' ? reply.why : reply.kind);

test('Easter, in both calendars', () => {
  assert.deepEqual([2024, 2025, 2026, 2027].map((year) => easter(year)), ['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28']);
  assert.deepEqual([2024, 2025, 2026, 2027].map((year) => easter(year, true)), ['2024-05-05', '2025-04-20', '2026-04-12', '2027-05-02']);
});

test('which day a question means', () => {
  const day = (question: string, born?: string) => {
    const asked = dayAsked(question, TODAY, born);
    return asked && !asked.every ? asked.groups.map((days) => days.join(' ')).join(', ') : asked && 'every';
  };
  for (const [question, wanted] of [
    ['What happened on May 9, 2021?', '2021-05-09'],
    ['What happened on 9 May 2021?', '2021-05-09'],
    ['What happened on the 9th of May, 2021?', '2021-05-09'],
    ['What happened on 5/9/2021?', '2021-05-09'],
    ['What happened on 13/5/21?', '2021-05-13'],
    ['Что было 09.05.2021?', '2021-05-09'],
    ['What happened on 2021-05-09?', '2021-05-09'],
    ['Что было 9 мая 2021 года?', '2021-05-09'],
    ['What did I do yesterday?', '2026-12-23'],
    ['What did I do last night?', '2026-12-23'],
    ['Что я делала прошлой ночью?', '2026-12-23'],
    ['What did we do on the last night of the trip?', null],
    // a Saturday and its Sunday, over or going on
    ['What did I do last weekend?', '2026-12-19 2026-12-20'],
    ['What did I do over the weekend?', '2026-12-19 2026-12-20'],
    ['What did I do this weekend?', '2026-12-19 2026-12-20'],
    // a week from Monday, or the last seven days
    ['What did I do this week?', '2026-12-21 2026-12-22 2026-12-23 2026-12-24'],
    ['How was last week?', '2026-12-14 2026-12-15 2026-12-16 2026-12-17 2026-12-18 2026-12-19 2026-12-20'],
    ['How was my week?', '2026-12-18 2026-12-19 2026-12-20 2026-12-21 2026-12-22 2026-12-23 2026-12-24'],
    ['Что было на прошлой неделе?', '2026-12-14 2026-12-15 2026-12-16 2026-12-17 2026-12-18 2026-12-19 2026-12-20'],
    ['What will I do this week?', null],
    ['How many times a week do I run?', null],
    ['Что я делала на прошлых выходных?', '2026-12-19 2026-12-20'],
    ['What will I do this weekend?', null],
    ['Do I have plans for the weekend?', null],
    ['What did I say about next weekend?', null],
    ['What do I do on weekends?', null],
    ['Что я делаю по выходным?', null],
    ['Что было позавчера?', '2026-12-22'],
    ['What did I do three days ago?', '2026-12-21'],
    ['What did I do last Saturday?', '2026-12-19'],
    ['What did I do on Thursday?', '2026-12-17'],
    ['Что я делала в среду?', '2026-12-23'],
    ['What did I do two years ago today?', '2024-12-24'],
    ['What did I do on Christmas 2023?', '2023-12-25 2023-12-24'],
    ['What did I do last Christmas?', '2025-12-25 2025-12-24'],
    ['What did I do on Christmas two years ago?', '2024-12-25 2024-12-24'],
    ["Where was I last New Year's Eve?", '2025-12-31 2026-01-01'],
    ['Где я была в прошлый Новый год?', '2025-12-31 2026-01-01'],
    ['Что я делала на Новый 2024 год?', '2023-12-31 2024-01-01'],
    ['What did I do last Thanksgiving?', '2026-11-26'],
    ['What did I do on Thanksgiving 2024?', '2024-11-28'],
    ["What did I do on Mother's Day 2024?", '2024-05-12'],
    ['What did I do on Memorial Day 2025?', '2025-05-26'],
    ['What did I do on Easter 2024?', '2024-03-31'],
    ['Что было на Пасху 2024 года?', '2024-05-05'],
    ['What did I do on Christmas?', 'every'],
    ['What did I do on July 20?', 'every'],
    ['What did I do in May 2021?', null],
    ['What did I do in March?', null],
    ['What may happen?', null],
    ['Who is Anna?', null],
  ] as const) assert.equal(day(question), wanted, question);
  assert.equal(day('What did I do on my last birthday?', '06-03'), '2026-06-03');
  assert.equal(day('What did I do on my 30th birthday?', '1994-06-03'), '2024-06-03');
  assert.equal(day('What did I do on my 30th birthday?', '06-03'), null); // the year isn't known
  assert.equal(day('What did I do on my last birthday?'), null);
  assert.ok(dayAsked('What did I do on February 30, 2021?', TODAY)?.none);
  assert.ok(dayAsked('What did I do on February 29, 2023?', TODAY)?.none);
  // the next time it comes
  for (const [on, last] of [['2026-12-18', '2026-12-12'], ['2026-12-19', '2026-12-12'], ['2026-12-20', '2026-12-12'], ['2026-12-21', '2026-12-19']]) {
    assert.equal(dayAsked('What did I do last weekend?', on)?.groups[0][0], last, on);
  }
  assert.equal(dayAsked('How was my weekend?', '2026-12-20')?.groups[0][0], '2026-12-19'); // on Sunday it is this one
  for (const [question, next] of [['What will I do on Christmas?', '2026-12-25'], ['What will I do on March 14?', '2027-03-14'], ['What am I doing on Friday?', '2026-12-25'], ['What am I doing on Thursday?', '2026-12-31'], ['What will I do on February 29?', '2028-02-29']]) {
    assert.equal(dayAsked(question, TODAY)?.next, next, question);
  }
});

test('one day is told by what is from that day, never by another day of its month', async () => {
  for (const [question, wanted] of [
    ['What happened on May 9, 2021?', 'On May 9, 2021 I wrote: С днём рождения, мама! Happy birthday, Mom. I wrote with Mom, Leo and Grandpa.'],
    ['May 9, 2021', 'On May 9, 2021 I wrote: С днём рождения, мама! Happy birthday, Mom. I wrote with Mom, Leo and Grandpa.'],
    ['What did I do on July 20, 2026?', 'On Jul 20, 2026 I was in Berlin, wrote with Anna and took 1 photo.'],
    ['How many photos did I take on July 20, 2026?', 'On Jul 20, 2026 I took 1 photo in Berlin.'],
    ['Where was I on March 14, 2021?', 'No photo from Mar 14, 2021 says where I was. Home was Berlin then.'],
    ['Who did I write with on March 14, 2021?', 'On Mar 14, 2021 I wrote with Mom.'],
    ['Who did I meet on March 14, 2021?', "On Mar 14, 2021 I wrote: Met Leo: At Anna's birthday party. I wrote with Mom."],
    ['Who did I write with on December 24, 2025?', 'This phone keeps no message of mine from Dec 24, 2025. That day I wrote: Nine people, one small kitchen, one very interested cat.'],
    ['What did I do a year ago today?', 'On Dec 24, 2025 I wrote: Nine people, one small kitchen, one very interested cat.'],
    ['Что было 9 мая 2021 года?', '9 мая 2021, мои слова: «С днём рождения, мама! Happy birthday, Mom». В переписке: мама, Leo и дедушка.'],
  ]) {
    const reply = await irene(question);
    assert.equal(said(reply), wanted, question);
    assert.ok(reply.kind === 'answer' && reply.day && reply.sure, question);
    assert.ok([...reply.lines, ...reply.rest].every((line) => line.day === reply.day || line.wrote === reply.day), question);
  }
});

test('nothing from that day: it says so, with the nearest day that has something', async () => {
  const none = await irene('What did I do yesterday?');
  assert.ok(none.kind === 'unknown' && none.noteOn === '2026-12-23');
  assert.equal(none.why, 'Nothing here is from Dec 23, 2026. The nearest day with something is Nov 29, 2026.');
  assert.ok(none.rest.length && none.rest.every(({ day }) => day === '2026-11-29'));
  assert.equal(said(await irene('How was my day today?')), 'Nothing here is from today yet. The nearest day with something is Nov 29, 2026.');
  assert.equal(said(await irene('Что я делала в прошлую субботу?')), 'За 19 декабря 2026 здесь ничего нет. Ближайший день, за который что-то есть: 29 ноября 2026.');
  // the nearest day is never one in a month I handle with care
  assert.equal(said(await asker({ mine: { 'care:2026-11': 'yes' } })('What did I do yesterday?')), 'Nothing here is from Dec 23, 2026.');
  assert.equal(said(await irene('What did I do on February 30, 2021?')), 'There is no such day in the calendar.');
});

test('a holiday is told for every year there is, and counted when I ask what I usually do', async () => {
  const eve = await irene("What did I do on New Year's Eve?"); // its messages and photos come after midnight
  assert.ok(eve.kind === 'answer' && eve.day === '2026-01-01' && eve.lines.length === 3 && eve.lines[0].day === '2025-01-01');
  assert.equal(said(await irene('Where did I celebrate New Year?')), 'On Jan 1, 2025 I was in Berlin.'); // the newest that says where
  assert.equal(said(await irene('What do I usually do on Christmas?')), 'In 3 of the last 5 years here I wrote with Mom on Christmas.');
  assert.equal(said(await irene('Where do I usually spend New Year?')), 'My photos say where I was at New Year in 2 of 6 years: Berlin both times.');
  assert.equal(said(await irene('What did I do on Halloween?')), 'Nothing here is from Halloween in any year.');
  assert.equal(said(await irene('What do I usually do on New Year?')), 'In 3 of the last 5 years here I wrote with Leo at New Year, and in 3 with Mom.');
  assert.equal(said(await irene('Что я обычно делаю на Новый год?')), 'За последние 5 лет, которые здесь есть: переписка (Leo), 3 раза; переписка (мама), 3 раза.');
  // someone who has died, or whom I keep out of Today, isn't brought up by a count
  assert.ok(!said(await asker({ mine: { 'person:Mom:gone': 'yes' } })('What do I usually do on Christmas?')).includes('Mom'));
});

test('a birthday is a day of every year', async () => {
  const mom = await irene("What did I do on Mom's birthday?");
  assert.ok(mom.kind === 'answer' && mom.day === '2026-05-09' && mom.say === 'On May 9, 2026 I wrote: Krakow with Grandpa.');
  assert.equal(said(await irene('What did I do on my last birthday?')), "My own birthday isn't in my data.");
  assert.equal(said(await irene("What did I do on Leo's birthday?")), "Leo's birthday isn't in my data.");
  const party: Note[] = [{ id: 'n', date: '2025-06-03', title: 'My birthday', note: 'Dinner by the river' }];
  assert.equal(said(await asker({ notes: party })('What did I do on my birthday last year?')), 'On Jun 3, 2025 I wrote: My birthday: Dinner by the river.');
});

test('someone on that day', async () => {
  for (const [question, wanted] of [
    ['What did Mom write on May 9, 2021?', 'On May 9, 2021 Mom wrote: “Как ты?” I answered: “всё хорошо, мам. позвоню вечером”.'],
    ['What did I write to Leo on May 9, 2021?', 'On May 9, 2021 I wrote to Leo Hart: “thinking of you”.'],
    ['Did I write with Anna on Christmas?', 'On Dec 25, 2024 Anna Berg wrote: “Rest a bit”.'],
    ['What did I do with Grandpa on May 9, 2026?', 'On May 9, 2026 I wrote: Krakow with Grandpa.'],
    ['What did Anna say on May 9, 2021?', "This phone keeps no words of Anna's from May 9, 2021. The nearest day with something is May 11, 2021."],
  ]) assert.equal(said(await irene(question)), wanted, question);
});

test('something else about a day is answered by its own lines, or not at all', async () => {
  const party = await irene('Did I go to a party on March 14, 2021?');
  assert.ok(party.kind === 'answer' && party.day === '2021-03-14' && party.say === "On Mar 14, 2021 I wrote: Met Leo: At Anna's birthday party.", said(party));
  const food = await irene('What did I eat on May 9, 2021?');
  assert.ok(food.kind === 'unknown' && food.why === 'Nothing here from May 9, 2021 says so.' && food.rest[0].day === '2021-05-09');
  // a count says itself what time it is of
  assert.match(said(await irene('How many steps did I take yesterday?')), /^My step counts start in January 2024 and end in November 2026/);
});

test('a week is told as one time', async () => {
  const then = asker({ today: '2025-04-16' });
  assert.equal(said(await then('What did I do last week?')), 'Last week I was in Tokyo, wrote with Anna, Leo and Grandpa and took 14 photos. On Apr 12, 2025 I wrote: Kyoto mornings.');
  assert.equal(said(await then('How was my week?')), 'In the last 7 days I was in Tokyo, wrote with Anna and Leo and took 11 photos. On Apr 15, 2025 I wrote: Two weeks in Japan, and I want to stay forever.');
  assert.equal(said(await then('Where was I last week?')), 'Last week I was in Tokyo.');
  assert.equal(said(await then('How many photos did I take last week?')), 'Last week I took 14 photos.');
  assert.equal(said(await then('Who did I talk to last week?')), 'Last week I wrote with Anna, Leo and Grandpa.');
  assert.equal(said(await then('С кем я общалась на прошлой неделе?')), 'На прошлой неделе: в переписке: Anna, Leo и дедушка.');
  // with someone's name: their words from that week, or that there are none
  assert.equal(said(await then('What did Leo say last week?')), 'On Apr 12, 2025 Leo Hart wrote: “Miss you too”.');
  assert.ok(said(await then('What did I write to Mom this week?')).startsWith('This phone keeps nothing I wrote to Mom this week.'));
  // nothing yet, and never a line from another time as if it were from this week
  for (const question of ['How was my week?', 'What have I done this week?', 'What did I do last week?']) {
    const reply = await irene(question);
    assert.ok(reply.kind === 'unknown' && reply.why.endsWith('The nearest day with something is Nov 29, 2026.'), `${question} ${said(reply)}`);
  }
  // a week I handle with care stays closed
  const careful = asker({ today: '2025-04-16', mine: { 'care:2025': 'yes' } });
  const closed = await careful('How was last week?');
  assert.ok(/a time I handle with care/.test(said(closed)) && !/Kyoto|Anna/.test(JSON.stringify(closed)), JSON.stringify(closed).slice(0, 300));
});

test('the last and the first thing someone wrote to me are those, and not the kindest', async () => {
  for (const question of ["What's the last thing Grandpa wrote to me?", 'What did Grandpa last write to me?', "What were Grandpa's last words to me?", 'Last message from Grandpa']) {
    assert.equal(said(await irene(question)), 'The last message from Grandpa here is from Nov 29, 2026: “I found your old drawings”', question);
  }
  assert.equal(said(await irene('Что мне последнее написал дедушка?')), '29 ноября 2026, последнее сообщение от дедушки: «I found your old drawings»');
  assert.equal(said(await irene('What was my last message to Grandpa?')), 'The last message I wrote to Grandpa here is from Nov 29, 2026: “Keep them for me! I want to see them”');
  // two from the same day: nothing says which came first
  const first = await irene('What was the first thing Leo ever said to me?');
  assert.ok(first.kind === 'answer' && /^The first messages from Leo Hart here are from Mar 14, 2021\. One of them: “(?:Any time|Sleep well)”$/.test(first.say) && first.lines.length === 1, JSON.stringify(first).slice(0, 300));
  assert.equal(said(await irene('What was the last thing Leo said about dinner?')), 'The last message from Leo Hart about that here is from Apr 8, 2025: “What do you want for dinner?”');
  assert.equal(said(await irene('What did Leo last write to me in 2023?')), 'Of that time, the last message from Leo Hart here is from Dec 28, 2023: “Rest a bit”');
  // the day is still what "when" asks for
  assert.equal(said(await irene('When was the last message from Leo?')), 'The last message between Leo Hart and me was on Nov 29, 2026.');
  // older messages the phone no longer keeps are said to have been there
  const few = asker({ from: Object.assign(Object.create(Object.getPrototypeOf(files)), files, { replies: files.replies.filter(([day]) => day >= '2024'), said: [] }) as FileLife });
  assert.match(said(await few('What was the first thing Leo ever said to me?')), / We first wrote on Mar 14, 2021\.$/);
  // the last words from a time in care stay closed
  const careful = await asker({ mine: { 'care:2026': 'yes' } })("What's the last thing Grandpa wrote to me?");
  assert.ok(careful.kind === 'unknown' && /a time I handle with care/.test(careful.why) && !/drawings/.test(JSON.stringify(careful)), JSON.stringify(careful).slice(0, 300));
});

test('a weekend is told day by day', async () => {
  const monday = asker({ today: '2026-11-30' });
  const last = await monday('What did I do last weekend?');
  assert.ok(last.kind === 'answer' && last.day === '2026-11-28' && [...last.lines, ...last.rest].every(({ day }) => day === '2026-11-28' || day === '2026-11-29'));
  assert.equal(said(last), 'On Nov 28, 2026 Anna Berg wrote: “On my way”. On Nov 29, 2026 I wrote with Anna, Mom, Leo and 2 more people.');
  assert.equal(said(await monday('Who did I write to last weekend?')), 'On Nov 29, 2026 I wrote with Anna, Mom, Leo and 2 more people.');
  assert.equal(said(await monday('Where was I last weekend?')), 'No photo from the weekend of Nov 28, 2026 says where I was. Home was Berlin then.');
  assert.equal(said(await monday('What did I eat last weekend?')), 'Nothing here from the weekend of Nov 28, 2026 says so.');
  assert.equal(said(await irene('What did I do last weekend?')), 'Nothing here is from the weekend of Dec 19, 2026. The nearest day with something is Nov 29, 2026.');
  assert.equal(said(await irene('Что я делала в прошлые выходные?')), 'За 19 и 20 декабря 2026 здесь ничего нет. Ближайший день, за который что-то есть: 29 ноября 2026.');
  const careful = asker({ mine: { 'care:2026': 'yes' }, today: '2026-11-30' });
  assert.match(said(await careful('What did I do last weekend?')), /is from a time I handle with care/);
  // what I do as a rule is not what somebody wrote one day
  for (const question of ['What do I do on weekends?', 'What do I do on Sundays?']) assert.equal(said(await irene(question)), 'Nothing here says so.', question);
});

test('my age in a year, and in the year something happened', async () => {
  const born = asker({ mine: { 'about:more': 'I was born in 1990.' } });
  assert.equal(said(await born('How old was I in 2019?')), 'I was born in 1990. I turned 29 in 2019.');
  assert.equal(said(await born('How old was I last summer?')), 'I was born in 1990. I turn 36 in 2026.');
  assert.equal(said(await born('Сколько мне было лет в 2019?')), 'Год моего рождения: 1990. В 2019 году мне исполнилось 29 лет.');
  assert.equal(said(await born('How old was I in 1985?')), 'I was born in 1990.');
  assert.equal(said(await born('How old was I when I met Leo?')), "I turned 31 in 2021. On Mar 14, 2021 I wrote: Met Leo: At Anna's birthday party.");
  const unsaid = await irene('How old was I in 2019?');
  assert.ok(unsaid.kind === 'unknown' && unsaid.why === 'I haven’t said what year I was born.' && unsaid.tell === 'born');
  const met = await irene('How old was I when I met Leo?');
  assert.ok(met.kind === 'unknown' && met.why === "I haven’t said what year I was born. On Mar 14, 2021 I wrote: Met Leo: At Anna's birthday party." && met.tell === 'born');
});

test('what someone said about something, and whose words they are', async () => {
  // "my job" is a word here too, and "Sunday works" is not about a job
  assert.equal(said(await irene('What did Mom say about my job?')), 'Mom wrote to me on Apr 21, 2025: “How is work?”');
  assert.equal(said(await irene('What did I write to Mom about work?')), 'I wrote to Mom on Nov 13, 2025: “tonight after work, I promise”');
  for (const [question, none] of [
    ['What did Anna write about the wedding?', 'Nothing Anna wrote to me says that.'],
    ['What did Mom say about Leo?', 'Nothing Mom wrote to me says that.'],
    ['What did I tell Anna about Leo?', 'Nothing I wrote to Anna says that.'],
    ['What did we write about the wedding with Anna?', 'Nothing Anna and I wrote says that.'],
    ['Что мама писала о моей работе?', 'В сообщениях от мамы этого нет.'],
  ]) assert.equal(said(await irene(question)), none, question);
  assert.match(said(await irene('What did Anna write about in 2022?')), /^Anna Berg wrote to me on \p{L}+ \d+, 2022/u);
  // about Leo, and not to him
  assert.equal(said(await irene('What did I write about Leo?')), 'On Apr 1, 2022 I wrote: Moved in with Leo: The flat near the park.');
  assert.equal(said(await irene('What did I write about work?')), 'On Oct 6, 2025 I wrote: Started a pottery class: Mondays after work, with Sofia.');
  assert.match(said(await irene('Tell me about Leo')), /^Leo Hart wrote to me on /u); // who he is to me
  assert.equal(said(await irene('What did people say about Leo?')), 'Nothing here says so.');
});

test('whom I will talk to tomorrow is no guess: it says whom I write with now', async () => {
  for (const question of ['Who will I talk to tomorrow?', 'Who will I write to tomorrow?']) {
    assert.equal(said(await irene(question)), 'I have no guess for tomorrow. In November 2026 I wrote most with Grandpa and Anna.', question);
  }
  assert.equal(said(await irene('С кем я буду говорить завтра?')), 'На завтра у меня догадки нет. Больше всего сообщений в ноябре 2026: дедушка и Anna Berg.');
  // someone who has died, or whom I keep out of Today, isn't among them
  assert.equal(said(await asker({ mine: { 'person:Grandpa:gone': 'March 2026' } })('Who will I talk to next week?')).includes('Grandpa'), false);
  assert.equal(said(await asker({ mine: { 'person:Anna Berg:quiet': 'yes' } })('Who will I talk to next week?')).includes('Anna'), false);
});

test('a time I handle with care stays closed, unless the question says the day with its year', async () => {
  const careful = asker({ mine: { 'care:2025': 'yes' } });
  const last = await careful('What did I do last Christmas?');
  assert.ok(last.kind === 'answer' && last.say === 'Dec 25, 2025 is from a time I handle with care. It is in My story.' && !last.lines.length && !last.rest.length);
  const all = await careful('What did I do on Christmas?');
  assert.ok(all.kind === 'answer' && ![...all.lines, ...all.rest, { day: all.day as string }].some(({ day }) => day.startsWith('2025')));
  assert.equal(said(await careful('What did I do on December 24, 2025?')), 'On Dec 24, 2025 I wrote: Nine people, one small kitchen, one very interested cat.');
});

test('a day still to come: what I wrote down for it, and what it was like before', async () => {
  const next = await irene('What will I do on Christmas?');
  assert.ok(next.kind === 'answer' && next.plan === '2026-12-25' && next.from === 'counted');
  assert.equal(next.say, "I haven't written anything down for Christmas. In 3 of the last 5 years here I wrote with Mom that day.");
  assert.equal(said(await irene('Will I write with Anna on Christmas?')), 'In 1 of the last 5 years here I wrote with Anna on Christmas.');
  const notes: Note[] = [{ id: 'n', date: '2026-12-25', title: 'Dinner at Mom’s', note: '' }];
  for (const question of ['What will I do on Christmas?', 'What am I doing on Friday?', 'Do I have anything on December 25?', 'Что я буду делать 25 декабря?']) {
    const reply = await asker({ notes })(question);
    assert.ok(reply.kind === 'answer' && reply.lines[0].text.startsWith('Dinner at Mom'), `${question} ${said(reply)}`);
  }
  const free = await irene('Do I have anything on January 5?');
  assert.ok(free.kind === 'unknown' && free.why === "I haven't written anything down for Jan 5." && free.plan === '2027-01-05');
  assert.equal(said(await irene("What are my plans for Mom's birthday?")), "I haven't written anything down for Mom's birthday. Mom's birthday is on May 9.");
});

test('how many days are left until a day', async () => {
  for (const [question, wanted] of [
    ['How many days until New Year?', '8 days until New Year, Friday, January 1, 2027.'],
    ['How long until Christmas?', '1 day until Christmas, Friday, December 25, 2026.'],
    ["How many days until Anna's birthday?", "79 days until Anna's birthday, Saturday, March 13, 2027."],
    ['How many days are left until May 9?', '136 days until Sunday, May 9, 2027.'],
    ['How many days until my birthday?', "My own birthday isn't in my data."],
    ["How many days until Leo's birthday?", "Leo's birthday isn't in my data."],
    ['Сколько дней до Нового года?', 'Осталось 8 дней. Новый год: 1 января 2027 года, пятница.'],
    ['Сколько осталось до дня рождения Анны?', 'Осталось 79 дней. День рождения (Anna): 13 марта 2027 года, суббота.'],
  ]) assert.equal(said(await irene(question)), wanted, question);
});

test('what a calendar says', async () => {
  for (const [question, wanted] of [
    ['What day is it today?', 'Today is Thursday, December 24, 2026.'],
    ['What day of the week was March 14, 2021?', 'Mar 14, 2021 was a Sunday.'],
    ['What day of the week is December 25?', 'Dec 25, 2026 is a Friday.'],
    ['When is Christmas?', 'Christmas is on Friday, December 25, 2026.'],
    ['When is Easter 2027?', 'Easter is on Sunday, March 28, 2027.'],
    ['Какой сегодня день?', 'Сегодня 24 декабря 2026 года, четверг.'],
    ['Какой день недели был 14 марта 2021?', '14 марта 2021 года, воскресенье.'],
  ]) {
    const reply = await irene(question);
    assert.equal(said(reply), wanted, question);
    assert.ok(reply.kind === 'answer' && reply.from === 'app', question); // nothing in my data says it
  }
  const birthday = await irene("How many days until Anna's birthday?");
  assert.ok(birthday.kind === 'answer' && birthday.from === 'counted');
});
