// Ask keeps to my marks (src/core/ask.ts: Marks, src/core/mywords.ts: marksOf), on Mira's made-up life: someone I said
// has died or keep out of Today is never listed when I didn't ask about them, and a year or month I handle with care is
// never offered when I didn't name it. Phone-only: the computer has no marks, and with none every answer is the
// computer's (tests/ask.test.ts holds that).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { answer, examples, NO_MARKS, records, type Answer, type Entry } from '../src/core/ask.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { marksOf, ownRecords, withOwn } from '../src/core/mywords.ts';
import { askLife } from '../src/core/questions.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { followUps, opens } from '../src/ui/ask/say.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const found = records(files, life);
const today = '2026-12-13';

/** Grandpa has died, Daniel Ross is kept out of Today, 2021 and August 2025 are handled with care. */
function marked(): Mine {
  let mine: Mine = withMine({}, mineKey.personGone('Grandpa'), 'March 2026');
  mine = withMine(mine, mineKey.personQuiet('Daniel Ross'), 'yes');
  mine = withMine(mine, mineKey.care('2021'), 'yes');
  return withMine(mine, mineKey.care('2025-08'), 'The month everything changed.');
}
const marks = marksOf(marked());
const ask = (question: string, with_ = marks) => answer(found, question, undefined, Infinity, 30, today, with_);
const said = (result: Answer) => (result.kind === 'nothing' ? '' : (result.summary ?? ''));
const shown = (result: Answer) => (result.kind === 'nothing' ? [] : [...result.top, ...result.records]);
const names = (entries: Entry[], name: string) =>
  entries.some((entry) => (entry.kind === 'person' && entry.text.startsWith(`${name}: `)) || (entry.kind === 'messages' && entry.text.includes(`${name} (`)));

test('my marks are read from my words, a colon in a name kept', () => {
  assert.deepEqual([...marks.gone], [['Grandpa', 'Grandpa died in March 2026.']]);
  assert.deepEqual([...marks.quiet], ['Daniel Ross']);
  assert.deepEqual([...marks.care].sort(), ['2021', '2025-08']);
  const colon = marksOf(withMine(withMine({}, mineKey.personGone('Dr: Lee'), 'yes'), mineKey.personQuiet('A:B'), 'yes'));
  assert.deepEqual([...colon.gone.keys()], ['Dr: Lee']);
  assert.deepEqual([...colon.quiet], ['A:B']);
  const store = marked();
  assert.equal(marksOf(store), marksOf(store)); // read once per store, not per answer
});

test('who I lost touch with never names someone I keep out of Today or who has died', async () => {
  assert.equal(said(await ask("who haven't I talked to in a while", NO_MARKS)), "I haven't written with Daniel Ross since Jun 25, 2024. Group chats are left out.");
  const lost = await ask("who haven't I talked to in a while");
  assert.equal(said(lost), 'I wrote with everyone in my chats in my last three months of data.');
  assert.ok(!names(shown(lost), 'Daniel Ross') && !names(shown(lost), 'Grandpa'));
  assert.doesNotMatch(said(await ask('с кем я давно не переписывалась')), /Daniel/);
});

test('who I wrote with most or least never counts at someone who has died or that I keep quiet', async () => {
  assert.equal(said(await ask('who did I talk to most', NO_MARKS)), 'I wrote most with Anna Berg: 1,240 messages. Then Leo Hart (1,122) and Grandpa (821).');
  const most = await ask('who did I talk to most');
  assert.equal(said(most), 'I wrote most with Anna Berg: 1,240 messages. Then Leo Hart (1,122) and Mom (732).');
  assert.ok(!names(shown(most), 'Grandpa') && !names(shown(most), 'Daniel Ross'));
  assert.doesNotMatch(said(await ask('who did I talk to least')), /Daniel|Grandpa/);
  assert.doesNotMatch(said(await ask('с кем я больше всего переписывалась')), /Grandpa|дедушк/i);
  // a month's count of messages names the others only, and the lines of one answer are still the same lines
  const happened = await ask('what did I do in July 2025?');
  assert.ok(happened.kind !== 'nothing' && !names(shown(happened), 'Grandpa'));
  for (const entry of happened.top) if (entry.kind === 'messages') assert.ok(happened.records.includes(entry));
});

test('the next birthdays leave out someone who has died', async () => {
  assert.match(said(await ask('whose birthday is coming up', NO_MARKS)), /Grandpa/);
  assert.equal(said(await ask('whose birthday is coming up')), "The next birthdays are Anna's on March 13 and Mom's on May 9.");
});

test('asking by name is asking: the answer comes, in the past for someone who has died', async () => {
  assert.equal(said(await ask('how many messages with Grandpa')), 'Grandpa and I wrote 821 messages to each other.');
  assert.equal(said(await ask('how many messages with Daniel')), 'Daniel Ross and I wrote 181 messages to each other.');
  const how = said(await ask('how is Grandpa doing?'));
  assert.equal(how, 'Grandpa died in March 2026. Our last message was on Aug 28, 2025, and my last words about Grandpa are from Jun 18, 2023.');
  assert.doesNotMatch(how, /today|can't know/);
  assert.equal(said(await ask('how is Grandpa doing?', NO_MARKS)).startsWith("I can't know how Grandpa is today."), true);
  assert.match(said(await ask('как дела у дедушки')), /^Дедушки больше нет\./);
  assert.equal(said(await ask('where is Grandpa from?')), "My data doesn't say where Grandpa was from.");
  assert.ok(names(shown(await ask('how many messages with Grandpa')), 'Grandpa'));
});

test('the questions to try never name someone I keep out, nor a time in care', () => {
  assert.deepEqual(examples(life, 'When did I meet Leo?', found), ['When did I meet Leo?', 'Why did I leave Studio Kran?', 'When did I go to Tokyo?']);
  // "Met Leo" is in 2021, a year in care: the person I wrote with most is offered instead
  assert.deepEqual(examples(life, 'When did I meet Leo?', found, marks), ['When did I first talk to Anna?', 'Why did I leave Studio Kran?', 'When did I go to Tokyo?']);
  const anna = marksOf(withMine({}, mineKey.personQuiet('Anna Berg'), 'yes'));
  assert.equal(examples(life, undefined, found, anna)[0], 'When did I first talk to Leo?');
  const leo = marksOf(withMine(withMine({}, mineKey.personGone('Anna Berg'), 'yes'), mineKey.care('2021'), 'yes'));
  assert.ok(!examples(life, undefined, found, leo).some((q) => /Anna|Leo/.test(q))); // Leo's first message is in 2021
  const trips = marksOf(withMine({}, mineKey.care('2025'), 'yes'));
  assert.ok(!examples(life, undefined, found, trips).includes('When did I go to Tokyo?'));
});

test('a time in care is never offered when I did not name it', async () => {
  const careDay = (entry: Entry) => entry.day.startsWith('2025-08') || entry.day.startsWith('2021');
  for (const question of ['what happened?', "what's the latest", 'what did I do recently?', 'where did I go on vacation last summer?']) {
    const result = await ask(question);
    assert.ok(!shown(result).some(careDay), question);
    assert.ok(!followUps(found, { question, result, writing: false }, marks).some((q) => /August 2025|2021/.test(q)), question);
  }
  assert.equal(said(await ask("what's the latest", NO_MARKS)), 'My data ends on Aug 28, 2025: these are the newest things I have.');
  assert.equal(said(await ask("what's the latest")), 'These are the newest things I have, up to July 2025.');
  // named, it is answered: the year, and a month inside it
  assert.equal(said(await ask('who did I talk to most in 2021')), 'In 2021 I wrote most with Leo Hart: 390 messages. Then Anna Berg (169) and Mom (126).');
  assert.ok(shown(await ask('what did I do in August 2025?')).some((entry) => entry.day.startsWith('2025-08')));
  // a care month inside a year I name is still not offered
  const march = marksOf(withMine({}, mineKey.care('2023-06'), 'yes'));
  assert.ok(!shown(await ask('what happened in 2023?', march)).some((entry) => entry.day.startsWith('2023-06')));
  assert.ok(shown(await ask('what happened in 2023?', NO_MARKS)).some((entry) => entry.day.startsWith('2023-06')));
  // asked by its own words, what I asked for comes
  assert.equal(said(await ask('When did I meet Leo?')), 'On Mar 14, 2021, my note says: “Met Leo: At Anna\'s birthday party.”');
});

test('with no marks, every answer is the same as before', async () => {
  for (const question of ['who did I talk to most', "who haven't I talked to in a while", 'what happened?', 'whose birthday is coming up']) {
    assert.deepEqual(await ask(question, marksOf({})), await answer(found, question, undefined, Infinity, 30, today), question);
  }
});

// ---------- my own words, as lines Ask answers from (src/core/mywords.ts: ownRecords) ----------

test('what I typed on the phone is answered from in my own words', async () => {
  let mine: Mine = withMine({}, mineKey.answer('born'), 'Brno');
  mine = withMine(mine, 'ask:on:born', '2026-12-01');
  mine = withMine(mine, mineKey.answer('grew-up'), 'Brno, and later Berlin');
  mine = withMine(mine, mineKey.answer('first-job'), 'A bakery in Brno, 2008'); // became a note: not here twice
  mine = withMine(mine, mineKey.day('2026-12-13'), 'A quiet day in Berlin, baked bread with Leo.');
  mine = withMine(mine, mineKey.personIs('Grandpa'), 'my grandfather, who taught me to fish');
  mine = withMine(mine, mineKey.personIs('Leo: Hart'), 'my partner'); // a colon in a name
  const firsts = new Map(life.people.map((person) => [person.name, person.first]));
  const own = ownRecords(mine, askLife(life), (name) => firsts.get(name), today);
  assert.deepEqual(own.map((entry) => [entry.day, entry.kind, entry.text]), [
    ['2020-03-01', 'my words', 'Who Grandpa is to me: my grandfather, who taught me to fish'],
    ['2026-12-01', 'my answer', 'Where was I born? Brno'],
    ['2026-12-13', 'my line', 'A quiet day in Berlin, baked bread with Leo.'],
    ['2026-12-13', 'my answer', 'Where did I grow up? Brno, and later Berlin'],
    ['2026-12-13', 'my words', 'Who Leo: Hart is to me: my partner'],
  ]);
  // the same words give the same list, so Ask's word index isn't built again for a new mark
  assert.equal(ownRecords(withMine(mine, mineKey.care('2021'), 'yes'), askLife(life), (name) => firsts.get(name), today), own);
  assert.equal(withOwn(found, own), withOwn(found, own));
  assert.equal(withOwn(found, []), found);
  const all = withOwn(found, own);
  assert.equal(all.length, found.length + own.length);
  assert.ok(all.every((entry, i) => i === 0 || all[i - 1].day <= entry.day)); // still by day
  const top = async (question: string) => {
    const result = await answer(all, question, undefined, Infinity, 30, today);
    return result.kind === 'nothing' ? '' : result.top[0]?.text;
  };
  assert.equal(await top('where was I born'), 'Where was I born? Brno');
  assert.equal(await top('what did I write on Dec 13, 2026'), 'A quiet day in Berlin, baked bread with Leo.');
  assert.equal(await top('where did I grow up'), 'Where did I grow up? Brno, and later Berlin');
  // someone I said has died is spoken of in the past
  const gone = ownRecords(withMine(mine, mineKey.personGone('Grandpa'), 'yes'), askLife(life), (name) => firsts.get(name), today);
  assert.equal(gone[0].text, 'Who Grandpa was to me: my grandfather, who taught me to fish');
  // what happened is what happened: my answers are not news of the day I typed them
  const happened = await answer(all, 'what happened?', undefined, Infinity, 30, today);
  assert.ok(happened.kind !== 'nothing' && !happened.top.some((entry) => entry.kind === 'my answer' || entry.kind === 'my words'));
});

test('a line of who someone is to me opens their page, a colon in the name kept', () => {
  assert.deepEqual(opens({ day: '2020-03-01', kind: 'my words', text: 'Who Leo: Hart was to me: my partner' }), { path: `/person/${encodeURIComponent('Leo: Hart')}`, hint: "Opens Leo: Hart's page" });
  assert.equal(opens({ day: '2026-12-13', kind: 'my line', text: 'A quiet day.' }).path, '/day/2026-12-13');
});
