// One year beside another (core/changed.ts): which two a question means, and what is said to have changed. All made up.

import { say, small } from './small.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { whatChanged, yearsBeside } from '../src/core/changed.ts';
import type { LeadLife, Reply } from '../src/core/lead.ts';
import { buildLife, type MonthView } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { marksOf } from '../src/core/mywords.ts';
import { chatStarts } from '../src/core/newer.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { files, photos } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const said = (reply: Reply | null) => (reply?.kind === 'answer' ? reply.say : reply?.kind === 'unknown' ? reply.why : String(reply?.kind));

function irene(today: string, mine: Mine = {}) {
  const life = buildLife(photos, [], [], towns, files);
  const at = lifeToAsk({ life, files, notes: [], mine, today, name: 'Irene Brooks', records: records(files, life, []), pairs: pairs(files) });
  return async (question: string) => said((await firstAnswer(question, at)).reply);
}

test('which two years a question puts side by side', () => {
  const years = (question: string, today = '2026-06-03') => { const found = yearsBeside(question, today); return found && `${found.a} ${found.b}${found.begun ? ' begun' : ''}`; };
  for (const [question, answer] of [
    ['What changed this year?', '2025 2026'], ['What’s different this year?', '2025 2026'], ['How has my life changed?', '2025 2026'], ['How did this year change me?', '2025 2026'],
    ['What changed last year?', '2024 2025'], ['What changed in 2021?', '2020 2021'], ['What has changed since 2021?', '2021 2026'], ['How have I changed since last year?', '2025 2026'],
    ['What changed over the past year?', '2025 2026'], ['What changed between 2019 and 2023?', '2019 2023'], ['Compare 2025 and 2024', '2024 2025'], ['How was this year different from last year?', '2025 2026'],
    ['What is new this year?', '2025 2026'], ['Что изменилось в этом году?', '2025 2026'], ['Что у меня изменилось в 2025 году?', '2024 2025'], ['Чем этот год отличается от прошлого?', '2025 2026'],
    ['Как я изменилась с 2019 года?', '2019 2026'], ['Сравни 2025 год с 2024', '2024 2025'], ['Что изменилось за год?', '2025 2026'],
  ]) assert.equal(years(question), answer, question);
  // a few weeks of a year aren't a year
  assert.equal(years('What changed this year?', '2027-01-10'), '2025 2026 begun');
  assert.equal(years('What has changed since 2021?', '2027-02-10'), '2021 2026 begun');
  for (const other of ['What changed at work?', 'What changed my mind?', 'What changed between Anna and me?', 'What’s new?', 'What’s new with Anna?', 'What changed last month?', 'What will change in 2027?', 'What changed in 2030?', 'Did my sleep change this year?',
    'What was my 2025 like?', 'Что нового у Анны?', 'Как изменился мой сон в этом году?']) assert.equal(years(other), null, other);
});

test('a year beside another is told by what was different, and what stayed is said too', async () => {
  const june = irene('2026-06-03');
  assert.equal(await june('What changed this year?'), 'From January to May I went to Kraków in 2026, and to Tokyo and Kyoto in 2025. About the same: my steps (6,588 a day), my sleep (7 h 20 min a night) and my moods.');
  assert.equal(await june('Compare 2024 and 2025'), 'In October 2025 I started a pottery class. I went to Tokyo and Kyoto in 2025, and on no trip in 2024. About the same: my steps (6,699 a day), my sleep (7 h 18 min a night) and my moods.');
  assert.equal(await june('Что изменилось в этом году?'), 'Поездки с января по май: в 2026 году Краков, в 2025 году Токио и Киото. Примерно так же: шаги (6 588 в день), сон (7 ч 20 мин за ночь), настроение.');
  const eve = irene('2026-12-24');
  // Leo isn't in it: her phone's messages begin in March 2021, so that year isn't whole there
  assert.equal(await eve('What has changed since 2021?'), 'In April 2022 I moved in with Leo, in March 2024 I adopted Pixel the cat, and in June 2024 I started as Senior Designer at Lumen Studio. Compared with 2021, by the end of November Daniel and I wrote no messages instead of 48. I went to Kraków in 2026, and to Lisbon and Sintra in 2021.');
  // nobody who has died is brought up, and no month I handle with care
  assert.doesNotMatch(await irene('2026-12-24', { 'person:Leo Hart:gone': 'August 2026' })('What has changed since 2021?'), /Leo/u);
  assert.doesNotMatch(await irene('2026-12-24', { 'care:2026-05': 'yes' })('What changed this year?'), /Kraków/u);
  // what I achieved is for me to say: the year is told like any other
  assert.equal(await eve('What did I achieve this year?'), await eve('What did I do this year?'));
  assert.equal(await eve('Чего я добилась в этом году?'), await eve('Что я делала в этом году?'));
});

/** Two years of made-up months: `day` gives the steps of a day, `talk` the messages of a month. */
function two(steps: (year: number, month: number, day: number) => number, talk: (year: number, month: number) => [string, number][] = () => [], more: Partial<LeadLife> = {}): LeadLife {
  const pad = (n: number) => String(n).padStart(2, '0');
  const months = new Map<string, MonthView>();
  for (const year of [2025, 2026]) for (let m = 1; m <= 12; m++) {
    const days = Array.from({ length: 28 }, (_, i): [string, number] => [`${year}-${pad(m)}-${pad(i + 1)}`, steps(year, m, i + 1)]);
    months.set(`${year}-${pad(m)}`, { month: `${year}-${pad(m)}`, photos: 0, places: [], visited: [], trips: [], moods: [], sleep: new Map(), steps: new Map(days.filter(([, n]) => n)), talk: talk(year, m) } as unknown as MonthView);
  }
  const names = [...new Set([...months.values()].flatMap((month) => month.talk.map(([name]) => name)))];
  return { found: [], pairs: [], mine: {}, today: '2026-12-24', months, homes: new Map(), people: names.map((name) => ({ name, group: false, first: '2025-01-01', last: '2026-12-20', messages: 1 })), ...more };
}
const asks = (life: LeadLife, question = 'What changed this year?') => said(whatChanged(question, life, marksOf(life.mine)));

test('a difference counts when the months agree about it, not when one month does', () => {
  const wave = (day: number) => ((day * 37) % 11) * 100;
  assert.equal(asks(two((year, _, day) => (year === 2025 ? 6000 : 7500) + wave(day))), 'Compared with 2025, I walked 7,995 steps a day instead of 6,496.');
  // one month of long walks is no other year
  assert.match(asks(two((year, m, day) => (year === 2026 && m === 7 ? 20000 : 6000) + wave(day))), /^Compared with 2025, not much changed that shows here\. About the same: my steps/u);
  assert.equal(asks(two((year, _, day) => (year === 2025 ? 6000 : 7500) + wave(day)), 'Что изменилось в этом году?'), 'По сравнению с 2025 годом: 7 995 шагов в день вместо 6 496.');
  // steps of one year only can't be held against anything
  assert.equal(asks(two((year) => (year === 2026 ? 7000 : 0))), 'undefined');
});

test('a chat is held against the year before only when both years of it are here', () => {
  const talk = (year: number): [string, number][] => [['Mira Voss', year === 2026 ? 30 : 5], ['Ben Adler', year === 2026 ? 2 : 20]];
  const none = () => 0;
  assert.equal(asks(two(none, talk)), 'Compared with 2025, Mira and I wrote 360 messages instead of 60, Ben and I 24 instead of 240.');
  // Mira's chat starts here in January 2026: before it I may just have no copy
  assert.equal(asks(two(none, talk, { chatsFrom: (name) => (name === 'Mira Voss' ? '2026-01-07' : '') })), 'Compared with 2025, Ben and I wrote 24 messages instead of 240.');
  // my copy of the chat with Ben ends in March 2026: that is no silence
  assert.equal(asks(two(none, talk, { ends: new Map([['Ben Adler', '2026-03-10'], ['Mira Voss', '2026-12-20']]) })), 'Compared with 2025, Mira and I wrote 360 messages instead of 60.');
  // both copies end in the first days of October: only the months before it are held against the same months of 2025
  assert.equal(asks(two(none, talk, { ends: new Map([['Ben Adler', '2026-10-04'], ['Mira Voss', '2026-10-04']]) })), 'Compared with 2025, by the end of September Mira and I wrote 270 messages instead of 45, Ben and I 18 instead of 180.');
  assert.equal(asks(two(none, talk), 'Что изменилось в этом году?'), 'По сравнению с 2025 годом, в переписке: Mira 360 сообщений вместо 60, Ben 24 сообщения вместо 240.');
});

test('from which day on a chat is here', () => {
  const card = (first: string, people: [string, number][]) => ({ first, last: '2026-12-20', months: new Map(), people: new Map(people.map(([name, n]): [string, [string, number]] => [name, ['2026-12-20', n]])) });
  const starts = chatStarts({ held: new Map([
    ['text messages', card('2026-01-07', [['Mira Voss', 400], ['Ben Adler', 10]])],
    ['Telegram chats', card('2019-03-01', [['Mira Voss', 300], ['Ben Adler', 900]])],
    ['WhatsApp chats', card('2024-05-01', [['Cleo Marsh', 50], ['Dana Frost', 40000]])],
  ]) } as unknown as Parameters<typeof chatStarts>[0], [{ name: 'Dana Frost', first: '2026-03-02' }, { name: 'Cleo Marsh', first: '2025-06-01' }]);
  // a WhatsApp chat comes from its own beginning, but no more than its last 40,000 messages
  assert.deepEqual(['Mira Voss', 'Ben Adler', 'Cleo Marsh', 'Dana Frost', 'nobody'].map(starts), ['2026-01-07', '2019-03-01', '', '2026-03-02', '']);
});

test('a year begins with what began in it, and never with what is over, hard or kept out', async () => {
  const of = async (notes: [string, string][], mine = {}) => say(await small({ notes: [...notes, ['2023-05-05', 'New curtains'], ['2024-05-05', 'New lamp']], mine, today: '2026-12-24', talk: ['2023', '2024'].flatMap((year) => ['01', '02', '03', '04', '05', '06'].map((m): [string, string, number] => [`${year}-${m}`, 'Mira Voss', year === '2024' ? 30 : 5])) })('What changed in 2024?'));
  assert.match(await of([['2024-02-10', 'Adopted Rex the dog'], ['2024-04-01', 'Met Ben']]), /^In February 2024 I adopted Rex the dog, and in April I met Ben\./u);
  assert.doesNotMatch(await of([['2024-02-10', 'Adopted Rex the dog'], ['2026-01-05', 'Rex died']]), /Rex/u);
  assert.doesNotMatch(await of([['2024-02-10', 'Started chemo'], ['2024-03-03', 'Moved in with Ben'], ['2025-03-03', 'Ben and I broke up']]), /chemo|Ben/u);
});
