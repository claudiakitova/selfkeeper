// What the videos I watched on YouTube were called: kept from Google's copy, told only when a video is asked for.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { lifeFromJson, lifeToJson, readFiles, VIDEOS_KEPT } from '../src/core/readers.ts';
import { pairs } from '../src/core/twin.ts';
import { without } from '../src/core/without.ts';
import { lifeOf, say } from './small.ts';

const towns = new Towns('');
const video = (title: string, day: string, n: number, more = {}) => ({ header: 'YouTube', title, titleUrl: `https://www.youtube.com/watch?v=v${n}`, subtitles: [{ name: 'Bread with Vera' }], time: `${day}T10:00:00Z`, ...more });
const read = (files: Record<string, unknown>) => readFiles(Object.entries(files).map(([name, data]) => ({ name, read: () => new TextEncoder().encode(JSON.stringify(data)) })), [], towns);
const HISTORY = [
  video('Watched Sourdough for beginners', '2021-03-04', 1), video('Watched Sourdough for beginners', '2021-03-09', 2), video('Watched Why my sourdough is flat', '2023-05-01', 3), video('Watched https://www.youtube.com/watch?v=v4', '2023-05-02', 4),
  video('Watched Buy this oven', '2023-05-03', 5, { details: [{ name: 'From Google Ads' }] }), video('Watched How to tie a bowline', '2022-06-01', 6), video('Watched Funeral of a king, live', '2022-09-19', 7), video('Watched Which laptop is best', '2022-10-01', 8), video('Watched Как завязать морской узел', '2022-07-01', 9),
];

test('the names are kept, each once a month, in any language of the account, and without advertising', async () => {
  const life = await read({ 'Takeout/YouTube/history/watch-history.json': HISTORY });
  assert.deepEqual([...life.videos], [['2021-03', ['Sourdough for beginners']], ['2023-05', ['Why my sourdough is flat']], ['2022-06', ['How to tie a bowline']], ['2022-09', ['Funeral of a king, live']], ['2022-10', ['Which laptop is best']], ['2022-07', ['Как завязать морской узел']]]);
  assert.deepEqual([...lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(life)))).videos], [...life.videos]);
  const french = await read({ 'watch-history.json': ['Alps by train', 'Rye bread', 'Old maps', 'A quiet lake', 'Knots'].map((one, i) => video(`Vous avez regardé ${one}`, '2024-02-02', i)) });
  assert.deepEqual([...french.videos], [['2024-02', ['Alps by train', 'Rye bread', 'Old maps', 'A quiet lake', 'Knots']]]);
});

test('taken out with YouTube, and the oldest go first when there are too many', async () => {
  const life = await read({ 'watch-history.json': HISTORY });
  assert.equal(without(life, { kinds: new Set(['YouTube videos watched']), chats: new Set() }).videos.size, 0);
  assert.equal(life.videos.size, 6);
  const many = await read({ 'watch-history.json': Array.from({ length: VIDEOS_KEPT + 500 }, (_, i) => video(`Watched Heron ${i}`, `${2010 + Math.floor(i / 2100)}-0${1 + (i % 9)}-05`, i)) });
  const left = [...many.videos.values()].reduce((n, one) => n + one.length, 0);
  assert.ok(left <= VIDEOS_KEPT && left > VIDEOS_KEPT - 1000 && many.videos.has('2019-01') && !many.videos.has('2010-01'), String(left));
});

test('a video is told when a video is asked for, and never as something of my life', async () => {
  const life = await read({ 'watch-history.json': HISTORY });
  const shown = buildLife([], [], [], towns, life);
  const at = lifeToAsk({ life: shown, files: life, notes: [], mine: {}, today: '2027-01-05', name: 'Irene Brooks', records: records(life, shown), pairs: pairs(life) });
  const ask = async (question: string) => say((await firstAnswer(question, at)).reply);
  for (const [question, answer] of [
    ['what was that video about sourdough', 'On YouTube I watched “Why my sourdough is flat” and “Sourdough for beginners”.'],
    ['when did i watch a video about sourdough', 'I watched “Sourdough for beginners” on YouTube in March 2021 and “Why my sourdough is flat” in May 2023.'],
    ['when did i first watch a video about sourdough', 'I watched “Sourdough for beginners” on YouTube in March 2021.'],
    ['did i ever watch a video about a bowline', 'I watched “How to tie a bowline” on YouTube in June 2022.'],
    ['как называлось видео про морской узел', 'На ютубе: «Как завязать морской узел».'],
    ['когда я смотрела видео про морской узел', 'Видео «Как завязать морской узел» было в июле 2022 года.'],
  ]) assert.equal((await ask(question)).replace(/ /gu, ' '), answer, question);
  for (const question of ['what laptop do i have', 'do i bake sourdough', 'when did i learn to tie a bowline', 'what was that video about a king', 'who died in 2022', 'did i ever see a video about golf']) assert.doesNotMatch(await ask(question), /YouTube|laptop is best|Funeral of|bowline”/u, question);
});

test('a hard one, and one with a name, only by its own word', async () => {
  const at = Object.assign(lifeOf({ people: ['Vera Lind', 'Omar Reyes'], mine: { 'person:Vera Lind:gone': '1', 'person:Omar Reyes:quiet': '1' } }), { videos: new Map([
    ['2021-03', ['How to leave a narcissist husband', 'Rowing for beginners', 'Living with dementia at home']], ['2021-04', ['Vera Lind at our wedding, waltz', 'Omar Reyes solo concert', 'Как уйти от мужа тирана']],
  ]) });
  const ask = async (question: string) => say((await firstAnswer(question, at)).reply);
  assert.match(await ask('what was that video about rowing'), /Rowing for beginners/u);
  assert.match(await ask('what was that video about dementia'), /Living with dementia/u);
  assert.match(await ask('when did i watch a video about vera'), /waltz/u); // I name her
  for (const question of ['what was that video about a husband', 'what was that video about home', 'did i ever watch a video about a wedding', 'what was that video about a waltz', 'what was that video about a concert', 'what was that video about omar', 'как называлось видео про мужа', 'что я смотрела на ютубе', 'what did i watch in march 2021'])
    assert.doesNotMatch(await ask(question), /narcissist|dementia|waltz|solo concert|тирана/u, question);
});
