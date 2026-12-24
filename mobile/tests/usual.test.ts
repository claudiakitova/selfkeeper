// What my days are usually like (core/usual.ts): the days of the week, a usual day, my Sundays, my Decembers, days away, the longest known, the
// story so far; what isn't kept (the hour) said plainly; and "Who is Leo?" as our chat in a sentence. All made up.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records, type Entry } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { addDays } from '../src/core/dates.ts';
import type { LeadLife, Reply } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { marksOf } from '../src/core/mywords.ts';
import { ourChat } from '../src/core/person.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { aboutSelf } from '../src/core/self.ts';
import { pairs } from '../src/core/twin.ts';
import { aboutUsual } from '../src/core/usual.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { files, photos } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const said = (reply: Reply | null) => (reply?.kind === 'answer' ? reply.say : reply?.kind === 'unknown' ? reply.why : String(reply?.kind));

function irene(mine: Mine = {}, today = '2026-12-24') {
  const life = buildLife(photos, [], [], towns, files);
  const at = lifeToAsk({ life, files, notes: [], mine, today, name: 'Irene Brooks', records: records(files, life, []), pairs: pairs(files) });
  const ask = async (question: string) => (await firstAnswer(question, at)).reply;
  return Object.assign(async (question: string) => said(await ask(question)), { ask });
}

// a small made-up life of two years, where every day of the week is as I say
const person = (name: string, messages: number, first = '2020-01-05') => ({ name, first, last: '2026-12-20', messages, mine: messages / 2, busiest: '2024-02', group: false });
type Week = { mood?: (weekday: number) => string; wrote?: (weekday: number) => number; steps?: (weekday: number) => number };
function weeks({ mood, wrote, steps }: Week, more: Partial<LeadLife> = {}): LeadLife {
  const months = new Map<string, unknown>();
  const toThem: { day: string; person: string; said: string; reply: string }[] = [];
  for (let day = '2024-01-01', i = 0; day < '2026-01-01'; day = addDays(day, 1), i++) {
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
    const key = day.slice(0, 7);
    if (!months.has(key)) months.set(key, { month: key, photos: 3, photoIds: [], places: [], notes: [], trips: [], work: [], visited: [], talk: [['Mira Vale', 9], ['Tom Reed', 4]], music: [], watched: [], books: [], hours: [], moods: [], periods: [], sleep: new Map(), steps: new Map(), diary: [], calendar: [], did: [], kept: [] });
    const month = months.get(key) as { moods: [string, string][]; steps: Map<string, number> };
    if (mood) month.moods.push([day, mood(weekday)]);
    if (steps) month.steps.set(day, steps(weekday) + (i % 5) * 100);
    for (let n = 0; n < (wrote?.(weekday) ?? 0) + (i % 3); n++) toThem.push({ day, person: 'Mira Vale', said: 'hello there', reply: '' });
  }
  return { found: [], mine: {}, today: '2026-01-05', months, people: [person('Mira Vale', 300), person('Tom Reed', 90)], pairs: [], theirs: [], toThem: () => toThem, ...more } as unknown as LeadLife;
}
const usual = (question: string, life: LeadLife) => aboutUsual(question, life, marksOf(life.mine));

test('the day of the week I’m happiest: named only when it stands out', async () => {
  const same = 'No day of the week stands out: my moods are about the same on all seven. That is counted over 658 days I marked.';
  const ask = irene();
  for (const question of ['Which day of the week am I happiest?', 'What day am I happiest?', 'What day of the week am I saddest?', 'What is the best day of the week for me?']) assert.equal(await ask(question), same, question);
  assert.equal(await ask('В какой день недели я счастливее?'), 'Заметной разницы между днями недели нет. Посчитано за 658 отмеченных дней.');
  const sundays = weeks({ mood: (weekday) => (weekday === 0 ? 'great' : weekday === 1 ? 'bad' : 'okay') });
  assert.equal(said(usual('Which day of the week am I happiest?', sundays)), 'I’m happiest on Sundays: 104 of 104 were good. The lowest are Mondays: 0 of 105 were good. That is counted over 731 days I marked.');
  assert.equal(said(usual('What is my worst day of the week?', sundays)), 'My lowest days are Mondays: 0 of 105 were good. The best are Sundays: 104 of 104 were good. That is counted over 731 days I marked.');
  assert.equal(said(usual('В какой день недели я счастливее всего?', sundays)), 'Лучше всего по воскресеньям: хороших 104 из 104. Хуже всего по понедельникам: хороших 0 из 105. Посчитано за 731 отмеченный день.');
  // a few marked days say nothing, and "how do I feel on this day" isn't this question
  assert.equal(said(usual('Which day am I happiest?', weeks({}))), 'I have marked too few moods here to set the days of the week side by side.');
  assert.equal(usual('Which day was I happiest in Lisbon?', sundays), null);
});

test('the day I write the most, with the days I wrote nothing counted too', async () => {
  assert.equal(await irene()('What day do I write the most?'), 'About the same on every day of the week: from 0.9 messages a day on Wednesdays to 1.0 on Tuesdays.');
  const fridays = weeks({ wrote: (weekday) => (weekday === 5 ? 8 : 1) });
  assert.match(said(usual('What day of the week do I text the most?', fridays)), /^I write the most on Fridays, 9\.\d messages a day on average\. The least is on \p{L}+days: \d\.\d\.$/u);
  assert.match(said(usual('В какой день недели я больше всего пишу?', fridays)), /^Больше всего по пятницам, в среднем 9,\d сообщения в день\. Меньше всего по \p{L}+: \d,\d\.$/u);
});

test('the hour isn’t kept, and the answer says so instead of quoting an old line with "time" in it', async () => {
  const ask = irene();
  for (const question of ['What time do I go to sleep?', 'What time do I wake up?', 'When do I go to bed?', 'How late do I go to bed?']) assert.equal(await ask(question), 'My data here says how long I sleep, not when: 7 h 15 min a night on average.', question);
  assert.equal(await ask('What time of day do I write most?'), 'My digital self keeps the day of everything, not the hour, so I can’t tell.');
  assert.equal(await ask('Во сколько я ложусь спать?'), 'Здесь записано, сколько я сплю, а не во сколько: в среднем 7 ч 15 мин за ночь.');
  assert.equal(await ask('Во сколько я обычно пишу?'), 'Здесь хранится день каждой записи, а час нет.');
  assert.equal(said(usual('What time do I wake up?', weeks({}))), 'My sleep isn’t here yet.');
});

test('days away, of a year or of all my trips', async () => {
  const ask = irene();
  assert.equal(await ask('How many days did I travel this year?'), 'In 2026 I was away for 5 days on 1 trip. That was Kraków.');
  assert.equal(await ask('How many days was I on vacation last year?'), 'In 2025 I was away for 14 days on 1 trip. That was Tokyo and Kyoto.');
  assert.equal(await ask('How many days have I been away?'), 'I was away for 43 days on 6 trips. The last ones, with their days: Lisbon (6), Istanbul (5), Tokyo (14) and Kraków (5).');
  assert.equal(await ask('How many days did I travel in 2020?'), 'There are no trips here in 2020.');
  assert.equal(await ask('Сколько дней я путешествовала в 2025 году?'), 'В 2025 году 14 дней в 1 поездке. Токио и Киото.');
});

test('who I have known the longest: by our first message, and a friend is nobody from the family', async () => {
  const ask = irene();
  assert.equal(await ask('Who have I known the longest?'), 'Going by the first message here, Mom, since January 2019. Then Anna (January 2019) and Nina (April 2019). We may have met before that.');
  assert.equal(await ask('Who is my oldest friend?'), 'Going by the first message here, Anna, since January 2019. Then Nina (April 2019) and Daniel (December 2020). We may have met before that.');
  assert.equal(await ask('Кто мой самый старый друг?'), 'Если судить по первому сообщению, Anna: январь 2019. Потом Nina (апрель 2019) и Daniel (декабрь 2020). Знакомство могло быть и раньше.');
  // someone who has died, or whom I keep out of Today, isn't brought up
  const without = irene({ 'person:Anna Berg:quiet': 'yes', 'person:Nina Vogel:gone': 'May 2024' });
  assert.match(await without('Who is my oldest friend?'), /^Going by the first message here, Daniel, since December 2020\./u);
});

test('my habits and my Sundays: the last year counted, beside what I wrote about them', async () => {
  const ask = irene();
  const year = 'Over the last year I walked 6,548 steps a day, slept 7 h 20 min a night and took 4 photos a month. I wrote most with Anna, Leo and Grandpa, and listened most to Arooj Aftab.';
  for (const question of ['What are my habits?', 'What does my usual day look like?', 'What do I do every day?', "What's my routine?"]) assert.equal(await ask(question), year, question);
  assert.equal(await ask('Какие у меня привычки?'), 'За последний год в среднем 6 548 шагов в день, 7 ч 20 мин сна за ночь и 4 фото в месяц. Больше всего переписки с Anna, Leo и дедушкой, а слушаю чаще всего Arooj Aftab.');
  assert.equal((await irene({ 'person:Grandpa:gone': 'March 2026' })('What are my habits?')).includes('Grandpa'), false);
  const monday = await ask.ask('What do I do on Mondays?');
  assert.ok(monday.kind === 'answer' && monday.lines[0].text === 'Started a pottery class: Mondays after work, with Sofia.');
  assert.equal(monday.say, 'On Mondays I walk 6,426 steps and write 0.9 messages on average. That is about the same as on the other days. Of the 94 Mondays I marked, 52 were good.');
  assert.equal(await ask('Что я делаю по выходным?'), 'По выходным в среднем 6 670 шагов и 1 сообщение. В остальные дни почти столько же. Из 188 отмеченных выходных хороших 105.');
  const free = weeks({ steps: (weekday) => (weekday % 6 === 0 ? 9000 : 4000), wrote: () => 2 });
  assert.match(said(usual('What do I do on weekends?', free)), /^On weekends I walk 9,[12]\d\d steps and write 3 messages on average\. On the other days it’s 4,2\d\d steps\.$/u);
  // this weekend is a plan, not a habit
  assert.equal(usual('What do I do this weekend?', free), null);
  assert.equal(usual('What did I do every day in Lisbon?', free), null);
});

test('the same time of every year: home or away, and never a year I handle with care', async () => {
  const ask = irene();
  assert.equal(await ask('What do I usually do in the summer?'), 'I was on a trip in 2 of the 8 summers here: Lisbon (2021 and 2022). I wrote most with Anna, Leo and Grandpa.');
  assert.equal(await ask('What do I usually do in December?'), 'I took no trip in the 7 Decembers here; home was Berlin. I wrote most with Anna, Leo and Grandpa.');
  assert.equal(await ask('Что я обычно делаю летом?'), 'Летом поездки были в 2 годах из 8: Лиссабон (2021 и 2022). Больше всего переписки с Anna, Leo и дедушкой.');
  assert.match(await irene({ 'care:2021': 'yes' })('What do I usually do in the summer?'), /^I was on a trip in 1 of the 7 summers here: Lisbon \(2022\)\./u);
  assert.equal(await ask('What do I do every year?'), 'My data doesn’t show what comes back every year.');
  const told = usual('What do I do every year?', weeks({}, { found: [{ day: '2024-09-01', kind: 'my note', text: 'Every year I pick apples with Mira.' }] } as Partial<LeadLife>));
  assert.ok(told?.kind === 'answer' && told.lines[0].text === 'Every year I pick apples with Mira.');
});

test('the story of my life so far leads to My story, and a childhood that isn’t here is not made up', async () => {
  const ask = irene();
  const story = await ask.ask('What is the story of my life?');
  assert.ok(story.kind === 'answer' && story.open === 'story' && story.lines.length === 3);
  assert.equal(story.say, 'My story here goes from January 2019 to November 2026. I lived in Berlin, went on 6 trips and wrote most with Anna, Leo and Grandpa.');
  assert.equal(await ask('Расскажи историю моей жизни'), 'Моя история здесь идёт с января 2019 по ноябрь 2026. Дома: Берлин. Поездок: 6. Больше всего переписки с Anna, Leo и дедушкой.');
  const child = await ask.ask('Tell me about my childhood');
  assert.ok(child.kind === 'unknown' && !child.tell && child.begin === 'When I was little, ' && child.why === 'My data here starts in January 2019. Nothing is from my childhood yet.');
  const line = (day: string, text: string): Entry => ({ day, kind: 'my note', text });
  const told = weeks({}, { found: [line('2024-05-02', 'When I was little we had a red boat on the lake.'), line('2024-06-01', 'Tom told me he grew up on a farm.')] } as Partial<LeadLife>);
  const mine = usual('What was my childhood like?', told);
  assert.ok(mine?.kind === 'answer' && mine.lines.length === 1 && mine.lines[0].text.startsWith('When I was little'));
});

test('what I’m afraid of and what I regret: in my own words, or said plainly that it isn’t here', async () => {
  const ask = irene();
  assert.equal(await ask('What am I afraid of?'), 'I haven’t written here what I’m afraid of.');
  assert.equal(await ask('What was my biggest mistake?'), 'I haven’t written here about anything I regret.');
  assert.equal(await ask('Чего я боюсь?'), 'Мои страхи здесь не записаны.');
  const line = (day: string, text: string): Entry => ({ day, kind: 'diary', text });
  const life = weeks({}, { found: [line('2024-05-02', 'I’m a little afraid of the deep end, but I went in.'), line('2024-06-01', 'I regret selling the blue bicycle.'), line('2024-07-01', 'Tom is afraid of dogs.')] } as Partial<LeadLife>);
  const about = (question: string) => { const reply = aboutSelf(question, life, marksOf(life.mine)); return reply?.kind === 'answer' ? reply.lines.map(({ text }) => text) : said(reply); };
  assert.deepEqual(about('What am I afraid of?'), ['I’m a little afraid of the deep end, but I went in.']);
  assert.deepEqual(about('What do I regret?'), ['I regret selling the blue bicycle.']);
  // the note it offers to start is the one that answers it next time
  for (const [question, rest] of [['What am I afraid of?', 'deep water'], ['What do I regret?', 'not learning to swim'], ['Чего я боюсь?', 'глубины'], ['О чём я жалею?', 'мы так и не поехали к морю']]) {
    const none = aboutSelf(question, weeks({}), marksOf({}));
    assert.ok(none?.kind === 'unknown' && none.begin, question);
    const text = `${none.begin}${rest}`;
    const next = aboutSelf(question, weeks({}, { found: [line('2025-01-01', text)] } as Partial<LeadLife>), marksOf({}));
    assert.ok(next?.kind === 'answer' && next.lines[0].text === text, question);
  }
});

test('the same question in other words: the music I like, my personality, what stayed the same, everything about someone', async () => {
  const ask = irene();
  assert.equal(await ask('What music do I like?'), 'Fleetwood Mac is who I listened to most.');
  assert.equal(await ask('What music did I like in 2023?'), 'In 2023 I listened most to Fleetwood Mac.');
  for (const question of ['Какую музыку я люблю?', 'Что я слушаю больше всего?', 'Кого я слушаю чаще всего?', 'Кто мой любимый исполнитель?']) assert.equal(await ask(question), 'Больше всего в моей музыке Fleetwood Mac.', question);
  assert.equal(await ask("What's my personality like?"), await ask('Who am I?'));
  assert.equal(await ask('What stayed the same?'), await ask('How have I changed?'));
  assert.match(await ask('What should I remember about 2026?'), /^In 2026 I lived in Berlin and went to Kraków in May\./u);
  for (const question of ['Tell me everything about Mom', 'What do I know about Mom?', 'Who is Mom?']) assert.equal(await ask(question), 'Mom and I have written 880 messages here since January 2019, the last on Nov 29, 2026. Mom’s birthday is on May 9.', question);
  // "everything about 2021" is a time and "about Lisbon" a place, nobody's name
  assert.match(await ask('Tell me everything about 2021'), /2021/u);
  assert.match(await ask('Tell me about Lisbon'), /Lisbon/u);
});

test('our chat in a sentence: since when, the last one, the fullest year, less of it for someone who has died', () => {
  const months = new Map([['2021-03', 40], ['2022-03', 30], ['2023-03', 90]].map(([month, n]) => [month as string, { talk: [['Mira Vale', n as number]] }])) as unknown as Parameters<typeof ourChat>[1];
  const mira = { name: 'Mira Vale', first: '2021-03-04', last: '2023-03-20', messages: 160 };
  const tell = (more: Partial<Parameters<typeof ourChat>[2]> = {}) => ourChat(mira, months, { russian: false, gone: false, who: 'Mira', mine: {}, ...more });
  assert.equal(tell(), 'Mira and I have written 160 messages here since March 2021, the last on Mar 20, 2023. The most were in 2023.');
  assert.equal(tell({ gone: true, who: undefined }), 'We wrote 160 messages here, the first in March 2021. The most were in 2023.');
  assert.equal(tell({ mine: { 'care:2023': 'yes' } }), 'Mira and I have written 160 messages here since March 2021, the last on Mar 20, 2023.');
  assert.equal(tell({ russian: true, who: 'Mom' }), 'Мы с мамой написали друг другу 160 сообщений с марта 2021, последнее 20 марта 2023. Больше всего в 2023 году.');
  assert.equal(tell({ russian: true, gone: true, who: 'Grandpa' }), 'Мы с дедушкой написали друг другу 160 сообщений, первое в марте 2021. Больше всего в 2023 году.');
  assert.equal(ourChat({ ...mira, messages: 3 }, months, { russian: false, gone: false, mine: {} }), '');
});
