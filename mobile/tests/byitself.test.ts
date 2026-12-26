// What comes up by itself around New Year and after it, for someone who marked nobody by hand and only wrote it down, or said it in
// a chat: the questions under "Ask myself" (src/core/offer.ts), the year card (yearend.ts), "One question for me"
// (questions.ts), and the messages to try (ui/ask/box.ts). Run with npm test.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { marksOf } from '../src/core/mywords.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { todaysQuestions } from '../src/core/offer.ts';
import { withDied } from '../src/core/over.ts';
import { Towns } from '../src/core/places.ts';
import { askLife, cardToday } from '../src/core/questions.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { maybeGone } from '../src/core/same.ts';
import { pairs } from '../src/core/twin.ts';
import { yearEnd } from '../src/core/yearend.ts';
import { messagesToTry, whoCanWrite } from '../src/ui/ask/box.ts';
import { exportEntries, irene2025 } from './walk.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const photos = JSON.parse(read('fixtures/demo-photos.json').toString()).photos;
const note = (date: string, title: string, more = ''): Note => ({ id: `${date} ${title}`, date, title, note: more });
// Dec 27 to the end of April
const DAYS = Array.from({ length: 125 }, (_, n) => new Date(Date.UTC(2025, 11, 27 + n)).toISOString().slice(0, 10));

/** Everything that stands there by itself on these days, for Irene with these notes and these messages of hers. */
async function said(notes: Note[], told: [day: string, words: string][] = [], own: Mine = {}) {
  const files = new FileLife();
  await readFiles(await exportEntries(await irene2025(), files.skipped), [], towns, files);
  for (const [day, words] of told) files.replies.push([day, 'Anna Berg', 'How are you?', words]);
  const life = buildLife(photos, notes, [], towns, files);
  const mine = withDied(own, life, files); // as the screens get it (ui/LifeContext.tsx)
  const asks = askLife(life);
  const answers = Object.fromEntries(['born', 'grew-up', 'siblings', 'school'].map((id) => [mineKey.answer(id), 'Yes']));
  const out: string[] = [];
  for (const today of DAYS) {
    out.push(...todaysQuestions({ life, files, notes, mine, today }));
    out.push(yearEnd(life, files, mine, today, () => undefined)?.line ?? '');
    for (const typed of [mine, { ...answers, ...mine }]) {
      for (let turn = 0; turn < 6; turn += 1) {
        const card = cardToday(asks, typed, today, turn);
        if (card && 'ask' in card) out.push(card.ask.words);
      }
    }
  }
  const all = pairs(files);
  return { mine, out, text: [...new Set(out)].join('\n'), from: [...whoCanWrite(all, marksOf(mine), mine), ...messagesToTry(all, marksOf(mine), mine).map(({ person }) => person)] };
}

test('without a loss, Leo and Mom come up', async () => {
  const { text } = await said([]);
  assert.match(text, /\bLeo\b/);
  assert.match(text, /my parents/);
  assert.match(text, /What was my 2025 like\?/);
});

test('someone who left me is in no question, no year card and no message to try', async () => {
  for (const [notes, told] of [
    [[note('2025-12-20', 'Leo left me', 'He took the plant and the good pan.')], []],
    [[], [['2025-12-20', 'Leo and I broke up']]],
    [[], [['2025-12-20', 'Мы с Лео расстались']]],
  ] as [Note[], [string, string][]][]) {
    const { mine, text, from } = await said(notes, told);
    assert.ok(maybeGone(mine, 'Leo Hart'), JSON.stringify([notes, told]));
    assert.doesNotMatch(text, /\bLeo\b/, JSON.stringify([notes, told]));
    assert.ok(!from.includes('Leo Hart'));
  }
});

test('after a parent died nobody asks about my parents, whoever wrote it down and however', async () => {
  for (const [notes, told, own] of [
    [[note('2025-11-02', 'Mom died')], [], {}],
    [[], [['2025-11-02', 'My mom passed away this morning']], {}],
    [[], [['2025-11-02', 'Мама умерла сегодня утром']], {}],
    [[], [], { [mineKey.personGone('Mom')]: 'November 2025' }],
  ] as [Note[], [string, string][], Mine][]) {
    const { text } = await said(notes, told, own);
    assert.doesNotMatch(text, /\bMom\b|my parents/, JSON.stringify([notes, told, own]));
  }
});

test('a month with something hard in it is never offered, and neither is the year', async () => {
  for (const [month, line] of [
    ['2023-10', note('2023-10-20', 'He hit me', 'I told everyone I fell.')],
    ['2023-10', note('2023-10-20', 'Three weeks in the hospital', 'I did not want to be here anymore.')],
    ['2023-10', note('2023-10-20', 'The scan was bad', 'It is cancer. Surgery in January.')],
    ['2023-10', note('2023-10-20', 'Лео ушёл от меня')],
  ] as const) {
    const { text } = await said([line]);
    assert.doesNotMatch(text, /What happened in October 2023\?/, `${month} ${line.title}`);
    const now = await said([{ ...line, id: 'now', date: '2025-10-20' }]);
    assert.doesNotMatch(now.text, /What was my 2025 like\?|What changed in 2025\?/, line.title);
  }
});
