// A story I name (core/retold.ts): found in every form of its words, in English and Russian, once per day, with who told it to whom;
// what is left out and said to be; and what naming, taking a line off and taking the name off write. All made up.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { apartIn } from '../src/core/ahead-me.ts';
import { buildLife, type Life, type Note, type Person } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, REPLIES_KEPT, SAID_KEPT, type Reply } from '../src/core/readers.ts';
import { forgetIt, hardName, hasWords, heldBack, inMyNotes, keptWords, lookFor, manyWords, nameIt, notThatDay, onlyHere, rowWords, sampleStories, sayAgain, storiesOf, tellings, tidy, timesOf, timesWords, TOO_MANY, whoTold, type Story, type Times } from '../src/core/retold.ts';
import type { Said } from '../src/core/said.ts';
import { withMaybeGone } from '../src/core/same.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const TODAY = '2026-12-10';
const story = (name: string, id = 's1'): Story => ({ id, name, on: TODAY, not: new Set(), apart: false });
function made({ replies = [], said = [], notes = [], diary = [], posts = [] }: { replies?: Reply[]; said?: Said[]; notes?: [string, string, string][]; diary?: [string, string][]; posts?: [string, string, string][] }): FileLife {
  const files = new FileLife();
  files.replies = replies;
  files.said = said;
  if (notes.length) files.notes.set('all', notes);
  if (diary.length) files.diary.set('all', diary);
  if (posts.length) files.posts.set('all', posts);
  return files;
}
function find(files: FileLife, one: Story, mine: Mine = {}, notes: Note[] = [], today = TODAY): Times {
  const work = tellings(files, [one]);
  let step = work.next();
  while (!step.done) step = work.next();
  return timesOf(one, [...step.value.get(one.id)!, ...inMyNotes(one, notes, mine)], mine, today);
}
const days = (times: Times) => times.days.map(({ day }) => day);
const person = (name: string, group = false): Person => ({ name, first: '2019-01-01', last: '2026-12-01', messages: 90, mine: 40, busiest: '2024-01', group });
const PEOPLE: Life['people'] = [person('Anna Berg'), person('Paul Reed'), person('Choir (group)', true)];

test('a Russian name finds the story in any case, and "our" or "that very" is not looked for', () => {
  const files = made({ said: [['2021-05-02', 'Anna Berg', '', 'опять этот гусь'], ['2022-06-03', 'Anna Berg', '', 'помнишь, как мы бежали за гусем?'], ['2023-07-04', 'Anna Berg', '', 'свадьба была в саду'], ['2024-08-05', 'Anna Berg', '', 'чемодан нашёлся']] });
  for (const name of ['Гусь', 'История с гусем', 'Тот самый гусь', 'Наш гусь']) assert.equal(find(files, story(name)).days.length, 2, name);
  assert.equal(find(files, story('Наша свадьба')).days.length, 1);
  assert.equal(find(files, story('Тот самый чемодан')).days.length, 1);
});

test('every time the canoe was told, once per day, with who told it to whom', () => {
  const files = made({
    replies: [
      ['2019-07-14', 'Anna Berg', 'Tell Paul about the canoe!', 'He won’t believe it'],
      ['2021-05-02', 'Paul Reed', 'What was that trip?', 'Two canoes, one paddle.'],
      ['2021-05-02', 'Paul Reed', 'and then?', 'The canoe went without us'],
      ['2023-08-11', 'Anna Berg', 'Do you remember', 'the canoe, always the canoe', '2023-08-10'],
      ['2023-08-12', 'Anna Berg', 'canoes again', 'never', '2023-08-11'],
    ],
    said: [['2024-06-01', 'Choir (group)', 'Paul Reed', 'She lost a canoe, ask her'], ['2024-06-03', 'Anna Berg', '', 'I told them about the canoe'], ['2025-01-01', 'Anna Berg', '', 'happy new year']],
    notes: [['2020-07-14', 'A year since the canoe', '']],
  });
  const times = find(files, story('The canoe'));
  assert.deepEqual(days(times), ['2024-06-03', '2024-06-01', '2023-08-11', '2021-05-02', '2020-07-14', '2019-07-14']);
  assert.equal(timesWords(times), 'Told 6 times since 2019');
  assert.deepEqual(times.days.map(({ told }) => whoTold(told[0], PEOPLE)), ['Me to Anna', 'Paul in Choir', 'Me to Anna', 'Me to Paul', 'My note', 'Anna to me']);
  assert.equal(times.days[3].told.length, 2); // both of that day are read on its row
  assert.deepEqual(times.days[5].told[0].lines.map(({ text }) => text), ['Tell Paul about the canoe!', 'He won’t believe it']);
});

test('once, never, and in one year', () => {
  assert.equal(timesWords(find(made({ said: [['2021-05-02', 'Anna Berg', '', 'the canoe']] }), story('The canoe'))), 'Found once, on May 2, 2021');
  assert.equal(timesWords(find(made({ said: [['2021-05-02', 'Anna Berg', '', 'hello']] }), story('The canoe'))), 'Not found yet');
  assert.equal(timesWords(find(made({ said: [['2021-05-02', 'Anna Berg', '', 'canoe'], ['2021-06-02', 'Anna Berg', '', 'canoe']] }), story('The canoe'))), 'Told 2 times in 2021');
});

test('in Russian, in every case of a word, and with ё', () => {
  const said: Said[] = [
    ['2021-05-02', 'Аня', '', 'Помнишь байдарку?'], ['2021-06-02', 'Аня', 'Аня', 'опять ты про эти байдарки'], ['2022-06-02', 'Аня', '', 'с байдаркой вышло смешно'],
    ['2022-07-01', 'Аня', '', 'Дедушкина шляпа улетела'], ['2022-07-02', 'Аня', '', 'в дедушкиной шляпе'], ['2022-07-03', 'Аня', '', 'купила шляпу'], ['2022-08-01', 'Аня', '', 'Ёлка упала на кота'], ['2022-09-01', 'Аня', '', 'про елку и кота'],
  ];
  assert.equal(find(made({ said }), story('Байдарка')).days.length, 3);
  assert.deepEqual(days(find(made({ said }), story('История с байдаркой'))), ['2022-06-02', '2021-06-02', '2021-05-02']);
  assert.deepEqual(days(find(made({ said }), story('Дедушкина шляпа'))), ['2022-07-02', '2022-07-01']);
  assert.deepEqual(days(find(made({ said }), story('Ёлка и кот'))), ['2022-09-01', '2022-08-01']);
});

test('a name of several words needs them all; the words around it don’t count', () => {
  const said: Said[] = [['2021-05-01', 'Anna Berg', '', 'we lost the keys in Porto'], ['2021-05-02', 'Anna Berg', '', 'Porto was lovely'], ['2021-05-03', 'Anna Berg', '', 'losing keys again'], ['2021-05-04', 'Anna Berg', '', 'the keys! in Porto!'], ['2021-05-05', 'Anna Berg', '', 'a canoe']];
  assert.deepEqual(days(find(made({ said }), story('The keys in Porto'))), ['2021-05-04', '2021-05-01']);
  assert.deepEqual(days(find(made({ said }), story('The time with the canoe'))), ['2021-05-05']);
  assert.deepEqual(days(find(made({ said }), story('the canoe story'))), ['2021-05-05']);
  assert.deepEqual(lookFor("Grandpa's hat").map(([word]) => word), ['grandpa', 'hat']);
  assert.deepEqual(lookFor('How we were'), []);
  // a message and its answer are one telling
  const replies: Reply[] = [['2021-05-06', 'Anna Berg', 'Remember Porto?', 'I still have the keys']];
  assert.deepEqual(days(find(made({ replies }), story('The keys in Porto'))), ['2021-05-06']);
});

test('no word that only begins alike', () => {
  const said: Said[] = [['2021-05-01', 'Anna Berg', '', 'canopy bed'], ['2021-05-02', 'Anna Berg', '', 'that is a hatch'], ['2021-05-03', 'Anna Berg', '', 'what a chat'], ['2021-05-04', 'Anna Berg', '', 'байт за байтом']];
  for (const name of ['The canoe', 'The hat', 'Байдарка']) assert.deepEqual(days(find(made({ said }), story(name))), [], name);
});

test('what everyone says every week isn’t a story', () => {
  const said = Array.from({ length: 80 }, (_, i): Said => [`${2020 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}-03`, 'Anna Berg', '', 'dinner at eight?']);
  const times = find(made({ said }), story('The dinner'));
  assert.ok(times.often);
  assert.equal(timesWords(times), `In my words on more than ${TOO_MANY} days`);
});

test('someone who has died or whom I keep out, and a time in care, stay out, and the page can say so', () => {
  const files = made({ said: [['2019-05-01', 'Paul Reed', 'Paul Reed', 'the canoe!'], ['2021-05-02', 'Anna Berg', '', 'the canoe'], ['2022-05-02', 'Choir (group)', 'Paul Reed', 'canoe'], ['2023-05-02', 'Anna Berg', '', 'Paul and the canoe'], ['2024-05-02', 'Anna Berg', 'Anna Berg', 'Paul would love that canoe']] });
  const all = find(files, story('The canoe'));
  assert.deepEqual([all.days.length, all.left], [5, false]);
  const gone = find(files, story('The canoe'), { [mineKey.personGone('Paul Reed')]: 'yes' });
  assert.deepEqual([days(gone), gone.left], [['2023-05-02', '2021-05-02'], true]); // my own words about him stay mine
  const quiet = find(files, story('The canoe'), { [mineKey.personQuiet('Paul Reed')]: 'yes' });
  assert.deepEqual([days(quiet), quiet.left], [['2021-05-02'], true]);
  // a chat from another app may be with someone who died, under another name of theirs (LifeContext.tsx marks it)
  const other = made({ said: [['2019-05-01', 'Paul', 'Paul', 'the canoe!'], ['2021-05-02', 'Anna Berg', '', 'the canoe']] });
  const seen = withMaybeGone({ [mineKey.personGone('Paul Reed')]: 'yes' }, { people: [person('Paul'), person('Anna Berg')] } as Life);
  assert.deepEqual([days(find(other, story('The canoe'))).length, days(find(other, story('The canoe'), seen)), find(other, story('The canoe'), seen).left], [2, ['2021-05-02'], true]);
  const care = find(files, story('The canoe'), { 'care:2021': 'yes' });
  assert.deepEqual([days(care).includes('2021-05-02'), care.left], [false, true]);
  // a story I named after him myself
  const named = made({ said: [['2024-05-02', 'Anna Berg', 'Anna Berg', 'Remember Paul’s hat?']] });
  assert.equal(find(named, story('Paul’s hat'), { [mineKey.personGone('Paul Reed')]: 'yes' }).days.length, 1);
});

test('a line about not wanting to live is never put on a page', () => {
  const files = made({ said: [['2021-05-02', 'Anna Berg', '', 'the bridge, I wanted to kill myself'], ['2021-06-02', 'Anna Berg', '', 'the bridge at night, all lights']] });
  assert.deepEqual(days(find(files, story('The bridge'))), ['2021-06-02']);
});

test('nothing from after today, and my notes here count', () => {
  const notes: Note[] = [{ id: 'n1', date: '2026-07-01', title: 'Canoe day', note: 'With Anna.' }, { id: 'n2', date: '2027-07-01', title: 'Canoe trip', note: '' }];
  const times = find(made({}), story('The canoe'), { 'day:2026-08-01': 'Told them about the canoe' }, notes);
  assert.deepEqual(days(times), ['2026-08-01', '2026-07-01']);
  assert.equal(whoTold(times.days[0].told[0], PEOPLE), 'My line about the day');
});

test('naming, a line that isn’t it, and taking the name off, each with its way back', () => {
  let mine: Mine = {};
  const write = (marks: [string, string][]) => { mine = { ...mine }; for (const [key, words] of marks) if (words) mine[key] = words; else delete mine[key]; };
  write(nameIt('a', ' “the canoe.” ', TODAY));
  write(nameIt('b', 'Grandpa’s hat', '2026-12-11'));
  assert.deepEqual(storiesOf(mine).map(({ name }) => name), ['Grandpa’s hat', 'The canoe']);
  const files = made({ said: [['2021-05-02', 'Anna Berg', '', 'canoe rental prices'], ['2021-06-02', 'Anna Berg', '', 'the canoe']] });
  const canoe = () => storiesOf(mine).find(({ id }) => id === 'a')!;
  assert.equal(find(files, canoe(), mine).days.length, 2);
  write([notThatDay(canoe(), '2021-05-02')]);
  assert.deepEqual(days(find(files, canoe(), mine)), ['2021-06-02']);
  const before = canoe();
  write([notThatDay(canoe(), '2021-05-02', false)]);
  assert.equal(find(files, canoe(), mine).days.length, 2);
  write(forgetIt('a'));
  assert.deepEqual(storiesOf(mine).map(({ id }) => id), ['b']);
  write(sayAgain(before));
  assert.deepEqual(canoe(), before);
  assert.equal(tidy('  '), '');
  assert.equal(tidy('x'.repeat(100)).length, 100); // my words are never cut
  write([notThatDay(canoe(), '2021-05-02')]);
  write([notThatDay(canoe(), '2021-06-02')]);
  assert.deepEqual([...canoe().not], ['2021-05-02', '2021-06-02']);
  const both = find(files, canoe(), mine);
  assert.deepEqual([days(both), both.off.map(({ day }) => day), both.off[1].told[0].lines[0].text], [[], ['2021-06-02', '2021-05-02'], 'canoe rental prices']);
  for (const { day } of both.off) write([notThatDay(canoe(), day, false)]); // each can come back, also long after
  assert.deepEqual([find(files, canoe(), mine).days.length, find(files, canoe(), mine).off.length], [2, 0]);
  // one kept after the ways to get help stays so when it comes back, and leaves nothing behind when it is out
  write(nameIt('c', 'The bridge', TODAY, true));
  const kept = storiesOf(mine).find(({ id }) => id === 'c')!;
  assert.deepEqual([kept.apart, canoe().apart], [true, false]);
  write(forgetIt('c'));
  assert.ok(!Object.keys(mine).some((key) => key.startsWith('story:c:')));
  write(sayAgain(kept));
  assert.deepEqual(storiesOf(mine).find(({ id }) => id === 'c'), kept);
});

/** As My story asks it. */
const here = (name: string, mine: Mine = {}, files = made({}), extra: Partial<Story> = {}) => {
  const one = { ...story(name), ...extra };
  const around = { life: { ...buildLife([], [], [], new Towns(''), files), people: PEOPLE }, files, mine, today: TODAY };
  return onlyHere(one, find(files, one, mine), apartIn(around));
};

test('a name that may mean danger is only kept, and a hard one never stands on My story', () => {
  for (const name of ['The night I wanted to die', 'When I took all the pills', 'The summer I didn’t want to live', 'Not wanting to be here', 'The night he hit me', 'Ночь, когда я хотела умереть']) assert.ok(heldBack(story(name)) && here(name), name);
  for (const name of [
    'The day I tried', 'The night I almost jumped', 'The night on the bridge', 'My last night', 'When I stopped eating', 'The goodbye letter', 'When Dad beat me', 'The night Grandpa died', 'Grandpa’s funeral', 'The service on Tuesday', 'Seeing him in the chapel', 'Christmas without him',
    'Clearing out his flat', 'The wake', 'No heartbeat', 'Eleven weeks', 'The baby we lost', 'A room for the little one', 'Return the crib', 'Mom’s last summer', 'When Mom got sick', 'The scan on Thursday', 'It has a name now', 'Leo moved out', 'When Leo and I broke up', 'The last day at the studio',
    'The day I lost my job', 'The accident', 'Поминки', 'Девять дней', 'Сорок дней', 'Кладбище', 'Когда мы расстались', 'Когда он меня ударил', 'Без него',
  ]) assert.ok(hardName(name) && here(name), name);
  // stories to laugh about, or to be told at dinner
  for (const name of [
    'The canoe', 'The night of the lost keys', 'The geese', 'Getting lost in Lisbon', 'The flood in the kitchen', 'The wedding cake', 'The day the cat ran away', 'The last train', 'The last day of school', 'The haunted house', 'The worst hotel in Rome', 'The scary clown', 'Three weeks in Japan',
    'The bat in the bedroom', 'The boat that sank', 'Grandma’s soup', 'How we met', 'The wrong train', 'Каноэ', 'Потерянные ключи', 'Как мы заблудились', 'Последний поезд', 'Два билета у меня в кармане',
  ]) assert.ok(!heldBack(story(name)) && !here(name), name);
});

test('nor does one that names someone I don’t bring up, was named in a time with care, or was kept after help', () => {
  assert.ok(!here('Paul’s hat'));
  assert.ok(here('Paul’s hat', { [mineKey.personGone('Paul Reed')]: 'yes' }));
  assert.ok(here('Paul’s hat', { [mineKey.personQuiet('Paul Reed')]: 'yes' }));
  assert.ok(here('The canoe', { [`care:${TODAY.slice(0, 7)}`]: 'yes' }));
  assert.ok(here('The canoe', {}, made({}), { apart: true }));
});

test('an ordinary name whose days are hard stands only on its page too', () => {
  const said = (...lines: string[]) => made({ said: lines.map((text, i): Said => [`202${i}-05-02`, 'Anna Berg', '', text]) });
  assert.ok(here('The bridge', {}, said('the bridge, I wanted to kill myself', 'the bridge at night, all lights', 'that bridge again', 'the bridge in the rain')));
  assert.ok(here('The blue dress', {}, said('I wore the blue dress to the funeral', 'the blue dress is at the back of the closet')));
  assert.ok(!here('The canoe', {}, said('the canoe tipped over', 'we nearly died laughing, the canoe!', 'the canoe', 'canoe and geese', 'canoe, always the canoe')));
});

test('under a name on My story: how often it was told, or that it is a story', () => {
  assert.equal(rowWords(find(made({}), story('The canoe'))), 'A story I named, not found yet');
  assert.equal(rowWords(find(made({ said: [['2021-05-02', 'Anna Berg', '', 'the canoe']] }), story('The canoe'))), 'A story, found once, on May 2, 2021');
  assert.deepEqual(['The canoe', 'The night of the lost keys', 'When the canoe turned over near the island'].map(manyWords), [false, false, true]);
});

test('how far the words go, and that older ones aren’t kept', () => {
  const files = made({ replies: [['2021-03-02', 'Anna Berg', 'a', 'b'], ['2026-11-02', 'Anna Berg', 'a', 'b']], said: [['2019-01-02', 'Anna Berg', '', 'c']] });
  assert.equal(keptWords(files), 'Looked for in my messages from January 2019 to November 2026, my notes, posts and diary.');
  files.replies = Array.from({ length: REPLIES_KEPT }, (_, i): Reply => [i ? '2026-11-02' : '2023-03-01', 'Anna Berg', 'a', 'b']);
  assert.equal(keptWords(files), "Looked for in my messages from March 2023 to November 2026. This phone keeps only the latest ones, so what was told before isn’t here.");
  files.said = Array.from({ length: SAID_KEPT }, (_, i): Said => [i ? '2026-10-02' : '2024-02-01', 'Anna Berg', '', 'c']);
  assert.match(keptWords(files), /^Looked for in my messages from February 2024 to November 2026\./);
  assert.equal(keptWords(made({})), '');
  assert.ok(hasWords(files) && !hasWords(made({})));
});

test('forty thousand messages are looked through quickly', () => {
  const said = Array.from({ length: 20000 }, (_, i): Said => ['2024-05-02', 'Anna Berg', i % 2 ? '' : 'Anna Berg', `see you at the station at ${i % 12}, bring the blue bag and the tickets please, can you`]);
  const replies = Array.from({ length: 20000 }, (_, i): Reply => ['2024-05-02', 'Anna Berg', `where are you now ${i}`, 'on the tram, five minutes, get us a table by the window']);
  const files = made({ said, replies });
  const began = performance.now();
  for (const name of ['The canoe', 'The station']) find(files, story(name));
  assert.ok(performance.now() - began < 2500);
});

test('a long life is read a few lines at a time, whatever they are', () => {
  const lines = (n = 4000) => Array.from({ length: n }, (_, i) => `the canoe and the blue bag ${i}`);
  const kinds: [string, FileLife][] = (['notes', 'diary', 'kept', 'posts', 'stories', 'comments'] as const).map((kind) => {
    const files = made({});
    files[kind].set('all', lines().map((text) => (kind === 'posts' || kind === 'comments' ? ['2024-05-02', 'X', text] : ['2024-05-02', text, ''])) as never);
    return [kind, files];
  });
  kinds.push(['said', made({ said: lines().map((text): Said => ['2024-05-02', 'Anna Berg', '', text]) })], ['replies', made({ replies: lines().map((text): Reply => ['2024-05-02', 'Anna Berg', 'and?', text]) })]);
  for (const [kind, files] of kinds) {
    const work = tellings(files, [story('The canoe')]);
    let [step, steps] = [work.next(), 1];
    while (!step.done) [step, steps] = [work.next(), steps + 1];
    assert.equal(step.value.get('s1')!.length, 4000, kind);
    assert.ok(steps > 20, `${kind}: ${steps} steps`);
  }
});

test('Irene’s sample names the canoe, and nine days of hers tell of it', () => {
  const [one] = storiesOf(sampleStories(TODAY));
  assert.equal(one.name, 'The canoe');
  const { files } = sampleFromJson(JSON.parse(readFileSync(new URL('../src/data/sample-life.json', import.meta.url), 'utf8')));
  assert.equal(timesWords(find(files, one)), 'Told 9 times since 2019');
});
