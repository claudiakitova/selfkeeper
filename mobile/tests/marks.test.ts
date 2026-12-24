// Ask keeps to my marks (src/core/ask.ts: Marks, src/core/mywords.ts: marksOf), on Irene's made-up life: someone I said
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
import { messagesToTry, whoCanWrite } from '../src/ui/ask/box.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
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
  assert.deepEqual([...marks.gone], [['Grandpa', 'Grandpa passed away in March 2026.']]);
  assert.deepEqual([...marks.quiet], ['Daniel Ross']);
  assert.deepEqual([...marks.care].sort(), ['2021', '2025-08']);
  const colon = marksOf(withMine(withMine({}, mineKey.personGone('Dr: Lee'), 'yes'), mineKey.personQuiet('A:B'), 'yes'));
  assert.deepEqual([...colon.gone.keys()], ['Dr: Lee']);
  assert.deepEqual([...colon.quiet], ['A:B']);
  const store = marked();
  assert.equal(marksOf(store), marksOf(store)); // read once per store, not per answer
});

test('who I lost touch with never names someone who has died; someone I keep out of Today is named like anyone', async () => {
  assert.equal(said(await ask("who haven't I talked to in a while", NO_MARKS)), "I haven't written with Daniel Ross since Jun 25, 2024. Group chats are left out.");
  // photos and notes go on by themselves: only my chats say where my chats end
  const newer = await answer([...found, { day: '2026-12-12', kind: 'note', text: 'Snow at last' }], 'who did I lose touch with', undefined, Infinity, 30, today, NO_MARKS);
  assert.equal(said(newer), "I haven't written with Daniel Ross since Jun 25, 2024. Group chats are left out.");
  // the owner's decision, Dec 21, 2026: "Keep X out of Today" only means the app never brings X up by itself
  const lost = await ask("who haven't I talked to in a while");
  assert.equal(said(lost), "I haven't written with Daniel Ross since Jun 25, 2024. Group chats are left out.");
  const gone = marksOf(withMine({}, mineKey.personGone('Daniel Ross'), 'yes'));
  assert.equal(said(await ask("who haven't I talked to in a while", gone)), 'I wrote with everyone else in my chats in the last three months they cover. Group chats are left out.');
  assert.doesNotMatch(said(await ask('с кем я давно не переписывалась', gone)), /Daniel/);
});

test('how much I write with someone now and before: never "less" of someone who has died, and where a copy of a chat ends is said', async () => {
  const gone = 'Grandpa passed away in March 2026. Our last message was on Aug 28, 2025.';
  for (const question of ['Do I talk to Grandpa less?', 'Do I write to Grandpa less than last year?']) assert.equal(said(await ask(question)), gone, question);
  assert.equal(said(await ask('Я стала меньше общаться с дедушкой?')), 'Дедушки больше нет. Наше последнее сообщение было 28 августа 2025.');
  // two times in the past are what we had
  const had = 'Did I talk to Grandpa more in 2021 or 2022?';
  assert.equal(said(await ask(had)), said(await ask(had, NO_MARKS)));
  assert.equal(said(await ask(had)), 'Grandpa and I wrote more in 2021: 172 messages, against 154 in 2022.');
  // how often, and whether, as if it were today: the same. What we had is counted
  for (const question of ['How often do I talk to Grandpa?', 'Do I still talk to Grandpa?', 'Did I talk to Grandpa this month?']) assert.equal(said(await ask(question)), gone, question);
  assert.equal(said(await ask('How often did I talk to Grandpa in 2022?')), 'Grandpa and I wrote 154 messages in 2022, about 13 a month.');
  assert.equal(said(await ask('How often did I talk to Grandpa?')), 'Grandpa and I wrote 821 messages from March 2020 to August 2025, about 12 a month.');
  // my chat with Daniel Ross ends in a file from June 2024, while the others go on
  const cut = { ...NO_MARKS, cut: (name: string) => name === 'Daniel Ross' };
  assert.equal(said(await ask('Did I talk to Daniel more in 2024 or 2025?', cut)), 'My copy of the chat with Daniel Ross ends in June 2024. In 2024 Daniel Ross and I wrote 26 messages to each other.');
  assert.equal(said(await ask('Did I talk to Daniel more in 2023 or 2024?', cut)), 'Daniel Ross and I wrote more in 2023: at least 49 messages, against 26 in 2024. My copy of the chat with Daniel Ross ends in June 2024.');
  assert.equal(said(await ask('Do I talk to Daniel less?', cut)), 'From July 2023 to June 2024 Daniel Ross and I wrote at least 51 messages to each other, and in the 12 months before that at least 47. My copy of the chat with Daniel Ross ends in June 2024.');
  assert.equal(said(await ask('Did I talk to Daniel in 2025?', cut)), 'My copy of the chat with Daniel Ross ends in June 2024.');
  assert.match(said(await ask('Do I still talk to Daniel?', cut)), /from July 2023 to June 2024.* My copy of the chat with Daniel Ross ends in June 2024\.$/);
});

test('who I wrote with most or least counts everyone: someone who has died, and someone I keep out of Today', async () => {
  for (const question of ['who did I talk to most', 'who did I talk to least', 'с кем я больше всего переписывалась']) {
    assert.equal(said(await ask(question)), said(await ask(question, NO_MARKS)), question);
  }
  assert.match(said(await ask('who did I talk to most')), /Grandpa \(821\)/);
  assert.match(said(await ask('who did I talk to least')), /Daniel Ross/);
  const happened = await ask('what did I do in July 2025?');
  assert.ok(happened.kind !== 'nothing' && names(shown(happened), 'Grandpa'));
  for (const entry of happened.top) if (entry.kind === 'messages') assert.ok(happened.records.includes(entry));
});

test('the next birthdays leave out someone who has died, and name someone I keep out of Today', async () => {
  assert.match(said(await ask('whose birthday is coming up', NO_MARKS)), /Grandpa/);
  assert.equal(said(await ask('whose birthday is coming up')), "The next birthdays are Anna's on March 13 and Mom's on May 9.");
  assert.equal(said(await ask('whose birthday is in June')), "No birthday comes up in June. The next one is Anna's on March 13.");
  // a tester kept Anna out of Today and got "The next birthday is Mom's on May 9" while Anna's came first
  const anna = marksOf(withMine({}, mineKey.personQuiet('Anna Berg'), 'yes'));
  assert.equal(said(await ask('whose birthday is coming up', anna)), "The next birthdays are Anna's on March 13, Mom's on May 9 and Grandpa's on June 18.");
  // asked by name, someone who has died had a birthday: said in the past
  assert.equal(said(await ask("when is Grandpa's birthday")), "Grandpa's birthday was on June 18, from my notes.");
  assert.equal(said(await ask("when is Grandpa's birthday", NO_MARKS)), "Grandpa's birthday is on June 18, from my notes.");
  assert.match(said(await ask('когда у дедушки день рождения')), /^День рождения дедушки был 18 июня/);
});

test('asking by name is asking: the answer comes, in the past for someone who has died', async () => {
  assert.equal(said(await ask('how many messages with Grandpa')), 'Grandpa and I wrote 821 messages to each other.');
  assert.equal(said(await ask('how many messages with Daniel')), 'Daniel Ross and I wrote 181 messages to each other.');
  const how = said(await ask('how is Grandpa doing?'));
  assert.equal(how, 'Grandpa passed away in March 2026. Our last message was on Aug 28, 2025, and my last words about Grandpa are from Jun 18, 2023.');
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

test('after a question about a whole year the next ones are about that year, not about its January', async () => {
  const next = async (question: string) => followUps(found, { question, result: await ask(question), writing: false }, undefined, today);
  assert.deepEqual(await next('Who did I talk to in 2025?'), ['What else happened in 2025?', 'How did I feel in 2025?']);
  assert.deepEqual(await next('С кем я общалась в 2025?'), ['Что ещё было в 2025 году?', 'Какое у меня было настроение в 2025 году?']);
  assert.equal((await next('Did I sleep better in 2024 or 2025?'))[0], 'What else happened in 2024?');
  // the time a counted answer names: the year I walked the most, the month in that year, and nothing for a whole chat
  assert.equal((await next('Which year did I walk the most?'))[0], 'What else happened in 2025?');
  assert.equal((await next('Which month did I walk the most in 2025?'))[0], 'What else happened in April 2025?');
  assert.deepEqual(await next('Did I talk to Anna or Leo more?'), []);
  assert.equal((await next('Where did I live in 2020?'))[0], 'What else happened in 2020?'); // not of the year I moved in
  assert.equal((await next('What did I do in the fall of 2024?'))[0], 'What else happened in November 2024?'); // nor in a season
  assert.equal((await next('What was the hardest month of 2024?'))[0], 'What else happened in January 2024?');
  // one month, and a trip on its day, stay what they are
  assert.equal((await next('Who did I talk to in March 2021?'))[0], 'What else happened in March 2021?');
  assert.equal((await next('How many trips did I take before 2023?'))[0], 'What else happened in July 2022?');
  // somebody's words are from the day the first line says, whatever else was found, and a time inside them is not when they were written
  const told = async (question: string, say: string, from: 'chats' | 'note' | 'counted') =>
    followUps(found, { question, result: await ask(question), writing: false, reply: { kind: 'answer', say, from, lines: [], rest: [] } }, undefined, today)[0];
  assert.equal(await told('What did Mom say about my job?', 'Mom wrote to me on Apr 21, 2025: “How is work since May 2021?”', 'chats'), 'What else happened in April 2025?');
  assert.equal(await told('Что мама говорила о работе?', 'Mom, 21 апреля 2025: «How is work?»', 'chats'), 'Что ещё было в апреле 2025?');
  assert.equal(await told('What did Leo write in 2025?', 'Leo Hart wrote to me on Apr 8, 2025: “What do you want for dinner?”', 'chats'), 'How did I feel in 2025?'); // the year I named goes on
  // a line from another time than I asked about: the next questions stay with the time I asked about
  const other = { kind: 'answer', say: 'Nothing here from 2025 says so. On Mar 28, 2020 I wrote: Learned to make sourdough.', from: 'post', lines: [], rest: [], otherTime: true } as const;
  const after = async (question: string, theMarks?: typeof marks) => followUps(found, { question, result: await ask(question), writing: false, reply: { ...other, lines: [], rest: [] } }, theMarks, today);
  assert.deepEqual(await after('What did I learn in 2025?'), ['How did I feel in 2025?', 'Who did I talk to in 2025?']);
  assert.deepEqual(await after('Чему я научилась в 2025?'), ['Какое у меня было настроение в 2025 году?', 'С кем была переписка в 2025 году?']);
  assert.deepEqual(await after('What did I learn in 2010?'), []);
  assert.deepEqual(await after('What did I learn in 2024 and 2025?'), []);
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
  assert.equal(said(await ask('who did I talk to most in 2021')), 'In 2021 I wrote most with Leo Hart: 390 messages. Then Grandpa (172) and Anna Berg (169).');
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

// ---------- the marks hold ----------

const OFFERED = [
  // nothing in particular: what Ask offers by itself
  'what happened?', "what's new?", "what's the latest", 'what have I been up to recently?', 'what did I do last summer?',
  'where did I go on vacation last summer?', 'что нового?', 'что было последним?',
  // lists of people
  'who did I talk to most', 'who did I talk to least', "who haven't I talked to in a while", 'who did I lose touch with',
  'whose birthday is coming up', 'who did I talk to most in 2023', 'who did I talk to in July 2025?', 'what did I do in July 2025?',
  'how many messages did I send in 2024?', 'с кем я больше всего переписывалась', 'с кем я меньше всего переписывалась',
  'с кем я давно не переписывалась', 'у кого скоро день рождения',
  // a year I name, with a month in care inside it
  'what happened in 2025?', 'who did I talk to most in 2025',
];

test('the marks hold: no time in care comes out unless I asked for it, and nobody I marked is offered by the app itself', async () => {
  const people = /Grandpa|Daniel|дедушк|Дедушк/u;
  const careTime = (entry: Entry) => entry.day.startsWith('2021') || entry.day.startsWith('2025-08');
  const careWords = /2021|August 2025|авгус\S* 2025/u;
  for (const question of OFFERED) {
    const result = await ask(question);
    const lines = shown(result);
    assert.ok(!lines.some(careTime), `${question}: ${lines.filter(careTime).map((entry) => entry.day)}`);
    assert.doesNotMatch(said(result), /Aug 2[0-9], 2025|August 2025/u, question);
    assert.ok(!followUps(found, { question, result, writing: false }, marks).some((next) => careWords.test(next)), question);
  }
  // the questions to try, and who a message can be from in Draft my reply
  for (const tried of [examples(life, undefined, found, marks), examples(life, 'When did I meet Leo?', found, marks)]) {
    assert.ok(!tried.some((q) => people.test(q) || careWords.test(q)), tried.join(' | '));
  }
  const replies = pairs(files);
  assert.ok(replies.some((pair) => pair.person === 'Grandpa') && replies.some((pair) => pair.person === 'Daniel Ross'));
  assert.ok(!whoCanWrite(replies, marks).some((name) => people.test(name)));
  assert.ok(!messagesToTry(replies, marks).some((one) => people.test(one.person)));
  assert.ok(whoCanWrite(replies, NO_MARKS).includes('Grandpa'));
  // asked by name, the answer comes: the person, the year, the month
  assert.match(said(await ask('how many messages with Grandpa')), /^Grandpa and I wrote 821 messages/);
  assert.match(said(await ask('how many messages with Daniel')), /^Daniel Ross and I wrote/);
  assert.ok(shown(await ask('who did I talk to most in 2021')).some((entry) => entry.day.startsWith('2021')));
  assert.ok(shown(await ask('what did I do in August 2025?')).some((entry) => entry.day.startsWith('2025-08')));
  // and what is said about someone who has died never sounds as if they could be reached
  for (const question of ['how is Grandpa doing?', 'how is Grandpa?', 'как дела у дедушки', 'where is Grandpa from?', 'when did I last talk to Grandpa?']) {
    assert.doesNotMatch(said(await ask(question)), /today|can't know|is from|как сейчас дела/u, question);
  }
});

test('the marks cost no time on a life of real size', async () => {
  // 45,000 lines and 1,161 people, as a long life has them: a person's line each, a month's messages, notes every day
  const big: Entry[] = [];
  const names_ = Array.from({ length: 1161 }, (_, n) => `Person ${n}`);
  names_.forEach((name, n) => big.push({ day: `20${String(5 + (n % 20)).padStart(2, '0')}-01-0${1 + (n % 9)}`, kind: 'person', text: `${name}: first message Jan 1, 2005, last message Aug ${1 + (n % 28)}, 2025, ${1000 + n} messages` }));
  for (let month = 0; month < 240; month++) {
    const day = `${2005 + Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, '0')}`;
    big.push({ day, kind: 'messages', text: `Messages with ${names_.slice(month % 1100, (month % 1100) + 6).map((name, i) => `${name} (${60 - i})`).join(', ')}` });
  }
  for (let n = 0; big.length < 45000; n++) {
    const day = new Date(Date.UTC(1986, 0, 1 + (n % 14600))).toISOString().slice(0, 10);
    big.push({ day, kind: 'my note', text: `Walked by the river in Brno with ${names_[n % 1161]} and wrote about it ${n}` });
  }
  big.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  let mine: Mine = {};
  for (let n = 0; n < 5; n++) mine = withMine(withMine(mine, mineKey.personGone(names_[n]), 'yes'), mineKey.personQuiet(names_[n + 5]), 'yes');
  for (const time of ['1990', '2010', '2020-03', '2024-11']) mine = withMine(mine, mineKey.care(time), 'yes');
  const heavy = marksOf(mine);
  const questions = ['who did I talk to most', "who haven't I talked to in a while", 'what happened?', 'what did I do in 2010?', 'how many messages with Person 3'];
  const time = async (with_: typeof heavy) => {
    const start = performance.now();
    for (const question of questions) await answer(big, question, undefined, Infinity, 30, today, with_);
    return performance.now() - start;
  };
  await time(NO_MARKS); // the word index is built once per list of lines, marks or not
  let plain = Infinity;
  let withMarks = Infinity;
  // the best of a few turns: a busy computer slows one turn, a slow mark slows them all
  for (let turn = 0; turn < 8 && !(turn > 1 && withMarks <= plain * 1.25 + 30); turn++) {
    plain = Math.min(plain, await time(NO_MARKS));
    withMarks = Math.min(withMarks, await time(heavy));
  }
  assert.ok(withMarks <= plain * 1.25 + 30, `${Math.round(withMarks)} ms with my marks, ${Math.round(plain)} ms without`);
});

test('asking about someone who has died: their line says so first, in my words for when', async () => {
  const who = await ask('who is Grandpa');
  const line = shown(who).find((entry) => entry.kind === 'person');
  assert.equal(line?.text, 'Grandpa passed away in March 2026. First message Mar 1, 2020, last message Aug 28, 2025, 821 messages');
  const plain = shown(await ask('who is Grandpa', NO_MARKS)).find((entry) => entry.kind === 'person');
  assert.equal(plain?.text, 'Grandpa: first message Mar 1, 2020, last message Aug 28, 2025, 821 messages');
});
