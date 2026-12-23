// A month I handle with care, and a talk that goes over its edge: Leo wrote on Jul 31, 2025, and I answered on Aug 1. With
// either month in care, the talk stays out everywhere that month stays out.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { answer, NO_MARKS, records, type Marks } from '../src/core/ask.ts';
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
