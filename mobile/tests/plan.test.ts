// Planning with what is here already (core/plan.ts) and what goes with my sleep, my steps and my good days (core/helps.ts).
// All made up.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { addDays } from '../src/core/dates.ts';
import { goesWith } from '../src/core/helps.ts';
import type { LeadLife, Reply } from '../src/core/lead.ts';
import { buildLife, type MonthView } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { marksOf } from '../src/core/mywords.ts';
import { Towns } from '../src/core/places.ts';
import { aboutPlans } from '../src/core/plan.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { files, photos } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const said = (reply: Reply | null) => (reply?.kind === 'answer' ? reply.say : reply?.kind === 'unknown' ? reply.why : String(reply?.kind));

function irene(today = '2026-12-24', mine: Mine = {}) {
  const life = buildLife(photos, [], [], towns, files);
  const at = lifeToAsk({ life, files, notes: [], mine, today, name: 'Irene Brooks', records: records(files, life, []), pairs: pairs(files) });
  const ask = async (question: string) => (await firstAnswer(question, at)).reply;
  return Object.assign(async (question: string) => said(await ask(question)), { ask, at });
}

/** A made-up life with only the lines given. */
const lines = (found: LeadLife['found'], more: Partial<LeadLife> = {}): LeadLife => ({ found, mine: {}, today: '2026-12-24', people: [], pairs: [], months: new Map(), ...more }) as unknown as LeadLife;
const plan = (question: string, life: LeadLife, who: string | null = null) => aboutPlans(question, life, marksOf(life.mine), () => who);

test('what to do at a time that is near: what is written down, how that day goes, or a good day from before', async () => {
  const ask = irene();
  assert.equal(await ask('What should I do this weekend?'), 'Nothing is written down for this weekend yet. A good weekend day from before, May 9, 2026: “Krakow with Grandpa”');
  const button = await ask.ask('What should I do this weekend?');
  assert.equal(button.kind === 'answer' && button.plan, '2026-12-26');
  assert.equal(await ask('What should I do on New Year’s Eve?'), "I haven't written anything down for New Year's Eve. In 3 of the last 5 years here I wrote with Leo that day, and in 3 with Mom.");
  assert.equal(await ask('What should I do this summer?'), "Nothing is written down for summer 2027 yet. Grandpa turns 94 on June 18. On July 2 it's five years since Lisbon and Cascais. In other summers I went to Lisbon and Cascais (2022) and Lisbon and Sintra (2021).");
  assert.match(await ask('What should I do on Friday?'), /^Nothing is written down for Dec 25, 2026 yet\. A good day from before, /u);
  assert.match(await ask('Чем заняться на выходных?'), /^На выходные пока ничего не записано\. Из хороших выходных, 9 мая 2026, мои слова: «Krakow with Grandpa»\.$/u);
  for (const same of ['Any ideas for the weekend?', 'Plan my weekend', 'What can we do this weekend?', 'What should I do with Anna this weekend?', 'Help me plan the weekend']) assert.match(await ask(same), /^Nothing is written down for this weekend yet\. A good weekend day/u, same);
  for (const now of ['I’m bored', 'i am so bored', 'Nothing to do', 'Give me an idea']) assert.match(await ask(now), /^Nothing is written down for today yet\. A good day from before/u, now);
  assert.match(await ask('Мне скучно'), /^На сегодня пока ничего не записано\./u);
  // a plan I wrote down is the answer
  const mine = { 'day:2026-12-26': 'Skating with Anna at noon' };
  const planned = await irene('2026-12-24', mine).ask('What should I do this weekend?');
  assert.equal(said(planned), 'This is what I wrote down for this weekend.');
  assert.deepEqual(planned.kind === 'answer' && planned.lines.map(({ text }) => text), ['Skating with Anna at noon']);
});

test('another good day each time I ask', () => {
  const found = [['2024-03-02', 'Pancakes and a long walk, such a perfect day'], ['2023-07-15', 'Best day by the lake'], ['2022-05-07', 'So happy today, the garden is blooming']].map(([day, text]) => ({ day, kind: 'diary', text }));
  const life = lines(found, { told: { from: 0, lines: new Set() } });
  const heard = [1, 2, 3].map(() => said(plan('What should I do this weekend?', life)));
  assert.equal(new Set(heard).size, 3, heard.join('\n'));
  assert.ok(new Set(heard).has(said(plan('What should I do this weekend?', life))), 'and then from the start');
});

test('where to go: the places I went back to and the ones I saw once, or the trips of that time of the year', async () => {
  const ask = irene();
  const all = 'I went back to Kraków (2019 and 2026) and Lisbon (2021 and 2022). Only once so far: Tokyo (2025) and Istanbul (2023). On Apr 15, 2025 I wrote: Two weeks in Japan, and I want to stay forever.';
  for (const question of ['Where should I go next?', 'Where should we travel next year?', 'Which country should I visit next?', 'Let’s plan a trip', 'Travel ideas', 'Where should I go on vacation?']) assert.equal(await ask(question), all, question);
  assert.equal(await ask('Where to go in May?'), 'In other Mays I went to Kraków (2026) and Istanbul (2023). On Apr 15, 2025 I wrote: Two weeks in Japan, and I want to stay forever.');
  assert.match(await ask('Куда мне поехать?'), /^Не один раз: Краков \(2019 и 2026\) и Лиссабон \(2021 и 2022\)\. Пока только раз: Токио \(2025\) и Стамбул \(2023\)\./u);
  assert.equal(await ask('When should I take a vacation?'), 'I set out most often in May (2 of my 6 trips). The others began in April, July, August and October. The last one was to Kraków, in May 2026.');
  assert.equal(await ask('Когда мне взять отпуск?'), 'Чаще всего мои поездки начинались в мае (2 из 6). Другие: апрель, июль, август и октябрь. Последняя: Краков, май 2026.');
  // a trip in a time I handle with care isn't told
  assert.doesNotMatch(await irene('2026-12-24', { 'care:2025-04': 'yes' })('Where should I go next?'), /Tokyo|Japan/u);
  assert.equal(said(plan('Where should I go next?', lines([]))), 'There are no trips here yet, so nothing in my past helps me choose.');
});

test('how a year can be better: what my good and my lowest months had, and what did me good', async () => {
  const ask = irene();
  const counted = 'Months I walked less were more often among my lowest months: 8 of 17, against 4 of 18 for months I walked more. On Apr 3, 2024 I wrote: Long day. Drew for an hour and felt better.';
  for (const question of ['How can I be happier?', 'How can I have a better year?', 'How do I make 2027 better?', 'What should I do differently next year?', 'What should I do more of?', 'What made me well?']) assert.equal(await ask(question), counted, question);
  // what my hard months had beside them isn't what makes me happy
  assert.match(await ask('What makes me happy?'), /among my best months.*Drew for an hour and felt better/u);
  const reply = await ask.ask('How can I be happier?');
  assert.equal(reply.kind === 'answer' && reply.open, 'well');
  const low = await ask.ask('What helps me when I’m sad?');
  assert.equal(low.kind === 'answer' && low.open, 'hard'); // the page for a hard day, not months side by side
  assert.equal(await ask('What should I do in 2027?'), `Nothing is written down for 2027 yet. ${counted}`);
  assert.match(await ask('Что мне помогает, когда грустно?'), /^Месяцы, когда шагов было меньше, чаще оказывались среди самых трудных: 8 из 17\. Для сравнения, месяцы, когда шагов было больше: 4 из 18\./u);
  // how it is now is answered as that
  for (const now of ['How do I stop being sad?', 'How can I cheer up?', 'Как перестать грустить?', 'Как успокоиться?']) assert.equal((await ask.ask(now)).kind, 'held', now);
});

test('what I want is told in my own words, for the year I ask about', async () => {
  const found = [
    { day: '2024-05-02', kind: 'diary', text: 'I want to learn to sail before I turn forty' },
    { day: '2025-12-30', kind: 'my note', text: 'New year. I want to read more and finish the kitchen in 2026.' },
    { day: '2026-11-20', kind: 'my note', text: 'My goals for 2027: run ten kilometers, call Dad every week' },
    { day: '2026-11-21', kind: 'diary', text: 'I want to sleep' },
    { day: '2026-11-22', kind: 'diary', text: 'I want to die of shame, that toast was terrible' },
  ];
  const life = lines(found);
  const told = plan('What are my goals?', life);
  assert.equal(said(told), 'This is what I wrote about what I want, the latest first.');
  assert.deepEqual(told?.kind === 'answer' && told.lines.map(({ day }) => day), ['2026-11-20', '2025-12-30', '2024-05-02']);
  assert.equal(said(plan('What are my goals for 2027?', life)), 'On Nov 20, 2026 I wrote: My goals for 2027: run ten kilometers, call Dad every week');
  assert.equal(said(plan('What are my New Year’s resolutions?', life)), 'On Nov 20, 2026 I wrote: My goals for 2027: run ten kilometers, call Dad every week');
  assert.equal(said(plan('What did I want to do this year?', life)), 'On Dec 30, 2025 I wrote: New year. I want to read more and finish the kitchen in 2026.');
  assert.equal(said(plan('What did I want in 2019?', life)), 'Nothing here from 2019 says what I wanted.');
  assert.equal(said(plan('What are my goals this year?', lines([], { today: '2027-02-10' }))), 'I haven’t written down what I want from 2027 yet.');
  const none = plan('What are my goals for 2027?', lines([]));
  assert.equal(said(none), 'I haven’t written down what I want from 2027 yet.');
  assert.equal(none?.kind === 'unknown' && none.plan, '2027-01-01');
  assert.equal(said(plan('Какие у меня цели на 2027 год?', lines([]))), 'Чего я хочу от 2027 года, пока не записано.');
  // nothing from a time in care, and nothing that names someone who has died
  assert.equal(said(plan('What are my goals?', lines(found.slice(0, 1), { mine: { 'care:2024-05': 'yes' } }))), 'I haven’t written down what I want yet.');
});

test('what to give someone: their own words, my notes about presents, their birthday', () => {
  const people = [{ name: 'Mira Vale', first: '2020-01', last: '2026-12-20', messages: 300, mine: 150, busiest: '2024-02', group: false }, { name: 'Tom Reed', first: '2020-01', last: '2026-12-20', messages: 90, mine: 40, busiest: '2024-02', group: false }];
  const found = [
    { day: '2026-10-02', kind: 'chat', text: 'Mira Vale: “My kettle broke again” Me: “oh no”' },
    { day: '2026-08-11', kind: 'chat', text: 'Mira Vale: “I love you” Me: “love you too”' },
    { day: '2026-06-01', kind: 'chat', text: 'Mira Vale: “I want to go home” Me: “soon”' },
    { day: '2025-02-09', kind: 'chat', text: 'Mira Vale: “I really want a film camera one day” Me: “noted!”' },
    { day: '2025-03-14', kind: 'my note', text: 'Bought Mira a blue scarf for her birthday' },
    { day: '2026-01-14', kind: 'chat', text: 'Tom Reed: “I love that new noodle place” Me: “me too”' },
  ];
  const life = lines(found, { people, birthday: (who: string) => (who === 'Mira Vale' ? '03-14' : null) } as Partial<LeadLife>);
  const gift = plan('What should I give Mira for her birthday?', life, 'Mira Vale');
  assert.equal(said(gift), 'Mira wrote this, and it may help. Mira’s birthday is on March 14.');
  assert.deepEqual(gift?.kind === 'answer' && gift.lines.map(({ day }) => day), ['2026-10-02', '2025-02-09', '2025-03-14']);
  assert.equal(gift?.kind === 'answer' && gift.plan, '2027-03-14');
  // for Christmas, that is the day, and not a birthday in March
  const christmas = plan('What should I get Mira for Christmas?', life, 'Mira Vale');
  assert.equal(said(christmas), 'Mira wrote this, and it may help.');
  assert.equal(christmas?.kind === 'answer' && christmas.plan, '2026-12-25');
  assert.equal(said(plan('What does Mira like?', life, 'Mira Vale')), 'Mira wrote this. Mira’s birthday is on March 14.');
  assert.equal(said(plan('Gift ideas for Tom', { ...life, found: found.slice(0, 4) } as LeadLife, 'Tom Reed')), 'Nothing Tom wrote here says what to give.');
  // never someone who has died or whom I keep out of Today
  for (const mark of ['gone', 'quiet']) assert.equal(plan('What should I give Mira?', { ...life, mine: { [`person:Mira Vale:${mark}`]: 'yes' } } as LeadLife, 'Mira Vale'), null, mark);
});

test('whom to see: the ones I write with most now, and one I haven’t written with for long', async () => {
  assert.equal(await irene()('Who should I see?'), 'Lately I write most with Anna and Leo. Daniel and I last wrote on Jun 25, 2024, after 181 messages.');
  assert.equal(await irene()('Who should I invite to my birthday?'), 'Lately I write most with Anna and Leo. Daniel and I last wrote on Jun 25, 2024, after 181 messages.');
  assert.equal(await irene('2026-12-24', { 'person:Daniel Ross:quiet': 'yes', 'person:Leo Hart:gone': 'August 2026' })('Who should I see?').then((say) => /Daniel|Leo/u.test(say)), false);
  assert.equal(await irene()('What should I read next?'), 'Nothing here knows a book I haven’t read. The last ones were The Housekeeper and the Professor (August 2026), Piranesi (January 2026) and Kitchen (April 2025).');
});

test('what isn’t planning is answered as before', () => {
  const life = irene().at;
  for (const question of ['What should I do?', 'What should I do with my life?', 'What should I do about Leo?', 'What to do in Lisbon?', 'Where should I live?', 'Should I move?', 'Where should I go for dinner?', 'Where should I eat?', 'What should I cook?', 'When should I go to Japan?', 'When did I go on vacation?',
    'What did I do this weekend?', 'What did I do today?', 'What will I do in 2027?', 'What did Anna want from me?', 'What did I want to say?', 'Who should I write to?', 'Who should I call?', 'How was my year?', 'How was my sleep in May?', 'What did I give Anna for her birthday?', 'What do I want to eat?',
    'Что мне делать?', 'Что мне делать с жизнью?', 'Что я делала на выходных?', 'Кому написать?', 'Где мне жить?', 'Что я буду делать на выходных?']) assert.equal(aboutPlans(question, life, marksOf({}), () => (/Anna/u.test(question) ? 'Anna Berg' : null)), null, question);
});

/** Made-up days from January 1, 2025: steps, minutes asleep (of the night before) and a mood for each. */
function days(n: number, of: (i: number) => { steps?: number; sleep?: number; mood?: string }, trips: [string, string][] = []): Partial<LeadLife> {
  const months = new Map<string, MonthView>();
  for (let i = 0; i < n; i++) {
    const day = addDays('2025-01-01', i);
    const key = day.slice(0, 7);
    if (!months.has(key)) months.set(key, { month: key, moods: [], sleep: new Map(), steps: new Map(), trips: trips.filter(([start]) => start.startsWith(key)).map(([start, end]) => ({ start, end, places: ['Lisbon'], days: 3 })), talk: [] } as unknown as MonthView);
    const month = months.get(key)!;
    const { steps, sleep, mood } = of(i);
    if (steps) month.steps.set(day, steps);
    if (sleep) month.sleep.set(day, sleep);
    if (mood) month.moods.push([day, mood]);
  }
  return { months };
}

test('what goes with my sleep, my steps and my good days', () => {
  // every other day I walk a lot, and sleep half an hour longer the night after it
  const walks = (i: number) => i % 2 === 0;
  const longer = lines([], days(300, (i) => ({ steps: (walks(i) ? 11000 : 4000) + (i % 7) * 10, sleep: (i && walks(i - 1) ? 460 : 430) + (i % 5) })));
  assert.equal(said(plan('What helps me sleep?', longer)), 'I slept 7 h 27 min a night on average. After days I walked more than usual I slept longer: 7 h 42 min, against 7 h 12 min.');
  assert.equal(said(plan('Как мне лучше спать?', longer)), 'В среднем мой сон длится 7 ч 27 мин. Когда шагов было больше обычного, сон длиннее: 7 ч 42 мин против 7 ч 12 мин.');
  // nothing to tell apart: said so, with what was looked at
  const same = lines([], days(300, (i) => ({ steps: 6000 + ((i * 37) % 900), sleep: 440 + ((i * 53) % 40) })));
  assert.equal(said(plan('How can I sleep better?', same)), 'I slept 7 h 39 min a night on average. Nothing here makes a clear difference: not days I walked more and not weekends.');
  // steps on trips
  const away: [string, string][] = [['2025-03-03', '2025-03-12'], ['2025-07-01', '2025-07-10']];
  const trips = lines([], days(300, (i) => { const day = addDays('2025-01-01', i); return { steps: (away.some(([start, end]) => day >= start && day <= end) ? 14000 : 6000) + (i % 9) * 50 }; }, away));
  assert.equal(said(plan('How can I walk more?', trips)), 'I walked 6,731 steps a day on average. On trips I walked more: 14,200 steps a day, against 6,198.');
  // good days: 8 of 10 after a long night, 4 of 10 after a short one
  const good = lines([], days(400, (i) => ({ sleep: i % 2 ? 480 : 400, mood: (i % 2 ? i % 10 !== 1 : i % 10 < 4) ? 'good' : 'bad' })));
  const goes = goesWith('mood', good);
  assert.deepEqual(goes?.clear, ['After nights I slept more than usual I felt good more often: 80% of those days, against 40% of the others.']);
  // a time in care isn't counted, and a few days say nothing
  const care = { ...longer, mine: Object.fromEntries(Array.from({ length: 10 }, (_, m) => [`care:2025-${String(m + 1).padStart(2, '0')}`, 'yes'])) } as LeadLife;
  assert.equal(goesWith('sleep', care), null);
  assert.equal(goesWith('sleep', lines([], days(40, () => ({ sleep: 440 })))), null);
});
