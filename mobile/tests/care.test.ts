// A month I handle with care, and a talk that goes over its edge: Leo wrote on Jul 31, 2025, and I answered on Aug 1. With
// either month in care, the talk stays out everywhere that month stays out.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { answer, CARE_IS_IN, CARE_LEFT_OUT, NO_MARKS, records, type Marks } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { daysOf, touchesCare } from '../src/core/care.ts';
import { inCare } from '../src/core/chapters.ts';
import { careToAsk, carriedOpen, dayView, talkDays } from '../src/core/day.ts';
import { pairsFor } from '../src/core/drafting.ts';
import { allowed, goodThings } from '../src/core/good.ts';
import { holding, lead, wordsFrom } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { onThisDay } from '../src/core/moments.ts';
import { marksOf } from '../src/core/mywords.ts';
import { outOfCare, theirWords } from '../src/core/people.ts';
import { lastReplies } from '../src/core/person.ts';
import { Towns, type Trip } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { memories, newMemories, weekInOtherYears, yearLines } from '../src/core/thisday.ts';
import { tripPage } from '../src/core/trip.ts';
import { pairs } from '../src/core/twin.ts';
import { messagesToTry } from '../src/ui/ask/box.ts';

const towns = new Towns(gunzipSync(readFileSync(new URL('../assets/towns.tsv.gz', import.meta.url))).toString('utf8'));
const LEO = { name: 'Leo', group: false };
const files = new FileLife();
files.replies = [
  ['2025-08-01', 'Leo', 'I love you, my dear, so proud of you', 'love you too, see you at the lake soon', '2025-07-31'],
  ['2025-08-01', 'Leo', 'Are you proud of that boat?', 'very much, it floats at last', '2025-07-31'],
];
files.message('2025-07-31', 'Leo', false);
files.message('2025-08-01', 'Leo', true);
const life = buildLife([], [], [], towns, files);
const has = (shown: unknown) => /proud of|love you too|floats/.test(JSON.stringify(shown));

/** Every place that brings the talk up by itself, and whether it does, with these marks. */
async function shown(mine: Mine): Promise<Record<string, boolean>> {
  const marks: Marks = Object.keys(mine).length ? marksOf(mine) : NO_MARKS;
  const found = records(files, life);
  const all = pairs(files);
  const out: Record<string, boolean> = {};
  const ask = async (question: string, today: string) => {
    const said = await answer(found, question, undefined, Infinity, 30, today, marks);
    const own = { found, mine, today, people: life.people, pairs: all };
    return has(lead(said, question, own, marks)) || (said.kind === 'found' && has([said.summary, said.top, said.records]));
  };
  for (const today of ['2026-07-31', '2026-08-01']) {
    out[`on this day, asked on ${today}`] = await ask('What did I do on this day?', today);
    out[`on this day in Russian, asked on ${today}`] = await ask('Что было в этот день?', today);
    out[`Today on ${today}`] = has([memories(life, today, () => undefined, files.replies, mine), onThisDay(life, today, files.replies, mine), yearLines(life, today, () => undefined, files.replies, mine)]);
  }
  out['the week in other years'] = weekInOtherYears(life, '2026-08-03', () => undefined, files.replies, mine).length > 0;
  out['am I loved'] = await ask('am I loved', '2026-12-22');
  out['a hard day'] = has(holding({ found, mine, today: '2026-12-22', people: life.people, pairs: all }, marks));
  out['something good'] = goodThings({ life, replies: files.replies, photos: new Map(), moods: new Map() }).some((one) => one.kind === 'words' && allowed(one, mine));
  out['their words on their page'] = outOfCare(theirWords(all, LEO), mine).length > 0;
  out['my last replies'] = lastReplies(all, LEO, mine).length > 0;
  out['what came in'] = newMemories(life, { replies: files.replies, posts: [] }, '2026-12-22', mine).length > 0;
  out['a draft'] = pairsFor(all, 'Anna', marks).length > 0;
  out['messages to try'] = messagesToTry(all, marks).length > 0;
  const trip = { start: '2025-08-01', end: '2025-08-03', days: 3, places: ['Porto'], countries: ['Portugal'], visits: [], photos: 0, note: '' } as unknown as Trip;
  out['a trip that starts that day'] = tripPage({ ...life, trips: [trip] }, files, trip.start, () => undefined, undefined, (day) => inCare(mine, day))!.replies.length > 0;
  return out;
}

test('a talk with one of its two days in a time in care stays out everywhere', async () => {
  const open = await shown({});
  assert.deepEqual(Object.entries(open).filter(([, there]) => !there), [], 'without a mark it is in all of these');
  for (const time of ['2025-07', '2025-08', '2025']) {
    assert.deepEqual(Object.entries(await shown({ [mineKey.care(time)]: 'yes' })).filter(([, there]) => there), [], time);
  }
  assert.deepEqual(await shown({ [mineKey.care('2025-06')]: 'yes' }), open, 'another month changes nothing');
});

test('asking by name is asking, and naming both months too', async () => {
  const marks = marksOf({ [mineKey.care('2025-07')]: 'yes' });
  assert.equal(wordsFrom(pairs(files), 'Leo').length > 0, true);
  const said = await answer(records(files, life), 'the lake in July 2025', undefined, Infinity, 30, '2026-12-22', marks);
  assert.ok(said.kind === 'found' && has(said.records));
});

test('asked about by name, someone answers from other months, or it is said that there is only that time', async () => {
  const SAY = {
    en: { who: 'Leo', love: 'I love you, my dear, I am so proud of you', spring: 'Spring hello from the garden', back: 'love you too', month: 'in July 2025', asks: ['Leo', 'tell me about Leo', 'what did Leo write to me', 'who is Leo'], care: /handle with care\. It is in My story/ },
    ru: { who: 'Лео', love: 'Я тебя люблю, родной, и очень горжусь тобой', spring: 'Весенний привет из сада', back: 'и я тебя', month: 'в июле 2025', asks: ['Лео', 'расскажи про Лео', 'что писал Лео', 'кто такой Лео'], care: /отношусь бережно\. Они в «Моей истории»/ },
  };
  const mine = { [mineKey.care('2025-07')]: 'yes' };
  const marks = marksOf(mine);
  for (const { who, love, spring, back, month, asks, care } of Object.values(SAY)) {
    const said = async (question: string, ...replies: FileLife['replies']) => {
      const one = new FileLife();
      one.replies = replies;
      for (const [day] of replies) for (const me of [false, true]) one.message(day, who, me);
      const built = buildLife([], [], [], towns, one);
      const found = records(one, built);
      const a = await answer(found, question, undefined, Infinity, 30, '2026-12-22', marks);
      return JSON.stringify([lead(a, question, { found, mine, today: '2026-12-22', people: built.people, pairs: pairs(one) }, marks), a]);
    };
    const [garden, july]: FileLife['replies'] = [['2025-05-10', who, spring, 'ok'], ['2025-08-01', who, love, back, '2025-07-31']];
    for (const question of asks) {
      const both = await said(question, garden, july);
      assert.ok(both.includes(spring) && !both.includes(love) && !both.includes(back) && !care.test(both), `${question}: ${both}`);
      const only = await said(question, july);
      assert.ok(!only.includes(love) && !only.includes(back) && care.test(only), `${question}: ${only}`);
    }
    const asked = `${asks[2]} ${month}`;
    assert.ok((await said(asked, garden, july)).includes(love), asked);
  }
});

test('the day page of the other day asks first, and a step between the two asks once', () => {
  const [july, august] = ['2025-07-31', '2025-08-01'];
  const talks = (day: string) => dayView(life, files, day, '2026-12-22', () => undefined).replies.flatMap((reply) => reply.days);
  for (const day of [july, august]) assert.deepEqual([...new Set(talks(day))].sort(), [...talkDays(files, day)].sort());
  for (const [time, opened] of [['2025-07', ['2025-07']], ['2025-08', ['2025-08']]] as const) {
    const mine = { [mineKey.care(time)]: 'yes' };
    for (const day of [july, august]) {
      assert.equal(careToAsk(mine, day, [], talks(day)), time, `${day}, ${time} in care`);
      assert.equal(careToAsk(mine, day, opened, talks(day)), null, 'opened');
    }
    for (const [from, to] of [[july, august], [august, july]]) assert.equal(carriedOpen(mine, from, to, opened, { from: talks(from), to: talks(to) }), time);
  }
  assert.equal(careToAsk({ [mineKey.care('2025-07')]: 'yes' }, '2025-08-02', [], talks('2025-08-02')), null, 'a day without such a talk is just a day');
});

test('when it is not known on which day they wrote, it can be the day before', () => {
  const cared = (day: string) => day.startsWith('2025-07');
  assert.deepEqual(daysOf({ day: '2025-08-01', wrote: null }), ['2025-08-01', '2025-07-31']);
  assert.ok(touchesCare(cared, { day: '2025-08-01', wrote: null }) && touchesCare(cared, { day: '2025-08-01', answered: true }));
  assert.ok(!touchesCare(cared, { day: '2025-08-02', wrote: null }) && !touchesCare(cared, { day: '2025-08-01' }));
});

test('my worst month skips the months I handle with care and says so, unless I name that time', async () => {
  const { photos, files: hers } = sampleFromJson(JSON.parse(readFileSync(new URL('./fixtures/irene-2025.json', import.meta.url), 'utf8')));
  const irene = buildLife(photos, [], [], towns, hers);
  const [found, talks] = [records(hers, irene), pairs(hers)];
  const said = async (question: string, ...times: string[]) => {
    const mine: Mine = Object.fromEntries(times.map((time) => [mineKey.care(time), 'yes']));
    const { reply } = await firstAnswer(question, lifeToAsk({ life: irene, files: hers, notes: [], mine, today: '2025-12-20', name: 'Irene Brooks', records: found, pairs: talks }));
    return reply.kind === 'answer' ? reply.say : reply.kind === 'unknown' ? reply.why : reply.kind;
  };
  assert.equal(await said('What was my worst month?'), 'My lowest month was Dec 2023. Next come Jan 2025 and Nov 2023.');
  assert.equal(await said('What was my worst month?', '2023-12'), 'Apart from the times I handle with care, my lowest month was January 2025.');
  for (const question of ['What was my worst month?', 'What were my worst months?', 'When was I happiest?', 'When did I feel worst?', 'when was i saddest?', 'was I happy in 2023?', 'What was my worst day?']) {
    assert.ok(/2023/.test(await said(question)) || /worst day/.test(question), question);
    const with_ = await said(question, '2023-12');
    assert.ok(!/Dec(?:ember)? (?:\d+, )?2023/.test(with_) && with_.startsWith(`${CARE_LEFT_OUT.en}${question === 'What was my worst day?' ? 'I ' : 'my '}`), `${question}: ${with_}`);
  }
  assert.equal(await said('Какой месяц был самым тяжёлым?', '2023-12'), 'Если не считать времени, к которому я отношусь бережно, самым тяжёлым месяцем был январь 2025 года.');
  assert.match(await said('Какой день был самым тяжёлым?', '2023-12'), /^Если не считать времени, к которому я отношусь бережно, дней с настроением «ужасно»: \d+, последний из них /u);
  // the hardest time of my life is asked with the same care
  for (const question of ['What was the hardest time of my life?', 'When was the worst time of my life?', 'What has been the darkest period of my life?', 'What was my lowest point?']) for (const care of [[], ['2023-12']])
    assert.equal(await said(question, ...care), await said('What was my worst month?', ...care), question);
  for (const question of ['Когда мне было хуже всего?', 'Когда мне было тяжелее всего?', 'Какое время было самым тяжёлым?', 'Какой период в моей жизни был самым трудным?', 'Самое тяжёлое время в моей жизни']) for (const care of [[], ['2023-12']])
    assert.equal(await said(question, ...care), await said('Какой месяц был самым тяжёлым?', ...care), question);
  assert.equal(await said('What was the best time of my life?'), await said('What was my best month?'));
  assert.equal(await said('Какое время было самым счастливым?'), await said('Какой месяц был самым счастливым?'));
  // the worst part of a trip or a job is no question about my moods
  for (const question of ['What was the worst part of the trip?', 'What was the hardest part of my job?', 'What was the best time to call Mom?', 'Какое время было самым удобным?']) assert.doesNotMatch(await said(question), /lowest month|best month|тяжёлый месяц|лучший месяц/iu, question);
  assert.ok(!/2023/.test(await said('What was my hardest year?', '2023')));
  // nothing is said when nothing was left out, and a time I name is one I ask for
  assert.equal(await said('What was my worst month?', '2024-08'), 'My lowest month was Dec 2023. Next come Jan 2025 and Nov 2023.');
  assert.match(await said('What was my worst month in 2023?', '2023'), /^My lowest month was Dec 2023\. [^.]*\.$/);
  // and when every month of my diary is such a time
  for (const question of ['What was my worst month?', 'What was my worst day?']) assert.equal(await said(question, '2023', '2024', '2025'), CARE_IS_IN.en, question);
});
