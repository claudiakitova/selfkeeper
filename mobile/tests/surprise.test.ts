// The months my digital self didn't see coming (src/core/surprise.ts): many more photos, messages or steps than in any of
// the twelve months before, never fewer, never a time that may have been a hard one, and the question that asks for them.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { guessingDay, lookAhead } from '../src/core/ahead.ts';
import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { futureQuestions, withAhead } from '../src/core/future.ts';
import type { Reply } from '../src/core/lead.ts';
import { buildLife, type Life } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import type { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { asksSurprise, hardMonth, holdUp, lately, muchWords, surprises, told, underIt } from '../src/core/surprise.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const irene = buildLife(photos, [], [], towns, files);
const from = guessingDay('2026-12-24', true, irene.people);

const monthNo = (i: number) => `${2024 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
type Said = { photos?: number; talk?: [string, number][]; notes?: string[]; calendar?: string[] };
/** An invented life from January 2024: 20 photos and 100 messages a month, and what the months given say instead. */
function lived(n: number, not: Record<string, Said> = {}) {
  const months = new Map<string, unknown>();
  const sent = new Map<string, number>();
  for (let i = 0; i < n; i += 1) {
    const month = monthNo(i);
    const { photos: taken = 20, talk = [['Ann Lee', 60], ['Ben Fox', 40]], notes = [], calendar = [] } = not[month] ?? {};
    months.set(month, {
      month, photos: taken, photoIds: ['a'], talk, stories: [], posts: [], comments: [], asked: [],
      notes: notes.map((title) => ({ id: title, date: month, title, note: '' })), calendar: calendar.map((text) => [month, text]),
    });
    sent.set(month, talk.reduce((all, [, k]) => all + k, 0));
  }
  const people = ['Ann Lee', 'Ben Fox', 'Climbing group'].map((name) => ({ name, first: '2024-01-01', last: `${monthNo(n - 1)}-28`, messages: 999, mine: 500, busiest: '', group: name.endsWith('group') }));
  return { life: { months, people, trips: [] } as unknown as Life, files: { sent, steps: new Map(), replies: [], moods: [] } as unknown as FileLife };
}
const seen = ({ life, files: f }: ReturnType<typeof lived>, mine: Mine = {}, today = '2026-01-05') => surprises(life, f, mine, today);

test("Irene's months, each with where she was", () => {
  const all = surprises(irene, files, {}, from);
  assert.deepEqual(all.map(({ month }) => month), ['2021-08', '2025-04', '2026-05', '2023-05']);
  assert.equal(told(all[1], irene.people), "I took 27 photos, and it's usually 2. I walked 9,515 steps a day, and it's usually 6,553. I was in Tokyo and Kyoto.");
  // on My year ahead: only the last twelve months
  const [may, ...rest] = lately(irene, files, {}, from);
  assert.equal(rest.length, 0);
  assert.equal(`${muchWords(may.much[0])}. ${underIt(may, irene.people)}`, "21 photos. It's usually 2. I was in Kraków.");
});

test('a service that only begins here is no surprise', () => {
  const much: [string, number][] = [['Ann Lee', 60], ['Ben Fox', 440]];
  const mine = lived(24, { '2025-11': { talk: much }, '2025-12': { talk: [['Ann Lee', 60], ['Ben Fox', 40]] } });
  assert.deepEqual(seen(mine).map(({ month }) => month), ['2025-11']);
  // my phone's own messages, brought in from November on, are nearly all of it
  const every = (n: number) => new Map(Array.from({ length: 24 }, (_, i): [string, number] => [monthNo(i), n]));
  const card = (first: string, months: Map<string, number>) => ({ first, last: '2025-12-28', months, people: new Map() });
  const held = new Map([['Telegram chats', card('2024-01-01', every(200))], ['text messages', card('2025-11-01', new Map([['2025-11', 800]]))]]);
  assert.deepEqual(seen({ ...mine, files: { ...mine.files, held } as FileLife }), []);
  // here for years, they count
  held.set('text messages', card('2024-01-05', new Map([['2024-01', 20], ['2025-11', 800]])));
  assert.deepEqual(seen({ ...mine, files: { ...mine.files, held } as FileLife }).map(({ month }) => month), ['2025-11']);
});

test('only more, never fewer, and never a little more', () => {
  assert.deepEqual(seen(lived(24)), []);
  assert.deepEqual(seen(lived(24, { '2025-06': { photos: 0 } })), []);
  assert.deepEqual(seen(lived(24, { '2025-06': { photos: 29 } })), []); // nine more
  const [june] = seen(lived(24, { '2025-06': { photos: 90 } }));
  assert.equal(june.month, '2025-06');
  assert.deepEqual(june.much, [{ what: 'photos', n: 90, usual: 20 }]);
  // it needs the whole year before it
  assert.deepEqual(seen(lived(24, { '2024-11': { photos: 90 } })), []);
  // and it has to be the most of them: the month after a larger one is no surprise
  assert.deepEqual(seen(lived(24, { '2025-06': { photos: 90 }, '2025-07': { photos: 80 } })).map(({ month }) => month), ['2025-06']);
});

test('messages are told with the one person they were with', () => {
  const [march] = seen(lived(24, { '2025-03': { talk: [['Ben Fox', 400], ['Ann Lee', 60]] } }));
  assert.equal(march.who, 'Ben Fox');
  assert.equal(told(march, lived(1).life.people), "I wrote 460 messages, and it's usually 100. Most of them were with Ben.");
  // nobody in particular, or a group: no name
  const [crowd] = seen(lived(24, { '2025-03': { talk: [['Climbing group', 500], ['Ann Lee', 60], ['Ben Fox', 40]] } }));
  assert.equal(crowd.who, null);
  // someone I marked gone, or asked to keep quiet: not a word about those messages
  const with_ = lived(24, { '2025-03': { talk: [['Ben Fox', 400], ['Ann Lee', 60]] } });
  assert.deepEqual(seen(with_, { [mineKey.personGone('Ben Fox')]: 'yes' }), []);
});

test('nothing from a time that may have been a hard one', () => {
  const many = { photos: 90 };
  assert.equal(seen(lived(24, { '2025-06': { ...many, notes: ['A week by the sea'] } }))[0].note, 'A week by the sea');
  assert.deepEqual(seen(lived(24, { '2025-06': { ...many, notes: ["Grandpa's funeral"] } })), []);
  assert.deepEqual(seen(lived(24, { '2025-06': { ...many, calendar: ['Hospital, visit Dad'] } })), []);
  assert.deepEqual(seen(lived(24, { '2025-06': many }), { [mineKey.care('2025-06')]: 'yes' }), []);
  assert.deepEqual(seen(lived(24, { '2025-06': many }), { [mineKey.care('2025')]: 'yes' }), []);
  // nor does Today bring up how such a month went
  const hard = (said: Said, mine: Mine = {}, moods: unknown[] = []) => { const { life, files: f } = lived(24, { '2025-06': said }); return hardMonth(life, { ...f, moods } as unknown as FileLife, mine, '2025-06'); };
  assert.deepEqual([hard({}), hard({ notes: ['A week by the sea'] }), hard({ notes: ["Grandpa's funeral"] }), hard({}, { [mineKey.care('2025-06')]: 'yes' })], [false, false, true, true]);
});

test('the questions that ask for them, and those that only sound like it', () => {
  const today = '2026-12-24';
  for (const question of ['What surprised you?', 'What surprises you about me?', 'Did anything surprise you?', 'What didn’t you see coming?', 'What did you not expect?', "What couldn't you predict?", 'What was my most unusual month?', 'When did my habits change?', 'Что тебя удивило?', 'Чего ты не ожидала?', 'Какой месяц был самым необычным?']) assert.equal(asksSurprise(question, today), '', question);
  for (const question of ['What surprised you about my 2025?', 'What was unusual in 2025?', 'What was unexpected last year?', 'Что тебя удивило в моём 2025?', 'Чего ты не ожидал в прошлом году?']) assert.equal(asksSurprise(question, today), '2025', question);
  for (const question of ['Surprise me', 'What surprised you about Leo?', 'Did I surprise my mom?', 'What was unusual about Lisbon?', 'Surprise party for Anna', 'What did Leo not expect?', 'Что удивило Лео?', 'My habits', 'What are my habits?']) assert.equal(asksSurprise(question, today), null, question);
});

test('the same asked as "wasn\'t like me", and about one month', () => {
  const today = '2026-12-24';
  const all = (time: string | null, ...questions: string[]) => questions.forEach((question) => assert.equal(asksSurprise(question, today), time, question));
  all('', 'What did my digital self not see coming?', "Which months weren't like me?", 'When was I not like myself?', 'Which month was not like me?', 'Which month was not typical for me?', 'Какие месяцы были не похожи на меня?', 'Когда я была не похожа на себя?');
  // the latest May that is over, and December is a year ago while this one goes on
  all('2026-05', 'Was May like me?', 'Was my May unusual?', 'What surprised you in May?', 'Был ли май похож на меня?', 'Что тебя удивило в мае?');
  all('2025-05', 'Was May 2025 like me?', 'What surprised you in May 2025?', 'What was unexpected last year in May?');
  all('2025-12', 'Was December like me?');
  all('2026-11', 'Was last month like me?', 'What surprised you last month?', 'Был ли прошлый месяц похож на меня?');
  all(null, 'Was Leo like me?', 'Is Anna like me?', 'Was Berlin like me?', "Who doesn't like me?", 'People like me', 'Was May or June like me?', 'Will May be like me?', 'Was May nice to me?', 'Кто похож на меня?');
});

test('one month is held against the year before it, and a hard one is left to the search', () => {
  const held = (said: Record<string, Said>, month: string, mine: Mine = {}) => { const { life, files: f } = lived(24, said); return holdUp(life, f, mine, '2026-01-05', month); };
  const june = held({ '2025-06': { photos: 90 } }, '2025-06');
  assert.ok(june && typeof june === 'object' && june.much[0].n === 90);
  assert.equal(held({}, '2025-06'), 'usual');
  assert.equal(held({ '2025-06': { photos: 2 } }, '2025-06'), 'usual'); // far fewer: not a word about it
  assert.equal(held({}, '2024-06'), 'unknown'); // no whole year before it
  assert.equal(held({ '2025-06': { photos: 90, notes: ["Grandpa's funeral"] } }, '2025-06'), null);
  assert.equal(held({ '2025-06': { photos: 90 } }, '2025-06', { [mineKey.care('2025-06')]: 'yes' }), null);
});

test('it is offered when there is such a month, first of all with photos alone', async () => {
  const unseen = "What didn't you see coming?";
  const { life } = lived(24, { '2025-06': { photos: 90 } });
  const alone = { ...life, people: [], months: new Map([...life.months].map(([month, view]) => [month, { ...view, talk: [] }])) } as unknown as Life;
  const none = { sent: new Map(), steps: new Map(), replies: [], moods: [], said: [], me: [] } as unknown as FileLife;
  const ahead = lookAhead(alone, none, {}, '2026-01-05');
  assert.equal(ahead.from, null);
  assert.equal(futureQuestions(ahead, false, surprises(alone, none, {}, '2026-01-05').length > 0)[0], unseen);
  // and when there is nothing else to say yet
  assert.deepEqual(withAhead(['a', 'b', 'c'], { ...ahead, guesses: [], stay: null }, 5, true), ['a', 'b', unseen]);
  assert.deepEqual(withAhead(['a', 'b', 'c'], { ...ahead, guesses: [], stay: null }, 5, false), ['a', 'b', 'c']);
  // with chats it is one of the questions, and never without such a month
  const mine = lookAhead(irene, files, {}, from);
  assert.ok(futureQuestions(mine, false, true).indexOf(unseen) > 0);
  assert.ok(!futureQuestions(mine).includes(unseen));
  const at = lifeToAsk({ life: irene, files, notes: [], mine: {}, today: '2026-12-24', name: 'Irene Brooks', records: records(files, irene, []), pairs: pairs(files), guessFrom: from });
  for (const question of [...futureQuestions(mine, false, true), ...futureQuestions(mine, true, true)]) assert.equal((await firstAnswer(question, at)).reply.kind, 'answer', question);
});

test('Ask tells the month and opens it', async () => {
  const at = lifeToAsk({ life: irene, files, notes: [], mine: {}, today: '2026-12-24', name: 'Irene Brooks', records: records(files, irene, []), pairs: pairs(files), guessFrom: from });
  const asked = async (question: string): Promise<Reply> => (await firstAnswer(question, at)).reply;
  const year = await asked('What surprised you about my 2026?');
  assert.ok(year.kind === 'answer' && year.see === '2026-05' && year.apart);
  assert.equal(year.kind === 'answer' && year.say, "My digital self didn't see May 2026 coming. I took 21 photos, and it's usually 2. I was in Kraków.");
  const ever = await asked('What was my most unusual month?');
  assert.ok(ever.kind === 'answer' && ever.see === '2021-08' && /It didn't see April 2025 and May 2026 coming either\.$/.test(ever.say));
  const russian = await asked('Что тебя удивило в 2025 году?');
  assert.equal(russian.kind === 'answer' && russian.say, 'Моя цифровая копия не ждала такого: апрель 2025. 27 фото, а обычно 2. 9 515 шагов в день, а обычно 6 553. Места: Токио, Киото.');
  // one month: like me or not, and one from my first year here can't be told
  const may = await asked('Was May like me?');
  assert.ok(may.kind === 'answer' && may.see === '2026-05');
  assert.equal(may.kind === 'answer' && may.say, "May 2026 wasn't like me. I took 21 photos, and it's usually 2. I was in Kraków.");
  assert.equal(((one) => one.kind === 'answer' && one.say)(await asked('Был ли май 2026 похож на меня?')), 'Май 2026 не похож на месяцы до него. 21 фото, а обычно 2. Места: Краков.');
  assert.equal(((one) => one.kind === 'answer' && one.say)(await asked('Was June 2025 like me?')), "I didn't have many more photos, messages or steps in June 2025 than in the months before it.");
  const none = await asked('What surprised you in 2024?');
  assert.ok(none.kind === 'unknown' && /^No month of 2024 had many more photos/.test(none.why));
});
