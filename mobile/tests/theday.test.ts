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
    ['What happened on May 9, 2021?', 'On May 9, 2021 I wrote: Happy birthday, Mom! Thank you for everything. I wrote with Mom, Leo and Grandpa.'],
    ['May 9, 2021', 'On May 9, 2021 I wrote: Happy birthday, Mom! Thank you for everything. I wrote with Mom, Leo and Grandpa.'],
    ['What did I do on July 20, 2026?', 'On Jul 20, 2026 I was in Berlin, wrote with Anna and took 1 photo.'],
    ['How many photos did I take on July 20, 2026?', 'On Jul 20, 2026 I took 1 photo in Berlin.'],
    ['Where was I on March 14, 2021?', 'No photo from Mar 14, 2021 says where I was. Home was Berlin then.'],
    ['Who did I write with on March 14, 2021?', 'On Mar 14, 2021 I wrote with Mom.'],
    ['Who did I meet on March 14, 2021?', "On Mar 14, 2021 I wrote: Met Leo: At Anna's birthday party. I wrote with Mom."],
    ['Who did I write with on December 24, 2025?', 'This phone keeps no message of mine from Dec 24, 2025. That day I wrote: Nine people, one small kitchen, one very interested cat.'],
    ['What did I do a year ago today?', 'On Dec 24, 2025 I wrote: Nine people, one small kitchen, one very interested cat.'],
    ['Что было 9 мая 2021 года?', '9 мая 2021, мои слова: «Happy birthday, Mom! Thank you for everything». В переписке: мама, Leo и дедушка.'],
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
    ['What did Mom write on May 9, 2021?', "On May 9, 2021 Mom wrote: “How are you?” I answered: “all good, Mom. I'll call you tonight”."],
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
  assert.match(said(await irene('How many steps did I take yesterday?')), /^My step counts here start on Jan 1, 2024 and end on Nov 30, 2026/);
});

test('a week is told as one time', async () => {
  const then = asker({ today: '2025-04-16' });
  assert.equal(said(await then('What did I do last week?')), 'Last week I was in Tokyo, wrote with Anna, Leo and Grandpa and took 14 photos. On Apr 8, 2025 I wrote: Cherry blossoms, finally.');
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
  assert.equal(said(await irene('Что дедушка написал в последний раз?')), '29 ноября 2026, последнее сообщение от дедушки: «I found your old drawings»');
  assert.equal(said(await irene('Что я писала Анне в последний раз?')), '29 ноября 2026, последнее моё сообщение (Anna Berg): «after 7, yes»');
  assert.equal(said(await irene('Когда Анна писала в последний раз?')), 'Последнее сообщение между мной и Anna Berg: 29 ноября 2026.');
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
  // what I usually do on them is no one weekend (usual.ts)
  for (const question of ['What do I do on weekends?', 'What do I do on Sundays?']) assert.match(said(await irene(question)), /^On (?:weekends|Sundays) I walk [\d,]+ steps and write [\d.]+ messages? on average\./u, question);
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
  assert.equal(said(await irene('What did I write about Leo?')), '3 lines of mine here are about Leo, from 2021 to 2022. On Apr 1, 2022 I wrote: Moved in with Leo: The apartment near the park.');
  assert.equal(said(await irene('What did I write about work?')), '2 lines of mine here are about work, from 2019 to 2025. On Oct 6, 2025 I wrote: Started a pottery class: Mondays after work, with Sofia.');
  assert.match(said(await irene('Tell me about Leo')), /^I met Leo on Mar 14, 2021, and we moved in together on Apr 1, 2022\. We have written 1,321 messages here since March 2021/u); // who he is to me
  assert.equal(said(await irene('What did people say about Leo?')), 'Nothing here says so.');
});

test('whom I will talk to tomorrow is no guess: it says whom I write with now', async () => {
  for (const question of ['Who will I talk to tomorrow?', 'Who will I write to tomorrow?']) {
    assert.equal(said(await irene(question)), "I can't know that yet. In November 2026 I wrote most with Grandpa and Anna.", question);
  }
  assert.equal(said(await irene('С кем я буду говорить завтра?')), 'Этого пока никто не знает. Больше всего сообщений в ноябре 2026: дедушка и Anna Berg.');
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

test('a week or a weekend that another day names, weeks ago, and a part of a month', () => {
  const days = (question: string, born?: string) => {
    const asked = dayAsked(question, TODAY, born);
    return asked ? (asked.every ? 'every' : asked.groups.map((group) => `${group[0]}${group.length > 1 ? ` to ${group[group.length - 1]}` : ''}`).join(', ')) : null;
  };
  for (const [question, wanted] of [
    ['What did I do the week before Christmas 2023?', '2023-12-18 to 2023-12-24'],
    ['What did I do the week after Christmas 2023?', '2023-12-26 to 2024-01-01'],
    ['What did I do in the week leading up to Christmas 2023?', '2023-12-18 to 2023-12-24'],
    ['What did I do in the week before Christmas?', '2026-12-18 to 2026-12-24'], // going on
    ['What did I do the week after Christmas?', '2025-12-26 to 2026-01-01'], // this year's hasn't begun
    ['What did I do the week before New Year 2024?', '2023-12-25 to 2023-12-31'],
    ['What did I do the week of May 9, 2026?', '2026-05-04 to 2026-05-10'],
    ['What did I do the week before my birthday?', '2026-05-27 to 2026-06-02', '1994-06-03'],
    ['What did I do the week before my birthday?', null],
    ['What did I do the weekend before Christmas 2023?', '2023-12-23 to 2023-12-24'],
    ['What did I do the weekend after May 9, 2026?', '2026-05-16 to 2026-05-17'],
    ['What did I do the weekend of May 7, 2026?', '2026-05-09 to 2026-05-10'],
    ['What did I do the week before last?', '2026-12-07 to 2026-12-13'],
    ['What did I do the weekend before last?', '2026-12-12 to 2026-12-13'],
    ['What did I do two weeks ago?', '2026-12-07 to 2026-12-13'],
    ['What did I do a couple of weeks ago?', '2026-12-07 to 2026-12-13'],
    ['What did I do on Friday two weeks ago?', '2026-12-11'],
    ['What did I do in the first week of May 2026?', '2026-05-01 to 2026-05-07'],
    ['What did I do in the last week of February 2024?', '2024-02-23 to 2024-02-29'],
    ['What did I do in the last week of December?', '2025-12-25 to 2025-12-31'],
    ['What did I do the second weekend of May 2026?', '2026-05-09 to 2026-05-10'],
    ['What did I do the last weekend of May last year?', '2025-05-31 to 2025-06-01'],
    ['What did I do in the last week of 2025?', '2025-12-25 to 2025-12-31'],
    ['What did I do in the first week of last month?', '2026-11-01 to 2026-11-07'],
    ['What did I do at the end of April 2025?', '2025-04-21 to 2025-04-30'],
    ['What did I do in early May 2026?', '2026-05-01 to 2026-05-10'],
    ['What did I do in mid-May?', '2026-05-11 to 2026-05-20'],
    ['How many steps did I walk in the last week?', '2026-12-18 to 2026-12-24'],
    ['How was my day?', '2026-12-24'],
    ['How was my day on May 9, 2026?', '2026-05-09'],
    ['Что я делала за неделю до Нового года?', '2025-12-25 to 2025-12-31'],
    ['Что я делала две недели назад?', '2026-12-07 to 2026-12-13'],
    ['Что я делала пару недель назад?', '2026-12-07 to 2026-12-13'],
    ['Что я делала на позапрошлой неделе?', '2026-12-07 to 2026-12-13'],
    ['Что я делала в последнюю неделю апреля 2025?', '2025-04-24 to 2025-04-30'],
    ['Что я делала в первые выходные мая 2026?', '2026-05-02 to 2026-05-03'],
    ['Что я делала в конце апреля 2025 года?', '2025-04-21 to 2025-04-30'],
    ['Как прошёл мой день?', '2026-12-24'],
    // no day in these
    ['What did I do the week before I moved to Berlin?', null],
    ['Once a week I write to Anna', null],
    ['What did we do at the end of the trip?', null],
  ] as [string, string | null, string?][]) assert.equal(days(question, question.includes('my birthday') && wanted ? '1994-06-03' : undefined), wanted, question);
});

test('such a week is told by its dates, also when it is still to come', async () => {
  assert.equal(said(await irene('What did I do in the last week of April 2025?')), 'From Apr 24 to 30, 2025 I wrote with Mom and Anna.');
  assert.equal(said(await irene('What did I do the week after Christmas 2023?')), 'From Dec 26, 2023 to Jan 1, 2024 I wrote with Grandpa, Leo, Mom and Daniel.');
  assert.equal(said(await irene('Where was I the week before Christmas 2023?')), 'From Dec 18 to 24, 2023 I was in Berlin.');
  assert.equal(said(await irene('Where was I in the last week of April 2025?')), 'No photo from Apr 24 to 30, 2025 says where I was. Home was Berlin then.');
  assert.equal(said(await irene('How many photos did I take in the last week of April 2025?')), 'No photo here is from Apr 24 to 30, 2025. In those days I wrote with Mom and Anna.');
  assert.equal(said(await irene('Что я делала в последнюю неделю апреля 2025?')), '24–30 апреля 2025: в переписке: мама и Anna.');
  const ahead = await irene('What will I do the week after Christmas?');
  assert.equal(said(ahead), 'I haven\'t written anything down for Dec 26, 2026 to Jan 1, 2027.');
  assert.equal(ahead.kind === 'unknown' && ahead.plan, '2026-12-26');
  const noted = await asker({ notes: [{ id: 'n', date: '2026-12-28', title: 'Dentist', note: '' }] })('What will I do the week after Christmas?');
  assert.equal(said(noted), 'This is what I wrote down for Dec 26, 2026 to Jan 1, 2027.');
  assert.ok(noted.kind === 'answer' && noted.lines[0].text.startsWith('Dentist'));
  assert.equal(said(await irene('Who did I write with the week after my birthday?')), 'My own birthday isn\'t in my data.');
  // what I do as a rule isn't what somebody wrote one day
  assert.match(said(await irene('What do I do every week?')), /^Over the last year I walked [\d,]+ steps a day/u); // a usual one (usual.ts)
});

test('my steps and my sleep of a day or a week are those of these days, and not the average of the month', async () => {
  const june = asker({ today: '2026-06-03' });
  assert.equal(said(await june('How many steps did I walk yesterday?')), 'On Jun 2, 2026 I walked 6,549 steps. My average in June 2026 is 6,261 a day.');
  assert.equal(said(await june('How many steps did I walk today?')), 'Today I\'ve walked 4,699 steps so far. My average in June 2026 is 6,261 a day.');
  assert.equal(said(await june('How many steps did I walk last week?')), 'Last week I walked 36,575 steps, 5,225 a day on average.');
  assert.equal(said(await june('How many steps did I walk on May 9, 2026?')), 'On May 9, 2026 I walked 5,576 steps. My average in May 2026 was 6,753 a day.');
  // a night goes by the day I woke up
  assert.equal(said(await june('How did I sleep last night?')), 'Last night I slept 6 h 43 min. My average in June 2026 is 7 h 10 min a night.');
  assert.equal(said(await june('How did I sleep on May 9, 2026?')), 'The night before May 9, 2026 I slept 7 h 21 min. My average in May 2026 was 7 h 21 min a night.');
  assert.equal(said(await june('How did I sleep this week?')), 'This week I slept 7 h 26 min a night on average.');
  assert.equal(said(await june('Did I walk more today than yesterday?')), 'I walked 4,699 steps today so far, and 6,549 steps on Jun 2, 2026.');
  assert.equal(said(await june('Did I walk more this week than last week?')), 'I walked 5,563 steps a day on average this week, and 5,225 steps a day on average last week.');
  assert.equal(said(await june('Which day did I walk the most last week?')), 'Last week I walked the most on May 28, 2026: 7,537 steps.');
  assert.equal(said(await june('Сколько шагов я прошла вчера?')), '2 июня 2026: 6 549 шагов. В среднем за июнь 2026: 6 261 в день.'.replace(/(\d) (\d{3})/gu, '$1 $2'));
  // the lines are the days themselves
  const week = await june('How many steps did I walk last week?');
  assert.equal(week.kind === 'answer' && [...week.lines, ...week.rest].length, 7);
  assert.equal(week.kind === 'answer' && week.lines[0].day, '2026-05-31');
  // a month and a habit are answered as before
  assert.equal(said(await june('How many steps did I walk in May 2026?')), 'In May 2026 I walked 6,753 steps a day on average.');
  // none: from when to when there are any
  assert.equal(said(await irene('How many steps did I walk yesterday?')), 'My step counts here start on Jan 1, 2024 and end on Nov 30, 2026, so I have none from Dec 23, 2026.');
  assert.equal(said(await irene('How many steps did I walk on Christmas?')), 'On Dec 25, 2025 I walked 7,200 steps. My average in December 2025 was 6,368 a day.');
  // "How did my week go" isn't about steps in Russian, though «прошла» is both
  assert.match(said(await june('Как прошла неделя?')), /^На прошлой неделе: /u);
});

test('messages have a count for a month, and a day says so', async () => {
  const june = asker({ today: '2026-06-03' });
  assert.equal(said(await june('How many messages did I send this week?')), 'Messages are counted by the month here: 62 in June 2026. This week I wrote with Leo and Grandpa.');
  assert.match(said(await june('How many messages did I get from Anna last week?')), /^Messages are counted by the month here: 20 with Anna in May 2026\. On May 27, 2026 Anna Berg wrote: /u);
});

test('days counted back from today, and from one date to another', () => {
  const days = (question: string, today = TODAY) => {
    const asked = dayAsked(question, today);
    const all = asked?.groups.flat() ?? [];
    return asked ? `${all[0]} ${all[all.length - 1]} ${all.length}${asked.loose ? ` ${asked.loose}` : ''}` : null;
  };
  assert.equal(days('What did I do in the last 3 days?'), '2026-12-22 2026-12-24 3');
  assert.equal(days('What did I do in the last few days?'), '2026-12-18 2026-12-24 7');
  assert.equal(days('over the past two weeks'), '2026-12-11 2026-12-24 14');
  assert.equal(days('What did I do in the past month?'), '2026-11-25 2026-12-24 30');
  assert.equal(days('Что я делала за последние две недели?'), '2026-12-11 2026-12-24 14');
  assert.equal(days('What did I do in the last days of May 2026?'), '2026-05-01 2026-05-31 31 month', 'the month, and not a week from today');
  assert.equal(days('What did I do from April 10 to 15, 2025?'), '2025-04-10 2025-04-15 6');
  assert.equal(days('between April 10 and April 15, 2025'), '2025-04-10 2025-04-15 6');
  assert.equal(days('from December 28 to January 3'), '2025-12-28 2026-01-03 7', 'over New Year');
  assert.equal(days('Что я делала с 10 по 15 апреля 2025?'), '2025-04-10 2025-04-15 6');
  assert.equal(days('What did I do on May 1 and May 9?'), null, 'two days are not the time between them');
  assert.equal(days('from 5 to 7'), null);
  assert.equal(days('How did I sleep the night before last?'), '2026-12-22 2026-12-22 1');
  assert.equal(days('What did I do in May?'), '2026-05-01 2026-05-31 31 month');
  assert.equal(days('What did I do in May?', '2026-05-03'), '2025-05-01 2025-05-31 31 month', 'on May 3 it is last year\'s');
  assert.equal(days('What did I do this month?'), '2026-12-01 2026-12-24 24 month');
  assert.equal(days('What do I do every May?'), null);
  assert.equal(days('What have I been doing lately?'), '2026-11-25 2026-12-24 30 lately');
  assert.equal(days("What's new?"), '2026-11-25 2026-12-24 30 lately');
});

test('some days and whole months are told by what I did in them, day by day', async () => {
  const june = asker({ today: '2026-06-03' });
  assert.equal(said(await june('What did I do from April 10 to 15, 2025?')), 'From Apr 10 to 15, 2025 I was in Tokyo, wrote with Anna and Leo and took 9 photos. On Apr 15, 2025 I wrote: Two weeks in Japan, and I want to stay forever.');
  assert.match(said(await june('What did I do in the past month?')), /^In the last 30 days I was in Kraków and Berlin, .* and took 21 photos\. On May 14, 2026 I wrote: /u);
  assert.match(said(await june('What have I been up to?')), /^In the last 30 days I was in Kraków/u);
  const may = await june('What did I do in May 2026?');
  assert.match(said(may), /^In May 2026 I was in Kraków and Berlin, .* and took 21 photos\. On May 14, 2026 I wrote: /u);
  assert.equal(may.kind === 'answer' && may.see, '2026-05', 'its page opens');
  assert.equal(said(await june('What did I do in June 2025?')), 'In June 2025 I was in Berlin, wrote with Leo, Anna, Sofia and 2 more people and took 3 photos.');
  assert.equal(said(await june('What did I do this month?')), 'This month I lived in Berlin and wrote with Leo and Grandpa.');
  assert.match(said(await june('Что я делала в мае?')), /^В мае 2026: места: Краков/u);
  // nothing yet, and what is counted stays counted
  assert.equal(said(await irene('What did I do this month?')), 'Nothing here is from this month yet. The nearest day with something is Nov 29, 2026.');
  assert.equal(said(await irene('What did I do in the last 3 days?')), 'Nothing here is from the last 3 days. The nearest day with something is Nov 29, 2026.');
  assert.match(said(await june('Who did I write with in May 2026?')), /^In May 2026 I wrote with 5 people\. The most were Anna Berg/u);
  assert.match(said(await june('What was May 2026 like?')), /^In May 2026 I lived in Berlin and went to Kraków\. I wrote most with/u);
  assert.match(said(await june('How did I feel lately?')), /my mood on 42 days/u);
  // a time I handle with care: the month isn't told by its days
  const care = asker({ today: '2026-06-03', mine: { 'care:2026-05': 'yes' } });
  assert.doesNotMatch(said(await care('What did I do in May?')), /street he grew up on/u);
});

test('a whole year: what it was like, and then a line of mine from it', async () => {
  assert.equal(said(await irene('What did I do in 2021?')), "In 2021 I lived in Berlin and went to Lisbon and Sintra in August. I wrote most with Leo Hart, Grandpa and Anna Berg. On Mar 14, 2021 I wrote: Met Leo: At Anna's birthday party.");
  assert.match(said(await irene('What did I do in the last 3 months?')), /^From October to December 2026 I lived in Berlin\./u);
  assert.match(said(await irene('Что я делала в 2025 году?')), /^В 2025 году мой дом был в Берлине\. .*мои слова: «Started a pottery class/u);
  assert.doesNotMatch(said(await irene('What did I do in 2025 with Anna?')), /^In 2025 I lived/u, 'Anna is not left out');
  const year = await irene('What did I do last year?');
  assert.equal(year.kind === 'answer' && year.see, '2025');
});

test('a month that is over is told as it was, and one to come is no guess', async () => {
  const june = asker({ today: '2026-06-03' });
  assert.match(said(await june('Tell me about May 2026')), /^In May 2026 I lived in Berlin/u);
  assert.match(said(await june('Tell me about May 14, 2026')), /^On May 14, 2026 I wrote/u);
  assert.match(said(await june('January 2027')), /^I haven't written anything down for January 2027\. I took no trip in the \d Januarys here/u);
});

test('my record day, the days of the week and weekends, from the number of every day', async () => {
  const most = await irene('Which day did I walk the most?');
  assert.match(said(most), /^I walked the most on May 16, 2026: 15,474 steps\. That day I wrote: Grandpa found the street/u);
  assert.equal(most.kind === 'answer' && most.day, '2026-05-16');
  assert.match(said(await irene('What was my longest walk?')), /^My steps are counted by the day here\. I walked the most on May 16, 2026/u);
  assert.match(said(await irene('When did I sleep the least in May 2026?')), /^In May 2026 I slept the least the night before May \d+, 2026: \d h \d+ min\.$/u);
  assert.match(said(await irene('When did I walk the most this year?')), /^I walked the most in February 2026: .* steps a day on average/u, 'over a year it is a month');
  assert.match(said(await irene('Какой у меня рекорд по шагам?')), /^Больше всего шагов было 16 мая 2026: 15 474\./u);
  // these days differ by chance alone, and it says so
  assert.match(said(await irene('What day of the week do I walk the most?')), /^About the same on every day of the week: from [\d,]+ steps on Fridays to [\d,]+ on Thursdays, on average\. That is counted over 1,065 days, from January 2024 to November 2026\.$/u);
  assert.match(said(await irene('Do I sleep more on weekends?')), /^About the same: /u);

  // someone who walks a lot on Saturdays, and sleeps late before Sundays
  const from = structuredClone(files) as FileLife;
  from.steps = new Map(); from.sleep = new Map();
  for (let i = 0; i < 140; i++) {
    const day = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
    for (const [all, n] of [[from.steps, (weekday === 6 ? 12000 : 5000) + (i % 9) * 100], [from.sleep, (weekday === 0 ? 540 : 420) + (i % 7)]] as const) {
      const month = all.get(day.slice(0, 7)) ?? new Map<string, number>();
      month.set(day, n); all.set(day.slice(0, 7), month);
    }
  }
  const walker = asker({ from, today: '2026-06-03' });
  assert.match(said(await walker('What day of the week do I walk the most?')), /^I walk the most on Saturdays, 12,\d{3} steps on average, and the least on \w+days, 5,\d{3}\./u);
  assert.match(said(await walker('Do I walk more on weekends?')), /^I walk more on weekends: 8,\d{3} steps a day on average, and 5,\d{3} on weekdays\./u);
  assert.match(said(await walker('Which day of the week do I sleep the most?')), /^I sleep the longest the night before Sunday, 9 h \d min on average/u);
  assert.match(said(await walker('В какой день недели я больше всего хожу?')), /^Больше всего шагов по субботам, в среднем 12/u);
});

test('the hour is not here, and last night beside the night before', async () => {
  const june = asker({ today: '2026-06-03' });
  assert.match(said(await june('When did I walk yesterday?')), /^My steps are counted by the day here, without the hour\. On Jun 2, 2026 I walked 6,549 steps\./u);
  assert.match(said(await june('What time did I wake up today?')), /^My sleep is kept here as hours a night, .* Last night I slept 6 h 43 min\./u);
  assert.equal(said(await june('Did I sleep longer last night than the night before?')), 'I slept 6 h 43 min last night, and 8 h 18 min the night before Jun 2, 2026.');
  assert.equal(said(await june('Did I walk more yesterday than the day before?')), 'I walked 6,549 steps on Jun 2, 2026, and 5,441 steps on Jun 1, 2026.');
  assert.match(said(await june('How did I sleep the night before last?')), /^The night before Jun 2, 2026 I slept 8 h 18 min\./u);
  assert.match(said(await june('Как я спала прошлой ночью?')), /^Прошлой ночью я спала 6 ч 43 мин\./u);
  assert.match(said(await june('Сколько я прошёл вчера?')), /^2 июня 2026 я прошёл 6 549 шагов\./u);
});

test('my best day is one I marked so; of the hard ones only how many there were', async () => {
  assert.equal(said(await irene('What was my best day this year?')), 'I marked 22 days as very good in 2026. One of them is May 15, 2026. That day I wrote: Krakow with the best guide I know. I was in Kraków, wrote with Mom and took 4 photos.');
  const worst = await irene('What was my worst day this year?');
  assert.equal(said(worst), 'I marked 4 days as awful in 2026, the last of them Nov 25, 2026.');
  assert.ok(worst.kind === 'answer' && !worst.lines.length && !worst.rest.length, 'nothing of it is brought up');
  assert.equal(said(await irene('What was my best day in 2021?')), 'I have no moods marked here in 2021, so nothing says which day was my best.');
});

test("someone's news is the last thing they wrote", async () => {
  assert.match(said(await irene("What's new with Anna?")), /^The last message from Anna Berg here is from Nov 29, 2026: /u);
  assert.match(said(await irene('Что нового у мамы?')), /последнее сообщение от мамы/u);
  assert.doesNotMatch(said(await irene("What's new with my job?")), /last message/u);
  const quiet = asker({ mine: { 'person:Grandpa:gone': 'November 2026' } });
  assert.doesNotMatch(said(await quiet("What's new with Grandpa?")), /^The last message/u);
});

test('a line from another time than the question names is only shown', async () => {
  for (const [question, answer, under] of [
    ['What did I learn in 2024?', 'Nothing here from 2024 says so.', 'Learned to make sourdough'],
    ['What did I bake this year?', 'Nothing here from 2026 says so.', 'Baking bread like everyone else'],
    ['Did I bake in winter?', 'Nothing here from winter says so.', 'Baking bread like everyone else'],
    ['When did I go to Tokyo in 2024?', 'Nothing here from 2024 says so.', 'Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025'],
  ]) {
    const reply = await irene(question);
    assert.equal(said(reply), answer, question);
    assert.ok(reply.kind === 'unknown' && reply.otherTime && reply.rest.some(({ text }) => text.includes(under)), `${question} ${reply.kind === 'unknown' ? reply.rest.map(({ text }) => text).join(' | ') : ''}`);
  }
  for (const [question, answer] of [
    ['What did I bake in 2020?', 'On Apr 11, 2020 I wrote: Week four at home. Baking bread like everyone else.'],
    // nothing from that time at all, or a time still to come: no line from another is an answer
    ['Where was I in 2010?', 'Nothing here is from 2010.'],
    ['What did I do in 2010?', 'Nothing here is from 2010.'],
    ['Where was I before 2010?', 'Nothing here is from before 2010.'],
    ['Что я делала до 2010 года?', 'До 2010 года здесь ничего нет.'],
    ['Где я была в 2010 году?', 'За 2010 год здесь ничего нет.'],
    ['What did I do in 2030?', 'That hasn’t happened yet. Nothing here can tell.'],
    ['Who will I meet in 2027?', 'That hasn’t happened yet. Nothing here can tell.'],
  ]) assert.equal(said(await irene(question)), answer, question);
});

test('what I did since a time is told like a time, and what I lost is no death', async () => {
  const june = asker({ today: '2026-06-03' });
  assert.equal(said(await june('What have I done since March?')), 'From March to June 2026 I lived in Berlin and went to Kraków in May. I wrote most with Anna Berg, Leo Hart and Mom.');
  assert.match(said(await june('What did I do after 2020?')), /^From January 2021 to June 2026 I lived in Berlin and went on 5 trips, .* On Apr 1, 2022 I wrote: Moved in with Leo/u);
  assert.match(said(await june('Что я делала с марта?')), /^С марта по июнь 2026 мой дом был в Берлине\./u);
  assert.doesNotMatch(said(await june('What did I do since 2021 with Anna?')), /^From January 2021/u);
  for (const question of ['What did I lose this year?', 'Who did I lose last year?', 'When did my phone die?', 'Is my laptop dead?']) assert.equal(said(await irene(question)), 'Nothing here says so.', question);
  assert.match(said(await irene('Did I lose Grandpa?')), /^Nothing here says that Grandpa passed away\./u);
});

test('since a day: its days until today, counted by the day', async () => {
  const june = asker({ today: '2026-06-03' });
  for (const [question, answer] of [
    ['What did I do since last week?', 'From May 25 to Jun 3, 2026 I wrote with Leo, Grandpa, Mom and Anna.'],
    ['What have I been up to since last weekend?', 'From May 30 to Jun 3, 2026 I wrote with Leo and Grandpa.'],
    ['Where have I been since May 10?', 'From May 10 to Jun 3, 2026 I was in Kraków and Berlin.'],
    ['How many steps have I walked since Monday?', 'From Jun 1 to 3, 2026 I walked 16,689 steps, 5,563 a day on average.'],
    ['How many photos did I take since May 14?', 'From May 14 to Jun 3, 2026 I took 19 photos.'],
    ['Что я делала с понедельника?', '1–3 июня 2026: в переписке: Leo и дедушка.'],
    ['Сколько шагов я прошла с 1 по 2 июня?', '1–2 июня 2026: 11 990 шагов, в среднем 5 995 в день.'],
    ['Кого я поздравила с 8 марта?', 'Здесь об этом ничего не сказано.'],
    ['How long since I talked to Daniel?', 'The last message between Daniel Ross and me was on Jun 25, 2024.'],
  ]) assert.equal(said(await june(question)), answer, question);
  assert.match(said(await june('What did I do since last month?')), /^From May to June 2026 I lived in Berlin/u); // longer times by their months
  assert.doesNotMatch(said(await june('What did I do after 2026?')), /Nothing here/u);
});

test('how I am doing: the last 30 days in numbers, beside the year before', async () => {
  const june = asker({ today: '2026-06-03' });
  const now = 'In the last 30 days I marked my mood on 14 days: 3 were very good, 9 good, 1 okay and 1 bad. I walked 6,849 steps a day and slept 7 h 27 min a night on average; in the year before it was 6,408 steps and 7 h 18 min. I wrote with Leo, Grandpa, Anna and 2 more people.';
  for (const question of ['How am I doing?', 'How have I been lately?', "Tell me how I'm doing", "How's my life going?"]) assert.equal(said(await june(question)), now, question);
  assert.match(said(await june('Как у меня дела?')), /^За последние 30 дней настроение отмечено 14 дней: «очень хорошо» 3, .* В среднем 6 849 шагов в день и 7 ч 27 мин сна за ночь; за год до этого: 6 408 шагов и 7 ч 18 мин\. В переписке: /u);
  const reply = await june('How am I doing?');
  assert.ok(reply.kind === 'answer' && !reply.open);
  // with nothing marked or counted, what the days have; with nothing at all, that
  const fresh = () => sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString())).files;
  const bare = fresh();
  bare.moods = new Map(); bare.steps = new Map(); bare.sleep = new Map();
  const chats = asker({ from: bare, today: '2026-06-03' });
  assert.match(said(await chats('How am I doing?')), /^In the last 30 days I was .* wrote with Leo, Grandpa, Anna and 2 more people/u);
  assert.match(said(await asker({ today: '2031-02-03' })('How am I doing?')), /^Nothing here is from the last 30 days\./u);
  // mostly hard days: the numbers, and a quiet way to the page for a hard day
  const sad = fresh();
  sad.moods = new Map([['2026-05', [['2026-05-20', 'bad'], ['2026-05-22', 'awful'], ['2026-05-24', 'bad'], ['2026-05-28', 'good']]]]);
  const low = asker({ from: sad, today: '2026-06-03' });
  const hard = await low('How am I doing?');
  assert.match(said(hard), /^In the last 30 days I marked my mood on 4 days: 1 was good, 2 bad and 1 awful\./u);
  assert.ok(hard.kind === 'answer' && hard.open === 'hard');
  // a time I handle with care is left out
  assert.doesNotMatch(said(await asker({ mine: { 'care:2026-05': 'yes' }, today: '2026-06-03' })('How am I doing?')), /14 days/u);
  for (const question of ['How am I doing with money?', 'How are you?']) assert.doesNotMatch(said(await june(question)), /^In the last 30 days/u, question);
});

test('two days in one question are told one after the other', async () => {
  const june = asker({ today: '2026-06-03' });
  for (const [question, answer] of [
    ['What did I do yesterday and today?', 'On Jun 2, 2026 Anna Berg wrote: “Any time”. On Jun 3, 2026 I wrote with Leo.'],
    ['Compare May 1 and May 9', 'On May 1, 2026 Grandpa wrote: “Lovely!” On May 9, 2026 I wrote: Krakow with Grandpa.'],
    ['What did I do on December 24 and December 25, 2024?', 'On Dec 24, 2024 I wrote with Anna. On Dec 25, 2024 Anna Berg wrote: “Rest a bit”.'],
    ['What did I do on December 31 and January 1, 2025?', 'Nothing here is from Dec 31, 2024. On Jan 1, 2025 I was in Berlin, wrote with Leo and took 1 photo.'],
    ['What did I do on Saturday and Sunday?', 'Nothing here is from May 30, 2026. Nothing here is from May 31, 2026.'],
    ['How many steps did I walk on Monday and Tuesday?', 'I walked 6,549 steps on Jun 2, 2026, and 5,441 steps on Jun 1, 2026.'],
    ['Что я делала вчера и сегодня?', '2 июня 2026, Anna Berg: «Any time». 3 июня 2026, в переписке: Leo.'],
  ]) assert.equal(said(await june(question)), answer, question);
  assert.match(said(await june('What did I do between May 1 and May 9?')), /^From May 1 to 9, 2026 /u);
  // "and" between other things than days
  assert.match(said(await june('What happened on May 14 and what did I write?')), /^On May 14, 2026 I wrote: Krakow with Grandpa/u);
  // a time in care stays closed for each of them
  const care = asker({ mine: { 'care:2026-05': 'yes' }, today: '2026-06-03' });
  assert.doesNotMatch(said(await care('What did I do on May 14 and May 16?')), /Krakow|Grandpa/u);
});
